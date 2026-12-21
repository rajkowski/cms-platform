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
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.AutoRollback;
import com.github.rajkowski.database.AutoStartTransaction;
import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.DataConstraints;
import com.github.rajkowski.database.DataResult;
import com.simisinc.platform.application.cms.LoadStylesheetCommand;
import com.simisinc.platform.domain.model.cms.Stylesheet;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.cache.CacheManager;

/**
 * Persists and retrieves style sheet objects
 *
 * @author matt rajkowski
 * @created 1/25/21 10:05 PM
 */
public class StylesheetRepository {

  private static Log LOG = LogFactory.getLog(StylesheetRepository.class);

  private static String TABLE_NAME = "stylesheets";
  private static String[] PRIMARY_KEY = new String[] { "stylesheet_id" };

  public static Stylesheet findById(long id) {
    if (id == -1) {
      return null;
    }
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("stylesheet_id = ?", id)
        .returnRecord(StylesheetRepository::buildRecord);
  }

  public static Stylesheet findByWebPageId(long webPageId) {
    if (webPageId > 0) {
      return DB.SELECT("*")
          .FROM(TABLE_NAME)
          .WHERE("web_page_id = ?", webPageId)
          .returnRecord(StylesheetRepository::buildRecord);
    }
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("web_page_id IS NULL")
        .returnRecord(StylesheetRepository::buildRecord);
  }

  public static List<Stylesheet> findAll() {
    DataResult<Stylesheet> result = DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WITH(new DataConstraints().setDefaultColumnToSortBy("stylesheet_id"))
        .returnDataResult(StylesheetRepository::buildRecord);
    return result.getRecords();
  }

  public static Stylesheet save(Stylesheet record) {
    if (record.getId() > -1) {
      if (StringUtils.isBlank(record.getCss())) {
        if (remove(record)) {
          return record;
        }
      }
      return update(record);
    }
    return add(record);
  }

  private static Stylesheet add(Stylesheet record) {
    Timestamp modified = new Timestamp(System.currentTimeMillis());
    long id = DB.INSERT().INTO(TABLE_NAME)
        .FIELD("web_page_id", record.getWebPageId() == -1 ? null : record.getWebPageId())
        .FIELD("css", StringUtils.trimToNull(record.getCss()))
        .FIELD("modified", modified)
        .execute();
    record.setId(id);
    if (record.getId() == -1) {
      LOG.error("An id was not set!");
      return null;
    }
    CacheManager.invalidateCurrentWorkspaceKey(CacheManager.STYLESHEET_WEB_PAGE_ID_CACHE, record.getWebPageId(), true);
    LoadStylesheetCommand.markStylesheetExists(record.getWebPageId(), true);
    record.setModified(modified);
    return record;
  }

  private static Stylesheet update(Stylesheet record) {
    Timestamp modified = new Timestamp(System.currentTimeMillis());
    boolean updated = DB.UPDATE(TABLE_NAME)
        .SET("css", StringUtils.trimToNull(record.getCss()))
        .SET("modified", modified)
        .WHERE("stylesheet_id = ?", record.getId())
        .execute();
    if (updated) {
      CacheManager.invalidateCurrentWorkspaceKey(CacheManager.STYLESHEET_WEB_PAGE_ID_CACHE, record.getWebPageId(), true);
      LoadStylesheetCommand.markStylesheetExists(record.getWebPageId(), true);
      record.setModified(modified);
      return record;
    }
    LOG.error("The update failed!");
    return null;
  }

  public static boolean remove(Stylesheet record) {
    try (Connection connection = DB.getConnection();
        AutoStartTransaction a = new AutoStartTransaction(connection);
        AutoRollback transaction = new AutoRollback(connection)) {
      // Delete the record
      DB.DELETE().FROM(TABLE_NAME).WHERE("stylesheet_id = ?", record.getId()).execute(connection);
      // Finish transaction
      transaction.commit();
      CacheManager.invalidateCurrentWorkspaceKey(CacheManager.STYLESHEET_WEB_PAGE_ID_CACHE, record.getWebPageId(), true);
      LoadStylesheetCommand.markStylesheetExists(record.getWebPageId(), false);
      return true;
    } catch (SQLException se) {
      LOG.error("SQLException: " + se.getMessage());
    }
    return false;
  }

  public static void removeAll(Connection connection, WebPage record) throws SQLException {
    if (record == null) {
      return;
    }
    DB.DELETE().FROM(TABLE_NAME).WHERE("web_page_id = ?", record.getId()).execute(connection);
  }

  private static Stylesheet buildRecord(ResultSet rs) {
    try {
      Stylesheet record = new Stylesheet();
      record.setId(rs.getLong("stylesheet_id"));
      record.setWebPageId(DB.getLong(rs, "web_page_id", -1));
      record.setCss(rs.getString("css"));
      record.setModified(rs.getTimestamp("modified"));
      return record;
    } catch (SQLException se) {
      LOG.error("buildRecord", se);
      return null;
    }
  }
}
