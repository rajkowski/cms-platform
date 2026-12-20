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
package com.zeroio.platform.infrastructure.persistence.tenant;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.CastType;
import com.github.rajkowski.database.DB;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.zeroio.platform.application.login.WorkspaceUserCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceAccessGrant;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

public class WorkspaceAccessGrantRepository {

  private static final Log LOG = LogFactory.getLog(WorkspaceAccessGrantRepository.class);

  private WorkspaceAccessGrantRepository() {
  }

  public static boolean hasActiveAccess(long mainTenantUserId, long workspaceId) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT("workspace_id")
            .FROM("workspace_access_grants")
            .WHERE("user_id = ?", mainTenantUserId).AND("workspace_id = ?", workspaceId)
            .AND("active = ?", true)
            .returnRecord(resultSet -> {
              try {
                return resultSet.getLong("workspace_id") == workspaceId;
              } catch (SQLException e) {
                LOG.error("Unable to read workspace access grant", e);
                return false;
              }
            }) != null);
  }

  public static WorkspaceAccessGrant queryAccessGrant(long mainTenantUserId, long workspaceId) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT("*")
            .FROM("workspace_access_grants")
            .WHERE("user_id = ?", mainTenantUserId)
            .AND("workspace_id = ?", workspaceId)
            .AND("active = ?", true)
            .returnRecord(WorkspaceAccessGrantRepository::buildRecord));
  }

  public static List<WorkspaceAccessGrant> findActiveByWorkspaceId(long workspaceId) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT("*")
            .FROM("workspace_access_grants")
            .WHERE("workspace_id = ?", workspaceId)
            .AND("active = ?", true)
            .ORDER_BY("user_id")
            .returnDataResult(WorkspaceAccessGrantRepository::buildRecord).getRecords());
  }

  public static boolean save(WorkspaceAccessGrant record) {
    if (record == null || record.getMainTenantUserId() < 1 || record.getWorkspaceId() < 1) {
      return false;
    }
    String roles = JsonCommand.toJsonArray(record.getRoles() == null ? new String[0] : record.getRoles());
    String groups = JsonCommand.toJsonArray(record.getGroups() == null ? new String[0] : record.getGroups());
    boolean saved = WorkspaceContextManager.withoutWorkspace(() -> {
      Long existingWorkspaceId = DB.SELECT("workspace_id")
          .FROM("workspace_access_grants")
          .WHERE("workspace_id = ?", record.getWorkspaceId())
          .AND("user_id = ?", record.getMainTenantUserId())
          .returnRecord(resultSet -> resultSet.getLong("workspace_id"));
      if (existingWorkspaceId != null) {
        return DB.UPDATE("workspace_access_grants")
            .SET("active = ?", record.isActive())
            .SET("roles = ?", roles, CastType.JSONB)
            .SET("groups = ?", groups, CastType.JSONB)
            .SET("modified = CURRENT_TIMESTAMP")
            .WHERE("workspace_id = ?", record.getWorkspaceId())
            .AND("user_id = ?", record.getMainTenantUserId())
            .execute();
      }
      return DB.INSERT().INTO("workspace_access_grants")
          .FIELD("workspace_id", record.getWorkspaceId())
          .FIELD("user_id", record.getMainTenantUserId())
          .FIELD("active", record.isActive())
          .FIELD("roles", roles, CastType.JSONB)
          .FIELD("groups", groups, CastType.JSONB)
          .execute() > 0;
    });
    return saved && synchronizeUser(record);
  }

  public static boolean remove(long mainTenantUserId, long workspaceId) {
    boolean removed = WorkspaceContextManager.withoutWorkspace(
        () -> DB.UPDATE("workspace_access_grants")
            .SET("active = ?", false)
            .SET("modified = CURRENT_TIMESTAMP")
            .WHERE("workspace_id = ?", workspaceId)
            .AND("user_id = ?", mainTenantUserId)
            .execute());
    if (!removed) {
      return false;
    }
    WorkspaceAccessGrant grant = new WorkspaceAccessGrant();
    grant.setWorkspaceId(workspaceId);
    grant.setMainTenantUserId(mainTenantUserId);
    grant.setActive(false);
    return synchronizeUser(grant);
  }

  /** Synchronizes the workspace user with the main tenant user based on the access grant */
  private static boolean synchronizeUser(WorkspaceAccessGrant grant) {
    User defaultUser = WorkspaceContextManager.withoutWorkspace(
        () -> UserRepository.findByUserId(grant.getMainTenantUserId()));
    Workspace workspace = WorkspaceRepository.findById(grant.getWorkspaceId());
    if (defaultUser == null || workspace == null) {
      LOG.error("Unable to synchronize workspace user " + grant.getMainTenantUserId()
          + " because the user or workspace could not be loaded");
      return false;
    }
    boolean[] success = new boolean[] { false };
    WorkspaceContextManager.withWorkspace(workspace.getId(), workspace.getCanonicalDomain(), workspace.getFileRoot(),
        () -> {
          success[0] = grant.isActive()
              ? WorkspaceUserCommand.createOrUpdateUserInTenant(defaultUser, grant) != null
              : WorkspaceUserCommand.removeUserFromTenant(defaultUser);
        });
    return success[0];
  }

  private static WorkspaceAccessGrant buildRecord(ResultSet resultSet) {
    try {
      WorkspaceAccessGrant record = new WorkspaceAccessGrant();
      record.setWorkspaceId(resultSet.getLong("workspace_id"));
      record.setMainTenantUserId(resultSet.getLong("user_id"));
      record.setActive(resultSet.getBoolean("active"));
      record.setRoles(JsonCommand.fromJsonArray(resultSet.getString("roles")));
      record.setGroups(JsonCommand.fromJsonArray(resultSet.getString("groups")));
      return record;
    } catch (SQLException e) {
      LOG.error("Unable to read workspace record", e);
      return null;
    }
  }
}
