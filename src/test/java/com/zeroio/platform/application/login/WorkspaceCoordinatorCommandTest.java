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
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.TenantRegistry;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.simisinc.platform.presentation.controller.UserSession;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;

class WorkspaceCoordinatorCommandTest {

  @TempDir
  Path temporaryDirectory;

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

  @Test
  void workspaceAuthorizedWorkspacesResolveMainTenantUserByEmail() {
    UserSession userSession = mock(UserSession.class);
    User workspaceUser = mock(User.class);
    User mainTenantUser = mock(User.class);
    Workspace workspace = mock(Workspace.class);
    when(userSession.isLoggedIn()).thenReturn(true);
    when(userSession.getUserId()).thenReturn(7L);
    when(userSession.getUser()).thenAnswer(invocation -> {
      assertNotNull(WorkspaceContextManager.getCurrentContext());
      return workspaceUser;
    });
    when(workspaceUser.getEmail()).thenReturn("person@example.com");
    when(mainTenantUser.getId()).thenReturn(42L);
    DB.setTenantRegistry(new TenantRegistry());
    DB.registerTenantDataSource("7", mock(javax.sql.DataSource.class));
    WorkspaceContextManager.activate(7L, "tenant.example.com");

    try (var users = mockStatic(UserRepository.class);
        var workspaceAccess = mockStatic(WorkspaceAccessCommand.class)) {
      users.when(() -> UserRepository.findByEmailAddress("person@example.com")).thenAnswer(invocation -> {
        assertNull(WorkspaceContextManager.getCurrentContext());
        return mainTenantUser;
      });
      workspaceAccess.when(() -> WorkspaceAccessCommand.findAuthorizedWorkspaces(42L)).thenReturn(List.of(workspace));

      assertEquals(List.of(workspace), WorkspaceCoordinatorCommand.findAuthorizedWorkspaces(userSession));
    }
  }

  @Test
  void prepareForLaunchUsesWorkspaceFileRoot() {
    Workspace workspace = mock(Workspace.class);
    UserSession userSession = mock(UserSession.class);
    Path workspaceRoot = temporaryDirectory.resolve("portsmouth");
    when(workspace.getId()).thenReturn(42L);
    when(workspace.getFileRoot()).thenReturn(workspaceRoot.toString());
    when(workspace.getSiteUrl()).thenReturn("https://portsmouth.example.com");
    when(userSession.getUserId()).thenReturn(7L);

    try (var workspaceRepository = mockStatic(WorkspaceRepository.class);
        var workspaceAccess = mockStatic(WorkspaceAccessCommand.class);
        var handoffCommand = mockStatic(WorkspaceSessionHandoffCommand.class)) {
      workspaceRepository.when(() -> WorkspaceRepository.findByUniqueId("portsmouth")).thenReturn(workspace);
      workspaceAccess.when(() -> WorkspaceAccessCommand.hasAccess(7L, workspace)).thenReturn(true);
      handoffCommand.when(() -> WorkspaceSessionHandoffCommand.issueToken(7L, 42L, "/")).thenReturn("token");

      assertEquals("https://portsmouth.example.com/workspace-handoff?token=token",
          WorkspaceCoordinatorCommand.prepareForLaunch(userSession, "portsmouth"));
      assertTrue(Files.isDirectory(workspaceRoot.resolve("files")));
    }
  }

  @Test
  void normalizeLaunchResourceAcceptsVisualEditorModule() {
    assertEquals("/admin/visual-image-editor",
        WorkspaceCoordinatorCommand.normalizeLaunchResource("/admin/visual-image-editor"));
  }

  @Test
  void normalizeLaunchResourceRejectsUnsafeOrNonEditorDestinations() {
    assertEquals("/", WorkspaceCoordinatorCommand.normalizeLaunchResource("https://example.com/"));
    assertEquals("/", WorkspaceCoordinatorCommand.normalizeLaunchResource("/admin/visual-image-editor?imageId=42"));
    assertEquals("/", WorkspaceCoordinatorCommand.normalizeLaunchResource("/admin/visual-image-editor/../admin"));
    assertEquals("/", WorkspaceCoordinatorCommand.normalizeLaunchResource("//example.com"));
    assertEquals("/", WorkspaceCoordinatorCommand.normalizeLaunchResource(null));
  }
}
