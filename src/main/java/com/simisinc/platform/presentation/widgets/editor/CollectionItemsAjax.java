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

package com.simisinc.platform.presentation.widgets.editor;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.CustomField;
import com.simisinc.platform.domain.model.items.Category;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.domain.model.items.Item;
import com.simisinc.platform.infrastructure.persistence.items.CategoryRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemSpecification;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Returns items/records for a collection in the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:45 PM
 */
public class CollectionItemsAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908904L;
  private static Log LOG = LogFactory.getLog(CollectionItemsAjax.class);

  // GET method
  public WidgetContext execute(WidgetContext context) {

    LOG.debug("CollectionItemsAjax...");

    // Check permissions
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      LOG.debug("No permission to access collection items");
      context.setJson("{\"error\":\"Permission denied\"}");
      return context;
    }

    // Get the collection unique ID
    String uniqueId = context.getParameter("uniqueId");
    if (StringUtils.isBlank(uniqueId)) {
      context.setJson("{\"error\":\"Collection uniqueId is required\"}");
      return context;
    }

    // Retrieve the collection
    Collection collection = CollectionRepository.findByUniqueId(uniqueId);
    if (collection == null) {
      context.setJson("{\"error\":\"Collection not found\"}");
      return context;
    }

    // Get pagination parameters
    int limit = context.getParameterAsInt("limit", 20);
    int offset = context.getParameterAsInt("offset", 0);

    // Retrieve items for this collection
    ItemSpecification specification = new ItemSpecification();
    specification.setCollectionId(collection.getId());
    specification.setForUserId(context.getUserId());
    DataConstraints constraints = new DataConstraints(offset, limit);
    List<Item> itemList = ItemRepository.findAll(specification, constraints);

    Map<Long, Category> categoryMap = new LinkedHashMap<>();
    for (Category category : CategoryRepository.findAllByCollectionId(collection.getId())) {
      categoryMap.put(category.getId(), category);
    }

    // Build JSON response
    StringBuilder sb = new StringBuilder();
    sb.append("{\"items\":[");

    boolean first = true;
    for (Item item : itemList) {
      if (!first) {
        sb.append(",");
      }
      sb.append(JsonCommand.createJsonNode(toRecordMap(item, collection, categoryMap)));
      first = false;
    }

    sb.append("],");
    sb.append("\"count\":").append(itemList.size()).append(",");
    sb.append("\"offset\":").append(offset).append(",");
    sb.append("\"limit\":").append(limit);
    sb.append("}");

    context.setJson(sb.toString());
    return context;
  }

  private static Map<String, Object> toRecordMap(Item item, Collection collection, Map<Long, Category> categoryMap) {
    Map<String, Object> record = new LinkedHashMap<>();
    record.put("id", item.getId());
    record.put("datasetId", item.getDatasetId());
    record.put("collectionId", item.getCollectionId());
    record.put("categoryId", item.getCategoryId());
    record.put("categoryIdList", item.getCategoryIdList() == null ? new Long[0] : item.getCategoryIdList());
    Category category = categoryMap.get(item.getCategoryId());
    record.put("category", category == null ? "" : category.getName());
    record.put("uniqueId", text(item.getUniqueId()));
    record.put("name", text(item.getName()));
    record.put("summary", text(item.getSummary()));
    record.put("textSummary", text(item.getSummary()));
    record.put("description", text(item.getDescription()));
    record.put("textDescription", text(item.getDescription()));
    record.put("createdBy", item.getCreatedBy());
    record.put("created", timestamp(item.getCreated()));
    record.put("modifiedBy", item.getModifiedBy());
    record.put("modified", timestamp(item.getModified()));
    record.put("archivedBy", item.getArchivedBy());
    record.put("archived", timestamp(item.getArchived()));
    record.put("approvedBy", item.getApprovedBy());
    record.put("approved", timestamp(item.getApproved()));
    record.put("latitude", item.getLatitude());
    record.put("longitude", item.getLongitude());
    record.put("geopoint", item.hasGeoPoint() ? item.getLatitude() + ", " + item.getLongitude() : "");
    record.put("geoJSON", text(item.getGeoJSON()));
    record.put("location", text(item.getLocation()));
    record.put("street", text(item.getStreet()));
    record.put("addressLine2", text(item.getAddressLine2()));
    record.put("addressLine3", text(item.getAddressLine3()));
    record.put("city", text(item.getCity()));
    record.put("state", text(item.getState()));
    record.put("country", text(item.getCountry()));
    record.put("postalCode", text(item.getPostalCode()));
    record.put("county", text(item.getCounty()));
    record.put("phoneNumber", text(item.getPhoneNumber()));
    record.put("email", text(item.getEmail()));
    record.put("cost", decimal(item.getCost()));
    record.put("expectedDate", timestamp(item.getExpectedDate()));
    record.put("startDate", timestamp(item.getStartDate()));
    record.put("endDate", timestamp(item.getEndDate()));
    record.put("expirationDate", timestamp(item.getExpirationDate()));
    record.put("url", text(item.getUrl()));
    record.put("urlText", text(item.getUrlText()));
    record.put("image", text(item.getImageUrl()));
    record.put("imageUrl", text(item.getImageUrl()));
    record.put("barcode", text(item.getBarcode()));
    record.put("keywords", text(item.getKeywords()));
    record.put("assignedTo", item.getAssignedTo());
    record.put("assigned", timestamp(item.getAssigned()));
    record.put("source", text(item.getSource()));
    record.put("ipAddress", text(item.getIpAddress()));
    record.put("datasetSyncDate", timestamp(item.getDatasetSyncDate()));
    record.put("datasetKeyValue", text(item.getDatasetKeyValue()));
    record.put("tags", item.getTags() == null ? new String[0] : item.getTags());
    record.put("customFields", customFieldValues(item, collection));
    return record;
  }

  private static Map<String, String> customFieldValues(Item item, Collection collection) {
    Map<String, String> values = new LinkedHashMap<>();
    if (collection.getCustomFieldList() != null) {
      for (CustomField field : collection.getCustomFieldList().values()) {
        if (field != null && StringUtils.isNotBlank(field.getName())) {
          values.put(field.getName(), "");
        }
      }
    }
    if (item.getCustomFieldList() != null) {
      for (CustomField field : item.getCustomFieldList().values()) {
        if (field != null && StringUtils.isNotBlank(field.getName())) {
          values.put(field.getName(), StringUtils.defaultString(field.getValue()));
        }
      }
    }
    return values;
  }

  private static String timestamp(Timestamp value) {
    return value == null ? "" : value.toInstant().toString();
  }

  private static String decimal(BigDecimal value) {
    return value == null ? "" : value.toPlainString();
  }

  private static String text(String value) {
    return StringUtils.defaultString(value);
  }
}
