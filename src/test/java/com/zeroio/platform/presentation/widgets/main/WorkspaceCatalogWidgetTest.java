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
package com.zeroio.platform.presentation.widgets.main;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.domain.model.Role;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.infrastructure.persistence.RoleRepository;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.simisinc.platform.presentation.controller.PageRequest;
import com.simisinc.platform.presentation.controller.UserSession;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceAccessGrant;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceAccessGrantRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceSpecification;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;

class WorkspaceCatalogWidgetTest {

  @Test
  void systemAdministratorSeesAllRequestsAndVisibleFilterCounts() {
    WidgetContext context = createCatalogContext(true, "requested");
    PageRequest request = context.getRequest();
    Workspace accessible = workspace(1L, true);
    Workspace hidden = workspace(2L, false);
    WorkspaceProvisioningRequest firstRequest = new WorkspaceProvisioningRequest();
    WorkspaceProvisioningRequest secondRequest = new WorkspaceProvisioningRequest();

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      workspaces.when(() -> WorkspaceRepository.findAll(any(WorkspaceSpecification.class)))
          .thenAnswer(invocation -> {
            WorkspaceSpecification specification = invocation.getArgument(0);
            return specification.getMainTenantUserId() == 7L
                ? List.of(accessible)
                : List.of(accessible, hidden);
          });
      requests.when(WorkspaceProvisioningRequestRepository::findAll).thenReturn(List.of(firstRequest, secondRequest));

      new WorkspaceCatalogWidget().execute(context);

      verify(request).setAttribute("workspaceMineCount", 1);
      verify(request).setAttribute("workspaceRequestedCount", 2);
      verify(request).setAttribute("workspaceAllCount", 2);
      verify(request).setAttribute("workspaceRequestList", List.of(firstRequest, secondRequest));
      requests.verify(WorkspaceProvisioningRequestRepository::findAll);
      requests.verifyNoMoreInteractions();
    }
  }

  @Test
  void regularUserCountsOnlyWorkspacesAndRequestsTheyCanSee() {
    WidgetContext context = createCatalogContext(false, "mine");
    PageRequest request = context.getRequest();
    Workspace accessible = workspace(1L, false);
    Workspace catalogVisible = workspace(2L, true);
    Workspace catalogHidden = workspace(3L, false);
    WorkspaceProvisioningRequest ownRequest = new WorkspaceProvisioningRequest();

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      workspaces.when(() -> WorkspaceRepository.findAll(any(WorkspaceSpecification.class)))
          .thenAnswer(invocation -> {
            WorkspaceSpecification specification = invocation.getArgument(0);
            return specification.getMainTenantUserId() == 7L
                ? List.of(accessible)
                : List.of(catalogVisible);
          });
      requests.when(() -> WorkspaceProvisioningRequestRepository.findByRequestedBy(7L))
          .thenReturn(List.of(ownRequest));

      new WorkspaceCatalogWidget().execute(context);

      verify(request).setAttribute("workspaceMineCount", 1);
      verify(request).setAttribute("workspaceRequestedCount", 1);
      verify(request).setAttribute("workspaceAllCount", 1);
      requests.verify(() -> WorkspaceProvisioningRequestRepository.findByRequestedBy(7L));
      requests.verifyNoMoreInteractions();
    }
  }

  @Test
  void catalogExposesDefaultRequestPreferences() {
    WidgetContext context = createCatalogContext(false, "mine");
    PageRequest request = context.getRequest();

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      workspaces.when(() -> WorkspaceRepository.findAll(any(WorkspaceSpecification.class))).thenReturn(List.of());
      requests.when(() -> WorkspaceProvisioningRequestRepository.findByRequestedBy(7L)).thenReturn(List.of());

      new WorkspaceCatalogWidget().execute(context);

      verify(request).setAttribute("showRequestButton", true);
      verify(request).setAttribute("showRequestedWorkspaces", true);
      verify(request).setAttribute("requestWorkspaceLink", "/workspaces/requests");
    }
  }

  @Test
  void hiddenRequestedWorkspacesCannotBeSelected() {
    WidgetContext context = createCatalogContext(false, "requested",
        Map.of("showRequestButton", "false", "showRequestedWorkspaces", "false",
            "requestWorkspaceLink", "/help/workspaces"));
    PageRequest request = context.getRequest();

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      workspaces.when(() -> WorkspaceRepository.findAll(any(WorkspaceSpecification.class))).thenReturn(List.of());

      new WorkspaceCatalogWidget().execute(context);

      verify(request).setAttribute("showRequestButton", false);
      verify(request).setAttribute("showRequestedWorkspaces", false);
      verify(request).setAttribute("requestWorkspaceLink", "/help/workspaces");
      verify(request).setAttribute("workspaceCatalogFilter", "mine");
      verify(request).setAttribute("workspaceRequestedCount", 0);
      requests.verifyNoInteractions();
    }
  }

  @Test
  void systemAdministratorCanGrantWorkspaceAdminRole() {
    WidgetContext context = mock(WidgetContext.class);
    UserSession userSession = mock(UserSession.class);
    Workspace workspace = mock(Workspace.class);
    User user = mock(User.class);
    AtomicReference<WorkspaceAccessGrant> savedGrant = new AtomicReference<>();
    when(context.getUserSession()).thenReturn(userSession);
    when(userSession.isLoggedIn()).thenReturn(true);
    when(context.getParameterAsLong("workspaceId")).thenReturn(42L);
    when(context.getParameterAsLong("userId")).thenReturn(7L);
    when(context.getParameter("command")).thenReturn("addAccess");
    when(context.getParameterMap()).thenReturn(Map.of("role", new String[] { "admin" }));
    when(context.hasRole("admin")).thenReturn(true);
    when(workspace.isActive()).thenReturn(true);
    when(workspace.getId()).thenReturn(42L);
    when(user.isEnabled()).thenReturn(true);

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var grants = mockStatic(WorkspaceAccessGrantRepository.class);
        var users = mockStatic(UserRepository.class);
        var roles = mockStatic(RoleRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      workspaces.when(() -> WorkspaceRepository.findById(42L)).thenReturn(workspace);
      grants.when(() -> WorkspaceAccessGrantRepository.queryAccessGrant(7L, 42L)).thenReturn(null);
      grants.when(() -> WorkspaceAccessGrantRepository.save(any(WorkspaceAccessGrant.class)))
          .thenAnswer(invocation -> {
            savedGrant.set(invocation.getArgument(0));
            return true;
          });
      users.when(() -> UserRepository.findByUserId(7L)).thenReturn(user);
      roles.when(RoleRepository::findAll)
          .thenReturn(List.of(new Role("Administrator", "admin"), new Role("Content Manager", "content-manager")));

      new WorkspaceCatalogWidget().post(context);

      assertArrayEquals(new String[] { "admin" }, savedGrant.get().getRoles());
      assertArrayEquals(new String[] { "users" }, savedGrant.get().getGroups());
    }
  }

  private static WidgetContext createCatalogContext(boolean administrator, String filter) {
    return createCatalogContext(administrator, filter, Map.of());
  }

  private static WidgetContext createCatalogContext(boolean administrator, String filter, Map<String, String> preferences) {
    WidgetContext context = mock(WidgetContext.class);
    UserSession userSession = mock(UserSession.class);
    PageRequest request = mock(PageRequest.class);
    when(context.getPreferences()).thenReturn(preferences);
    when(context.getRequest()).thenReturn(request);
    when(context.getUserSession()).thenReturn(userSession);
    when(userSession.isLoggedIn()).thenReturn(true);
    when(context.getUserId()).thenReturn(7L);
    when(context.hasRole("admin")).thenReturn(administrator);
    when(context.getParameter("filter", "mine")).thenReturn(filter);
    when(context.getParameter("q")).thenReturn(null);
    return context;
  }

  private static Workspace workspace(long id, boolean showInCatalog) {
    Workspace workspace = mock(Workspace.class);
    when(workspace.getId()).thenReturn(id);
    when(workspace.isShowInCatalog()).thenReturn(showInCatalog);
    return workspace;
  }
}
