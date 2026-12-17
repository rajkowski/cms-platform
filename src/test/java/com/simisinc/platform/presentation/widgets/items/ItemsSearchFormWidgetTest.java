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
package com.simisinc.platform.presentation.widgets.items;

import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.simisinc.platform.WidgetBase;
import com.simisinc.platform.application.items.LoadCollectionCommand;
import com.simisinc.platform.domain.model.items.Collection;
import com.simisinc.platform.infrastructure.persistence.items.CategoryRepository;

class ItemsSearchFormWidgetTest extends WidgetBase {

  @Test
  void formRetainsSelectedFilterAndControlsApprovalOption() {
    preferences.put("collectionUniqueId", "catalog");
    preferences.put("showItemFilter", "false");
    addQueryParameter(widgetContext, "itemFilter", "pending");
    setRoles(widgetContext, ADMIN);
    try (var collections = mockStatic(LoadCollectionCommand.class); var categories = mockStatic(CategoryRepository.class)) {
      collections.when(() -> LoadCollectionCommand.loadCollectionByUniqueId("catalog")).thenReturn(new Collection());
      new ItemsSearchFormWidget().execute(widgetContext);
    }
    Assertions.assertEquals("false", pageRequest.getAttribute("showItemFilter"));
    Assertions.assertEquals(Boolean.TRUE, pageRequest.getAttribute("canFilterPending"));
    Assertions.assertEquals("pending", pageRequest.getAttribute("itemFilter"));
  }

  @Test
  void postPreservesFilterAlongsideOtherCriteria() {
    preferences.put("redirectTo", "/catalog");
    addQueryParameter(widgetContext, "name", "a guide");
    addQueryParameter(widgetContext, "selectedItemFilter", "modified");
    new ItemsSearchFormWidget().post(widgetContext);
    Assertions.assertEquals("modified", widgetContext.getSharedRequestValue("itemFilter"));
    Assertions.assertTrue(widgetContext.getRedirect().contains("searchName="));
    Assertions.assertTrue(widgetContext.getRedirect().contains("&itemFilter=modified"));
  }

  @Test
  void postAllClearsExistingFilter() {
    preferences.put("redirectTo", "/catalog");
    addQueryParameter(widgetContext, "selectedItemFilter", "all");
    new ItemsSearchFormWidget().post(widgetContext);
    Assertions.assertEquals("/catalog", widgetContext.getRedirect());
  }

  @Test
  void submittedFilterOverridesPreviousUrlFilter() {
    preferences.put("redirectTo", "/catalog");
    addQueryParameter(widgetContext, "itemFilter", "modified");
    addQueryParameter(widgetContext, "selectedItemFilter", "pending");
    addQueryParameter(widgetContext, "name", "guide");
    new ItemsSearchFormWidget().post(widgetContext);
    Assertions.assertEquals("pending", widgetContext.getSharedRequestValue("itemFilter"));
    Assertions.assertTrue(widgetContext.getRedirect().contains("itemFilter=pending"));
    Assertions.assertFalse(widgetContext.getRedirect().contains("itemFilter=modified"));
  }

  @Test
  void selectingAllClearsPreviousUrlFilter() {
    preferences.put("redirectTo", "/catalog");
    addQueryParameter(widgetContext, "itemFilter", "modified");
    addQueryParameter(widgetContext, "selectedItemFilter", "all");
    new ItemsSearchFormWidget().post(widgetContext);
    Assertions.assertEquals("all", widgetContext.getSharedRequestValue("itemFilter"));
    Assertions.assertEquals("/catalog", widgetContext.getRedirect());
  }

  @Test
  void formDisplaysSharedFilterAfterPostWithoutRedirect() {
    preferences.put("collectionUniqueId", "catalog");
    addQueryParameter(widgetContext, "itemFilter", "modified");
    addQueryParameter(widgetContext, "selectedItemFilter", "pending");
    ItemsSearchFormWidget widget = new ItemsSearchFormWidget();
    try (var collections = mockStatic(LoadCollectionCommand.class); var categories = mockStatic(CategoryRepository.class)) {
      widget.post(widgetContext);
      collections.when(() -> LoadCollectionCommand.loadCollectionByUniqueId("catalog")).thenReturn(new Collection());
      widget.execute(widgetContext);
    }
    Assertions.assertEquals("pending", pageRequest.getAttribute("itemFilter"));
  }
}
