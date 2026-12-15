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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Test;

class WorkspaceResolutionCommandTest {

  @Test
  void ipAddressesUseDefaultWorkspaceInsteadOfHostnameRouting() {
    try (var resolution = mockStatic(WorkspaceResolutionCommand.class, CALLS_REAL_METHODS)) {
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl).thenReturn("https://default.example.com:8443");
      assertTrue(WorkspaceResolutionCommand.isDefaultWorkspace("192.168.1.96"));
      assertTrue(WorkspaceResolutionCommand.isDefaultWorkspace("203.0.113.1"));
      assertTrue(WorkspaceResolutionCommand.isDefaultWorkspace("2001:db8::1"));
      assertTrue(WorkspaceResolutionCommand.isDefaultWorkspace("DEFAULT.example.com"));
      assertFalse(WorkspaceResolutionCommand.isDefaultWorkspace("tenant.example.com"));
      assertTrue(WorkspaceResolutionCommand.isDefaultWorkspace("192.168.1.999"));
      assertFalse(WorkspaceResolutionCommand.isDefaultWorkspace(null));
    }
  }

  @Test
  void normalizeHostRemovesPortAndLowercasesValue() {
    assertEquals("example.com", WorkspaceResolutionCommand.normalizeHost(" Example.Com:8443 "));
  }

  @Test
  void normalizeHostRejectsBlankAndRemovesPath() {
    assertNull(WorkspaceResolutionCommand.normalizeHost(" "));
    assertEquals("example.com", WorkspaceResolutionCommand.normalizeHost("example.com/path"));
  }

  @Test
  void workspaceAddressUsesDefaultHostTemplate() {
    try (var resolution = mockStatic(WorkspaceResolutionCommand.class, CALLS_REAL_METHODS)) {
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceHost)
          .thenReturn("*.app.dev.azure.example.com");
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl)
          .thenReturn("https://admin.app.dev.azure.example.com");

      var address = WorkspaceResolutionCommand.generateWorkspaceAddress("tenant-a");

      assertEquals("tenant-a.app.dev.azure.example.com", address.canonicalDomain());
      assertEquals("https://tenant-a.app.dev.azure.example.com", address.siteUrl());
    }
  }

  @Test
  void workspaceAddressFallsBackToDefaultUrl() {
    try (var resolution = mockStatic(WorkspaceResolutionCommand.class, CALLS_REAL_METHODS)) {
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceHost).thenReturn(null);
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl)
          .thenReturn("http://localhost:8080");

      var address = WorkspaceResolutionCommand.generateWorkspaceAddress("tenant-a");

      assertEquals("tenant-a.localhost", address.canonicalDomain());
      assertEquals("http://tenant-a.localhost:8080", address.siteUrl());
    }
  }

  @Test
  void workspaceAddressRejectsInvalidHostTemplate() {
    try (var resolution = mockStatic(WorkspaceResolutionCommand.class, CALLS_REAL_METHODS)) {
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceHost).thenReturn("tenant.example.com");
      resolution.when(WorkspaceResolutionCommand::getDefaultWorkspaceUrl)
          .thenReturn("https://admin.example.com");

      assertNull(WorkspaceResolutionCommand.generateWorkspaceAddress("tenant-a"));
    }
  }
}
