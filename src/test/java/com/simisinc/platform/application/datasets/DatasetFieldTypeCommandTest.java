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

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.CustomFieldFormatCommand;
import com.simisinc.platform.domain.model.CustomField;

class DatasetFieldTypeCommandTest {

  @Test
  void normalizesSupportedValues() {
    Assertions.assertEquals("text", DatasetFieldTypeCommand.normalizeType(""));
    Assertions.assertEquals("money", DatasetFieldTypeCommand.normalizeType("Currency"));
    Assertions.assertEquals("false", DatasetFieldTypeCommand.normalizeValue("boolean", " No "));
    Assertions.assertEquals("12.5", DatasetFieldTypeCommand.normalizeValue("percent", "12.5%"));
    Assertions.assertEquals("-42.10", DatasetFieldTypeCommand.normalizeValue("money", "($42.10)"));
    Assertions.assertEquals("12345", DatasetFieldTypeCommand.normalizeValue("number", "12,345"));
    Assertions.assertEquals("http://example.com", DatasetFieldTypeCommand.normalizeValue("url", "example.com"));
  }

  @Test
  void rejectsUnsupportedTypes() {
    Assertions.assertNull(DatasetFieldTypeCommand.normalizeType("date"));
  }

  @Test
  void formatsTypedValuesForDisplay() {
    Assertions.assertEquals("Yes", CustomFieldFormatCommand.displayValue(
        new CustomField("active", "Active", "boolean", "true")));
    Assertions.assertEquals("25%", CustomFieldFormatCommand.displayValue(
        new CustomField("score", "Score", "percent", "25")));
    Assertions.assertEquals("1,234.5", CustomFieldFormatCommand.displayValue(
        new CustomField("amount", "Amount", "decimal", "1234.5")));
  }
}
