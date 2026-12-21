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

package com.simisinc.platform.presentation.widgets.cms;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.cms.SaveMenuTabCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.MenuItem;
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.infrastructure.persistence.cms.MenuTabRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Handles JSON/AJAX POST requests for /json/sitemap/create-item endpoint
 * Creates a new menu item in a tab from a dragged page
 *
 * @author matt rajkowski
 * @created 2/9/26 8:30 PM
 */
public class SitemapCreateItemJsonService extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908894L;
  private static Log LOG = LogFactory.getLog(SitemapCreateItemJsonService.class);

  /**
   * Handles POST requests to create a new menu item
   *
   * @param context the JSON service context
   * @return context with JSON response
   */
  @Override
  public JsonServiceContext post(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.sitemap.create-item", context.getUserSession())) {
      LOG.debug("No permission to: " + SitemapCreateItemJsonService.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    try {
      // Get required parameters
      long tabId = context.getParameterAsLong("tabId", -1);
      String title = context.getParameter("title");
      String link = context.getParameter("link");

      if (tabId == -1) {
        return context.writeError("Tab ID is required");
      }

      if (StringUtils.isBlank(title)) {
        title = "Menu Item";
      }

      if (StringUtils.isBlank(link)) {
        return context.writeError("Link is required");
      }

      // Load the menu tab
      MenuTab menuTab = MenuTabRepository.findById(tabId);
      if (menuTab == null) {
        return context.writeError("Menu tab not found");
      }

      // Check if this is the first tab and has a link of '/', if so, prevent adding items to it
      if (MenuTabRepository.findAll().get(0).getId() == tabId && "/".equals(menuTab.getLink())) {
        return context.writeError("Cannot add menu items to the home tab");
      }

      // Create the new menu item
      MenuItem savedItem = SaveMenuTabCommand.appendNewMenuItem(menuTab, title, link);
      savedItem.setIcon(StringUtils.trimToNull(context.getParameter("icon")));
      savedItem.setPageTitle(StringUtils.trimToNull(context.getParameter("pageTitle")));
      savedItem.setPageKeywords(StringUtils.trimToNull(context.getParameter("pageKeywords")));
      savedItem.setPageDescription(StringUtils.trimToNull(context.getParameter("pageDescription")));
      savedItem.setComments(StringUtils.trimToNull(context.getParameter("comments")));
      savedItem.setRoles(splitValues(context.getParameter("roles")));
      savedItem.setGroups(splitValues(context.getParameter("groups")));
      savedItem.setDraft(context.getParameter("draft") != null && context.getParameterAsBoolean("draft"));
      savedItem.setEnabled(context.getParameter("enabled") == null || context.getParameterAsBoolean("enabled"));
      savedItem = SaveMenuTabCommand.renameMenuItem(savedItem);

      // Trigger cache refresh
      CacheManager.invalidateObjectCacheKey(CacheManager.MENU_TAB_LIST);

      // Build success response
      StringBuilder json = new StringBuilder();
      json.append("{");
      json.append("\"id\": ").append(savedItem.getId()).append(",");
      json.append("\"tabId\": ").append(savedItem.getMenuTabId()).append(",");
      json.append("\"title\": \"").append(JsonCommand.toJson(savedItem.getName())).append("\",");
      json.append("\"link\": \"").append(JsonCommand.toJson(savedItem.getLink())).append("\"");
      json.append("}");

      return context.writeOk(json.toString(), null);

    } catch (Exception e) {
      LOG.error("Error creating menu item: " + e.getMessage(), e);
      return context.writeError(e.getMessage());
    }
  }

  private static String[] splitValues(String value) {
    if (StringUtils.isBlank(value)) {
      return null;
    }
    return java.util.Arrays.stream(value.split(","))
        .map(String::trim)
        .filter(StringUtils::isNotBlank)
        .toArray(String[]::new);
  }
}
