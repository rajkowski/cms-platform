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
package com.simisinc.platform.presentation.widgets.login;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collections;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.TenantRegistry;
import com.simisinc.platform.application.oauth.OAuthConfigurationCommand;
import com.simisinc.platform.presentation.controller.PageRequest;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.zeroio.platform.application.login.WorkspaceCoordinatorCommand;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

class LoginWidgetTest {

  @AfterEach
  void clearWorkspace() {
    WorkspaceContextManager.clear();
    DB.setTenantRegistry(new TenantRegistry());
  }

  @Test
  void tenantShowsMainSiteSsoOptionWithoutMainSiteOAuth() {
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("1", mock(javax.sql.DataSource.class));
    WorkspaceContextManager.activate(1L, "tenant.example.com");

    WidgetContext context = mock(WidgetContext.class);
    PageRequest request = mock(PageRequest.class);
    when(context.getRequest()).thenReturn(request);
    when(context.getPreferences()).thenReturn(Collections.emptyMap());

    try (var oAuthConfigurationCommand = mockStatic(OAuthConfigurationCommand.class);
        var workspaceCoordinatorCommand = mockStatic(WorkspaceCoordinatorCommand.class)) {
      oAuthConfigurationCommand.when(OAuthConfigurationCommand::isEnabled).thenReturn(false);
      workspaceCoordinatorCommand.when(WorkspaceCoordinatorCommand::getMainSiteLoginUrl)
          .thenReturn("https://main.example.com/workspace-launch?workspace=tenant");

      new LoginWidget().execute(context);

      verify(request).setAttribute("mainSiteLoginUrl",
          "https://main.example.com/workspace-launch?workspace=tenant");
    }
  }
}
