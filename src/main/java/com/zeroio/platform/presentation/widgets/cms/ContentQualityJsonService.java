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

package com.zeroio.platform.presentation.widgets.cms;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.domain.model.cms.ContentQualityItem;
import com.zeroio.platform.infrastructure.permission.Permission;
import com.zeroio.platform.infrastructure.persistence.cms.ContentQualityRepository;
import com.zeroio.platform.infrastructure.persistence.cms.ContentQualityRepository.ContentQualityStats;

/**
 * Supplies the visual content editor's unified quality dashboard.
 *
 * @author matt rajkowski
 * @created 12/28/26 3:20 PM
 */
public class ContentQualityJsonService extends GenericJsonService {

  static final long serialVersionUID = 1L;
  private static final Log LOG = LogFactory.getLog(ContentQualityJsonService.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  @Override
  public JsonServiceContext get(JsonServiceContext context) {
    if (!Permission.check("cms.content-quality.read", context.getUserSession())) {
      return context.writeError("Permission Denied");
    }
    try {
      String elementType = context.getParameter("elementType", "all");
      String search = context.getParameter("search");
      String sort = context.getParameter("sort", "recent");
      String view = context.getParameter("view", "list");
      int offset = Math.max(0, context.getParameterAsInt("offset", 0));
      int limit = Math.min(1000, Math.max(1, context.getParameterAsInt("limit", 50)));
      List<ContentQualityItem> items = ContentQualityRepository.findAll(elementType, search, sort, view, offset, limit);
      ContentQualityStats stats = ContentQualityRepository.getStats();

      Map<String, Object> data = new LinkedHashMap<>();
      data.put("items", items.stream().map(this::toMap).toList());
      data.put("stats", Map.of(
          "total", stats.total(),
          "tracked", stats.tracked(),
          "overdue", stats.overdue(),
          "stale", stats.stale(),
          "reviewDue", stats.reviewDue()));
      data.put("meta", Map.of("offset", offset, "limit", limit, "hasMore", items.size() == limit));
      return context.writeOk(MAPPER.writeValueAsString(data));
    } catch (Exception e) {
      LOG.error("Unable to load content quality data", e);
      return context.writeError("The content quality dashboard could not be loaded");
    }
  }

  private Map<String, Object> toMap(ContentQualityItem item) {
    Map<String, Object> values = new LinkedHashMap<>();
    values.put("elementType", item.getElementType());
    values.put("elementId", item.getElementId());
    values.put("title", item.getTitle());
    values.put("path", item.getPath());
    values.put("modified", item.getModified() == null ? null : item.getModified().getTime());
    values.put("draft", item.getDraft());
    values.put("workflowId", item.getWorkflowId());
    values.put("workflowStage", item.getWorkflowStage());
    values.put("periodicReviewStartDate",
        item.getPeriodicReviewStartDate() == null ? null : item.getPeriodicReviewStartDate().toString());
    values.put("nextPeriodicReviewDate",
        item.getNextPeriodicReviewDate() == null ? null : item.getNextPeriodicReviewDate().toString());
    values.put("notificationsEnabled", item.getNotificationsEnabled());
    values.put("hierarchyParentId", item.getHierarchyParentId());
    values.put("hierarchyDepth", item.getHierarchyDepth());
    values.put("hierarchySortOrder", item.getHierarchySortOrder());
    values.put("navigationGroup", item.getNavigationGroup());
    values.put("navigationTitle", item.getNavigationTitle());
    values.put("navigationLink", item.getNavigationLink());
    values.put("navigationOrder", item.getNavigationOrder());
    return values;
  }
}
