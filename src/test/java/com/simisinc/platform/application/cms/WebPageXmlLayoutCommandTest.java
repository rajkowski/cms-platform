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

package com.simisinc.platform.application.cms;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.io.IOException;
import java.lang.reflect.Field;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import javax.servlet.ServletContext;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.MockedStatic;
import org.mockito.Mockito;

import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.Page;
import com.simisinc.platform.presentation.controller.XMLPageLoader;
import com.zeroio.platform.domain.model.tenant.WorkspaceContext;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

/**
 * Tests for WebPageXmlLayoutCommand using isolated page loaders
 */
class WebPageXmlLayoutCommandTest {

  private static final String LIBRARY_XML = "<widgets><widget name=\"content\" class=\"com.simisinc.platform.presentation.widgets.GenericWidget\"/></widgets>";
  private static final String PAGE_XML = "<pages><page name=\"/test-page\" title=\"Test\"><section><column><widget name=\"content\"/></column></section></page></pages>";
  private static final String CUSTOM_XML = "<page name=\"/custom\"><section><column><widget name=\"content\"/></column></section></page>";
  private static final String LIBRARY_PATH = "/WEB-INF/widgets/widget-library.xml";
  private static final String PAGE_DIR = "/WEB-INF/web-layouts/page";
  private static final String COLLECTION_DIR = "/WEB-INF/web-layouts/collection";
  private static final String SERVICES_DIR = "/WEB-INF/json-services";
  private static final String NOT_CONFIGURED = "/show/*/not-configured";

  @TempDir
  File tempDir;

  private Object originalPages;
  private Object originalMainPages;
  private Object originalWorkspacePages;
  private Object originalCustomPages;
  private Map<String, Page> pageMap;

  private static Field field(String name) throws ReflectiveOperationException {
    Field field = WebPageXmlLayoutCommand.class.getDeclaredField(name);
    field.setAccessible(true);
    return field;
  }

  @BeforeEach
  void isolateStatics() throws ReflectiveOperationException {
    originalPages = field("pages").get(null);
    originalMainPages = field("mainPages").get(null);
    originalWorkspacePages = field("workspacePages").get(null);
    originalCustomPages = field("customPagesByWorkspace").get(null);
    pageMap = new HashMap<>();
    field("pages").set(null, new XMLPageLoader(pageMap));
    field("mainPages").set(null, new XMLPageLoader(new HashMap<>()));
    field("workspacePages").set(null, new XMLPageLoader(new HashMap<>()));
    field("customPagesByWorkspace").set(null, new ConcurrentHashMap<String, XMLPageLoader>());
  }

  @AfterEach
  void restoreStatics() throws ReflectiveOperationException {
    field("pages").set(null, originalPages);
    field("mainPages").set(null, originalMainPages);
    field("workspacePages").set(null, originalWorkspacePages);
    field("customPagesByWorkspace").set(null, originalCustomPages);
  }

  private Page register(String name) {
    Page page = new Page(name, "", "");
    pageMap.put(name, page);
    return page;
  }

  private WebPage webPage(String link, String xml) {
    WebPage webPage = new WebPage();
    webPage.setLink(link);
    webPage.setPageXml(xml);
    webPage.setTitle("Custom title");
    return webPage;
  }

  @Test
  void accessorsDelegateToSystemPages() {
    Page home = register("/home");
    assertTrue(WebPageXmlLayoutCommand.containsPage("/home"));
    assertFalse(WebPageXmlLayoutCommand.containsPage("/other"));
    assertSame(home, WebPageXmlLayoutCommand.retrievePage("/home"));
    assertNotNull(WebPageXmlLayoutCommand.getWidgetLibrary());
    WebPageXmlLayoutCommand.reloadPages();
  }

  @Test
  void retrieveReturnsSystemPageFirst() {
    Page about = register("/about");
    assertSame(about, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/about"));
  }

  @Test
  void retrieveSystemPagesAreScopedByTenant() throws ReflectiveOperationException {
    Page shared = register("/shared");
    Map<String, Page> mainPageMap = new HashMap<>();
    Map<String, Page> workspacePageMap = new HashMap<>();
    field("mainPages").set(null, new XMLPageLoader(mainPageMap));
    field("workspacePages").set(null, new XMLPageLoader(workspacePageMap));
    Page mainHome = new Page("/", "", "");
    Page workspaceHome = new Page("/", "", "");
    mainPageMap.put("/", mainHome);
    workspacePageMap.put("/", workspaceHome);

    assertSame(mainHome, WebPageXmlLayoutCommand.retrievePage("/"));
    assertSame(shared, WebPageXmlLayoutCommand.retrievePage("/shared"));
    assertEquals(Set.of("/", "/shared"), WebPageXmlLayoutCommand.getPageNames());
    try (MockedStatic<WorkspaceContextManager> workspace = Mockito.mockStatic(WorkspaceContextManager.class)) {
      workspace.when(WorkspaceContextManager::getCurrentContext).thenReturn(new WorkspaceContext(7L, "host", null));
      assertSame(workspaceHome, WebPageXmlLayoutCommand.retrievePage("/"));
      assertSame(shared, WebPageXmlLayoutCommand.retrievePage("/shared"));
    }
  }

  @Test
  void retrieveCreatesAndCachesCustomPageFromXml() {
    WebPage custom = webPage("/custom", CUSTOM_XML);
    Page created = WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom");

    assertNotNull(created);
    assertEquals("/custom", created.getName());
    assertEquals("Custom title", created.getTitle());
    assertSame(created, WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom"));

    WebPageXmlLayoutCommand.removeCustomPage("/custom");
    assertNotNull(WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom"));
  }

  @Test
  void retrieveLooksUpCustomPageByPathWithoutWebPage() {
    WebPage custom = webPage("/custom", CUSTOM_XML);
    Page created = WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom");
    assertSame(created, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/custom"));
  }

  @Test
  void retrieveCustomPagesAreScopedByWorkspace() {
    WebPage custom = webPage("/custom", CUSTOM_XML);
    Page defaultPage = WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom");
    Page workspacePage;
    try (MockedStatic<WorkspaceContextManager> workspace = Mockito.mockStatic(WorkspaceContextManager.class)) {
      workspace.when(WorkspaceContextManager::getCurrentContext).thenReturn(new WorkspaceContext(7L, "host", null));
      workspacePage = WebPageXmlLayoutCommand.retrievePageForRequest(custom, "/custom");
    }
    assertNotNull(workspacePage);
    assertTrue(defaultPage != workspacePage);
  }

  @Test
  void retrieveHandlesInvalidXml() {
    WebPage broken = webPage("/broken", "<page><unclosed></page>");
    assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(broken, "/broken"));
  }

  @Test
  void retrieveUsesTemplateWhenNoXml() {
    Page template = register("/template");
    WebPage templated = webPage("/templated", null);
    templated.setTemplate("/template");
    assertSame(template, WebPageXmlLayoutCommand.retrievePageForRequest(templated, "/templated"));
  }

  @Test
  void retrieveReturnsNullWhenNothingMatches() {
    assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, "/unknown"));
    assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(webPage("/unknown", null), "/unknown"));
    assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, "/unknown/path"));
  }

  @Test
  void retrieveShowPages() {
    Page notConfigured = register(NOT_CONFIGURED);
    assertSame(notConfigured, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/show/abc"));
    assertSame(notConfigured, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/show/abc/settings"));

    Page base = register("/show/*");
    assertSame(base, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/show/abc"));

    Page settings = register("/show/*/settings");
    assertSame(settings, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/show/abc/settings"));

    Page assetsView = register("/show/*/assets/view");
    assertSame(assetsView, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/show/abc/assets/view"));
  }

  @Test
  void retrieveEditPages() {
    Page notConfigured = register(NOT_CONFIGURED);
    assertSame(notConfigured, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/edit/abc"));
    assertSame(notConfigured, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/edit/abc/more"));

    Page base = register("/edit/*");
    assertSame(base, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/edit/abc"));

    Page more = register("/edit/*/more");
    assertSame(more, WebPageXmlLayoutCommand.retrievePageForRequest(null, "/edit/abc/more"));
  }

  @Test
  void retrieveLocatesAlternatePages() {
    String path = "/a/b/c/d/e";
    assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, path));

    Page one = register("/a");
    assertSame(one, WebPageXmlLayoutCommand.retrievePageForRequest(null, path));
    Page two = register("/a/b");
    assertSame(two, WebPageXmlLayoutCommand.retrievePageForRequest(null, path));
    Page three = register("/a/b/c");
    assertSame(three, WebPageXmlLayoutCommand.retrievePageForRequest(null, path));
    Page four = register("/a/b/c/d");
    assertSame(four, WebPageXmlLayoutCommand.retrievePageForRequest(null, path));
    Page exact = register(path);
    assertSame(exact, WebPageXmlLayoutCommand.retrievePageForRequest(null, path));
  }

  private File writeFile(String relativePath, String content) throws IOException {
    File file = new File(tempDir, relativePath);
    Files.createDirectories(file.getParentFile().toPath());
    Files.writeString(file.toPath(), content);
    return file;
  }

  @Test
  void initFromDirectoryLoadsLayoutsAndCustomPages() throws MalformedURLException, IOException {
    writeFile("WEB-INF/widgets/widget-library.xml", LIBRARY_XML);
    writeFile("WEB-INF/web-layouts/page/test.xml", PAGE_XML);
    writeFile("WEB-INF/web-layouts/page/main/main.xml",
        "<pages><page name=\"/main-only\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    writeFile("WEB-INF/web-layouts/page/workspace/workspace.xml",
        "<pages><page name=\"/workspace-only\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    Files.createDirectories(new File(tempDir, "WEB-INF/web-layouts/collection/nested").toPath());
    writeFile("WEB-INF/web-layouts/collection/nested/collection.xml",
        "<pages><page name=\"/collection-page\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    Files.createDirectories(new File(tempDir, "WEB-INF/json-services").toPath());
    WebPage withXml = webPage("/stored", CUSTOM_XML);
    WebPage withoutXml = webPage("/plain", null);
    WebPage invalid = webPage("/invalid", "<page><oops></page>");
    try (MockedStatic<WebPageRepository> repo = Mockito.mockStatic(WebPageRepository.class)) {
      repo.when(WebPageRepository::findAll).thenReturn(List.of(withXml, withoutXml, invalid));

      Map<String, String> library = WebPageXmlLayoutCommand.init(tempDir);

      assertEquals("com.simisinc.platform.presentation.widgets.GenericWidget", library.get("content"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/test-page"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/collection-page"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/main-only"));
      assertFalse(WebPageXmlLayoutCommand.containsPage("/workspace-only"));
      assertNotNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, "/stored"));
      assertNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, "/plain"));

      try (MockedStatic<WorkspaceContextManager> workspace = Mockito.mockStatic(WorkspaceContextManager.class)) {
        workspace.when(WorkspaceContextManager::getCurrentContext).thenReturn(new WorkspaceContext(7L, "host", null));
        assertFalse(WebPageXmlLayoutCommand.containsPage("/main-only"));
        assertTrue(WebPageXmlLayoutCommand.containsPage("/workspace-only"));
      }
    }
  }

  @Test
  void initFromServletContextLoadsLayouts() throws IOException {
    File library = writeFile("WEB-INF/widgets/widget-library.xml", LIBRARY_XML);
    File page = writeFile("WEB-INF/web-layouts/page/test.xml", PAGE_XML);
    File collection = writeFile("WEB-INF/web-layouts/collection/col.xml",
        "<pages><page name=\"/collection-page\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    File main = writeFile("WEB-INF/web-layouts/page/main/main.xml",
        "<pages><page name=\"/main-only\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    File workspace = writeFile("WEB-INF/web-layouts/page/workspace/workspace.xml",
        "<pages><page name=\"/workspace-only\"><section><column><widget name=\"content\"/></column></section></page></pages>");
    File service = writeFile("WEB-INF/json-services/svc.xml", "<services><service name=\"/json/test\"/></services>");
    ServletContext context = Mockito.mock(ServletContext.class);
    Mockito.when(context.getResource(LIBRARY_PATH)).thenReturn(library.toURI().toURL());
    Mockito.when(context.getResourcePaths(PAGE_DIR))
        .thenReturn(Set.of(PAGE_DIR + "/test.xml", PAGE_DIR + "/main/", PAGE_DIR + "/workspace/"));
    Mockito.when(context.getResource(PAGE_DIR + "/test.xml")).thenReturn(page.toURI().toURL());
    Mockito.when(context.getResourcePaths(PAGE_DIR + "/main/")).thenReturn(Set.of(PAGE_DIR + "/main/main.xml"));
    Mockito.when(context.getResource(PAGE_DIR + "/main/main.xml")).thenReturn(main.toURI().toURL());
    Mockito.when(context.getResourcePaths(PAGE_DIR + "/workspace/"))
        .thenReturn(Set.of(PAGE_DIR + "/workspace/workspace.xml"));
    Mockito.when(context.getResource(PAGE_DIR + "/workspace/workspace.xml")).thenReturn(workspace.toURI().toURL());
    Mockito.when(context.getResourcePaths(COLLECTION_DIR)).thenReturn(Set.of(COLLECTION_DIR + "/col.xml"));
    Mockito.when(context.getResource(COLLECTION_DIR + "/col.xml")).thenReturn(collection.toURI().toURL());
    Mockito.when(context.getResourcePaths(SERVICES_DIR)).thenReturn(Set.of(SERVICES_DIR + "/svc.xml"));
    Mockito.when(context.getResource(SERVICES_DIR + "/svc.xml")).thenReturn(service.toURI().toURL());
    WebPage withXml = webPage("/stored", CUSTOM_XML);
    WebPage invalid = webPage("/invalid", "<page><oops></page>");
    WebPage withoutXml = webPage("/plain", null);
    try (MockedStatic<WebPageRepository> repo = Mockito.mockStatic(WebPageRepository.class)) {
      repo.when(WebPageRepository::findAll).thenReturn(List.of(withXml, invalid, withoutXml));

      Map<String, String> widgets = WebPageXmlLayoutCommand.init(context);

      assertTrue(widgets.containsKey("content"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/test-page"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/collection-page"));
      assertTrue(WebPageXmlLayoutCommand.containsPage("/main-only"));
      assertFalse(WebPageXmlLayoutCommand.containsPage("/workspace-only"));
      assertNotNull(WebPageXmlLayoutCommand.retrievePageForRequest(null, "/stored"));

      try (MockedStatic<WorkspaceContextManager> tenant = Mockito.mockStatic(WorkspaceContextManager.class)) {
        tenant.when(WorkspaceContextManager::getCurrentContext).thenReturn(new WorkspaceContext(7L, "host", null));
        assertFalse(WebPageXmlLayoutCommand.containsPage("/main-only"));
        assertTrue(WebPageXmlLayoutCommand.containsPage("/workspace-only"));
      }
    }
  }
}
