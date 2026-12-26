/*
 * Copyright 2026 Matt Rajkowski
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

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.univocity.parsers.csv.CsvParserSettings;

/**
 * Applies user-selected parser settings to dataset parsers.
 */
public class DatasetParserConfigCommand {

  private static Log LOG = LogFactory.getLog(DatasetParserConfigCommand.class);

  private DatasetParserConfigCommand() {
  }

  public static void apply(Dataset dataset, CsvParserSettings settings) {
    JsonNode parser = getParserNode(dataset);
    if (parser == null) {
      return;
    }
    String delimiter = parser.path("delimiter").asText("");
    if ("auto".equalsIgnoreCase(delimiter)) {
      settings.setDelimiterDetectionEnabled(true);
    } else if (StringUtils.isNotEmpty(delimiter)) {
      settings.getFormat().setDelimiter(delimiter);
      settings.setDelimiterDetectionEnabled(false);
    }
    String quote = parser.path("quote").asText("");
    if (StringUtils.isNotEmpty(quote)) {
      settings.getFormat().setQuote(quote.charAt(0));
    }
  }

  public static Boolean hasHeader(Dataset dataset) {
    JsonNode parser = getParserNode(dataset);
    if (parser != null && parser.has("hasHeader") && parser.get("hasHeader").isBoolean()) {
      return parser.get("hasHeader").asBoolean();
    }
    return null;
  }

  private static JsonNode getParserNode(Dataset dataset) {
    if (dataset == null || StringUtils.isBlank(dataset.getRequestConfig())) {
      return null;
    }
    try {
      JsonNode root = JsonCommand.fromString(dataset.getRequestConfig());
      return root == null ? null : root.path("parser");
    } catch (Exception e) {
      LOG.warn("Could not read dataset parser configuration", e);
      return null;
    }
  }
}
