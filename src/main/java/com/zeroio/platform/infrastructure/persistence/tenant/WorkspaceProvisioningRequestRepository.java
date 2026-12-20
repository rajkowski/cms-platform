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

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.DB;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

public class WorkspaceProvisioningRequestRepository {

  private static final Log LOG = LogFactory.getLog(WorkspaceProvisioningRequestRepository.class);
  private static final String SELECT_COLUMNS = "wr.*, u.first_name AS requester_first_name, "
      + "u.last_name AS requester_last_name, u.email AS requester_email";

  private WorkspaceProvisioningRequestRepository() {
  }

  public static WorkspaceProvisioningRequest findById(long requestId) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT(SELECT_COLUMNS)
            .FROM("workspace_provisioning_requests").AS("wr")
            .JOIN("users u").ON("wr.requested_by = u.user_id")
            .WHERE("wr.workspace_provisioning_request_id = ?", requestId)
            .returnRecord(WorkspaceProvisioningRequestRepository::buildRecord));
  }

  public static WorkspaceProvisioningRequest findPendingByUniqueId(String uniqueId) {
    if (StringUtils.isBlank(uniqueId)) {
      return null;
    }
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT(SELECT_COLUMNS)
            .FROM("workspace_provisioning_requests").AS("wr")
            .JOIN("users u").ON("wr.requested_by = u.user_id")
            .WHERE("wr.workspace_unique_id = ?", uniqueId)
            .AND("wr.status = ?", WorkspaceProvisioningRequest.STATUS_PENDING)
            .returnRecord(WorkspaceProvisioningRequestRepository::buildRecord));
  }

  public static List<WorkspaceProvisioningRequest> findByRequestedBy(long userId) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT(SELECT_COLUMNS)
            .FROM("workspace_provisioning_requests").AS("wr")
            .JOIN("users u").ON("wr.requested_by = u.user_id")
            .WHERE("wr.requested_by = ?", userId)
            .ORDER_BY("wr.created DESC")
            .returnDataResult(WorkspaceProvisioningRequestRepository::buildRecord).getRecords());
  }

  public static List<WorkspaceProvisioningRequest> findAll() {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.SELECT(SELECT_COLUMNS)
            .FROM("workspace_provisioning_requests").AS("wr")
            .JOIN("users u").ON("wr.requested_by = u.user_id")
            .ORDER_BY("wr.status, wr.created DESC")
            .returnDataResult(WorkspaceProvisioningRequestRepository::buildRecord).getRecords());
  }

  public static WorkspaceProvisioningRequest save(WorkspaceProvisioningRequest request) {
    if (request == null || StringUtils.isBlank(request.getName())
        || StringUtils.isBlank(request.getDescription()) || request.getRequestedBy() < 1) {
      return null;
    }
    return WorkspaceContextManager.withoutWorkspace(() -> {
      long id = DB.INSERT().INTO("workspace_provisioning_requests")
          .FIELD("name", StringUtils.trimToNull(request.getName()))
          .FIELD("workspace_unique_id", StringUtils.lowerCase(StringUtils.trimToNull(request.getUniqueId())))
          .FIELD("department", StringUtils.trimToNull(request.getDepartment()))
          .FIELD("description", StringUtils.trimToNull(request.getDescription()))
          .FIELD("requested_by", request.getRequestedBy())
          .FIELD("status", WorkspaceProvisioningRequest.STATUS_PENDING)
          .execute();
      if (id < 1) {
        return null;
      }
      request.setId(id);
      return request;
    });
  }

  public static boolean approve(long requestId, long workspaceId, long reviewedBy) {
    return review(requestId, WorkspaceProvisioningRequest.STATUS_APPROVED, workspaceId, reviewedBy);
  }

  public static boolean reject(long requestId, long reviewedBy) {
    return review(requestId, WorkspaceProvisioningRequest.STATUS_REJECTED, -1, reviewedBy);
  }

  private static boolean review(long requestId, String status, long workspaceId, long reviewedBy) {
    return WorkspaceContextManager.withoutWorkspace(
        () -> DB.UPDATE("workspace_provisioning_requests")
            .SET("status = ?", status)
            .SET("workspace_id = ?", workspaceId > 0 ? workspaceId : null)
            .SET("reviewed_by = ?", reviewedBy)
            .SET("reviewed = CURRENT_TIMESTAMP")
            .WHERE("workspace_provisioning_request_id = ?", requestId)
            .AND("status = ?", WorkspaceProvisioningRequest.STATUS_PENDING)
            .execute());
  }

  private static WorkspaceProvisioningRequest buildRecord(ResultSet resultSet) {
    try {
      WorkspaceProvisioningRequest request = new WorkspaceProvisioningRequest();
      request.setId(resultSet.getLong("workspace_provisioning_request_id"));
      request.setName(resultSet.getString("name"));
      request.setUniqueId(resultSet.getString("workspace_unique_id"));
      request.setDepartment(resultSet.getString("department"));
      request.setDescription(resultSet.getString("description"));
      request.setRequestedBy(resultSet.getLong("requested_by"));
      request.setRequesterName((StringUtils.defaultString(resultSet.getString("requester_first_name")) + " "
          + StringUtils.defaultString(resultSet.getString("requester_last_name"))).trim());
      request.setRequesterEmail(resultSet.getString("requester_email"));
      request.setStatus(resultSet.getString("status"));
      long workspaceId = resultSet.getLong("workspace_id");
      if (!resultSet.wasNull()) {
        request.setWorkspaceId(workspaceId);
      }
      long reviewedBy = resultSet.getLong("reviewed_by");
      if (!resultSet.wasNull()) {
        request.setReviewedBy(reviewedBy);
      }
      request.setCreated(resultSet.getTimestamp("created"));
      request.setReviewed(resultSet.getTimestamp("reviewed"));
      return request;
    } catch (SQLException e) {
      LOG.error("Unable to build workspace request record", e);
      return null;
    }
  }
}
