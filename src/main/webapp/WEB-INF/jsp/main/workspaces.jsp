<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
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
      <h3>Sign in to view your workspaces</h3>
      <p>Your authorized workspaces are available after you sign in.</p>
      <a class="button primary" href="${ctx}/login?redirect=/workspaces">Sign In</a>
    </div>
  </c:when>
  <c:otherwise>
    <div class="workspace-catalog-heading">
      <div>
        <div class="workspace-catalog-title-summary">
          <h2>Workspace Catalog</h2>
          <div class="workspace-catalog-counts" aria-label="Workspace counts">
            <c:if test="${workspaceRequestedCount > 0}">
              <span class="workspace-catalog-count"><strong><c:out value="${workspaceRequestedCount}"/></strong> Requested</span>
            </c:if>
            <%-- <c:if test="${workspaceMineCount > 0}">
              <span class="workspace-catalog-count"><strong><c:out value="${workspaceMineCount}"/></strong> My Workspaces</span>
            </c:if>
            <c:if test="${workspaceAllCount > 0}">
              <span class="workspace-catalog-count"><strong><c:out value="${workspaceAllCount}"/></strong> Total</span>
            </c:if> --%>
          </div>
        </div>
        <p class="workspace-catalog-intro">View, discover, manage, or request a workspace.</p>
      </div>
      <a class="button primary radius" href="${ctx}/workspaces/requests"><i class="fa fa-plus"></i> Request a Workspace</a>
    </div>
    <div class="workspace-catalog-toolbar">
      <form class="workspace-catalog-filters" method="get">
        <label>
          <span>Filter</span>
          <select name="filter" onchange="this.form.submit()">
            <option value="mine" <c:if test="${workspaceCatalogFilter == 'mine'}">selected</c:if>>My Workspaces (<c:out value="${workspaceMineCount}"/>)</option>
            <option value="all" <c:if test="${workspaceCatalogFilter == 'all'}">selected</c:if>>All Workspaces (<c:out value="${workspaceAllCount}"/>)</option>
            <option value="requested" <c:if test="${workspaceCatalogFilter == 'requested'}">selected</c:if>>Requested Workspaces (<c:out value="${workspaceRequestedCount}"/>)</option>
          </select>
        </label>
        <label class="workspace-catalog-search">
          <span>Search</span>
          <span class="workspace-catalog-search-field">
            <i class="fa fa-search" aria-hidden="true"></i>
            <input type="search" name="q" value="<c:out value='${workspaceCatalogQuery}'/>"
                   placeholder="Search workspaces" aria-label="Search workspaces"/>
          </span>
        </label>
        <button class="button secondary hollow" type="submit">Apply</button>
      </form>
      <div class="workspace-catalog-view" role="group" aria-label="Catalog view">
        <span>View</span>
        <div class="workspace-catalog-view-buttons">
          <button class="workspace-catalog-view-button" type="button" data-workspace-view="cards"
                  aria-label="Cards view" title="Cards view" aria-pressed="true">
            <i class="fa fa-th-large" aria-hidden="true"></i>
          </button>
          <button class="workspace-catalog-view-button" type="button" data-workspace-view="list"
                  aria-label="List view" title="List view" aria-pressed="false">
            <i class="fa fa-list" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>

    <c:if test="${workspaceCatalogFilter == 'requested'}">
      <c:choose>
        <c:when test="${not empty workspaceRequestList}">
          <div class="workspace-catalog-list workspace-catalog-request-list" data-workspace-catalog>
            <c:forEach items="${workspaceRequestList}" var="workspaceRequest">
              <article class="workspace-catalog-card workspace-catalog-request">
                <div class="workspace-catalog-card-main">
                  <div class="workspace-catalog-request-heading">
                    <div class="workspace-catalog-title">
                      <c:if test="${!empty workspaceRequest.department}">
                        <span class="workspace-catalog-eyebrow"><c:out value="${workspaceRequest.department}"/></span>
                      </c:if>
                      <h3><c:out value="${workspaceRequest.name}"/></h3>
                      <span class="workspace-catalog-domain"><c:out value="${workspaceRequest.uniqueId}"/></span>
                    </div>
                    <span class="label <c:out value="${workspaceRequest.status == 'approved' ? 'success' : workspaceRequest.status == 'rejected' ? 'alert' : 'secondary'}"/>">
                      <c:out value="${workspaceRequest.status}"/>
                    </span>
                  </div>
                  <c:if test="${!empty workspaceRequest.description}">
                    <p class="workspace-catalog-description"><c:out value="${workspaceRequest.description}"/></p>
                  </c:if>
                  <div class="workspace-catalog-request-date">
                    Requested <fmt:formatDate pattern="MMM d, yyyy" value="${workspaceRequest.created}"/>
                    <c:if test="${workspaceIsAdmin && !empty workspaceRequest.requesterName}">
                      by <c:out value="${workspaceRequest.requesterName}"/>
                    </c:if>
                  </div>
                </div>
              </article>
            </c:forEach>
          </div>
        </c:when>
        <c:otherwise>
          <div class="callout secondary">No workspace requests match this filter.</div>
        </c:otherwise>
      </c:choose>
    </c:if>

    <c:if test="${workspaceCatalogFilter != 'requested'}">
      <c:choose>
        <c:when test="${not empty workspaceList}">
          <div class="workspace-catalog-list" data-workspace-catalog>
          <c:forEach items="${workspaceList}" var="workspace">
            <article class="workspace-catalog-card">
              <div class="workspace-catalog-card-main">
                <div class="workspace-catalog-identity">
                  <div class="workspace-catalog-monogram" aria-hidden="true">
                    <i class="fa fa-building"></i>
                  </div>
                  <div class="workspace-catalog-title">
                    <c:if test="${!empty workspace.department}">
                      <span class="workspace-catalog-eyebrow"><c:out value="${workspace.department}"/></span>
                    </c:if>
                    <div class="workspace-catalog-title-row">
                      <h3>
                        <c:choose>
                          <c:when test="${workspaceCanLaunch[workspace.id] && !empty workspace.uniqueId}">
                            <a class="workspace-catalog-title-link"
                               href="${ctx}/workspace-launch?workspace=${workspace.uniqueId}"
                               target="_blank" rel="noopener noreferrer"><c:out value="${workspace.name}"/></a>
                          </c:when>
                          <c:otherwise>
                            <c:out value="${workspace.name}"/>
                          </c:otherwise>
                        </c:choose>
                      </h3>
                      <c:if test="${workspaceCanManage[workspace.id]}">
                        <a class="workspace-catalog-meta-link"
                           href="${ctx}/workspaces/manage?workspaceId=${workspace.id}">
                          <span class="workspace-catalog-meta-label">Edit</span>
                        </a>
                      </c:if>
                    </div>
                    <c:choose>
                      <c:when test="${workspaceCanLaunch[workspace.id] && !empty workspace.uniqueId}">
                        <a class="workspace-catalog-domain" href="${ctx}/workspace-launch?workspace=${workspace.uniqueId}"
                           target="_blank" rel="noopener noreferrer">
                          <i class="fa fa-globe" aria-hidden="true"></i>
                          <c:out value="${empty workspace.canonicalDomain ? workspace.uniqueId : workspace.canonicalDomain}"/>
                        </a>
                      </c:when>
                      <c:otherwise>
                        <span class="workspace-catalog-domain">
                          <i class="fa fa-globe" aria-hidden="true"></i>
                          <c:out value="${empty workspace.canonicalDomain ? 'Not configured' : workspace.canonicalDomain}"/>
                        </span>
                      </c:otherwise>
                    </c:choose>
                  </div>
                </div>
                <c:if test="${!empty workspace.description}">
                  <p class="workspace-catalog-description"><c:out value="${workspace.description}"/></p>
                </c:if>
                <div class="workspace-catalog-meta">
                  <div class="workspace-catalog-meta-item">
                    <c:choose>
                      <c:when test="${workspaceCanManage[workspace.id]}">
                        <a class="workspace-catalog-meta-link"
                           href="${ctx}/workspaces/users?workspaceId=${workspace.id}">
                          <span class="workspace-catalog-meta-label">Users</span>
                          <span class="workspace-catalog-meta-value">
                            <i class="fa fa-users" aria-hidden="true"></i>
                            <c:out value="${workspace.userCount}"/>
                          </span>
                        </a>
                      </c:when>
                      <c:otherwise>
                        <span class="workspace-catalog-meta-label">Users</span>
                        <span class="workspace-catalog-meta-value"><i class="fa fa-lock" aria-hidden="true"></i> Restricted</span>
                      </c:otherwise>
                    </c:choose>
                  </div>
                  <c:if test="${!empty workspace.ownerName}">
                    <div class="workspace-catalog-meta-item">
                      <span class="workspace-catalog-meta-label">Owner</span>
                      <span class="workspace-catalog-meta-value">
                        <c:out value="${empty workspace.ownerName ? 'Workspace administrator' : workspace.ownerName}"/>
                      </span>
                    </div>
                  </c:if>
                </div>
              </div>
            </article>
          </c:forEach>
          </div>
        </c:when>
        <c:otherwise>
          <div class="callout secondary">No workspaces match this filter.</div>
        </c:otherwise>
      </c:choose>
    </c:if>
    <script>
      (function () {
        var storageKey = 'workspaceCatalog.view';
        var catalog = document.querySelector('[data-workspace-catalog]');
        var buttons = document.querySelectorAll('[data-workspace-view]');
        var view = 'cards';
        try {
          var saved = localStorage.getItem(storageKey);
          if (saved === 'list' || saved === 'cards') {
            view = saved;
          }
        } catch (error) {
          view = 'cards';
        }
        function applyView(nextView) {
          view = nextView === 'list' ? 'list' : 'cards';
          if (catalog) {
            catalog.classList.toggle('workspace-catalog-list-view', view === 'list');
          }
          buttons.forEach(function (button) {
            var active = button.getAttribute('data-workspace-view') === view;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          try {
            localStorage.setItem(storageKey, view);
          } catch (error) {
            // The selected view still applies for this page when storage is unavailable.
          }
        }
        buttons.forEach(function (button) {
          button.addEventListener('click', function () {
            applyView(button.getAttribute('data-workspace-view'));
          });
        });
        applyView(view);
      }());
    </script>
  </c:otherwise>
</c:choose>
