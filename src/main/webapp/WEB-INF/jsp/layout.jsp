<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="isPreviewMode" class="java.lang.String" scope="request"/>
<jsp:useBean id="headerRenderInfo" class="com.simisinc.platform.presentation.controller.HeaderRenderInfo" scope="request"/>
<jsp:useBean id="footerRenderInfo" class="com.simisinc.platform.presentation.controller.FooterRenderInfo" scope="request"/>
<jsp:useBean id="pageRenderInfo" class="com.simisinc.platform.presentation.controller.PageRenderInfo" scope="request"/>
<jsp:useBean id="systemPropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="sitePropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="themePropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="socialPropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="masterMenuTabList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="masterWebPage" class="com.simisinc.platform.domain.model.cms.WebPage" scope="request"/>
<jsp:useBean id="controllerShowMainMenu" class="java.lang.String" scope="request"/>
<jsp:useBean id="requestRegionList" class="java.util.ArrayList" scope="request"/>
<%-- Navigation --%>
<c:if test="${controllerShowMainMenu eq 'true' and not empty headerRenderInfo.name}">
  <c:choose>
    <c:when test="${fn:startsWith(pageRenderInfo.name, '/checkout')}">
      <%@ include file="layout-header-checkout.jspf" %>
    </c:when>
    <c:otherwise>
      <%@ include file="layout-header-renderer.jspf" %>
    </c:otherwise>
  </c:choose>
</c:if>
<%-- Archive Warning Banner for Admins and Content Managers --%>
<c:if test="${(userSession.hasRole('admin') || userSession.hasRole('content-manager')) && !empty masterWebPage && masterWebPage.id > 0 && !masterWebPage.enabled}">
  <div class="callout warning" style="margin-bottom: 0; border-radius: 0;">
    <h5 style="margin-bottom: 0; text-align: center;"><i class="fa fa-archive"></i> This page is archived</h5>
  </div>
</c:if>
<%-- Widget Renderer --%>
<div class="web-content">
  <c:set var="rendererClass" scope="request">platform-body</c:set>
  <%@ include file="layout-body-renderer.jspf" %>
</div>
<%-- Footer --%>
<c:if test="${(controllerShowMainMenu eq 'true' && !fn:startsWith(pageRenderInfo.name, '/admin') && pageRenderInfo.name ne '/content-editor') || pageRenderInfo.name eq '/admin/theme-properties'}">
  <%@ include file="layout-footer-renderer.jspf" %>
</c:if>
<g:compress>
  <script src="${ctx}/javascript/table-filters.js"></script>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/platform-content-lightbox.css">
  <script type="text/javascript" src="${ctx}/javascript/widgets/cms/content-image-lightbox.js"></script>
</g:compress>
