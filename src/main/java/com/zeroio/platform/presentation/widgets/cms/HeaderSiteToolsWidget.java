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
package com.zeroio.platform.presentation.widgets.cms;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.presentation.controller.WidgetContext;

public class HeaderSiteToolsWidget extends HeaderActionsMenuWidget {

  private static final long serialVersionUID = 1L;

  private static final Map<String, Set<String>> PERMISSIONS = Map.ofEntries(
      Map.entry("pageInfo", CONTENT_ROLES),
      Map.entry("pageAnalytics", CONTENT_ROLES),
      Map.entry("pageDesign", CONTENT_ROLES),
      Map.entry("files", CONTENT_ROLES),
      Map.entry("images", CONTENT_ROLES),
      Map.entry("hierarchy", CONTENT_ROLES),
      Map.entry("siteAnalytics", CONTENT_ROLES),
      Map.entry("instructions", ALL_MANAGERS_ROLES),
      Map.entry("users", COMMUNITY_ROLES),
      Map.entry("announcement", ADMIN_ROLE),
      Map.entry("theme", CONTENT_ROLES),
      Map.entry("settings", COMMUNITY_ROLES),
      Map.entry("siteCss", ADMIN_ROLE),
      Map.entry("setup", ADMIN_ROLE),
      Map.entry("workspaces", ADMIN_ROLE),
      Map.entry("link", Set.of()));

  public static boolean supportsAction(String action) {
    return PERMISSIONS.containsKey(action);
  }

  @Override
  protected Map<String, Set<String>> permissions() {
    return PERMISSIONS;
  }

  @Override
  protected void prepareRequest(WidgetContext context, User user, List<Map<String, Object>> sections) {
    String title = context.getPreferences().get("title");
    if (StringUtils.isBlank(title)) {
      title = LoadSitePropertyCommand.loadByName("site.name");
    }
    context.getRequest().setAttribute("headerSiteToolsTitle", title);
    context.getRequest().setAttribute("headerSiteToolsId", context.getUniqueId() + "-site-tools");
    context.getRequest().setAttribute("headerSiteToolsSections", sections);
  }

  @Override
  protected String getJsp() {
    return "/cms/header-site-tools.jsp";
  }
}
