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

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.tenant.ActivateWorkspaceCommand;
import com.zeroio.platform.application.tenant.GenerateWorkspaceUniqueIdCommand;
import com.zeroio.platform.domain.model.tenant.TenantDataSourceDatabase;
import com.zeroio.platform.domain.model.tenant.TenantDataSourcePool;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.TenantDataSourceDatabaseRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.TenantDataSourcePoolRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;

/**
 * Widget for displaying and managing workspace provisioning requests.
 *
 * WorkspaceProvisioningRequestWidget
 */
public class WorkspaceProvisioningRequestWidget extends GenericWidget {

  private static final long serialVersionUID = 1L;
  private static final String JSP = "/main/workspace-requests.jsp";

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!WorkspaceContextManager.isDefaultTenant()) {
      return context;
    }
    context.setJsp(JSP);
    if (context.getUserSession() == null || !context.getUserSession().isLoggedIn()) {
      return context;
    }
    boolean administrative = "admin".equals(context.getPreferences().get("mode"));
    context.getRequest().setAttribute("workspaceRequestAdmin", administrative && context.hasRole("admin"));
    if (administrative && context.hasRole("admin")) {
      context.getRequest().setAttribute("workspaceRequestList", WorkspaceProvisioningRequestRepository.findAll());
      context.getRequest().setAttribute("workspaceDatabaseList", loadAvailableDatabases());
    } else {
      context.getRequest().setAttribute("workspaceRequestList",
          WorkspaceProvisioningRequestRepository.findByRequestedBy(context.getUserId()));
    }
    return context;
  }

  @Override
  public WidgetContext post(WidgetContext context) {
    if (!WorkspaceContextManager.isDefaultTenant() || context.getUserSession() == null
        || !context.getUserSession().isLoggedIn()) {
      return context;
    }
    context.getUserSession().renewFormToken();
    String command = context.getParameter("command");
    if ("requestWorkspace".equals(command)) {
      return requestWorkspace(context);
    }
    if (!context.hasRole("admin")) {
      context.setErrorMessage("Only a system administrator can review workspace requests.");
      context.setRedirect("/workspaces/requests");
      return context;
    }
    if ("approveWorkspace".equals(command)) {
      return approveWorkspace(context);
    }
    if ("rejectWorkspace".equals(command)) {
      long requestId = context.getParameterAsLong("workspaceRequestId");
      if (WorkspaceProvisioningRequestRepository.reject(requestId, context.getUserId())) {
        context.setSuccessMessage("Workspace request was rejected.");
      } else {
        context.setErrorMessage("The workspace request could not be updated.");
      }
      context.setRedirect("/admin/workspace-requests");
      return context;
    }
    context.setErrorMessage("The workspace request action was not recognized.");
    context.setRedirect("/admin/workspace-requests");
    return context;
  }

  private WidgetContext requestWorkspace(WidgetContext context) {
    String name = StringUtils.trimToNull(context.getParameter("name"));
    String description = StringUtils.trimToNull(context.getParameter("description"));
    String uniqueId = StringUtils.lowerCase(StringUtils.trimToNull(context.getParameter("uniqueId")));
    if (name == null || description == null) {
      context.setErrorMessage("Enter a workspace name and description.");
      context.setRedirect("/workspaces/requests");
      return context;
    }
    if (uniqueId == null) {
      uniqueId = GenerateWorkspaceUniqueIdCommand.generateUniqueId(name);
    } else if (!GenerateWorkspaceUniqueIdCommand.isValid(uniqueId)) {
      context.setErrorMessage("The unique id must be 3-63 characters of lowercase letters, numbers, and hyphens, and cannot start or end with a hyphen.");
      context.setRedirect("/workspaces/requests");
      return context;
    }
    if (WorkspaceRepository.findByUniqueId(uniqueId) != null
        || WorkspaceProvisioningRequestRepository.findPendingByUniqueId(uniqueId) != null) {
      context.setErrorMessage("That workspace unique id is already in use.");
      context.setRedirect("/workspaces/requests");
      return context;
    }
    WorkspaceProvisioningRequest request = new WorkspaceProvisioningRequest();
    request.setName(name);
    request.setUniqueId(uniqueId);
    request.setDepartment(StringUtils.trimToNull(context.getParameter("department")));
    request.setDescription(description);
    request.setRequestedBy(context.getUserId());
    if (WorkspaceProvisioningRequestRepository.save(request) == null) {
      context.setErrorMessage("The workspace request could not be submitted. A pending request may already use this unique id.");
    } else {
      context.setSuccessMessage("Workspace request was submitted for administrator review.");
    }
    context.setRedirect("/workspaces/requests");
    return context;
  }

  private WidgetContext approveWorkspace(WidgetContext context) {
    WorkspaceProvisioningRequest request = WorkspaceProvisioningRequestRepository.findById(context.getParameterAsLong("workspaceRequestId"));
    if (request == null || !WorkspaceProvisioningRequest.STATUS_PENDING.equals(request.getStatus())) {
      context.setErrorMessage("The workspace request is no longer pending.");
      context.setRedirect("/admin/workspace-requests");
      return context;
    }
    Workspace workspace = new Workspace();
    workspace.setName(request.getName());
    workspace.setUniqueId(request.getUniqueId());
    workspace.setDepartment(request.getDepartment());
    workspace.setDescription(request.getDescription());
    workspace.setOwnerId(request.getRequestedBy());
    workspace.setCreatedBy(context.getUserId());
    String error = ActivateWorkspaceCommand.activate(workspace, context.getParameterAsLong("poolDatabaseId"));
    if (error != null) {
      context.setErrorMessage(error);
    } else {
      Workspace activatedWorkspace = WorkspaceRepository.findByUniqueId(request.getUniqueId());
      if (activatedWorkspace != null
          && WorkspaceProvisioningRequestRepository.approve(request.getId(), activatedWorkspace.getId(), context.getUserId())) {
        context.setSuccessMessage("Workspace request was approved and the workspace was activated.");
      } else {
        context.setErrorMessage("The workspace was created, but its request status could not be updated.");
      }
    }
    context.setRedirect("/admin/workspace-requests");
    return context;
  }

  private static List<Map<String, Object>> loadAvailableDatabases() {
    Map<Long, String> poolNames = new LinkedHashMap<>();
    for (TenantDataSourcePool pool : TenantDataSourcePoolRepository.findAll()) {
      poolNames.put(pool.getId(), pool.getUniqueId());
    }
    List<Map<String, Object>> options = new ArrayList<>();
    for (TenantDataSourceDatabase database : TenantDataSourceDatabaseRepository.findAll()) {
      if (database.isActive() || !database.isAvailable()) {
        continue;
      }
      Map<String, Object> option = new LinkedHashMap<>();
      option.put("id", database.getId());
      option.put("label", StringUtils.defaultString(poolNames.get(database.getPoolId())) + " / "
          + database.getDatabaseName());
      options.add(option);
    }
    return options;
  }
}
