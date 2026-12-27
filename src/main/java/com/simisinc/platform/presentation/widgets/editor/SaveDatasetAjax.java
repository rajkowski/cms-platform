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

import java.util.Objects;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.simisinc.platform.application.datasets.DatasetColumnJSONCommand;
import com.simisinc.platform.application.datasets.DatasetDownloadRemoteFileCommand;
import com.simisinc.platform.application.datasets.DatasetFieldTypeCommand;
import com.simisinc.platform.application.datasets.DatasetFileCommand;
import com.simisinc.platform.application.datasets.LoadJsonCommand;
import com.simisinc.platform.application.datasets.SaveDatasetCommand;
import com.simisinc.platform.application.items.LoadCollectionCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.CustomField;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.domain.model.items.Category;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.datasets.DatasetRepository;
import com.simisinc.platform.infrastructure.persistence.items.CategoryRepository;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Saves a dataset for the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:00 PM
 */
public class SaveDatasetAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908898L;
  private static Log LOG = LogFactory.getLog(SaveDatasetAjax.class);

  public WidgetContext post(WidgetContext context) {
    LOG.debug("SaveDatasetAjax...");

    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      return error(context, "Permission denied");
    }

    long datasetId = context.getParameterAsLong("id", context.getParameterAsLong("datasetId", -1));
    Dataset dataset = DatasetRepository.findById(datasetId);
    if (dataset == null) {
      return error(context, "Dataset not found");
    }

    String action = StringUtils.defaultIfBlank(context.getParameter("action"), "details");
    try {
      if ("mapping".equals(action)) {
        saveMapping(dataset, context);
      } else if ("configuration".equals(action)) {
        saveConfiguration(dataset, context);
      } else if ("schedule".equals(action)) {
        saveSchedule(dataset, context);
      } else if ("download".equals(action)) {
        saveAndDownload(dataset, context);
      } else {
        saveDetailsAndSource(dataset, context);
      }
      context.setJson("{\"success\":true,\"message\":\"Dataset saved successfully\",\"id\":" + dataset.getId() + "}");
      return context;
    } catch (Exception e) {
      LOG.error("Error saving dataset", e);
      return error(context, StringUtils.defaultIfBlank(e.getMessage(), "Dataset could not be saved"));
    }
  }

  private void saveDetailsAndSource(Dataset dataset, WidgetContext context) throws Exception {
    if (context.getParameter("name") != null) {
      dataset.setName(StringUtils.trimToNull(context.getParameter("name")));
    }
    if (context.getParameter("sourceUrl") != null) {
      dataset.setSourceUrl(StringUtils.trimToNull(context.getParameter("sourceUrl")));
    }
    if (context.getParameter("sourceInfo") != null) {
      dataset.setSourceInfo(StringUtils.trimToNull(context.getParameter("sourceInfo")));
    }
    if (context.getParameter("requestConfig") != null) {
      dataset.setRequestConfig(StringUtils.trimToNull(context.getParameter("requestConfig")));
    }
    if (context.getParameter("fileType") != null) {
      dataset.setFileType(StringUtils.trimToNull(context.getParameter("fileType")));
    }
    dataset.setModifiedBy(context.getUserId());
    if (SaveDatasetCommand.saveDataset(dataset) == null) {
      throw new IllegalStateException("Failed to save dataset");
    }
  }

  private void saveConfiguration(Dataset dataset, WidgetContext context) throws Exception {
    String requestConfig = StringUtils.trimToNull(context.getParameter("requestConfig"));
    if (requestConfig != null) {
      JsonNode config = JsonCommand.fromString(requestConfig);
      if (config == null || !config.isObject()) {
        throw new IllegalArgumentException("Request configuration must be a JSON object");
      }
      dataset.setRequestConfig(requestConfig);
    }
    if (context.getParameter("fileType") != null) {
      dataset.setFileType(StringUtils.trimToNull(context.getParameter("fileType")));
    }
    dataset.setRecordsPath(StringUtils.trimToNull(context.getParameter("recordsPath")));
    dataset.setPagingUrlPath(StringUtils.trimToNull(context.getParameter("pagingUrlPath")));
    int type = DatasetFileCommand.type(dataset.getFileType());
    if (type == DatasetFileCommand.UNKNOWN || !DatasetFileCommand.isValidDatasetFile(dataset, type)) {
      throw new IllegalArgumentException("The file could not be parsed with these settings");
    }
    if ((dataset.getFileType() == null ? "" : dataset.getFileType().toLowerCase()).contains("json")) {
      String configuration = context.getParameter("columnConfiguration");
      if (StringUtils.isBlank(configuration)) {
        configuration = DatasetColumnJSONCommand.detectColumnsFromDataset(dataset);
      }
      DatasetColumnJSONCommand.populateFromPlainText(dataset, configuration);
      dataset.setRowCount(LoadJsonCommand.retrieveRowCount(dataset));
    }
    dataset.setModifiedBy(context.getUserId());
    if (DatasetRepository.updateConfiguration(dataset) == null) {
      throw new IllegalStateException("Dataset configuration could not be saved");
    }
  }

  private void saveAndDownload(Dataset dataset, WidgetContext context) throws Exception {
    dataset.setSourceUrl(StringUtils.trimToNull(context.getParameter("sourceUrl")));
    dataset.setFileType(StringUtils.trimToNull(context.getParameter("fileType")));
    dataset.setRequestConfig(StringUtils.trimToNull(context.getParameter("requestConfig")));
    dataset.setModifiedBy(context.getUserId());
    if (!DatasetDownloadRemoteFileCommand.handleRemoteFileDownload(dataset, context.getUserId())) {
      throw new IllegalStateException("The downloaded content has not changed");
    }
  }

  private void saveMapping(Dataset dataset, WidgetContext context) throws Exception {
    String collectionUniqueId = StringUtils.trimToNull(context.getParameter("collectionUniqueId"));
    dataset.setCollectionUniqueId(collectionUniqueId);
    dataset.setCategoryId(-1);
    Collection collection = null;
    if (collectionUniqueId != null) {
      collection = LoadCollectionCommand.loadCollectionByUniqueId(collectionUniqueId);
      if (collection == null) {
        throw new IllegalArgumentException("Collection not found");
      }
      long categoryId = context.getParameterAsLong("categoryId", -1);
      if (categoryId > 0) {
        Category category = CategoryRepository.findById(categoryId);
        if (category != null && category.getCollectionId() == collection.getId()) {
          dataset.setCategoryId(categoryId);
        }
      }
    }

    JsonNode root = JsonCommand.fromString(StringUtils.defaultIfBlank(context.getParameter("mapping"), "[]"));
    String[] mappings = new String[dataset.getColumnCount()];
    String[] fieldTypes = new String[dataset.getColumnCount()];
    String[] options = new String[dataset.getColumnCount()];
    String[] titles = null;
    if (root.isArray() && root.size() > 0 && root.path(0).has("title")) {
      titles = new String[dataset.getColumnCount()];
    }
    for (int i = 0; i < dataset.getColumnCount(); i++) {
      JsonNode node = root.path(i);
      if (titles != null) {
        if (!node.has("title")) {
          throw new IllegalArgumentException("A dataset column name is missing");
        }
        titles[i] = StringUtils.trimToNull(node.path("title").asText(""));
        if (titles[i] == null) {
          throw new IllegalArgumentException("A dataset column name cannot be blank");
        }
      }
      mappings[i] = node.path("mapping").asText("");
      fieldTypes[i] = node.path("type").asText("");
      if ("custom".equals(mappings[i])) {
        String normalizedType = DatasetFieldTypeCommand.normalizeType(fieldTypes[i]);
        if (normalizedType == null) {
          throw new IllegalArgumentException("A custom field has an unsupported field type");
        }
        fieldTypes[i] = normalizedType;
      } else {
        fieldTypes[i] = "";
      }
      options[i] = node.path("options").asText("");
      if (options[i].contains("|")) {
        throw new IllegalArgumentException("A mapping option contains an invalid character");
      }
    }
    if (titles != null) {
      dataset.setFieldTitles(titles);
    }
    dataset.setFieldMappings(mappings);
    dataset.setFieldTypes(fieldTypes);
    dataset.setFieldOptions(options);
    String uniqueColumnName = context.getParameter("uniqueColumnName");
    dataset.setUniqueColumnName(dataset.getFieldTitlesList() != null && dataset.getFieldTitlesList().contains(uniqueColumnName) ? uniqueColumnName : null);
    dataset.setModifiedBy(context.getUserId());
    if (collection != null && registerCustomFields(collection, dataset)) {
      if (CollectionRepository.updateCustomFields(collection) == null) {
        throw new IllegalStateException("Collection custom fields could not be saved");
      }
    }
    if (DatasetRepository.updateMapping(dataset) == null) {
      throw new IllegalStateException("Dataset mapping could not be saved");
    }
  }

  private boolean registerCustomFields(Collection collection, Dataset dataset) {
    boolean changed = false;
    for (int i = 0; i < dataset.getFieldMappings().length; i++) {
      if (!"custom".equals(dataset.getFieldMappings()[i])) {
        continue;
      }
      String name = dataset.getColumnNames()[i];
      if (dataset.getFieldTitles() != null && i < dataset.getFieldTitles().length &&
          StringUtils.isNotBlank(dataset.getFieldTitles()[i])) {
        name = dataset.getFieldTitles()[i];
      }
      if (StringUtils.isBlank(name)) {
        continue;
      }
      java.util.Map<String, CustomField> customFields = collection.getCustomFieldList();
      if (customFields == null) {
        customFields = new java.util.LinkedHashMap<>();
        collection.setCustomFieldList(customFields);
      }
      CustomField field = customFields.get(name);
      if (field == null) {
        field = new CustomField(name, name, dataset.getFieldTypes()[i], null);
        customFields.put(name, field);
        changed = true;
      } else if (!Objects.equals(field.getType(), dataset.getFieldTypes()[i])) {
        field.setType(dataset.getFieldTypes()[i]);
        changed = true;
      }
    }
    return changed;
  }

  private void saveSchedule(Dataset dataset, WidgetContext context) throws Exception {
    dataset.setScheduleEnabled("true".equalsIgnoreCase(context.getParameter("scheduleEnabled")));
    dataset.setScheduleFrequency(dataset.getScheduleEnabled() ? StringUtils.trimToNull(context.getParameter("scheduleFrequency")) : null);
    dataset.setSyncEnabled("true".equalsIgnoreCase(context.getParameter("syncEnabled")));
    dataset.setSyncMergeType(StringUtils.trimToNull(context.getParameter("syncMergeType")));
    dataset.setModifiedBy(context.getUserId());
    if (DatasetRepository.updateScheduleAndSyncDetails(dataset) == null) {
      throw new IllegalStateException("Dataset schedule could not be saved");
    }
  }

  private WidgetContext error(WidgetContext context, String message) {
    context.setJson("{\"success\":false,\"message\":\"" + JsonCommand.toJson(message) + "\"}");
    context.setSuccess(false);
    return context;
  }
}
