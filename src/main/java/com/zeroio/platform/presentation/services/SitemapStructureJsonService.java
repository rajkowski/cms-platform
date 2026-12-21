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

package com.zeroio.platform.presentation.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.cms.WebPageXmlLayoutCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.MenuItem;
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.MenuItemRepository;
import com.simisinc.platform.infrastructure.persistence.cms.MenuTabRepository;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Handles JSON/AJAX GET requests for /json/sitemap/structure endpoint
 * Returns complete sitemap with menu tabs and items
 *
 * @author matt rajkowski
 * @created 2/7/26 3:00 PM
 */
public class SitemapStructureJsonService extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908893L;
  private static Log LOG = LogFactory.getLog(SitemapStructureJsonService.class);

  /**
   * Handles GET requests for sitemap structure
   *
   * @param context the widget context
   * @return context with JSON response
   */
  public JsonServiceContext get(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.sitemap.structure", context.getUserSession())) {
      LOG.debug("No permission to: " + SitemapStructureJsonService.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    try {
      // Load all site menus (tabs)
      List<MenuTab> menus = MenuTabRepository.findAll();
      List<WebPage> pages = WebPageRepository.findAll();
      Map<String, WebPage> pagesByLink = new HashMap<>();
      if (pages != null) {
        for (WebPage page : pages) {
          pagesByLink.put(page.getLink(), page);
        }
      }

      // Build JSON response
      StringBuilder json = new StringBuilder();
      json.append("{");
      json.append("\"menuTabs\": [");

      if (menus != null && !menus.isEmpty()) {
        boolean firstMenu = true;
        for (MenuTab menu : menus) {
          boolean isHomeTab = false;
          if (firstMenu && "/".equals(menu.getLink())) {
            isHomeTab = true;
          }
          if (!firstMenu) {
            json.append(",");
          }
          firstMenu = false;

          json.append("{");
          json.append("\"id\": ").append(menu.getId()).append(",");
          json.append("\"title\": \"").append(JsonCommand.toJson(menu.getName())).append("\",");
          json.append("\"link\": \"").append(JsonCommand.toJson(menu.getLink())).append("\",");
          json.append("\"icon\": \"").append(JsonCommand.toJson(menu.getIcon())).append("\",");
          json.append("\"pageTitle\": \"").append(JsonCommand.toJson(menu.getPageTitle())).append("\",");
          json.append("\"pageKeywords\": \"").append(JsonCommand.toJson(menu.getPageKeywords())).append("\",");
          json.append("\"pageDescription\": \"").append(JsonCommand.toJson(menu.getPageDescription())).append("\",");
          json.append("\"draft\": ").append(menu.isDraft()).append(",");
          json.append("\"enabled\": ").append(menu.isEnabled()).append(",");
          json.append("\"comments\": \"").append(JsonCommand.toJson(menu.getComments())).append("\",");
          json.append("\"roles\": ").append(jsonArray(menu.getRoles())).append(",");
          json.append("\"groups\": ").append(jsonArray(menu.getGroups())).append(",");
          appendPageState(json, menu.getLink(), pagesByLink.get(menu.getLink()));
          json.append(",\"order\": ").append(menu.getTabOrder()).append(",");
          if (isHomeTab) {
            json.append("\"home\": true,");
          }

          // Load menu items for this menu
          List<MenuItem> items = MenuItemRepository.findAllByMenuTab(menu);
          json.append("\"items\": [");

          if (items != null && !items.isEmpty()) {
            boolean firstItem = true;
            for (MenuItem item : items) {
              if (!firstItem) {
                json.append(",");
              }
              firstItem = false;

              json.append("{");
              json.append("\"id\": ").append(item.getId()).append(",");
              json.append("\"title\": \"").append(JsonCommand.toJson(item.getName())).append("\",");
              json.append("\"link\": \"").append(JsonCommand.toJson(item.getLink())).append("\",");
              json.append("\"icon\": \"").append(JsonCommand.toJson(item.getIcon())).append("\",");
              json.append("\"pageTitle\": \"").append(JsonCommand.toJson(item.getPageTitle())).append("\",");
              json.append("\"pageKeywords\": \"").append(JsonCommand.toJson(item.getPageKeywords())).append("\",");
              json.append("\"pageDescription\": \"").append(JsonCommand.toJson(item.getPageDescription())).append("\",");
              json.append("\"draft\": ").append(item.isDraft()).append(",");
              json.append("\"enabled\": ").append(item.isEnabled()).append(",");
              json.append("\"comments\": \"").append(JsonCommand.toJson(item.getComments())).append("\",");
              json.append("\"roles\": ").append(jsonArray(item.getRoles())).append(",");
              json.append("\"groups\": ").append(jsonArray(item.getGroups())).append(",");
              appendPageState(json, item.getLink(), pagesByLink.get(item.getLink()));
              json.append(",\"order\": ").append(item.getItemOrder());
              json.append("}");
            }
          }

          json.append("]");
          json.append("}");
        }
      }

      json.append("]");

      // Include page library listing
      json.append(",\"pageLibrary\":[");
      if (pages != null && !pages.isEmpty()) {
        boolean firstPage = true;
        for (WebPage page : pages) {
          if (!firstPage) {
            json.append(",");
          }
          firstPage = false;
          String title = StringUtils.isNotBlank(page.getTitle()) ? page.getTitle() : page.getLink();
          json.append("{");
          json.append("\"id\": ").append(page.getId()).append(",");
          json.append("\"title\": \"").append(JsonCommand.toJson(title)).append("\",");
          json.append("\"link\": \"").append(JsonCommand.toJson(page.getLink())).append("\",");
          appendPageState(json, page.getLink(), page);
          json.append("}");
        }
      }
      json.append("]");
      json.append("}");

      return context.writeOk(json.toString(), null);

    } catch (Exception e) {
      LOG.error("Error loading sitemap structure: " + e.getMessage(), e);
      return context.writeError("An unexpected error occurred");
    }
  }

  private static String jsonArray(String[] values) {
    String json = JsonCommand.toJsonArray(values);
    return StringUtils.isBlank(json) ? "[]" : json;
  }

  private static void appendPageState(StringBuilder json, String link, WebPage page) {
    boolean filePageExists = WebPageXmlLayoutCommand.containsPage(link);
    boolean pageExists = page != null || filePageExists;
    boolean hasPageLayout = pageExists && (filePageExists
        || (page != null && (StringUtils.isNotBlank(page.getPageXml()) || StringUtils.isNotBlank(page.getTemplate()))));
    json.append("\"pageExists\": ").append(pageExists).append(",");
    json.append("\"pageDraft\": ").append(page != null && page.getDraft()).append(",");
    json.append("\"pageRedirectUrl\": \"")
        .append(JsonCommand.toJson(page == null ? "" : StringUtils.defaultString(page.getRedirectUrl()))).append("\",");
    json.append("\"pageHasPageXml\": ").append(hasPageLayout).append(",");
    json.append("\"pageSeoIncomplete\": ").append(page != null && !"/".equals(link) && StringUtils.isBlank(page.getTitle()));
  }

}
