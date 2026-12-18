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
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<c:set var="darkLogo" value="${sitePropertyMap['site.logo.mixed']}" />
<c:if test="${empty darkLogo}">
  <c:set var="darkLogo" value="${sitePropertyMap['site.logo.white']}" />
</c:if>
<c:if test="${empty darkLogo}">
  <c:set var="darkLogo" value="${sitePropertyMap['site.logo']}" />
</c:if>
<!doctype html>
<html class="no-js" lang="en" xml:lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Language" content="en">
  <meta name="robots" content="noindex,nofollow">
  <title>Logged out<c:if test="${!empty sitePropertyMap['site.name']}"> | <c:out value="${sitePropertyMap['site.name']}" /></c:if></title>
  <link rel="icon" type="image/png" href="${pageContext.request.contextPath}/images/favicon.png">
  <script>(function(){try{var theme=localStorage.getItem('theme');if(theme==='light'||theme==='dark'){document.documentElement.dataset.theme=theme;}}catch(error){}})();</script>
  <web:stylesheet package="foundation-sites" file="foundation.min.css" />
  <link rel="stylesheet" type="text/css" href="${pageContext.request.contextPath}/css/platform.css" />
  <style>
      :root {
        <c:if test="${!empty themePropertyMap['theme.body.backgroundColor']}">--theme-body-background-color:<c:out value="${themePropertyMap['theme.body.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.text.color']}">--theme-body-text-color:<c:out value="${themePropertyMap['theme.body.text.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.link.color']}">--theme-body-link-color:<c:out value="${themePropertyMap['theme.body.link.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.backgroundColor']}">--theme-surface-background-color:<c:out value="${themePropertyMap['theme.callout.box.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.box.text.color']}">--theme-surface-text-color:<c:out value="${themePropertyMap['theme.callout.box.text.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.secondary.backgroundColor']}">--theme-secondary-background-color:<c:out value="${themePropertyMap['theme.callout.secondary.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.primary.backgroundColor']}">--theme-primary-background-color:<c:out value="${themePropertyMap['theme.button.primary.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.button.primary.text.color']}">--theme-primary-text-color:<c:out value="${themePropertyMap['theme.button.primary.text.color']}" />;</c:if>
      }
      html[data-theme="dark"] {
        <c:if test="${!empty themePropertyMap['theme.body.dark.backgroundColor']}">--theme-body-background-color:<c:out value="${themePropertyMap['theme.body.dark.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.dark.text.color']}">--theme-body-text-color:<c:out value="${themePropertyMap['theme.body.dark.text.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.body.dark.link.color']}">--theme-body-link-color:<c:out value="${themePropertyMap['theme.body.dark.link.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.backgroundColor']}">--theme-surface-background-color:<c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.box.text.color']}">--theme-surface-text-color:<c:out value="${themePropertyMap['theme.callout.dark.box.text.color']}" />;</c:if>
        <c:if test="${!empty themePropertyMap['theme.callout.dark.secondary.backgroundColor']}">--theme-secondary-background-color:<c:out value="${themePropertyMap['theme.callout.dark.secondary.backgroundColor']}" />;</c:if>
      }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) {
          <c:if test="${!empty themePropertyMap['theme.body.dark.backgroundColor']}">--theme-body-background-color:<c:out value="${themePropertyMap['theme.body.dark.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.dark.text.color']}">--theme-body-text-color:<c:out value="${themePropertyMap['theme.body.dark.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.body.dark.link.color']}">--theme-body-link-color:<c:out value="${themePropertyMap['theme.body.dark.link.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.box.backgroundColor']}">--theme-surface-background-color:<c:out value="${themePropertyMap['theme.callout.dark.box.backgroundColor']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.box.text.color']}">--theme-surface-text-color:<c:out value="${themePropertyMap['theme.callout.dark.box.text.color']}" />;</c:if>
          <c:if test="${!empty themePropertyMap['theme.callout.dark.secondary.backgroundColor']}">--theme-secondary-background-color:<c:out value="${themePropertyMap['theme.callout.dark.secondary.backgroundColor']}" />;</c:if>
        }
      }
      * {
          box-sizing: border-box;
      }
      body {
          min-height: 100vh;
          margin: 0;
          background-color: var(--theme-body-background-color);
          color: var(--theme-body-text-color);
      }
      .logged-out-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          background:
              radial-gradient(circle at top, color-mix(in srgb, var(--theme-primary-background-color) 14%, transparent), transparent 45%),
              var(--theme-body-background-color);
      }
      .logged-out-card {
          width: min(100%, 38rem);
          overflow: hidden;
          border: 1px solid color-mix(in srgb, var(--theme-surface-text-color) 15%, transparent);
          border-radius: .9rem;
          background: var(--theme-surface-background-color);
          box-shadow: 0 1.25rem 3.5rem color-mix(in srgb, var(--theme-body-text-color) 14%, transparent);
          color: var(--theme-surface-text-color);
      }
      .logged-out-brand {
          display: flex;
          min-height: 6.5rem;
          align-items: center;
          justify-content: center;
          padding: 1.5rem 2rem;
          background: var(--theme-secondary-background-color);
          color: var(--theme-body-text-color);
          text-decoration: none;
      }
      .logged-out-brand img {
          display: block;
          max-width: 16rem;
          max-height: 4rem;
      }
      .logged-out-brand img.logo-dark {
          display: none;
      }
      html[data-theme="dark"] .logged-out-brand img.logo-light {
          display: none;
      }
      html[data-theme="dark"] .logged-out-brand img.logo-dark {
          display: block;
      }
      @media (prefers-color-scheme: dark) {
          html:not([data-theme="light"]) .logged-out-brand img.logo-light {
              display: none;
          }
          html:not([data-theme="light"]) .logged-out-brand img.logo-dark {
              display: block;
          }
      }
      .logged-out-brand-name {
          font-size: 1.5rem;
          font-weight: 650;
          letter-spacing: -.01em;
          text-align: center;
      }
      .logged-out-content {
          padding: clamp(2rem, 7vw, 3.5rem);
          text-align: center;
      }
      .logged-out-status {
          display: inline-flex;
          margin-bottom: 1rem;
          padding: .3rem .75rem;
          border-radius: 999px;
          background: color-mix(in srgb, var(--theme-primary-background-color) 14%, transparent);
          color: var(--theme-body-link-color);
          font-size: .78rem;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
      }
      .logged-out-content h1 {
          margin-bottom: .75rem;
          color: inherit;
          font-size: clamp(2rem, 8vw, 3rem);
          font-weight: 650;
      }
      .logged-out-content p {
          max-width: 29rem;
          margin: 0 auto 1.75rem;
          color: color-mix(in srgb, var(--theme-surface-text-color) 78%, transparent);
          font-size: 1.05rem;
      }
      .logged-out-content .button {
          min-width: 11rem;
          margin: 0;
          padding: 15px;
          border-radius: .45rem;
          background-color: var(--theme-primary-background-color);
          color: var(--theme-primary-text-color);
          font-weight: 600;
      }
      .logged-out-content .button:hover,
      .logged-out-content .button:focus {
          background-color: color-mix(in srgb, var(--theme-primary-background-color) 88%, #000);
          color: var(--theme-primary-text-color);
      }
      @media (max-width: 40em) {
          .logged-out-page {
              padding: 1rem;
          }
          .logged-out-brand img {
              max-width: 12rem;
          }
      }
  </style>
</head>
<body>
  <main class="logged-out-page">
    <section class="logged-out-card" aria-labelledby="logged-out-title">
      <a class="logged-out-brand" href="${pageContext.request.contextPath}/" aria-label="<c:out value="${sitePropertyMap['site.name']}" /> home">
        <c:choose>
          <c:when test="${!empty sitePropertyMap['site.logo']}">
            <img class="logo-light" src="<c:out value="${sitePropertyMap['site.logo']}" />" alt="<c:out value="${sitePropertyMap['site.name']}" />">
            <c:if test="${!empty darkLogo}">
              <img class="logo-dark" src="<c:out value="${darkLogo}" />" alt="<c:out value="${sitePropertyMap['site.name']}" />">
            </c:if>
          </c:when>
          <c:when test="${!empty darkLogo}">
            <img src="<c:out value="${darkLogo}" />" alt="<c:out value="${sitePropertyMap['site.name']}" />">
          </c:when>
          <c:otherwise>
            <span class="logged-out-brand-name"><c:out value="${sitePropertyMap['site.name']}" default="Welcome" /></span>
          </c:otherwise>
        </c:choose>
      </a>
      <div class="logged-out-content">
        <span class="logged-out-status">Session ended</span>
        <h1 id="logged-out-title">You're logged out</h1>
        <p>Your session has ended. You can return to the home page to sign in again.</p>
        <a class="button primary large" href="${pageContext.request.contextPath}/">Return to home</a>
      </div>
    </section>
  </main>
</body>
</html>
