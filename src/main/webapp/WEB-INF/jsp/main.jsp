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
<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="static com.zeroio.platform.ApplicationInfo.VERSION" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="masterWebPage" class="com.simisinc.platform.domain.model.cms.WebPage" scope="request"/>
<jsp:useBean id="pageRenderInfo" class="com.simisinc.platform.presentation.controller.PageRenderInfo" scope="request"/>
<jsp:useBean id="PageBody" class="java.lang.String" scope="request"/>
<jsp:useBean id="systemPropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="sitePropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="themePropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="analyticsPropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="ecommercePropertyMap" class="java.util.HashMap" scope="request"/>
<jsp:useBean id="isPreviewMode" class="java.lang.String" scope="request"/>
<!doctype html>
<html class="no-js" lang="en" xml:lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Language" content="en">
<c:choose>
  <c:when test="${(!empty sitePropertyMap['site.header.line1'] && sitePropertyMap['site.header'] == 'true') || userSession.hasRole('admin')}">
    <c:if test="${!empty themePropertyMap['theme.utilitybar.backgroundColor']}">
      <meta name="theme-color" content="<c:out value="${themePropertyMap['theme.utilitybar.backgroundColor']}" />" media="(prefers-color-scheme: light)">
      <meta name="theme-color" content="<c:out value="${empty themePropertyMap['theme.utilitybar.dark.backgroundColor'] ? themePropertyMap['theme.utilitybar.backgroundColor'] : themePropertyMap['theme.utilitybar.dark.backgroundColor']}" />" media="(prefers-color-scheme: dark)">
    </c:if>
  </c:when>
  <c:otherwise>
    <c:if test="${!empty themePropertyMap['theme.topbar.backgroundColor']}">
      <meta name="theme-color" content="<c:out value="${themePropertyMap['theme.topbar.backgroundColor']}" />" media="(prefers-color-scheme: light)">
      <meta name="theme-color" content="<c:out value="${empty themePropertyMap['theme.topbar.dark.backgroundColor'] ? themePropertyMap['theme.topbar.backgroundColor'] : themePropertyMap['theme.topbar.dark.backgroundColor']}" />" media="(prefers-color-scheme: dark)">
    </c:if>
  </c:otherwise>
</c:choose>
  <link rel="apple-touch-icon" type="image/png" href="${systemPropertyMap['system.www.context']}/images/apple-touch-icon.png">
  <link rel="icon" type="image/png" href="${systemPropertyMap['system.www.context']}/images/favicon.png">
  <c:choose>
    <c:when test="${!empty pageRenderInfo.title}"><title><c:out value="${pageRenderInfo.title}"/> | <c:out value="${sitePropertyMap['site.name']}"/><c:if test="${!empty sitePropertyMap['site.name.keyword']}"> - <c:out value="${sitePropertyMap['site.name.keyword']}"/></c:if></title></c:when>
    <c:when test="${!empty masterWebPage.title}"><title><c:out value="${masterWebPage.title}"/> | <c:out value="${sitePropertyMap['site.name']}"/><c:if test="${!empty sitePropertyMap['site.name.keyword']}"> - <c:out value="${sitePropertyMap['site.name.keyword']}"/></c:if></title></c:when>
    <c:otherwise><title><c:out value="${sitePropertyMap['site.name']}"/><c:if test="${!empty sitePropertyMap['site.name.keyword']}"> - <c:out value="${sitePropertyMap['site.name.keyword']}"/></c:if></title></c:otherwise>
  </c:choose>
  <c:choose>
    <c:when test="${!empty pageRenderInfo.keywords}"><meta name="keywords" content="<c:out value="${pageRenderInfo.keywords}"/>"></c:when>
    <c:when test="${!empty masterWebPage.keywords}"><meta name="keywords" content="<c:out value="${masterWebPage.keywords}"/>"></c:when>
    <c:otherwise><meta name="keywords" content="<c:out value="${sitePropertyMap['site.keywords']}"/>"></c:otherwise>
  </c:choose>
  <c:choose>
    <c:when test="${!empty pageRenderInfo.description}"><meta name="description" content="<c:out value="${pageRenderInfo.description}"/>"></c:when>
    <c:when test="${!empty masterWebPage.description}"><meta name="description" content="<c:out value="${masterWebPage.description}"/>"></c:when>
    <c:otherwise><meta name="description" content="<c:out value="${sitePropertyMap['site.description']}"/>"></c:otherwise>
  </c:choose>
  <c:choose>
    <c:when test="${!empty pageRenderInfo.imageUrl && fn:startsWith(pageRenderInfo.imageUrl, '/')}">
      <meta name="og:image" content="<c:out value="${sitePropertyMap['site.url']}"/><c:out value="${pageRenderInfo.imageUrl}"/>">
    </c:when>
    <c:when test="${!empty sitePropertyMap['site.image'] && fn:startsWith(sitePropertyMap['site.image'], '/')}">
      <meta name="og:image" content="<c:out value="${sitePropertyMap['site.url']}"/><c:out value="${sitePropertyMap['site.image']}"/>">
    </c:when>
  </c:choose>
  <%-- CSS --%>
  <g:compress>
    <link rel="stylesheet" type="text/css" href="${ctx}/css/${font:fontawesome()}/css/all.min.css" />
    <link rel="stylesheet" type="text/css" href="${ctx}/css/${font:fontawesome()}/css/v4-shims.min.css" />
    <link rel="stylesheet" type="text/css" href="${ctx}/css/${font:fontawesome()}/css/v5-font-face.min.css" />
    <web:stylesheet package="foundation-sites" file="foundation.min.css" />
    <web:stylesheet package="motion-ui" file="motion-ui.min.css" />
    <link rel="stylesheet" type="text/css" href="${ctx}/css/animate-3.7.2/animate.min.css" />
    <link rel="stylesheet" type="text/css" href="${ctx}/css/foundation-datepicker-20180424/foundation-datepicker.min.css" />
    <web:stylesheet package="autocomplete" file="auto-complete.css" />
    <web:stylesheet package="swiper" file="swiper-bundle.min.css" />
    <web:stylesheets />
  </g:compress>
  <g:compress>
    <link rel="stylesheet" type="text/css" href="${ctx}/css/platform.css" />
  </g:compress>
  <c:if test="${isPreviewMode eq 'true'}">
    <g:compress>
      <link rel="stylesheet" type="text/css" href="${ctx}/css/platform/preview-hover.css" />
    </g:compress>
  </c:if>
  <c:if test="${!empty themePropertyMap}">
    <g:compress>
      <style><%-- Prevent top-bar flicker --%>
        :root {
          <c:if test="${!empty themePropertyMap['theme.body.backgroundColor']}">--theme-body-background-color:<c:out value="${themePropertyMap['theme.body.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.text.color']}">--theme-body-text-color:<c:out value="${themePropertyMap['theme.body.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.link.color']}">--theme-body-link-color:<c:out value="${themePropertyMap['theme.body.link.color']}" />;--swiper-theme-color:<c:out value="${themePropertyMap['theme.body.link.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.box.backgroundColor']}">--theme-surface-background-color:<c:out value="${themePropertyMap['theme.callout.box.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.box.text.color']}">--theme-surface-text-color:<c:out value="${themePropertyMap['theme.callout.box.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.secondary.backgroundColor']}">--theme-secondary-background-color:<c:out value="${themePropertyMap['theme.callout.secondary.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.secondary.backgroundColor']}">--theme-neutral-background-color:<c:out value="${themePropertyMap['theme.callout.secondary.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.secondary.text.color']}">--theme-secondary-text-color:<c:out value="${themePropertyMap['theme.callout.secondary.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.primary.backgroundColor']}">--theme-primary-background-color:<c:out value="${themePropertyMap['theme.button.primary.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.primary.text.color']}">--theme-primary-text-color:<c:out value="${themePropertyMap['theme.button.primary.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.success.backgroundColor']}">--theme-success-background-color:<c:out value="${themePropertyMap['theme.button.success.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.success.text.color']}">--theme-success-text-color:<c:out value="${themePropertyMap['theme.button.success.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.warning.backgroundColor']}">--theme-warning-background-color:<c:out value="${themePropertyMap['theme.button.warning.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.warning.text.color']}">--theme-warning-text-color:<c:out value="${themePropertyMap['theme.button.warning.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.alert.backgroundColor']}">--theme-alert-background-color:<c:out value="${themePropertyMap['theme.button.alert.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.button.alert.text.color']}">--theme-alert-text-color:<c:out value="${themePropertyMap['theme.button.alert.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.backgroundColor']}">--theme-topbar-background-color:<c:out value="${themePropertyMap['theme.topbar.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.color']}">--theme-topbar-text-color:<c:out value="${themePropertyMap['theme.topbar.menu.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.backgroundColor']}">--theme-footer-background-color:<c:out value="${themePropertyMap['theme.footer.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.text.color']}">--theme-footer-text-color:<c:out value="${themePropertyMap['theme.footer.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.links.color']}">--theme-footer-link-color:<c:out value="${themePropertyMap['theme.footer.links.color']}" />;--theme-footer-link-hover-color:<c:out value="${themePropertyMap['theme.footer.links.color']}" />;</c:if>
        }
        html[data-theme="dark"] {
          <c:if test="${!empty themePropertyMap['theme.body.dark.backgroundColor']}">--theme-body-background-color:<c:out value="${themePropertyMap['theme.body.dark.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.dark.text.color']}">--theme-body-text-color:<c:out value="${themePropertyMap['theme.body.dark.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.dark.link.color']}">--theme-body-link-color:<c:out value="${themePropertyMap['theme.body.dark.link.color']}" />;--swiper-theme-color:<c:out value="${themePropertyMap['theme.body.dark.link.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.box.backgroundColor']}">--theme-surface-background-color:<c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.box.text.color']}">--theme-surface-text-color:<c:out value="${themePropertyMap['theme.callout.dark.box.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.secondary.backgroundColor']}">--theme-secondary-background-color:<c:out value="${themePropertyMap['theme.callout.dark.secondary.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.secondary.backgroundColor']}">--theme-neutral-background-color:<c:out value="${themePropertyMap['theme.callout.dark.secondary.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.secondary.text.color']}">--theme-secondary-text-color:<c:out value="${themePropertyMap['theme.callout.dark.secondary.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.backgroundColor']}">--theme-topbar-background-color:<c:out value="${themePropertyMap['theme.topbar.dark.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.color']}">--theme-topbar-text-color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.dark.backgroundColor']}">--theme-footer-background-color:<c:out value="${themePropertyMap['theme.footer.dark.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.dark.text.color']}">--theme-footer-text-color:<c:out value="${themePropertyMap['theme.footer.dark.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.footer.dark.links.color']}">--theme-footer-link-color:<c:out value="${themePropertyMap['theme.footer.dark.links.color']}" />;--theme-footer-link-hover-color:<c:out value="${themePropertyMap['theme.footer.dark.links.color']}" />;</c:if>
        }
        .no-js .top-bar { display: none; }
        @media screen and (min-width: 40em) {
          .no-js .top-bar { display: block; }
          .no-js .title-bar { display: none; }
        }
        <c:if test="${!empty themePropertyMap['theme.body.text.color']}">body{color:<c:out value="${themePropertyMap['theme.body.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.backgroundColor']}">body{background-color:<c:out value="${themePropertyMap['theme.body.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.link.color']}">body a:not(.button){color:<c:out value="${themePropertyMap['theme.body.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.text.color']}">.breadcrumbs li,.breadcrumbs li:not(:last-child)::after{color:<c:out value="${themePropertyMap['theme.body.text.color']}" />}.breadcrumbs li:not(:last-child)::after{opacity:.55}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.link.color']}">.breadcrumbs a,.breadcrumbs a:hover,.breadcrumbs a:focus{color:<c:out value="${themePropertyMap['theme.body.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.backgroundColor']}">.platform-toc-container li{background-color:<c:out value="${themePropertyMap['theme.callout.box.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.secondary.text.color']}">.platform-toc-container ul.vertical.menu li a{color:<c:out value="${themePropertyMap['theme.callout.secondary.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeBackgroundColor']}">.platform-toc-container li.is-active,.platform-toc-container ul.vertical.menu li.is-active>a{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.activeBackgroundColor']}" />}.platform-toc-container .menu .is-active>a{border-left-color:<c:out value="${themePropertyMap['theme.topbar.menu.activeBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}">.platform-toc-container li:hover,.platform-toc-container ul.vertical.menu li:hover>a{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeTextColor']}">.platform-toc-container ul.vertical.menu li.is-active a,.platform-toc-container ul.vertical.menu li.is-active:hover a{color:<c:out value="${themePropertyMap['theme.topbar.menu.activeTextColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.hoverTextColor']}">.platform-toc-container ul.vertical.menu li a:hover,.platform-toc-container ul.vertical.menu li a:focus{color:<c:out value="${themePropertyMap['theme.topbar.menu.hoverTextColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.backgroundColor']}">.platform-content-container .tabs,.platform-content-container .tabs li a,.platform-content-container .tabs-content,.platform-content-container .tabs-panel{background-color:<c:out value="${themePropertyMap['theme.callout.box.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.secondary.text.color']}">.platform-content-container .tabs li a{color:<c:out value="${themePropertyMap['theme.callout.secondary.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.text.color']}">.platform-content-container .tabs-content,.platform-content-container .tabs-panel{color:<c:out value="${themePropertyMap['theme.callout.box.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeBackgroundColor']}">.platform-content-container .tabs .tabs-title.is-active a,.platform-content-container .tabs .tabs-title>a[aria-selected=true]{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.activeBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}">.platform-content-container .tabs .tabs-title>a:hover,.platform-content-container .tabs .tabs-title>a:focus{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeTextColor']}">.platform-content-container .tabs .tabs-title>a[aria-selected=true],.platform-content-container .tabs .tabs-title.is-active a{color:<c:out value="${themePropertyMap['theme.topbar.menu.activeTextColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.hoverTextColor']}">.platform-content-container .tabs .tabs-title>a:hover,.platform-content-container .tabs .tabs-title>a:focus{color:<c:out value="${themePropertyMap['theme.topbar.menu.hoverTextColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.text.color']}">.button{color:<c:out value="${themePropertyMap['theme.button.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.default.text.color']}">.button.base,.button:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert){color:<c:out value="${themePropertyMap['theme.button.default.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.primary.text.color']}">.button.primary{color:<c:out value="${themePropertyMap['theme.button.primary.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.secondary.text.color']}">.button.secondary{color:<c:out value="${themePropertyMap['theme.button.secondary.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.success.text.color']}">.button.success{color:<c:out value="${themePropertyMap['theme.button.success.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.warning.text.color']}">.button.warning{color:<c:out value="${themePropertyMap['theme.button.warning.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.alert.text.color']}">.button.alert{color:<c:out value="${themePropertyMap['theme.button.alert.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.default.backgroundColor']}">.button.base,.button:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert){background-color:<c:out value="${themePropertyMap['theme.button.default.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.default.hoverBackgroundColor']}">.button.base:hover,.button.base:focus,.button:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):hover,.button:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):focus{background-color:<c:out value="${themePropertyMap['theme.button.default.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.primary.backgroundColor']}">.button.primary{background-color:<c:out value="${themePropertyMap['theme.button.primary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.primary.hoverBackgroundColor']}">.button.primary:hover, .button.primary:focus, #platform-menu ul.menu li a.button.primary:hover{background-color:<c:out value="${themePropertyMap['theme.button.primary.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.secondary.backgroundColor']}">.button.secondary{background-color:<c:out value="${themePropertyMap['theme.button.secondary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.secondary.hoverBackgroundColor']}">.button.secondary:hover, .button.secondary:focus, #platform-menu ul.menu li a.button.secondary:hover{background-color:<c:out value="${themePropertyMap['theme.button.secondary.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.success.backgroundColor']}">.button.success{background-color:<c:out value="${themePropertyMap['theme.button.success.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.success.hoverBackgroundColor']}">.button.success:hover, .button.success:focus{background-color:<c:out value="${themePropertyMap['theme.button.success.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.warning.backgroundColor']}">.button.warning{background-color:<c:out value="${themePropertyMap['theme.button.warning.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.warning.hoverBackgroundColor']}">.button.warning:hover, .button.warning:focus{background-color:<c:out value="${themePropertyMap['theme.button.warning.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.alert.backgroundColor']}">.button.alert{background-color:<c:out value="${themePropertyMap['theme.button.alert.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.alert.hoverBackgroundColor']}">.button.alert:hover, .button.alert:focus{background-color:<c:out value="${themePropertyMap['theme.button.alert.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.backgroundColor']}">.callout{background-color:<c:out value="${themePropertyMap['theme.callout.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.text.color']}">.callout,.callout label{color:<c:out value="${themePropertyMap['theme.callout.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.primary.backgroundColor']}">.callout.primary{background-color:<c:out value="${themePropertyMap['theme.callout.primary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.primary.text.color']}">.callout.primary,.callout.primary label{color:<c:out value="${themePropertyMap['theme.callout.primary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.secondary.backgroundColor']}">.callout.secondary{background-color:<c:out value="${themePropertyMap['theme.callout.secondary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.secondary.text.color']}">.callout.secondary,.callout.secondary label{color:<c:out value="${themePropertyMap['theme.callout.secondary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.success.backgroundColor']}">.callout.success{background-color:<c:out value="${themePropertyMap['theme.callout.success.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.success.text.color']}">.callout.success,.callout.success label{color:<c:out value="${themePropertyMap['theme.callout.success.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.warning.backgroundColor']}">.callout.warning{background-color:<c:out value="${themePropertyMap['theme.callout.warning.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.warning.text.color']}">.callout.warning,.callout.warning label{color:<c:out value="${themePropertyMap['theme.callout.warning.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.alert.backgroundColor']}">.callout.alert{background-color:<c:out value="${themePropertyMap['theme.callout.alert.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.alert.text.color']}">.callout.alert,.callout.alert label{color:<c:out value="${themePropertyMap['theme.callout.alert.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.backgroundColor']}">.callout.box{background:<c:out value="${themePropertyMap['theme.callout.box.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.text.color']}">.callout.box,.callout.box label{color:<c:out value="${themePropertyMap['theme.callout.box.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.border.color']}">ul.pagination li.page,ul.pagination li.current{border-color:<c:out value="${themePropertyMap['theme.pagination.border.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.link.color']}">
          ul.pagination li.page a,ul.pagination li.pagination-previous a,ul.pagination li.pagination-next a{color:<c:out value="${themePropertyMap['theme.pagination.link.color']}" />}
          ul.pagination li.page:hover{border-color:<c:out value="${themePropertyMap['theme.pagination.link.color']}" />}
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.current.backgroundColor']}">
          ul.pagination li.current{background-color:<c:out value="${themePropertyMap['theme.pagination.current.backgroundColor']}" />;border-color:<c:out value="${themePropertyMap['theme.pagination.current.backgroundColor']}" />}
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.current.text.color']}">ul.pagination li.current{color:<c:out value="${themePropertyMap['theme.pagination.current.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.backgroundColor']}">.label:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert){background-color:<c:out value="${themePropertyMap['theme.label.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.text.color']}">.label:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert){color:<c:out value="${themePropertyMap['theme.label.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.primary.backgroundColor']}">.label.primary{background-color:<c:out value="${themePropertyMap['theme.label.primary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.primary.text.color']}">.label.primary{color:<c:out value="${themePropertyMap['theme.label.primary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.secondary.backgroundColor']}">.label.secondary{background-color:<c:out value="${themePropertyMap['theme.label.secondary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.secondary.text.color']}">.label.secondary{color:<c:out value="${themePropertyMap['theme.label.secondary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.success.backgroundColor']}">.label.success{background-color:<c:out value="${themePropertyMap['theme.label.success.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.success.text.color']}">.label.success{color:<c:out value="${themePropertyMap['theme.label.success.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.warning.backgroundColor']}">.label.warning{background-color:<c:out value="${themePropertyMap['theme.label.warning.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.warning.text.color']}">.label.warning{color:<c:out value="${themePropertyMap['theme.label.warning.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.alert.backgroundColor']}">.label.alert{background-color:<c:out value="${themePropertyMap['theme.label.alert.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.label.alert.text.color']}">.label.alert{color:<c:out value="${themePropertyMap['theme.label.alert.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.backgroundColor']}">
          .badge:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):not(.new):not(.updated){background-color:<c:out value="${themePropertyMap['theme.badge.backgroundColor']}" />}
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.text.color']}">
          .badge:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):not(.new):not(.updated){color:<c:out value="${themePropertyMap['theme.badge.text.color']}" />}
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.primary.backgroundColor']}">.badge.primary{background-color:<c:out value="${themePropertyMap['theme.badge.primary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.primary.text.color']}">.badge.primary{color:<c:out value="${themePropertyMap['theme.badge.primary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.secondary.backgroundColor']}">.badge.secondary{background-color:<c:out value="${themePropertyMap['theme.badge.secondary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.secondary.text.color']}">.badge.secondary{color:<c:out value="${themePropertyMap['theme.badge.secondary.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.success.backgroundColor']}">.badge.success{background-color:<c:out value="${themePropertyMap['theme.badge.success.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.success.text.color']}">.badge.success{color:<c:out value="${themePropertyMap['theme.badge.success.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.warning.backgroundColor']}">.badge.warning{background-color:<c:out value="${themePropertyMap['theme.badge.warning.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.warning.text.color']}">.badge.warning{color:<c:out value="${themePropertyMap['theme.badge.warning.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.alert.backgroundColor']}">.badge.alert{background-color:<c:out value="${themePropertyMap['theme.badge.alert.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.alert.text.color']}">.badge.alert{color:<c:out value="${themePropertyMap['theme.badge.alert.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.backgroundColor']}">.progress{background-color:<c:out value="${themePropertyMap['theme.progress.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.text.color']}">.progress .progress-meter,.progress .progress-meter .progress-meter-text{color:<c:out value="${themePropertyMap['theme.progress.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.backgroundColor']}">.progress:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert) .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.primary.backgroundColor']}">.progress.primary .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.primary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.secondary.backgroundColor']}">.progress.secondary .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.secondary.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.success.backgroundColor']}">.progress.success .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.success.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.warning.backgroundColor']}">.progress.warning .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.warning.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.meter.alert.backgroundColor']}">.progress.alert .progress-meter{background-color:<c:out value="${themePropertyMap['theme.progress.meter.alert.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.footer.backgroundColor']}">.platform-footer{background-color:<c:out value="${themePropertyMap['theme.footer.backgroundColor']}" />}.platform-footer .fa-inverse{color:<c:out value="${themePropertyMap['theme.footer.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.footer.text.color']}">.platform-footer,.platform-footer p{color:<c:out value="${themePropertyMap['theme.footer.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.text.color']}">#platform-menu .utility-bar{color:<c:out value="${themePropertyMap['theme.utilitybar.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.link.color']}">#platform-menu .utility-bar a, #platform-menu .utility-bar button.button i.fa{color:<c:out value="${themePropertyMap['theme.utilitybar.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.backgroundColor']}">#platform-menu .utility-bar{background-color:<c:out value="${themePropertyMap['theme.utilitybar.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.text.color']}">#platform-menu, #platform-menu .menu-text, #platform-menu .menu-text a,#platform-menu .menu-text a:hover{color:<c:out value="${themePropertyMap['theme.topbar.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.backgroundColor']}">#platform-menu,#platform-small-menu,#platform-small-menu .title-bar,#platform-small-toggle-menu .drilldown a{background-color:<c:out value="${themePropertyMap['theme.topbar.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.backgroundColor']}">.callout.header{background-color:<c:out value="${themePropertyMap['theme.topbar.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.color']}">#platform-menu ul.menu li a,#platform-small-menu ul.menu li a,#platform-small-menu .title-bar-title{color:<c:out value="${themePropertyMap['theme.topbar.menu.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.color']}">.callout.header, #platform-menu button.button i.fa{color:<c:out value="${themePropertyMap['theme.topbar.menu.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.arrow.color']}">.dropdown.menu>li.is-dropdown-submenu-parent>a::after{border-color:<c:out value="${themePropertyMap['theme.topbar.menu.arrow.color']}" /> transparent transparent}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}">#platform-menu ul.menu li a:hover,#platform-menu .is-active{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.hoverTextColor']}">#platform-menu ul.menu li > a:hover,#platform-menu ul.menu li.is-active > a,#platform-menu .is-active .is-dropdown-submenu-item a:hover{color:<c:out value="${themePropertyMap['theme.topbar.menu.hoverTextColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.hoverTextColor']}">#platform-menu button.button i.fa:hover{color:<c:out value="${themePropertyMap['theme.topbar.menu.hoverTextColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.dropdown.backgroundColor']}">#platform-menu ul.is-dropdown-submenu li.is-dropdown-submenu-item{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.dropdown.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.dropdown.text.color']}">#platform-menu ul.is-dropdown-submenu li.is-dropdown-submenu-item a{color:<c:out value="${themePropertyMap['theme.topbar.menu.dropdown.text.color']}" />;}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeBackgroundColor']}">#platform-menu ul.menu .active > a{background-color:<c:out value="${themePropertyMap['theme.topbar.menu.activeBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeTextColor']}">#platform-menu ul.menu .active > a{color:<c:out value="${themePropertyMap['theme.topbar.menu.activeTextColor']}" />}</c:if>
        .modern-header {
          <c:if test="${!empty themePropertyMap['theme.topbar.text.color']}">--header-text:<c:out value="${themePropertyMap['theme.topbar.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.backgroundColor']}">--header-bg:<c:out value="${themePropertyMap['theme.topbar.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.color']}">--nav-link-color:<c:out value="${themePropertyMap['theme.topbar.menu.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.arrow.color']}">--nav-arrow-color:<c:out value="${themePropertyMap['theme.topbar.menu.arrow.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}">--nav-hover-bg:<c:out value="${themePropertyMap['theme.topbar.menu.text.hoverBackgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.hoverTextColor']}">--nav-hover-text:<c:out value="${themePropertyMap['theme.topbar.menu.hoverTextColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.dropdown.backgroundColor']}">--nav-dropdown-bg:<c:out value="${themePropertyMap['theme.topbar.menu.dropdown.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.dropdown.text.color']}">--nav-dropdown-text:<c:out value="${themePropertyMap['theme.topbar.menu.dropdown.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeBackgroundColor']}">--nav-active-bg:<c:out value="${themePropertyMap['theme.topbar.menu.activeBackgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.menu.activeTextColor']}">--nav-active-text:<c:out value="${themePropertyMap['theme.topbar.menu.activeTextColor']}" />;</c:if>
        }
        <c:if test="${!empty themePropertyMap['theme.footer.links.color']}">.platform-footer a{color:<c:out value="${themePropertyMap['theme.footer.links.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.dark.backgroundColor']}">html[data-theme="dark"] body{background-color:<c:out value="${themePropertyMap['theme.body.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.dark.text.color']}">html[data-theme="dark"] body,html[data-theme="dark"] .breadcrumbs li,html[data-theme="dark"] .breadcrumbs li:not(:last-child)::after{color:<c:out value="${themePropertyMap['theme.body.dark.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.dark.link.color']}">html[data-theme="dark"] body a:not(.button),html[data-theme="dark"] .breadcrumbs a,html[data-theme="dark"] .breadcrumbs a:hover,html[data-theme="dark"] .breadcrumbs a:focus{color:<c:out value="${themePropertyMap['theme.body.dark.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.dark.backgroundColor']}">html[data-theme="dark"] #platform-menu .utility-bar{background-color:<c:out value="${themePropertyMap['theme.utilitybar.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.dark.text.color']}">html[data-theme="dark"] #platform-menu .utility-bar{color:<c:out value="${themePropertyMap['theme.utilitybar.dark.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.utilitybar.dark.link.color']}">html[data-theme="dark"] #platform-menu .utility-bar a,html[data-theme="dark"] #platform-menu .utility-bar button.button i.fa{color:<c:out value="${themePropertyMap['theme.utilitybar.dark.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.backgroundColor']}">html[data-theme="dark"] .callout:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert){background-color:<c:out value="${themePropertyMap['theme.callout.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.text.color']}">html[data-theme="dark"] .callout:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert),html[data-theme="dark"] .callout:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert) label{color:<c:out value="${themePropertyMap['theme.callout.dark.text.color']}" />}</c:if>
        <c:forEach items="${fn:split('primary,secondary,success,warning,alert,box', ',')}" var="themeCalloutVariant">
          <c:set var="themeDarkCalloutBackground" value="${themePropertyMap['theme.callout.dark.'.concat(themeCalloutVariant).concat('.backgroundColor')]}" />
          <c:set var="themeDarkCalloutText" value="${themePropertyMap['theme.callout.dark.'.concat(themeCalloutVariant).concat('.text.color')]}" />
          <c:if test="${!empty themeDarkCalloutBackground}">html[data-theme="dark"] .callout.${themeCalloutVariant}{background:<c:out value="${themeDarkCalloutBackground}" />}</c:if>
          <c:if test="${!empty themeDarkCalloutText}">html[data-theme="dark"] .callout.${themeCalloutVariant},html[data-theme="dark"] .callout.${themeCalloutVariant} label{color:<c:out value="${themeDarkCalloutText}" />}</c:if>
        </c:forEach>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.backgroundColor']}">html[data-theme="dark"] .platform-toc-container li:not(.is-active),html[data-theme="dark"] .platform-content-container .tabs,html[data-theme="dark"] .platform-content-container .tabs .tabs-title:not(.is-active)>a[aria-selected=false],html[data-theme="dark"] .platform-content-container .tabs-content,html[data-theme="dark"] .platform-content-container .tabs-panel{background-color:<c:out value="${themePropertyMap['theme.topbar.dark.backgroundColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.color']}">html[data-theme="dark"] .platform-toc-container ul.vertical.menu li:not(.is-active) a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title:not(.is-active)>a[aria-selected=false],html[data-theme="dark"] .platform-content-container .tabs-content,html[data-theme="dark"] .platform-content-container .tabs-panel{color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.color']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.activeBackgroundColor']}">html[data-theme="dark"] .platform-toc-container li.is-active,html[data-theme="dark"] .platform-toc-container ul.vertical.menu li.is-active>a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title.is-active a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a[aria-selected=true]{background-color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.activeBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.hoverBackgroundColor']}">html[data-theme="dark"] .platform-toc-container li:hover,html[data-theme="dark"] .platform-toc-container ul.vertical.menu li:hover>a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a:hover,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a:focus{background-color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.hoverBackgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.activeTextColor']}">html[data-theme="dark"] .platform-toc-container ul.vertical.menu li.is-active a,html[data-theme="dark"] .platform-toc-container ul.vertical.menu li.is-active:hover a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title.is-active a,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a[aria-selected=true]{color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.activeTextColor']}" /> !important}</c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}">html[data-theme="dark"] .platform-toc-container ul.vertical.menu li a:hover,html[data-theme="dark"] .platform-toc-container ul.vertical.menu li a:focus,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a:hover,html[data-theme="dark"] .platform-content-container .tabs .tabs-title>a:focus{color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}" /> !important}</c:if>
        html[data-theme="dark"] .modern-header {
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.text.color']}">--header-text:<c:out value="${themePropertyMap['theme.topbar.dark.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.backgroundColor']}">--header-bg:<c:out value="${themePropertyMap['theme.topbar.dark.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.color']}">--nav-link-color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.arrow.color']}">--nav-arrow-color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.arrow.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.hoverBackgroundColor']}">--nav-hover-bg:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.hoverBackgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}">--nav-hover-text:<c:out value="${themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.dropdown.backgroundColor']}">--nav-dropdown-bg:<c:out value="${themePropertyMap['theme.topbar.dark.menu.dropdown.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.dropdown.text.color']}">--nav-dropdown-text:<c:out value="${themePropertyMap['theme.topbar.dark.menu.dropdown.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.activeBackgroundColor']}">--nav-active-bg:<c:out value="${themePropertyMap['theme.topbar.dark.menu.activeBackgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.activeTextColor']}">--nav-active-text:<c:out value="${themePropertyMap['theme.topbar.dark.menu.activeTextColor']}" />;</c:if>
        }
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.text.color']}">
          html[data-theme="dark"] .modern-header a.nav-link,
          html[data-theme="dark"] .modern-header a.header-btn:not(.primary) {
            color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.text.color']}" />;
          }
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}">
          html[data-theme="dark"] .modern-header a.nav-link:hover,
          html[data-theme="dark"] .modern-header a.nav-link:focus,
          html[data-theme="dark"] .modern-header a.header-btn:not(.primary):hover,
          html[data-theme="dark"] .modern-header a.header-btn:not(.primary):focus {
            color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.hoverTextColor']}" />;
          }
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.activeTextColor']}">
          html[data-theme="dark"] .modern-header a.nav-link.active,
          html[data-theme="dark"] .modern-header .dropdown-item.active {
            color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.activeTextColor']}" />;
          }
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.topbar.dark.menu.dropdown.text.color']}">
          html[data-theme="dark"] .modern-header a.dropdown-item {
            color:<c:out value="${themePropertyMap['theme.topbar.dark.menu.dropdown.text.color']}" />;
          }
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.backgroundColor']}">html[data-theme="dark"] table,html[data-theme="dark"] table thead,html[data-theme="dark"] table tbody,html[data-theme="dark"] table tr,html[data-theme="dark"] table th,html[data-theme="dark"] table td{background-color:<c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.text.color']}">html[data-theme="dark"] table,html[data-theme="dark"] table thead,html[data-theme="dark"] table tbody,html[data-theme="dark"] table tr,html[data-theme="dark"] table th,html[data-theme="dark"] table td{color:<c:out value="${themePropertyMap['theme.callout.dark.box.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.dark.border.color']}">html[data-theme="dark"] ul.pagination li.page,html[data-theme="dark"] ul.pagination li.current{border-color:<c:out value="${themePropertyMap['theme.pagination.dark.border.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.dark.link.color']}">html[data-theme="dark"] ul.pagination li.page a,html[data-theme="dark"] ul.pagination li.pagination-previous a,html[data-theme="dark"] ul.pagination li.pagination-next a{color:<c:out value="${themePropertyMap['theme.pagination.dark.link.color']}" />}html[data-theme="dark"] ul.pagination li.page:hover{border-color:<c:out value="${themePropertyMap['theme.pagination.dark.link.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.dark.current.backgroundColor']}">html[data-theme="dark"] ul.pagination li.current{background-color:<c:out value="${themePropertyMap['theme.pagination.dark.current.backgroundColor']}" />;border-color:<c:out value="${themePropertyMap['theme.pagination.dark.current.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.pagination.dark.current.text.color']}">html[data-theme="dark"] ul.pagination li.current{color:<c:out value="${themePropertyMap['theme.pagination.dark.current.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.dark.backgroundColor']}">html[data-theme="dark"] .badge:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):not(.new):not(.updated){background-color:<c:out value="${themePropertyMap['theme.badge.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.badge.dark.text.color']}">html[data-theme="dark"] .badge:not(.primary):not(.secondary):not(.success):not(.warning):not(.alert):not(.new):not(.updated){color:<c:out value="${themePropertyMap['theme.badge.dark.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.dark.backgroundColor']}">html[data-theme="dark"] .progress{background-color:<c:out value="${themePropertyMap['theme.progress.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.progress.dark.text.color']}">html[data-theme="dark"] .progress .progress-meter,html[data-theme="dark"] .progress .progress-meter .progress-meter-text{color:<c:out value="${themePropertyMap['theme.progress.dark.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.footer.dark.backgroundColor']}">html[data-theme="dark"] .platform-footer{background-color:<c:out value="${themePropertyMap['theme.footer.dark.backgroundColor']}" />}html[data-theme="dark"] .platform-footer .fa-inverse{color:<c:out value="${themePropertyMap['theme.footer.dark.backgroundColor']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.footer.dark.text.color']}">html[data-theme="dark"] .platform-footer,html[data-theme="dark"] .platform-footer p{color:<c:out value="${themePropertyMap['theme.footer.dark.text.color']}" />}</c:if>
        <c:if test="${!empty themePropertyMap['theme.footer.dark.links.color']}">html[data-theme="dark"] .platform-footer a{color:<c:out value="${themePropertyMap['theme.footer.dark.links.color']}" />}</c:if>
        #site-newsletter-overlay, #site-promo-overlay {
          position: fixed;
          bottom: 0;
          right: 0;
          padding: 32px 30px 70px 30px;
          z-index: 10;
          color: <c:out value="${sitePropertyMap['site.newsletter.color']}" />;
          background-color: <c:out value="${sitePropertyMap['site.newsletter.backgroundColor']}" />;
          border: 1px solid #dbdbdb;
        }
        #site-newsletter-overlay h4, #site-newsletter-overlay p, #site-promo-overlay h4, #site-promo-overlay p {
          color: <c:out value="${sitePropertyMap['site.newsletter.color']}" />;
          font-weight: bolder;
        }
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.backgroundColor']}">
          html[data-theme="dark"] #site-newsletter-overlay, html[data-theme="dark"] #site-promo-overlay {
            background-color: <c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />;
            border-color: color-mix(in srgb, currentColor 20%, transparent);
          }
          html[data-theme="dark"] #site-newsletter-overlay input, html[data-theme="dark"] #site-promo-overlay input {
            background-color: <c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />;
          }
        </c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.text.color']}">
          html[data-theme="dark"] #site-newsletter-overlay,
          html[data-theme="dark"] #site-newsletter-overlay h4,
          html[data-theme="dark"] #site-newsletter-overlay p,
          html[data-theme="dark"] #site-newsletter-overlay input,
          html[data-theme="dark"] #site-newsletter-overlay .close-button,
          html[data-theme="dark"] #site-promo-overlay,
          html[data-theme="dark"] #site-promo-overlay h4,
          html[data-theme="dark"] #site-promo-overlay p,
          html[data-theme="dark"] #site-promo-overlay input,
          html[data-theme="dark"] #site-promo-overlay .close-button {
            color: <c:out value="${themePropertyMap['theme.callout.dark.box.text.color']}" />;
          }
        </c:if>
        #site-newsletter-overlay {
          display: none;
        }
      </style>
    </g:compress>
  </c:if>
  <%-- Page Children Overlay Widget --%>
  <c:if test="${userSession.loggedIn && isPreviewMode ne 'true' && sitePropertyMap['site.pageChildren.overlay.enabled'] eq 'true' && !fn:startsWith(pageRenderInfo.name, '/admin') && !fn:startsWith(pageRenderInfo.name, '/content-editor')}">
      <script>
        (function() {
          try {
            if (sessionStorage.getItem('cms-page-navigation-restore') === window.location.pathname + window.location.search) {
              document.documentElement.classList.add('children-pages-panel-restoring');
            }
          } catch (error) {
          }
        })();
      </script>
      <g:compress>
          <link rel="stylesheet" type="text/css" href="${ctx}/css/page-children-overlay-widget.css" />
      </g:compress>
  </c:if>
  <%-- Global and Page specific styles must be served last --%>
  <c:if test="${!empty includeGlobalStylesheet}">
    <link rel="stylesheet" type="text/css" href="${ctx}/css/custom/stylesheet.css?v=${includeGlobalStylesheetLastModified}" />
  </c:if>
  <c:if test="${!empty includeStylesheet}">
    <link rel="stylesheet" type="text/css" href="${ctx}/css/custom/stylesheet${includeStylesheet}.css?v=${includeStylesheetLastModified}" />
  </c:if>
  <c:if test="${!empty previewCss}">
    <style><c:out value="${previewCss}" escapeXml="false" /></style>
  </c:if>
  <c:if test="${!empty pageCollection}">
    <style>
        <c:choose>
          <c:when test="${!empty pageCollectionCategory && !empty pageCollectionCategory.headerBgColor && !empty pageCollectionCategory.headerTextColor}">
            .item-menu.menu-bar,.item-menu.title-bar{background-color:<c:out value="${pageCollectionCategory.headerBgColor}" />}
            .item-menu.menu-bar, .item-menu.menu-bar .menu-text, .item-menu.menu-bar .collection-name, .item-menu.menu-bar i {color:<c:out value="${pageCollectionCategory.headerTextColor}" />}
          </c:when>
          <c:when test="${!empty pageCollection.headerBgColor && !empty pageCollection.headerTextColor}">
            .item-menu.menu-bar,.item-menu.title-bar{background-color:<c:out value="${pageCollection.headerBgColor}" />}
            .item-menu.menu-bar, .item-menu.menu-bar .menu-text, .item-menu.menu-bar .collection-name, .item-menu.menu-bar i {color:<c:out value="${pageCollection.headerTextColor}" />}
          </c:when>
        </c:choose>
        <c:if test="${!empty pageCollection.menuTextColor}">.item-menu.menu-bar div > ul > li > a {color:<c:out value="${pageCollection.menuTextColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuBgColor}">.item-menu.menu-bar div > ul > li > a {background-color:<c:out value="${pageCollection.menuBgColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuBorderColor}">.item-menu.menu-bar div > ul > li > a {border:1px solid <c:out value="${pageCollection.menuBorderColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuActiveTextColor}">.item-menu.menu-bar div > ul > li.is-selected > a {color:<c:out value="${pageCollection.menuActiveTextColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuActiveBgColor}">.item-menu.menu-bar div > ul > li.is-selected > a {background-color:<c:out value="${pageCollection.menuActiveBgColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuActiveBorderColor}">.item-menu.menu-bar div > ul > li.is-selected > a {border:1px solid <c:out value="${pageCollection.menuActiveBorderColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuHoverTextColor}">.item-menu.menu-bar div > ul > li > a:hover, .item-menu.menu-bar .dropdown.menu > li.is-active > a {color:<c:out value="${pageCollection.menuHoverTextColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuHoverBgColor}">.item-menu.menu-bar div > ul > li > a:hover, .item-menu.menu-bar .dropdown.menu > li.is-active > a {background-color:<c:out value="${pageCollection.menuHoverBgColor}" />}</c:if>
        <c:if test="${!empty pageCollection.menuHoverBorderColor}">.item-menu.menu-bar div > ul > li > a:hover, .item-menu.menu-bar .dropdown.menu > li.is-active > a {border:1px solid <c:out value="${pageCollection.menuHoverBorderColor}" />}</c:if>
    </style>
  </c:if>
  <%-- Javascript before content--%>
  <script>
    window.CMS_APP_VERSION = "${VERSION}";
    window.CMS_FORM_TOKEN = "${userSession.formToken}";
    window.CMS_FONT_AWESOME_CSS_PATH = "${font:fontawesome()}";
  </script>
  <c:if test="${!fn:startsWith(pageRenderInfo.name, '/admin') && !fn:startsWith(pageRenderInfo.name, '/content-editor')}">
    <c:if test="${!empty analyticsPropertyMap['analytics.google.tagmanager'] && fn:startsWith(analyticsPropertyMap['analytics.google.tagmanager'], 'GTM-')}">
      <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
      new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      })(window,document,'script','dataLayer','${js:escape(analyticsPropertyMap['analytics.google.tagmanager'])}');</script>
    </c:if>
  </c:if>
  <g:compress>
    <web:script package="jquery" file="jquery.min.js" />
    <web:script package="foundation-datepicker" file="foundation-datepicker.min.js" />
    <web:script package="autocomplete" file="auto-complete.js" />
    <web:script package="js-cookie" file="js.cookie.min.js" />
    <web:script package="swiper" file="swiper-bundle.min.js" />
  </g:compress>
  <web:scripts />
</head>
<body<c:if test="${pageRenderInfo.name eq '/'}"> id="body-home"</c:if><c:if test="${!empty pageRenderInfo.cssClass}"> class="<c:out value="${pageRenderInfo.cssClass}" />"</c:if>>
  <%-- Use Google Analytics --%>
  <c:if test="${!fn:startsWith(pageRenderInfo.name, '/content-editor')}">
    <c:if test="${!empty analyticsPropertyMap['analytics.google.tagmanager'] && fn:startsWith(analyticsPropertyMap['analytics.google.tagmanager'], 'GTM-')}">
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${js:escape(analyticsPropertyMap['analytics.google.tagmanager'])}"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    </c:if>
  </c:if>
  <%-- Render the page --%>
  <jsp:include page="${PageBody}" flush="true"/>
  <c:if test="${userSession.loggedIn && isPreviewMode ne 'true' && sitePropertyMap['site.pageChildren.overlay.enabled'] eq 'true' && !fn:startsWith(pageRenderInfo.name, '/admin') && !fn:startsWith(pageRenderInfo.name, '/content-editor')}">
    <%@ include file="/WEB-INF/jsp/cms/page-children-overlay-widget.jsp" %>
  </c:if>
  <%-- Site Confirmation Modal --%>
  <c:if test="${!empty sitePropertyMap['site.confirmation'] && sitePropertyMap['site.confirmation'] eq 'true'}">
    <div id="site-confirmation" class="reveal full" data-reveal data-close-on-esc="false" data-close-on-click="false" data-animation-out="fade-out fast">
      <div style="position:absolute; top: 50%; left: 50%; transform: translateY(-50%) translateX(-50%)">
        <div class="modal-prompt">
          <p>
            <c:choose>
              <c:when test="${!empty sitePropertyMap['site.logo']}">
                <img alt="Logo" style="max-width: 75%" src="<c:out value="${sitePropertyMap['site.logo']}"/>" />
              </c:when>
              <c:otherwise>
                <c:out value="${sitePropertyMap['site.name']}"/>
              </c:otherwise>
            </c:choose>
          </p>
          <p style="white-space: nowrap">
            <c:if test="${!empty sitePropertyMap['site.confirmation.line1']}">
              <c:out value="${sitePropertyMap['site.confirmation.line1']}" />
            </c:if>
            <c:if test="${!empty sitePropertyMap['site.confirmation.line2']}">
              <br /><c:out value="${sitePropertyMap['site.confirmation.line2']}" />
            </c:if>
          </p>
          <p>
            <button id="site-confirmation-yes" class="button secondary">Yes</button>
            <span style="display:inline-block; vertical-align: middle; height:40px;">or</span>
            <button id="site-confirmation-no" class="button secondary">No</button>
          </p>
        </div>
      </div>
    </div>
  </c:if>
  <%-- Site Newsletter / Promo Overlay --%>
  <c:choose>
    <c:when test="${!empty requestPricingRule.promoCode}">
      <div id="site-promo-overlay" class="animated slideInUp faster delay-1s hide-for-print">
        <button id="site-promo-close-button" class="close-button" type="button">
          <span><i class="${font:fal()} fa-circle-xmark"></i></span>
        </button>
        <h4>Thanks for visiting!</h4>
        <p>We've added a promo code for use on your next purchase</p>
      </div>
    </c:when>
    <c:when test="${!empty requestOverlayHeadline}">
      <div id="site-newsletter-overlay" class="animated slideInUp faster delay-3s hide-for-print">
        <button id="site-newsletter-close-button" class="close-button" type="button">
          <span><i class="${font:fal()} fa-circle-xmark"></i></span>
        </button>
        <h4><c:out value="${requestOverlayHeadline}" /></h4>
        <p><c:out value="${requestOverlayMessage}" /></p>
          <%-- Form Content --%>
        <form method="get" onsubmit="return platformNewsletterOverlaySignUp()">
          <div class="input-group">
            <input class="input-group-field" type="text" id="platformOverlayEmail" name="email" placeholder="name@example.com" required>
            <div class="input-group-button">
              <button type="submit" class="button small">Sign Up</button>
            </div>
          </div>
          <p class="help-text" id="platformOverlayEmailHelpText"></p>
        </form>
      </div>
    </c:when>
  </c:choose>
  <%-- Sticky Footer Links --%>
  <c:if test="${!empty footerStickyLinks && !fn:startsWith(pageRenderInfo.name, '/admin') && !fn:startsWith(pageRenderInfo.name, '/content-editor')}">
    <style>
      #site-sticky-footer {
        position: fixed;
        bottom: 1.25rem;
        left: 50%;
        z-index: 10;
        display: flex;
        align-items: center;
        gap: .375rem;
        width: max-content;
        max-width: calc(100% - 2rem);
        padding: .5rem;
        color: var(--theme-body-text-color, CanvasText);
        background: var(--theme-surface-background-color, Canvas);
        background: color-mix(in srgb, var(--theme-surface-background-color, Canvas) 92%, transparent);
        border: 1px solid color-mix(in srgb, var(--theme-body-text-color, CanvasText) 16%, transparent);
        border-radius: 999px;
        box-shadow: 0 .75rem 2rem color-mix(in srgb, var(--theme-body-text-color, CanvasText) 24%, transparent);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        transform: translateX(-50%);
        transition: opacity .2s ease, transform .2s ease;
        animation: site-sticky-footer-enter .35s ease-out both;
      }
      .site-sticky-footer-links {
        display: flex;
        min-width: 0;
        gap: .375rem;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .site-sticky-footer-links::-webkit-scrollbar {
        display: none;
      }
      #site-sticky-footer.site-sticky-footer-dismissed {
        opacity: 0;
        pointer-events: none;
        transform: translate(-50%, calc(100% + 2rem));
        animation: none;
      }
      .site-sticky-footer-button {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        min-height: 2.5rem;
        margin: 0;
        padding: .65rem 1rem;
        border-radius: 999px;
        white-space: nowrap;
      }
      .site-sticky-footer-close {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        width: 2.5rem;
        height: 2.5rem;
        padding: 0;
        color: var(--theme-body-text-color, CanvasText);
        background: transparent;
        border: 0;
        border-radius: 50%;
        cursor: pointer;
        opacity: .65;
      }
      .site-sticky-footer-close:hover,
      .site-sticky-footer-close:focus {
        color: var(--theme-body-text-color, CanvasText);
        background: color-mix(in srgb, var(--theme-body-text-color, CanvasText) 10%, transparent);
        opacity: 1;
      }
      @keyframes site-sticky-footer-enter {
        from {
          opacity: 0;
          transform: translate(-50%, calc(100% + 2rem));
        }
        to {
          opacity: 1;
          transform: translateX(-50%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        #site-sticky-footer {
          animation: none;
          transition: none;
        }
      }
    </style>
    <nav id="site-sticky-footer" class="hide-for-print" aria-label="Featured pages">
      <div class="site-sticky-footer-links">
        <c:forEach items="${footerStickyLinks.entries}" var="link">
          <c:choose>
            <c:when test="${fn:startsWith(pageRenderInfo.name, link.link)}">

            </c:when>
            <c:when test="${fn:startsWith(link.link, 'http://') || fn:startsWith(link.link, 'https://')}">
              <a class="button secondary site-sticky-footer-button" href="<c:out value="${link.link}"/>" target="_blank" rel="noopener noreferrer"><c:out value="${link.name}"/></a>
            </c:when>
            <c:otherwise>
              <a class="button secondary site-sticky-footer-button" href="<c:out value="${ctx}${link.link}"/>"><c:out value="${link.name}"/></a>
            </c:otherwise>
          </c:choose>
        </c:forEach>
      </div>
      <button id="site-sticky-footer-close" class="site-sticky-footer-close" type="button" aria-label="Dismiss featured pages">
        <i class="${font:fas()} fa-xmark" aria-hidden="true"></i>
      </button>
    </nav>
    <script>
      (function () {
        var footer = document.getElementById('site-sticky-footer');
        var storageKey = 'site-sticky-footer-dismissed';
        var dismissed = false;
        try {
          dismissed = window.sessionStorage.getItem(storageKey) === 'true';
        } catch (error) {
          console.warn('Unable to restore the sticky footer toolbar state.', error);
        }
        if (!footer.querySelector('.site-sticky-footer-button') || dismissed) {
          footer.remove();
          return;
        }
        document.getElementById('site-sticky-footer-close').addEventListener('click', function () {
          try {
            window.sessionStorage.setItem(storageKey, 'true');
          } catch (error) {
            console.warn('Unable to save the sticky footer toolbar state.', error);
          }
          footer.querySelectorAll('a, button').forEach(function (element) {
            element.setAttribute('tabindex', '-1');
          });
          footer.setAttribute('aria-hidden', 'true');
          footer.classList.add('site-sticky-footer-dismissed');
          window.setTimeout(function () {
            footer.remove();
          }, 250);
        });
      }());
    </script>
  </c:if>

  <%-- Javascript after content--%>
  <script>
    var mainToken = '${userSession.formToken}';
  </script>
  <c:if test="${isPreviewMode eq 'true'}">
    <g:compress>
      <script src="${ctx}/javascript/widgets/editor/iframe-hover-bridge.js"></script>
    </g:compress>
  </c:if>
  <g:compress>
    <web:script package="what-input" file="what-input.min.js" />
    <web:script package="foundation-sites" file="foundation.min.js" />
    <script src="${ctx}/javascript/cms-panel-component.js"></script>
    <script>
      (function() {
        var header = document.querySelector('[data-header-modern]') || document.getElementById('platform-menu');

        function updateStickyHeaderOffset() {
          var isStickyHeader = header && header.dataset.headerSticky !== 'false';
          var headerHeight = isStickyHeader ? header.getBoundingClientRect().height : 0;
          var bodyFontSize = parseFloat(window.getComputedStyle(document.body).fontSize) || 16;
          var marginTop = headerHeight / bodyFontSize;

          document.querySelectorAll('.web-content [data-sticky]').forEach(function(element) {
            element.dataset.marginTop = String(marginTop);
            var plugin = window.jQuery && window.jQuery(element).data('zfPlugin');
            if (plugin && plugin.options) {
              plugin.options.marginTop = marginTop;
              if (plugin.isStuck) {
                element.style.marginTop = marginTop + 'em';
              }
              window.jQuery(element).triggerHandler('resizeme.zf.trigger');
            }
          });
        }

        updateStickyHeaderOffset();
        $(document).foundation();

        if (header && typeof ResizeObserver !== 'undefined') {
          var observer = new ResizeObserver(updateStickyHeaderOffset);
          observer.observe(header);
        }
        window.addEventListener('resize', updateStickyHeaderOffset);
      }());

      <%-- Site Promo Overlay Close Button --%>
      <%--
      $('.card-profile-stats-more-link').click(function(e){
        e.preventDefault();
        if ( $(".card-profile-stats-more-content").is(':hidden') ) {
          $('.card-profile-stats-more-link').find('i').removeClass('fa-angle-down').addClass('fa-angle-up');
        } else {
          $('.card-profile-stats-more-link').find('i').removeClass('fa-angle-up').addClass('fa-angle-down');
        }
        $(this).next('.card-profile-stats-more-content').slideToggle();
      });
      --%>
      <c:if test="${!empty sitePropertyMap['site.confirmation'] && sitePropertyMap['site.confirmation'] eq 'true'}">
        var siteConfirmationCookie = 'site-confirmation';
        var foundSiteConfirmation = Cookies.get(siteConfirmationCookie);
        if (foundSiteConfirmation !== undefined) {
          Cookies.set(siteConfirmationCookie, 'valid', { expires: 30 });
        } else {
          var siteConfirmation = $('#site-confirmation');
          siteConfirmation.foundation('open');
          siteConfirmation.on('closed.zf.reveal', function () {
            Cookies.set(siteConfirmationCookie, 'valid', { expires: 30 });
          });
          var siteConfirmationYes = $('#site-confirmation-yes');
          siteConfirmationYes.on('click', function () {
            siteConfirmation.foundation('close');
          });
          var siteConfirmationNo = $('#site-confirmation-no');
          siteConfirmationNo.on('click', function () {
            alert('${js:escape(sitePropertyMap['site.confirmation.declined.text'])}');
          });
        }
      </c:if>
      <c:if test="${!empty requestOverlayHeadline}">
        <%-- Site Newsletter cookies and functions --%>
        var siteNewsletterCookie = 'site-newsletter';
        function validateEmail(email) {
          var re = /\S+@\S+\.\S+/;
          return re.test(email);
        }
        function platformNewsletterOverlaySignUp() {
          var email = document.getElementById("platformOverlayEmail").value;
          if (email === undefined || email.length === 0) {
            document.getElementById('platformOverlayEmailHelpText').innerHTML = "Please enter your email address";
            return false;
          }
          if (!validateEmail(email)) {
            document.getElementById('platformOverlayEmailHelpText').innerHTML = "Please re-enter your email address using a proper format.";
            return false;
          }
          $.getJSON("${ctx}/json/emailSubscribe", "token=" + mainToken + "&email=" + encodeURIComponent(email), function(data) {
            if (data.status === undefined || data.status !== '0') {
              document.getElementById('platformOverlayEmailHelpText').innerHTML = "Please re-enter your email address using a proper format.";
              return false;
            }
            document.getElementById('platformOverlayEmailHelpText').innerHTML = "Thanks for signing up for <c:out value="${js:escape(sitePropertyMap['site.name'])}"/> emails";
            Cookies.set(siteNewsletterCookie, 'valid', { expires: 90 });
          });
          return false;
        }
      </c:if>
      $(document).ready(function() {
        <%-- // Elements can animate when they are visible on screen --%>
        function isScrolledIntoView(elem) {
          var docViewTop = $(window).scrollTop();
          var docViewBottom = docViewTop + $(window).height();
          var elemTop = $(elem).offset().top;
          var elemBottom = elemTop + $(elem).height();
          return ((elemBottom <= docViewBottom) && (elemTop >= docViewTop));
        }
        $(window).scroll(function() {
          $('.animated').each(function() {
            if (isScrolledIntoView(this) === true) {
              if ($(this).hasClass("doFadeIn")) {
                $(this).addClass('fadeIn');
              } else if ($(this).hasClass("doFadeInLeft")) {
                $(this).addClass('fadeInLeft');
              } else if ($(this).hasClass("doFadeInRight")) {
                $(this).addClass('fadeInRight');
              } else if ($(this).hasClass("doFadeInRightBig")) {
                $(this).addClass('fadeInRightBig');
              } else if ($(this).hasClass("doFadeInUp")) {
                $(this).addClass('myFadeInUp');
              } else if ($(this).hasClass("doFadeInDown")) {
                $(this).addClass('fadeInDown');
              } else if ($(this).hasClass("doSlideInLeft")) {
                $(this).addClass('slideInLeft');
              } else if ($(this).hasClass("doSlideInRight")) {
                $(this).addClass('slideInRight');
              } else if ($(this).hasClass("doSlideInUp")) {
                $(this).addClass('slideInUp');
              } else if ($(this).hasClass("doSlideInDown")) {
                $(this).addClass('slideInDown');
              }
            }
          });
        });
        <%-- // Add a smooth scroll for anchors --%>
        $(document).on('click', 'a[href^="#"]', function (event) {
          if (Array.prototype.some.call(this.attributes, function (attribute) {
            return attribute.name.indexOf('data-') === 0;
          })) {
            return;
          }
          event.preventDefault();
          if ($("#platform-small-menu").is(":visible")) {
            $('html, body').animate({
              scrollTop: $($.attr(this, 'href')).offset().top - $("#platform-small-menu").height() - 20
            }, 500);
          } else {
            $('html, body').animate({
              scrollTop: $($.attr(this, 'href')).offset().top - $("#platform-menu").height() - 20
            }, 500);
          }
        });
        <%-- // Refresh the captcha image --%>
        $(document).on('click', '[data-captcha-refresh]', function (event) {
          event.preventDefault();
          $(this).prev('img').attr('src', '/assets/captcha?t=' + Date.now());
        });
        <c:if test="${!empty requestPricingRule.promoCode}">
        var sitePromoOverlay = $('#site-promo-overlay');
          var sitePromoCloseButton = $('#site-promo-close-button');
          sitePromoCloseButton.on('click', function () {
            sitePromoOverlay.removeClass("slideInUp delay-1s");
            sitePromoOverlay.addClass("slideOutDown");
          });
        </c:if>
        <c:if test="${!empty requestOverlayHeadline}">
          <%-- Site newsletter close button --%>
          var siteNewsletterOverlay = $('#site-newsletter-overlay');
          var siteNewsletterCloseButton = $('#site-newsletter-close-button');
          siteNewsletterCloseButton.on('click', function () {
            siteNewsletterOverlay.removeClass("slideInUp delay-3s");
            siteNewsletterOverlay.addClass("slideOutDown");
            if (siteNewsletterCookie) {
              Cookies.set(siteNewsletterCookie, 'valid', {expires: 30});
            }
          });
          if (siteNewsletterCookie) {
            var foundSiteNewsletterOverlay = Cookies.get(siteNewsletterCookie);
            if (foundSiteNewsletterOverlay !== undefined) {
              Cookies.set(siteNewsletterCookie, 'valid', {expires: 30});
            } else {
              siteNewsletterOverlay.show();
            }
          }
        </c:if>
        <%-- Detect hash and scroll to link with adjustment for menu --%>
        var hash = $(window.location.hash);
        if (hash && hash.offset()) {
          var header = $("div#platform-menu");
          var headerHeight = 10;
          if (header) {
              headerHeight += header.height();
          }
          $('html,body').animate({
              scrollTop: hash.offset().top-headerHeight
          }, 0);
        }
      });
    </script>
  </g:compress>  
  <%-- Region Component --%>
  <c:if test="${!empty sitePropertyMap['site.regions.enabled'] && sitePropertyMap['site.regions.enabled'] eq 'true'}">
    <script>
      // Make available to the script the region code and values for the current user session
      const USER_REGION_CODE = '${js:escape(userSession.selectedRegionCode)}';
      const REGION_COOKIE_CODE = 'region-code';
      const REGION_COOKIE_VALUES = 'region-values';
      const REGION_COOKIE_EXPIRY_DAYS = 365;
      const CAN_UNSET_REGION = ${userSession.hasRole('admin') || userSession.hasRole('content-manager') || userSession.hasRole('data-manager')};
      const REGION_CONFIG = [
        <c:forEach items="${requestRegionList}" var="region" varStatus="regionStatus">
          {
            id: '${js:escape(region.id)}',
            code: '${js:escape(region.code)}',
            name: '${js:escape(region.name)}',
            values: [<c:forEach items="${region.values}" var="value" varStatus="valueStatus">'<c:out value="${js:escape(value)}" />'<c:if test="${!valueStatus.last}">,</c:if></c:forEach>]
          }<c:if test="${!regionStatus.last}">,</c:if>
        </c:forEach>
      ];
      const REGION_CODES = REGION_CONFIG.map(region => region.code);
    </script>
    <g:compress>
      <script src="${ctx}/javascript/site-region-selector.js"></script>
    </g:compress>
  </c:if>
  <c:if test="${!fn:startsWith(pageRenderInfo.name, '/admin')}">
    <c:if test="${!empty analyticsPropertyMap['analytics.service'] && 'google' eq analyticsPropertyMap['analytics.service'] && !empty analyticsPropertyMap['analytics.google.key']}">
      <script async src="https://www.googletagmanager.com/gtag/js?id=${js:escape(analyticsPropertyMap['analytics.google.key'])}"></script>
      <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${js:escape(analyticsPropertyMap['analytics.google.key'])}');
      </script>
    </c:if>
    <c:if test="${!empty analyticsPropertyMap['analytics.simplifi.value']}">
      <script async src='https://tag.simpli.fi/sifitag/${js:escape(analyticsPropertyMap['analytics.simplifi.value'])}'></script>
    </c:if>
    <c:if test="${!empty analyticsPropertyMap['analytics.brandcdn.value'] && !empty analyticsPropertyMap['analytics.brandcdn.value2']}">
      <script type="text/javascript" src="//tag.brandcdn.com/autoscript/${js:escape(analyticsPropertyMap['analytics.brandcdn.value'])}/${js:escape(analyticsPropertyMap['analytics.brandcdn.value2'])}"></script>
    </c:if>
  </c:if>
  <style id="platform-body-min-height"></style>
  <script>
    (function () {
      var styleEl = document.getElementById('platform-body-min-height');
      function updatePlatformBodyMinHeight() {
        var menu = document.querySelector('[data-header-modern]') || document.getElementById('platform-menu');
        var footer = document.getElementById('platform-footer');
        var body = document.querySelector('.platform-body');
        var menuH = menu ? Math.floor(menu.getBoundingClientRect().height) : 0;
        var footerH = footer ? Math.floor(footer.getBoundingClientRect().height) : 0;
        var bodyMargin = 0;
        if (body) {
          var bodyStyle = window.getComputedStyle(body);
          bodyMargin = parseFloat(bodyStyle.marginTop) + parseFloat(bodyStyle.marginBottom);
        }
        var minHeight = 'calc(100vh - ' + menuH + 'px - ' + footerH + 'px - ' + bodyMargin + 'px)';
        styleEl.textContent =
          '.platform-body, #body-home .platform-body { min-height: ' + minHeight + '; }' +
          '.full-page .platform-body, .platform-dialog .platform-body { min-height: ' + minHeight + '; }';
      }
      document.addEventListener('DOMContentLoaded', function () {
        updatePlatformBodyMinHeight();
        var targets = [document.querySelector('[data-header-modern]') || document.getElementById('platform-menu'), document.getElementById('platform-footer')];
        if (typeof ResizeObserver !== 'undefined') {
          var ro = new ResizeObserver(updatePlatformBodyMinHeight);
          targets.forEach(function (el) { if (el) ro.observe(el); });
        }
      });
    }());
  </script>
</body>
</html>
