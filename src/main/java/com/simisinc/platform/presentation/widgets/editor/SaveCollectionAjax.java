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

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.simisinc.platform.application.CustomFieldListJSONCommand;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.cms.GenerateLinkFromNameCommand;
import com.simisinc.platform.application.items.CollectionTableColumnsCommand;
import com.simisinc.platform.application.items.DeleteCategoryCommand;
import com.simisinc.platform.application.items.DeleteCollectionCommand;
import com.simisinc.platform.application.items.SaveCollectionCommand;
import com.simisinc.platform.application.items.SaveCategoryCommand;
import com.simisinc.platform.application.items.SaveCollectionRelationshipCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.CustomField;
import com.simisinc.platform.domain.model.items.Category;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.domain.model.items.CollectionGroup;
import com.simisinc.platform.domain.model.items.CollectionRelationship;
import com.simisinc.platform.domain.model.items.CollectionTab;
import com.simisinc.platform.domain.model.items.PrivacyType;
import com.simisinc.platform.infrastructure.persistence.items.CategoryRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRelationshipRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionTabRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Saves a collection for the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:00 PM
 */
public class SaveCollectionAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908897L;
  private static Log LOG = LogFactory.getLog(SaveCollectionAjax.class);

  // POST method
  public WidgetContext post(WidgetContext context) {

    LOG.debug("SaveCollectionAjax...");

    // Check permissions
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      LOG.debug("No permission to save collection");
      context.setJson("{\"success\":false,\"message\":\"Permission denied\"}");
      context.setSuccess(false);
      return context;
    }

    // Get the collection data from request
    long collectionId = context.getParameterAsLong("id", -1);
    String name = context.getParameter("name");
    String uniqueId = context.getParameter("uniqueId");
    String description = context.getParameter("description");
    String action = StringUtils.defaultIfBlank(context.getParameter("action"), "settings");

    // Validate required fields
    if ("settings".equals(action) && StringUtils.isBlank(name)) {
      context.setJson("{\"success\":false,\"message\":\"Collection name is required\"}");
      context.setSuccess(false);
      return context;
    }

    try {
      Collection collection;
      if (collectionId > 0) {
        // Update existing collection
        collection = CollectionRepository.findById(collectionId);
        if (collection == null) {
          context.setJson("{\"success\":false,\"message\":\"Collection not found\"}");
          context.setSuccess(false);
          return context;
        }
      } else {
        // Create new collection
        collection = new Collection();
        collection.setCreatedBy(context.getUserId());
      }

      if ("deleteCollection".equals(action)) {
        if (!DeleteCollectionCommand.deleteCollection(collection)) {
          throw new DataException("Collection could not be deleted because it has dependencies");
        }
      } else if ("theme".equals(action)) {
        saveTheme(collection, context);
        if (CollectionRepository.updateTheme(collection) == null) {
          throw new DataException("Collection theme could not be saved");
        }
      } else if ("tabs".equals(action)) {
        saveTabs(collection, context);
      } else if ("category".equals(action)) {
        saveCategory(collection, context);
      } else if ("deleteCategory".equals(action)) {
        deleteCategory(collection, context);
      } else if ("columns".equals(action)) {
        saveColumns(collection, context);
      } else if ("customFields".equals(action)) {
        saveCustomFields(collection, context);
      } else if ("relationship".equals(action)) {
        saveRelationship(collection, context);
      } else if ("deleteRelationship".equals(action)) {
        deleteRelationship(collection, context);
      } else if ("settings".equals(action)) {
        saveSettings(collection, name, uniqueId, description, context);
        Collection savedCollection = SaveCollectionCommand.saveCollection(collection);
        if (savedCollection == null) {
          throw new DataException("Collection could not be saved");
        }
        collection = savedCollection;
      } else if ("permissions".equals(action)) {
        collection.setGuestPrivacyType(context.getParameterAsInt("guestPrivacyType", collection.getGuestPrivacyType()));
        collection.setCollectionGroupList(parseGroups(context.getParameter("groups")));
        Collection savedCollection = SaveCollectionCommand.saveCollection(collection);
        if (savedCollection == null) {
          throw new DataException("Collection could not be saved");
        }
        collection = savedCollection;
      } else {
        throw new DataException("Unsupported collection action");
      }

      // Return success with collection details
      StringBuilder sb = new StringBuilder();
      sb.append("{\"success\":true,");
      sb.append("\"message\":\"Collection saved successfully\",");
      sb.append("\"collection\":{");
      sb.append("\"id\":").append(collection.getId()).append(",");
      sb.append("\"name\":\"").append(JsonCommand.toJson(collection.getName())).append("\",");
      sb.append("\"uniqueId\":\"").append(JsonCommand.toJson(collection.getUniqueId())).append("\"");
      sb.append("}}");

      context.setJson(sb.toString());
      return context;

    } catch (DataException de) {
      LOG.error("DataException", de);
      context.setJson("{\"success\":false,\"message\":\"" + JsonCommand.toJson(de.getMessage()) + "\"}");
      context.setSuccess(false);
      return context;
    } catch (Exception e) {
      LOG.error("Exception", e);
      context.setJson("{\"success\":false,\"message\":\"An error occurred while saving the collection\"}");
      context.setSuccess(false);
      return context;
    }
  }

  private void saveSettings(Collection collection, String name, String uniqueId, String description, WidgetContext context) {
    collection.setName(name);
    if (StringUtils.isNotBlank(uniqueId)) {
      collection.setUniqueId(uniqueId);
    }
    collection.setIcon(StringUtils.trimToNull(context.getParameter("icon")));
    collection.setListingsLink(StringUtils.trimToNull(context.getParameter("listingsLink")));
    collection.setItemUrlText(StringUtils.trimToNull(context.getParameter("itemUrlText")));
    collection.setDescription(description);
    collection.setShowSearch("true".equalsIgnoreCase(context.getParameter("showSearch")));
    collection.setShowListingsLink("true".equalsIgnoreCase(context.getParameter("showListingsLink")));
    String guestPrivacyType = context.getParameter("guestPrivacyType");
    if (guestPrivacyType != null) {
      int value = context.getParameterAsInt("guestPrivacyType", PrivacyType.UNDEFINED);
      if (value == PrivacyType.UNDEFINED || PrivacyType.isValid(value)) {
        collection.setGuestPrivacyType(value);
      }
    }
  }

  private List<CollectionGroup> parseGroups(String value) throws Exception {
    List<CollectionGroup> result = new ArrayList<>();
    if (StringUtils.isBlank(value)) {
      return result;
    }
    JsonNode root = JsonCommand.fromString(value);
    if (root.isArray()) {
      for (JsonNode node : root) {
        if (node.path("privacyType").asInt(-1) < 0) {
          continue;
        }
        CollectionGroup group = new CollectionGroup();
        group.setGroupId(node.path("groupId").asLong());
        group.setPrivacyType(node.path("privacyType").asInt());
        group.setAddPermission(node.path("add").asBoolean());
        group.setEditPermission(node.path("edit").asBoolean());
        group.setDeletePermission(node.path("delete").asBoolean());
        result.add(group);
      }
    }
    return result;
  }

  private void saveTheme(Collection collection, WidgetContext context) {
    collection.setHeaderTextColor(context.getParameter("headerTextColor"));
    collection.setHeaderBgColor(context.getParameter("headerBgColor"));
    collection.setMenuTextColor(context.getParameter("menuTextColor"));
    collection.setMenuBgColor(context.getParameter("menuBgColor"));
    collection.setMenuBorderColor(context.getParameter("menuBorderColor"));
    collection.setMenuActiveTextColor(context.getParameter("menuActiveTextColor"));
    collection.setMenuActiveBgColor(context.getParameter("menuActiveBgColor"));
    collection.setMenuActiveBorderColor(context.getParameter("menuActiveBorderColor"));
    collection.setMenuHoverTextColor(context.getParameter("menuHoverTextColor"));
    collection.setMenuHoverBgColor(context.getParameter("menuHoverBgColor"));
    collection.setMenuHoverBorderColor(context.getParameter("menuHoverBorderColor"));
  }

  private void saveTabs(Collection collection, WidgetContext context) throws Exception {
    List<CollectionTab> existing = CollectionTabRepository.findAllByCollectionId(collection.getId());
    Map<Long, CollectionTab> existingById = new LinkedHashMap<>();
    for (CollectionTab tab : existing) {
      existingById.put(tab.getId(), tab);
    }
    List<CollectionTab> tabs = new ArrayList<>();
    JsonNode root = JsonCommand.fromString(context.getParameter("tabs"));
    if (root.isArray()) {
      for (JsonNode node : root) {
        if (StringUtils.isBlank(node.path("name").asText())) {
          continue;
        }
        long id = node.path("id").asLong(-1);
        CollectionTab tab = id > 0 ? existingById.remove(id) : new CollectionTab(collection);
        if (tab == null) {
          continue;
        }
        tab.setTabOrder(node.path("order").asInt(tabs.size() + 1));
        tab.setName(node.path("name").asText());
        String link = StringUtils.trimToNull(node.path("link").asText());
        if (link == null) {
          link = GenerateLinkFromNameCommand.getLink(tab.getName());
        }
        tab.setLink(link.startsWith("/") ? link : "/" + link);
        tab.setEnabled(node.path("enabled").asBoolean(true));
        tabs.add(tab);
      }
    }
    for (CollectionTab removed : existingById.values()) {
      removed.setName(null);
      tabs.add(removed);
    }
    if (!CollectionTabRepository.save(tabs)) {
      throw new DataException("Collection tabs could not be saved");
    }
  }

  private void saveCategory(Collection collection, WidgetContext context) throws Exception {
    long categoryId = context.getParameterAsLong("categoryId", -1);
    Category category = categoryId > 0 ? CategoryRepository.findById(categoryId) : new Category();
    if (category == null || category.getCollectionId() > 0 && category.getCollectionId() != collection.getId()) {
      throw new DataException("Category not found");
    }
    category.setCollectionId(collection.getId());
    category.setCreatedBy(context.getUserId());
    category.setName(StringUtils.trimToNull(context.getParameter("name")));
    category.setUniqueId(StringUtils.trimToNull(context.getParameter("uniqueId")));
    category.setDescription(StringUtils.trimToNull(context.getParameter("categoryDescription")));
    category.setIcon(StringUtils.trimToNull(context.getParameter("icon")));
    category.setHeaderBgColor(StringUtils.trimToNull(context.getParameter("headerBgColor")));
    category.setHeaderTextColor(StringUtils.trimToNull(context.getParameter("headerTextColor")));
    category.setItemUrlText(StringUtils.trimToNull(context.getParameter("itemUrlText")));
    if (SaveCategoryCommand.saveCategory(category) == null) {
      throw new DataException("Category could not be saved");
    }
  }

  private void deleteCategory(Collection collection, WidgetContext context) throws Exception {
    Category category = CategoryRepository.findById(context.getParameterAsLong("categoryId", -1));
    if (category == null || category.getCollectionId() != collection.getId()) {
      throw new DataException("Category not found");
    }
    DeleteCategoryCommand.deleteCategory(category);
  }

  private void saveColumns(Collection collection, WidgetContext context) throws Exception {
    Map<String, CustomField> available = CollectionTableColumnsCommand.getPossibleTableColumns();
    if (collection.getCustomFieldList() != null) {
      available.putAll(collection.getCustomFieldList());
    }
    if (collection.getTableColumnsList() != null) {
      collection.getTableColumnsList().clear();
    }
    JsonNode root = JsonCommand.fromString(context.getParameter("columns"));
    if (root.isArray()) {
      for (JsonNode node : root) {
        collection.addTableColumn(available.get(node.asText()));
      }
    }
    if (CollectionRepository.updateTableColumns(collection) == null) {
      throw new DataException("Table columns could not be saved");
    }
  }

  private void saveCustomFields(Collection collection, WidgetContext context) throws Exception {
    String json = context.getParameter("customFields");
    collection.setCustomFieldList(StringUtils.isBlank(json)
        ? null : CustomFieldListJSONCommand.populateFromJSONString(json));
    if (CollectionRepository.updateCustomFields(collection) == null) {
      throw new DataException("Custom fields could not be saved");
    }
  }

  private void saveRelationship(Collection collection, WidgetContext context) throws Exception {
    CollectionRelationship relationship = new CollectionRelationship();
    relationship.setCollectionId(collection.getId());
    relationship.setRelatedCollectionId(context.getParameterAsLong("relatedCollectionId", -1));
    relationship.setCreatedBy(context.getUserId());
    relationship.setModifiedBy(context.getUserId());
    relationship.setIsActive(true);
    if (SaveCollectionRelationshipCommand.saveRelationship(relationship, false) == null) {
      throw new DataException("Relationship could not be saved");
    }
  }

  private void deleteRelationship(Collection collection, WidgetContext context) throws Exception {
    CollectionRelationship relationship = CollectionRelationshipRepository.findById(context.getParameterAsLong("relationshipId", -1));
    if (relationship == null || relationship.getCollectionId() != collection.getId() && relationship.getRelatedCollectionId() != collection.getId()) {
      throw new DataException("Relationship not found");
    }
    CollectionRelationshipRepository.remove(relationship);
  }
}
