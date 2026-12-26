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

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.datasets.DatasetFileCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.infrastructure.persistence.datasets.DatasetRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Returns records for a dataset in the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:58 PM
 */
public class DatasetRecordsAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908905L;
  private static Log LOG = LogFactory.getLog(DatasetRecordsAjax.class);
  private static final int SOURCE_PREVIEW_LENGTH = 12000;

  // GET method
  public WidgetContext execute(WidgetContext context) {

    LOG.debug("DatasetRecordsAjax...");

    // Check permissions
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      LOG.debug("No permission to access dataset records");
      context.setJson("{\"error\":\"Permission denied\"}");
      return context;
    }

    // Get the dataset ID
    long datasetId = context.getParameterAsLong("datasetId", -1);
    if (datasetId == -1) {
      context.setJson("{\"error\":\"Dataset ID is required\"}");
      return context;
    }

    // Retrieve the dataset
    Dataset dataset = DatasetRepository.findById(datasetId);
    if (dataset == null) {
      context.setJson("{\"error\":\"Dataset not found\"}");
      return context;
    }

    // Get pagination parameters
    int limit = context.getParameterAsInt("limit", 20);
    int offset = context.getParameterAsInt("offset", 0);
    if (limit < 1 || limit > 100) {
      limit = 20;
    }
    if (offset < 0) {
      offset = 0;
    }

    // Load dataset records from file or storage
    try {
      List<String[]> rows = DatasetFileCommand.loadRows(dataset, offset, limit, false);
      List<String[]> transformedRows = DatasetFileCommand.loadRows(dataset, offset, limit, true);

      int totalCount = dataset.getRowCount();

      // Build JSON response with records
      StringBuilder sb = new StringBuilder();
      sb.append("{\"records\":");
      appendRecords(sb, dataset, rows);
      sb.append(",\"transformedRecords\":");
      appendRecords(sb, dataset, transformedRows);
      sb.append(",");
      sb.append("\"sourceText\":\"").append(JsonCommand.toJson(loadSourceText(dataset))).append("\",");
      sb.append("\"count\":").append(rows != null ? rows.size() : 0).append(",");
      sb.append("\"offset\":").append(offset).append(",");
      sb.append("\"limit\":").append(limit).append(",");
      sb.append("\"dataset\":{");
      sb.append("\"name\":\"").append(JsonCommand.toJson(dataset.getName())).append("\",");
      sb.append("\"rowCount\":").append(totalCount).append(",");
      sb.append("\"columnCount\":").append(dataset.getColumnCount());
      sb.append("}");
      sb.append("}");

      context.setJson(sb.toString());
    } catch (Exception e) {
      LOG.error("Error loading dataset records: " + e.getMessage());
      context.setJson("{\"error\":\"Could not load dataset records\"}");
      context.setSuccess(false);
    }
    return context;
  }

  private static void appendRecords(StringBuilder sb, Dataset dataset, List<String[]> rows) {
    sb.append("[");
    boolean first = true;
    if (rows != null) {
      for (String[] record : rows) {
        if (!first) {
          sb.append(",");
        }
        sb.append("{");
        boolean firstField = true;
        for (int i = 0; i < record.length; i++) {
          if (!firstField) {
            sb.append(",");
          }
          String columnName = "column_" + (i + 1);
          if (dataset.getColumnNamesList() != null && i < dataset.getColumnNamesList().size()) {
            columnName = dataset.getColumnNamesList().get(i);
          }
          sb.append("\"").append(JsonCommand.toJson(columnName)).append("\":");
          sb.append("\"").append(JsonCommand.toJson(record[i])).append("\"");
          firstField = false;
        }
        sb.append("}");
        first = false;
      }
    }
    sb.append("]");
  }

  private static String loadSourceText(Dataset dataset) throws IOException {
    File sourceFile = DatasetFileCommand.getFile(dataset);
    if (sourceFile == null) {
      return "";
    }
    try (BufferedReader reader = new BufferedReader(new InputStreamReader(new FileInputStream(sourceFile), StandardCharsets.UTF_8))) {
      char[] buffer = new char[SOURCE_PREVIEW_LENGTH];
      int offset = 0;
      while (offset < buffer.length) {
        int length = reader.read(buffer, offset, buffer.length - offset);
        if (length == -1) {
          break;
        }
        offset += length;
      }
      return offset > 0 ? new String(buffer, 0, offset) : "";
    }
  }
}
