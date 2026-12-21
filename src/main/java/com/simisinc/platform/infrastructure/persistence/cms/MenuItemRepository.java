/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.infrastructure.persistence.cms;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.CastType;
import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.DataConstraints;
import com.github.rajkowski.database.DataResult;
import com.github.rajkowski.database.Insert;
import com.github.rajkowski.database.Update;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.MenuItem;
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.domain.model.cms.WebPage;

/**
 * Persists and retrieves menu item objects
 *
 * @author matt rajkowski
 * @created 5/1/18 11:43 AM
 */
public class MenuItemRepository {

  private static final String[] PRIMARY_KEY = new String[] { "menu_item_id" };
  private static String TABLE_NAME = "menu_items";

  private static Log LOG = LogFactory.getLog(MenuItemRepository.class);

  public static MenuItem findById(long id) {
    if (id == -1) {
      return null;
    }
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("menu_item_id = ?", id)
        .returnRecord(MenuItemRepository::buildRecord);
  }

  public static MenuItem findByLink(String link) {
    if (link == null) {
      return null;
    }
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("link = ?", link)
        .returnRecord(MenuItemRepository::buildRecord);
  }

  public static List<MenuItem> findAll() {
    DataResult<MenuItem> result = DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WITH(new DataConstraints().setDefaultColumnToSortBy("menu_tab_id, item_order, menu_item_id"))
        .returnDataResult(MenuItemRepository::buildRecord);
    return result.getRecords();
  }

  public static List<MenuItem> findAllByMenuTab(MenuTab menuTab) {
    DataResult<MenuItem> result = DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("menu_tab_id = ?", menuTab.getId())
        .WITH(new DataConstraints().setDefaultColumnToSortBy("item_order, menu_item_id").setUseCount(false))
        .returnDataResult(MenuItemRepository::buildRecord);
    return result.getRecords();
  }

  private static PreparedStatement createPreparedStatementAllActiveByMenuTab(Connection connection, MenuTab menuTab)
      throws SQLException {
    String SQL_QUERY = "SELECT * " +
        "FROM menu_items " +
        "WHERE draft = ? AND enabled = ? " +
        "AND menu_tab_id = ? " +
        "ORDER BY item_order, menu_item_id";
    PreparedStatement pst = connection.prepareStatement(SQL_QUERY);
    pst.setBoolean(1, false);
    pst.setBoolean(2, true);
    pst.setLong(3, menuTab.getId());
    return pst;
  }

  public static List<MenuItem> findAllActiveByMenuTab(MenuTab menuTab) {
    List<MenuItem> records = null;
    try (Connection connection = DB.getConnection();
        PreparedStatement pst = createPreparedStatementAllActiveByMenuTab(connection, menuTab);
        ResultSet rs = pst.executeQuery()) {
      records = new ArrayList<>();
      while (rs.next()) {
        records.add(buildRecord(rs));
      }
    } catch (SQLException se) {
      LOG.error("SQLException: " + se.getMessage());
    }
    return records;
  }

  public static MenuItem save(MenuItem record) {
    if (record.getId() > -1) {
      return update(record);
    }
    return add(record);
  }

  public static MenuItem add(MenuItem record) {
    try {
      return add(record, null);
    } catch (SQLException se) {
      LOG.error("Unable to add menu item: " + se.getMessage(), se);
      return null;
    }
  }

  static MenuItem add(MenuItem record, Connection connection) throws SQLException {
    Insert insert = DB.INSERT().INTO(TABLE_NAME)
        .FIELD("menu_tab_id", record.getMenuTabId())
        .FIELD("item_order", record.getItemOrder())
        .FIELD("name", StringUtils.trimToNull(record.getName()))
        .FIELD("link", StringUtils.trimToNull(record.getLink()))
        .FIELD("icon", StringUtils.trimToNull(record.getIcon()))
        .FIELD("page_title", StringUtils.trimToNull(record.getPageTitle()))
        .FIELD("page_keywords", StringUtils.trimToNull(record.getPageKeywords()))
        .FIELD("page_description", StringUtils.trimToNull(record.getPageDescription()))
        .FIELD("draft", record.isDraft())
        .FIELD("enabled", record.isEnabled())
        .FIELD("comments", StringUtils.trimToNull(record.getComments()))
        .FIELD_UNLESS_NULL("roles", JsonCommand.toJsonArray(record.getRoles()), CastType.JSONB)
        .FIELD_UNLESS_NULL("groups", JsonCommand.toJsonArray(record.getGroups()), CastType.JSONB);
    long id = connection == null ? insert.execute() : insert.execute(connection);
    record.setId(id);
    if (record.getId() == -1) {
      LOG.error("An id was not set!");
      return null;
    }
    return record;
  }

  public static MenuItem update(MenuItem record) {
    try {
      return update(record, null);
    } catch (SQLException se) {
      LOG.error("Unable to update menu item: " + se.getMessage(), se);
      return null;
    }
  }

  static MenuItem update(MenuItem record, Connection connection) throws SQLException {
    Update update = DB.UPDATE(TABLE_NAME)
        .SET("menu_tab_id", record.getMenuTabId())
        .SET("item_order", record.getItemOrder())
        .SET("name", StringUtils.trimToNull(record.getName()))
        .SET("link", StringUtils.trimToNull(record.getLink()))
        .SET("icon", StringUtils.trimToNull(record.getIcon()))
        .SET("page_title", StringUtils.trimToNull(record.getPageTitle()))
        .SET("page_keywords", StringUtils.trimToNull(record.getPageKeywords()))
        .SET("page_description", StringUtils.trimToNull(record.getPageDescription()))
        .SET("draft", record.isDraft())
        .SET("enabled", record.isEnabled())
        .SET("comments", StringUtils.trimToNull(record.getComments()))
        .SET("roles", JsonCommand.toJsonArray(record.getRoles()), CastType.JSONB)
        .SET("groups", JsonCommand.toJsonArray(record.getGroups()), CastType.JSONB)
        .WHERE("menu_item_id = ?", record.getId());
    boolean updated = connection == null ? update.execute() : update.execute(connection);
    if (updated) {
      return record;
    }
    LOG.error("The update failed!");
    return null;
  }

  public static boolean remove(MenuItem record) {
    return DB.DELETE().FROM(TABLE_NAME).WHERE("menu_item_id = ?", record.getId()).execute();
  }

  public static void removeAll(Connection connection, MenuTab record) throws SQLException {
    DB.DELETE().FROM(TABLE_NAME).WHERE("menu_tab_id = ?", record.getId()).execute(connection);
  }

  public static void removeAll(Connection connection, WebPage record) throws SQLException {
    if (record == null) {
      return;
    }
    // Delete all menu items linked to this web page
    DB.DELETE().FROM(TABLE_NAME).WHERE("link = ?", record.getLink()).execute(connection);
  }

  private static PreparedStatement createPreparedStatementNextTabOrder(Connection connection, MenuTab menuTab) throws SQLException {
    String SQL_QUERY = "SELECT max(item_order) " +
        "FROM menu_items " +
        "WHERE menu_tab_id = ?";
    PreparedStatement pst = connection.prepareStatement(SQL_QUERY);
    pst.setLong(1, menuTab.getId());
    return pst;
  }

  public static int getNextTabOrder(MenuTab menuTab) {
    int maxId = 0;
    try (Connection connection = DB.getConnection();
        PreparedStatement pst = createPreparedStatementNextTabOrder(connection, menuTab);
        ResultSet rs = pst.executeQuery()) {
      if (rs.next()) {
        maxId = rs.getInt(1) + 1;
      }
    } catch (SQLException se) {
      LOG.error("SQLException: " + se.getMessage());
    }
    return maxId;
  }

  private static MenuItem buildRecord(ResultSet rs) {
    try {
      MenuItem record = new MenuItem();
      record.setId(rs.getLong("menu_item_id"));
      record.setMenuTabId(rs.getLong("menu_tab_id"));
      record.setItemOrder(rs.getInt("item_order"));
      record.setName(rs.getString("name"));
      record.setLink(rs.getString("link"));
      record.setIcon(rs.getString("icon"));
      record.setPageTitle(rs.getString("page_title"));
      record.setPageKeywords(rs.getString("page_keywords"));
      record.setPageDescription(rs.getString("page_description"));
      record.setDraft(rs.getBoolean("draft"));
      record.setEnabled(rs.getBoolean("enabled"));
      record.setComments(rs.getString("comments"));
      record.setRoles(JsonCommand.fromJsonArray(rs.getString("roles")));
      record.setGroups(JsonCommand.fromJsonArray(rs.getString("groups")));
      return record;
    } catch (SQLException se) {
      LOG.error("buildRecord", se);
      return null;
    }
  }
}
