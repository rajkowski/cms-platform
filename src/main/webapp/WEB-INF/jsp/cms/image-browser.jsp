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
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="html" uri="/WEB-INF/tlds/html-functions.tld" %>
<%@ taglib prefix="text" uri="/WEB-INF/tlds/text-functions.tld" %>
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<%@ taglib prefix="number" uri="/WEB-INF/tlds/number-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="imageList" class="java.util.ArrayList" scope="request"/>
<%-- Include the formatting for when the editor uses an iFrame to open the image browser --%>
<%-- All of Foundation.css would override colors and stuff when using the browser directly --%>
<style>
  body {
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Liberation Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    font-size: 1rem;
    font-weight: 400;
    line-height: 1.5;
    -webkit-text-size-adjust: 100%;
    -webkit-tap-highlight-color: transparent;
  }

  .grid-container {
    padding-right: 0.625rem;
    padding-left: 0.625rem;
    max-width: 75rem;
    margin: 0 auto;
  }

  .grid-x {
    display: -webkit-box;
    display: -webkit-flex;
    display: -ms-flexbox;
    display: flex;
    -webkit-box-orient: horizontal;
    -webkit-box-direction: normal;
    -webkit-flex-flow: row wrap;
    -ms-flex-flow: row wrap;
    flex-flow: row wrap;
  }

  .cell {
    -webkit-box-flex: 0;
    -webkit-flex: 0 0 auto;
    -ms-flex: 0 0 auto;
    flex: 0 0 auto;
    min-height: 0px;
    min-width: 0px;
    width: 100%;
  }

  .small-up-1 > .cell {
    width: 100%;
  }

  .small-up-2 > .cell {
    width: 50%;
  }

  .small-up-3 > .cell {
    width: 33.33333%;
  }

  .small-up-4 > .cell {
    width: 25%;
  }

  .small-up-5 > .cell {
    width: 20%;
  }

  .small-up-6 > .cell {
    width: 16.66667%;
  }

  .small-up-7 > .cell {
    width: 14.28571%;
  }

  .small-up-8 > .cell {
    width: 12.5%;
  }

  @media print, screen and (min-width: 40em) {
    .grid-margin-x.small-up-1 > .cell {
      width: calc(100% - 1.25rem);
    }

    .grid-margin-x.small-up-2 > .cell {
      width: calc(50% - 1.25rem);
    }

    .grid-margin-x.small-up-3 > .cell {
      width: calc(33.33333% - 1.25rem);
    }

    .grid-margin-x.small-up-4 > .cell {
      width: calc(25% - 1.25rem);
    }

    .grid-margin-x.small-up-5 > .cell {
      width: calc(20% - 1.25rem);
    }

    .grid-margin-x.small-up-6 > .cell {
      width: calc(16.66667% - 1.25rem);
    }

    .grid-margin-x.small-up-7 > .cell {
      width: calc(14.28571% - 1.25rem);
    }

    .grid-margin-x.small-up-8 > .cell {
      width: calc(12.5% - 1.25rem);
    }

    .grid-margin-x.medium-up-1 > .cell {
      width: calc(100% - 1.875rem);
    }

    .grid-margin-x.medium-up-2 > .cell {
      width: calc(50% - 1.875rem);
    }

    .grid-margin-x.medium-up-3 > .cell {
      width: calc(33.33333% - 1.875rem);
    }

    .grid-margin-x.medium-up-4 > .cell {
      width: calc(25% - 1.875rem);
    }

    .grid-margin-x.medium-up-5 > .cell {
      width: calc(20% - 1.875rem);
    }

    .grid-margin-x.medium-up-6 > .cell {
      width: calc(16.66667% - 1.875rem);
    }

    .grid-margin-x.medium-up-7 > .cell {
      width: calc(14.28571% - 1.875rem);
    }

    .grid-margin-x.medium-up-8 > .cell {
      width: calc(12.5% - 1.875rem);
    }
  }

  @media print, screen and (min-width: 64em) {
    .large-up-1 > .cell {
      width: 100%;
    }

    .large-up-2 > .cell {
      width: 50%;
    }

    .large-up-3 > .cell {
      width: 33.33333%;
    }

    .large-up-4 > .cell {
      width: 25%;
    }

    .large-up-5 > .cell {
      width: 20%;
    }

    .large-up-6 > .cell {
      width: 16.66667%;
    }

    .large-up-7 > .cell {
      width: 14.28571%;
    }

    .large-up-8 > .cell {
      width: 12.5%;
    }
  }
  .card {
    display: -webkit-box;
    display: -webkit-flex;
    display: -ms-flexbox;
    display: flex;
    -webkit-box-orient: vertical;
    -webkit-box-direction: normal;
    -webkit-flex-direction: column;
    -ms-flex-direction: column;
    flex-direction: column;
    -webkit-box-flex: 1;
    -webkit-flex-grow: 1;
    -ms-flex-positive: 1;
    flex-grow: 1;
    margin-bottom: 1rem;
    border: 1px solid #e6e6e6;
    border-radius: 0;
    background: #fefefe;
    -webkit-box-shadow: none;
    box-shadow: none;
    overflow: hidden;
    color: #0a0a0a;
  }

  .card > :last-child {
    margin-bottom: 0;
  }

  .card-section {
    -webkit-box-flex: 1;
    -webkit-flex: 1 0 auto;
    -ms-flex: 1 0 auto;
    flex: 1 0 auto;
    padding: 1rem;
  }

  .card-section > :last-child {
    margin-bottom: 0;
  }

  .browser-header {
    padding: 1rem;
    border-bottom: 1px solid #e6e6e6;
    background: #fefefe;
  }

  .search-container {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .search-container input[type="text"] {
    flex: 1;
    padding: 0.5rem;
    border: 1px solid #cacaca;
    border-radius: 4px;
    font-size: 0.9rem;
  }

  .search-container button {
    padding: 0.5rem 1rem;
    background: #e6e6e6;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.9rem;
  }

  .search-container button:hover {
    background: #cacaca;
  }

  .browser-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .stock-photo-button {
    white-space: nowrap;
    color: #ffffff;
    background: #43ac6a !important;
  }

  .stock-photo-button:hover {
    background: #368a55 !important;
  }

  .stock-photo-status {
    margin-bottom: 0.75rem;
    color: #666666;
  }

  .stock-photo-attribution {
    margin-top: 0.35rem;
    color: #666666;
    font-size: 0.75rem;
    line-height: 1.3;
  }

  .stock-photo-attribution a {
    color: #1779ba;
  }

  .stock-photo-import {
    width: 100%;
    margin-top: 0.5rem;
    padding: 0.4rem 0.75rem;
    border: 0;
    border-radius: 3px;
    color: #ffffff;
    background: #1779ba;
    cursor: pointer;
  }

  .image-count {
    font-size: 0.875rem;
    color: #999999;
  }

  #image-grid-container {
    display: flex;
  }
</style>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/platform.css" />
</g:compress>
<div class="grid-container">
  <div class="browser-header">
    <div class="search-container">
      <input type="text" id="image-search" placeholder="Search images by filename..." />
      <div class="browser-actions">
        <button type="button" id="clear-search-btn">Clear</button>
        <c:if test="${stockPhotoEnabled}">
          <button type="button" id="stock-photo-browse-btn" class="stock-photo-button">Unsplash</button>
        </c:if>
      </div>
    </div>
    <div id="image-count" class="image-count">Loading...</div>
  </div>
  <div class="grid-x grid-margin-x small-up-2 medium-up-4 large-up-4" id="image-grid-container">
    <!-- Images will be dynamically loaded here -->
  </div>
</div>
<g:compress>
  <script src="${ctx}/javascript/image-browser-manager.js"></script>
</g:compress>
<script>
  <c:choose>
    <c:when test="${!empty inputId}">
      <%-- Directly called by a web page --%>
      function mySubmit(itemUrl) {
        var input = document.getElementById("<c:out value="${inputId}" />");
        input.value = itemUrl;
        input.dispatchEvent(new input.ownerDocument.defaultView.Event("input", { bubbles: true }));
        var imagePreview = document.getElementById("<c:out value="${param.previewId}" default="${inputId}Preview" />");
        if (imagePreview) {
          imagePreview.src = itemUrl;
        }
        $('#imageBrowserReveal').foundation('close');
      }
    </c:when>
    <c:otherwise>
      <%-- Called by the html editor --%>
      function mySubmit(itemUrl) {
        window.parent.postMessage({
            mceAction: 'FileSelected',
            content: itemUrl
        }, '*');
      }
    </c:otherwise>
  </c:choose>

  // Initialize the image browser manager
  (function() {
    function initializeImageBrowser() {
      const imageBrowserConfig = {
        apiBaseUrl: '${ctx}/json',
        contextPath: '${ctx}',
        token: '<c:out value="${userSession.formToken}" />',
        stockPhotoEnabled: <c:out value="${stockPhotoEnabled}" default="false" />
      };

      const imageBrowserManager = new window.ImageBrowserManager(imageBrowserConfig);
      imageBrowserManager.init();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initializeImageBrowser, { once: true });
    } else {
      initializeImageBrowser();
    }
  })();
</script>
