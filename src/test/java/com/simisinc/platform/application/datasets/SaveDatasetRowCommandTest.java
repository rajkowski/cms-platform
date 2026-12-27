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

import com.simisinc.platform.domain.model.datasets.Dataset;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.domain.model.items.Item;
import com.simisinc.platform.application.items.SaveItemCommand;
import com.simisinc.platform.infrastructure.persistence.items.ItemRepository;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import java.util.Arrays;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mockStatic;

/**
 * @author matt rajkowski
 * @created 4/28/2026 12:00 PM
 */
class SaveDatasetRowCommandTest {

  @Test
  void constructItemMapsCommaDelimitedTags() {
    Item item = new Item();
    Dataset dataset = new Dataset();
    Collection collection = new Collection();
    collection.setId(1L);

    SaveDatasetRowCommand.constructItem(
        item,
        new String[] { "Tag A, Tag B,Tag A" },
        dataset,
        collection,
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags"),
        Collections.singletonList(""));

    Assertions.assertArrayEquals(new String[] { "Tag A", "Tag B" }, item.getTags());
  }

  @Test
  void constructItemMapsSemicolonDelimitedTags() {
    Item item = new Item();
    Dataset dataset = new Dataset();
    Collection collection = new Collection();
    collection.setId(1L);

    SaveDatasetRowCommand.constructItem(
        item,
        new String[] { "Tag A; Tag B ; ;Tag C" },
        dataset,
        collection,
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags"),
        Collections.singletonList(""));

    Assertions.assertArrayEquals(new String[] { "Tag A", "Tag B", "Tag C" }, item.getTags());
  }

  @Test
  void constructItemMapsTagsWithSplitOption() {
    Item item = new Item();
    Dataset dataset = new Dataset();
    Collection collection = new Collection();
    collection.setId(1L);

    SaveDatasetRowCommand.constructItem(
        item,
        new String[] { "Tag A|Tag B|Tag C" },
        dataset,
        collection,
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags_column"),
        Collections.singletonList("tags"),
        Arrays.asList("split(\"|\")"));

    Assertions.assertArrayEquals(new String[] { "Tag A", "Tag B", "Tag C" }, item.getTags());
  }

  @Test
  void constructItemNormalizesTypedCustomFields() {
    Item item = new Item();
    Dataset dataset = new Dataset();
    dataset.setFieldTypes(new String[] { "boolean", "money", "url" });
    Collection collection = new Collection();
    collection.setId(1L);

    SaveDatasetRowCommand.constructItem(
        item,
        new String[] { "Yes", "$1,250.50", "example.com/product" },
        dataset,
        collection,
        Arrays.asList("enabled", "price", "website"),
        Arrays.asList("Enabled", "Price", "Website"),
        Arrays.asList("custom", "custom", "custom"),
        Arrays.asList("", "", ""));

    Assertions.assertEquals("true", item.getCustomField("Enabled").getValue());
    Assertions.assertEquals("boolean", item.getCustomField("Enabled").getType());
    Assertions.assertEquals("1250.50", item.getCustomField("Price").getValue());
    Assertions.assertEquals("money", item.getCustomField("Price").getType());
    Assertions.assertEquals("http://example.com/product", item.getCustomField("Website").getValue());
  }

  @Test
  void validateRowSkipsRowsMissingMappedColumns() {
    String[] row = new String[] { "Footer" };

    Assertions.assertNull(DatasetRecordCommand.validateRow(row, Arrays.asList("name", "", "", "url")));
    Assertions.assertNull(DatasetRecordCommand.validateRow(row, Arrays.asList("name", "", "", "")));
  }

  @Test
  void saveRecordSkipsRowsMissingMappedColumns() {
    Dataset dataset = datasetForNameMapping();
    dataset.setFieldMappings(new String[] { "name", "", "", "url" });
    dataset.setFieldOptions(new String[] { "", "", "", "" });

    try (MockedStatic<SaveItemCommand> saveItem = mockStatic(SaveItemCommand.class)) {
      Assertions.assertTrue(SaveDatasetRowCommand.saveRecord(new String[] { "Footer" }, dataset, collection()));
      saveItem.verifyNoInteractions();
    }
  }

  @Test
  void saveRecordTracksAddedRecords() {
    Dataset dataset = datasetForNameMapping();
    Collection collection = collection();
    try (MockedStatic<ItemRepository> items = mockStatic(ItemRepository.class);
         MockedStatic<SaveItemCommand> saveItem = mockStatic(SaveItemCommand.class)) {
      items.when(() -> ItemRepository.findByDatasetKeyValue("key-1", dataset.getId())).thenReturn(null);
      saveItem.when(() -> SaveItemCommand.saveBatchItem(isNull(), any(Item.class))).thenReturn(true);

      Assertions.assertTrue(SaveDatasetRowCommand.saveRecord(new String[] { "key-1", "Record" }, dataset, collection));
      Assertions.assertEquals(1, dataset.getSyncRecordCount());
      Assertions.assertEquals(1, dataset.getSyncAddCount());
      Assertions.assertEquals(0, dataset.getSyncUpdateCount());
    }
  }

  @Test
  void saveRecordTracksUpdatedRecords() {
    Dataset dataset = datasetForNameMapping();
    Collection collection = collection();
    Item existing = new Item();
    existing.setId(10L);
    try (MockedStatic<ItemRepository> items = mockStatic(ItemRepository.class);
         MockedStatic<SaveItemCommand> saveItem = mockStatic(SaveItemCommand.class)) {
      items.when(() -> ItemRepository.findByDatasetKeyValue("key-1", dataset.getId())).thenReturn(existing);
      items.when(() -> ItemRepository.findById(existing.getId())).thenReturn(existing);
      saveItem.when(() -> SaveItemCommand.saveBatchItem(eq(existing), any(Item.class))).thenReturn(true);

      Assertions.assertTrue(SaveDatasetRowCommand.saveRecord(new String[] { "key-1", "Record" }, dataset, collection));
      Assertions.assertEquals(1, dataset.getSyncRecordCount());
      Assertions.assertEquals(0, dataset.getSyncAddCount());
      Assertions.assertEquals(1, dataset.getSyncUpdateCount());
    }
  }

  private static Dataset datasetForNameMapping() {
    Dataset dataset = new Dataset();
    dataset.setId(5L);
    dataset.setUniqueColumnName("key");
    dataset.setColumnNames(new String[] { "key", "name" });
    dataset.setFieldTitles(new String[] { "Key", "Name" });
    dataset.setFieldMappings(new String[] { "", "name" });
    dataset.setFieldOptions(new String[] { "", "" });
    dataset.setSyncRecordCount(0);
    dataset.setSyncAddCount(0);
    dataset.setSyncUpdateCount(0);
    return dataset;
  }

  private static Collection collection() {
    Collection collection = new Collection();
    collection.setId(2L);
    return collection;
  }
}
