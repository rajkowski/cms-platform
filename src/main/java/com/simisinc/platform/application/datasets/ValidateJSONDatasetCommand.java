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

package com.simisinc.platform.application.datasets;

import java.io.File;
import java.nio.file.Files;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

import org.apache.commons.io.FilenameUtils;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;

/**
 * Checks and processes JSON files
 *
 * @author matt rajkowski
 * @created 4/25/18 9:05 AM
 */
public class ValidateJSONDatasetCommand {

  private static Log LOG = LogFactory.getLog(ValidateJSONDatasetCommand.class);

  public static void checkFile(Dataset datasetBean) throws DataException {

    // Get a file handle
    File datasetFile = DatasetFileCommand.getFile(datasetBean);
    if (datasetFile == null) {
      return;
    }

    // Check mime type
    // text/json?
    // application/json
    String mimeType = null;
    try {
      mimeType = Files.probeContentType(datasetFile.toPath());
    } catch (Exception e) {
      LOG.error("Error checking file for data", e);
    }
    if (mimeType == null) {
      String extension = FilenameUtils.getExtension(datasetFile.getAbsolutePath());
      if ("json".equalsIgnoreCase(extension)) {
        mimeType = "application/json";
      } else {
        throw new DataException("Could not determine type");
      }
    }
    LOG.debug("MimeType: " + mimeType);
    datasetBean.setFileType(mimeType);

    // Read the file for columns and row counts
    JsonNode json = null;
    try {
      json = JsonCommand.fromFile(datasetFile);

      // Detect the records path for newly imported JSON documents.
      if (StringUtils.isBlank(datasetBean.getRecordsPath())) {
        String detectedPath = detectRecordsPath(json);
        if (detectedPath != null) {
          datasetBean.setRecordsPath(detectedPath);
        }
      }

      // Verify the specified data path
      if (StringUtils.isNotBlank(datasetBean.getRecordsPath())) {
        JsonNode records = findJsonPath(json, datasetBean.getRecordsPath());
        if (records != null && records.isArray()) {
          datasetBean.setRowCount(records.size());
        }
      }
    } catch (Exception e) {
      LOG.error("JSON Error: " + e.getMessage());
      throw new DataException("File type is incorrect: " + e.getMessage());
    }

    if ((datasetBean.getColumnNames() == null || datasetBean.getColumnNames().length == 0)
        && StringUtils.isNotBlank(datasetBean.getRecordsPath())) {
      String configuration = DatasetColumnJSONCommand.detectColumnsFromDataset(datasetBean);
      if (StringUtils.isNotBlank(configuration)) {
        DatasetColumnJSONCommand.populateFromPlainText(datasetBean, configuration);
      }
    }
    if (datasetBean.getColumnCount() == -1) {
      datasetBean.setColumnCount(0);
    }
  }

  static String detectRecordsPath(JsonNode json) {
    if (json == null) {
      return null;
    }
    if (isRecordsArray(json)) {
      return "/";
    }
    return findRecordsPath(json, "");
  }

  private static String findRecordsPath(JsonNode node, String parentPath) {
    if (node == null || !node.isObject()) {
      return null;
    }

    Iterator<Map.Entry<String, JsonNode>> directFields = node.properties().iterator();
    while (directFields.hasNext()) {
      Map.Entry<String, JsonNode> entry = directFields.next();
      if (isRecordsArray(entry.getValue())) {
        return parentPath + "/" + entry.getKey();
      }
    }

    Iterator<Map.Entry<String, JsonNode>> nestedFields = node.properties().iterator();
    while (nestedFields.hasNext()) {
      Map.Entry<String, JsonNode> entry = nestedFields.next();
      if (!entry.getValue().isObject()) {
        continue;
      }
      String path = findRecordsPath(entry.getValue(), parentPath + "/" + entry.getKey());
      if (path != null) {
        return path;
      }
    }
    return null;
  }

  private static boolean isRecordsArray(JsonNode node) {
    if (node == null || !node.isArray()) {
      return false;
    }
    for (JsonNode element : node) {
      if (element != null && element.isObject()) {
        return true;
      }
    }
    return false;
  }

  static JsonNode findJsonPath(JsonNode json, String path) {
    JsonNode current = json;
    for (String fieldName : path.split("/")) {
      if (StringUtils.isBlank(fieldName)) {
        continue;
      }
      if (current == null || !current.has(fieldName)) {
        return null;
      }
      current = current.get(fieldName);
    }
    return current;
  }

  public static boolean validateAllRows(Dataset dataset) throws DataException {

    // Load the rows
    List<String[]> rows = LoadJsonCommand.loadRecords(dataset, Integer.MAX_VALUE, true);

    // Use the field mappings
    List<String> fieldMappings = dataset.getFieldMappingsList();

    // Read the file and validate the records
    int rowCount = 0;
    for (String[] row : rows) {
      ++rowCount;
      String errorMessage = DatasetRecordCommand.validateRow(row, fieldMappings);
      if (errorMessage != null) {
        throw new DataException("Row validation error at row " + rowCount + ": " + errorMessage);
      }
    }
    return true;
  }
}
