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

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.application.cms.FontCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.presentation.controller.WebComponentCommand;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.cms.ResolveHeaderLinkCommand;

public abstract class HeaderActionsMenuWidget extends GenericWidget {

  private static final long serialVersionUID = 1L;

  protected static final Set<String> ADMIN_ROLE = Set.of("admin");
  protected static final Set<String> ALL_MANAGERS_ROLES = Set.of("admin", "community-manager", "content-manager", "data-manager");
  protected static final Set<String> CONTENT_ROLES = Set.of("admin", "content-manager");
  protected static final Set<String> COMMUNITY_ROLES = Set.of("admin", "community-manager");
  protected static final Set<String> DATA_ROLES = Set.of("admin", "data-manager");
  protected static final Set<String> FORMS_ROLES = Set.of("admin", "content-manager", "community-manager");
  protected static final Set<String> ANALYTICS_ROLES = Set.of("admin", "content-manager", "community-manager");

  protected abstract Map<String, Set<String>> permissions();

  protected abstract void prepareRequest(WidgetContext context, User user, List<Map<String, Object>> sections);

  protected abstract String getJsp();

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!context.getUserSession().isLoggedIn()) {
      return context;
    }
    User user = context.getUserSession().getUser();
    if (user == null) {
      return context;
    }
    List<Map<String, Object>> sections = new ArrayList<>();
    Map<String, String> sectionLabels = new HashMap<>();
    String previousSection = null;
    List<Map<String, String>> actions = null;
    for (Map<String, String> entry : context.getPreferenceAsDataList("links")) {
      String enabled = entry.get("enabled");
      if (enabled != null && !"true".equals(enabled.trim()) && !"false".equals(enabled.trim())) {
        LOG.warn("Invalid header action enabled value; expected true or false; using true");
      }
      if (enabled != null && "false".equals(enabled.trim())) {
        continue;
      }
      if (StringUtils.isBlank(entry.get("name"))) {
        throw new IllegalArgumentException("Header actions require a nonempty accessible label");
      }
      String action = entry.getOrDefault("action", "link");
      Set<String> ceiling = permissions().get(action);
      if (ceiling == null) {
        throw new IllegalArgumentException("Unknown header action: " + action);
      }
      if (!ceiling.isEmpty() && ceiling.stream().noneMatch(context::hasRole)) {
        continue;
      }
      if (!WebComponentCommand.allowsUser(values(entry.get("role")), values(entry.get("group")), context.getUserSession())) {
        continue;
      }
      boolean rulesAllowed = true;
      for (String rule : values(entry.get("rule"))) {
        rulesAllowed &= LoadSitePropertyCommand.loadByNameAsBoolean(rule);
      }
      if (!rulesAllowed) {
        continue;
      }
      Map<String, String> normalized = new HashMap<>(entry);
      normalized.put("action", action);
      if ("appearance".equals(action)) {
        if (StringUtils.isNotBlank(entry.get("link"))) {
          throw new IllegalArgumentException("The appearance action does not accept a destination");
        }
      } else {
        String destination = destination(context, action, entry.get("link"));
        if (destination == null) {
          LOG.warn("Missing current-page context for header action: " + action);
          continue;
        }
        normalized.put("link", ResolveHeaderLinkCommand.resolveLink(destination, context.getContextPath()));
      }
      String icon = entry.get("icon");
      if (StringUtils.isNotBlank(icon) && !icon.contains(" ")) {
        normalized.put("icon", FontCommand.fas() + " " + icon);
      }
      String section = entry.getOrDefault("section", "user");
      String label = entry.getOrDefault("sectionLabel", "");
      String knownLabel = sectionLabels.putIfAbsent(section, label);
      if (knownLabel != null && !knownLabel.equals(label)) {
        throw new IllegalArgumentException("Header section labels must agree: " + section);
      }
      if (!section.equals(previousSection)) {
        actions = new ArrayList<>();
        Map<String, Object> group = new HashMap<>();
        group.put("name", section);
        group.put("label", label);
        group.put("actions", actions);
        sections.add(group);
        previousSection = section;
      }
      if (actions != null) {
        actions.add(normalized);
      }
    }
    if (sections.isEmpty()) {
      return context;
    }
    prepareRequest(context, user, sections);
    context.setJsp(getJsp());
    return context;
  }

  private static String[] values(String value) {
    if (StringUtils.isBlank(value)) {
      return new String[0];
    }
    return Arrays.stream(value.split(","))
        .map(String::trim)
        .filter(StringUtils::isNotBlank)
        .toArray(String[]::new);
  }

  private static String destination(WidgetContext context, String action, String override) {
    String pagePath = context.getRequest().getPagePath();
    Object page = context.getRequest().getAttribute("webPage");
    String masterLink = page instanceof WebPage ? ((WebPage) page).getLink() : null;
    String destination;
    String parameter = null;
    String value = null;
    switch (action) {
      case "pageInfo":
        destination = "/admin/web-page";
        parameter = "webPage";
        value = pagePath;
        break;
      case "pageAnalytics":
        destination = "/page-analytics";
        parameter = "webPage";
        value = StringUtils.isNotBlank(pagePath) ? pagePath : masterLink;
        break;
      case "pageDesign":
        destination = "/admin/visual-page-editor";
        parameter = "webPage";
        value = masterLink;
        break;
      case "files":
        destination = "/admin/visual-document-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "images":
        destination = "/admin/visual-image-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "hierarchy":
        destination = "/admin/visual-hierarchy-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "data":
        destination = "/admin/visual-data-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "forms":
        destination = "/admin/visual-forms-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "instructions":
        destination = "/site-instructions";
        break;
      case "siteAnalytics":
        destination = "/admin/visual-analytics-dashboard";
        break;
      case "users":
        destination = "/admin/users";
        break;
      case "announcement":
        destination = "/admin/visual-workspace-editor";
        parameter = "tab";
        value = "announcement";
        break;
      case "theme":
        destination = "/admin/visual-theme-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "siteCss":
        destination = "/admin/css-editor";
        parameter = "returnPage";
        value = pagePath;
        break;
      case "settings":
        destination = "/admin/visual-workspace-editor";
        break;
      case "setup":
        destination = "/admin";
        break;
      case "account":
        destination = "/account";
        break;
      case "logout":
        destination = "/logout";
        break;
      default:
        destination = override;
        break;
    }
    if (StringUtils.isNotBlank(override)) {
      destination = override;
    }
    if (parameter != null) {
      if (StringUtils.isBlank(value)) {
        return null;
      }
      destination = ResolveHeaderLinkCommand.bindParameter(destination, parameter, value);
    }
    return destination;
  }
}
