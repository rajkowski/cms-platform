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

package com.simisinc.platform.application.items;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.items.CollectionRepository;

class SaveCollectionCommandTest {

  @Test
  void savesAnEditedUniqueId() throws Exception {
    Collection previous = collection(7L, "Products", "products");
    Collection requested = collection(7L, "Products", "featured-products");

    try (var repository = mockStatic(CollectionRepository.class)) {
      repository.when(() -> CollectionRepository.findById(7L)).thenReturn(previous);
      repository.when(() -> CollectionRepository.findByUniqueId("featured-products")).thenReturn(null);
      repository.when(() -> CollectionRepository.save(any(Collection.class)))
          .thenAnswer(invocation -> invocation.getArgument(0));

      Collection saved = SaveCollectionCommand.saveCollection(requested);

      assertEquals("featured-products", saved.getUniqueId());
    }
  }

  @Test
  void rejectsAnEditedUniqueIdUsedByAnotherCollection() {
    Collection previous = collection(7L, "Products", "products");
    Collection requested = collection(7L, "Products", "featured-products");
    Collection duplicate = collection(9L, "Featured Products", "featured-products");

    try (var repository = mockStatic(CollectionRepository.class)) {
      repository.when(() -> CollectionRepository.findByUniqueId("featured-products")).thenReturn(duplicate);
      repository.when(() -> CollectionRepository.findById(7L)).thenReturn(previous);

      DataException exception = assertThrows(DataException.class,
          () -> SaveCollectionCommand.saveCollection(requested));

      assertEquals("Please check the form and try again:\nA unique ID is required", exception.getMessage());
    }
  }

  @Test
  void rejectsInvalidUniqueIdCharacters() {
    Collection requested = collection(-1L, "Products", "Featured Products");

    try (var repository = mockStatic(CollectionRepository.class)) {
      DataException exception = assertThrows(DataException.class,
          () -> SaveCollectionCommand.saveCollection(requested));

      assertEquals("Please check the form and try again:\nThe unique ID contains invalid characters", exception.getMessage());
    }
  }

  private static Collection collection(long id, String name, String uniqueId) {
    Collection collection = new Collection();
    collection.setId(id);
    collection.setName(name);
    collection.setUniqueId(uniqueId);
    collection.setCreatedBy(1L);
    return collection;
  }
}
