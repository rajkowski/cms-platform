/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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
package com.zeroio.platform.presentation.services;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.CustomFieldListJSONCommand;
import com.simisinc.platform.application.items.CheckCollectionPermissionCommand;
import com.simisinc.platform.application.items.LoadItemCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.domain.model.items.Item;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.domain.model.items.ItemVersion;
import com.zeroio.platform.infrastructure.persistence.items.ItemVersionRepository;
import com.zeroio.platform.infrastructure.persistence.items.ItemVersionSpecification;

/**
 * Returns version history for a single item.
 *
 * @author matt rajkowski
 * @created 7/24/26 8:00 AM
 */
public class ItemVersionsAjax extends GenericJsonService {

  @Override
  public JsonServiceContext get(JsonServiceContext context) {
    long itemId = context.getParameterAsLong("itemId", -1L);
    if (itemId <= 0) {
      return context.writeError("Invalid item ID");
    }

    if (!isAuthorized(context, itemId)) {
      return context.writeError("Permission denied");
    }

    ItemVersionSpecification specification = new ItemVersionSpecification();
    specification.setItemId(itemId);
    List<ItemVersion> versions = ItemVersionRepository.findAll(specification, new DataConstraints());
    Map<Long, User> userMap = getUserMap(versions);

    Item item = LoadItemCommand.loadItemById(itemId);
    long currentEditorId = item.getModifiedBy() > 0 ? item.getModifiedBy() : item.getCreatedBy();
    User currentEditor = currentEditorId > 0 ? UserRepository.findByUserId(currentEditorId) : null;
    StringBuilder json = new StringBuilder();
    json.append("{\"current\":");
    appendCurrentItemJson(json, item, currentEditor);
    json.append(",\"versions\":[");
    boolean first = true;
    for (ItemVersion version : versions) {
      if (!first) {
        json.append(",");
      }
      first = false;
      appendVersionJson(json, version, userMap.get(version.getCreatedBy()));
    }
    json.append("]}");

    return context.writeOk(json.toString());
  }

  private static boolean isAuthorized(JsonServiceContext context, long itemId) {
    Item item = LoadItemCommand.loadItemById(itemId);
    if (item == null) {
      return false;
    }
    Item authorizedItem = LoadItemCommand.loadItemByUniqueIdForAuthorizedUser(item.getUniqueId(), context.getUserId());
    return authorizedItem != null
        && CheckCollectionPermissionCommand.userHasEditPermission(item.getCollectionId(), context.getUserId());
  }

  private static Map<Long, User> getUserMap(List<ItemVersion> versions) {
    Map<Long, User> userMap = new HashMap<>();
    Set<Long> userIds = new HashSet<>();
    for (ItemVersion version : versions) {
      if (version.getCreatedBy() > 0) {
        userIds.add(version.getCreatedBy());
      }
    }
    for (Long userId : userIds) {
      User user = UserRepository.findByUserId(userId);
      if (user != null) {
        userMap.put(userId, user);
      }
    }
    return userMap;
  }

  private static void appendCurrentItemJson(StringBuilder json, Item item, User currentEditor) {
    json.append("{");
    json.append("\"name\":\"").append(JsonCommand.toJson(StringUtils.defaultString(item.getName()))).append("\",");
    json.append("\"created\":\"")
        .append(item.getModified() != null ? item.getModified().toString()
            : item.getCreated() != null ? item.getCreated().toString() : "")
        .append("\",");
    json.append("\"createdByName\":\"").append(JsonCommand.toJson(currentEditor != null
        ? StringUtils.defaultString(currentEditor.getFullName()) : "")).append("\",");
    json.append("\"versionData\":\"").append(JsonCommand.toJson(buildCurrentVersionData(item))).append("\"");
    json.append("}");
  }

  private static String buildCurrentVersionData(Item item) {
    StringBuilder json = new StringBuilder();
    json.append("{");
    appendJsonText(json, "name", item.getName());
    appendJsonText(json, "summary", item.getSummary());
    appendJsonText(json, "description", item.getDescription());
    appendJsonText(json, "location_name", item.getLocation());
    appendJsonText(json, "street", item.getStreet());
    appendJsonText(json, "address_line_2", item.getAddressLine2());
    appendJsonText(json, "address_line_3", item.getAddressLine3());
    appendJsonText(json, "city", item.getCity());
    appendJsonText(json, "state", item.getState());
    appendJsonText(json, "postal_code", item.getPostalCode());
    appendJsonText(json, "county", item.getCounty());
    appendJsonText(json, "country", item.getCountry());
    appendJsonText(json, "phone_number", item.getPhoneNumber());
    appendJsonText(json, "email", item.getEmail());
    appendJsonText(json, "cost", item.getCost() != null ? item.getCost().toPlainString() : null);
    appendJsonText(json, "expected_date", item.getExpectedDate() != null ? item.getExpectedDate().toString() : null);
    appendJsonText(json, "start_date", item.getStartDate() != null ? item.getStartDate().toString() : null);
    appendJsonText(json, "end_date", item.getEndDate() != null ? item.getEndDate().toString() : null);
    appendJsonText(json, "expiration_date",
        item.getExpirationDate() != null ? item.getExpirationDate().toString() : null);
    appendJsonText(json, "url", item.getUrl());
    appendJsonText(json, "image_url", item.getImageUrl());
    appendJsonText(json, "barcode", item.getBarcode());
    appendJsonText(json, "keywords", item.getKeywords());
    json.append(",\"tags\":[");
    if (item.getTags() != null) {
      boolean firstTag = true;
      for (String tag : item.getTags()) {
        if (!firstTag) {
          json.append(",");
        }
        firstTag = false;
        json.append("\"").append(JsonCommand.toJson(StringUtils.defaultString(tag))).append("\"");
      }
    }
    json.append("]");
    String fieldValues = CustomFieldListJSONCommand.createJSONString(item.getCustomFieldList());
    json.append(",\"field_values\":").append(fieldValues != null ? fieldValues : "[]");
    json.append("}");
    return json.toString();
  }

  private static void appendJsonText(StringBuilder json, String name, String value) {
    if (json.length() > 1) {
      json.append(",");
    }
    json.append("\"").append(name).append("\":");
    if (value == null) {
      json.append("null");
    } else {
      json.append("\"").append(JsonCommand.toJson(value)).append("\"");
    }
  }

  private static void appendVersionJson(StringBuilder json, ItemVersion version, User user) {
    String createdByName = user != null ? StringUtils.defaultString(user.getFullName()) : "";
    json.append("{");
    json.append("\"versionId\":").append(version.getId()).append(",");
    json.append("\"itemId\":").append(version.getItemId()).append(",");
    json.append("\"name\":\"").append(JsonCommand.toJson(StringUtils.defaultString(version.getName()))).append("\",");
    json.append("\"createdBy\":").append(version.getCreatedBy()).append(",");
    json.append("\"createdByName\":\"").append(JsonCommand.toJson(createdByName)).append("\",");
    json.append("\"created\":\"").append(version.getCreated() != null ? version.getCreated().toString() : "").append("\",");
    json.append("\"versionData\":\"").append(JsonCommand.toJson(StringUtils.defaultString(version.getVersionData()))).append("\"");
    json.append("}");
  }
}
