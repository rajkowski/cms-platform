/*
 * Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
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

package com.zeroio.platform.application.cms;

import java.util.List;

import com.simisinc.platform.domain.model.cms.FormDefinition;
import com.simisinc.platform.domain.model.cms.FormField;

public class FormTemplate {

  private final String uniqueId;
  private final String category;
  private final String name;
  private final String description;
  private final FormDefinition form;
  private final List<FormField> fields;

  public FormTemplate(String uniqueId, String category, String name, String description, FormDefinition form,
      List<FormField> fields) {
    this.uniqueId = uniqueId;
    this.category = category;
    this.name = name;
    this.description = description;
    this.form = form;
    this.fields = fields;
  }

  public String getUniqueId() {
    return uniqueId;
  }

  public String getCategory() {
    return category;
  }

  public String getName() {
    return name;
  }

  public String getDescription() {
    return description;
  }

  public FormDefinition getForm() {
    return form;
  }

  public List<FormField> getFields() {
    return fields;
  }
}
