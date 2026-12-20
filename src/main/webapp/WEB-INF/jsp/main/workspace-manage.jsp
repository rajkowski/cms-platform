<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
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
      <h3>Sign in to manage workspaces</h3>
      <p>Your workspace settings are available after you sign in.</p>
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
          <%-- <span class="workspace-manage-kicker">Workspace settings</span> --%>
          <h2><c:out value="${workspace.name}"/></h2>
          <div class="workspace-manage-meta">
            <span><i class="fa ${workspaceIsPublic ? 'fa-globe' : 'fa-lock'}" aria-hidden="true"></i> <c:out value="${workspaceIsPublic ? 'Public' : 'Private'}"/></span>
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
      <a class="is-active" href="${ctx}/workspaces/manage?workspaceId=${workspace.id}" aria-current="page">
        <i class="fa fa-sliders" aria-hidden="true"></i> Configure Settings
      </a>
      <a href="${ctx}/workspaces/users?workspaceId=${workspace.id}">
        <i class="fa fa-users" aria-hidden="true"></i> Users &amp; Access
      </a>
    </nav>

    <div class="workspace-manage-grid">
      <section class="workspace-manage-panel">
        <div class="workspace-manage-panel-header">
          <div class="workspace-manage-panel-icon"><i class="fa fa-pencil" aria-hidden="true"></i></div>
          <div>
            <h3>Workspace details</h3>
            <p>Keep the workspace identity clear and easy to find.</p>
          </div>
        </div>
        <form method="post">
          <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
          <input type="hidden" name="token" value="${userSession.formToken}"/>
          <input type="hidden" name="workspaceId" value="${workspace.id}"/>
          <input type="hidden" name="command" value="saveMetadata"/>
          <div class="workspace-manage-fields">
            <label>Name
              <input type="text" name="name" value="<c:out value='${workspace.name}'/>" maxlength="255" required/>
            </label>
            <label>Department
              <input type="text" name="department" value="<c:out value='${workspace.department}'/>" maxlength="255"/>
            </label>
            <label class="workspace-manage-field-wide">Description
              <textarea name="description" rows="4"><c:out value="${workspace.description}"/></textarea>
            </label>
          </div>
          <div class="workspace-manage-form-actions">
            <button class="button primary no-gap" type="submit"><i class="fa fa-check" aria-hidden="true"></i> Save Details</button>
          </div>
        </form>
      </section>

      <aside class="workspace-manage-panel workspace-manage-access-panel">
        <div class="workspace-manage-panel-header">
          <div class="workspace-manage-panel-icon"><i class="fa fa-shield" aria-hidden="true"></i></div>
          <div>
            <h3>Public access</h3>
            <p>Control whether guests can open this workspace.</p>
          </div>
        </div>
        <div class="workspace-access-state ${workspaceIsPublic ? 'is-public' : 'is-private'}">
          <i class="fa ${workspaceIsPublic ? 'fa-globe' : 'fa-lock'}" aria-hidden="true"></i>
          <div>
            <strong><c:out value="${workspaceIsPublic ? 'Guest access enabled' : 'Members only'}"/></strong>
            <span><c:out value="${workspaceIsPublic ? 'Anyone with access to the site can open this workspace.' : 'A signed-in workspace user is required.'}"/></span>
          </div>
        </div>
        <c:choose>
          <c:when test="${workspaceIsAdmin}">
            <form method="post">
              <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
              <input type="hidden" name="token" value="${userSession.formToken}"/>
              <input type="hidden" name="workspaceId" value="${workspace.id}"/>
              <input type="hidden" name="command" value="savePublicAccess"/>
              <label class="workspace-access-toggle">
                <input type="checkbox" name="publicWorkspace" value="true"
                       <c:if test="${workspaceIsPublic}">checked</c:if>/>
                <strong>Allow guest access</strong>
                <small>Make the workspace publicly accessible.</small>
              </label>
              <button class="button warning no-gap" type="submit">Save Access Setting</button>
            </form>
          </c:when>
          <c:otherwise>
            <p class="workspace-manage-admin-note"><i class="fa fa-info-circle" aria-hidden="true"></i> Only an administrator can change public access.</p>
          </c:otherwise>
        </c:choose>
      </aside>
    </div>

  </c:otherwise>
</c:choose>
