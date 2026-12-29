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
            <c:if test="${showRequestedWorkspaces && workspaceRequestedCount > 0}">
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
      <c:if test="${showRequestButton}">
        <a class="button primary radius" href="<c:out value="${requestWorkspaceLink}"/>"><i class="fa fa-plus"></i> Request a Workspace</a>
      </c:if>
    </div>
    <div class="workspace-catalog-toolbar">
      <form class="workspace-catalog-filters" method="get">
        <label>
          <span>Filter</span>
          <select name="filter" onchange="this.form.submit()">
            <option value="mine" <c:if test="${workspaceCatalogFilter == 'mine'}">selected</c:if>>My Workspaces (<c:out value="${workspaceMineCount}"/>)</option>
            <option value="all" <c:if test="${workspaceCatalogFilter == 'all'}">selected</c:if>>All Workspaces (<c:out value="${workspaceAllCount}"/>)</option>
            <c:if test="${showRequestedWorkspaces}">
              <option value="requested" <c:if test="${workspaceCatalogFilter == 'requested'}">selected</c:if>>Requested Workspaces (<c:out value="${workspaceRequestedCount}"/>)</option>
            </c:if>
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
                  <c:choose>
                    <c:when test="${workspaceCanLaunch[workspace.id] && !empty workspace.uniqueId}">
                      <a class="workspace-catalog-monogram workspace-catalog-launch-link"
                         href="${ctx}/workspace-launch?workspace=${workspace.uniqueId}"
                         target="_blank" rel="noopener noreferrer"
                         aria-label="Launch <c:out value='${workspace.name}'/>">
                        <i class="fa fa-cube" aria-hidden="true"></i>
                      </a>
                    </c:when>
                    <c:otherwise>
                      <div class="workspace-catalog-monogram" aria-hidden="true">
                        <i class="fa fa-cube"></i>
                      </div>
                    </c:otherwise>
                  </c:choose>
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
                        <details class="workspace-catalog-card-menu">
                          <summary aria-label="Actions for <c:out value='${workspace.name}'/>">
                            <i class="fa fa-caret-down" aria-hidden="true"></i>
                          </summary>
                          <div class="workspace-catalog-card-menu-items">
                            <a href="${ctx}/workspaces/manage?workspaceId=${workspace.id}">
                              <i class="fa fa-sliders" aria-hidden="true"></i> Configure Settings
                            </a>
                            <a href="${ctx}/workspaces/users?workspaceId=${workspace.id}">
                              <i class="fa fa-users" aria-hidden="true"></i> Manage Users
                            </a>
                          </div>
                        </details>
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
                        <%-- <span class="workspace-catalog-meta-label">Users</span> --%>
                        <span class="workspace-catalog-meta-value">
                          <i class="fa fa-users" aria-hidden="true"></i>
                          <c:out value="${workspace.userCount}"/>
                        </span>
                      </c:when>
                      <c:otherwise>
                        <%-- <span class="workspace-catalog-meta-label">Users</span> --%>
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
                <c:if test="${workspaceCanManage[workspace.id]}">
                  <div class="workspace-catalog-list-actions" aria-label="Actions for <c:out value='${workspace.name}'/>">
                    <a class="workspace-catalog-list-action"
                       href="${ctx}/workspaces/manage?workspaceId=${workspace.id}">
                      <i class="fa fa-pencil" aria-hidden="true"></i> Edit
                    </a>
                    <a class="workspace-catalog-list-action"
                       href="${ctx}/workspaces/users?workspaceId=${workspace.id}">
                      <i class="fa fa-users" aria-hidden="true"></i> Manage Users
                    </a>
                  </div>
                </c:if>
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
        var cardMenus = document.querySelectorAll('.workspace-catalog-card-menu');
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
          closeCardMenus();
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
        function positionCardMenu(menu) {
          var summary = menu.querySelector('summary');
          var panel = menu.querySelector('.workspace-catalog-card-menu-items');
          if (!summary || !panel) {
            return;
          }
          panel.style.left = '0';
          panel.style.top = '0';
          var summaryRect = summary.getBoundingClientRect();
          var panelRect = panel.getBoundingClientRect();
          var gutter = 8;
          var left = summaryRect.right - panelRect.width;
          left = Math.max(gutter, Math.min(left, window.innerWidth - panelRect.width - gutter));
          var top = summaryRect.bottom + 4;
          if (top + panelRect.height > window.innerHeight - gutter) {
            top = summaryRect.top - panelRect.height - 4;
          }
          top = Math.max(gutter, top);
          panel.style.left = left + 'px';
          panel.style.top = top + 'px';
        }
        function closeCardMenus(exceptMenu) {
          cardMenus.forEach(function (menu) {
            if (menu !== exceptMenu) {
              menu.removeAttribute('open');
            }
          });
        }
        cardMenus.forEach(function (menu) {
          menu.addEventListener('toggle', function () {
            if (!menu.open) {
              return;
            }
            closeCardMenus(menu);
            positionCardMenu(menu);
          });
        });
        document.addEventListener('click', function (event) {
          var selectedMenu = event.target.closest('.workspace-catalog-card-menu');
          if (!selectedMenu) {
            closeCardMenus();
          }
        });
        document.addEventListener('keydown', function (event) {
          if (event.key === 'Escape') {
            closeCardMenus();
          }
        });
        window.addEventListener('resize', function () {
          var openMenu = document.querySelector('.workspace-catalog-card-menu[open]');
          if (openMenu) {
            positionCardMenu(openMenu);
          }
        });
        window.addEventListener('scroll', function () {
          var openMenu = document.querySelector('.workspace-catalog-card-menu[open]');
          if (openMenu) {
            positionCardMenu(openMenu);
          }
        }, true);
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
