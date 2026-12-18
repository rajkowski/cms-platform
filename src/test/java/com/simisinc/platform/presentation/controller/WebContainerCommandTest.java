/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.presentation.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.servlet.http.HttpServletRequest;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.simisinc.platform.presentation.widgets.cms.WebContainerContext;
import com.zeroio.platform.domain.model.tenant.WorkspaceContext;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

/**
 * @author matt rajkowski
 * @created 7/14/2022 8:00 AM
 */
class WebContainerCommandTest {
  public static class BlankWidget extends GenericWidget {
    @Override
    public WidgetContext execute(WidgetContext context) {
      context.setHtml(" \n ");
      return context;
    }
  }

  @Test
  void disabledModernDescendantsNeverResolveWidgets() throws Exception {
    for (int disabledLevel = 0; disabledLevel < 3; disabledLevel++) {
      Header header = new Header("header.default");
      Section section = new Section();
      Column column = new Column();
      Widget widget = new Widget("probe");
      section.setEnabled(disabledLevel != 0);
      column.setEnabled(disabledLevel != 1);
      widget.setEnabled(disabledLevel != 2);
      column.getWidgets().add(widget);
      section.getColumns().add(column);
      header.getSections().add(section);
      WebContainerContext context = mock(WebContainerContext.class);
      when(context.getPageRequest()).thenReturn(mock(PageRequest.class));
      when(context.getControllerSession()).thenReturn(mock(ControllerSession.class));
      HeaderRenderInfo renderInfo = new HeaderRenderInfo(header, "/current");
      WebContainerCommand.processWidgets(context, header.getSections(), renderInfo, Map.of(), mock(UserSession.class), Map.of(), null);
      verify(context, never()).getWidgetInstances();
      Assertions.assertTrue(renderInfo.getSectionRenderInfoList().isEmpty());
    }
  }

  @Test
  void modernWhitespaceOutputDoesNotCreateEmptyBands() throws Exception {
    Header header = new Header("header.default");
    Section section = new Section();
    Column column = new Column();
    column.getWidgets().add(new Widget("blank"));
    section.getColumns().add(column);
    header.getSections().add(section);
    PageRequest request = mock(PageRequest.class);
    when(request.getAttributes()).thenReturn(new HashMap<>());
    when(request.getAttributeNames()).thenReturn(Collections.emptyEnumeration());
    WebContainerContext context = mock(WebContainerContext.class);
    when(context.getPageRequest()).thenReturn(request);
    when(context.getControllerSession()).thenReturn(mock(ControllerSession.class));
    when(context.getWidgetInstances()).thenReturn(Map.of("blank", new BlankWidget()));
    HeaderRenderInfo renderInfo = new HeaderRenderInfo(header, "/current");
    WebContainerCommand.processWidgets(context, header.getSections(), renderInfo, Map.of(), mock(UserSession.class), Map.of(), null);
    Assertions.assertTrue(renderInfo.getSectionRenderInfoList().isEmpty());
  }

  @Test
  void disabledModernHeaderDoesNotAccessWidgetState() {
    Header header = new Header("header.default");
    header.setEnabled(false);
    WebContainerContext context = mock(WebContainerContext.class);
    HeaderRenderInfo renderInfo = new HeaderRenderInfo(header, "/current");
    Assertions.assertDoesNotThrow(
        () -> WebContainerCommand.processWidgets(context, List.of(), renderInfo, Map.of(), new UserSession(), Map.of(), null));
    Assertions.assertTrue(renderInfo.getSectionRenderInfoList().isEmpty());
  }

  @Test
  void replaceVariable() {
    // User information
    User user = new User();
    user.setId(1L);
    user.setFirstName("Sam");
    user.setLastName("O'Dell");

    String content = "Hi ${user.fullName}, welcome to the site.";
    String term = "user.fullName";
    Object bean = user;
    String property = "fullName";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("Hi Sam O'Dell, welcome to the site.", value);
  }

  @Test
  void replaceSqlVariable() {
    // User information
    User user = new User();
    user.setId(1L);
    user.setFirstName("Sam");
    user.setLastName("O'Dell");

    String content = "Hi ${user.fullName:sql}, welcome to the site.";
    String term = "user.fullName";
    Object bean = user;
    String property = "fullName";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("Hi Sam O''Dell, welcome to the site.", value);
  }

  @Test
  void replaceHtmlVariable() {
    // User information
    User user = new User();
    user.setId(1L);
    user.setNickname("\"Goal\" of 75%");

    String content = "<p>${user.nickname:html}</p>";
    String term = "user.nickname";
    Object bean = user;
    String property = "nickname";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("<p>&quot;Goal&quot; of 75%</p>", value);
  }

  @Test
  void replaceToHtmlVariable() {
    // User information
    User user = new User();
    user.setId(1L);
    user.setNickname("\"Goal\" of 75%");

    String content = "${user.nickname:toHtml}";
    String term = "user.nickname";
    Object bean = user;
    String property = "nickname";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("<html><head></head><body>\"Goal\" of 75%</body></html>", value);
  }

  @Test
  void replaceJsonVariable() {
    // User information
    User user = new User();
    user.setId(1L);
    user.setNickname("\"Goal\" of 75%");

    String content = "{\"nickname\":\"${user.nickname:json}\"}";
    String term = "user.nickname";
    Object bean = user;
    String property = "nickname";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("{\"nickname\":\"\\\"Goal\\\" of 75%\"}", value);
  }

  @Test
  void replaceVariableButBlank() {
    // User information
    User user = new User();
    user.setId(1L);

    String content = "Hi ${user.fullName:sql}, welcome to the site.";
    String term = "user.fullName";
    Object bean = user;
    String property = "fullName";

    String value = WebContainerCommand.replaceVariable(content, term, bean, property);

    Assertions.assertEquals("Hi , welcome to the site.", value);
  }

  @Test
  void replaceWithParameterValue() {
    PageRequest request = mock(PageRequest.class);
    when(request.getParameter("name")).thenReturn("Sam");

    String content = "Hi ${request.name}, welcome to the site.";
    String value = WebContainerCommand.replaceVariableWithParameterValue(request, content);

    Assertions.assertEquals("Hi Sam, welcome to the site.", value);
  }

  @Test
  void replaceWithParameterValueEncoding() {
    PageRequest request = mock(PageRequest.class);
    when(request.getParameter("name")).thenReturn("Sam \"O'Dell\"");

    String content = "Hi ${request.name:html}, welcome to the site.";
    String value = WebContainerCommand.replaceVariableWithParameterValue(request, content);

    Assertions.assertEquals("Hi Sam &quot;O&apos;Dell&quot;, welcome to the site.", value);
  }

  @Test
  void loopReplaceWithParameterValueEncoding() {
    PageRequest request = mock(PageRequest.class);
    when(request.getParameter("name")).thenReturn("Sam");
    String content = "Hi ${request.name:html}, welcome to the site. Your name is ${request.name:html}.";
    while (content.contains("${request.")) {
      content = WebContainerCommand.replaceVariableWithParameterValue(request, content);
    }
    Assertions.assertEquals("Hi Sam, welcome to the site. Your name is Sam.", content);
  }

  @Test
  void loopErrorReplaceWithParameterValueEncoding() {
    PageRequest request = mock(PageRequest.class);
    when(request.getParameter("name")).thenReturn("Sam");
    String content = "Hi ${request.name, welcome to the site. Your name is ${request.name:html.";
    while (content.contains("${request.")) {
      content = WebContainerCommand.replaceVariableWithParameterValue(request, content);
    }
    Assertions.assertEquals("Hi ", content);
  }

  // ==================== Tests for resolveRedirect ====================

  private WorkspaceContext activeWorkspaceContext() {
    return new WorkspaceContext(1L, "pal-doc.localhost", null);
  }

  private PageRequest pageRequestWithContextPath(String contextPath) {
    PageRequest pageRequest = mock(PageRequest.class);
    when(pageRequest.getContextPath()).thenReturn(contextPath);
    return pageRequest;
  }

  /**
   * Test Priority 1: Request with active workspace context - HTTP with default port (80)
   * Should use request scheme/host/port and NOT include the default port in URL
   */
  @Test
  void resolveRedirectWithRequestContextHttpDefaultPort() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("http");
      when(request.getServerPort()).thenReturn(80);
      when(request.getServerName()).thenReturn("pal-doc.localhost");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/cms"), "/admin/users", request);

      Assertions.assertEquals("http://pal-doc.localhost/cms/admin/users", result,
          "Should use request details and omit default port 80");
    }
  }

  /**
   * Test Priority 1: Request with active workspace context - HTTPS with default port (443)
   * Should use request scheme/host/port and NOT include the default port in URL
   */
  @Test
  void resolveRedirectWithRequestContextHttpsDefaultPort() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("https");
      when(request.getServerPort()).thenReturn(443);
      when(request.getServerName()).thenReturn("pal-doc.localhost");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath(""), "/workspace-selector", request);

      Assertions.assertEquals("https://pal-doc.localhost/workspace-selector", result,
          "Should use request details and omit default port 443");
    }
  }

  /**
   * Test Priority 1: Request with active workspace context - Custom port (8080)
   * Should use request scheme/host/port and INCLUDE non-default port in URL
   */
  @Test
  void resolveRedirectWithRequestContextCustomPort() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("http");
      when(request.getServerPort()).thenReturn(8080);
      when(request.getServerName()).thenReturn("pal-doc.localhost");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/cms"), "/admin/users", request);

      Assertions.assertEquals("http://pal-doc.localhost:8080/cms/admin/users", result,
          "Should use request details and include non-default port 8080");
    }
  }

  /**
   * Test Priority 1: Request with active workspace context - Port <= 0 (edge case)
   * Should treat port <= 0 as default and not include in URL
   */
  @Test
  void resolveRedirectWithRequestContextZeroPort() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("http");
      when(request.getServerPort()).thenReturn(0);
      when(request.getServerName()).thenReturn("localhost");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath(""), "/admin", request);

      Assertions.assertEquals("http://localhost/admin", result,
          "Should treat port <= 0 as default and omit from URL");
    }
  }

  /**
   * Test Priority 1: Request with active workspace context - HTTPS with custom port (8443)
   * Should use request scheme/host/port and INCLUDE non-default port
   */
  @Test
  void resolveRedirectWithRequestContextHttpsCustomPort() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("https");
      when(request.getServerPort()).thenReturn(8443);
      when(request.getServerName()).thenReturn("secure.example.com");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/app"), "/secure/page", request);

      Assertions.assertEquals("https://secure.example.com:8443/app/secure/page", result,
          "Should use request details and include non-default HTTPS port 8443");
    }
  }

  /**
   * Test Priority 2: No workspace context - should fallback to LoadSitePropertyCommand
   * Database site.url property is available and should be used
   */
  @Test
  void resolveRedirectFallbackToSiteUrl() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class);
         MockedStatic<LoadSitePropertyCommand> propMock = mockStatic(LoadSitePropertyCommand.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(null);

      HttpServletRequest request = mock(HttpServletRequest.class);
      propMock.when(() -> LoadSitePropertyCommand.loadByName("site.url"))
          .thenReturn("http://pal-doc.localhost:8080");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/cms"), "/admin/users", request);

      Assertions.assertEquals("http://pal-doc.localhost:8080/cms/admin/users", result,
          "Should fallback to database site.url property when context unavailable");
    }
  }

  /**
   * Test Priority 2: HttpRequest is null - should fallback to LoadSitePropertyCommand
   * Demonstrates handling when httpRequest parameter is null
   */
  @Test
  void resolveRedirectNullRequestFallbackToSiteUrl() {
    try (MockedStatic<LoadSitePropertyCommand> propMock = mockStatic(LoadSitePropertyCommand.class)) {
      propMock.when(() -> LoadSitePropertyCommand.loadByName("site.url"))
          .thenReturn("https://example.com");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/app"), "/page", null);

      Assertions.assertEquals("https://example.com/app/page", result,
          "Should fallback to site.url when httpRequest is null");
    }
  }

  /**
   * Test Priority 3: No workspace context and no site.url - should use relative path
   * Last resort fallback when both context and database property are unavailable
   */
  @Test
  void resolveRedirectFallbackToRelativePath() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class);
         MockedStatic<LoadSitePropertyCommand> propMock = mockStatic(LoadSitePropertyCommand.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(null);

      HttpServletRequest request = mock(HttpServletRequest.class);
      propMock.when(() -> LoadSitePropertyCommand.loadByName("site.url")).thenReturn("");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/cms"), "/admin", request);

      Assertions.assertEquals("/cms/admin", result,
          "Should return relative path when context and site.url are unavailable");
    }
  }

  /**
   * Test Priority 3: Fallback to relative path with empty contextPath
   */
  @Test
  void resolveRedirectFallbackToRelativePathNoContext() {
    try (MockedStatic<LoadSitePropertyCommand> propMock = mockStatic(LoadSitePropertyCommand.class)) {
      propMock.when(() -> LoadSitePropertyCommand.loadByName("site.url")).thenReturn(null);

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath(""), "/page", null);

      Assertions.assertEquals("/page", result,
          "Should return just redirectPath when context path is empty");
    }
  }

  /**
   * Test: Empty contextPath with workspace context active
   * Should correctly handle empty context path
   */
  @Test
  void resolveRedirectEmptyContextPath() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("http");
      when(request.getServerPort()).thenReturn(8080);
      when(request.getServerName()).thenReturn("localhost");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath(""), "/admin", request);

      Assertions.assertEquals("http://localhost:8080/admin", result,
          "Should handle empty context path correctly");
    }
  }

  /**
   * Test: Multiple slashes in contextPath and redirectPath
   * Should correctly handle path concatenation
   */
  @Test
  void resolveRedirectMultiplePaths() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("https");
      when(request.getServerPort()).thenReturn(443);
      when(request.getServerName()).thenReturn("app.example.com");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath("/cms/admin"), "/users/edit?id=123", request);

      Assertions.assertEquals("https://app.example.com/cms/admin/users/edit?id=123", result,
          "Should correctly concatenate complex paths");
    }
  }

  /**
   * Test: Priority precedence - workspace context takes priority over site.url
   * When both are available, workspace context (request) should be used
   */
  @Test
  void resolveRedirectPriorityContextOverSiteUrl() {
    try (MockedStatic<WorkspaceContextManager> contextMock = mockStatic(WorkspaceContextManager.class);
         MockedStatic<LoadSitePropertyCommand> propMock = mockStatic(LoadSitePropertyCommand.class)) {
      contextMock.when(WorkspaceContextManager::getCurrentContext).thenReturn(activeWorkspaceContext());

      HttpServletRequest request = mock(HttpServletRequest.class);
      when(request.getScheme()).thenReturn("http");
      when(request.getServerPort()).thenReturn(8080);
      when(request.getServerName()).thenReturn("actual-tenant.localhost");

      propMock.when(() -> LoadSitePropertyCommand.loadByName("site.url"))
          .thenReturn("http://wrong-domain.com");

      String result = WebContainerCommand.resolveRedirect(pageRequestWithContextPath(""), "/page", request);

      Assertions.assertEquals("http://actual-tenant.localhost:8080/page", result,
          "Should prefer workspace context over database site.url");

      propMock.verify(() -> LoadSitePropertyCommand.loadByName("site.url"), never());
    }
  }
}
