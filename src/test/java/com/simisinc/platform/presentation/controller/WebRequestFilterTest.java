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
package com.simisinc.platform.presentation.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.servlet.FilterChain;
import javax.servlet.ServletContext;
import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.TenantRegistry;
import com.simisinc.platform.application.CreateSessionCommand;
import com.simisinc.platform.application.SaveSessionCommand;
import com.simisinc.platform.application.SaveVisitorCommand;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.application.cms.BlockedIPListCommand;
import com.simisinc.platform.application.cms.HostnameCommand;
import com.simisinc.platform.application.cms.LoadBlockedIPListCommand;
import com.simisinc.platform.application.cms.LoadWebPageCommand;
import com.simisinc.platform.application.cms.WebPageXmlLayoutCommand;
import com.simisinc.platform.application.login.AuthenticateLoginCommand;
import com.simisinc.platform.application.oauth.OAuthConfigurationCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.domain.model.Visitor;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.login.UserLoginRepository;
import com.zaxxer.hikari.HikariDataSource;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.presentation.controller.RoleConstants;

class WebRequestFilterTest {

  @Test
  void requestUsesApplicationDataSourceDuringFilter() throws Exception {
    HikariDataSource appDataSource = mock(HikariDataSource.class);
    setApplicationDataSource(appDataSource);

    javax.sql.DataSource previousDefault = DB.getDataSource();
    javax.sql.DataSource defaultDataSource = mock(javax.sql.DataSource.class);
    DB.setDataSource(defaultDataSource);
    DB.clearTenantDataSource();

    HostnameCommand.setList("hostname-allow-list.csv", Collections.singletonList("localhost"));
    BlockedIPListCommand.setList("ip-allow-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("ip-deny-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("url-block-list.csv", Collections.emptyList());

    try (var loadBlockedIPListCommand = mockStatic(LoadBlockedIPListCommand.class)) {
      loadBlockedIPListCommand.when(LoadBlockedIPListCommand::retrieveCachedIpAddressList).thenReturn(Collections.emptyList());

      HttpServletRequest request = mock(HttpServletRequest.class);
      HttpServletResponse response = mock(HttpServletResponse.class);
      HttpSession session = mock(HttpSession.class);
      ServletContext servletContext = mock(ServletContext.class);
      when(request.getServletContext()).thenReturn(servletContext);
      when(request.getContextPath()).thenReturn("");
      when(request.getScheme()).thenReturn("http");
      when(request.getServerName()).thenReturn("localhost");
      when(request.getRemoteAddr()).thenReturn("127.0.0.1");
      when(request.getRequestURI()).thenReturn("/favicon.ico");
      when(request.getHeader("Referer")).thenReturn(null);
      when(request.getHeader("USER-AGENT")).thenReturn("test-agent");
      when(request.getHeaderNames()).thenReturn(Collections.emptyEnumeration());
      when(request.getCookies()).thenReturn(new Cookie[0]);
      when(request.getSession()).thenReturn(session);
      when(request.getMethod()).thenReturn("GET");
      when(request.getHeader(SessionConstants.X_VIEW_MODE)).thenReturn(null);
      when(session.getAttribute(SessionConstants.CONTROLLER)).thenReturn(null);
      when(session.getAttribute(SessionConstants.USER)).thenReturn(null);
      when(session.getId()).thenReturn("session-1");

      FilterChain chain = (servletRequest, servletResponse) -> {
        assertSame(appDataSource, DB.getDataSource());
      };

      try {
        DB.clearTenantDataSource();
        new WebRequestFilter().doFilter(request, response, chain);
        assertNull(DB.getTenantDataSource());
      } finally {
        if (previousDefault == null) {
          DB.clearTenantDataSource();
        } else {
          DB.setDataSource(previousDefault);
        }
        DB.clearTenantDataSource();
      }
    }
  }

  @Test
  void unresolvedWorkspaceUsesApplicationDataSourceWithoutWorkspaceContext() throws Exception {
    HikariDataSource appDataSource = mock(HikariDataSource.class);
    setApplicationDataSource(appDataSource);
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("1", mock(javax.sql.DataSource.class));
    WorkspaceContextManager.activate(1L, "workspace.example.com");

    HostnameCommand.setList("hostname-allow-list.csv", Collections.singletonList("localhost"));
    BlockedIPListCommand.setList("ip-allow-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("ip-deny-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("url-block-list.csv", Collections.emptyList());

    try (var loadBlockedIPListCommand = mockStatic(LoadBlockedIPListCommand.class);
        var workspaceResolutionCommand = mockStatic(WorkspaceResolutionCommand.class);
        var oAuthConfigurationCommand = mockStatic(OAuthConfigurationCommand.class)) {
      loadBlockedIPListCommand.when(LoadBlockedIPListCommand::retrieveCachedIpAddressList).thenReturn(Collections.emptyList());
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::isTenantRoutingEnabled).thenReturn(true);
      workspaceResolutionCommand.when(() -> WorkspaceResolutionCommand.resolveWorkspace("localhost")).thenReturn(null);
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::isEnabled).thenReturn(false);

      HttpServletRequest request = mock(HttpServletRequest.class);
      HttpServletResponse response = mock(HttpServletResponse.class);
      ServletContext servletContext = mock(ServletContext.class);
      when(request.getServletContext()).thenReturn(servletContext);
      when(request.getContextPath()).thenReturn("");
      when(request.getScheme()).thenReturn("http");
      when(request.getServerName()).thenReturn("localhost");
      when(request.getRemoteAddr()).thenReturn("127.0.0.1");
      when(request.getRequestURI()).thenReturn("/api");
      when(request.getHeader("Referer")).thenReturn(null);
      when(request.getHeader("USER-AGENT")).thenReturn("test-agent");
      when(request.getHeaderNames()).thenReturn(Collections.emptyEnumeration());

      FilterChain chain = (servletRequest, servletResponse) -> {
        assertNull(WorkspaceContextManager.getCurrentContext());
        assertSame(appDataSource, DB.getDataSource());
      };

      new WebRequestFilter().doFilter(request, response, chain);
    } finally {
      WorkspaceContextManager.clear();
      DB.setTenantRegistry(new TenantRegistry());
    }
  }

  @Test
  void expiredWorkspaceSessionIsRestoredFromUserTokenCookie() throws Exception {
    HikariDataSource appDataSource = mock(HikariDataSource.class);
    javax.sql.DataSource tenantDataSource = mock(javax.sql.DataSource.class);
    setApplicationDataSource(appDataSource);
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("1", tenantDataSource);

    HostnameCommand.setList("hostname-allow-list.csv", Collections.singletonList("workspace.example.com"));
    BlockedIPListCommand.setList("ip-allow-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("ip-deny-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("url-block-list.csv", Collections.emptyList());

    Workspace workspace = mock(Workspace.class);
    when(workspace.getId()).thenReturn(1L);
    User user = mock(User.class);
    when(user.getId()).thenReturn(42L);
    Visitor visitor = mock(Visitor.class);
    when(visitor.getToken()).thenReturn("visitor-token");
    UserSession restoredSession = new UserSession();

    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    HttpSession session = mockSession(new HashMap<>());
    when(request.getContextPath()).thenReturn("");
    when(request.getScheme()).thenReturn("https");
    when(request.getServerName()).thenReturn("workspace.example.com");
    when(request.getRemoteAddr()).thenReturn("127.0.0.1");
    when(request.getRequestURI()).thenReturn("/page");
    when(request.getMethod()).thenReturn("GET");
    when(request.getHeader("USER-AGENT")).thenReturn("test-agent");
    when(request.getHeaderNames()).thenReturn(Collections.emptyEnumeration());
    when(request.getCookies()).thenReturn(new Cookie[] { new Cookie(CookieConstants.USER_TOKEN, "user-token") });
    when(request.getSession()).thenReturn(session);
    when(session.getId()).thenReturn("new-session");

    boolean[] chained = { false };
    FilterChain chain = (servletRequest, servletResponse) -> {
      chained[0] = true;
      assertTrue(restoredSession.isLoggedIn());
      assertSame(tenantDataSource, DB.getDataSource());
    };

    try (var loadBlockedIPListCommand = mockStatic(LoadBlockedIPListCommand.class);
        var workspaceResolutionCommand = mockStatic(WorkspaceResolutionCommand.class);
        var createSessionCommand = mockStatic(CreateSessionCommand.class);
        var saveSessionCommand = mockStatic(SaveSessionCommand.class);
        var saveVisitorCommand = mockStatic(SaveVisitorCommand.class);
        var loadSitePropertyCommand = mockStatic(LoadSitePropertyCommand.class);
        var authenticateLoginCommand = mockStatic(AuthenticateLoginCommand.class);
        var userLoginRepository = mockStatic(UserLoginRepository.class)) {
      loadBlockedIPListCommand.when(LoadBlockedIPListCommand::retrieveCachedIpAddressList).thenReturn(Collections.emptyList());
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::isTenantRoutingEnabled).thenReturn(true);
      workspaceResolutionCommand.when(() -> WorkspaceResolutionCommand.isDefaultWorkspace("workspace.example.com")).thenReturn(false);
      workspaceResolutionCommand.when(() -> WorkspaceResolutionCommand.resolveWorkspace("workspace.example.com"))
          .thenReturn(workspace);
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl).thenReturn("https://main.example.com");
      createSessionCommand.when(() -> CreateSessionCommand.createSession(UserSession.WEB_SOURCE, "new-session", "127.0.0.1",
          null, "test-agent")).thenReturn(restoredSession);
      saveVisitorCommand.when(() -> SaveVisitorCommand.saveVisitor(restoredSession)).thenReturn(visitor);
      loadSitePropertyCommand.when(() -> LoadSitePropertyCommand.loadByName("site.cart")).thenReturn("false");
      authenticateLoginCommand.when(() -> AuthenticateLoginCommand.getAuthenticatedUser("user-token")).thenReturn(user);

      new WebRequestFilter().doFilter(request, response, chain);

      assertTrue(chained[0]);
      verify(response, never()).setHeader(anyString(), anyString());
      verify(response, never()).setStatus(any(Integer.class));
    } finally {
      WorkspaceContextManager.clear();
      DB.setTenantRegistry(new TenantRegistry());
    }
  }

  @ParameterizedTest
  @CsvSource({
      ", , , true",
      RoleConstants.GUEST + ", , , true",
      "admin, , , false",
      ", members, , false",
      ", , admin, false"
  })
  void workspaceGuestNavigationHonorsPageAndLayoutPermissions(String role, String group, String layoutRole, boolean publicPage)
      throws Exception {
    HikariDataSource appDataSource = mock(HikariDataSource.class);
    javax.sql.DataSource tenantDataSource = mock(javax.sql.DataSource.class);
    setApplicationDataSource(appDataSource);
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("1", tenantDataSource);

    HostnameCommand.setList("hostname-allow-list.csv", Collections.singletonList("workspace.example.com"));
    BlockedIPListCommand.setList("ip-allow-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("ip-deny-list.csv", Collections.emptyList());
    BlockedIPListCommand.setList("url-block-list.csv", Collections.emptyList());

    Workspace workspace = mock(Workspace.class);
    when(workspace.getId()).thenReturn(1L);
    WebPage webPage = new WebPage();
    webPage.setEnabled(true);
    if (role != null) {
      webPage.setRoles(new String[] { role });
    }
    if (group != null) {
      webPage.setGroups(new String[] { group });
    }
    Page layout = new Page();
    if (layoutRole != null) {
      layout.setRoles(List.of(layoutRole));
    }
    Visitor visitor = mock(Visitor.class);
    when(visitor.getToken()).thenReturn("visitor-token");
    UserSession guestSession = new UserSession();

    HttpServletRequest request = mock(HttpServletRequest.class);
    HttpServletResponse response = mock(HttpServletResponse.class);
    HttpSession session = mockSession(new HashMap<>());
    when(request.getContextPath()).thenReturn("");
    when(request.getScheme()).thenReturn("https");
    when(request.getServerName()).thenReturn("workspace.example.com");
    when(request.getRemoteAddr()).thenReturn("127.0.0.1");
    when(request.getRequestURI()).thenReturn("/public");
    when(request.getMethod()).thenReturn("GET");
    when(request.getHeader("USER-AGENT")).thenReturn("test-agent");
    when(request.getHeaderNames()).thenReturn(Collections.emptyEnumeration());
    when(request.getCookies()).thenReturn(new Cookie[0]);
    when(request.getSession()).thenReturn(session);
    when(session.getId()).thenReturn("guest-session");

    boolean[] chained = { false };
    FilterChain chain = (servletRequest, servletResponse) -> {
      chained[0] = true;
      assertFalse(guestSession.isLoggedIn());
      assertSame(tenantDataSource, DB.getDataSource());
    };

    try (var loadBlockedIPListCommand = mockStatic(LoadBlockedIPListCommand.class);
        var workspaceResolutionCommand = mockStatic(WorkspaceResolutionCommand.class);
        var createSessionCommand = mockStatic(CreateSessionCommand.class);
        var saveSessionCommand = mockStatic(SaveSessionCommand.class);
        var saveVisitorCommand = mockStatic(SaveVisitorCommand.class);
        var loadSitePropertyCommand = mockStatic(LoadSitePropertyCommand.class);
        var loadWebPageCommand = mockStatic(LoadWebPageCommand.class);
        var webPageXmlLayoutCommand = mockStatic(WebPageXmlLayoutCommand.class);
        var oAuthConfigurationCommand = mockStatic(OAuthConfigurationCommand.class)) {
      loadBlockedIPListCommand.when(LoadBlockedIPListCommand::retrieveCachedIpAddressList).thenReturn(Collections.emptyList());
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::isTenantRoutingEnabled).thenReturn(true);
      workspaceResolutionCommand.when(() -> WorkspaceResolutionCommand.isDefaultWorkspace("workspace.example.com")).thenReturn(false);
      workspaceResolutionCommand.when(() -> WorkspaceResolutionCommand.resolveWorkspace("workspace.example.com"))
          .thenReturn(workspace);
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl).thenReturn("https://main.example.com");
      createSessionCommand.when(() -> CreateSessionCommand.createSession(UserSession.WEB_SOURCE, "guest-session", "127.0.0.1",
          null, "test-agent")).thenReturn(guestSession);
      saveVisitorCommand.when(() -> SaveVisitorCommand.saveVisitor(guestSession)).thenReturn(visitor);
      loadSitePropertyCommand.when(() -> LoadSitePropertyCommand.loadByName("site.cart")).thenReturn("false");
      loadSitePropertyCommand.when(() -> LoadSitePropertyCommand.loadByNameAsBoolean("site.online")).thenReturn(true);
      loadWebPageCommand.when(() -> LoadWebPageCommand.loadByLink("/public")).thenReturn(webPage);
      webPageXmlLayoutCommand.when(() -> WebPageXmlLayoutCommand.retrievePageForRequest(webPage, "/public")).thenReturn(layout);
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::isEnabled).thenReturn(true);
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::allowsPublicAccess).thenReturn(false);

      new WebRequestFilter().doFilter(request, response, chain);

      assertEquals(publicPage, chained[0]);
      if (publicPage) {
        verify(response, never()).setHeader(anyString(), anyString());
        verify(response, never()).setStatus(any(Integer.class));
      } else {
        verify(response).setHeader("Location", "https://main.example.com");
        verify(response).setStatus(HttpServletResponse.SC_MOVED_TEMPORARILY);
      }
    } finally {
      WorkspaceContextManager.clear();
      DB.setTenantRegistry(new TenantRegistry());
    }
  }

  @Test
  void workspaceLaunchPreservesWorkspaceAcrossOAuthRedirect() {
    HttpServletRequest request = mock(HttpServletRequest.class);
    when(request.getParameter("workspace")).thenReturn("tenant one");
    when(request.getParameter("resource")).thenReturn("/admin/visual-image-editor");

    assertEquals("/workspace-launch?workspace=tenant%20one&resource=%2Fadmin%2Fvisual-image-editor",
        WebRequestFilter.oauthResource(request, PageServlet.WORKSPACE_LAUNCH_RESOURCE));
  }

  @Test
  void privateWorkspaceDoesNotAllowGuestAccess() {
    try (var loadSitePropertyCommand = mockStatic(LoadSitePropertyCommand.class);
        var oAuthConfigurationCommand = mockStatic(OAuthConfigurationCommand.class)) {
      loadSitePropertyCommand.when(() -> LoadSitePropertyCommand.loadByName("site.public")).thenReturn("false");
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::isEnabled).thenReturn(false);

      assertFalse(WebRequestFilter.allowsTenantGuestAccess("GET", "/", new UserSession()));
      oAuthConfigurationCommand.verify(OAuthConfigurationCommand::isEnabled, never());
    }
  }

  @Test
  void workspaceDefaultsToPublicWhenSitePropertyIsMissing() {
    try (var loadSitePropertyCommand = mockStatic(LoadSitePropertyCommand.class);
        var oAuthConfigurationCommand = mockStatic(OAuthConfigurationCommand.class)) {
      loadSitePropertyCommand.when(() -> LoadSitePropertyCommand.loadByName("site.public")).thenReturn(null);
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::isEnabled).thenReturn(false);

      assertTrue(WebRequestFilter.allowsTenantGuestAccess("GET", "/", new UserSession()));
    }
  }

  private static HttpSession mockSession(Map<String, Object> attributes) {
    HttpSession session = mock(HttpSession.class);
    when(session.getAttribute(anyString())).thenAnswer(invocation -> attributes.get(invocation.getArgument(0)));
    doAnswer(invocation -> {
      attributes.put(invocation.getArgument(0), invocation.getArgument(1));
      return null;
    }).when(session).setAttribute(anyString(), any());
    return session;
  }

  private static void setApplicationDataSource(HikariDataSource dataSource) throws Exception {
    Field field = com.simisinc.platform.infrastructure.database.ConnectionPool.class.getDeclaredField("applicationDS");
    field.setAccessible(true);
    field.set(null, dataSource);
  }
}
