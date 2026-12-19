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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mockStatic;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.WidgetBase;
import com.simisinc.platform.application.cms.LoadWebPageCommand;
import com.simisinc.platform.application.cms.ValidateUserAccessToWebPageCommand;
import com.simisinc.platform.domain.model.cms.PageTreeNode;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.zeroio.platform.application.cms.LoadPageTreeCommand;

class PageChildrenWidgetTest extends WidgetBase {

  @Test
  void rendersOnlyPublishedAccessibleBranches() {
    preferences.put("useRootParent", "true");
    preferences.put("maxDepth", "3");
    preferences.put("filterPublished", "false");
    List<PageTreeNode> nodes = List.of(
        createNode(1, 1, "/published"),
        createNode(2, 2, "/draft"),
        createNode(3, 3, "/draft/child"),
        createNode(4, 2, "/restricted"),
        createNode(5, 1, "/available"));
    WebPage published = createPage(1, "/published", true, false);
    WebPage draft = createPage(2, "/draft", true, true);
    WebPage draftChild = createPage(3, "/draft/child", true, false);
    WebPage restricted = createPage(4, "/restricted", true, false);
    WebPage available = createPage(5, "/available", true, false);

    try (var tree = mockStatic(LoadPageTreeCommand.class);
        var pages = mockStatic(WebPageRepository.class);
        var access = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      tree.when(() -> LoadPageTreeCommand.loadPageTree(-1, 3, true)).thenReturn(nodes);
      pages.when(() -> WebPageRepository.findById(1)).thenReturn(published);
      pages.when(() -> WebPageRepository.findById(2)).thenReturn(draft);
      pages.when(() -> WebPageRepository.findById(3)).thenReturn(draftChild);
      pages.when(() -> WebPageRepository.findById(4)).thenReturn(restricted);
      pages.when(() -> WebPageRepository.findById(5)).thenReturn(available);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/published", widgetContext.getUserSession())).thenReturn(true);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/restricted", widgetContext.getUserSession())).thenReturn(false);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/available", widgetContext.getUserSession())).thenReturn(true);

      new PageChildrenWidget().execute(widgetContext);

      List<PageChildrenWidget.PageHierarchyItem> items = getHierarchyItems();
      assertEquals(List.of("/published", "/available"), items.stream().map(item -> item.getPage().getLink()).toList());
    }
  }

  @Test
  void doesNotLoadChildrenForAnInaccessibleConfiguredParent() {
    preferences.put("pageLink", "/restricted");
    WebPage restricted = createPage(10, "/restricted", true, false);

    try (var loader = mockStatic(LoadWebPageCommand.class);
        var tree = mockStatic(LoadPageTreeCommand.class);
        var access = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      loader.when(() -> LoadWebPageCommand.loadByLink("/restricted")).thenReturn(restricted);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/restricted", widgetContext.getUserSession())).thenReturn(false);

      new PageChildrenWidget().execute(widgetContext);

      assertEquals(null, pageRequest.getAttribute("childPages"));
      tree.verifyNoInteractions();
    }
  }

  @SuppressWarnings("unchecked")
  private List<PageChildrenWidget.PageHierarchyItem> getHierarchyItems() {
    return (List<PageChildrenWidget.PageHierarchyItem>) pageRequest.getAttribute("childPages");
  }

  private PageTreeNode createNode(long id, int level, String link) {
    PageTreeNode node = new PageTreeNode();
    node.setId(id);
    node.setTitle(link);
    node.setLink(link);
    node.setLevel(level);
    return node;
  }

  private WebPage createPage(long id, String link, boolean enabled, boolean draft) {
    WebPage page = new WebPage();
    page.setId(id);
    page.setLink(link);
    page.setEnabled(enabled);
    page.setDraft(draft);
    return page;
  }
}
