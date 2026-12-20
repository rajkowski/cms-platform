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
package com.zeroio.platform.application.tenant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Test;

import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;

class GenerateWorkspaceUniqueIdCommandTest {

  @Test
  void generatesPatternCompatibleUniqueId() {
    try (var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaces.when(() -> WorkspaceRepository.findByUniqueId(anyString())).thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.findPendingByUniqueId(anyString())).thenReturn(null);

      String uniqueId = GenerateWorkspaceUniqueIdCommand.generateUniqueId("  A & B!  ");

      assertEquals("a-and-b", uniqueId);
      assertTrue(GenerateWorkspaceUniqueIdCommand.isValid(uniqueId));
    }
  }

  @Test
  void avoidsExistingWorkspaceAndPendingRequestIds() {
    Workspace workspace = mock(Workspace.class);
    WorkspaceProvisioningRequest request = mock(WorkspaceProvisioningRequest.class);
    try (var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaces.when(() -> WorkspaceRepository.findByUniqueId(eq("test-workspace"))).thenReturn(workspace);
      workspaces.when(() -> WorkspaceRepository.findByUniqueId(eq("test-workspace-2"))).thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.findPendingByUniqueId(eq("test-workspace"))).thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.findPendingByUniqueId(eq("test-workspace-2"))).thenReturn(request);

      String uniqueId = GenerateWorkspaceUniqueIdCommand.generateUniqueId("Test Workspace");

      assertEquals("test-workspace-3", uniqueId);
    }
  }

  @Test
  void limitsGeneratedUniqueIdLength() {
    String name = "a".repeat(80);
    try (var workspaces = mockStatic(WorkspaceRepository.class);
        var requests = mockStatic(WorkspaceProvisioningRequestRepository.class)) {
      workspaces.when(() -> WorkspaceRepository.findByUniqueId(anyString())).thenReturn(null);
      requests.when(() -> WorkspaceProvisioningRequestRepository.findPendingByUniqueId(anyString())).thenReturn(null);

      String uniqueId = GenerateWorkspaceUniqueIdCommand.generateUniqueId(name);

      assertEquals(63, uniqueId.length());
      assertTrue(GenerateWorkspaceUniqueIdCommand.isValid(uniqueId));
    }
  }
}
