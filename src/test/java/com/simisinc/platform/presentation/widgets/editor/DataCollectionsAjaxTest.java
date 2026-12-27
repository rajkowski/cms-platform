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

import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;

class DataCollectionsAjaxTest {

  @Test
  void collectionListUsesCountsForEachCollection() throws JsonProcessingException {
    WidgetContext context = mock(WidgetContext.class);
    when(context.hasRole("admin")).thenReturn(true);

    Collection first = collection(7L, "First", 99L);
    first.setHeaderBgColor("#123456");
    Collection second = collection(9L, "Second", 2L);

    try (var collections = mockStatic(CollectionRepository.class);
        var items = mockStatic(ItemRepository.class)) {
      collections.when(CollectionRepository::findAll).thenReturn(List.of(first, second));
      items.when(() -> ItemRepository.countByCollectionId(7L)).thenReturn(3L);
      items.when(() -> ItemRepository.countByCollectionId(9L)).thenReturn(8L);

      new DataCollectionsAjax().execute(context);
    }

    ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
    verify(context).setJson(json.capture());

    JsonNode collectionsJson = JsonCommand.fromString(json.getValue()).path("collections");
    assertEquals(2, collectionsJson.size());
    assertEquals("First", collectionsJson.get(0).path("name").asText());
    assertEquals(3, collectionsJson.get(0).path("itemCount").asLong());
    assertEquals("#123456", collectionsJson.get(0).path("headerBgColor").asText());
    assertEquals("Second", collectionsJson.get(1).path("name").asText());
    assertEquals(8, collectionsJson.get(1).path("itemCount").asLong());
  }

  private static Collection collection(long id, String name, long staleItemCount) {
    Collection collection = new Collection();
    collection.setId(id);
    collection.setName(name);
    collection.setUniqueId(name.toLowerCase());
    collection.setItemCount(staleItemCount);
    return collection;
  }
}
