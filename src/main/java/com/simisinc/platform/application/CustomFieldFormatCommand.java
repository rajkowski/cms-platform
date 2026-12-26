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

package com.simisinc.platform.application;

import java.text.DecimalFormat;
import java.text.NumberFormat;
import java.util.Locale;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.cms.ContentHtmlCommand;
import com.simisinc.platform.domain.model.CustomField;
import com.zeroio.platform.application.cms.DiagramHtmlCommand;

/**
 * Custom fields commands
 *
 * @author matt rajkowski
 * @created 4/28/18 2:23 PM
 */
public class CustomFieldFormatCommand {

  private static Log LOG = LogFactory.getLog(CustomFieldFormatCommand.class);

  public static void formatValue(CustomField customField, String value) {
    if (StringUtils.isBlank(value)) {
      LOG.debug("No value to format for field: " + customField.getName());
      return;
    }

    // Format the value
    String type = StringUtils.lowerCase(StringUtils.trimToEmpty(customField.getType()), Locale.ROOT);
    if ("url".equals(type)) {
      if (!value.startsWith("/") && !value.startsWith("http://") && !value.startsWith("https://")) {
        value = "http://" + value;
      }
    } else if ("number".equals(type) || "integer".equals(type)) {
      try {
        DecimalFormat decimalFormat = new DecimalFormat("0.#####");
        value = decimalFormat.format(Double.valueOf(value));
      } catch (Exception e) {
        // just use the value
      }
    } else if ("decimal".equals(type)) {
      try {
        DecimalFormat decimalFormat = new DecimalFormat("#,##0.#####");
        value = decimalFormat.format(Double.valueOf(value));
      } catch (Exception e) {
        // just use the value
      }
    } else if ("currency".equals(type) || "money".equals(type)) {
      try {
        NumberFormat format = NumberFormat.getCurrencyInstance();
        value = format.format(Double.valueOf(value));
      } catch (Exception e) {
        // just use the value
      }
    } else if ("percent".equals(type) || "percentage".equals(type)) {
      try {
        DecimalFormat decimalFormat = new DecimalFormat("#,##0.#####");
        value = decimalFormat.format(Double.valueOf(value)) + "%";
      } catch (Exception e) {
        // just use the value
      }
    } else if ("boolean".equals(type) || "bool".equals(type)) {
      if ("true".equalsIgnoreCase(value) || "yes".equalsIgnoreCase(value) ||
          "1".equals(value) || "on".equalsIgnoreCase(value)) {
        value = "Yes";
      } else if ("false".equalsIgnoreCase(value) || "no".equalsIgnoreCase(value) ||
          "0".equals(value) || "off".equalsIgnoreCase(value)) {
        value = "No";
      }
    } else if ("date".equals(type)) {
      // 2018-08-13 11:00:00.0
      if (value.contains(" ")) {
        value = value.substring(0, value.indexOf(" "));
      }
    } else if ("dateTime".equals(type)) {
      // 2018-08-13 11:00:00.0
      if (value.contains(":00.0")) {
        value = value.substring(0, value.indexOf(":00.0"));
      }
    } else if ("imageUrl".equals(type)) {
      // @verify the URL
      if (!value.startsWith("http://") && !value.startsWith("https://")) {
        value = "http://" + value;
      }
    } else if ("html".equals(type)) {
      // Check the HTML for content unique id values and replace with the actual content
      value = ContentHtmlCommand.replaceContentUniqueIds(value);
      // Replace diagram tokens (e.g. ${diagram:integration-123;label})
      value = DiagramHtmlCommand.replaceDiagramTokens(value);
    }
    customField.setValue(value);
  }

  public static String displayValue(CustomField customField) {
    if (customField == null) {
      return null;
    }
    CustomField formatted = new CustomField(customField.getName(), customField.getLabel(),
        customField.getType(), customField.getValue());
    formatValue(formatted, formatted.getValue());
    return formatted.getValue();
  }
}
