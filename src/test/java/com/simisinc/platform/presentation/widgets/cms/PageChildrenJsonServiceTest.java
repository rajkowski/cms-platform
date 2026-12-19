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
package com.simisinc.platform.presentation.widgets.cms;

import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.cms.ValidateUserAccessToWebPageCommand;
import com.simisinc.platform.domain.model.cms.PageTreeNode;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.controller.UserSession;
import com.zeroio.platform.application.cms.LoadPageTreeCommand;

class PageChildrenJsonServiceTest {

  @Test
  void fullHierarchyExcludesUnpublishedNodesAndTheirSubtrees() {
    JsonServiceContext context = createContext("0", true, false);
    UserSession userSession = mock(UserSession.class);
    when(context.getUserSession()).thenReturn(userSession);

    List<PageTreeNode> nodes = List.of(
        createNode(1, 1, "/one"),
        createNode(2, 2, "/draft"),
        createNode(3, 3, "/draft/child"),
        createNode(4, 2, "/accessible"));
    WebPage publishedRoot = createPage(1, "/one", true, false);
    WebPage draft = createPage(2, "/draft", true, true);
    WebPage draftChild = createPage(3, "/draft/child", true, false);
    WebPage accessibleSibling = createPage(4, "/accessible", true, false);

    try (var tree = mockStatic(LoadPageTreeCommand.class);
        var pages = mockStatic(WebPageRepository.class);
        var access = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      tree.when(() -> LoadPageTreeCommand.loadPageTree(-1, 0, true)).thenReturn(nodes);
      pages.when(() -> WebPageRepository.findById(1)).thenReturn(publishedRoot);
      pages.when(() -> WebPageRepository.findById(2)).thenReturn(draft);
      pages.when(() -> WebPageRepository.findById(3)).thenReturn(draftChild);
      pages.when(() -> WebPageRepository.findById(4)).thenReturn(accessibleSibling);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/one", userSession)).thenReturn(true);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/draft/child", userSession)).thenReturn(true);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/accessible", userSession)).thenReturn(true);

      new PageChildrenJsonService().get(context);

      verify(context).writeOk(argThat(json -> json.contains("\"id\":1") && json.contains("\"id\":4")
          && !json.contains("\"id\":2") && !json.contains("\"id\":3")
          && json.contains("\"hasChildren\":true")), isNull());
    }
  }

  @Test
  void excludesPagesTheUserCannotAccess() {
    JsonServiceContext context = createContext("0", false, true);
    UserSession userSession = mock(UserSession.class);
    when(context.getUserSession()).thenReturn(userSession);

    List<PageTreeNode> nodes = List.of(
        createNode(10, 1, "/available"),
        createNode(11, 1, "/restricted"));
    WebPage available = createPage(10, "/available", true, false);
    WebPage restricted = createPage(11, "/restricted", true, false);

    try (var tree = mockStatic(LoadPageTreeCommand.class);
        var pages = mockStatic(WebPageRepository.class);
        var access = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      tree.when(() -> LoadPageTreeCommand.loadPageTree(-1, 1, true)).thenReturn(nodes);
      pages.when(() -> WebPageRepository.findById(10)).thenReturn(available);
      pages.when(() -> WebPageRepository.findById(11)).thenReturn(restricted);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/available", userSession)).thenReturn(true);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/restricted", userSession)).thenReturn(false);

      new PageChildrenJsonService().get(context);

      verify(context).writeOk(argThat(json -> json.contains("\"id\":10") && !json.contains("\"id\":11")), isNull());
    }
  }

  @Test
  void rejectsAnInaccessibleParentContext() {
    JsonServiceContext context = createContext("20", false, true);
    UserSession userSession = mock(UserSession.class);
    when(context.getUserSession()).thenReturn(userSession);
    when(context.getParameter("includeParents")).thenReturn("true");
    WebPage restricted = createPage(20, "/restricted", true, false);

    try (var tree = mockStatic(LoadPageTreeCommand.class);
        var pages = mockStatic(WebPageRepository.class);
        var access = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      pages.when(() -> WebPageRepository.findById(20)).thenReturn(restricted);
      access.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/restricted", userSession)).thenReturn(false);

      new PageChildrenJsonService().get(context);

      verify(context).writeOk(argThat(json -> json.contains("\"currentPage\":null") && json.contains("\"children\":[]")), isNull());
      tree.verifyNoInteractions();
    }
  }

  private JsonServiceContext createContext(String parentId, boolean fullHierarchy, boolean directChildrenOnly) {
    JsonServiceContext context = mock(JsonServiceContext.class);
    when(context.getParameter("parentId")).thenReturn(parentId);
    when(context.getParameter("fullHierarchy")).thenReturn(String.valueOf(fullHierarchy));
    when(context.getParameter("directChildrenOnly")).thenReturn(String.valueOf(directChildrenOnly));
    return context;
  }

  private PageTreeNode createNode(long id, int level, String link) {
    PageTreeNode node = new PageTreeNode();
    node.setId(id);
    node.setTitle(link);
    node.setLink(link);
    node.setLevel(level);
    node.setHasChildren(true);
    return node;
  }

  private WebPage createPage(long id, String link, boolean enabled, boolean draft) {
    WebPage page = new WebPage();
    page.setId(id);
    page.setTitle(link);
    page.setLink(link);
    page.setEnabled(enabled);
    page.setDraft(draft);
    return page;
  }
}
