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

import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.presentation.controller.WidgetContext;

public class HeaderAccountMenuWidget extends HeaderActionsMenuWidget {

  private static final long serialVersionUID = 1L;

  private static final Map<String, Set<String>> PERMISSIONS = Map.of(
      "appearance", Set.of(),
      "account", Set.of(),
      "logout", Set.of(),
      "link", Set.of());

  public static boolean supportsAction(String action) {
    return PERMISSIONS.containsKey(action);
  }

  @Override
  protected Map<String, Set<String>> permissions() {
    return PERMISSIONS;
  }

  @Override
  protected void prepareRequest(WidgetContext context, User user, List<Map<String, Object>> sections) {
    context.getRequest().setAttribute("headerAccountName", user.getFullName());
    context.getRequest().setAttribute("headerAccountTitle", context.getPreferences().getOrDefault("title", "User Menu"));
    context.getRequest().setAttribute("headerAccountId", context.getUniqueId() + "-account-menu");
    context.getRequest().setAttribute("headerAccountSections", sections);
  }

  @Override
  protected String getJsp() {
    return "/cms/header-account-menu.jsp";
  }
}
