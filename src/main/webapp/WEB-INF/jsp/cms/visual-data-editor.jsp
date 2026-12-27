<%--
  ~ Copyright 2026 Matt Rajkowski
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
<c:set var="viewMode" value="${viewMode}" scope="request"/>
<web:stylesheet package="spectrum" file="spectrum.css" />
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-page-editor.css" />
</g:compress>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-data-editor.css" />
</g:compress>
<div id="visual-data-editor-wrapper">
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="${font:far()} ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>

  <!-- Toolbar -->
  <div id="editor-toolbar">
    <div class="titlebar-left">
      <%@include file="editor-workspace-switcher.jspf" %>
      <c:set var="editorName" value="Data" />
      <c:set var="activeApp" value="data" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>

    <!-- Left Section -->
    <div class="toolbar-section left">
      <button id="new-collection-btn" class="button tiny primary no-gap radius"><i class="${font:far()} fa-folder-plus"></i> New Collection</button>
      <button id="new-dataset-btn" class="button tiny primary no-gap radius"><i class="${font:far()} fa-file-import"></i> New Dataset</button>
      <button id="reload-btn" class="button tiny secondary no-gap radius"><i class="${font:far()} fa-sync"></i> Reload</button>
    </div>

    <!-- Center Section -->
    <div class="toolbar-section center">
      <span id="editor-current-label" class="editor-current-label">Choose a collection or dataset</span>
    </div>

    <!-- Right Section -->
    <div class="toolbar-section right">
      <div id="loading-indicator" style="display: none;">
        <i class="${font:far()} fa-spinner fa-spin"></i>
      </div>
    </div>

    <div class="titlebar-right">
      <button type="button" id="toggle-left-panel" class="titlebar-btn panel-toggle-btn" title="Hide Left Panel" aria-label="Hide Left Panel" aria-controls="data-library-panel" aria-pressed="true">
        <svg class="panel-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="3.5" width="19" height="17" rx="2"></rect>
          <path d="M8.5 4v16"></path>
          <path class="panel-toggle-fill" d="M3.5 4.5h4v15h-4z"></path>
        </svg>
      </button>
      <button type="button" id="toggle-right-panel" class="titlebar-btn panel-toggle-btn" title="Hide Right Panel" aria-label="Hide Right Panel" aria-controls="data-properties-panel" aria-pressed="true">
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
  
  <!-- Main Data Editor Container - 3 Panel Layout -->
  <div id="visual-data-editor-container">
    
    <!-- Left Panel: Library Browser -->
    <div id="data-library-panel">
      <div class="library-tabs-container">
        <ul class="tabs-nav">
          <li><a href="#collections-tab" class="active">Collections <span id="collections-count" class="tab-count"></span></a></li>
          <li><a href="#datasets-tab">Datasets <span id="datasets-count" class="tab-count"></span></a></li>
        </ul>

        <!-- Collections Tab -->
        <div id="collections-tab" class="tab-content active">
          <div style="margin-bottom: 15px;">
            <input type="text" id="collections-search" class="property-input" placeholder="Search collections..." style="width: 100%; padding: 10px; font-size: 14px;" />
          </div>
          <div id="collections-error" style="display: none;"></div>
          <div id="collections-empty" style="display: none;">
            <p>No collections available</p>
            <button id="create-first-collection-btn" class="button tiny expanded success radius">Create Your First Collection</button>
          </div>
          <ul id="collections-list" class="data-list">
            <!-- Collections will be dynamically inserted here -->
          </ul>
        </div>

        <!-- Datasets Tab -->
        <div id="datasets-tab" class="tab-content">
          <div style="margin-bottom: 15px;">
            <input type="text" id="datasets-search" class="property-input" placeholder="Search datasets..." style="width: 100%; padding: 10px; font-size: 14px;" />
          </div>
          <div id="datasets-error" style="display: none;"></div>
          <div id="datasets-empty" style="display: none;">
            <p>No datasets available</p>
            <button id="create-first-dataset-btn" class="button tiny expanded primary radius">Import Your First Dataset</button>
          </div>
          <ul id="datasets-list" class="data-list">
            <!-- Datasets will be dynamically inserted here -->
          </ul>
        </div>
      </div>
    </div>
    
    <!-- Center Panel: Editor Canvas / Preview -->
    <div id="data-editor-canvas">
      <div class="empty-canvas">
        <i class="${font:far()} fa-database fa-3x margin-bottom-10"></i>
        <h5>Welcome to the Data Editor</h5>
        <p>Select a collection or dataset from the left panel to get started</p>
        <p style="margin-top: 20px;">Or create something new:</p>
        <div style="margin-top: 15px;">
          <button class="button radius success new-collection-action">
            <i class="${font:far()} fa-folder-plus"></i> Create Collection
          </button>
          <button class="button radius primary import-dataset-action">
            <i class="${font:far()} fa-file-import"></i> Import Dataset
          </button>
        </div>
      </div>
    </div>
    
    <!-- Right Panel: Properties and Options -->
    <div id="data-properties-panel">
      <div id="properties-panel-resize-handle"></div>
      
      <!-- Right Panel Tabs -->
      <div class="right-panel-tabs-container">
        <ul class="tabs-nav right-panel-tabs-nav">
          <li><a href="#records-tab" class="active" data-tab="records">Records</a></li>
          <li><a href="#source-tab" data-tab="source">Source</a></li>
        </ul>
        
        <!-- Records Tab Content -->
        <div id="records-tab" class="tab-content right-panel-tab-content active" data-tab="records">
          <div id="records-tab-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">Record list and preview will appear here</p>
          </div>
        </div>

        <!-- Source Tab Content -->
        <div id="source-tab" class="tab-content right-panel-tab-content" data-tab="source">
          <div id="source-tab-content">
            <p style="color: var(--editor-text-muted); font-size: 14px;">Select a dataset to view its source</p>
          </div>
        </div>
      </div>
    </div>

  </div>

  <div id="new-collection-modal" class="modal-overlay data-editor-modal" aria-hidden="true">
    <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="new-collection-title">
      <button type="button" class="modal-close" aria-label="Close new collection dialog">&times;</button>
      <div class="data-modal-heading">
        <div class="data-modal-icon collection"><i class="${font:far()} fa-folder-plus"></i></div>
        <div>
          <h4 id="new-collection-title">Create a New Collection</h4>
          <p>Organize records, fields, and permissions in a new collection.</p>
        </div>
      </div>
      <form id="new-collection-form">
        <div class="property-group">
          <label class="property-label" for="collection-name">Collection Name <span class="required">*</span></label>
          <input type="text" id="collection-name" name="name" class="property-input" placeholder="Enter collection name" required autocomplete="off" />
          <small class="help-text">A descriptive name for your collection.</small>
        </div>
        <div class="property-group">
          <label class="property-label" for="collection-unique-id">Unique ID</label>
          <input type="text" id="collection-unique-id" name="uniqueId" class="property-input" maxlength="255" pattern="[a-z0-9-]+" title="Use only lowercase letters, numbers, and dashes" placeholder="Auto-generated from the name" autocomplete="off" />
          <small class="help-text">Leave blank to generate a unique, URL-safe ID.</small>
        </div>
        <div class="property-group">
          <label class="property-label" for="collection-description">Description</label>
          <textarea id="collection-description" name="description" class="property-input" rows="3" placeholder="Describe this collection"></textarea>
        </div>
        <label class="data-modal-checkbox">
          <input type="checkbox" id="collection-allows-guests" name="allowsGuests" />
          <span><strong>Allow guest access</strong><small>Guests can view all collection records in read-only mode.</small></span>
        </label>
        <div class="data-modal-actions">
          <button type="button" class="button secondary radius modal-cancel">Cancel</button>
          <button type="submit" class="button success radius"><i class="${font:far()} fa-folder-plus"></i> Create Collection</button>
        </div>
      </form>
    </div>
  </div>

  <div id="import-dataset-modal" class="modal-overlay data-editor-modal" aria-hidden="true">
    <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="import-dataset-title">
      <button type="button" class="modal-close" aria-label="Close dataset import dialog">&times;</button>
      <div class="data-modal-heading">
        <div class="data-modal-icon dataset"><i class="${font:far()} fa-file-import"></i></div>
        <div>
          <h4 id="import-dataset-title">Import Dataset</h4>
          <p>Import a source, verify its parsed data, then connect it to a collection.</p>
        </div>
      </div>
      <form id="import-dataset-form">
        <div class="import-journey-summary" aria-label="Import workflow">
          <span class="active"><strong>1</strong> Import</span>
          <span><strong>2</strong> Verify data</span>
          <span><strong>3</strong> Connect &amp; map</span>
        </div>
        <div class="property-group">
          <label class="property-label" for="dataset-name">Dataset Name <span class="required">*</span></label>
          <input type="text" id="dataset-name" name="name" class="property-input" placeholder="Enter dataset name" required autocomplete="off" />
        </div>
        <div class="property-group">
          <span class="property-label">Import Source</span>
          <div class="import-source-options">
            <label class="radio-label">
              <input type="radio" name="import-source" value="file" checked />
              <i class="${font:far()} fa-file-upload"></i>
              <strong>Upload File</strong>
              <small>From your device</small>
            </label>
            <label class="radio-label">
              <input type="radio" name="import-source" value="url" />
              <i class="${font:far()} fa-link"></i>
              <strong>Remote URL</strong>
              <small>From a web address</small>
            </label>
          </div>
        </div>
        <div id="file-upload-section" class="property-group">
          <label class="property-label" for="dataset-file">Select File <span class="required">*</span></label>
          <input type="file" id="dataset-file" name="file" class="property-input" accept=".csv,.tsv,.json,.geojson,.xml,.rss" />
          <small class="help-text">Supported formats: CSV, TSV, JSON, GeoJSON, XML, and RSS.</small>
        </div>
        <div id="url-section" style="display:none;">
          <div class="property-group">
            <label class="property-label" for="dataset-url">Data Source URL <span class="required">*</span></label>
            <input type="url" id="dataset-url" name="sourceUrl" class="property-input" placeholder="https://example.com/data.csv" />
            <small class="help-text">The URL must be publicly accessible to the CMS.</small>
          </div>
          <div class="property-group">
            <div class="data-request-header-heading">
              <div>
                <span class="property-label">Request Headers</span>
                <small class="help-text">Optional headers for authentication or custom requests.</small>
              </div>
              <button type="button" class="button tiny secondary radius" id="add-import-request-header-btn"><i class="${font:far()} fa-plus"></i> Add Header</button>
            </div>
            <div id="import-request-headers-container">
              <div class="empty-headers">No headers configured</div>
            </div>
          </div>
        </div>
        <div class="property-group">
          <label class="property-label" for="dataset-file-type">File Format</label>
          <select id="dataset-file-type" name="fileType" class="property-input">
            <option value="">Detect from file or URL</option>
            <option value="text/csv">CSV</option>
            <option value="text/tab-separated-values">TSV</option>
            <option value="application/json">JSON</option>
            <option value="application/vnd.geo+json">GeoJSON</option>
            <option value="application/rss+xml">XML / RSS</option>
          </select>
        </div>
        <div class="data-modal-actions">
          <button type="button" class="button secondary radius modal-cancel">Cancel</button>
          <button type="submit" class="button primary radius"><i class="${font:far()} fa-file-import"></i> Import Dataset</button>
        </div>
      </form>
    </div>
  </div>
</div>

<!-- JavaScript for Data Editor -->
<g:compress>
  <script src="${ctx}/javascript/apps-menu-controller.js"></script>
  <script src="${ctx}/javascript/icon-picker-modal.js"></script>
  <script src="${ctx}/javascript/page-link-picker-modal.js"></script>
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/widgets/editor/visual-data-editor.js"></script>
</g:compress>

<script>
  // Initialize the Visual Data Editor
  document.addEventListener('DOMContentLoaded', function() {
    setupAppsMenu();
    setupEditorAppSwitcher();

    if (typeof VisualDataEditor !== 'undefined') {
      const editor = new VisualDataEditor({
        token: '<c:out value="${userSession.formToken}" />',
        viewMode: '<c:out value="${viewMode}"/>',
        uniqueId: '<c:out value="${uniqueId}"/>',
        collectionId: '<c:out value="${collectionId}"/>',
        datasetId: '<c:out value="${datasetId}"/>',
        contextPath: '<c:out value="${ctx}"/>'
      });
      editor.init();
    }
  });
</script>
