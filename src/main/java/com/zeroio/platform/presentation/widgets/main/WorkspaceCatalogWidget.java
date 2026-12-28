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
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.domain.model.Group;
import com.simisinc.platform.domain.model.Role;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.infrastructure.persistence.GroupRepository;
import com.simisinc.platform.infrastructure.persistence.RoleRepository;
import com.simisinc.platform.infrastructure.persistence.UserRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.cms.ResolveHeaderLinkCommand;
import com.zeroio.platform.application.tenant.WorkspacePublicAccessCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceAccessGrant;
import com.zeroio.platform.domain.model.tenant.WorkspaceProvisioningRequest;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceAccessGrantRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceSpecification;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;

/**
 * Widget for displaying and managing the workspace catalog.
 *
 * WorkspaceCatalogWidget
 */
public class WorkspaceCatalogWidget extends GenericWidget {

  private static final long serialVersionUID = 1L;
  private static final String CATALOG_JSP = "/main/workspaces.jsp";
  private static final String MANAGE_JSP = "/main/workspace-manage.jsp";
  private static final String USERS_JSP = "/main/workspace-users.jsp";
  private static final String FILTER_MINE = "mine";
  private static final String FILTER_REQUESTED = "requested";
  private static final String FILTER_ALL = "all";
  private static final String ALL_USERS_GROUP = "users";

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!WorkspaceContextManager.isDefaultTenant()) {
      return context;
    }
    context.getRequest().setAttribute("workspaceIsAdmin", context.hasRole("admin"));
    String mode = context.getPreferences().get("mode");
    boolean manage = "manage".equals(mode);
    boolean users = "users".equals(mode);
    if (manage) {
      context.setJsp(MANAGE_JSP);
    } else if (users) {
      context.setJsp(USERS_JSP);
    } else {
      context.setJsp(CATALOG_JSP);
      prepareCatalogPreferences(context);
    }
    if (context.getUserSession() == null || !context.getUserSession().isLoggedIn()) {
      return context;
    }
    if (manage) {
      prepareSettingsView(context);
    } else if (users) {
      prepareUsersView(context);
    } else {
      prepareCatalogView(context);
    }
    return context;
  }

  @Override
  public WidgetContext post(WidgetContext context) {
    if (!WorkspaceContextManager.isDefaultTenant() || context.getUserSession() == null
        || !context.getUserSession().isLoggedIn()) {
      return context;
    }
    Workspace workspace = WorkspaceRepository.findById(context.getParameterAsLong("workspaceId"));
    if (!canManage(context, workspace)) {
      context.setErrorMessage("You do not have permission to manage this workspace.");
      context.setRedirect("/workspaces");
      return context;
    }
    context.getUserSession().renewFormToken();
    String command = context.getParameter("command");
    if ("saveMetadata".equals(command)) {
      return saveMetadata(context, workspace);
    }
    if ("addAccess".equals(command)) {
      return saveAccess(context, workspace, true);
    }
    if ("updateAccess".equals(command)) {
      return saveAccess(context, workspace, false);
    }
    if ("saveAccess".equals(command)) {
      return saveAccess(context, workspace, false);
    }
    if ("removeAccess".equals(command)) {
      return removeAccess(context, workspace);
    }
    if ("savePublicAccess".equals(command) && context.hasRole("admin")) {
      if (WorkspacePublicAccessCommand.setPublic(workspace, context.getParameterAsBoolean("publicWorkspace"))) {
        context.setSuccessMessage("Workspace access setting was saved.");
      } else {
        context.setErrorMessage("The workspace access setting could not be saved.");
      }
      redirectToWorkspaceSettings(context, workspace);
      return context;
    }
    context.setErrorMessage("The workspace action was not recognized.");
    redirectToWorkspaceSettings(context, workspace);
    return context;
  }

  private Workspace findManageableWorkspace(WidgetContext context) {
    Workspace workspace = WorkspaceRepository.findById(context.getParameterAsLong("workspaceId"));
    if (!canManage(context, workspace)) {
      context.getRequest().setAttribute("workspacePermissionDenied", true);
      return null;
    }
    return workspace;
  }

  private void prepareSettingsView(WidgetContext context) {
    Workspace workspace = findManageableWorkspace(context);
    if (workspace == null) {
      return;
    }
    context.getRequest().setAttribute("workspace", workspace);
    context.getRequest().setAttribute("workspaceIsPublic", WorkspacePublicAccessCommand.isPublic(workspace));
  }

  private void prepareUsersView(WidgetContext context) {
    Workspace workspace = findManageableWorkspace(context);
    if (workspace == null) {
      return;
    }
    List<WorkspaceAccessGrant> grants = WorkspaceAccessGrantRepository.findActiveByWorkspaceId(workspace.getId());
    for (WorkspaceAccessGrant grant : grants) {
      User user = UserRepository.findByUserId(grant.getMainTenantUserId());
      if (user != null) {
        grant.setUserName(user.getFullName());
        grant.setUserEmail(user.getEmail());
      }
    }
    List<Role> roles = RoleRepository.findAll();
    List<Group> groups = findWorkspaceGroups(workspace);
    context.getRequest().setAttribute("workspace", workspace);
    context.getRequest().setAttribute("workspaceGrantList", grants);
    context.getRequest().setAttribute("workspaceRoleList", roles);
    context.getRequest().setAttribute("workspaceGroupList", groups);
  }

  private void prepareCatalogView(WidgetContext context) {
    boolean showRequestedWorkspaces = Boolean.parseBoolean(
        context.getPreferences().getOrDefault("showRequestedWorkspaces", "true"));
    String filter = context.getParameter("filter", FILTER_MINE);
    if ((!showRequestedWorkspaces && FILTER_REQUESTED.equals(filter))
        || (!FILTER_REQUESTED.equals(filter) && !FILTER_ALL.equals(filter))) {
      filter = FILTER_MINE;
    }
    // Get the search query parameter from the request
    String query = StringUtils.trimToEmpty(context.getParameter("q"));
    boolean administrator = context.hasRole("admin");
    
    // Determine query specification
    WorkspaceSpecification accessibleSpecification = new WorkspaceSpecification();
    accessibleSpecification.setActiveOnly(true);
    accessibleSpecification.setMainTenantUserId(context.getUserId());
    
    // Find all workspaces accessible to the current user
    List<Workspace> accessibleWorkspaces = WorkspaceRepository.findAll(accessibleSpecification);
    WorkspaceSpecification allSpecification = new WorkspaceSpecification();
    allSpecification.setActiveOnly(true);
    if (!administrator) {
      allSpecification.setShowInCatalog(true);
    }

    // Find all workspaces in the catalog
    List<Workspace> allWorkspaces = WorkspaceRepository.findAll(allSpecification);
    List<WorkspaceProvisioningRequest> requests = List.of();
    if (showRequestedWorkspaces) {
      requests = administrator
          ? WorkspaceProvisioningRequestRepository.findAll()
          : WorkspaceProvisioningRequestRepository.findByRequestedBy(context.getUserId());
    }
    Set<Long> accessibleWorkspaceIds = new HashSet<>();
    for (Workspace workspace : accessibleWorkspaces) {
      accessibleWorkspaceIds.add(workspace.getId());
    }

    context.getRequest().setAttribute("workspaceCatalogFilter", filter);
    context.getRequest().setAttribute("workspaceCatalogQuery", query);
    context.getRequest().setAttribute("workspaceMineCount", accessibleWorkspaces.size());
    context.getRequest().setAttribute("workspaceRequestedCount", requests.size());
    context.getRequest().setAttribute("workspaceAllCount", allWorkspaces.size());
    if (FILTER_REQUESTED.equals(filter)) {
      context.getRequest().setAttribute("workspaceRequestList", filterRequests(requests, query));
      return;
    }

    // Determine which workspaces to display based on the filter
    List<Workspace> workspaces = FILTER_ALL.equals(filter)
        ? allWorkspaces
        : accessibleWorkspaces;
    workspaces = filterWorkspaces(workspaces, query);
    Map<Long, Boolean> canManageMap = new HashMap<>();
    Map<Long, Boolean> canLaunchMap = new HashMap<>();
    for (Workspace workspace : workspaces) {
      canManageMap.put(workspace.getId(), administrator || workspace.getOwnerId() == context.getUserId()
          || accessibleWorkspaceIds.contains(workspace.getId()));
      canLaunchMap.put(workspace.getId(), accessibleWorkspaceIds.contains(workspace.getId()));
    }
    context.getRequest().setAttribute("workspaceList", workspaces);
    context.getRequest().setAttribute("workspaceCanManage", canManageMap);
    context.getRequest().setAttribute("workspaceCanLaunch", canLaunchMap);
  }

  private void prepareCatalogPreferences(WidgetContext context) {
    context.getRequest().setAttribute("showRequestButton",
        Boolean.parseBoolean(context.getPreferences().getOrDefault("showRequestButton", "true")));
    context.getRequest().setAttribute("showRequestedWorkspaces",
        Boolean.parseBoolean(context.getPreferences().getOrDefault("showRequestedWorkspaces", "true")));
    context.getRequest().setAttribute("requestWorkspaceLink",
        ResolveHeaderLinkCommand.resolveLink(
            context.getPreferences().getOrDefault("requestWorkspaceLink", "/workspaces/requests"),
            context.getContextPath()));
  }

  private List<Workspace> filterWorkspaces(List<Workspace> workspaces, String query) {
    if (StringUtils.isBlank(query)) {
      return workspaces;
    }
    String normalizedQuery = query.toLowerCase(Locale.ROOT);
    List<Workspace> filtered = new ArrayList<>();
    for (Workspace workspace : workspaces) {
      if (containsIgnoreCase(workspace.getName(), normalizedQuery)
          || containsIgnoreCase(workspace.getUniqueId(), normalizedQuery)
          || containsIgnoreCase(workspace.getDepartment(), normalizedQuery)
          || containsIgnoreCase(workspace.getDescription(), normalizedQuery)
          || containsIgnoreCase(workspace.getCanonicalDomain(), normalizedQuery)
          || containsIgnoreCase(workspace.getOwnerName(), normalizedQuery)) {
        filtered.add(workspace);
      }
    }
    return filtered;
  }

  private List<WorkspaceProvisioningRequest> filterRequests(List<WorkspaceProvisioningRequest> requests, String query) {
    if (StringUtils.isBlank(query)) {
      return requests;
    }
    String normalizedQuery = query.toLowerCase(Locale.ROOT);
    List<WorkspaceProvisioningRequest> filtered = new ArrayList<>();
    for (WorkspaceProvisioningRequest request : requests) {
      if (containsIgnoreCase(request.getName(), normalizedQuery)
          || containsIgnoreCase(request.getUniqueId(), normalizedQuery)
          || containsIgnoreCase(request.getDepartment(), normalizedQuery)
          || containsIgnoreCase(request.getDescription(), normalizedQuery)
          || containsIgnoreCase(request.getStatus(), normalizedQuery)) {
        filtered.add(request);
      }
    }
    return filtered;
  }

  private boolean containsIgnoreCase(String value, String normalizedQuery) {
    return StringUtils.defaultString(value).toLowerCase(Locale.ROOT).contains(normalizedQuery);
  }

  private WidgetContext saveMetadata(WidgetContext context, Workspace workspace) {
    String name = StringUtils.trimToNull(context.getParameter("name"));
    if (name == null) {
      context.setErrorMessage("A workspace name is required.");
      redirectToWorkspaceSettings(context, workspace);
      return context;
    }
    workspace.setName(name);
    workspace.setDepartment(StringUtils.trimToNull(context.getParameter("department")));
    workspace.setDescription(StringUtils.trimToNull(context.getParameter("description")));
    workspace.setModifiedBy(context.getUserId());
    if (WorkspaceRepository.save(workspace) == null) {
      context.setErrorMessage("The workspace could not be saved.");
    } else {
      context.setSuccessMessage("Workspace details were saved.");
    }
    redirectToWorkspaceSettings(context, workspace);
    return context;
  }

  private WidgetContext saveAccess(WidgetContext context, Workspace workspace, boolean adding) {
    long userId = context.getParameterAsLong("userId");
    WorkspaceAccessGrant existingGrant = WorkspaceAccessGrantRepository.queryAccessGrant(userId, workspace.getId());
    if (adding) {
      User user = UserRepository.findByUserId(userId);
      if (user == null || !user.isEnabled()) {
        context.setErrorMessage("Select an enabled user.");
        redirectToWorkspaceUsers(context, workspace);
        return context;
      }
      if (existingGrant != null) {
        context.setErrorMessage("This user already has workspace access. Use Modify to update their access.");
        redirectToWorkspaceUsers(context, workspace);
        return context;
      }
    } else if (existingGrant == null) {
      context.setErrorMessage("The user does not have workspace access to update.");
      redirectToWorkspaceUsers(context, workspace);
      return context;
    }
    WorkspaceAccessGrant grant = new WorkspaceAccessGrant();
    grant.setWorkspaceId(workspace.getId());
    grant.setMainTenantUserId(userId);
    grant.setActive(true);
    grant.setRoles(filterRoles(context.getParameterMap().get("role"), context.hasRole("admin"), existingGrant));
    grant.setGroups(filterGroups(workspace, context.getParameterMap().get("group")));
    if (WorkspaceAccessGrantRepository.save(grant)) {
      context.setSuccessMessage(adding ? "Workspace user was added." : "Workspace user access was updated.");
    } else {
      context.setErrorMessage("Workspace access could not be saved.");
    }
    redirectToWorkspaceUsers(context, workspace);
    return context;
  }

  private WidgetContext removeAccess(WidgetContext context, Workspace workspace) {
    long userId = context.getParameterAsLong("userId");
    if (userId == workspace.getOwnerId()) {
      context.setErrorMessage("The workspace owner cannot be removed.");
    } else if (WorkspaceAccessGrantRepository.remove(userId, workspace.getId())) {
      context.setSuccessMessage("Workspace access was removed.");
    } else {
      context.setErrorMessage("Workspace access could not be removed.");
    }
    redirectToWorkspaceUsers(context, workspace);
    return context;
  }

  private String[] filterRoles(String[] submittedRoles, boolean systemAdministrator, WorkspaceAccessGrant existingGrant) {
    Set<String> validRoles = new LinkedHashSet<>();
    for (Role role : RoleRepository.findAll()) {
      validRoles.add(role.getCode());
    }
    Set<String> result = new LinkedHashSet<>();
    if (submittedRoles != null) {
      for (String submittedRole : submittedRoles) {
        if (validRoles.contains(submittedRole) && (systemAdministrator || !"admin".equals(submittedRole))) {
          result.add(submittedRole);
        }
      }
    }
    if (!systemAdministrator && existingGrant != null && existingGrant.getRoles() != null) {
      for (String existingRole : existingGrant.getRoles()) {
        if ("admin".equals(existingRole)) {
          result.add(existingRole);
        }
      }
    }
    return result.toArray(new String[0]);
  }

  private String[] filterGroups(Workspace workspace, String[] submittedGroups) {
    Set<String> validGroups = new LinkedHashSet<>();
    for (Group group : findWorkspaceGroups(workspace)) {
      validGroups.add(group.getUniqueId());
    }
    Set<String> result = new LinkedHashSet<>();
    if (submittedGroups != null) {
      for (String submittedGroup : submittedGroups) {
        if (validGroups.contains(submittedGroup)) {
          result.add(submittedGroup);
        }
      }
    }
    result.add(ALL_USERS_GROUP);
    return result.toArray(new String[0]);
  }

  private List<Group> findWorkspaceGroups(Workspace workspace) {
    List<Group> groups = new ArrayList<>();
    WorkspaceContextManager.withWorkspace(workspace.getId(), workspace.getCanonicalDomain(), workspace.getFileRoot(),
        () -> groups.addAll(GroupRepository.findAll()));
    groups.removeIf(group -> ALL_USERS_GROUP.equals(group.getUniqueId()));
    return groups;
  }

  private boolean canManage(WidgetContext context, Workspace workspace) {
    if (workspace == null || !workspace.isActive()) {
      return false;
    }
    return context.hasRole("admin") || workspace.getOwnerId() == context.getUserId()
        || WorkspaceAccessGrantRepository.hasActiveAccess(context.getUserId(), workspace.getId());
  }

  private void redirectToWorkspaceSettings(WidgetContext context, Workspace workspace) {
    context.setRedirect("/workspaces/manage?workspaceId=" + workspace.getId());
  }

  private void redirectToWorkspaceUsers(WidgetContext context, Workspace workspace) {
    context.setRedirect("/workspaces/users?workspaceId=" + workspace.getId());
  }
}
