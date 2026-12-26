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

package com.simisinc.platform.application.datasets;

import java.math.BigDecimal;
import java.util.Locale;

import org.apache.commons.lang3.StringUtils;

/**
 * Normalizes user-friendly dataset field types and their imported values.
 *
 * @author matt rajkowski
 * @created 12/26/26 3:10 PM
 */
public class DatasetFieldTypeCommand {

  public static final String TEXT = "text";
  public static final String BOOLEAN = "boolean";
  public static final String PERCENT = "percent";
  public static final String MONEY = "money";
  public static final String NUMBER = "number";
  public static final String DECIMAL = "decimal";
  public static final String URL = "url";

  public static String normalizeType(String type) {
    String value = StringUtils.lowerCase(StringUtils.trimToEmpty(type), Locale.ROOT);
    if ("currency".equals(value) || "money".equals(value)) {
      return MONEY;
    } else if ("percentage".equals(value) || "percent".equals(value)) {
      return PERCENT;
    } else if ("bool".equals(value) || "boolean".equals(value)) {
      return BOOLEAN;
    } else if ("integer".equals(value) || "number".equals(value)) {
      return NUMBER;
    } else if ("decimal".equals(value) || "double".equals(value)) {
      return DECIMAL;
    } else if ("url".equals(value) || "uri".equals(value)) {
      return URL;
    } else if (TEXT.equals(value) || "string".equals(value) || value.isEmpty()) {
      return TEXT;
    }
    return null;
  }

  public static String normalizeValue(String type, String value) {
    String normalizedValue = StringUtils.trimToEmpty(value);
    String normalizedType = normalizeType(type);
    if (normalizedValue.isEmpty() || normalizedType == null || TEXT.equals(normalizedType)) {
      return normalizedValue;
    }
    if (BOOLEAN.equals(normalizedType)) {
      return normalizeBoolean(normalizedValue);
    } else if (URL.equals(normalizedType)) {
      if (!normalizedValue.matches("(?i)^(https?://|/)")) {
        return "http://" + normalizedValue;
      }
      return normalizedValue;
    }

    String numericValue = normalizedValue;
    boolean negative = false;
    if (numericValue.startsWith("(") && numericValue.endsWith(")")) {
      negative = true;
      numericValue = numericValue.substring(1, numericValue.length() - 1);
    }
    if (MONEY.equals(normalizedType)) {
      numericValue = numericValue.replaceAll("[,$€£¥₹\\s]", "");
    } else if (PERCENT.equals(normalizedType)) {
      numericValue = numericValue.replace("%", "").replaceAll("[,\\s]", "");
    } else {
      numericValue = numericValue.replaceAll("[,\\s]", "");
    }
    try {
      BigDecimal number = new BigDecimal(numericValue);
      if (negative) {
        number = number.negate();
      }
      if (MONEY.equals(normalizedType)) {
        return number.toPlainString();
      }
      return number.stripTrailingZeros().toPlainString();
    } catch (NumberFormatException e) {
      return normalizedValue;
    }
  }

  private static String normalizeBoolean(String value) {
    String normalized = value.toLowerCase(Locale.ROOT);
    if ("true".equals(normalized) || "yes".equals(normalized) || "y".equals(normalized) ||
        "1".equals(normalized) || "on".equals(normalized)) {
      return "true";
    }
    if ("false".equals(normalized) || "no".equals(normalized) || "n".equals(normalized) ||
        "0".equals(normalized) || "off".equals(normalized)) {
      return "false";
    }
    return value;
  }

  private DatasetFieldTypeCommand() {
  }
}
