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

import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.items.CollectionTableColumnsCommand;
import com.simisinc.platform.application.CustomFieldListJSONCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.application.items.LoadCollectionRelationshipListCommand;
import com.simisinc.platform.domain.model.CustomField;
import com.simisinc.platform.domain.model.Group;
import com.simisinc.platform.domain.model.items.Category;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.domain.model.items.CollectionGroup;
import com.simisinc.platform.domain.model.items.CollectionRelationship;
import com.simisinc.platform.domain.model.items.CollectionTab;
import com.simisinc.platform.infrastructure.persistence.GroupRepository;
import com.simisinc.platform.infrastructure.persistence.items.CategoryRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionTabRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Returns collection details for the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:30 PM
 */
public class CollectionDetailsAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908902L;
  private static Log LOG = LogFactory.getLog(CollectionDetailsAjax.class);

  // GET method
  public WidgetContext execute(WidgetContext context) {

    LOG.debug("CollectionDetailsAjax...");

    // Check permissions
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      LOG.debug("No permission to access collection details");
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

    // Build JSON response
    StringBuilder sb = new StringBuilder();
    sb.append("{");
    sb.append("\"id\":").append(collection.getId()).append(",");
    sb.append("\"name\":\"").append(JsonCommand.toJson(collection.getName())).append("\",");
    sb.append("\"uniqueId\":\"").append(JsonCommand.toJson(collection.getUniqueId())).append("\",");
    sb.append("\"description\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getDescription()))).append("\",");
    sb.append("\"allowsGuests\":").append(collection.getAllowsGuests()).append(",");
    sb.append("\"guestPrivacyType\":").append(collection.getGuestPrivacyType()).append(",");
    sb.append("\"hasAllowedGroups\":").append(collection.doAllowedGroupsCheck()).append(",");
    sb.append("\"itemCount\":").append(ItemRepository.countByCollectionId(collection.getId())).append(",");
    sb.append("\"categoryCount\":").append(CategoryRepository.countByCollectionId(collection.getId())).append(",");
    sb.append("\"showSearch\":").append(collection.getShowSearch()).append(",");
    sb.append("\"showListingsLink\":").append(collection.getShowListingsLink()).append(",");
    sb.append("\"icon\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getIcon()))).append("\",");
    sb.append("\"listingsLink\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getListingsLink()))).append("\",");
    sb.append("\"itemUrlText\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getItemUrlText()))).append("\",");

    Map<String, CustomField> tableColumns = CollectionTableColumnsCommand.getPossibleTableColumns();
    Map<String, CustomField> customFields = collection.getCustomFieldList();
    if (customFields != null) {
      tableColumns.putAll(customFields);
    }
    sb.append("\"tableColumns\":[");
    boolean firstTableColumn = true;
    for (CustomField field : tableColumns.values()) {
      if (field == null) {
        continue;
      }
      if (!firstTableColumn) {
        sb.append(",");
      }
      sb.append("{");
      sb.append("\"name\":\"").append(JsonCommand.toJson(field.getName())).append("\",");
      sb.append("\"label\":\"").append(JsonCommand.toJson(field.getLabel())).append("\",");
      sb.append("\"custom\":").append(customFields != null && customFields.containsKey(field.getName()));
      sb.append("}");
      firstTableColumn = false;
    }
    sb.append("],");

    sb.append("\"categories\":[");
    boolean firstCategory = true;
    List<Category> categories = CategoryRepository.findAllByCollectionId(collection.getId());
    if (categories != null) {
      for (Category category : categories) {
        if (!firstCategory) {
          sb.append(",");
        }
        sb.append("{");
        sb.append("\"id\":").append(category.getId()).append(",");
        sb.append("\"name\":\"").append(JsonCommand.toJson(category.getName())).append("\",");
        sb.append("\"uniqueId\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getUniqueId()))).append("\",");
        sb.append("\"description\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getDescription()))).append("\",");
        sb.append("\"icon\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getIcon()))).append("\",");
        sb.append("\"headerBgColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getHeaderBgColor()))).append("\",");
        sb.append("\"headerTextColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getHeaderTextColor()))).append("\",");
        sb.append("\"itemUrlText\":\"").append(JsonCommand.toJson(StringUtils.defaultString(category.getItemUrlText()))).append("\"");
        sb.append("}");
        firstCategory = false;
      }
    }
    sb.append("],");

    sb.append("\"tabs\":[");
    boolean firstTab = true;
    for (CollectionTab tab : CollectionTabRepository.findAllByCollectionId(collection.getId())) {
      if (!firstTab) {
        sb.append(",");
      }
      sb.append("{\"id\":").append(tab.getId())
          .append(",\"order\":").append(tab.getTabOrder())
          .append(",\"name\":\"").append(JsonCommand.toJson(tab.getName())).append("\"")
          .append(",\"link\":\"").append(JsonCommand.toJson(StringUtils.defaultString(tab.getLink()))).append("\"")
          .append(",\"enabled\":").append(tab.getEnabled()).append("}");
      firstTab = false;
    }
    sb.append("],");

    sb.append("\"activeTableColumns\":[");
    boolean firstActiveColumn = true;
    if (collection.getTableColumnsList() != null) {
      for (CustomField field : collection.getTableColumnsList().values()) {
        if (!firstActiveColumn) {
          sb.append(",");
        }
        sb.append("\"").append(JsonCommand.toJson(field.getName())).append("\"");
        firstActiveColumn = false;
      }
    }
    sb.append("],");

    sb.append("\"customFields\":");
    String customFieldsJson = CustomFieldListJSONCommand.createJSONString(collection.getCustomFieldList());
    sb.append(StringUtils.defaultIfBlank(customFieldsJson, "[]"));
    sb.append(",");

    if (context.getParameterAsBoolean("includeRecordCustomFields")) {
      Map<String, CustomField> recordCustomFields = ItemRepository.findCustomFieldsByCollectionId(collection.getId());
      String recordCustomFieldsJson = CustomFieldListJSONCommand.createJSONString(recordCustomFields);
      sb.append("\"recordCustomFields\":");
      sb.append(StringUtils.defaultIfBlank(recordCustomFieldsJson, "[]"));
      sb.append(",");
    }

    sb.append("\"groups\":[");
    boolean firstGroup = true;
    for (Group group : GroupRepository.findAll()) {
      CollectionGroup collectionGroup = collection.getCollectionGroup(group.getId());
      if (!firstGroup) {
        sb.append(",");
      }
      sb.append("{\"id\":").append(group.getId())
          .append(",\"name\":\"").append(JsonCommand.toJson(group.getName())).append("\"")
          .append(",\"privacyType\":").append(collectionGroup == null ? -1 : collectionGroup.getPrivacyType())
          .append(",\"add\":").append(collectionGroup != null && collectionGroup.getAddPermission())
          .append(",\"edit\":").append(collectionGroup != null && collectionGroup.getEditPermission())
          .append(",\"delete\":").append(collectionGroup != null && collectionGroup.getDeletePermission())
          .append("}");
      firstGroup = false;
    }
    sb.append("],");

    sb.append("\"relationships\":[");
    boolean firstRelationship = true;
    for (CollectionRelationship relationship : LoadCollectionRelationshipListCommand.findAllByCollectionId(collection.getId())) {
      Collection related = CollectionRepository.findById(relationship.getRelatedCollectionId() == collection.getId()
          ? relationship.getCollectionId() : relationship.getRelatedCollectionId());
      if (!firstRelationship) {
        sb.append(",");
      }
      sb.append("{\"id\":").append(relationship.getId())
          .append(",\"collectionId\":").append(relationship.getCollectionId())
          .append(",\"relatedCollectionId\":").append(relationship.getRelatedCollectionId())
          .append(",\"relatedName\":\"").append(JsonCommand.toJson(related == null ? "" : related.getName())).append("\"}")
          ;
      firstRelationship = false;
    }
    sb.append("],");

    sb.append("\"filterFields\":[");
    boolean firstFilterField = true;
    if (customFields != null) {
      for (CustomField field : customFields.values()) {
        if (field == null) {
          continue;
        }
        if (!firstFilterField) {
          sb.append(",");
        }
        sb.append("{");
        sb.append("\"name\":\"custom.").append(JsonCommand.toJson(field.getName())).append("\",");
        sb.append("\"label\":\"").append(JsonCommand.toJson(field.getLabel())).append("\",");
        sb.append("\"options\":[");
        boolean firstOption = true;
        if (field.getListOfOptions() != null) {
          for (String option : field.getListOfOptions().values()) {
            if (!firstOption) {
              sb.append(",");
            }
            sb.append("\"").append(JsonCommand.toJson(option)).append("\"");
            firstOption = false;
          }
        }
        sb.append("]}");
        firstFilterField = false;
      }
    }
    if (!firstFilterField) {
      sb.append(",");
    }
    sb.append("{\"name\":\"tags\",\"label\":\"Tags\",\"options\":[]}");
    sb.append("],");
    
    // Theme colors
    if (StringUtils.isNotBlank(collection.getHeaderTextColor())) {
      sb.append("\"headerTextColor\":\"").append(JsonCommand.toJson(collection.getHeaderTextColor())).append("\",");
    }
    if (StringUtils.isNotBlank(collection.getHeaderBgColor())) {
      sb.append("\"headerBgColor\":\"").append(JsonCommand.toJson(collection.getHeaderBgColor())).append("\",");
    }
    sb.append("\"menuTextColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuTextColor()))).append("\",");
    sb.append("\"menuBgColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuBgColor()))).append("\",");
    sb.append("\"menuBorderColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuBorderColor()))).append("\",");
    sb.append("\"menuActiveTextColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuActiveTextColor()))).append("\",");
    sb.append("\"menuActiveBgColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuActiveBgColor()))).append("\",");
    sb.append("\"menuActiveBorderColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuActiveBorderColor()))).append("\",");
    sb.append("\"menuHoverTextColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuHoverTextColor()))).append("\",");
    sb.append("\"menuHoverBgColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuHoverBgColor()))).append("\",");
    sb.append("\"menuHoverBorderColor\":\"").append(JsonCommand.toJson(StringUtils.defaultString(collection.getMenuHoverBorderColor()))).append("\",");
    if (StringUtils.isNotBlank(collection.getIcon())) {
      sb.append("\"icon\":\"").append(JsonCommand.toJson(collection.getIcon())).append("\",");
    }
    if (StringUtils.isNotBlank(collection.getImageUrl())) {
      sb.append("\"imageUrl\":\"").append(JsonCommand.toJson(collection.getImageUrl())).append("\",");
    }
    
    // Remove trailing comma if exists
    String json = sb.toString();
    if (json.endsWith(",")) {
      json = json.substring(0, json.length() - 1);
    }
    json += "}";

    context.setJson(json);
    return context;
  }
}
