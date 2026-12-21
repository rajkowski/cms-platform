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
package com.zeroio.platform.application.cms;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.cms.LoadMenuTabsCommand;
import com.simisinc.platform.application.cms.ValidateUserAccessToWebPageCommand;
import com.simisinc.platform.domain.model.cms.MenuItem;
import com.simisinc.platform.domain.model.cms.MenuTab;
import com.simisinc.platform.presentation.controller.UserSession;

class RenderMainMenuCommandTest {

  @Test
  void preservesMenuPresentationAndAudienceProperties() {
    UserSession userSession = mock(UserSession.class);
    when(userSession.hasRole("member")).thenReturn(true);
    when(userSession.hasGroup("customers")).thenReturn(true);

    MenuItem item = new MenuItem();
    item.setName("Account");
    item.setLink("/account");
    item.setIcon("fa-user");
    item.setRoles(new String[] { "member" });
    item.setGroups(new String[] { "customers" });

    MenuTab tab = new MenuTab();
    tab.setName("Member");
    tab.setLink("/member");
    tab.setIcon("fa-users");
    tab.setRoles(new String[] { "member" });
    tab.setGroups(new String[] { "customers" });
    tab.setMenuItemList(List.of(item));

    try (var menus = mockStatic(LoadMenuTabsCommand.class);
        var pages = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      menus.when(LoadMenuTabsCommand::loadActiveIncludeMenuItemList).thenReturn(List.of(tab));
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/member", userSession)).thenReturn(true);
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/account", userSession)).thenReturn(true);

      List<MenuTab> result = RenderMainMenuCommand.renderMainMenu("/account", userSession, null, true, false, false);

      assertEquals(1, result.size());
      MenuTab renderedTab = result.get(0);
      assertEquals("fa-users", renderedTab.getIcon());
      assertArrayEquals(tab.getRoles(), renderedTab.getRoles());
      assertArrayEquals(tab.getGroups(), renderedTab.getGroups());
      assertNotSame(tab.getRoles(), renderedTab.getRoles());
      assertNotSame(tab.getGroups(), renderedTab.getGroups());

      MenuItem renderedItem = renderedTab.getMenuItemList().get(0);
      assertEquals("fa-user", renderedItem.getIcon());
      assertArrayEquals(item.getRoles(), renderedItem.getRoles());
      assertArrayEquals(item.getGroups(), renderedItem.getGroups());
      assertNotSame(item.getRoles(), renderedItem.getRoles());
      assertNotSame(item.getGroups(), renderedItem.getGroups());
    }
  }

  @Test
  void filtersTabsAndItemsUsingMenuAudience() {
    UserSession userSession = mock(UserSession.class);

    MenuTab hiddenTab = new MenuTab();
    hiddenTab.setName("Hidden");
    hiddenTab.setLink("/hidden");
    hiddenTab.setRoles(new String[] { "member" });

    MenuItem hiddenItem = new MenuItem();
    hiddenItem.setName("Hidden item");
    hiddenItem.setLink("/hidden-item");
    hiddenItem.setGroups(new String[] { "staff" });

    MenuTab visibleTab = new MenuTab();
    visibleTab.setName("Visible");
    visibleTab.setLink("/visible");
    visibleTab.setMenuItemList(List.of(hiddenItem));

    MenuTab standaloneTab = new MenuTab();
    standaloneTab.setName("Standalone");
    standaloneTab.setLink("/standalone");

    try (var menus = mockStatic(LoadMenuTabsCommand.class);
        var pages = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      menus.when(LoadMenuTabsCommand::loadActiveIncludeMenuItemList)
          .thenReturn(List.of(hiddenTab, visibleTab, standaloneTab));
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/visible", userSession)).thenReturn(true);
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/standalone", userSession)).thenReturn(true);
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/hidden", userSession)).thenReturn(true);
      pages.when(() -> ValidateUserAccessToWebPageCommand.hasAccess("/hidden-item", userSession)).thenReturn(true);

      List<MenuTab> result = RenderMainMenuCommand.renderMainMenu("/", userSession, null, true, false, false);

      assertEquals(List.of("Visible", "Standalone"), result.stream().map(MenuTab::getName).toList());
      assertTrue(result.get(0).getMenuItemList() == null || result.get(0).getMenuItemList().isEmpty());
    }
  }

  @Test
  void appliesMenuAudienceWhenPageChecksAreDisabled() {
    UserSession userSession = mock(UserSession.class);

    MenuTab tab = new MenuTab();
    tab.setName("Members");
    tab.setLink("/members");
    tab.setRoles(new String[] { "member" });

    try (var menus = mockStatic(LoadMenuTabsCommand.class);
        var pages = mockStatic(ValidateUserAccessToWebPageCommand.class)) {
      menus.when(LoadMenuTabsCommand::loadActiveIncludeMenuItemList).thenReturn(List.of(tab));

      List<MenuTab> result = RenderMainMenuCommand.renderMainMenu("/", userSession, null, false, false, false);

      assertTrue(result.isEmpty());
    }
  }
}
