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

package com.simisinc.platform.application.cms;

import java.io.File;
import java.net.MalformedURLException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import javax.servlet.ServletContext;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.Page;
import com.simisinc.platform.presentation.controller.XMLPageLoader;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

/**
 * Handles loading and retrieving page layouts for different page types (pages, collections, etc.)
 *
 * @author matt rajkowski
 * @created 2/8/21 9:45 PM
 */
public class WebPageXmlLayoutCommand {

  private static Log LOG = LogFactory.getLog(WebPageXmlLayoutCommand.class);

  private static XMLPageLoader pages = new XMLPageLoader(new HashMap<>());
  private static XMLPageLoader mainPages = new XMLPageLoader(new HashMap<>());
  private static XMLPageLoader workspacePages = new XMLPageLoader(new HashMap<>());
  private static Map<String, XMLPageLoader> customPagesByWorkspace = new ConcurrentHashMap<>();

  public static Map<String, String> init(File webAppPath) throws MalformedURLException {
    // Load the widget library, the XML validates against it
    pages.loadWidgetLibrary(new File(webAppPath, "/WEB-INF/widgets/widget-library.xml").toURI().toURL());
    mainPages.setWidgetLibrary(pages.getWidgetLibrary());
    workspacePages.setWidgetLibrary(pages.getWidgetLibrary());
    XMLPageLoader customPages = getCustomPages();
    customPages.setWidgetLibrary(pages.getWidgetLibrary());

    // Load the page layouts and json services
    LOG.info("Loading the page layouts from a directory...");
    addLayoutDirectory(new File(webAppPath, "/WEB-INF/web-layouts/page"));
    addLayoutDirectory(new File(webAppPath, "/WEB-INF/web-layouts/collection"));
    // @todo remove when json services are separate
    pages.addDirectory(new File(webAppPath, "/WEB-INF/json-services"));
    pages.load();
    mainPages.load();
    workspacePages.load();

    // Test and Pre-process the XML layouts
    LOG.info("Loading the custom page layouts...");
    List<WebPage> webPageList = WebPageRepository.findAll();
    for (WebPage webPage : webPageList) {
      try {
        if (webPage.getPageXml() != null) {
          customPages.addFromXml(webPage.getLink(), webPage);
        }
      } catch (Exception e) {
        LOG.error("Page XML Error: " + webPage.getLink() + " " + e.getMessage(), e);
      }
    }
    return pages.getWidgetLibrary();
  }

  public static Map<String, String> init(ServletContext servletContext) throws MalformedURLException {
    // Load the widget library, the XML validates against it
    pages.loadWidgetLibrary(servletContext.getResource("/WEB-INF/widgets/widget-library.xml"));
    mainPages.setWidgetLibrary(pages.getWidgetLibrary());
    workspacePages.setWidgetLibrary(pages.getWidgetLibrary());
    XMLPageLoader customPages = getCustomPages();
    customPages.setWidgetLibrary(pages.getWidgetLibrary());

    // Load the page layouts and json services
    LOG.info("Loading the page layouts...");

    // Pages
    addServletLayoutDirectory(servletContext, "/WEB-INF/web-layouts/page");

    // Collections
    addServletLayoutDirectory(servletContext, "/WEB-INF/web-layouts/collection");

    // Services
    // @todo remove when json services are separate
    Set<String> serviceResourcePaths = servletContext.getResourcePaths("/WEB-INF/json-services");
    for (String file : serviceResourcePaths) {
      LOG.debug("Found service file: " + file);
      pages.addFile(servletContext.getResource(file));
    }

    pages.load();
    mainPages.load();
    workspacePages.load();

    // Test and Pre-process the XML layouts
    LOG.info("Loading the custom page layouts...");
    List<WebPage> webPageList = WebPageRepository.findAll();
    for (WebPage webPage : webPageList) {
      try {
        if (webPage.getPageXml() != null) {
          customPages.addFromXml(webPage.getLink(), webPage);
        }
      } catch (Exception e) {
        LOG.error("Page XML Error: " + webPage.getLink() + " " + e.getMessage(), e);
      }
    }
    return pages.getWidgetLibrary();
  }

  public static void reloadPages() {
    pages.load();
    mainPages.load();
    workspacePages.load();
  }

  public static boolean containsPage(String name) {
    return retrievePage(name) != null;
  }

  public static Page retrievePage(String name) {
    XMLPageLoader tenantPages = WorkspaceContextManager.getCurrentContext() == null ? mainPages : workspacePages;
    Page page = tenantPages.get(name);
    return page != null ? page : pages.get(name);
  }

  public static Set<String> getPageNames() {
    Set<String> pageNames = new HashSet<>(pages.getPageNames());
    XMLPageLoader tenantPages = WorkspaceContextManager.getCurrentContext() == null ? mainPages : workspacePages;
    pageNames.addAll(tenantPages.getPageNames());
    return pageNames;
  }

  public static void removeCustomPage(String name) {
    getCustomPages().remove(name);
  }

  public static Map<String, String> getWidgetLibrary() {
    return pages.getWidgetLibrary();
  }

  public static Page retrievePageForRequest(WebPage webPage, String pagePath) {
    XMLPageLoader customPages = getCustomPages();
    // Check the system cache for this page (or link?)
    Page pageRef = retrievePage(pagePath);
    if (pageRef != null) {
      LOG.debug("Found page: " + pagePath);
    }
    if (pageRef == null) {
      // Check the custom pages
      if (webPage != null) {
        // Try the link first for dynamic pages
        pageRef = customPages.get(webPage.getLink());
      }
      if (pageRef == null) {
        pageRef = customPages.get(pagePath);
      }
    }

    // Determine the best source of the page design (it may have expired)
    if (pageRef == null) {
      // Check the Web Page Repository for more info
      if (webPage != null) {
        if (StringUtils.isNotBlank(webPage.getPageXml())) {
          pageRef = customPages.get(pagePath);
          if (pageRef == null) {
            try {
              // @todo pre-process these
              LOG.debug("Creating page from XML...");
              pageRef = customPages.addFromXml(pagePath, webPage);
            } catch (Exception e) {
              LOG.error("The XML had an error...", e);
            }
          }
        } else if (StringUtils.isNotBlank(webPage.getTemplate())) {
          LOG.debug("Looking for XML template: " + webPage.getTemplate());
          pageRef = retrievePage(webPage.getTemplate());
        }
      }

      // Still not found? Look for an alternate page name...
      // /admin/documentation/wiki/Home
      if (pageRef == null) {
        int slashIndex = pagePath.indexOf("/", 1);
        if (slashIndex > 1) {
          // /show/itemUniqueId
          // /show/itemUniqueId/settings
          // /show/itemUniqueId/assets/file
          int doubleSlashIndex = pagePath.indexOf("/", slashIndex + 1);
          String[] pathArray = pagePath.substring(1).split("/");
          if ("show".equals(pathArray[0])) {
            if (doubleSlashIndex > -1) {
              pageRef = locatePage("/show/*" + pagePath.substring(doubleSlashIndex));
            } else {
              pageRef = retrievePage("/show/*");
            }
            if (pageRef == null) {
              // Always return the base page for later expanding the item
              pageRef = retrievePage("/show/*/not-configured");
            }
          } else if ("edit".equals(pathArray[0])) {
            if (doubleSlashIndex > -1) {
              pageRef = locatePage("/edit/*" + pagePath.substring(doubleSlashIndex));
            } else {
              pageRef = retrievePage("/edit/*");
            }
            if (pageRef == null) {
              // Always return the base page for later expanding the item
              pageRef = retrievePage("/show/*/not-configured");
            }
          } else {
            pageRef = locatePage(pagePath);
          }
        }
        // @todo customize the page by collection
        // @todo customize the page by item and tab
      }
    }
    return pageRef;
  }

  private static XMLPageLoader getCustomPages() {
    String workspaceScope = WorkspaceContextManager.getCurrentContext() == null ? "default-site"
        : String.valueOf(WorkspaceContextManager.getCurrentContext().workspaceId());
    return customPagesByWorkspace.computeIfAbsent(workspaceScope, ignored -> {
      XMLPageLoader customPages = new XMLPageLoader(new HashMap<>());
      customPages.setWidgetLibrary(pages.getWidgetLibrary());
      return customPages;
    });
  }

  private static Page locatePage(String pagePath) {
    LOG.debug("Locate page: " + pagePath);

    // Check the given name as-is
    Page pageRef = retrievePage(pagePath);
    if (pageRef != null) {
      return pageRef;
    }

    // Break down the url to search for parts of it, to remove variables
    int slashIndex = pagePath.indexOf("/", 1);
    int doubleSlashIndex = pagePath.indexOf("/", slashIndex + 1);
    int tripleSlashIndex = pagePath.indexOf("/", doubleSlashIndex + 1);
    int quadrupleSlashIndex = pagePath.indexOf("/", tripleSlashIndex + 1);

    // Look for /show/*/assets/view
    if (quadrupleSlashIndex > 1) {
      String alternatePage = pagePath.substring(0, quadrupleSlashIndex);
      LOG.debug("Looking for alternate XML page (4): " + alternatePage);
      pageRef = retrievePage(alternatePage);
    }
    // Look for /show/*/assets
    if (pageRef == null && tripleSlashIndex > 1) {
      String alternatePage = pagePath.substring(0, tripleSlashIndex);
      LOG.debug("Looking for alternate XML page (3): " + alternatePage);
      pageRef = retrievePage(alternatePage);
    }
    if (!pagePath.startsWith("/show/*") && !pagePath.startsWith("/edit/*")) {
      // Look for /news/*
      if (pageRef == null && doubleSlashIndex > 1) {
        String alternatePage = pagePath.substring(0, doubleSlashIndex);
        LOG.debug("Looking for alternate XML page (2): " + alternatePage);
        pageRef = retrievePage(alternatePage);
      }
      // Look for /news
      if (pageRef == null) {
        String alternatePage = pagePath.substring(0, slashIndex);
        LOG.debug("Looking for alternate XML page (1): " + alternatePage);
        pageRef = retrievePage(alternatePage);
      }
    }
    return pageRef;
  }

  private static void addLayoutDirectory(File directory) throws MalformedURLException {
    File[] children = directory.listFiles();
    if (children == null) {
      return;
    }
    for (File child : children) {
      if (!child.isDirectory()) {
        pages.addFile(child.toURI().toURL());
      } else if ("main".equals(child.getName())) {
        mainPages.addDirectory(child);
      } else if ("workspace".equals(child.getName())) {
        workspacePages.addDirectory(child);
      } else {
        addLayoutDirectory(child);
      }
    }
  }

  private static void addServletLayoutDirectory(ServletContext servletContext, String directory)
      throws MalformedURLException {
    Set<String> resourcePaths = servletContext.getResourcePaths(directory);
    if (resourcePaths == null) {
      return;
    }
    for (String resourcePath : resourcePaths) {
      if (resourcePath.endsWith("/")) {
        addServletLayoutDirectory(servletContext, resourcePath);
        continue;
      }
      LOG.debug("Found layout file: " + resourcePath);
      XMLPageLoader loader = getServletLayoutLoader(resourcePath);
      loader.addFile(servletContext.getResource(resourcePath));
    }
  }

  private static XMLPageLoader getServletLayoutLoader(String resourcePath) {
    if (resourcePath.contains("/web-layouts/page/main/") ||
        resourcePath.contains("/web-layouts/collection/main/")) {
      return mainPages;
    }
    if (resourcePath.contains("/web-layouts/page/workspace/") ||
        resourcePath.contains("/web-layouts/collection/workspace/")) {
      return workspacePages;
    }
    return pages;
  }
}
