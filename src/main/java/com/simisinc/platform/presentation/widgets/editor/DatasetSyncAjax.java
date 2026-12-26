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

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.datasets.ProcessDatasetCommand;
import com.simisinc.platform.application.datasets.DeleteDatasetItemsCommand;
import com.simisinc.platform.application.items.LoadCollectionCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.datasets.DatasetRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

/**
 * Syncs a dataset to a collection for the visual data editor
 *
 * @author matt rajkowski
 * @created 01/25/26 5:00 PM
 */
public class DatasetSyncAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908901L;
  private static Log LOG = LogFactory.getLog(DatasetSyncAjax.class);

  public WidgetContext post(WidgetContext context) {

    LOG.debug("DatasetSyncAjax...");

    // Check permissions
    if (!context.hasRole("admin") && !context.hasRole("data-manager")) {
      LOG.debug("No permission to sync dataset");
      context.setJson("{\"success\":false,\"message\":\"Permission denied\"}");
      context.setSuccess(false);
      return context;
    }

    long datasetId = context.getParameterAsLong("datasetId", context.getParameterAsLong("id", -1));
    Dataset dataset = DatasetRepository.findById(datasetId);
    if (dataset == null) {
      context.setJson("{\"success\":false,\"message\":\"Dataset not found\"}");
      context.setSuccess(false);
      return context;
    }

    dataset.setModifiedBy(context.getUserId());
    if ("true".equalsIgnoreCase(context.getParameter("removeAll"))) {
      try {
        long count = DeleteDatasetItemsCommand.deleteItemsForDataset(dataset, null);
        dataset.setSyncRecordCount(0);
        dataset.setSyncAddCount(0);
        dataset.setSyncUpdateCount(0);
        dataset.setSyncDeleteCount(Math.toIntExact(count));
        DatasetRepository.saveSyncResult(dataset, "Removed " + count + " synchronized records");
        context.setJson("{\"success\":true,\"message\":\"Removed " + count + " synchronized records\",\"id\":" + dataset.getId() + "}");
        return context;
      } catch (Exception e) {
        LOG.warn("Synced dataset records could not be removed", e);
        context.setJson("{\"success\":false,\"message\":\"" + JsonCommand.toJson(StringUtils.defaultIfBlank(e.getMessage(), "Records could not be removed")) + "\"}");
        context.setSuccess(false);
        return context;
      }
    }
    try {
      String requestedCollectionUniqueId = context.getParameter("collectionUniqueId");
      String collectionUniqueId = StringUtils.trimToNull(requestedCollectionUniqueId);
      if (requestedCollectionUniqueId != null && collectionUniqueId == null) {
        throw new DataException("Please choose a collection to save the records into");
      }
      if (collectionUniqueId != null && !collectionUniqueId.equals(dataset.getCollectionUniqueId())) {
        Collection collection = LoadCollectionCommand.loadCollectionByUniqueId(collectionUniqueId);
        if (collection == null) {
          throw new DataException("The specific collection was not found, try another?");
        }
        dataset.setCollectionUniqueId(collection.getUniqueId());
        dataset.setCategoryId(-1);
        if (DatasetRepository.updateCollectionUniqueId(dataset) == null) {
          throw new DataException("The target collection could not be saved");
        }
      }
      ProcessDatasetCommand.startProcess(dataset);
    } catch (DataException e) {
      LOG.warn("Dataset sync could not be started", e);
      context.setJson("{\"success\":false,\"message\":\"" + JsonCommand.toJson(e.getMessage()) + "\"}");
      context.setSuccess(false);
      return context;
    }

    context.setJson("{\"success\":true,\"message\":\"Dataset synchronization started\",\"id\":" + dataset.getId() + "}");
    return context;
  }
}
