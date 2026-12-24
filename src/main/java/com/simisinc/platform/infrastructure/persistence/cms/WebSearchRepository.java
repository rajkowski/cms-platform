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
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.github.rajkowski.database.DB;
import com.simisinc.platform.domain.model.cms.WebSearch;

/**
 * Persists and retrieves web search objects
 *
 * @author matt rajkowski
 * @created 3/5/2021 2:00 PM
 */
public class WebSearchRepository {

  private static Log LOG = LogFactory.getLog(WebSearchRepository.class);

  private static String TABLE_NAME = "web_searches";
  private static final int RECENT_SEARCH_LIMIT = 10;

  public static List<ObjectNode> findDailySearchUsage(LocalDate startDate, LocalDate endDate) {
    String sql = "SELECT TO_CHAR(search_date::date, 'YYYY-MM-DD') AS search_day, COUNT(*) AS search_count " +
        "FROM web_searches " +
        "WHERE search_date >= ? " +
        "AND search_date < ? " +
        "AND query IS NOT NULL " +
        "AND TRIM(query) <> '' " +
        "GROUP BY search_date::date " +
        "ORDER BY search_date::date";
    List<ObjectNode> records = new ArrayList<>();
    try (Connection connection = DB.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setTimestamp(1, Timestamp.valueOf(startDate.atStartOfDay()));
      statement.setTimestamp(2, Timestamp.valueOf(endDate.plusDays(1).atStartOfDay()));
      try (ResultSet resultSet = statement.executeQuery()) {
        while (resultSet.next()) {
          ObjectNode node = com.fasterxml.jackson.databind.node.JsonNodeFactory.instance.objectNode();
          node.put("date", resultSet.getString("search_day"));
          node.put("searches", resultSet.getLong("search_count"));
          records.add(node);
        }
      }
    } catch (SQLException e) {
      LOG.error("Unable to retrieve daily web search usage", e);
    }
    return records;
  }

  public static List<ObjectNode> findRecentSearchTerms(LocalDate startDate, LocalDate endDate, int limit) {
    String sql = "SELECT MIN(query) AS query, COUNT(*) AS search_count, MAX(search_date) AS last_search " +
        "FROM web_searches " +
        "WHERE search_date >= ? " +
        "AND search_date < ? " +
        "AND query IS NOT NULL " +
        "AND TRIM(query) <> '' " +
        "GROUP BY LOWER(TRIM(query)) " +
        "ORDER BY last_search DESC " +
        "LIMIT ?";
    List<ObjectNode> records = new ArrayList<>();
    try (Connection connection = DB.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setTimestamp(1, Timestamp.valueOf(startDate.atStartOfDay()));
      statement.setTimestamp(2, Timestamp.valueOf(endDate.plusDays(1).atStartOfDay()));
      statement.setInt(3, Math.max(1, limit));
      try (ResultSet resultSet = statement.executeQuery()) {
        while (resultSet.next()) {
          ObjectNode node = com.fasterxml.jackson.databind.node.JsonNodeFactory.instance.objectNode();
          node.put("query", resultSet.getString("query"));
          node.put("searches", resultSet.getLong("search_count"));
          Timestamp lastSearch = resultSet.getTimestamp("last_search");
          node.put("lastSearch", lastSearch != null ? lastSearch.toInstant().toString() : null);
          records.add(node);
        }
      }
    } catch (SQLException e) {
      LOG.error("Unable to retrieve recent web search terms", e);
    }
    return records;
  }

  public static long countUniqueSearchTerms(LocalDate startDate, LocalDate endDate) {
    String sql = "SELECT COUNT(DISTINCT LOWER(TRIM(query))) " +
        "FROM web_searches " +
        "WHERE search_date >= ? " +
        "AND search_date < ? " +
        "AND query IS NOT NULL " +
        "AND TRIM(query) <> ''";
    try (Connection connection = DB.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setTimestamp(1, Timestamp.valueOf(startDate.atStartOfDay()));
      statement.setTimestamp(2, Timestamp.valueOf(endDate.plusDays(1).atStartOfDay()));
      try (ResultSet resultSet = statement.executeQuery()) {
        if (resultSet.next()) {
          return resultSet.getLong(1);
        }
      }
    } catch (SQLException e) {
      LOG.error("Unable to count unique web search terms", e);
    }
    return 0;
  }

  public static List<String> findRecentQueries(long userId, String sessionId) {
    if (userId < 1 && StringUtils.isBlank(sessionId)) {
      return new ArrayList<>();
    }

    StringBuilder sql = new StringBuilder()
        .append("SELECT query, MAX(search_id) AS latest_search_id ")
        .append("FROM web_searches ")
        .append("WHERE query IS NOT NULL ")
        .append("AND TRIM(query) <> '' ");
    if (userId > 0) {
      sql.append("AND created_by = ? ");
    } else {
      sql.append("AND created_by IS NULL ")
          .append("AND session_id = ? ");
    }
    sql.append("GROUP BY query ")
        .append("ORDER BY latest_search_id DESC ")
        .append("LIMIT ?");

    List<String> queryList = new ArrayList<>();
    try (Connection connection = DB.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql.toString())) {
      if (userId > 0) {
        statement.setLong(1, userId);
      } else {
        statement.setString(1, sessionId);
      }
      statement.setInt(2, RECENT_SEARCH_LIMIT);
      try (ResultSet resultSet = statement.executeQuery()) {
        while (resultSet.next()) {
          String query = StringUtils.trimToNull(resultSet.getString("query"));
          if (query != null) {
            queryList.add(query);
          }
        }
      }
    } catch (SQLException e) {
      LOG.error("Unable to retrieve recent web searches", e);
    }
    return queryList;
  }

  public static WebSearch save(WebSearch record) {
    return add(record);
  }

  private static WebSearch add(WebSearch record) {
    record.setId(DB.INSERT().INTO(TABLE_NAME)
        .FIELD("page_path", StringUtils.truncate(record.getPagePath(), 255))
        .FIELD("query", StringUtils.truncate(StringUtils.trimToNull(record.getQuery()), 255))
        .FIELD("ip_address", StringUtils.truncate(record.getIpAddress(), 200))
        .FIELD("session_id", record.getSessionId())
        .FIELD("is_logged_in", record.getIsLoggedIn())
        .FIELD_UNLESS_MATCHES("created_by", record.getCreatedBy(), -1L)
        .FIELD_UNLESS_MATCHES("region", record.getRegion(), -1L)
        .execute());
    if (record.getId() == -1) {
      LOG.error("An id was not set!");
      return null;
    }
    return record;
  }

  public static boolean remove(WebSearch record) {
    return DB.DELETE()
        .FROM(TABLE_NAME)
        .WHERE("search_id = ?", record.getId())
        .execute();
  }
}
