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
package com.zeroio.platform.application.login;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.TenantRegistry;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;

class WorkspaceCoordinatorCommandTest {

  @AfterEach
  void clearWorkspace() {
    WorkspaceContextManager.clear();
    DB.setTenantRegistry(new TenantRegistry());
  }

  @Test
  void mainSiteLoginUrlTargetsCurrentActiveWorkspace() {
    Workspace workspace = mock(Workspace.class);
    when(workspace.isActive()).thenReturn(true);
    when(workspace.getUniqueId()).thenReturn("tenant one");
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("42", mock(javax.sql.DataSource.class));
    WorkspaceContextManager.activate(42L, "tenant.example.com");

    try (var workspaceResolutionCommand = mockStatic(WorkspaceResolutionCommand.class);
        var workspaceRepository = mockStatic(WorkspaceRepository.class)) {
      workspaceResolutionCommand.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl).thenReturn("https://main.example.com/");
      workspaceRepository.when(() -> WorkspaceRepository.findById(42L)).thenReturn(workspace);

      assertEquals("https://main.example.com/workspace-launch?workspace=tenant%20one",
          WorkspaceCoordinatorCommand.getMainSiteLoginUrl());
    }
  }

  @Test
  void mainSiteLoginUrlIsUnavailableOnDefaultTenant() {
    assertNull(WorkspaceCoordinatorCommand.getMainSiteLoginUrl());
  }
}
