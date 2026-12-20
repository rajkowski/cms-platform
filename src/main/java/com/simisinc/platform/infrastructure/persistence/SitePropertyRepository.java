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

package com.simisinc.platform.infrastructure.persistence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.domain.model.SiteProperty;
import com.simisinc.platform.infrastructure.cache.CacheManager;

/**
 * Persists and retrieves site property objects
 *
 * @author matt rajkowski
 * @created 4/18/18 4:26 PM
 */
public class SitePropertyRepository {

  private static Log LOG = LogFactory.getLog(SitePropertyRepository.class);

  private static final String TABLE_NAME = "site_properties";
  private static String[] PRIMARY_KEY = new String[] { "property_id" };

  public static SiteProperty findByName(String name) {
    if (StringUtils.isBlank(name)) {
      return null;
    }
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("property_name = ?", name)
        .returnRecord(SitePropertyRepository::buildRecord);
  }

  public static List<SiteProperty> findAllByPrefix(String prefix) {
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WHERE("property_name LIKE ?", prefix + ".%")
        .WITH(new DataConstraints().setDefaultColumnToSortBy("property_order, property_name").setUseCount(false))
        .returnDataResult(SitePropertyRepository::buildRecord).getRecords();
  }

  public static List<SiteProperty> findAll() {
    return DB.SELECT("*")
        .FROM(TABLE_NAME)
        .WITH(new DataConstraints().setDefaultColumnToSortBy("property_id"))
        .returnDataResult(SitePropertyRepository::buildRecord).getRecords();
  }

  public static SiteProperty save(SiteProperty record) {
    if (record.getId() > 0) {
      return update(record);
    }
    return add(record);
  }

  private static SiteProperty add(SiteProperty record) {
    long id = DB.INSERT().INTO(TABLE_NAME)
        .FIELD("property_order", 9999)
        .FIELD("property_label", record.getLabel())
        .FIELD("property_name", record.getName())
        .FIELD("property_value", StringUtils.trimToEmpty(record.getValue()))
        .FIELD("property_type", record.getType())
        .execute();
    if (id < 1) {
      return null;
    }
    record.setId(Math.toIntExact(id));
    return record;
  }

  private static SiteProperty update(SiteProperty record) {
    boolean updated = DB.UPDATE(TABLE_NAME)
        .SET("property_value", StringUtils.trimToEmpty(record.getValue()))
        .WHERE("property_id = ?", record.getId())
        .execute();
    if (updated) {
      return record;
    }
    return null;
  }

  /**
   * Saves the value of a site property identified by its name.
   *
   * @param propertyName  the name of the property to update
   * @param propertyValue the new value for the property
   * @return {@code true} if the update was successful, {@code false} otherwise
   */
  public static boolean saveValue(String propertyName, String propertyValue) {
    boolean updated = DB.UPDATE(TABLE_NAME)
        .SET("property_value", StringUtils.trimToEmpty(propertyValue))
        .WHERE("property_name = ?", propertyName)
        .execute().booleanValue();
    if (updated) {
      String prefix = propertyName.contains(".") ? propertyName.substring(0, propertyName.indexOf('.')) : propertyName;
      CacheManager.invalidateCurrentWorkspaceKey(CacheManager.SYSTEM_PROPERTY_PREFIX_CACHE, prefix, true);
    }
    return updated;
  }

  public static boolean saveAll(String prefix, List<SiteProperty> sitePropertyList) {
    // Save the validated entries
    for (SiteProperty siteProperty : sitePropertyList) {
      // Check the property type
      if ("disabled".equals(siteProperty.getType())) {
        // The system rule is to skip disabled properties
        continue;
      }
      // Update the property
      SiteProperty updated = SitePropertyRepository.save(siteProperty);
      if (updated == null) {
        return false;
      }
    }
    // Expire the cache for the prefixes
    String[] prefixList = prefix.split(",");
    for (String thisPrefix : prefixList) {
      // The cache is at the root level of the prefix
      if (thisPrefix.contains(".")) {
        thisPrefix = thisPrefix.substring(0, thisPrefix.indexOf("."));
      }
      LOG.debug("Resetting prefix: " + thisPrefix);
      CacheManager.invalidateCurrentWorkspaceKey(CacheManager.SYSTEM_PROPERTY_PREFIX_CACHE, thisPrefix, true);
    }
    return true;
  }

  private static SiteProperty buildRecord(ResultSet rs) {
    try {
      SiteProperty record = new SiteProperty();
      record.setId(rs.getInt("property_id"));
      record.setPropertyOrder(rs.getInt("property_order"));
      record.setLabel(rs.getString("property_label"));
      record.setName(rs.getString("property_name"));
      record.setValue(rs.getString("property_value"));
      record.setType(rs.getString("property_type"));
      // Override values from the system environment
      record.setValue(LoadSitePropertyCommand.getValueBasedOnEnvironment(record));
      return record;
    } catch (SQLException se) {
      LOG.error("buildRecord", se);
      return null;
    }
  }
}
