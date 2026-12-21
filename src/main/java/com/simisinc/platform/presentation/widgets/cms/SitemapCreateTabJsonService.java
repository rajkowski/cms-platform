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
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Handles JSON/AJAX POST requests for /json/sitemap/create-tab endpoint
 * Creates a new menu tab from a dragged page
 *
 * @author matt rajkowski
 * @created 2/9/26 8:30 PM
 */
public class SitemapCreateTabJsonService extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908893L;
  private static Log LOG = LogFactory.getLog(SitemapCreateTabJsonService.class);

  /**
   * Handles POST requests to create a new menu tab
   *
   * @param context the widget context
   * @return context with JSON response
   */
  @Override
  public JsonServiceContext post(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.sitemap.create-tab", context.getUserSession())) {
      LOG.debug("No permission to: " + SitemapCreateTabJsonService.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    try {
      // Get tab title and optional link
      String title = context.getParameter("title");
      String link = context.getParameter("link");

      if (StringUtils.isBlank(title)) {
        return context.writeError("Tab title is required");
      }

      // Create the new menu tab
      MenuTab newTab = new MenuTab();
      newTab.setName(title);
      if (StringUtils.isNotBlank(link)) {
        if (!link.startsWith("/") && !link.startsWith("#")) {
          newTab.setLink("/" + link);
        } else {
          newTab.setLink(link);
        }
      }
      newTab.setIcon(StringUtils.trimToNull(context.getParameter("icon")));
      newTab.setPageTitle(StringUtils.trimToNull(context.getParameter("pageTitle")));
      newTab.setPageKeywords(StringUtils.trimToNull(context.getParameter("pageKeywords")));
      newTab.setPageDescription(StringUtils.trimToNull(context.getParameter("pageDescription")));
      newTab.setComments(StringUtils.trimToNull(context.getParameter("comments")));
      newTab.setRoles(splitValues(context.getParameter("roles")));
      newTab.setGroups(splitValues(context.getParameter("groups")));
      newTab.setDraft(context.getParameter("draft") != null && context.getParameterAsBoolean("draft"));
      newTab.setEnabled(context.getParameter("enabled") == null || context.getParameterAsBoolean("enabled"));

      MenuTab savedTab = SaveMenuTabCommand.appendNewTab(newTab);
      savedTab.setDraft(newTab.isDraft());
      savedTab.setEnabled(newTab.isEnabled());
      savedTab = SaveMenuTabCommand.renameTab(savedTab);

      // Trigger cache refresh
      CacheManager.invalidateObjectCacheKey(CacheManager.MENU_TAB_LIST);

      // Build success response
      StringBuilder json = new StringBuilder();
      json.append("{");
      json.append("\"id\": ").append(savedTab.getId()).append(",");
      json.append("\"name\": \"").append(JsonCommand.toJson(savedTab.getName())).append("\",");
      json.append("\"link\": \"").append(JsonCommand.toJson(savedTab.getLink())).append("\"");
      json.append("}");

      return context.writeOk(json.toString(), null);

    } catch (Exception e) {
      LOG.error("Error creating menu tab: " + e.getMessage(), e);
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
