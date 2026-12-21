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
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.infrastructure.persistence.cms.MenuItemRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Handles JSON/AJAX POST requests for /json/sitemap/update-item endpoint
 * Updates an existing menu item
 *
 * @author matt rajkowski
 * @created 2/12/26 9:00 PM
 */
public class SitemapUpdateItemJsonService extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908898L;
  private static Log LOG = LogFactory.getLog(SitemapUpdateItemJsonService.class);

  /**
   * Handles POST requests to update a menu item
   *
   * @param context the widget context
   * @return context with JSON response
   */
  @Override
  public JsonServiceContext post(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.sitemap.update-item", context.getUserSession())) {
      LOG.debug("No permission to: " + SitemapUpdateItemJsonService.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    try {
      // Get item ID
      long itemId = context.getParameterAsLong("itemId", -1);

      if (itemId == -1) {
        return context.writeError("Item ID is required");
      }

      // Load the menu item
      MenuItem menuItem = MenuItemRepository.findById(itemId);
      if (menuItem == null) {
        return context.writeError("Menu item not found");
      }

      // Get and validate update parameters
      String title = context.getParameter("title");
      String link = context.getParameter("link");
      String icon = context.getParameter("icon");

      if (StringUtils.isNotBlank(title)) {
        menuItem.setName(title);
      }

      if (StringUtils.isNotBlank(link)) {
        // Ensure link starts with /
        if (!link.startsWith("/") && !link.startsWith("#")) {
          link = "/" + link;
        }
        menuItem.setLink(link);
      }

      if (icon != null) {
        menuItem.setIcon(StringUtils.trimToNull(icon));
      }
      if (context.getParameter("pageTitle") != null) {
        menuItem.setPageTitle(StringUtils.trimToNull(context.getParameter("pageTitle")));
      }
      if (context.getParameter("pageKeywords") != null) {
        menuItem.setPageKeywords(StringUtils.trimToNull(context.getParameter("pageKeywords")));
      }
      if (context.getParameter("pageDescription") != null) {
        menuItem.setPageDescription(StringUtils.trimToNull(context.getParameter("pageDescription")));
      }
      if (context.getParameter("comments") != null) {
        menuItem.setComments(StringUtils.trimToNull(context.getParameter("comments")));
      }
      if (context.getParameter("roles") != null) {
        menuItem.setRoles(splitValues(context.getParameter("roles")));
      }
      if (context.getParameter("groups") != null) {
        menuItem.setGroups(splitValues(context.getParameter("groups")));
      }
      if (context.getParameter("draft") != null) {
        menuItem.setDraft(context.getParameterAsBoolean("draft"));
      }
      if (context.getParameter("enabled") != null) {
        menuItem.setEnabled(context.getParameterAsBoolean("enabled"));
      }

      // Save the updated item
      MenuItem savedItem = SaveMenuTabCommand.renameMenuItem(menuItem);

      // Trigger cache refresh
      CacheManager.invalidateObjectCacheKey(CacheManager.MENU_TAB_LIST);

      // Build success response
      StringBuilder json = new StringBuilder();
      json.append("{");
      json.append("\"id\": ").append(savedItem.getId()).append(",");
      json.append("\"menuId\": ").append(savedItem.getMenuTabId()).append(",");
      json.append("\"title\": \"").append(JsonCommand.toJson(savedItem.getName())).append("\",");
      json.append("\"link\": \"").append(JsonCommand.toJson(savedItem.getLink())).append("\"");
      if (savedItem.getIcon() != null) {
        json.append(",\"icon\": \"").append(JsonCommand.toJson(savedItem.getIcon())).append("\"");
      }
      json.append("}");

      return context.writeOk(json.toString(), null);

    } catch (Exception e) {
      LOG.error("Error updating menu item: " + e.getMessage(), e);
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
