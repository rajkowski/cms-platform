<%--
  ~ Copyright 2025-2026 Matt Rajkowski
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
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<%@ taglib prefix="property" uri="/WEB-INF/tlds/property-tags.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="webPage" class="com.simisinc.platform.domain.model.cms.WebPage" scope="request"/>
<web:stylesheet package="spectrum" file="spectrum.css" />
<web:stylesheet package="dragula" file="dragula.min.css" />
<web:script package="spectrum" file="spectrum.js" />
<web:script package="hugerte" file="hugerte.min.js" />
<web:script package="dragula" file="dragula.min.js" />
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-page-editor.css" />
</g:compress>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/platform/preview-hover.css" />
</g:compress>
<g:compress>
  <script src="/javascript/widgets/editor/element-detector.js"></script>
  <script src="/javascript/widgets/editor/hover-overlay.js"></script>
  <script src="/javascript/widgets/editor/property-editor-bridge.js"></script>
  <script src="/javascript/widgets/editor/preview-hover-manager.js"></script>
</g:compress>
<div id="visual-page-editor-wrapper">
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="${font:far()} ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>

  <!-- Toolbar -->
  <div id="editor-toolbar">
    <div class="titlebar-left">
      <%@include file="editor-workspace-switcher.jspf" %>
      <c:set var="editorName" value="Pages" />
      <c:set var="activeApp" value="pages" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>

    <!-- Left Section -->
    <div class="toolbar-section left">
      <button id="add-page-btn" class="button tiny secondary no-gap toolbar-action" title="Add a page">
        <i class="${font:far()} fa-file-circle-plus" aria-hidden="true"></i><span>Add Page</span>
      </button>
      <button id="add-row-btn" class="button tiny primary no-gap toolbar-action" title="Add a row">
        <i class="${font:far()} fa-plus" aria-hidden="true"></i><span>Row</span>
      </button>
    </div>

    <!-- Center Section -->
    <div class="toolbar-section center">
      <div class="toolbar-history button-group" role="group" aria-label="Edit history">
        <button id="undo-btn" type="button" class="button tiny secondary no-gap left toolbar-icon-action" title="Undo" aria-label="Undo" disabled>
          <i class="${font:far()} fa-undo" aria-hidden="true"></i><span>Undo</span>
        </button>
        <button id="redo-btn" type="button" class="button tiny secondary no-gap right toolbar-icon-action" title="Redo" aria-label="Redo" disabled>
          <i class="${font:far()} fa-redo" aria-hidden="true"></i><span>Redo</span>
        </button>
      </div>
      <div id="preview-state-group" class="button-group" role="group" aria-label="Editor view">
        <button type="button" class="button tiny secondary no-gap left" data-preview-state="preview" title="Preview page" aria-label="Preview page" aria-pressed="true">
          <i class="${font:far()} fa-eye"></i>
        </button>
        <button type="button" class="button tiny secondary no-gap" data-preview-state="layout" title="Edit layout" aria-label="Edit layout" aria-pressed="false">
          <i class="${font:far()} fa-table-columns"></i>
        </button>
        <button type="button" class="button tiny secondary no-gap right" data-preview-state="preview-layout" title="Split preview and layout" aria-label="Split preview and layout" aria-pressed="false">
          <i class="${font:far()} fa-eye"></i>
          <i class="${font:far()} fa-table-columns"></i>
        </button>
      </div>
    </div>

    <div class="toolbar-section next">
      <button id="save-btn" class="button tiny success no-gap toolbar-publish"><i class="${font:far()} fa-check" aria-hidden="true"></i> Publish</button>
    </div>

    <!-- Right Section -->
    <div class="toolbar-section right">
      <div id="loading-indicator" style="display: none;">
        <i class="${font:far()} fa-spinner fa-spin"></i>
      </div>
    </div>

    <div class="titlebar-right">
      <button type="button" id="toggle-preview-fit" class="titlebar-btn panel-toggle-btn" title="Fit Preview to Width" aria-label="Fit Preview to Width" aria-pressed="false">
        <i class="fas fa-expand" aria-hidden="true"></i>
      </button>
      <button type="button" id="toggle-left-panel" class="titlebar-btn panel-toggle-btn" title="Hide Left Panel" aria-label="Hide Left Panel" aria-controls="widget-palette" aria-pressed="true">
        <svg class="panel-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="2"></rect>
          <path d="M8.5 4v16"></path>
          <path class="panel-toggle-fill" d="M3.5 4.5h4v15h-4z"></path>
        </svg>
      </button>
      <button type="button" id="toggle-right-panel" class="titlebar-btn panel-toggle-btn" title="Hide Right Panel" aria-label="Hide Right Panel" aria-controls="properties-panel" aria-pressed="true">
        <svg class="panel-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="2"></rect>
          <path d="M15.5 4v16"></path>
          <path class="panel-toggle-fill" d="M16.5 4.5h4v15h-4z"></path>
        </svg>
      </button>
      <a href="#" id="dark-mode-toggle-menu" class="titlebar-btn apps-btn" title="Toggle Dark Mode">
        <i class="${font:far()} fa-moon"></i>
      </a>
      <%@include file="editor-site-exit.jspf" %>
    </div>
  </div>
  
  <!-- Main Editor Container -->
  <div id="visual-page-editor-container" class="preview-only">

    <!-- Condensed Editor Navigation -->
    <nav id="editor-left-sidebar" aria-label="Page editor panels">
      <ul class="editor-sidebar-tabs" role="tablist" aria-orientation="vertical">
        <li><a href="#pages-tab" class="active" role="tab" aria-selected="true" aria-controls="pages-tab" title="Pages"><i class="${font:far()} fa-file-lines" aria-hidden="true"></i><span>Pages</span></a></li>
        <li><a href="#layouts-tab" role="tab" aria-selected="false" aria-controls="layouts-tab" title="Layouts"><i class="${font:far()} fa-table-columns" aria-hidden="true"></i><span>Layouts</span></a></li>
        <li><a href="#widgets-tab" role="tab" aria-selected="false" aria-controls="widgets-tab" title="Widgets"><i class="${font:far()} fa-puzzle-piece" aria-hidden="true"></i><span>Widgets</span></a></li>
        <li><a href="#patterns-tab" role="tab" aria-selected="false" aria-controls="patterns-tab" title="Patterns"><i class="${font:far()} fa-shapes" aria-hidden="true"></i><span>Patterns</span></a></li>
        <li><a href="#ai-tab" role="tab" aria-selected="false" aria-controls="ai-tab" title="AI"><i class="${font:far()} fa-wand-magic-sparkles" aria-hidden="true"></i><span>AI</span></a></li>
      </ul>
    </nav>

    <!-- Widget Palette -->
    <div id="widget-palette">
      <div class="palette-tabs-container">
        <div id="widgets-tab" class="tab-content">
          <div style="margin-bottom: 15px;">
            <input type="text" id="widget-search" class="property-input" placeholder="Search widgets..." style="width: 100%; padding: 10px; font-size: 14px;" />
          </div>
          <div id="widget-list-container">
            <!-- Widgets will be dynamically inserted here -->
          </div>
        </div>

        <div id="layouts-tab" class="tab-content">
          <!-- Templates Button -->
          <div style="padding: 10px; border-bottom: 1px solid var(--editor-border);">
            <button id="pre-designed-page-btn-layouts" class="button expanded secondary radius" style="width: 100%; margin: 0;">
              <i class="${font:far()} fa-magic"></i> Choose a Template
            </button>
          </div>
          
          <div class="layout-palette-item" draggable="true" data-layout="small-12">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 100%;"></div>
            </div>
            <div class="layout-label">1 Column</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-6,small-6">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 50%;"></div>
              <div class="layout-preview-col" style="flex-basis: 50%;"></div>
            </div>
            <div class="layout-label">2 Columns</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-4,small-4,small-4">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 33.33%;"></div>
              <div class="layout-preview-col" style="flex-basis: 33.33%;"></div>
              <div class="layout-preview-col" style="flex-basis: 33.33%;"></div>
            </div>
            <div class="layout-label">3 Columns</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-3,small-3,small-3,small-3">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
            </div>
            <div class="layout-label">4 Columns</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-4,small-8">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 33.33%;"></div>
              <div class="layout-preview-col" style="flex-basis: 66.67%;"></div>
            </div>
            <div class="layout-label">33 / 67</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-8,small-4">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 66.67%;"></div>
              <div class="layout-preview-col" style="flex-basis: 33.33%;"></div>
            </div>
            <div class="layout-label">67 / 33</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-3,small-9">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
              <div class="layout-preview-col" style="flex-basis: 75%;"></div>
            </div>
            <div class="layout-label">25 / 75</div>
          </div>
          <div class="layout-palette-item" draggable="true" data-layout="small-9,small-3">
            <button class="add-layout-btn" title="Add row to page">+</button>
            <div class="layout-preview">
              <div class="layout-preview-col" style="flex-basis: 75%;"></div>
              <div class="layout-preview-col" style="flex-basis: 25%;"></div>
            </div>
            <div class="layout-label">75 / 25</div>
          </div>
        </div>

        <div id="patterns-tab" class="tab-content" role="tabpanel">
          <div class="patterns-panel-header">
            <h6>Patterns</h6>
            <p>Save and reuse widgets, columns, or sections.</p>
          </div>
          <button type="button" id="save-pattern-btn" class="button expanded secondary radius">
            <i class="${font:far()} fa-bookmark" aria-hidden="true"></i> Save Selection
          </button>
          <div class="patterns-file-actions">
            <button type="button" id="upload-patterns-btn" class="button tiny secondary radius">
              <i class="${font:far()} fa-upload" aria-hidden="true"></i> Upload
            </button>
            <button type="button" id="download-patterns-btn" class="button tiny secondary radius">
              <i class="${font:far()} fa-download" aria-hidden="true"></i> Download
            </button>
            <input type="file" id="patterns-file-input" accept="application/json,.json" hidden />
          </div>
          <p id="patterns-status" class="patterns-status" role="status" aria-live="polite"></p>
          <div id="patterns-list" class="patterns-list">
            <p class="patterns-empty">No saved patterns yet. Select an element in the editor and save it here.</p>
          </div>
        </div>

        <div id="pages-tab" class="tab-content active">
          <div style="margin-bottom: 10px;">
            <input type="text" id="pages-search" class="property-input" placeholder="Search pages..." style="width: 100%; padding: 10px; font-size: 14px;" />
          </div>
          <div style="margin-bottom: 15px; display: flex; gap: 5px; align-items: center;">
            <label style="font-size: 12px; color: var(--editor-text-muted); white-space: nowrap;">Sort by:</label>
            <select id="pages-sort-select" class="property-input" style="flex: 1; padding: 6px; font-size: 13px;">
              <option value="modified">Last Modified</option>
              <option value="hierarchy">Hierarchy</option>
              <option value="a-z">A-Z</option>
            </select>
          </div>
          <div id="pages-hierarchy-nav" style="display: none; margin-bottom: 10px; padding: 8px; background: var(--editor-hover-bg); border-radius: 4px; font-size: 12px;">
            <button id="pages-back-to-root" class="button tiny secondary radius no-gap" style="padding: 4px 8px; margin-right: 5px;">
              <i class="${font:far()} fa-home"></i> Root
            </button>
            <button id="pages-back-to-parent" class="button tiny secondary radius no-gap" style="padding: 4px 8px; display: none;">
              <i class="${font:far()} fa-arrow-up"></i> Parent
            </button>
            <div id="pages-current-path" style="margin-top: 5px; color: var(--editor-text-muted); font-size: 11px;"></div>
          </div>
          <div id="pages-error" style="display: none;"></div>
          <div id="pages-empty" style="display: none;">
            <p>No pages available</p>
          </div>
          <ul id="web-page-list">
            <!-- Web pages will be dynamically inserted here -->
          </ul>
        </div>

        <div id="ai-tab" class="tab-content" role="tabpanel">
          <div class="ai-panel-intro">
            <span class="ai-panel-icon"><i class="${font:far()} fa-wand-magic-sparkles" aria-hidden="true"></i></span>
            <h6>Generate Page with AI</h6>
            <p>Describe the page you want. The generated layout and CSS will be previewed without saving.</p>
          </div>
          <fieldset class="ai-generation-mode">
            <legend>Content mode</legend>
            <label>
              <input type="radio" name="ai-generation-mode" value="mockup" checked />
              <span><strong>Mockup</strong><small>Use sample, self-contained content.</small></span>
            </label>
            <label>
              <input type="radio" name="ai-generation-mode" value="live" />
              <span><strong>Wire live data</strong><small>Connect supported widgets to matching CMS data.</small></span>
            </label>
          </fieldset>
          <label for="ai-page-prompt" class="show-for-sr">Describe what to create</label>
          <textarea id="ai-page-prompt" class="property-input ai-page-prompt" placeholder="Create a modern landing page with a hero, three feature cards, and a call to action..." rows="7" maxlength="4000"></textarea>
          <button type="button" id="ai-page-generate-btn" class="button expanded secondary radius" <c:if test="${!aiPageGenerationEnabled}">disabled</c:if>>
            <i class="${font:far()} fa-sparkles" aria-hidden="true"></i> Generate
          </button>
          <p id="ai-page-status" class="ai-panel-note" role="status" aria-live="polite">
            <c:choose>
              <c:when test="${aiPageGenerationEnabled}">Generate a draft in memory, then Publish only when you are ready.</c:when>
              <c:otherwise>AI page generation is unavailable because an LLM provider is not configured.</c:otherwise>
            </c:choose>
          </p>
        </div>

      </div>
    </div>
    
    <!-- Preview Container -->
    <div id="preview-container" class="preview-initializing">
      <div id="preview-error" style="display: none;"></div>
      <div id="preview-empty-state" hidden>
        <i class="${font:far()} fa-wand-magic-sparkles fa-2x" aria-hidden="true"></i>
        <h5>New Page</h5>
        <p>There is no page content to preview yet. Choose a template or switch to the Layout editor to add rows and widgets.</p>
        <div class="preview-empty-actions margin-20">
          <button type="button" id="open-template-chooser-btn" class="button tiny secondary radius">
            <i class="${font:far()} fa-magic" aria-hidden="true"></i> Choose a Template
          </button>
        </div>
        <div class="preview-empty-actions">
          <button type="button" id="open-layout-editor-btn" class="button tiny secondary radius">
            <i class="${font:far()} fa-table-columns" aria-hidden="true"></i> Show Layout Editor
          </button>
          <button type="button" id="open-split-editor-btn" class="button tiny secondary radius">
            <i class="${font:far()} fa-eye" aria-hidden="true"></i>
            <i class="${font:far()} fa-table-columns" aria-hidden="true"></i> Show Both Preview and Layout
          </button>
        </div>
      </div>
      <div class="preview-iframe-host" style="height: 100%; width: 100%; background-color: var(--editor-canvas-bg);">
        <iframe id="preview-iframe" title="Page preview" style="<c:if test="${!empty themePropertyMap['theme.body.backgroundColor']}">background-color:<c:out value="${themePropertyMap['theme.body.backgroundColor']}" /></c:if>"></iframe>
      </div>
    </div>
    
    <!-- Editor Canvas -->
    <div id="editor-canvas">
      <c:choose>
        <c:when test="${hasExistingLayout}">
          <!-- Existing layout will be rendered here via JavaScript -->
        </c:when>
        <c:otherwise>
          <div class="empty-canvas" style="cursor: pointer;">
            <i class="${font:far()} fa-plus-circle fa-3x margin-bottom-10"></i>
            <h5>Start Building Your Page</h5>
            <p>Click to begin or drag widgets from the palette</p>
          </div>
        </c:otherwise>
      </c:choose>
    </div>
    
    <!-- Right Panel with Tabs -->
    <div id="properties-panel">
      <div id="properties-panel-resize-handle"></div>
      
      <!-- Right Panel Tabs -->
      <div class="right-panel-tabs-container">
        <ul class="tabs-nav right-panel-tabs-nav">
          <li><a href="#info-tab" class="active" data-tab="info">Page Info</a></li>
          <li><a href="#properties-tab" data-tab="properties">Properties</a></li>
          <li><a href="#css-tab" data-tab="css">CSS</a></li>
          <li><a href="#xml-tab" data-tab="xml">XML</a></li>
        </ul>
        
        <!-- Info Tab Content -->
        <div id="info-tab" class="tab-content right-panel-tab-content active" data-tab="info">
          <div id="info-tab-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">Select a page to view its information</p>
          </div>
        </div>
        
        <!-- Properties Tab Content -->
        <div id="properties-tab" class="tab-content right-panel-tab-content" data-tab="properties">
          <div id="properties-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">Select an element to edit its properties</p>
          </div>
        </div>
        
        <!-- CSS Tab Content -->
        <div id="css-tab" class="tab-content right-panel-tab-content" data-tab="css">
          <div id="css-tab-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">CSS editor will be loaded here</p>
          </div>
        </div>
        
        <!-- XML Tab Content -->
        <div id="xml-tab" class="tab-content right-panel-tab-content" data-tab="xml">
          <div id="xml-tab-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">XML editor will be loaded here</p>
          </div>
        </div>
      </div>
    </div>
    
  </div>
</div>

<!-- Add Page Modal -->
<div id="add-page-modal" class="modal-overlay" style="display:none;">
  <div class="modal-content" style="max-width: 500px;">
    <h4>New Page</h4>
    <form id="add-page-form">
      <div class="property-group">
        <label class="property-label" for="page-title">Title of Page</label>
        <input type="text" id="page-title" class="property-input" placeholder="Enter page title" required />
      </div>
      <div class="property-group">
        <label class="property-label" for="page-link">Link</label>
        <input type="text" id="page-link" class="property-input" placeholder="/page-url" required />
        <div id="page-link-error" style="color: #dc3545; font-size: 12px; margin-top: 5px; display: none;">
          Link must start with a forward slash (/)
        </div>
        <div style="font-size: 12px; color: #6c757d; margin-top: 5px;">
          The URL path for this page (e.g., /about, /contact, /products/new)
        </div>
      </div>
      <div style="text-align: right; margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
        <button type="button" id="cancel-add-page" class="button tiny secondary radius">Cancel</button>
        <button type="submit" id="create-page-btn" class="button tiny success radius">Create Page</button>
      </div>
    </form>
  </div>
</div>

<!-- Pre-Designed Page Modal -->
<div id="pre-designed-page-modal" class="modal-overlay" style="display:none;" role="dialog" aria-modal="true" aria-labelledby="template-chooser-title">
  <div class="modal-content template-chooser-modal">
    <div class="template-chooser-header">
      <div>
        <h4 id="template-chooser-title">Choose a Template</h4>
        <p>Select a starting point and review the rendered page before applying it.</p>
      </div>
    </div>
    <div class="template-chooser-tools">
      <div class="template-search">
        <label for="template-search-input">Search templates</label>
        <div class="template-search-input-wrap">
          <i class="${font:far()} fa-magnifying-glass" aria-hidden="true"></i>
          <input id="template-search-input" type="search" placeholder="Search by name or category" autocomplete="off" />
        </div>
      </div>
      <nav id="template-category-nav" class="template-category-nav" aria-label="Jump to template category"></nav>
    </div>
    <div class="template-chooser-layout">
      <aside class="template-chooser-sidebar" aria-label="Available templates">
        <ul id="pre-designed-page-list"></ul>
        <p id="template-search-empty" class="template-search-empty" hidden>No templates match your search.</p>
      </aside>
      <section class="template-chooser-preview" aria-label="Selected template preview">
        <div id="template-preview-error" class="template-preview-error" role="alert" hidden></div>
        <div class="template-preview-frame">
          <iframe id="template-preview-iframe" title="Selected template preview"></iframe>
        </div>
      </section>
    </div>
    <div class="template-chooser-actions">
      <button type="button" id="close-pre-designed-page-modal" class="button tiny secondary radius">Cancel</button>
      <button type="button" id="apply-pre-designed-page" class="button tiny success radius" disabled>
        <i class="${font:far()} fa-check" aria-hidden="true"></i> Use This Template
      </button>
    </div>
  </div>
</div>

<!-- Hidden form for submission -->
<form id="editor-form" method="post" style="display: none;">
  <input type="hidden" name="token" value="${userSession.formToken}"/>
  <input type="hidden" name="webPage" value="<c:out value="${webPage.link}" />"/>
  <input type="hidden" name="webPageLink" value="<c:out value="${webPage.link}" />"/>
  <input type="hidden" name="title" value="<c:out value="${webPage.title}" />"/>
  <input type="hidden" name="returnPage" value="${returnPage}" />
  <input type="hidden" id="designer-data" name="designerData" value=""/>
</form>

<!-- Store existing XML safely for JS -->
<script id="existing-xml-data" type="text/plain"><c:out value="${webPage.pageXml}" escapeXml="true"/></script>

<div class="reveal large" id="imageBrowserReveal" data-reveal data-animation-in="slide-in-down fast">
  <h3>Loading...</h3>
</div>

<!-- Load JavaScript modules -->
<web:script package="ace" file="ace.js" charset="utf-8" />
<web:script package="ace" file="mode-css.js" charset="utf-8" />
<web:script package="ace" file="mode-xml.js" charset="utf-8" />
<web:script package="ace" file="theme-chrome.js" charset="utf-8" />
<web:script package="ace" file="theme-monokai.js" charset="utf-8" />
<g:compress>
  <script src="${ctx}/javascript/apps-menu-controller.js"></script>
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/icon-picker-modal.js"></script>
  <script src="${ctx}/javascript/page-link-picker-modal.js"></script>
  <script src="${ctx}/javascript/widgets/editor/widget-registry.js"></script>
  <script src="${ctx}/javascript/widgets/editor/file-based-templates.js"></script>
  <script src="${ctx}/javascript/widgets/editor/pre-designed-templates.js"></script>
  <script src="${ctx}/javascript/widgets/editor/viewport-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/editor-main.js"></script>
  <script src="${ctx}/javascript/widgets/editor/drag-drop-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/layout-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/canvas-controller.js"></script>
  <script src="${ctx}/javascript/widgets/editor/properties-panel.js"></script>
  <script src="${ctx}/javascript/widgets/editor/inline-preview-content-editor.js"></script>
  <script src="${ctx}/javascript/widgets/editor/pages-tab-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/patterns-tab-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/ai-page-tab-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/right-panel-tabs.js"></script>
  <script src="${ctx}/javascript/widgets/editor/info-tab-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/css-tab-manager.js"></script>
  <script src="${ctx}/javascript/widgets/editor/xml-tab-manager.js"></script>
</g:compress>

<script>
  // Initialize the editor
  // Declare propertiesPanel at module scope so it's accessible throughout
  let propertiesPanel;
  
  document.addEventListener('DOMContentLoaded', function() {
    setupAppsMenu();
    setupEditorAppSwitcher();
    
    const editorConfig = {
      token: '<c:out value="${userSession.formToken}" />',
      imageUploadUrl: '<c:out value="${ctx}"/>/image-upload?widget=imageUpload1&token=<c:out value="${userSession.formToken}"/>',
      webPageLink: '<c:out value="${webPage.link}" />',
      webPageTitle: '${js:escape(webPage.title)}',
      webPageId: <c:out value="${webPage.id}" default="-1"/>,
      aiPageGenerationEnabled: <c:out value="${aiPageGenerationEnabled ? 'true' : 'false'}" default="false"/>,
      existingXml: document.getElementById('existing-xml-data').textContent
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#034;/g, '"')
        .replace(/&amp;/g, '&'),
      hasExistingLayout: <c:out value="${hasExistingLayout ? 'true' : 'false'}" default="false"/>
    };
    
    window.pageEditor = new PageEditor(editorConfig);

    $('#imageBrowserReveal').on('open.zf.reveal', function() {
      const reveal = $(this);
      const inputId = reveal.data('input-id');
      const previewId = reveal.data('preview-id');
      if (!inputId) {
        return;
      }
      reveal.html('<h3>Loading...</h3>');
      $.ajax({
        url: '<c:out value="${ctx}"/>/image-browser?inputId=' + encodeURIComponent(inputId) + '&previewId=' + encodeURIComponent(previewId || '') + '&view=reveal',
        cache: false,
        dataType: 'html'
      }).done(function(content) {
        reveal.html(content);
        reveal.trigger('resizeme.zf.trigger');
      });
    });
    
    // Initialize PreviewHoverManager for hover functionality in preview mode
    // const previewContainer = document.getElementById('preview-container');
    // const previewIframe = document.getElementById('preview-iframe');
    
    // Set up preview update listener BEFORE initializing the page editor
    // Explicit preview requests take priority; otherwise new pages open in layout mode.
    const isNewPage = editorConfig.webPageId === -1 || editorConfig.webPageId === 0;
    const requestedPreviewState = new URLSearchParams(window.location.search).get('mode');
    let previewState = requestedPreviewState === 'preview'
      ? 'preview'
      : (isNewPage ? 'layout' : 'preview');
    const previewStates = ['preview', 'preview-layout', 'layout'];
    const previewStateGroup = document.getElementById('preview-state-group');
    const previewStateButtons = previewStateGroup ? previewStateGroup.querySelectorAll('[data-preview-state]') : [];
    const previewWrapper = document.getElementById('visual-page-editor-wrapper');
    const editorContainer = document.getElementById('visual-page-editor-container');
    const previewContainer = document.getElementById('preview-container');
    const editorCanvas = document.getElementById('editor-canvas');
    const previewIframe = document.getElementById('preview-iframe');
    const previewLoading = document.getElementById('preview-loading');
    const previewError = document.getElementById('preview-error');
    const previewEmptyState = document.getElementById('preview-empty-state');
    const openLayoutEditorButton = document.getElementById('open-layout-editor-btn');
    const openSplitEditorButton = document.getElementById('open-split-editor-btn');
    const previewFitToggle = document.getElementById('toggle-preview-fit');
    let previewRequestNumber = 0;
    let previewRequestController = null;
    let layoutPreviewRefreshTimer = null;

    function clearEditorSelection() {
      if (!window.pageEditor) {
        return;
      }
      const panel = window.pageEditor.getPropertiesPanel();
      if (panel && typeof panel.clear === 'function') {
        panel.clear();
      } else {
        const controller = window.pageEditor.getCanvasController();
        if (controller && typeof controller.clearSelection === 'function') {
          controller.clearSelection();
        }
        if (window.previewHoverManager && typeof window.previewHoverManager.clearSelection === 'function') {
          window.previewHoverManager.clearSelection();
        }
      }
    }

    if (editorContainer) {
      editorContainer.addEventListener('click', function(event) {
        if (event.target.closest('#editor-left-sidebar, #widget-palette, #properties-panel')) {
          return;
        }
        const component = event.target.closest(
          '[data-row-id], [data-column-id], [data-widget-id], .empty-canvas, .element-controls, .preview-hover-button, .preview-hover-outline'
        );
        if (component) {
          return;
        }
        if (event.target.closest('button, a, input, select, textarea, summary')) {
          return;
        }
        clearEditorSelection();
      });
    }

    // Guard: cleanup any lingering Dragula artifacts that may affect scrolling
    function cleanupDragulaArtifacts() {
      try {
        // Ensure iframe allows pointer interactions
        if (previewIframe) {
          previewIframe.style.pointerEvents = 'auto';
        }
        // Restore scrolling behavior in preview container
        if (previewContainer) {
          previewContainer.style.touchAction = 'auto';
          previewContainer.style.overscrollBehavior = 'auto';
        }
        // Remove global dragula class if it lingers
        if (document && document.body && document.body.classList) {
          document.body.classList.remove('gu-unselectable');
        }
        // Remove any orphaned mirror nodes
        Array.prototype.slice.call(document.querySelectorAll('.gu-mirror')).forEach(function(node){
          if (node && node.parentNode && typeof node.remove === 'function') { node.remove(); }
          else if (node && node.parentNode) { node.parentNode.removeChild(node); }
        });
      } catch (e) {
        console.debug('Preview cleanupDragulaArtifacts error:', e);
      }
    }

    function isPreviewEnabled() {
      return previewState !== 'layout';
    }

    function previewHasContent() {
      const structure = window.pageEditor && window.pageEditor.getLayoutManager
        ? window.pageEditor.getLayoutManager().getStructure()
        : null;
      return Boolean(structure && structure.rows && structure.rows.some(row =>
        row.columns && row.columns.some(column => column.widgets && column.widgets.length > 0)
      ));
    }

    function updatePreviewEmptyState() {
      const isEmpty = !previewHasContent();
      if (previewContainer) {
        previewContainer.classList.toggle('preview-is-empty', isEmpty);
      }
      if (previewEmptyState) {
        previewEmptyState.hidden = !isEmpty;
      }
      return isEmpty;
    }

    function applyPreviewState(state, { refresh = false } = {}) {
      previewState = state;

      if (previewStateGroup) {
        previewStateGroup.dataset.previewState = state;
      }

      if (previewStateButtons && previewStateButtons.length) {
        previewStateButtons.forEach(button => {
          const buttonState = button.dataset.previewState;
          const isActive = buttonState === state;
          button.classList.toggle('active', isActive);
          button.setAttribute('aria-pressed', String(isActive));
        });
      }

      if (previewWrapper) {
        previewWrapper.setAttribute('data-mode', state);
      }

      if (previewFitToggle) {
        previewFitToggle.disabled = !isPreviewEnabled();
      }

      if (editorContainer) {
        editorContainer.classList.remove('preview-only', 'preview-layout', 'layout-only');
        if (state === 'preview') {
          editorContainer.classList.add('preview-only');
        } else if (state === 'preview-layout') {
          editorContainer.classList.add('preview-layout');
        } else {
          editorContainer.classList.add('layout-only');
        }
        if (window.pageEditor && window.pageEditor.getViewportManager) {
          window.pageEditor.getViewportManager().settlePreviewLayout();
        }
      }
      window.setPreviewState = applyPreviewState;

      if (state !== 'preview' && window.pageEditor) {
        const canvasController = window.pageEditor.getCanvasController();
        canvasController.renderLayout(window.pageEditor.getLayoutManager().getStructure());
        canvasController.restoreSelection({ updateProperties: false, syncPreview: state === 'preview-layout' });
      }

      if (isPreviewEnabled()) {
        updatePreviewEmptyState();
        previewContainer.classList.add('active');
        previewIframe.classList.add('active');
        if (window.previewHoverManager && typeof window.previewHoverManager.handlePreviewModeChange === 'function') {
          window.previewHoverManager.handlePreviewModeChange(true);
        }
        if (refresh) {
          refreshPreview();
        }
      } else {
        previewContainer.classList.remove('active');
        previewIframe.classList.remove('active');
        if (previewRequestController) {
          previewRequestController.abort();
          previewRequestController = null;
        }
        previewRequestNumber++;
        // Clear any locked selections in the preview hover system when disabling preview
        if (window.previewHoverManager && typeof window.previewHoverManager.clearLockedSelection === 'function') {
          window.previewHoverManager.clearLockedSelection();
        }
        if (window.previewHoverManager && typeof window.previewHoverManager.handlePreviewModeChange === 'function') {
          window.previewHoverManager.handlePreviewModeChange(false);
        }
      }
    }

    // Get the actual PropertiesPanel instance for use by PreviewHoverManager
    propertiesPanel = window.pageEditor.getPropertiesPanel();
    
    // Initialize PreviewHoverManager with the preview iframe as the container
    // The iframe content will be the actual preview container where hover detection occurs
    if (typeof PreviewHoverManager === 'function') {
      window.previewHoverManager = new PreviewHoverManager(previewIframe, propertiesPanel);
    }
    
    // General function to open a page in the preview iframe
    window.openPageInIframe = function(url, loadingMessage = 'Loading...') {
      // Show loading indicator
      if (window.pageEditor) {
        window.pageEditor.showLoadingIndicator(loadingMessage);
      }
      
      // Reset the properties panel
      if (window.pageEditor && window.pageEditor.getPropertiesPanel()) {
        window.pageEditor.getPropertiesPanel().clear();
      }
      
      // Clear any locked selections and hide selection boxes
      if (window.previewHoverManager) {
        if (typeof window.previewHoverManager.clearLockedSelection === 'function') {
          window.previewHoverManager.clearLockedSelection();
        }
        // Disable hover manager to hide all selection boxes
        if (typeof window.previewHoverManager.disable === 'function') {
          window.previewHoverManager.disable();
        }
      }
      
      // Set iframe source
      previewIframe.src = url;
      
      // Handle iframe load
      previewIframe.onload = function() {
        // Hide loading indicator when iframe loads
        if (window.pageEditor) {
          window.pageEditor.hideLoadingIndicator();
        }
      };
      
      // Switch to preview mode
      applyPreviewState('preview');
      // Ensure scrolling remains functional after entering preview
      cleanupDragulaArtifacts();
    };
    
    // Initialize preview mode based on page type
    function initializePreviewMode() {
      applyPreviewState(previewState, { refresh: isPreviewEnabled() });
    }

    // Function to refresh the preview
    function refreshPreview() {
      if (!isPreviewEnabled()) {
        return;
      }
      if (previewRequestController) {
        previewRequestController.abort();
      }
      const requestNumber = ++previewRequestNumber;
      if (updatePreviewEmptyState()) {
        previewRequestController = null;
        if (window.pageEditor) {
          window.pageEditor.hideLoadingIndicator();
        }
        previewError.style.display = 'none';
        return;
      }
      previewError.style.display = 'none';
      let scrollX = 0;
      let scrollY = 0;
      try {
        const iframeWindow = previewIframe.contentWindow;
        if (iframeWindow) {
          scrollX = iframeWindow.pageXOffset || 0;
          scrollY = iframeWindow.pageYOffset || 0;
        }
      } catch (e) {
        console.debug('Could not capture preview scroll position:', e);
      }
      previewIframe.style.display = 'none';
      // Show loading indicator in toolbar
      if (window.pageEditor) {
        window.pageEditor.showLoadingIndicator('Loading preview...');
      }

      previewRequestController = new AbortController();
      const requestController = previewRequestController;

      // Get the current editor data as XML
      const layoutManager = window.pageEditor.getLayoutManager();
      const designerData = layoutManager.toXML(forPreview=true);

      // Get the selected page link from the pages tab manager
      const webPageLink = window.pageEditor.pagesTabManager.getSelectedPageLink();
      
      // Get current viewport for preview sizing
      const currentViewport = window.pageEditor.getViewportManager().getCurrentViewport();
      
      // Send to server for rendering
      const formData = new FormData();
      // formData.append('widget', '<c:out value="${widgetContext.uniqueId}" />');
      formData.append('token', '<c:out value="${userSession.formToken}" />');
      formData.append('webPageLink', webPageLink);
      formData.append('designerData', designerData);
      const previewCss = window.pageEditor.getCSSTabManager().getCSSForPreview();
      if (previewCss !== undefined) {
        formData.append('previewCss', previewCss);
      }
      formData.append('containerPreview', 'true');
      formData.append('viewport', currentViewport); // Add viewport info
      
      fetch(webPageLink, {
        method: 'POST',
        body: formData,
        signal: requestController.signal
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to load preview: ' + response.statusText);
        }
        return response.text();
      })
      .then(html => {
        if (requestNumber !== previewRequestNumber) {
          return;
        }
        previewRequestController = null;
        // Hide loading indicator
        if (window.pageEditor) {
          window.pageEditor.hideLoadingIndicator();
        }
        // Write the complete HTML response to the iframe
        const iframeDoc = previewIframe.contentDocument || previewIframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(html);
        iframeDoc.close();
        if (window.pageEditor && window.pageEditor.dragDropManager) {
          window.pageEditor.dragDropManager.attachPreviewDropZone(previewIframe);
        }

        // Apply viewport styles to iframe after content loads
        previewIframe.onload = function() {
          if (window.pageEditor && window.pageEditor.dragDropManager) {
            window.pageEditor.dragDropManager.attachPreviewDropZone(previewIframe);
          }
          try {
            if (previewIframe.contentWindow) {
              previewIframe.contentWindow.scrollTo(scrollX, scrollY);
            }
          } catch (e) {
            console.debug('Could not restore preview scroll position:', e);
          }

          if (window.pageEditor && window.pageEditor.getViewportManager()) {
            window.pageEditor.getViewportManager().settlePreviewLayout();
          }

          // Re-apply layout selection after preview refresh (keeps selection persistent)
          if (window.pageEditor && window.pageEditor.getCanvasController && typeof window.pageEditor.getCanvasController === 'function') {
            const canvasController = window.pageEditor.getCanvasController();
            if (canvasController && typeof canvasController.restoreSelection === 'function') {
              canvasController.restoreSelection({ updateProperties: false, syncPreview: true });
            }
          }
          
          // Re-initialize hover manager for the new iframe content
          if (window.previewHoverManager && typeof window.previewHoverManager.refreshIframeReferences === 'function' && isPreviewEnabled()) {
            // Refresh iframe references after preview reload
            window.previewHoverManager.refreshIframeReferences();
            
            // Small delay to ensure iframe content is fully loaded
            setTimeout(() => {
              if (window.previewHoverManager && typeof window.previewHoverManager.handlePreviewModeChange === 'function') {
                window.previewHoverManager.handlePreviewModeChange(true);
              }
            }, 100);
          }
        };
        
        previewIframe.style.display = 'block';
        // Clean up any lingering drag state that could affect scrolling
        cleanupDragulaArtifacts();
      })
      .catch(error => {
        if (error.name === 'AbortError' || requestNumber !== previewRequestNumber) {
          return;
        }
        previewRequestController = null;
        // Hide loading indicator
        if (window.pageEditor) {
          window.pageEditor.hideLoadingIndicator();
        }
        previewError.style.display = 'block';
        previewError.textContent = 'Error loading preview: ' + error.message;
      });
    }

    // Make refreshPreview globally available for property change events
    window.refreshPreview = refreshPreview;

    // Re-attach hover/click when iframe navigates back to the current page link
    // Track the currently selected page link (absolute URL) and compare on each iframe load
    function toAbsolute(href) {
      try { return new URL(href, window.location.origin).href; } catch (_) { return href; }
    }
    function normalizeAbs(href) {
      try {
        const u = new URL(href, window.location.origin);
        const origin = u.origin;
        const path = (u.pathname || '/').replace(/\/+$/, ''); // strip trailing slashes
        return origin + path;
      } catch (_) {
        return href;
      }
    }
    function getCurrentPageLinkAbs() {
      try {
        const link = window.pageEditor && window.pageEditor.pagesTabManager
          ? window.pageEditor.pagesTabManager.getSelectedPageLink()
          : null;
        return link ? toAbsolute(link) : null;
      } catch (_) { return null; }
    }
    let currentPageLinkAbs = getCurrentPageLinkAbs();

    // Update cached link whenever the page selection changes
    document.addEventListener('pageChanged', function(){
      currentPageLinkAbs = getCurrentPageLinkAbs();
    });

    // Listen for all iframe load events (navigation inside preview)
    if (previewIframe) {
      previewIframe.addEventListener('load', function() {
        // If iframe landed back on the exact current page link, re-attach hover
        try {
          const iframeHref = previewIframe.contentWindow && previewIframe.contentWindow.location
            ? previewIframe.contentWindow.location.href
            : null;
          const iframeAbs = iframeHref ? normalizeAbs(toAbsolute(iframeHref)) : null;
          // Refresh the cached link in case selection changed just before load
          const selectedAbsRaw = getCurrentPageLinkAbs() || currentPageLinkAbs;
          const selectedAbs = selectedAbsRaw ? normalizeAbs(selectedAbsRaw) : null;
          console.debug('Preview iframe load: comparing URLs', { iframeAbs, selectedAbs, match: iframeAbs === selectedAbs });
          if (iframeAbs && selectedAbs && iframeAbs === selectedAbs) {
            // Ensure the iframe hover bridge and CSS are present after navigation
            if (window.previewHoverManager && typeof window.previewHoverManager.refreshIframeReferences === 'function') {
              window.previewHoverManager.refreshIframeReferences();
              // Small delay ensures document is ready before enabling
              setTimeout(function(){
                console.debug('Preview iframe: reinitializing bridge for reattachment');
                if (isPreviewEnabled()) {
                  if (typeof window.previewHoverManager.reinitializeBridge === 'function') {
                    window.previewHoverManager.reinitializeBridge();
                  }
                } else {
                  if (typeof window.previewHoverManager.handlePreviewModeChange === 'function') {
                    window.previewHoverManager.handlePreviewModeChange(true);
                  }
                }
              }, 100);
            }
          }
        } catch (err) {
          console.debug('Preview iframe load reattach check failed:', err);
        }
      });
    }

    // Listen for navigation detection messages from iframe bridge
    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'previewHover:navigationDetected') {
        console.log('Preview iframe navigation detected via bridge signal');
        // Same reattachment logic as load handler
        try {
          const iframeHref = previewIframe.contentWindow && previewIframe.contentWindow.location
            ? previewIframe.contentWindow.location.href
            : null;
          const iframeAbs = iframeHref ? normalizeAbs(toAbsolute(iframeHref)) : null;
          const selectedAbsRaw = getCurrentPageLinkAbs() || currentPageLinkAbs;
          const selectedAbs = selectedAbsRaw ? normalizeAbs(selectedAbsRaw) : null;
          console.debug('Preview navigation signal: comparing URLs', { iframeAbs, selectedAbs, match: iframeAbs === selectedAbs });
          if (iframeAbs && selectedAbs && iframeAbs === selectedAbs && window.previewHoverManager) {
            console.log('Preview navigation returned to current page, reattaching hover');
            window.previewHoverManager.refreshIframeReferences();
            setTimeout(function(){
              if (isPreviewEnabled()) {
                window.previewHoverManager.reinitializeBridge();
              } else {
                window.previewHoverManager.handlePreviewModeChange(true);
              }
            }, 100);
          }
        } catch (err) {
          console.debug('Preview navigation reattach failed:', err);
        }
      }
    });

    // Listen for page changes
    document.addEventListener('pageChanged', function(e) {
      console.log('pageChanged event fired, previewState:', previewState);
      // Reset the properties panel (unselect any previously selected widget)
      if (window.pageEditor && window.pageEditor.getPropertiesPanel()) {
        window.pageEditor.getPropertiesPanel().clear();
      }
      
      // If in preview mode, refresh the preview when page is switched
      if (isPreviewEnabled()) {
        console.log('Refreshing preview due to page change');
        // Add a small delay to ensure the layout is fully processed
        setTimeout(() => {
          refreshPreview();
        }, 100);
      }
    });

    // Listen for viewport changes
    document.addEventListener('viewportChanged', function(e) {
      console.log('viewportChanged event fired, previewState:', previewState);
      
      // If there's a locked selection in the preview hover, redraw it after viewport change
      if (window.previewHoverManager && typeof window.previewHoverManager.getLockedElement === 'function') {
        const lockedEl = window.previewHoverManager.getLockedElement();
        if (lockedEl && lockedEl.type) {
          console.log('Redrawing locked selection after viewport change');
          setTimeout(() => {
            if (window.previewHoverManager && typeof window.previewHoverManager.redrawLockedOutline === 'function') {
              window.previewHoverManager.redrawLockedOutline();
            }
          }, 150);
        }
      }
      
      // If in preview mode, refresh the preview when viewport is switched
      if (isPreviewEnabled()) {
        console.log('Refreshing preview due to viewport change');
        // Add a small delay to ensure the viewport styles are applied
        setTimeout(() => {
          refreshPreview();
        }, 100);
      }
    });

    // Listen for layout changes to keep preview in sync
    document.addEventListener('layoutChanged', function(e) {
      if (window.pageEditor && window.pageEditor.getViewportManager) {
        window.pageEditor.getViewportManager().settlePreviewLayout();
      }
      if (isPreviewEnabled()) {
        clearTimeout(layoutPreviewRefreshTimer);
        layoutPreviewRefreshTimer = setTimeout(() => {
          refreshPreview();
        }, 0);
      }
    });

    if (previewStateButtons && previewStateButtons.length) {
      previewStateButtons.forEach(button => {
        button.addEventListener('click', function() {
          const nextState = button.dataset.previewState || 'preview';
          applyPreviewState(nextState, { refresh: nextState !== 'layout' });
        });
      });
    }

    if (openLayoutEditorButton) {
      openLayoutEditorButton.addEventListener('click', function() {
        applyPreviewState('layout');
      });
    }

    if (openSplitEditorButton) {
      openSplitEditorButton.addEventListener('click', function() {
        applyPreviewState('preview-layout', { refresh: true });
      });
    }

    // Add click handler to preview-container background to unselect elements
    // This allows users to click outside the iframe to clear all selections
    previewContainer.addEventListener('click', function(e) {
      // Only trigger if clicking directly on the preview-container background (not on child elements like iframe)
      if (isPreviewEnabled() && e.target === previewContainer && window.previewHoverManager) {
        console.log('Preview container background clicked, clearing selections');
        // Disable and re-enable to clear the current outline
        window.previewHoverManager.disable();
        window.previewHoverManager.enable();
        // Clear properties panel
        if (window.pageEditor && window.pageEditor.getPropertiesPanel()) {
          window.pageEditor.getPropertiesPanel().clear();
        }
      }
    });

    // Now initialize the page editor
    window.pageEditor.init();
    window.patternsTabManager = new PatternsTabManager(window.pageEditor);
    window.patternsTabManager.init();

    // Initialize preview mode by default
    setTimeout(() => {
      initializePreviewMode();
    }, 500);

    // Enhancement: Add canvas background click handler to unselect everything
    if (editorCanvas) {
      editorCanvas.addEventListener('click', function(e) {
        // Only unselect if clicking directly on the canvas background (not on child elements)
        if (e.target === editorCanvas) {
          // Clear the properties panel (unselect everything)
          if (window.pageEditor && window.pageEditor.getPropertiesPanel()) {
            const canvasController = window.pageEditor.getCanvasController();
            if (canvasController && typeof canvasController.clearSelection === 'function') {
              canvasController.clearSelection();
            }
            window.pageEditor.getPropertiesPanel().clear();
            // Dispatch event for PreviewHoverManager to clear preview lock
            document.dispatchEvent(new CustomEvent('propertiesPanelCleared'));
          }
        }
      });
    }

    // Set up middle section button handlers
    const returnPage = '<c:out value="${returnPage}" />';
    
    // Exit button confirmation handler
    const exitButtons = document.querySelectorAll('a.confirm-exit');
    exitButtons.forEach(button => {
      button.addEventListener('click', async function(e) {
      const isDirty = window.pageEditor.isDirty && window.pageEditor.isDirty();
      if (isDirty) {
        e.preventDefault();
        const confirmed = await window.pageEditor.showConfirmDialog('You have unsaved changes. Are you sure you want to exit?');
        if (confirmed) {
          window.location.href = button.href;
        }
      }
      });
    });

    // Add Page button handler
    document.getElementById('add-page-btn').addEventListener('click', async function(e) {
      e.preventDefault();
      
      // Check if editor has unsaved changes
      const isDirty = window.pageEditor.isDirty && window.pageEditor.isDirty();
      if (isDirty) {
        const confirmed = await window.pageEditor.showConfirmDialog('You have unsaved changes. Are you sure you want to create a new page?');
        if (!confirmed) {
          return;
        }
      }
      
      // Show the add page modal
      showAddPageModal();
    });
    
    // Helper function to close modal
    const templateModal = document.getElementById('pre-designed-page-modal');
    const templateList = document.getElementById('pre-designed-page-list');
    const templateSearchInput = document.getElementById('template-search-input');
    const templateCategoryNav = document.getElementById('template-category-nav');
    const templateSearchEmpty = document.getElementById('template-search-empty');
    const templatePreviewIframe = document.getElementById('template-preview-iframe');
    const templatePreviewError = document.getElementById('template-preview-error');
    const applyTemplateButton = document.getElementById('apply-pre-designed-page');
    let selectedTemplateKey = null;
    let templatePreviewRequest = null;
    let templateModalTrigger = null;

    function copyTemplateAttributes(source, target, supportedAttributes) {
      supportedAttributes.forEach(attribute => {
        if (Object.prototype.hasOwnProperty.call(source, attribute)) {
          target[attribute] = source[attribute];
        }
      });
    }

    function addTemplateWidgets(layoutManager, rowId, column, widgetTemplates) {
      if (!column || !Array.isArray(widgetTemplates)) {
        return;
      }
      widgetTemplates.forEach(widgetTemplate => {
        const widgetList = Array.isArray(widgetTemplate) ? widgetTemplate : [widgetTemplate];
        widgetList.forEach(widget => {
          if (!widget || !widget.type) {
            return;
          }
          const widgetId = layoutManager.addWidget(rowId, column.id, widget.type, null, widget.properties || {});
          const createdWidget = layoutManager.getWidget(rowId, column.id, widgetId);
          copyTemplateAttributes(widget, createdWidget, ['elementId', 'cssClass', 'role', 'rolePresent', 'hr', 'sticky']);
        });
      });
    }

    function applyTemplateToLayoutManager(layoutManager, templateKey) {
      const template = window.preDesignedTemplates && window.preDesignedTemplates[templateKey];
      const metadata = (window.preDesignedTemplateMetadata && window.preDesignedTemplateMetadata[templateKey]) || {};
      if (!layoutManager || !Array.isArray(template)) {
        return false;
      }

      layoutManager.structure = {
        cssClass: metadata.pageClass || '',
        role: metadata.pageRole || [],
        rolePresent: Boolean(metadata.pageRole),
        editor: metadata.pageEditor || '',
        rows: []
      };
      layoutManager.resetIds();

      template.forEach(rowTemplate => {
        const layout = Array.isArray(rowTemplate.layout) ? rowTemplate.layout : [];
        const rowId = layoutManager.addRow(layout);
        const row = layoutManager.getRow(rowId);
        copyTemplateAttributes(rowTemplate, row, ['cssClass', 'role', 'rolePresent', 'hr']);

        if (Array.isArray(rowTemplate.columns)) {
          rowTemplate.columns.forEach((columnTemplate, columnIndex) => {
            const column = row.columns[columnIndex];
            if (!column) {
              return;
            }
            copyTemplateAttributes(columnTemplate, column, ['cssClass', 'role', 'rolePresent', 'hr', 'sticky']);
            addTemplateWidgets(layoutManager, rowId, column, columnTemplate.widgets);
          });
        } else if (Array.isArray(rowTemplate.widgets)) {
          rowTemplate.widgets.forEach((widgetTemplate, columnIndex) => {
            addTemplateWidgets(layoutManager, rowId, row.columns[columnIndex], [widgetTemplate]);
          });
        }
      });
      return true;
    }

    function createTemplateWireframe(templateKey) {
      const wireframe = document.createElement('span');
      wireframe.className = 'template-preview';
      const template = window.preDesignedTemplates && window.preDesignedTemplates[templateKey];
      if (!Array.isArray(template)) {
        return wireframe;
      }

      template.slice(0, 8).forEach(rowTemplate => {
        const row = document.createElement('span');
        row.className = 'template-preview-row';
        const layout = Array.isArray(rowTemplate.layout) ? rowTemplate.layout : [];
        layout.forEach(columnClass => {
          const column = document.createElement('span');
          column.className = 'template-preview-col';
          const match = columnClass.match(/small-(\d+)/);
          column.style.flex = match ? String(parseInt(match[1], 10)) : '12';
          row.appendChild(column);
        });
        wireframe.appendChild(row);
      });
      return wireframe;
    }

    function getTemplateCategory(templateKey) {
      const metadata = (window.preDesignedTemplateMetadata && window.preDesignedTemplateMetadata[templateKey]) || {};
      return metadata.category || 'designed';
    }

    function formatTemplateCategory(category) {
      const labels = {
        cms: 'CMS',
        'e-commerce': 'E-Commerce'
      };
      return labels[category] || category.replace(/-/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
    }

    function categoryId(category) {
      return 'template-category-' + category.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    }

    function filterTemplateList() {
      const searchTerm = templateSearchInput.value.trim().toLowerCase();
      let visibleCount = 0;
      templateList.querySelectorAll('[data-template-item]').forEach(listItem => {
        const matches = !searchTerm || listItem.dataset.search.includes(searchTerm);
        listItem.hidden = !matches;
        if (matches) {
          visibleCount++;
        }
      });
      templateList.querySelectorAll('[data-template-category]').forEach(heading => {
        const visibleTemplates = templateList.querySelectorAll('[data-category="' + heading.dataset.templateCategory + '"][data-template-item]:not([hidden])');
        heading.hidden = visibleTemplates.length === 0;
      });
      templateSearchEmpty.hidden = visibleCount !== 0;
    }

    function renderTemplateList() {
      templateList.innerHTML = '';
      templateCategoryNav.innerHTML = '';
      const entries = Object.keys(window.preDesignedTemplateLabels || {})
        .filter(templateKey => Array.isArray(window.preDesignedTemplates?.[templateKey]) && window.preDesignedTemplates[templateKey].length > 0)
        .map(templateKey => ({
          templateKey,
          category: getTemplateCategory(templateKey),
          label: window.preDesignedTemplateLabels[templateKey]
        }));
      const categoryOrder = ['documents', 'cms', 'e-commerce', 'portal', 'remote', 'marketing', 'company', 'content', 'support', 'account', 'designed'];
      const templateOrder = {
        'legacy-documents-document-content-page': 0,
        'legacy-documents-document-landing-page': 1
      };
      const categories = [...new Set(entries.map(entry => entry.category))].sort((left, right) => {
        const leftIndex = categoryOrder.indexOf(left);
        const rightIndex = categoryOrder.indexOf(right);
        return (leftIndex < 0 ? categoryOrder.length : leftIndex) - (rightIndex < 0 ? categoryOrder.length : rightIndex);
      });

      categories.forEach(category => {
        const categoryButton = document.createElement('button');
        categoryButton.type = 'button';
        categoryButton.className = 'button tiny secondary radius';
        categoryButton.dataset.categoryJump = category;
        categoryButton.textContent = formatTemplateCategory(category);
        templateCategoryNav.appendChild(categoryButton);

        const heading = document.createElement('li');
        heading.className = 'template-category-heading';
        heading.id = categoryId(category);
        heading.dataset.templateCategory = category;
        heading.textContent = formatTemplateCategory(category);
        templateList.appendChild(heading);

        entries.filter(entry => entry.category === category)
         .sort((left, right) => {
           const leftIndex = templateOrder[left.templateKey] ?? Number.MAX_SAFE_INTEGER;
           const rightIndex = templateOrder[right.templateKey] ?? Number.MAX_SAFE_INTEGER;
           return leftIndex - rightIndex;
         })
         .forEach(({ templateKey, label: templateLabel, category: entryCategory }) => {
          const listItem = document.createElement('li');
          listItem.dataset.templateItem = '';
          listItem.dataset.category = entryCategory;
          listItem.dataset.search = (templateLabel + ' ' + formatTemplateCategory(entryCategory)).toLowerCase();
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.template = templateKey;
          button.setAttribute('aria-pressed', 'false');

          const label = document.createElement('span');
          label.className = 'template-label';
          label.textContent = templateLabel;

          const categoryLabel = document.createElement('span');
          categoryLabel.className = 'template-category';
          categoryLabel.textContent = formatTemplateCategory(entryCategory);

          button.appendChild(createTemplateWireframe(templateKey));
          button.appendChild(label);
          button.appendChild(categoryLabel);
          listItem.appendChild(button);
          templateList.appendChild(listItem);
        });
      });
      filterTemplateList();
    }

    function showTemplatePreview(templateKey) {
      selectedTemplateKey = templateKey;
      templateList.querySelectorAll('[data-template]').forEach(button => {
        const isSelected = button.dataset.template === templateKey;
        button.classList.toggle('selected', isSelected);
        button.setAttribute('aria-pressed', String(isSelected));
      });
      applyTemplateButton.disabled = false;
      templatePreviewError.hidden = true;

      if (templatePreviewRequest) {
        templatePreviewRequest.abort();
      }
      templatePreviewRequest = new AbortController();
      const webPageLink = window.pageEditor.pagesTabManager.getSelectedPageLink() || editorConfig.webPageLink;
      const layoutManager = new LayoutManager({ config: { webPageLink: webPageLink } }, window.pageEditor.widgetRegistry);
      if (!applyTemplateToLayoutManager(layoutManager, templateKey)) {
        templatePreviewError.textContent = 'This template could not be loaded.';
        templatePreviewError.hidden = false;
        applyTemplateButton.disabled = true;
        return;
      }

      const formData = new FormData();
      formData.append('token', '<c:out value="${userSession.formToken}" />');
      formData.append('webPageLink', webPageLink);
      formData.append('designerData', layoutManager.toXML(true));
      const previewCss = window.pageEditor.getCSSTabManager().getCSSForPreview();
      if (previewCss !== undefined) {
        formData.append('previewCss', previewCss);
      }
      formData.append('containerPreview', 'true');
      formData.append('viewport', window.pageEditor.getViewportManager().getCurrentViewport());

      fetch(webPageLink, {
        method: 'POST',
        body: formData,
        signal: templatePreviewRequest.signal
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to load template preview: ' + response.statusText);
        }
        return response.text();
      })
      .then(html => {
        if (selectedTemplateKey !== templateKey) {
          return;
        }
        const iframeDocument = templatePreviewIframe.contentDocument || templatePreviewIframe.contentWindow.document;
        iframeDocument.open();
        iframeDocument.write(html);
        iframeDocument.close();
      })
      .catch(error => {
        if (error.name === 'AbortError' || selectedTemplateKey !== templateKey) {
          return;
        }
        templatePreviewError.textContent = 'Unable to load the template preview. ' + error.message;
        templatePreviewError.hidden = false;
        applyTemplateButton.disabled = true;
      });
    }

    function openPreDesignedPageModal(trigger) {
      templateModalTrigger = trigger || document.activeElement;
      templateSearchInput.value = '';
      renderTemplateList();
      templateModal.classList.add('active');
      const firstTemplate = document.querySelector('#pre-designed-page-list [data-template-item] [data-template]')?.dataset.template
        || (selectedTemplateKey && window.preDesignedTemplates[selectedTemplateKey] ? selectedTemplateKey : null)
        || Object.keys(window.preDesignedTemplates || {}).find(key => {
            const template = window.preDesignedTemplates[key];
            return Array.isArray(template) && template.length > 0;
          });
      if (firstTemplate) {
        showTemplatePreview(firstTemplate);
        setTimeout(() => {
          const selectedButton = templateList.querySelector('[aria-pressed="true"]');
          if (selectedButton) {
            selectedButton.focus();
          }
        }, 0);
      }
    }

    function closePreDesignedPageModal() {
      if (templatePreviewRequest) {
        templatePreviewRequest.abort();
        templatePreviewRequest = null;
      }
      templateModal.classList.remove('active');
      if (templateModalTrigger && typeof templateModalTrigger.focus === 'function') {
        templateModalTrigger.focus();
      }
    }

    // Show modal - handle both toolbar button (if exists) and layouts tab button
    const toolbarBtn = document.getElementById('pre-designed-page-btn');
    const layoutsBtn = document.getElementById('pre-designed-page-btn-layouts');
    const emptyStateBtn = document.getElementById('open-template-chooser-btn');
    
    if (toolbarBtn) {
      toolbarBtn.addEventListener('click', function() {
        openPreDesignedPageModal(this);
      });
    }
    
    if (layoutsBtn) {
      layoutsBtn.addEventListener('click', function() {
        openPreDesignedPageModal(this);
      });
    }

    if (emptyStateBtn) {
      emptyStateBtn.addEventListener('click', function() {
        openPreDesignedPageModal(this);
      });
    }

    document.getElementById('close-pre-designed-page-modal').addEventListener('click', function() {
      closePreDesignedPageModal();
    });

    templateList.addEventListener('click', function(event) {
      const button = event.target.closest('[data-template]');
      if (button) {
        showTemplatePreview(button.dataset.template);
      }
    });

    templateSearchInput.addEventListener('input', filterTemplateList);

    templateCategoryNav.addEventListener('click', function(event) {
      const button = event.target.closest('[data-category-jump]');
      if (!button) {
        return;
      }
      templateSearchInput.value = '';
      filterTemplateList();
      const heading = document.getElementById(categoryId(button.dataset.categoryJump));
      if (heading) {
        const sidebar = heading.closest('.template-chooser-sidebar');
        const firstTemplate = heading.nextElementSibling;
        if (!sidebar || !firstTemplate) {
          return;
        }
        const rowGap = parseFloat(getComputedStyle(templateList).rowGap) || 0;
        const targetTop = sidebar.scrollTop
          + firstTemplate.getBoundingClientRect().top
          - sidebar.getBoundingClientRect().top
          - heading.offsetHeight
          - rowGap;
        sidebar.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    });

    applyTemplateButton.addEventListener('click', async function() {
      if (!selectedTemplateKey) {
        return;
      }
      const layoutManager = window.pageEditor.getLayoutManager();
      if (layoutManager.structure.rows.length > 0) {
        const confirmed = await window.pageEditor.showConfirmDialog('Applying this template will replace the current page layout. Continue?');
        if (!confirmed) {
          return;
        }
      }
      if (applyTemplateToLayoutManager(layoutManager, selectedTemplateKey)) {
        window.pageEditor.getCanvasController().renderLayout(layoutManager.getStructure());
        window.pageEditor.saveToHistory();
        document.dispatchEvent(new CustomEvent('layoutChanged'));
        closePreDesignedPageModal();
      }
    });

    templateModal.addEventListener('click', function(event) {
      if (event.target === templateModal) {
        closePreDesignedPageModal();
      }
    });

    // Set up the condensed left sidebar tabs
    const editorLeftSidebar = document.getElementById('editor-left-sidebar');
    const widgetPalette = document.getElementById('widget-palette');
    const paletteTabs = editorLeftSidebar.querySelectorAll('.editor-sidebar-tabs a');
    const paletteTabContents = widgetPalette.querySelectorAll('.tab-content');

    paletteTabs.forEach(tab => {
      tab.addEventListener('click', e => {
        e.preventDefault();

        if (editorContainer.classList.contains('left-panel-hidden')) {
          updatePanelToggle(panelVisibilityToggles[0], false);
          localStorage.setItem(panelVisibilityToggles[0].storageKey, 'false');
        }

        paletteTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        paletteTabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));

        const target = document.querySelector(tab.getAttribute('href'));
        paletteTabContents.forEach(tc => tc.classList.remove('active'));
        target.classList.add('active');
        widgetPalette.scrollTop = 0;
      });
    });

    // Handle clicking the add layout button
    document.querySelectorAll('.add-layout-btn').forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent triggering drag-and-drop
        const layoutItem = e.target.closest('.layout-palette-item');
        const layout = layoutItem.dataset.layout.split(',');
        window.pageEditor.addRow(layout);
      });
    });

    // Calculate the container height dynamically
    function calculateContainerHeight() {
      const wrapper = document.getElementById('visual-page-editor-wrapper');
      const titlebar = document.getElementById('editor-titlebar');
      const toolbar = document.getElementById('editor-toolbar');
      const container = document.getElementById('visual-page-editor-container');
      
      if (!wrapper || !titlebar || !toolbar || !container) return;
      
      // Get the viewport height
      const viewportHeight = window.innerHeight;
      
      // Calculate the height used by elements above the container
      const wrapperTop = wrapper.getBoundingClientRect().top;
      const titlebarHeight = titlebar.offsetHeight;
      const toolbarHeight = toolbar.offsetHeight;
      
      // Get any title element if it exists
      const titleElement = wrapper.querySelector('h4');
      const titleHeight = titleElement ? titleElement.offsetHeight : 0;
      
      // Get the messages container if it exists
      const messagesElement = wrapper.querySelector('[role="alert"], .messages-container');
      const messagesHeight = messagesElement ? messagesElement.offsetHeight : 0;
      
      // Calculate available height: viewport height - space from top - title - messages - titlebar - toolbar
      const availableHeight = viewportHeight - wrapperTop - titleHeight - messagesHeight - titlebarHeight - toolbarHeight;
      
      // Set the container height with a minimum
      const finalHeight = Math.max(availableHeight, 300);
      container.style.height = finalHeight + 'px';
    }

    // Add Page Modal Functions
    function showAddPageModal() {
      const modal = document.getElementById('add-page-modal');
      const titleInput = document.getElementById('page-title');
      const linkInput = document.getElementById('page-link');
      const errorDiv = document.getElementById('page-link-error');
      
      // Clear previous values and errors
      titleInput.value = '';
      linkInput.value = '';
      errorDiv.style.display = 'none';
      linkInput.classList.remove('error');
      
      // Show modal
      modal.classList.add('active');
      modal.style.display = 'flex';
      
      // Focus on title input
      setTimeout(() => {
        titleInput.focus();
      }, 100);
    }

    function hideAddPageModal() {
      const modal = document.getElementById('add-page-modal');
      modal.classList.remove('active');
      modal.style.display = 'none';
    }

    // Make functions globally accessible
    window.showAddPageModal = showAddPageModal;
    window.hideAddPageModal = hideAddPageModal;
    window.createNewPage = createNewPage;

    function validatePageLink(link) {
      // Must start with /
      if (!link.startsWith('/')) {
        return false;
      }
      
      // Basic validation - no spaces, valid URL characters
      const validLinkPattern = /^\/[a-zA-Z0-9\-_\/]*$/;
      return validLinkPattern.test(link);
    }

    function generateLinkFromTitle(title) {
      if (!title) return '';
      
      // Convert title to URL-friendly format
      return '/' + title
        .toLowerCase()
        .replace(/[^a-z0-9\s\-_]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/\-+/g, '-') // Replace multiple hyphens with single
        .replace(/^\-|\-$/g, ''); // Remove leading/trailing hyphens
    }

    // Set up Add Page Modal event listeners
    document.getElementById('cancel-add-page').addEventListener('click', hideAddPageModal);
    
    // Auto-generate link from title
    document.getElementById('page-title').addEventListener('input', function(e) {
      const linkInput = document.getElementById('page-link');
      if (!linkInput.value || linkInput.dataset.autoGenerated !== 'false') {
        const generatedLink = generateLinkFromTitle(e.target.value);
        linkInput.value = generatedLink;
        linkInput.dataset.autoGenerated = 'true';
      }
    });
    
    // Mark link as manually edited when user types in it
    document.getElementById('page-link').addEventListener('input', function(e) {
      e.target.dataset.autoGenerated = 'false';
      
      // Clear error state when user starts typing
      const errorDiv = document.getElementById('page-link-error');
      errorDiv.style.display = 'none';
      e.target.classList.remove('error');
    });
    
    // Handle form submission
    document.getElementById('add-page-form').addEventListener('submit', function(e) {
      e.preventDefault();
      
      const titleInput = document.getElementById('page-title');
      const linkInput = document.getElementById('page-link');
      const errorDiv = document.getElementById('page-link-error');
      const createBtn = document.getElementById('create-page-btn');
      
      const title = titleInput.value.trim();
      const link = linkInput.value.trim();
      
      // Validate inputs
      if (!title) {
        titleInput.focus();
        return;
      }
      
      if (!link) {
        linkInput.focus();
        return;
      }
      
      if (!validatePageLink(link)) {
        errorDiv.style.display = 'block';
        linkInput.classList.add('error');
        linkInput.style.borderColor = '#dc3545';
        linkInput.focus();
        return;
      }
      
      // Check if page already exists
      const existingPage = window.pageEditor.pagesTabManager.pages.find(page => page.link === link);
      if (existingPage) {
        errorDiv.textContent = 'A page with this link already exists';
        errorDiv.style.display = 'block';
        linkInput.classList.add('error');
        linkInput.style.borderColor = '#dc3545';
        linkInput.focus();
        return;
      }
      
      // Check if we're already editing a new page with this link
      if (window.pageEditor.pagesTabManager.selectedPageId === 'new' && 
          window.pageEditor.pagesTabManager.selectedPageLink === link) {
        errorDiv.textContent = 'You are already editing a page with this link';
        errorDiv.style.display = 'block';
        linkInput.classList.add('error');
        linkInput.style.borderColor = '#dc3545';
        linkInput.focus();
        return;
      }
      
      // Disable create button to prevent double submission
      createBtn.disabled = true;
      createBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
      
      // Create the new page
      createNewPage(title, link);
    });
    
    function createNewPage(title, link) {
      console.log('Creating new page:', title, link);
      
      // Hide the modal
      hideAddPageModal();
      
      // Switch to the Pages tab to show the new page
      const pagesTab = document.querySelector('a[href="#pages-tab"]');
      const pagesTabContent = document.getElementById('pages-tab');
      
      if (pagesTab && pagesTabContent) {
        // Remove active class from all palette tabs
        const editorLeftSidebar = document.getElementById('editor-left-sidebar');
        const widgetPalette = document.getElementById('widget-palette');
        editorLeftSidebar.querySelectorAll('.editor-sidebar-tabs a').forEach(tab => {
          tab.classList.remove('active');
          tab.setAttribute('aria-selected', 'false');
        });
        widgetPalette.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        // Activate the Pages tab
        pagesTab.classList.add('active');
        pagesTab.setAttribute('aria-selected', 'true');
        pagesTabContent.classList.add('active');
        
        console.log('Switched to Pages tab');
      }
      
      // Use the PageEditor's createNewPage method
      if (window.pageEditor && typeof window.pageEditor.createNewPage === 'function') {
        window.pageEditor.createNewPage(title, link);
      } else {
        console.error('PageEditor createNewPage method not available');
      }
      
      // Re-enable create button for next time
      const createBtn = document.getElementById('create-page-btn');
      createBtn.disabled = false;
      createBtn.innerHTML = 'Create Page';
    }

    // Close modal on ESC key
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        const addPageModal = document.getElementById('add-page-modal');
        if (addPageModal && addPageModal.classList.contains('active')) {
          hideAddPageModal();
        }
        
        const modal = document.getElementById('pre-designed-page-modal');
        if (modal && modal.classList.contains('active')) {
          closePreDesignedPageModal();
        }
      }
    });

    // Close modal on overlay click
    document.getElementById('add-page-modal').addEventListener('click', function(e) {
      if (e.target === this) {
        hideAddPageModal();
      }
    });
    
    // Calculate height on load
    calculateContainerHeight();
    
    // Recalculate on window resize
    window.addEventListener('resize', calculateContainerHeight);
    
    // Panel Visibility Toggles
    const panelVisibilityToggles = [
      {
        button: document.getElementById('toggle-left-panel'),
        hiddenClass: 'left-panel-hidden',
        storageKey: 'editor-left-panel-hidden',
        panelName: 'Left Panel'
      },
      {
        button: document.getElementById('toggle-right-panel'),
        hiddenClass: 'right-panel-hidden',
        storageKey: 'editor-right-panel-hidden',
        panelName: 'Right Panel'
      }
    ];
    const editorContainerElement = document.getElementById('visual-page-editor-container');

    function updatePanelToggle(toggle, isHidden) {
      editorContainerElement.classList.toggle(toggle.hiddenClass, isHidden);
      toggle.button.setAttribute('aria-pressed', String(!isHidden));
      toggle.button.setAttribute('aria-label', (isHidden ? 'Show ' : 'Hide ') + toggle.panelName);
      toggle.button.setAttribute('title', (isHidden ? 'Show ' : 'Hide ') + toggle.panelName);
      if (window.pageEditor && window.pageEditor.getViewportManager) {
        window.pageEditor.getViewportManager().settlePreviewLayout();
      }
    }

    panelVisibilityToggles.forEach(function(toggle) {
      updatePanelToggle(toggle, localStorage.getItem(toggle.storageKey) === 'true');
      toggle.button.addEventListener('click', function() {
        const isHidden = !editorContainerElement.classList.contains(toggle.hiddenClass);
        updatePanelToggle(toggle, isHidden);
        localStorage.setItem(toggle.storageKey, String(isHidden));
      });
    });

    // Dark Mode Toggle
    const darkModeToggleMenu = document.getElementById('dark-mode-toggle-menu');
    const editorWrapper = document.getElementById('visual-page-editor-wrapper');
    
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('editor-theme') || 'light';
    if (savedTheme === 'dark') {
      editorWrapper.setAttribute('data-theme', 'dark');
      const iconElement = darkModeToggleMenu.querySelector('i');
      if (iconElement) {
        iconElement.className = '${font:far()} fa-sun';
      }
    }
    
    darkModeToggleMenu.addEventListener('click', function(e) {
      e.preventDefault();
      const currentTheme = editorWrapper.getAttribute('data-theme');
      const iconElement = darkModeToggleMenu.querySelector('i');
      if (currentTheme === 'dark') {
        editorWrapper.removeAttribute('data-theme');
        if (iconElement) {
          iconElement.className = '${font:far()} fa-moon';
        }
        localStorage.setItem('editor-theme', 'light');
      } else {
        editorWrapper.setAttribute('data-theme', 'dark');
        if (iconElement) {
          iconElement.className = '${font:far()} fa-sun';
        }
        localStorage.setItem('editor-theme', 'dark');
      }
    });
    
    // Properties Panel Resizing
    const propertiesPanelElement = document.getElementById('properties-panel');
    const resizeHandle = document.getElementById('properties-panel-resize-handle');
    let isResizing = false;
    let startX = 0;
    let startWidth = 0;
    
    resizeHandle.addEventListener('mousedown', function(e) {
      isResizing = true;
      startX = e.clientX;
      startWidth = parseInt(window.getComputedStyle(propertiesPanelElement).width, 10);
      resizeHandle.classList.add('resizing');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });
    
    document.addEventListener('mousemove', function(e) {
      if (!isResizing) return;
      
      const diff = startX - e.clientX; // Reverse because we're resizing from left
      const newWidth = startWidth + diff;
      const minWidth = 200;
      const maxWidth = 600;
      
      if (newWidth >= minWidth && newWidth <= maxWidth) {
        propertiesPanelElement.style.width = newWidth + 'px';
      }
    });
    
    document.addEventListener('mouseup', function() {
      if (isResizing) {
        isResizing = false;
        resizeHandle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        // Save width preference
        localStorage.setItem('properties-panel-width', propertiesPanelElement.style.width);
      }
    });
    
    // Restore saved width
    const savedWidth = localStorage.getItem('properties-panel-width');
    if (savedWidth) {
      propertiesPanelElement.style.width = savedWidth;
    }
    
  });
</script>
