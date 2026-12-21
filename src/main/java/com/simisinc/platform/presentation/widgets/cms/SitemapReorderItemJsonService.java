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

import java.util.ArrayList;
import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.domain.model.cms.MenuItem;
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.infrastructure.persistence.cms.MenuItemRepository;
import com.simisinc.platform.infrastructure.persistence.cms.MenuTabRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Handles JSON/AJAX POST requests for /json/sitemap/reorder-item endpoint
 * Moves menu items to different menus or reorders within menu
 *
 * @author matt rajkowski
 * @created 2/7/26 3:00 PM
 */
public class SitemapReorderItemJsonService extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908893L;
  private static Log LOG = LogFactory.getLog(SitemapReorderItemJsonService.class);

  /**
   * Handles POST requests to reorder menu items
   *
   * @param context the widget context
   * @return context with JSON response
   */
  public JsonServiceContext post(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.sitemap.reorder-item", context.getUserSession())) {
      LOG.debug("No permission to: " + SitemapReorderItemJsonService.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    try {
      // Get item ID and optional target item ID or new menu ID
      long itemId = context.getParameterAsLong("itemId", -1);
      long targetItemId = context.getParameterAsLong("targetItemId", -1);
      long newMenuTabId = context.getParameterAsLong("newMenuTabId", -1);
      String position = context.getParameter("position");

      if (itemId == -1) {
        return context.writeError("Item ID is required");
      }

      // At least one of targetItemId or newMenuTabId must be provided
      if (targetItemId == -1 && newMenuTabId == -1) {
        return context.writeError("Target item or menu ID is required");
      }

      // Load the menu item
      MenuItem item = MenuItemRepository.findById(itemId);
      if (item == null) {
        return context.writeError("Menu item not found");
      }

      long targetMenuTabId = newMenuTabId;
      int insertionIndex = -1;
      MenuItem targetItem = null;
      if (targetItemId != -1) {
        targetItem = MenuItemRepository.findById(targetItemId);
        if (targetItem == null) {
          return context.writeError("Target menu item not found");
        }
        if (targetMenuTabId == -1) {
          targetMenuTabId = targetItem.getMenuTabId();
        }
      }

      MenuTab targetMenuTab = MenuTabRepository.findById(targetMenuTabId);
      if (targetMenuTab == null) {
        return context.writeError("Target menu not found");
      }
      if ("/".equals(targetMenuTab.getLink())) {
        return context.writeError("Cannot move menu items to the home tab");
      }
      List<MenuItem> items = new ArrayList<>(MenuItemRepository.findAllByMenuTab(targetMenuTab));
      items.removeIf(entry -> entry.getId().equals(item.getId()));

      if (targetItem != null) {
        for (int i = 0; i < items.size(); i++) {
          if (items.get(i).getId().equals(targetItem.getId())) {
            insertionIndex = i;
            break;
          }
        }
        if ("after".equalsIgnoreCase(position) && insertionIndex != -1) {
          ++insertionIndex;
        }
      }
      if (insertionIndex == -1) {
        insertionIndex = items.size();
      }

      item.setMenuTabId(targetMenuTabId);
      items.add(insertionIndex, item);
      for (int i = 0; i < items.size(); i++) {
        items.get(i).setItemOrder(i);
        MenuItemRepository.save(items.get(i));
      }

      // Trigger cache refresh
      CacheManager.invalidateObjectCacheKey(CacheManager.MENU_TAB_LIST);

      // Build success response
      StringBuilder json = new StringBuilder();
      json.append("{");
      json.append("\"id\": ").append(item.getId()).append(",");
      json.append("\"menuId\": ").append(item.getMenuTabId()).append(",");
      json.append("\"order\": ").append(item.getItemOrder());
      json.append("}");

      return context.writeOk(json.toString(), null);

    } catch (Exception e) {
      LOG.error("Error reordering menu item: " + e.getMessage(), e);
      return context.writeError("An unexpected error occurred");
    }
  }

}
