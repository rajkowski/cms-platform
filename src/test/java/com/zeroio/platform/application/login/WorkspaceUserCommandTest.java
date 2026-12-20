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
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mockStatic;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.register.SaveUserCommand;
import com.simisinc.platform.domain.model.Group;
import com.simisinc.platform.domain.model.Role;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.infrastructure.persistence.GroupRepository;
import com.simisinc.platform.infrastructure.persistence.RoleRepository;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.simisinc.platform.infrastructure.persistence.login.UserTokenRepository;
import com.zeroio.platform.domain.model.tenant.WorkspaceAccessGrant;

class WorkspaceUserCommandTest {

  @Test
  void refreshesGroupsForAnExistingTenantUser() throws Exception {
    User defaultUser = new User();
    defaultUser.setUsername("person@example.com");
    defaultUser.setEmail("person@example.com");
    defaultUser.setFirstName("Test");
    defaultUser.setLastName("Person");
    User existingUser = new User();
    existingUser.setId(10L);
    existingUser.setUsername("person@example.com");
    existingUser.setEmail("person@example.com");
    existingUser.setFirstName("Old");
    existingUser.setLastName("Name");
    Role role = new Role("Content Manager", "content-manager");
    Group group = new Group("Editors", "editors");
    Group defaultGroup = new Group("All Users", "users");
    WorkspaceAccessGrant accessGrant = new WorkspaceAccessGrant();
    accessGrant.setRoles(new String[] { "content-manager" });
    accessGrant.setGroups(new String[] { "editors" });

    try (var users = mockStatic(UserRepository.class);
        var roles = mockStatic(RoleRepository.class);
        var groups = mockStatic(GroupRepository.class);
        var saveUser = mockStatic(SaveUserCommand.class)) {
      users.when(() -> UserRepository.findByEmailAddress("person@example.com")).thenReturn(existingUser);
      roles.when(() -> RoleRepository.findByCode("content-manager")).thenReturn(role);
      groups.when(() -> GroupRepository.findByUniqueId("editors")).thenReturn(group);
      groups.when(() -> GroupRepository.findByUniqueId("users")).thenReturn(defaultGroup);
      saveUser.when(() -> SaveUserCommand.saveUser(existingUser, true)).thenReturn(existingUser);
      users.when(() -> UserRepository.restoreAccount(existingUser)).thenReturn(existingUser);

      User result = WorkspaceUserCommand.createOrUpdateUserInTenant(defaultUser, accessGrant);

      assertEquals(List.of(role), result.getRoleList());
      assertEquals(List.of(group, defaultGroup), result.getGroupList());
      users.verify(() -> UserRepository.restoreAccount(existingUser));
    }
  }

  @Test
  void suspendsAndInvalidatesTokensForRemovedTenantUser() {
    User defaultUser = new User();
    defaultUser.setEmail("person@example.com");
    defaultUser.setUsername("person@example.com");
    User existingUser = new User();
    existingUser.setId(10L);
    existingUser.setEmail("person@example.com");

    try (var users = mockStatic(UserRepository.class);
        var tokens = mockStatic(UserTokenRepository.class)) {
      users.when(() -> UserRepository.findByEmailAddress("person@example.com")).thenReturn(existingUser);
      users.when(() -> UserRepository.suspendAccount(existingUser)).thenReturn(existingUser);

      assertTrue(WorkspaceUserCommand.removeUserFromTenant(defaultUser));
      users.verify(() -> UserRepository.suspendAccount(existingUser));
      tokens.verify(() -> UserTokenRepository.removeAll(10L));
    }
  }

  @Test
  void reportsFailureWhenTenantUserCannotBeSuspended() {
    User defaultUser = new User();
    defaultUser.setEmail("person@example.com");
    User existingUser = new User();
    existingUser.setId(10L);

    try (var users = mockStatic(UserRepository.class);
        var tokens = mockStatic(UserTokenRepository.class)) {
      users.when(() -> UserRepository.findByEmailAddress("person@example.com")).thenReturn(existingUser);
      users.when(() -> UserRepository.suspendAccount(existingUser)).thenReturn(null);

      assertFalse(WorkspaceUserCommand.removeUserFromTenant(defaultUser));
      tokens.verifyNoInteractions();
    }
  }
}
