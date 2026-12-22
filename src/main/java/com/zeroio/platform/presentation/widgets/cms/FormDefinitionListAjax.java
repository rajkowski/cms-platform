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

package com.zeroio.platform.presentation.widgets.cms;

import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.FormDefinition;
import com.simisinc.platform.infrastructure.persistence.cms.FormDefinitionRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Returns form definitions for the visual page editor.
 */
public class FormDefinitionListAjax extends GenericJsonService {

  static final long serialVersionUID = 1L;
  private static Log LOG = LogFactory.getLog(FormDefinitionListAjax.class);

  @Override
  public JsonServiceContext get(JsonServiceContext context) {
    if (!Permission.check("cms.forms.list", context.getUserSession())) {
      LOG.debug("No permission to: " + FormDefinitionListAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    List<FormDefinition> formDefinitions = FormDefinitionRepository.findAll();
    StringBuilder json = new StringBuilder("{\"formDefinitions\":[");
    for (int i = 0; i < formDefinitions.size(); i++) {
      FormDefinition form = formDefinitions.get(i);
      if (i > 0) {
        json.append(",");
      }
      json.append("{");
      json.append("\"uniqueId\":\"").append(JsonCommand.toJson(form.getUniqueId())).append("\",");
      json.append("\"name\":\"").append(JsonCommand.toJson(form.getName())).append("\",");
      json.append("\"enabled\":").append(form.getEnabled());
      json.append("}");
    }
    json.append("]}");
    context.setJson(json.toString());
    return context;
  }
}
