/*
 * Copyright 2026 Matt Rajkowski
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package com.zeroio.platform.infrastructure.persistence.cms;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.DataConstraints;
import com.github.rajkowski.database.Select;
import com.zeroio.platform.domain.model.cms.ContentQualityItem;

/**
 * Produces a unified quality view of CMS-owned content.
 *
 * @author matt rajkowski
 * @created 12/28/26 3:05 PM
 */
public class ContentQualityRepository {

  private static final Log LOG = LogFactory.getLog(ContentQualityRepository.class);

  public static List<ContentQualityItem> findAll(String elementType, String search, String sort, String view, int offset, int limit) {
    Select select = DB.SELECT("quality.*").FROM(elementsQuery(), "quality").WHERE();
    if (StringUtils.isNotBlank(elementType) && !"all".equalsIgnoreCase(elementType)) {
      select.AND("quality.element_type = ?", elementType);
    }
    if ("hierarchy".equals(view)) {
      select.AND("quality.element_type = 'pages' AND quality.hierarchy_depth IS NOT NULL");
    } else if ("navigation".equals(view)) {
      select.AND("quality.navigation_link IS NOT NULL");
    }
    if (StringUtils.isNotBlank(search)) {
      String pattern = "%" + search.trim() + "%";
      select.AND("(quality.title ILIKE ? OR quality.path ILIKE ?)", pattern, pattern);
    }
    int page = offset / limit + 1;
    DataConstraints constraints = new DataConstraints(page, limit);
    if ("oldest".equals(sort)) {
      constraints.setColumnToSortBy("modified", "asc");
    } else if ("title".equals(sort)) {
      constraints.setColumnToSortBy("title", "asc");
    } else if ("tracked".equals(sort)) {
      constraints.setColumnToSortBy("tracking_priority", "desc");
    } else if ("untracked".equals(sort)) {
      constraints.setColumnToSortBy("tracking_priority", "asc");
    } else if ("review".equals(sort)) {
      constraints.setColumnToSortBy("next_periodic_review_date", "asc");
    } else if ("stage".equals(sort)) {
      constraints.setColumnToSortBy("stage", "asc");
    } else {
      constraints.setColumnToSortBy("modified", "desc");
    }
    select.WITH(constraints);
    return select.returnDataResult(ContentQualityRepository::buildRecord).getRecords();
  }

  public static ContentQualityStats getStats() {
    return DB.SELECT(
        "COUNT(*) AS total",
        "COUNT(workflow_id) AS tracked",
        "COUNT(workflow_id) FILTER (WHERE next_periodic_review_date < CURRENT_DATE AND stage <> 'Obsolete') AS overdue",
        "COUNT(*) FILTER (WHERE modified < CURRENT_TIMESTAMP - INTERVAL '1 year') AS stale",
        "COUNT(workflow_id) FILTER (WHERE periodic_review_start_date <= CURRENT_DATE AND next_periodic_review_date >= CURRENT_DATE AND stage <> 'Obsolete') AS review_due")
        .FROM(elementsQuery(), "quality")
        .returnRecord(ContentQualityRepository::buildStats);
  }

  private static Select elementsQuery() {
    Select select = elementQuery(
        "p.web_page_id AS element_id", "COALESCE(p.page_title, p.link) AS title", "p.link AS path",
        "COALESCE(p.modified, p.created) AS modified", "p.draft AS is_draft",
        "web_pages", "p", "p.web_page_id");

    select.UNION_ALL(elementQuery(
        "c.content_id", "c.content_unique_id", "c.content_unique_id", "COALESCE(c.modified, c.created)",
        "c.draft_content IS NOT NULL", "content", "c", "c.content_id", "content"));
    select.UNION_ALL(elementQuery(
        "b.post_id", "b.title", "'/blog/' || b.post_unique_id", "COALESCE(b.modified, b.created)",
        "b.published IS NULL", "blog_posts", "b", "b.post_id", "blogs"));
    select.UNION_ALL(elementQuery(
        "e.event_id", "e.title", "NULL", "COALESCE(e.modified, e.created)", "e.published IS NULL",
        "calendar_events", "e", "e.event_id", "calendars"));
    select.UNION_ALL(elementQuery(
        "f.file_id", "COALESCE(f.title, f.filename)", "f.web_path", "COALESCE(f.modified, f.created)", "false",
        "files", "f", "f.file_id", "files"));
    select.UNION_ALL(elementQuery(
        "i.image_id", "COALESCE(i.title, i.filename)", "i.web_path", "COALESCE(i.modified, i.created)", "false",
        "images", "i", "i.image_id", "images"));
    select.UNION_ALL(elementQuery(
        "i.item_id", "i.name", "i.url", "COALESCE(i.modified, i.created)", "i.archived IS NOT NULL",
        "items", "i", "i.item_id", "items"));
    select.UNION_ALL(elementQuery(
        "p.wiki_page_id", "p.title", "'/wiki/' || p.page_unique_id", "COALESCE(p.modified, p.created)", "false",
        "wiki_pages", "p", "p.wiki_page_id", "wikis"));
    select.UNION_ALL(elementQuery(
        "d.dataset_id", "d.name", "'/admin/dataset?id=' || d.dataset_id", "COALESCE(d.processed, d.created)", "false",
        "datasets", "d", "d.dataset_id", "datasets"));
    return select;
  }

  private static Select elementQuery(String elementId, String title, String path, String modified, String draft,
      String table, String alias, String idColumn) {
    return elementQuery(elementId, title, path, modified, draft, table, alias, idColumn, "pages");
  }

  private static Select elementQuery(String elementId, String title, String path, String modified, String draft,
      String table, String alias, String idColumn, String elementType) {
    String hierarchyParentId = hierarchyExpression(elementType, idColumn, "parent_page_id");
    String hierarchyDepth = hierarchyExpression(elementType, idColumn, "depth");
    String hierarchySortOrder = hierarchyExpression(elementType, idColumn, "sort_order");
    String navigationPath = path.replaceFirst("(?i)\\s+AS\\s+path\\s*$", "");
    String navigationTabGroup = "(SELECT tab.name FROM menu_tabs tab WHERE tab.link = " + navigationPath + " ORDER BY tab.tab_order, tab.menu_tab_id LIMIT 1)";
    String navigationItemGroup = "(SELECT tab.name FROM menu_items item JOIN menu_tabs tab ON tab.menu_tab_id = item.menu_tab_id WHERE item.link = " + navigationPath + " ORDER BY tab.tab_order, item.item_order, item.menu_item_id LIMIT 1)";
    String navigationTabTitle = navigationTabGroup;
    String navigationItemTitle = "(SELECT item.name FROM menu_items item JOIN menu_tabs tab ON tab.menu_tab_id = item.menu_tab_id WHERE item.link = " + navigationPath + " ORDER BY tab.tab_order, item.item_order, item.menu_item_id LIMIT 1)";
    String navigationTabLink = "(SELECT tab.link FROM menu_tabs tab WHERE tab.link = " + navigationPath + " ORDER BY tab.tab_order, tab.menu_tab_id LIMIT 1)";
    String navigationItemLink = "(SELECT item.link FROM menu_items item JOIN menu_tabs tab ON tab.menu_tab_id = item.menu_tab_id WHERE item.link = " + navigationPath + " ORDER BY tab.tab_order, item.item_order, item.menu_item_id LIMIT 1)";
    String navigationTabOrder = "(SELECT tab.tab_order * 100000 FROM menu_tabs tab WHERE tab.link = " + navigationPath
        + " ORDER BY tab.tab_order, tab.menu_tab_id LIMIT 1)";
    String navigationItemOrder = "(SELECT tab.tab_order * 100000 + item.item_order FROM menu_items item JOIN menu_tabs tab "
        + "ON tab.menu_tab_id = item.menu_tab_id WHERE item.link = " + navigationPath
        + " ORDER BY tab.tab_order, item.item_order, item.menu_item_id LIMIT 1)";
    String navigationOrder = "CASE WHEN " + navigationTabLink + " IS NOT NULL THEN " + navigationTabOrder
        + " ELSE " + navigationItemOrder + " END";
    return DB.SELECT(
        "'" + elementType + "' AS element_type",
        elementId,
        title,
        path,
        modified,
        draft,
        "w.workflow_id",
        "CASE WHEN w.workflow_id IS NULL THEN 0 ELSE 1 END AS tracking_priority",
        "w.stage",
        "w.periodic_review_start_date",
        "w.next_periodic_review_date",
        "w.notifications_enabled",
        hierarchyParentId + " AS hierarchy_parent_id",
        hierarchyDepth + " AS hierarchy_depth",
        hierarchySortOrder + " AS hierarchy_sort_order",
        "COALESCE(" + navigationTabGroup + ", " + navigationItemGroup + ") AS navigation_group",
        "COALESCE(" + navigationTabTitle + ", " + navigationItemTitle + ") AS navigation_title",
        "COALESCE(" + navigationTabLink + ", " + navigationItemLink + ") AS navigation_link",
        navigationOrder + " AS navigation_order")
        .FROM(table).AS(alias)
        .LEFT_JOIN("documentation_workflows w")
        .ON("w.element_type = '" + elementType + "' AND w.element_id = " + idColumn);
  }

  private static String hierarchyExpression(String elementType, String idColumn, String column) {
    if (!"pages".equals(elementType)) {
      return "NULL";
    }
    return "(SELECT h." + column + " FROM web_page_hierarchy h WHERE h.web_page_id = " + idColumn + ")";
  }

  private static ContentQualityItem buildRecord(ResultSet rs) {
    try {
      ContentQualityItem record = new ContentQualityItem();
      record.setElementType(rs.getString("element_type"));
      record.setElementId(rs.getLong("element_id"));
      record.setTitle(rs.getString("title"));
      record.setPath(rs.getString("path"));
      record.setModified(rs.getTimestamp("modified"));
      record.setDraft(rs.getBoolean("is_draft"));
      long workflowId = rs.getLong("workflow_id");
      record.setWorkflowId(rs.wasNull() ? null : workflowId);
      record.setWorkflowStage(rs.getString("stage"));
      record.setPeriodicReviewStartDate(rs.getDate("periodic_review_start_date"));
      record.setNextPeriodicReviewDate(rs.getDate("next_periodic_review_date"));
      record.setNotificationsEnabled(rs.getBoolean("notifications_enabled"));
      long hierarchyParentId = rs.getLong("hierarchy_parent_id");
      record.setHierarchyParentId(rs.wasNull() ? null : hierarchyParentId);
      int hierarchyDepth = rs.getInt("hierarchy_depth");
      record.setHierarchyDepth(rs.wasNull() ? null : hierarchyDepth);
      int hierarchySortOrder = rs.getInt("hierarchy_sort_order");
      record.setHierarchySortOrder(rs.wasNull() ? null : hierarchySortOrder);
      record.setNavigationGroup(rs.getString("navigation_group"));
      record.setNavigationTitle(rs.getString("navigation_title"));
      record.setNavigationLink(rs.getString("navigation_link"));
      int navigationOrder = rs.getInt("navigation_order");
      record.setNavigationOrder(rs.wasNull() ? null : navigationOrder);
      return record;
    } catch (SQLException e) {
      LOG.error("buildRecord", e);
      return null;
    }
  }

  private static ContentQualityStats buildStats(ResultSet rs) {
    try {
      return new ContentQualityStats(rs.getLong("total"), rs.getLong("tracked"), rs.getLong("overdue"),
          rs.getLong("stale"), rs.getLong("review_due"));
    } catch (SQLException e) {
      LOG.error("buildStats", e);
      return new ContentQualityStats(0, 0, 0, 0, 0);
    }
  }

  public record ContentQualityStats(long total, long tracked, long overdue, long stale, long reviewDue) {
  }
}
