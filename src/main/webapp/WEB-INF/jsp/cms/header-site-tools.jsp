<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  ~ You may obtain a copy of the License at
  ~
  ~     http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing, software
  ~ distributed under the License is distributed on an "AS IS" BASIS,
  ~ WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  ~ See the License for the specific language governing permissions and
  ~ limitations under the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<div class="user-menu header-admin-menu" data-header-admin>
  <button type="button" class="header-btn header-admin-menu-trigger" title="<c:out value='${headerSiteToolsTitle}'/><c:if test='${headerSiteToolsSeoAttention}'>. SEO attention: missing page title</c:if>" aria-label="Open <c:out value='${headerSiteToolsTitle}'/><c:if test='${headerSiteToolsSeoAttention}'>. SEO attention: missing page title</c:if>" aria-controls="<c:out value='${headerSiteToolsId}'/>" aria-haspopup="true" aria-expanded="false" data-header-admin-trigger>
    <i class="${font:fas()} fa-th-large" aria-hidden="true"></i><span class="btn-text"><c:out value="${headerSiteToolsTitle}" /></span><i class="${font:fas()} fa-chevron-down header-menu-chevron" aria-hidden="true"></i>
    <c:if test="${headerSiteToolsSeoAttention}"><span class="header-attention-badge" aria-hidden="true">!</span></c:if>
  </button>
  <div class="user-menu-dropdown admin-menu-dropdown" id="<c:out value='${headerSiteToolsId}'/>">
    <div class="admin-menu-heading">
      <span class="admin-menu-heading-title"><c:out value="${headerSiteToolsTitle}" /></span>
      <span class="admin-menu-heading-description">Manage this site</span>
      <c:if test="${headerSiteToolsShowWorkspaces}">
        <details class="admin-workspaces-menu">
          <summary class="admin-workspaces-trigger" aria-controls="<c:out value='${headerSiteToolsWorkspacesId}'/>" title="Switch workspace. Current: <c:out value='${headerSiteToolsCurrentWorkspaceName}'/>">
            <i class="${font:fas()} fa-cubes" aria-hidden="true"></i>
            <span>Workspaces</span>
            <i class="${font:fas()} fa-chevron-right admin-workspaces-chevron" aria-hidden="true"></i>
          </summary>
          <div class="user-menu-dropdown header-menu-dropdown admin-workspaces-dropdown" id="<c:out value='${headerSiteToolsWorkspacesId}'/>">
            <div class="user-menu-section">
              <a class="user-menu-item" href="<c:out value='${headerSiteToolsWorkspaceDefaultUrl}'/>" title="Go to Home"<c:if test="${headerSiteToolsCurrentWorkspaceId lt 0}"> aria-current="true"</c:if>>
                <i class="${font:fas()} ${headerSiteToolsCurrentWorkspaceId lt 0 ? 'fa-check' : 'fa-home'}" aria-hidden="true"></i>
                <span class="user-menu-item-content"><span class="user-menu-item-label">Home</span><span class="user-menu-item-desc">Main site</span></span>
              </a>
            </div>
            <div class="user-menu-section">
              <div class="user-menu-section-title">Your Workspaces</div>
              <c:forEach items="${headerSiteToolsWorkspaces}" var="workspace">
                <c:set var="isCurrentWorkspace" value="${workspace.id eq headerSiteToolsCurrentWorkspaceId}" />
                <a class="user-menu-item" href="<c:out value='${headerSiteToolsWorkspaceLaunchBase}'/>/workspace-launch?workspace=${workspace.uniqueId}"<c:if test="${isCurrentWorkspace}"> aria-current="true"</c:if>>
                  <i class="${font:fas()} ${isCurrentWorkspace ? 'fa-check' : 'fa-cube'}" aria-hidden="true"></i>
                  <span class="user-menu-item-content"><span class="user-menu-item-label"><c:out value="${workspace.name}" /></span><c:if test="${isCurrentWorkspace}"><span class="user-menu-item-desc">Current workspace</span></c:if></span>
                </a>
              </c:forEach>
            </div>
          </div>
        </details>
      </c:if>
    </div>
    <c:forEach items="${headerSiteToolsSections}" var="group">
      <div class="user-menu-section">
        <c:if test="${not empty group.label}"><div class="user-menu-section-title"><c:out value="${group.label}" /></div></c:if>
        <div class="admin-apps-grid">
          <c:forEach items="${group.actions}" var="siteAction">
            <a href="<c:out value='${siteAction.link}'/>" class="admin-app-item" title="<c:out value='${siteAction.name}'/><c:if test='${not empty siteAction.attention}'>. Critical: <c:out value='${siteAction.attention}'/></c:if>" aria-label="<c:out value='${siteAction.name}'/><c:if test='${not empty siteAction.attention}'>. Critical: <c:out value='${siteAction.attention}'/></c:if>">
              <i class="<c:out value='${siteAction.icon}'/>" aria-hidden="true"></i><span class="admin-app-item-label"><c:out value="${siteAction.name}" /></span>
              <c:if test="${not empty siteAction.attention}"><span class="admin-app-attention-badge" aria-hidden="true">!</span></c:if>
            </a>
          </c:forEach>
        </div>
      </div>
    </c:forEach>
  </div>
</div>
