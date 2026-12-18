<%--
  ~ Copyright 2022 SimIS Inc.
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
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="oAuthProvider" class="java.lang.String" scope="request"/>
<jsp:useBean id="mainSiteLoginUrl" class="java.lang.String" scope="request"/>
<style>
  .platform-login-panel {
    --login-panel-background: var(--theme-surface-background-color);
    --login-panel-text: var(--theme-surface-text-color);
    --login-control-background: color-mix(in srgb, var(--login-panel-background) 92%, var(--login-panel-text));
    background-color: var(--login-panel-background);
    color: var(--login-panel-text);
    border: 1px solid color-mix(in srgb, var(--login-panel-text) 18%, transparent);
    box-shadow: 0 4px 6px color-mix(in srgb, CanvasText 12%, transparent), 0 10px 20px color-mix(in srgb, CanvasText 10%, transparent);
  }

  html[data-theme="dark"] .platform-login-panel {
    --login-panel-background: var(--theme-secondary-background-color);
    --login-panel-text: var(--theme-secondary-text-color);
    --login-control-background: var(--theme-body-background-color);
  }

  .platform-login-form input[type="text"],
  .platform-login-form input[type="password"] {
    color: var(--login-panel-text);
    background-color: var(--login-control-background);
    border-color: color-mix(in srgb, var(--login-panel-text) 25%, transparent);
  }

  .platform-login-form input[type="text"]::placeholder,
  .platform-login-form input[type="password"]::placeholder {
    color: color-mix(in srgb, var(--login-panel-text) 55%, transparent);
  }

  .platform-login-form input[type="text"]:focus,
  .platform-login-form input[type="password"]:focus {
    background-color: var(--login-control-background);
    border-color: var(--theme-body-link-color);
    box-shadow: 0 0 0 1px var(--theme-body-link-color);
  }

  .platform-login-form input[type="checkbox"] {
    accent-color: var(--theme-body-link-color);
  }

  .platform-login-form .help-text,
  .platform-login-form small {
    color: color-mix(in srgb, var(--login-panel-text) 70%, transparent);
  }
</style>
<form class="platform-login-form" method="post">
  <%-- Required by controller --%>
  <input type="hidden" name="widget" value="${widgetContext.uniqueId}" />
  <input type="hidden" name="token" value="${userSession.formToken}" />
  <c:if test="${!empty returnPage}">
    <input type="hidden" name="returnPage" value="<c:out value="${returnPage}" />" />
  </c:if>
  <%-- Form Content --%>
  <div class="dialog-header">
    <c:if test="${!empty title}">
      <h1><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h1>
    </c:if>
    <c:if test="${'true' eq sitePropertyMap['site.registrations']}">
      <p><small>New here? <a href="${ctx}/register">Create an account</a></small></p>
    </c:if>
  </div>
  <%@include file="../page_messages.jspf" %>
  <div class="grid-x grid-margin-x">
    <div class="small-12 cell">
      <label>Email
        <input name="email" type="text" placeholder="Email" required>
      </label>
      <label>Password
        <input name="password" type="password" placeholder="Password" autocomplete="off" required>
      </label>
      <p class="help-text text-right">
        <a href="${ctx}/forgot-password">Forgot password</a>
      </p>
      <p><input type="submit" class="button primary radius expanded" value="Sign In"></input></p>
      <c:if test="${!empty oAuthProvider or !empty mainSiteLoginUrl}">
        <c:choose>
          <c:when test="${!empty mainSiteLoginUrl}">
            <p><a href="<c:out value="${mainSiteLoginUrl}" />" class="button secondary radius expanded">Login with SSO</a></p>
          </c:when>
          <c:otherwise>
            <p><a href="${ctx}/" class="button secondary radius expanded">Login with <c:out value="${oAuthProvider}" /></a></p>
          </c:otherwise>
        </c:choose>
      </c:if>
      <input id="stay-logged-in" name="stayLoggedIn" value="on" type="checkbox" checked><label for="stay-logged-in">Stay logged in</label>
    </div>
  </div>
</form>