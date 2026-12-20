<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<g:compress>
  <link rel="stylesheet" href="${ctx}/css/workspace-catalog.css"/>
</g:compress>
<%@include file="../page_messages.jspf" %>
<c:choose>
  <c:when test="${!sessionScope.userSession.loggedIn}">
    <div class="callout secondary text-center">
      <h3>Sign in to manage workspace users</h3>
      <p>Workspace access is available after you sign in.</p>
      <a class="button primary" href="${ctx}/login?redirect=/workspaces">Sign In</a>
    </div>
  </c:when>
  <c:when test="${workspacePermissionDenied || empty workspace}">
    <div class="workspace-manage-denied">
      <div class="callout warning">You cannot manage this workspace, or the workspace was not found.</div>
      <a href="${ctx}/workspaces"><i class="fa fa-arrow-left" aria-hidden="true"></i> Back to workspaces</a>
    </div>
  </c:when>
  <c:otherwise>

    <a class="workspace-manage-back" href="${ctx}/workspaces">
      <i class="fa fa-arrow-left" aria-hidden="true"></i> Back to workspaces
    </a>

    <header class="workspace-manage-header callout primary">
      <div class="workspace-manage-identity">
        <div class="workspace-manage-monogram" aria-hidden="true"><i class="fa fa-building"></i></div>
        <div>
          <%-- <span class="workspace-manage-kicker">Users &amp; Access</span> --%>
          <h2><c:out value="${workspace.name}"/></h2>
          <div class="workspace-manage-meta">
            <span><i class="fa fa-users" aria-hidden="true"></i> <c:out value="${fn:length(workspaceGrantList)}"/> assigned users</span>
            <c:if test="${!empty workspace.uniqueId}">
              <span><i class="fa fa-hashtag" aria-hidden="true"></i> <c:out value="${workspace.uniqueId}"/></span>
            </c:if>
          </div>
        </div>
      </div>
      <a class="button secondary hollow no-gap" target="_blank" rel="noopener noreferrer"
         href="${ctx}/workspace-launch?workspace=${workspace.uniqueId}">
        <i class="fa fa-external-link" aria-hidden="true"></i> Launch Workspace
      </a>
    </header>

    <nav class="workspace-manage-nav" aria-label="Workspace administration">
      <a href="${ctx}/workspaces/manage?workspaceId=${workspace.id}">
        <i class="fa fa-sliders" aria-hidden="true"></i> Configure Settings
      </a>
      <a class="is-active" href="${ctx}/workspaces/users?workspaceId=${workspace.id}" aria-current="page">
        <i class="fa fa-users" aria-hidden="true"></i> Users &amp; Access
      </a>
    </nav>

    <div class="workspace-users-layout">
      <section class="workspace-manage-panel workspace-manage-users">
        <div class="workspace-manage-list-header">
          <div>
            <h3>Workspace users <span class="workspace-user-count">${fn:length(workspaceGrantList)}</span></h3>
            <p>Review access and modify each user's roles and groups.</p>
          </div>
        </div>
        <c:choose>
          <c:when test="${not empty workspaceGrantList}">
            <div class="workspace-manage-table-wrap">
              <table class="workspace-manage-table">
                <thead>
                  <tr><th>User</th><th>Roles</th><th>Groups</th><th><span class="show-for-sr">Actions</span></th></tr>
                </thead>
                <tbody>
                  <c:forEach items="${workspaceGrantList}" var="grant">
                    <tr class="workspace-user-row"
                        data-user-id="${grant.mainTenantUserId}"
                        data-user-name="<c:out value='${grant.userName}'/>">
                      <td>
                        <div class="workspace-manage-user">
                          <span class="workspace-manage-user-icon" aria-hidden="true"><i class="fa fa-user"></i></span>
                          <span>
                            <strong><c:out value="${grant.userName}"/></strong>
                            <small><c:out value="${grant.userEmail}"/></small>
                          </span>
                          <c:if test="${grant.mainTenantUserId == workspace.ownerId}">
                            <span class="label secondary">Owner</span>
                          </c:if>
                        </div>
                        <c:forEach items="${grant.roles}" var="role">
                          <span class="workspace-user-edit-role" data-value="<c:out value='${role}'/>" hidden></span>
                        </c:forEach>
                        <c:forEach items="${grant.groups}" var="group">
                          <c:if test="${group != 'users'}">
                            <span class="workspace-user-edit-group" data-value="<c:out value='${group}'/>" hidden></span>
                          </c:if>
                        </c:forEach>
                      </td>
                      <td>
                        <c:choose>
                          <c:when test="${not empty grant.roles}">
                            <div class="workspace-manage-tags">
                              <c:forEach items="${grant.roles}" var="role">
                                <span class="workspace-manage-tag"><c:out value="${role}"/></span>
                              </c:forEach>
                            </div>
                          </c:when>
                          <c:otherwise><span class="workspace-manage-empty-value">No roles</span></c:otherwise>
                        </c:choose>
                      </td>
                      <td>
                        <c:set var="visibleGroupCount" value="${0}"/>
                        <c:forEach items="${grant.groups}" var="group">
                          <c:if test="${group != 'users'}">
                            <c:set var="visibleGroupCount" value="${visibleGroupCount + 1}"/>
                          </c:if>
                        </c:forEach>
                        <c:choose>
                          <c:when test="${visibleGroupCount > 0}">
                            <div class="workspace-manage-tags">
                              <c:forEach items="${grant.groups}" var="group">
                                <c:if test="${group != 'users'}">
                                  <span class="workspace-manage-tag"><c:out value="${group}"/></span>
                                </c:if>
                              </c:forEach>
                            </div>
                          </c:when>
                          <c:otherwise><span class="workspace-manage-empty-value">No groups</span></c:otherwise>
                        </c:choose>
                      </td>
                      <td class="workspace-manage-row-actions">
                        <button class="button tiny secondary hollow no-gap workspace-user-edit-button" type="button"
                                data-open="workspaceUserEditReveal${grant.mainTenantUserId}"
                                aria-label="Modify <c:out value='${grant.userName}'/>">
                          <i class="fa fa-pencil" aria-hidden="true"></i> Modify
                        </button>
                        <c:if test="${grant.mainTenantUserId != workspace.ownerId}">
                          <form method="post"
                                onsubmit="return confirm('Are you sure you want to remove <c:out value="${js:escape(grant.userName)}"/> from this workspace?');">
                            <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
                            <input type="hidden" name="token" value="${userSession.formToken}"/>
                            <input type="hidden" name="workspaceId" value="${workspace.id}"/>
                            <input type="hidden" name="userId" value="${grant.mainTenantUserId}"/>
                            <input type="hidden" name="command" value="removeAccess"/>
                            <button class="button tiny alert hollow no-gap" type="submit"
                                    aria-label="Remove <c:out value='${grant.userName}'/>" title="Remove access">
                              <i class="fa fa-trash" aria-hidden="true"></i>
                            </button>
                          </form>
                        </c:if>
                      </td>
                    </tr>
                  </c:forEach>
                </tbody>
              </table>
            </div>
          </c:when>
          <c:otherwise>
            <div class="workspace-manage-empty">
              <i class="fa fa-users" aria-hidden="true"></i>
              <strong>No users assigned</strong>
              <span>Use Add a User to grant the first user access.</span>
            </div>
          </c:otherwise>
        </c:choose>
      </section>

      <aside class="workspace-manage-panel workspace-add-user-panel">
        <div class="workspace-manage-panel-header">
          <div class="workspace-manage-panel-icon"><i class="fa fa-user-plus" aria-hidden="true"></i></div>
          <div>
            <h3>Add a User</h3>
            <p>Find an enabled user and choose their access.</p>
          </div>
        </div>
        <form id="workspaceAddUserForm" class="workspace-add-user-form" method="post" autocomplete="off">
          <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
          <input type="hidden" name="token" value="${userSession.formToken}"/>
          <input type="hidden" name="workspaceId" value="${workspace.id}"/>
          <input type="hidden" name="command" value="addAccess"/>
          <input type="hidden" name="userId" id="workspaceAddUserId"/>
          <label>User
            <input type="text" id="workspaceAddUserSearch" placeholder="Search by name or email..."
                   autocomplete="off" aria-describedby="workspaceAddUserHelp"/>
          </label>
          <p class="help-text" id="workspaceAddUserHelp">Select a user from the lookup results.</p>
          <fieldset>
            <legend>Roles</legend>
            <div class="workspace-manage-options">
              <c:forEach items="${workspaceRoleList}" var="workspaceRole">
                <c:if test="${workspaceRole.code != 'admin' || workspaceIsAdmin}">
                  <label class="workspace-manage-option">
                    <input type="checkbox" name="role" value="${workspaceRole.code}"/>
                    <span><c:out value="${workspaceRole.title}"/></span>
                  </label>
                </c:if>
              </c:forEach>
            </div>
          </fieldset>
          <c:if test="${not empty workspaceGroupList}">
            <fieldset>
              <legend>Groups</legend>
              <div class="workspace-manage-options">
                <c:forEach items="${workspaceGroupList}" var="workspaceGroup">
                  <label class="workspace-manage-option">
                    <input type="checkbox" name="group" value="${workspaceGroup.uniqueId}"/>
                    <span><c:out value="${workspaceGroup.name}"/></span>
                  </label>
                </c:forEach>
              </div>
            </fieldset>
          </c:if>
          <button class="button primary expanded no-gap" type="submit">
            <i class="fa fa-user-plus" aria-hidden="true"></i> Add User
          </button>
        </form>
      </aside>
    </div>

    <c:forEach items="${workspaceGrantList}" var="grant">
      <div class="reveal small workspace-user-edit-reveal" id="workspaceUserEditReveal${grant.mainTenantUserId}"
           data-reveal data-close-on-click="false" data-animation-in="slide-in-down fast" role="dialog" aria-modal="true"
           aria-labelledby="workspaceUserEditTitle${grant.mainTenantUserId}">
        <button class="close-button" data-close aria-label="Close" type="button">
          <span aria-hidden="true">&times;</span>
        </button>
        <h3 id="workspaceUserEditTitle${grant.mainTenantUserId}">Modify User</h3>
        <p class="workspace-user-edit-name"><c:out value="${grant.userName}"/></p>
        <form method="post">
          <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
          <input type="hidden" name="token" value="${userSession.formToken}"/>
          <input type="hidden" name="workspaceId" value="${workspace.id}"/>
          <input type="hidden" name="command" value="updateAccess"/>
          <input type="hidden" name="userId" value="${grant.mainTenantUserId}"/>
          <fieldset>
            <legend>Roles</legend>
            <div class="workspace-manage-options">
              <c:forEach items="${workspaceRoleList}" var="workspaceRole">
                <c:if test="${workspaceRole.code != 'admin' || workspaceIsAdmin}">
                  <c:set var="roleSelected" value="${false}"/>
                  <c:forEach items="${grant.roles}" var="grantRole">
                    <c:if test="${grantRole == workspaceRole.code}">
                      <c:set var="roleSelected" value="${true}"/>
                    </c:if>
                  </c:forEach>
                  <label class="workspace-manage-option">
                    <input type="checkbox" name="role" value="${workspaceRole.code}"<c:if test="${roleSelected}"> checked</c:if>/>
                    <span><c:out value="${workspaceRole.title}"/></span>
                  </label>
                </c:if>
              </c:forEach>
            </div>
          </fieldset>
          <c:if test="${not empty workspaceGroupList}">
            <fieldset>
              <legend>Groups</legend>
              <div class="workspace-manage-options">
                <c:forEach items="${workspaceGroupList}" var="workspaceGroup">
                  <c:set var="groupSelected" value="${false}"/>
                  <c:forEach items="${grant.groups}" var="grantGroup">
                    <c:if test="${grantGroup == workspaceGroup.uniqueId}">
                      <c:set var="groupSelected" value="${true}"/>
                    </c:if>
                  </c:forEach>
                  <label class="workspace-manage-option">
                    <input type="checkbox" name="group" value="${workspaceGroup.uniqueId}"<c:if test="${groupSelected}"> checked</c:if>/>
                    <span><c:out value="${workspaceGroup.name}"/></span>
                  </label>
                </c:forEach>
              </div>
            </fieldset>
          </c:if>
          <div class="workspace-manage-form-actions">
            <button class="button primary no-gap" type="submit"><i class="fa fa-check" aria-hidden="true"></i> Save Changes</button>
          </div>
        </form>
      </div>
    </c:forEach>

    <script>
      (function () {
        var addUserForm = document.getElementById('workspaceAddUserForm');
        var userSearch = document.getElementById('workspaceAddUserSearch');
        var userId = document.getElementById('workspaceAddUserId');
        var xhr;

        userSearch.addEventListener('input', function () {
          userId.value = '';
        });
        addUserForm.addEventListener('submit', function (event) {
          if (!userId.value) {
            event.preventDefault();
            userSearch.focus();
            alert('Select a user from the lookup results.');
          }
        });

        new autoComplete({
          selector: '#workspaceAddUserSearch',
          minChars: 1,
          cache: false,
          source: function (term, response) {
            try {
              xhr.abort();
            } catch (e) {
            }
            xhr = $.getJSON('${ctx}/json/lookupUser', {q: term}, function (data) {
              response(data);
            });
          },
          renderItem: function (item, search) {
            var suggestion = document.createElement('div');
            suggestion.className = 'autocomplete-suggestion';
            suggestion.setAttribute('data-user-name', item[0]);
            suggestion.setAttribute('data-user-id', item[1]);
            suggestion.setAttribute('data-val', item[0]);
            suggestion.textContent = item[0];
            return suggestion.outerHTML;
          },
          onSelect: function (event, term, item) {
            userSearch.value = item.getAttribute('data-user-name');
            userId.value = item.getAttribute('data-user-id');
          }
        });

      }());
    </script>
  </c:otherwise>
</c:choose>
