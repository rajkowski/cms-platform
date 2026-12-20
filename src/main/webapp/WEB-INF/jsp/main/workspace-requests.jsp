<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<g:compress>
  <link rel="stylesheet" href="${ctx}/css/workspace-catalog.css"/>
</g:compress>
<%@include file="../page_messages.jspf" %>

<c:if test="${!sessionScope.userSession.loggedIn}">
  <div class="callout secondary text-center">
    <h3>Sign in to request a workspace</h3>
    <a class="button primary" href="${ctx}/login?redirect=/workspaces/requests">Sign In</a>
  </div>
</c:if>

<c:if test="${sessionScope.userSession.loggedIn}">
  <div class="workspace-requests-page">
    <header class="workspace-requests-heading">
      <div>
        <span class="workspace-requests-kicker"><c:out value="${workspaceRequestAdmin ? 'Administration' : 'Workspace access'}"/></span>
        <h2><c:out value="${workspaceRequestAdmin ? 'All workspace requests' : 'Your workspace requests'}"/></h2>
        <p class="workspace-catalog-intro"><c:out value="${workspaceRequestAdmin ? 'Review requests and provision approved workspaces.' : 'Track the status of your requests and submit a new one.'}"/></p>
      </div>
      <c:if test="${not empty workspaceRequestList}">
        <span class="workspace-requests-count">
          <strong><c:out value="${fn:length(workspaceRequestList)}"/></strong>
          <c:out value="${fn:length(workspaceRequestList) == 1 ? 'request' : 'requests'}"/>
        </span>
      </c:if>
    </header>

    <c:choose>
      <c:when test="${not empty workspaceRequestList}">
        <section class="workspace-requests-list" aria-label="Workspace requests">
          <c:forEach items="${workspaceRequestList}" var="workspaceRequest">
            <article class="workspace-request-card workspace-request-card-<c:out value='${workspaceRequest.status}'/>">
              <div class="workspace-request-card-main">
                <header class="workspace-request-card-heading">
                  <div class="workspace-request-identity">
                    <div class="workspace-catalog-monogram" aria-hidden="true"><i class="fa fa-building"></i></div>
                    <div>
                      <h3><c:out value="${workspaceRequest.name}"/></h3>
                      <span class="workspace-catalog-domain"><i class="fa fa-hashtag" aria-hidden="true"></i> <c:out value="${workspaceRequest.uniqueId}"/></span>
                    </div>
                  </div>
                  <span class="workspace-request-status workspace-request-status-<c:out value='${workspaceRequest.status}'/>">
                    <i class="fa <c:out value="${workspaceRequest.status == 'approved' ? 'fa-check-circle' : workspaceRequest.status == 'rejected' ? 'fa-times-circle' : 'fa-clock-o'}"/>" aria-hidden="true"></i>
                    <c:out value="${workspaceRequest.status}"/>
                  </span>
                </header>

                <div class="workspace-request-details">
                  <c:if test="${workspaceRequestAdmin}">
                    <div class="workspace-request-detail">
                      <span>Requested by</span>
                      <strong><c:out value="${workspaceRequest.requesterName}"/></strong>
                      <small><c:out value="${workspaceRequest.requesterEmail}"/></small>
                    </div>
                  </c:if>
                  <c:if test="${!empty workspaceRequest.department}">
                    <div class="workspace-request-detail">
                      <span>Organization</span>
                      <strong><c:out value="${workspaceRequest.department}"/></strong>
                    </div>
                  </c:if>
                  <div class="workspace-request-detail">
                    <span>Submitted</span>
                    <strong><fmt:formatDate pattern="MMM d, yyyy" value="${workspaceRequest.created}"/></strong>
                    <small><fmt:formatDate pattern="h:mm a" value="${workspaceRequest.created}"/></small>
                  </div>
                </div>

                <c:if test="${!empty workspaceRequest.description}">
                  <p class="workspace-request-description"><c:out value="${workspaceRequest.description}"/></p>
                </c:if>
              </div>

              <c:if test="${workspaceRequestAdmin && workspaceRequest.status == 'pending'}">
                <div class="workspace-request-actions">
                  <form class="workspace-request-approve" method="post">
                    <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
                    <input type="hidden" name="token" value="${userSession.formToken}"/>
                    <input type="hidden" name="workspaceRequestId" value="${workspaceRequest.id}"/>
                    <input type="hidden" name="command" value="approveWorkspace"/>
                    <label for="workspaceRequestDatabase<c:out value='${workspaceRequest.id}'/>">Workspace database <span class="required">*</span></label>
                    <select id="workspaceRequestDatabase<c:out value='${workspaceRequest.id}'/>" name="poolDatabaseId" required>
                      <option value="">Select an available database</option>
                      <c:forEach items="${workspaceDatabaseList}" var="database">
                        <option value="${database.id}"><c:out value="${database.label}"/></option>
                      </c:forEach>
                    </select>
                    <button class="button small primary radius no-gap" type="submit"><i class="fa fa-check" aria-hidden="true"></i> Approve and Create</button>
                  </form>
                  <form method="post">
                    <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
                    <input type="hidden" name="token" value="${userSession.formToken}"/>
                    <input type="hidden" name="workspaceRequestId" value="${workspaceRequest.id}"/>
                    <input type="hidden" name="command" value="rejectWorkspace"/>
                    <button class="button small alert hollow radius no-gap" type="submit"><i class="fa fa-times" aria-hidden="true"></i> Reject</button>
                  </form>
                </div>
              </c:if>
            </article>
          </c:forEach>
        </section>
      </c:when>
      <c:otherwise>
        <div class="workspace-requests-empty">
          <i class="fa fa-inbox" aria-hidden="true"></i>
          <div>
            <strong>No workspace requests yet</strong>
            <p>New requests will appear here with their current review status.</p>
          </div>
        </div>
      </c:otherwise>
    </c:choose>

    <c:if test="${!workspaceRequestAdmin}">
      <section class="workspace-request-form-panel" aria-labelledby="workspace-request-form-title">
        <header class="workspace-request-form-heading">
          <div class="workspace-manage-panel-icon" aria-hidden="true"><i class="fa fa-plus"></i></div>
          <div>
            <h2 id="workspace-request-form-title">Request a workspace</h2>
            <p>A system administrator will review your request and assign an available workspace database.</p>
          </div>
        </header>
        <form method="post">
          <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
          <input type="hidden" name="token" value="${userSession.formToken}"/>
          <input type="hidden" name="command" value="requestWorkspace"/>
          <div class="grid-x grid-margin-x">
            <div class="small-12 medium-6 cell">
              <label>Workspace name <span class="required">*</span>
                <input type="text" name="name" required maxlength="255" placeholder="e.g. Marketing Campaigns"/>
              </label>
            </div>
            <div class="small-12 medium-6 cell">
              <label>Unique ID <span class="workspace-request-optional">Optional</span>
                <input type="text" name="uniqueId" minlength="3" maxlength="63"
                       pattern="[a-z0-9][a-z0-9\-]{1,61}[a-z0-9]"
                       placeholder="e.g. marketing-campaigns"
                       aria-describedby="workspaceRequestIdHelp"/>
              </label>
              <p class="help-text" id="workspaceRequestIdHelp">Leave blank to auto-generate. Use lowercase letters, numbers, and hyphens.</p>
            </div>
          </div>
          <label>Description (to display in the catalog and site SEO) <span class="required">*</span>
            <textarea name="description" rows="4" required placeholder="Describe the purpose of this workspace and who will use it."></textarea>
          </label>
          <label>Organization or Department
            <input type="text" name="department" maxlength="255" placeholder="e.g. Communications"/>
          </label>
          <div class="workspace-request-form-actions">
            <button class="button primary radius no-gap" type="submit"><i class="fa fa-paper-plane" aria-hidden="true"></i> Submit Request</button>
          </div>
        </form>
      </section>
    </c:if>
  </div>
</c:if>
