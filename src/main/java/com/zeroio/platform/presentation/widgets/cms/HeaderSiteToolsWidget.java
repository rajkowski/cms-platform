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
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.presentation.controller.PageRenderInfo;
import com.simisinc.platform.presentation.controller.RequestConstants;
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
      Map.entry("data", DATA_ROLES),
      Map.entry("forms", FORMS_ROLES),
      Map.entry("siteAnalytics", ANALYTICS_ROLES),
      Map.entry("instructions", ALL_MANAGERS_ROLES),
      Map.entry("users", COMMUNITY_ROLES),
      Map.entry("announcement", ADMIN_ROLE),
      Map.entry("theme", CONTENT_ROLES),
      Map.entry("settings", Set.of("admin", "content-manager", "community-manager")),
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
  @SuppressWarnings("unchecked")
  protected void prepareRequest(WidgetContext context, User user, List<Map<String, Object>> sections) {
    String title = context.getPreferences().get("title");
    if (StringUtils.isBlank(title)) {
      title = LoadSitePropertyCommand.loadByName("site.name");
    }
    boolean needsSeoAttention = needsSeoAttention(context);
    if (needsSeoAttention) {
      for (Map<String, Object> section : sections) {
        Object actions = section.get("actions");
        if (!(actions instanceof List<?>)) {
          continue;
        }
        for (Object actionValue : (List<?>) actions) {
          if (actionValue instanceof Map<?, ?> action && "pageInfo".equals(action.get("action"))) {
            ((Map<String, Object>) action).put("attention", "Missing page title");
          }
        }
      }
    }
    context.getRequest().setAttribute("headerSiteToolsTitle", title);
    context.getRequest().setAttribute("headerSiteToolsId", context.getUniqueId() + "-site-tools");
    context.getRequest().setAttribute("headerSiteToolsSections", sections);
    context.getRequest().setAttribute("headerSiteToolsSeoAttention", needsSeoAttention);
    if (Boolean.parseBoolean(context.getPreferences().getOrDefault("showWorkspaces", "false"))) {
      HeaderWorkspaceMenu.Data workspaceData = HeaderWorkspaceMenu.load(context);
      if (workspaceData != null) {
        context.getRequest().setAttribute("headerSiteToolsShowWorkspaces", true);
        context.getRequest().setAttribute("headerSiteToolsWorkspacesId", context.getUniqueId() + "-workspaces");
        context.getRequest().setAttribute("headerSiteToolsWorkspaceDefaultUrl", workspaceData.defaultWorkspaceUrl());
        context.getRequest().setAttribute("headerSiteToolsWorkspaces", workspaceData.workspaces());
        context.getRequest().setAttribute("headerSiteToolsCurrentWorkspaceId", workspaceData.currentWorkspaceId());
        context.getRequest().setAttribute("headerSiteToolsCurrentWorkspaceName", workspaceData.currentWorkspaceName());
        context.getRequest().setAttribute("headerSiteToolsWorkspaceLaunchBase", workspaceData.launchBase());
      }
    }
  }

  private static boolean needsSeoAttention(WidgetContext context) {
    Object pageValue = context.getRequest().getAttribute("webPage");
    if (!(pageValue instanceof WebPage webPage) || webPage.getId() <= 0) {
      return false;
    }
    if ("/".equals(webPage.getLink()) || "/".equals(context.getRequest().getPagePath())) {
      return false;
    }
    Object renderValue = context.getRequest().getAttribute(RequestConstants.PAGE_RENDER_INFO);
    String pageTitle = renderValue instanceof PageRenderInfo pageRenderInfo ? pageRenderInfo.getTitle() : webPage.getTitle();
    return StringUtils.isBlank(pageTitle);
  }

  @Override
  protected String getJsp() {
    return "/cms/header-site-tools.jsp";
  }
}
