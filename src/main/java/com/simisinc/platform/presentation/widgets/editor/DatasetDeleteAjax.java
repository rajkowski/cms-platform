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

package com.simisinc.platform.presentation.widgets.editor;

import com.simisinc.platform.application.datasets.DeleteDatasetCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.infrastructure.persistence.datasets.DatasetRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Deletes a dataset for the visual data editor
 */
public class DatasetDeleteAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908906L;

  public WidgetContext post(WidgetContext context) {
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      context.setJson("{\"success\":false,\"message\":\"Permission denied\"}");
      context.setSuccess(false);
      return context;
    }
    Dataset dataset = DatasetRepository.findById(context.getParameterAsLong("id", -1));
    if (dataset == null) {
      context.setJson("{\"success\":false,\"message\":\"Dataset not found\"}");
      context.setSuccess(false);
      return context;
    }
    if (!DeleteDatasetCommand.delete(dataset)) {
      context.setJson("{\"success\":false,\"message\":\"Dataset could not be deleted because it has dependencies\"}");
      context.setSuccess(false);
      return context;
    }
    context.setJson("{\"success\":true}");
    return context;
  }
}
