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

import com.simisinc.platform.presentation.controller.WidgetContext;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.application.login.WorkspaceCoordinatorCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceContext;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

final class HeaderWorkspaceMenu {

  private HeaderWorkspaceMenu() {
  }

  static Data load(WidgetContext context) {
    if (!context.getUserSession().isLoggedIn()) {
      return null;
    }

    WorkspaceContext workspaceContext = WorkspaceContextManager.getCurrentContext();
    List<Workspace> workspaces = WorkspaceCoordinatorCommand.findAuthorizedWorkspaces(context.getUserSession());
    if (workspaces == null || workspaces.isEmpty()) {
      return null;
    }

    String defaultWorkspaceUrl = WorkspaceResolutionCommand.getDefaultWorkspaceUrl();
    String launchBase = workspaceContext != null && defaultWorkspaceUrl != null ? defaultWorkspaceUrl : "";
    long currentWorkspaceId = workspaceContext != null ? workspaceContext.workspaceId() : -1L;
    String currentWorkspaceName = "Home";
    if (workspaceContext != null) {
      currentWorkspaceName = "Current Workspace";
      for (Workspace workspace : workspaces) {
        if (workspace.getId() == currentWorkspaceId) {
          currentWorkspaceName = workspace.getName();
          break;
        }
      }
    }

    return new Data(defaultWorkspaceUrl, workspaces, currentWorkspaceId, currentWorkspaceName, launchBase);
  }

  record Data(String defaultWorkspaceUrl, List<Workspace> workspaces, long currentWorkspaceId,
      String currentWorkspaceName, String launchBase) {
  }
}
