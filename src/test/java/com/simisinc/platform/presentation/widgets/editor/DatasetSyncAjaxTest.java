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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.items.LoadCollectionCommand;
import com.simisinc.platform.application.datasets.ProcessDatasetCommand;
import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.datasets.DatasetRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;

class DatasetSyncAjaxTest {

  @Test
  void syncUsesAndPersistsTheRequestedTargetCollection() throws Exception {
    WidgetContext context = mock(WidgetContext.class);
    when(context.hasRole("admin")).thenReturn(true);
    when(context.getParameterAsLong("id", -1)).thenReturn(42L);
    when(context.getParameterAsLong("datasetId", 42L)).thenReturn(42L);
    when(context.getParameter("collectionUniqueId")).thenReturn("new-collection");

    Dataset dataset = new Dataset();
    dataset.setId(42L);
    dataset.setCollectionUniqueId("old-collection");
    dataset.setCategoryId(7L);

    Collection collection = new Collection();
    collection.setUniqueId("new-collection");

    try (var datasets = mockStatic(DatasetRepository.class);
        var collections = mockStatic(LoadCollectionCommand.class);
        var process = mockStatic(ProcessDatasetCommand.class)) {
      datasets.when(() -> DatasetRepository.findById(42L)).thenReturn(dataset);
      datasets.when(() -> DatasetRepository.updateCollectionUniqueId(dataset)).thenReturn(dataset);
      collections.when(() -> LoadCollectionCommand.loadCollectionByUniqueId("new-collection")).thenReturn(collection);

      new DatasetSyncAjax().post(context);

      assertEquals("new-collection", dataset.getCollectionUniqueId());
      assertEquals(-1L, dataset.getCategoryId());
      datasets.verify(() -> DatasetRepository.updateCollectionUniqueId(dataset));
      process.verify(() -> ProcessDatasetCommand.startProcess(dataset));
    }
  }

  @Test
  void syncRejectsAnExplicitlyUnselectedTargetCollection() {
    WidgetContext context = mock(WidgetContext.class);
    when(context.hasRole("admin")).thenReturn(true);
    when(context.getParameterAsLong("id", -1)).thenReturn(42L);
    when(context.getParameterAsLong("datasetId", 42L)).thenReturn(42L);
    when(context.getParameter("collectionUniqueId")).thenReturn("");

    Dataset dataset = new Dataset();
    dataset.setId(42L);
    dataset.setCollectionUniqueId("old-collection");

    try (var datasets = mockStatic(DatasetRepository.class);
        var process = mockStatic(ProcessDatasetCommand.class)) {
      datasets.when(() -> DatasetRepository.findById(42L)).thenReturn(dataset);

      new DatasetSyncAjax().post(context);

      assertEquals("old-collection", dataset.getCollectionUniqueId());
      verify(context).setSuccess(false);
      process.verifyNoInteractions();
    }
  }
}
