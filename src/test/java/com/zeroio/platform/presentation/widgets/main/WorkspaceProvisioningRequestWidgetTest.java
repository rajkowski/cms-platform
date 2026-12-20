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
package com.zeroio.platform.presentation.widgets.main;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.presentation.controller.UserSession;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.zeroio.platform.application.tenant.GenerateWorkspaceUniqueIdCommand;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;

class WorkspaceProvisioningRequestWidgetTest {

  @Test
  void rejectsRequestWithoutDescription() {
    WidgetContext context = createRequestContext();
    when(context.getParameter("name")).thenReturn("Research Workspace");
    when(context.getParameter("description")).thenReturn(null);

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);

      new WorkspaceProvisioningRequestWidget().post(context);

      verify(context).setErrorMessage("Enter a workspace name and description.");
      requests.verifyNoInteractions();
    }
  }

  @Test
  void generatesUniqueIdWhenNotSubmitted() {
    WidgetContext context = createRequestContext();
    when(context.getParameter("name")).thenReturn("Research Workspace");
    when(context.getParameter("description")).thenReturn("A workspace for research.");
    when(context.getUserId()).thenReturn(7L);
    AtomicReference<WorkspaceProvisioningRequest> savedRequest = new AtomicReference<>();

    try (var workspaceContext = mockStatic(WorkspaceContextManager.class);
        var uniqueIds = mockStatic(GenerateWorkspaceUniqueIdCommand.class);
        var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaceContext.when(WorkspaceContextManager::isDefaultTenant).thenReturn(true);
      uniqueIds.when(() -> GenerateWorkspaceUniqueIdCommand.generateUniqueId("Research Workspace"))
          .thenReturn("research-workspace");
      workspaces.when(() -> WorkspaceRepository.findByUniqueId("research-workspace")).thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.findPendingByUniqueId("research-workspace"))
          .thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.save(any(WorkspaceProvisioningRequest.class)))
          .thenAnswer(invocation -> {
            WorkspaceProvisioningRequest request = invocation.getArgument(0);
            savedRequest.set(request);
            return request;
          });

      new WorkspaceProvisioningRequestWidget().post(context);

      assertEquals("research-workspace", savedRequest.get().getUniqueId());
      assertEquals("Research Workspace", savedRequest.get().getName());
      assertEquals("A workspace for research.", savedRequest.get().getDescription());
    }
  }

  private static WidgetContext createRequestContext() {
    WidgetContext context = mock(WidgetContext.class);
    UserSession userSession = mock(UserSession.class);
    when(context.getUserSession()).thenReturn(userSession);
    when(userSession.isLoggedIn()).thenReturn(true);
    when(context.getParameter("command")).thenReturn("requestWorkspace");
    return context;
  }
}
