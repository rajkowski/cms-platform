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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<%@ taglib prefix="property" uri="/WEB-INF/tlds/property-tags.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-page-editor.css" />
</g:compress>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-document-editor.css" />
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/apps-menu-controller.js"></script>
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/widgets/document-editor/document-library-manager.js"></script>
  <script src="${ctx}/javascript/widgets/document-editor/document-file-manager.js"></script>
  <script src="${ctx}/javascript/widgets/document-editor/folder-details-manager.js"></script>
  <script src="${ctx}/javascript/widgets/document-editor/folder-permissions-manager.js"></script>
  <script src="${ctx}/javascript/widgets/document-editor/document-properties-manager.js"></script>
  <script src="${ctx}/javascript/widgets/document-editor/document-editor-main.js"></script>
</g:compress>
<div id="visual-document-editor-wrapper">
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="${font:far()} ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>

  <!-- Toolbar -->
  <div id="editor-toolbar">
    <div class="titlebar-left">
      <%@include file="editor-workspace-switcher.jspf" %>
      <c:set var="editorName" value="Files" />
      <c:set var="activeApp" value="documents" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>

    <!-- Left Section -->
    <div class="toolbar-section left">
      <button id="new-folder-btn" class="button tiny success no-gap radius"><i class="${font:far()} fa-folder-plus"></i> New Repository</button>
    </div>

    <!-- Center Section -->
    <div class="toolbar-section center">
      <span id="unsaved-indicator"><i class="${font:far()} fa-exclamation-triangle"></i> Unsaved changes</span>
    </div>

    <!-- Right Section -->
    <div class="toolbar-section right">
      <div id="loading-indicator" style="display: none;">
        <i class="${font:far()} fa-spinner fa-spin"></i>
      </div>
    </div>

    <!-- App Grid -->
    <div class="titlebar-right">
      <a href="#" id="dark-mode-toggle-menu" class="titlebar-btn apps-btn" title="Toggle Dark Mode">
        <i class="${font:far()} fa-moon"></i>
      </a>
      <%@include file="editor-site-exit.jspf" %>
    </div>
  </div>

  <div id="visual-document-editor-container">
    <!-- Left Panel -->
    <div id="document-library-panel">
      <div class="panel-header">
        <h3>Repositories</h3>
        <div class="search-container">
          <input type="text" id="document-search" placeholder="Search repositories..." />
        </div>
      </div>
      <div id="folder-list-container">
        <div class="empty-state">Loading...</div>
      </div>
    </div>

    <!-- Middle Panel -->
    <div id="document-browser-panel">
      <div id="file-drop-overlay" class="file-drop-overlay" style="display: none;">
        <div class="drop-message">
          <i class="${font:far()} fa-cloud-upload-alt"></i>
          <p>Drop files here to upload</p>
        </div>
      </div>
      <div class="panel-header">
        <h3 id="document-browser-title">Files</h3>
        <div id="breadcrumb-navigation" style="display: none">
          <nav class="breadcrumbs">
            <button id="breadcrumb-root" class="breadcrumb-link">Repository</button>
            <span id="breadcrumb-path"></span>
          </nav>
        </div>
        <div id="file-toolbar">
          <button id="new-subfolder-btn" class="button tiny success no-gap radius" disabled><i class="${font:far()} fa-folder-plus"></i> New Folder</button>
          <button id="import-doc-btn" class="button tiny primary no-gap radius" disabled><i class="${font:far()} fa-upload"></i> Upload Files</button>
          <button id="new-url-btn" class="button tiny primary no-gap radius" disabled><i class="${font:far()} fa-link"></i> Add URL</button>
          <button id="reload-files-btn" class="button tiny secondary no-gap radius" disabled><i class="${font:far()} fa-sync"></i> Reload</button>
          <button id="file-error-toggle" class="button tiny secondary no-gap radius" type="button" aria-pressed="false" title="Show only files with errors">
            <i class="${font:far()} fa-triangle-exclamation"></i> Errors only
          </button>
          <div id="file-view-toggle" class="button-group small" role="group" aria-label="File view">
            <button id="file-icon-view-btn" class="button tiny secondary active" type="button" data-view-mode="icons" aria-pressed="true" title="Icon view" aria-label="Icon view">
              <i class="${font:fas()} fa-table-cells-large"></i>
            </button>
            <button id="file-list-view-btn" class="button tiny secondary" type="button" data-view-mode="list" aria-pressed="false" title="List view" aria-label="List view">
              <i class="${font:fas()} fa-list"></i>
            </button>
          </div>
          <input type="text" id="file-search" class="property-input" placeholder="Search files..." />
        </div>
      </div>
      <div id="file-list-container">
        <table id="file-table" class="file-table" style="display: none;">
          <thead>
            <tr>
              <th>Title</th>
              <th>Version</th>
              <th>Type</th>
              <th>Size</th>
              <th>Downloads</th>
              <th>Modified</th>
            </tr>
          </thead>
          <tbody>
            <tr><td colspan="6" class="empty-state">Select a folder to view files</td></tr>
          </tbody>
        </table>
        <div id="file-icon-grid" class="file-icon-grid" style="display: grid;" aria-label="Files and folders"></div>
      </div>
    </div>

    <!-- Right Panel -->
    <div id="document-properties-panel">
      <div id="properties-panel-resize-handle"></div>
      <div class="panel-header">
        <h3 id="properties-panel-title">File Details</h3>
      </div>
      <div id="properties-tabs" class="tab-navigation" style="display: none;">
        <button class="tab-btn active" data-tab="details" title="Details">Details</button>
        <button class="tab-btn" data-tab="permissions" title="Permissions">Permissions</button>
        <button class="tab-btn" data-tab="analytics" title="Analytics">Analytics</button>
      </div>

      <!-- Repository (Parent Folder) Properties -->
      <div id="repository-properties-section" style="display: none;">
        <div class="properties-section">
          <h4>Repository Properties</h4>
          <div class="form-group">
            <label for="repo-name-display">Name</label>
            <input type="text" id="repo-name-display" class="property-input" readonly />
          </div>
          <div class="form-group">
            <label for="repo-summary-display">Summary</label>
            <textarea id="repo-summary-display" class="property-input" readonly rows="3"></textarea>
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="repo-enabled" /> Enabled
            </label>
          </div>
          <button class="button tiny primary" id="edit-repo-properties-btn">Edit Properties</button>
        </div>

        <div class="properties-section">
          <h4>Categories</h4>
          <div id="repo-categories-list">
            <p class="empty-state">No categories</p>
          </div>
          <button class="button tiny secondary" id="add-repo-category-btn">Add Category</button>
        </div>

        <div class="properties-section">
          <h4>Permissions</h4>
          <div id="repo-permissions-list">
            <p class="empty-state">No group permissions</p>
          </div>
          <button class="button tiny secondary" id="add-repo-permission-btn">Add Group Access</button>
        </div>
      </div>

      <div id="folder-details-tab" style="display: none;"></div>
      <div id="folder-permissions-tab" style="display: none;"></div>
      <div id="folder-analytics-tab" style="display: none;"></div>

      <!-- Subfolder Properties -->
      <div id="subfolder-properties-section" style="display: none;">
        <div class="properties-section">
          <h4>Folder Properties</h4>
          <div class="form-group">
            <label for="subfolder-name-display">Name</label>
            <input type="text" id="subfolder-name-display" class="property-input" readonly />
          </div>
          <div class="form-group">
            <label for="subfolder-summary-display">Summary</label>
            <textarea id="subfolder-summary-display" class="property-input" readonly rows="3"></textarea>
          </div>
          <div class="form-group">
            <label for="subfolder-start-date-display">Start Date</label>
            <input type="date" id="subfolder-start-date-display" class="property-input" readonly />
          </div>
          <button class="button tiny primary" id="edit-subfolder-properties-btn">Edit Properties</button>
        </div>
      </div>

      <!-- File Properties -->
      <div id="file-properties-section" style="display: none;">
        <div id="document-properties-content">
          <div class="empty-state">Select a file to view details</div>
        </div>
      </div>

      <div id="file-versions-tab" style="display: none;">
        <div class="versions-toolbar">
          <button id="save-version-btn" class="button tiny no-gap radius"><i class="${font:far()} fa-save"></i> Save Version</button>
        </div>
        <div id="versions-list-container">
          <div class="empty-state">No versions available</div>
        </div>
      </div>
    </div>
  </div>
</div>

<input type="file" id="file-upload-input" style="display: none;" multiple />

<!-- New Folder (Repository) Modal -->
<div id="new-folder-modal" class="reveal editor-themed-modal" data-reveal>
  <h3>Create Repository</h3>
  <form id="new-folder-form">
    <div class="form-group">
      <label for="folder-name">Repository Name <span class="required">*</span></label>
      <input type="text" id="folder-name" required placeholder="Enter repository name" />
    </div>

    <div class="form-group">
      <label for="folder-summary">Summary</label>
      <textarea id="folder-summary" placeholder="Enter optional summary" rows="3"></textarea>
    </div>

    <fieldset>
      <legend>Guest Access</legend>
      <label>
        <input type="checkbox" id="folder-guest-public" /> Allow Guests to View (Public)
      </label>
    </fieldset>

    <div class="form-group">
      <label for="folder-user-privacy">Logged-In Users Access <span class="required">*</span></label>
      <select id="folder-user-privacy" required>
        <option value="">-- Select Access Level --</option>
        <option value="public">All Files</option>
        <option value="private">Own Files Only</option>
        <option value="protected">No Files - Drop Box Only</option>
      </select>
    </div>

    <fieldset id="folder-group-permissions-fieldset">
      <legend>User Group Access</legend>
      <p class="help-text">Configure access for specific user groups. Leave unchecked to use the default user access above.</p>
      <table id="folder-group-permissions-table" class="folder-group-table">
        <thead>
          <tr>
            <th>Group</th>
            <th>Access Level</th>
            <th>Add</th>
            <th>Edit</th>
            <th>Delete</th>
          </tr>
        </thead>
        <tbody id="folder-group-permissions-body">
          <tr><td colspan="5" class="empty-state">Loading groups...</td></tr>
        </tbody>
      </table>
    </fieldset>

    <div class="button-group">
      <button type="button" id="save-folder-btn" class="button primary">Create Repository</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<!-- New Subfolder Modal -->
<div id="new-subfolder-modal" class="reveal editor-themed-modal" data-reveal>
  <h3>Create Folder</h3>
  <form id="new-subfolder-form">
    <div class="form-group">
      <label for="subfolder-name">Folder Name <span class="required">*</span></label>
      <input type="text" id="subfolder-name" required placeholder="Enter folder name" />
    </div>

    <div class="form-group">
      <label for="subfolder-summary">Summary</label>
      <textarea id="subfolder-summary" placeholder="Enter folder summary (optional)" rows="3"></textarea>
    </div>

    <div class="form-group">
      <label for="subfolder-start-date">Start Date (Optional)</label>
      <input type="date" id="subfolder-start-date" />
    </div>

    <div class="button-group">
      <button type="button" id="save-subfolder-btn" class="button primary">Create Folder</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<!-- Folder Group Modal -->
<div id="folder-group-modal" class="reveal" data-reveal>
  <h3 id="folder-group-modal-title">Add Group Access</h3>
  <form id="folder-group-form">
    <div class="form-group">
      <label for="folder-group-select">Group</label>
      <select id="folder-group-select" required>
        <option value="">-- Select Group --</option>
      </select>
    </div>
    
    <div class="form-group">
      <label for="folder-group-privacy-type">Access Type</label>
      <select id="folder-group-privacy-type">
        <option value="0">No Access</option>
        <option value="1">Public (All Files)</option>
        <option value="2">Protected (Require File Token)</option>
        <option value="3">Protected (Write Only)</option>
        <option value="4">Private (Own Files)</option>
      </select>
    </div>

    <fieldset>
      <legend>Permissions</legend>
      <label>
        <input type="checkbox" id="folder-group-add-permission" /> Can Add Files
      </label>
      <label>
        <input type="checkbox" id="folder-group-edit-permission" /> Can Edit Files
      </label>
      <label>
        <input type="checkbox" id="folder-group-delete-permission" /> Can Delete Files
      </label>
    </fieldset>

    <div class="button-group">
      <button type="button" id="save-folder-group-btn" class="button primary">Save</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div id="upload-modal" class="reveal" data-reveal>
  <h3>Upload Files</h3>
  <div id="upload-progress" style="display: none;">
    <progress id="upload-progress-bar" max="100" value="0"></progress>
    <p id="upload-status">Uploading...</p>
  </div>
  <div id="upload-success" style="display: none;">
    <p><i class="fas fa-check-circle" style="color: green;"></i> Files uploaded successfully!</p>
  </div>
  <div id="upload-error" style="display: none;">
    <p style="color: red;"><i class="fas fa-exclamation-circle"></i> <span id="upload-error-message"></span></p>
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div id="unsaved-changes-modal" class="reveal" data-reveal>
  <h3>Unsaved Changes</h3>
  <p>You have unsaved changes. Do you want to save them before continuing?</p>
  <div class="button-group">
    <button id="save-and-continue-btn" class="button primary">Save &amp; Continue</button>
    <button id="discard-changes-btn" class="button alert">Discard</button>
    <button class="button secondary" data-close>Cancel</button>
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<!-- Add URL Modal -->
<div id="add-url-modal" class="reveal editor-themed-modal" data-reveal>
  <h3>Add URL Link</h3>
  <form id="add-url-form">
    <div class="form-group">
      <label for="url-link">URL <span class="required">*</span></label>
      <input type="url" id="url-link" required placeholder="https://" />
    </div>
    <div class="form-group">
      <label for="url-title">Title</label>
      <input type="text" id="url-title" placeholder="Link title (optional)" />
    </div>
    <div class="button-group">
      <button type="button" id="save-url-btn" class="button primary">Add Link</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<!-- Update URL Version Modal -->
<div id="update-url-version-modal" class="reveal" data-reveal>
  <h3>Update URL Version</h3>
  <form id="update-url-version-form">
    <div class="form-group">
      <label for="update-url-link">URL <span class="required">*</span></label>
      <input type="url" id="update-url-link" required placeholder="https://" />
    </div>
    <div class="form-group">
      <label for="update-url-version">Version</label>
      <input type="text" id="update-url-version" placeholder="e.g. 2.0 (optional)" />
    </div>
    <div class="button-group">
      <button type="button" id="save-url-version-btn" class="button primary">Update URL</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<!-- Move File Modal -->
<div id="move-file-modal" class="reveal" data-reveal>
  <h3>Move File</h3>
  <form id="move-file-form">
    <div class="form-group">
      <label for="move-target-folder">Destination Repository <span class="required">*</span></label>
      <select id="move-target-folder" required>
        <option value="">-- Select Repository --</option>
      </select>
    </div>
    <div class="form-group" id="move-target-subfolder-group" style="display:none;">
      <label for="move-target-subfolder">Destination Folder (Optional)</label>
      <select id="move-target-subfolder">
        <option value="">-- Root of Repository --</option>
      </select>
    </div>
    <div class="button-group">
      <button type="button" id="confirm-move-btn" class="button primary">Move</button>
      <button type="button" class="button secondary" data-close>Cancel</button>
    </div>
  </form>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<script>
  const documentEditorConfig = {
    token: '<c:out value="${userSession.formToken}" />',
    apiBaseUrl: '${ctx}/json',
    contextPath: '${ctx}',
    returnPage: '<c:out value="${returnPage}" />',
    selectedFolderId: <c:out value="${selectedFolderId}" default="-1" />,
    selectedFileId: <c:out value="${selectedFileId}" default="-1" />,
    userId: <c:out value="${userSession.userId}" default="-1" />
  };

  document.addEventListener('DOMContentLoaded', function() {
    setupAppsMenu();
    setupEditorAppSwitcher();

    const savedTheme = localStorage.getItem('editor-theme');
    if (savedTheme === 'dark') {
      document.documentElement.dataset.theme = 'dark';
      const darkModeIcon = document.querySelector('#dark-mode-toggle-menu i');
      if (darkModeIcon) {
        darkModeIcon.classList.replace('fa-moon', 'fa-sun');
      }
    }
    const documentEditor = new DocumentEditor(documentEditorConfig);
    documentEditor.init();
    
    // Properties Panel Resizing
    const propertiesPanelElement = document.getElementById('document-properties-panel');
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
        localStorage.setItem('document-properties-panel-width', propertiesPanelElement.style.width);
      }
    });
    
    // Restore saved width
    const savedWidth = localStorage.getItem('document-properties-panel-width');
    if (savedWidth) {
      propertiesPanelElement.style.width = savedWidth;
    }
  });
</script>
