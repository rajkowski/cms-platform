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
<web:stylesheet package="spectrum" file="spectrum.css" />
<web:script package="spectrum" file="spectrum.js" />
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-page-editor.css" />
</g:compress>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/visual-image-editor.css" />
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/apps-menu-controller.js"></script>
</g:compress>
<g:compress>
  <script src="${ctx}/javascript/widgets/image-editor/image-library-manager.js"></script>
  <script src="${ctx}/javascript/widgets/image-editor/image-viewer-manager.js"></script>
  <script src="${ctx}/javascript/widgets/image-editor/image-properties-manager.js"></script>
  <script src="${ctx}/javascript/widgets/image-editor/image-editor-main.js"></script>
</g:compress>
<div id="visual-image-editor-wrapper">
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="${font:far()} ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>

  <!-- Toolbar -->
  <div id="editor-toolbar">
    <div class="titlebar-left">
      <a href="${ctx}/"><img src="${ctx}/images/favicon.png" alt="Logo" /></a>
      <c:set var="editorName" value="Images" />
      <c:set var="activeApp" value="images" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>

    <!-- Left Section -->
    <div class="toolbar-section left">
      <button id="import-btn" class="button tiny primary no-gap radius" title="Import Image"><i class="${font:far()} fa-upload"></i> Import</button>
      <button id="new-from-clipboard-btn" class="button tiny primary no-gap radius" title="New from Clipboard"><i class="${font:far()} fa-clipboard"></i> From Clipboard</button>
      <c:if test="${stockPhotoEnabled}">
        <button id="new-from-stock-btn" class="button tiny success no-gap radius" title="New from Stock Photo"><i class="${font:far()} fa-images"></i> Stock Photo...</button>
      </c:if>
    </div>

    <!-- Center Section -->
    <div class="toolbar-section center">
      <button id="reload-btn" class="button tiny secondary no-gap radius" title="Reload"><i class="${font:far()} fa-sync"></i> Reload</button>
    </div>

    <!-- Right Section -->
    <div class="toolbar-section right">
      <div id="loading-indicator" style="display: none;">
        <i class="${font:far()} fa-spinner fa-spin"></i>
      </div>
    </div>

    <div class="titlebar-right">
      <a href="#" id="dark-mode-toggle-menu" class="titlebar-btn apps-btn" title="Toggle Dark Mode">
        <i class="${font:far()} fa-moon"></i>
      </a>
      <%@include file="editor-site-exit.jspf" %>
    </div>
  </div>
  
  <!-- Main Editor Container -->
  <div id="visual-image-editor-container">
    
    <!-- Left Panel: Image Library -->
    <div id="image-library-panel">
      <div class="panel-header">
        <h3>Image Library <span id="image-count-badge" class="badge secondary">0</span></h3>
        <div class="search-container">
          <input type="text" id="image-search" placeholder="Search images..." />
        </div>
      </div>
      <div id="image-list-container">
        <!-- Images will be dynamically loaded here -->
        <div class="image-grid">
          <div class="loading-message">
            <i class="${font:far()} fa-spinner fa-spin"></i>
            <p>Loading images...</p>
          </div>
        </div>
      </div>
      <div id="image-pagination">
        <!-- Pagination controls will be added here -->
      </div>
    </div>
    
    <!-- Middle Panel: Image Viewer/Editor -->
    <div id="image-viewer-panel">
      <div class="panel-header">
        <div class="image-viewer-heading">
          <h3 id="image-viewer-title">Select an Image</h3>
          <span id="image-viewer-file-size" class="image-viewer-file-size"></span>
        </div>
        <div id="image-tools">
          <button id="save-image-btn" class="tool-btn primary" title="Save" disabled><i class="${font:far()} fa-save"></i> Save</button>
          <%-- <button id="reset-btn" class="tool-btn" title="Reset Image Changes" disabled><i class="${font:far()} fa-times-circle"></i> Reset</button> --%>
          <button id="create-thumbnail-btn" class="tool-btn" title="Create Thumbnail (240x240)" disabled><i class="${font:far()} fa-image"></i> Thumbnail</button>
          <div class="tool-divider"></div>
          <button id="crop-selection-btn" class="tool-btn" title="Crop and Rotate" aria-pressed="false" disabled><i class="${font:far()} fa-crop"></i> Crop</button>
          <button id="adjustments-btn" class="tool-btn" title="Adjustments" disabled><i class="${font:far()} fa-sliders-h"></i> Adjust</button>
          <button id="scale-down-btn" class="tool-btn" title="Scale Down" aria-pressed="false" disabled><i class="${font:far()} fa-compress"></i> Scale</button>
          <button id="focal-point-btn" class="tool-btn" title="Choose the image focal point" aria-pressed="false" disabled><i class="${font:far()} fa-crosshairs"></i></button>
          <%-- <button id="copy-selection-btn" class="tool-btn" title="Copy selection to clipboard" disabled><i class="${font:far()} fa-copy"></i> Copy</button> --%>
          <div class="tool-divider"></div>
          <button id="zoom-in-btn" class="tool-btn" title="Zoom In" disabled><i class="${font:far()} fa-search-plus"></i></button>
          <button id="zoom-out-btn" class="tool-btn" title="Zoom Out" disabled><i class="${font:far()} fa-search-minus"></i></button>
          <button id="zoom-fit-btn" class="tool-btn" title="Zoom to Fit" disabled><i class="${font:far()} fa-expand"></i></button>
          <button id="zoom-actual-btn" class="tool-btn" title="Actual Size" disabled>1:1</button>
        </div>
      </div>
      <div id="image-editor-workspace">
      <div id="image-viewer-content">
        <div class="no-image-selected">
          <i class="${font:far()} fa-image fa-5x"></i>
          <p>Select an image from the library to begin editing</p>
        </div>
        <div id="image-canvas-container" style="display: none;">
          <div id="image-canvas-stage">
            <canvas id="image-canvas"></canvas>
            <span id="focal-point-marker" class="focal-point-marker" aria-hidden="true" data-custom="false"></span>
          </div>
        </div>
      </div>
      
      <!-- Adjustments Panel -->
      <div id="adjustments-panel" style="display: none;">
        <h4>Image Adjustments</h4>
        <div class="adjustment-control">
          <label>Brightness</label>
          <input type="range" id="brightness-slider" min="-100" max="100" value="0" />
          <span id="brightness-value">0</span>
        </div>
        <div class="adjustment-control">
          <label>Contrast</label>
          <input type="range" id="contrast-slider" min="-100" max="100" value="0" />
          <span id="contrast-value">0</span>
        </div>
        <div class="adjustment-control">
          <label>Saturation</label>
          <input type="range" id="saturation-slider" min="-100" max="100" value="0" />
          <span id="saturation-value">0</span>
        </div>
        
        <!-- Levels Section -->
        <div class="adjustment-section">
          <h5>Levels</h5>
          <div class="histogram-container">
            <canvas id="histogram-canvas" width="260" height="100"></canvas>
          </div>
          <div class="levels-controls">
            <div class="adjustment-control">
              <label>Input Black <span id="input-black-value">0</span></label>
              <input type="range" id="input-black-slider" min="0" max="255" value="0" />
            </div>
            <div class="adjustment-control">
              <label>Input White <span id="input-white-value">255</span></label>
              <input type="range" id="input-white-slider" min="0" max="255" value="255" />
            </div>
            <div class="adjustment-control">
              <label>Gamma <span id="gamma-value">1.00</span></label>
              <input type="range" id="gamma-slider" min="10" max="300" value="100" step="1" />
            </div>
            <div class="adjustment-control">
              <label>Output Black <span id="output-black-value">0</span></label>
              <input type="range" id="output-black-slider" min="0" max="255" value="0" />
            </div>
            <div class="adjustment-control">
              <label>Output White <span id="output-white-value">255</span></label>
              <input type="range" id="output-white-slider" min="0" max="255" value="255" />
            </div>
          </div>
        </div>

        <div class="adjustment-controls">
          <button id="apply-adjustments-btn" class="button tiny success no-gap">Apply</button>
          <button id="cancel-adjustments-btn" class="button tiny secondary no-gap">Cancel</button>
        </div>
      </div>

      <!-- Crop Panel -->
      <div id="crop-panel" style="display: none;">
            <h4>Crop &amp; Rotate</h4>
            <div class="crop-control">
              <label for="crop-aspect-ratio">Aspect Ratio</label>
              <select id="crop-aspect-ratio">
                <option value="custom">Custom Size</option>
                <option value="original">Original</option>
                <option value="1">Square (1:1)</option>
                <option value="1.333333">4:3</option>
                <option value="1.5">3:2</option>
                <option value="1.777778">16:9</option>
                <option value="0.5625">9:16</option>
              </select>
            </div>
            <div class="crop-dimensions">
              <label>Width <input id="crop-width-input" type="number" min="1" step="1" /> <span>px</span></label>
              <label>Height <input id="crop-height-input" type="number" min="1" step="1" /> <span>px</span></label>
            </div>
            <button id="auto-crop-btn" type="button" class="button tiny expanded secondary">Auto Crop</button>

            <div class="crop-section">
              <div class="crop-section-heading">
                <h5>Rotate</h5>
                <output id="crop-angle-value">0°</output>
              </div>
              <div class="crop-rotate-controls">
                <button id="rotate-left-btn" type="button" class="button tiny secondary" title="Rotate left 90 degrees"><i class="${font:far()} fa-undo"></i></button>
                <button id="rotate-right-btn" type="button" class="button tiny secondary" title="Rotate right 90 degrees"><i class="${font:far()} fa-redo"></i></button>
                <button id="flip-horizontal-btn" type="button" class="button tiny secondary" title="Flip horizontal"><i class="${font:far()} fa-arrows-h"></i></button>
                <button id="flip-vertical-btn" type="button" class="button tiny secondary" title="Flip vertical"><i class="${font:far()} fa-arrows-v"></i></button>
              </div>
            </div>

            <div class="crop-control">
              <label for="crop-straighten-slider">Straighten <output id="crop-straighten-value">0.0°</output></label>
              <input type="range" id="crop-straighten-slider" min="-45" max="45" value="0" step="0.1" />
            </div>

            <div class="crop-control">
              <label for="crop-overlay-select">Overlay</label>
              <select id="crop-overlay-select">
                <option value="thirds">Rule of Thirds</option>
                <option value="grid">Grid</option>
                <option value="none">None</option>
              </select>
            </div>

            <div class="crop-panel-actions">
              <button id="reset-crop-btn" type="button" class="button tiny expanded secondary">Reset</button>
              <div>
                <button id="cancel-crop-btn" type="button" class="button tiny secondary">Cancel</button>
                <button id="apply-crop-btn" type="button" class="button tiny success">Apply</button>
              </div>
            </div>
      </div>
      </div>
    </div>
    
    <!-- Right Panel: Image Properties -->
    <div id="image-properties-panel">
      <div id="properties-panel-resize-handle"></div>
      <div id="properties-panel-default">
        <div class="panel-header">
          <h3>Image Details</h3>
        </div>
      
        <!-- Tabs -->
        <div class="properties-tabs">
          <button class="tab-button active" data-tab="properties">Properties</button>
          <button class="tab-button" data-tab="versions">Versions</button>
        </div>
      
        <!-- Properties Tab Content -->
        <div id="properties-tab-content" class="tab-content active">
        <div class="no-image-selected">
          <p>Select an image to view properties</p>
        </div>
        <form id="image-metadata-form" class="hidden">
          <div class="property-group">
            <label for="image-title">Title</label>
            <input type="text" id="image-title" class="property-input" />
          </div>
          
          <div class="property-group">
            <label for="image-url">URL</label>
            <div class="url-display-container">
              <a id="image-url" href="#" target="_blank" class="property-url" title="Click to open in new tab">-</a>
              <button type="button" id="copy-url-btn" class="button tiny secondary" title="Copy URL to clipboard">
                <i class="${font:far()} fa-copy"></i>
              </button>
            </div>
          </div>
          
          <div class="property-group">
            <label for="image-filename">Filename</label>
            <input type="text" id="image-filename" class="property-input" />
          </div>
          
          <div class="property-group">
            <label for="image-alt-text">Alt Text</label>
            <input type="text" id="image-alt-text" class="property-input" />
          </div>
          
          <div class="property-group">
            <label for="image-description">Description</label>
            <textarea id="image-description" class="property-input" rows="3"></textarea>
          </div>

          <div class="property-group focal-point-property">
            <div class="focal-point-heading">
              <label for="use-custom-focal-point">Focal Point</label>
              <span id="focal-point-value" class="property-value">50% × 50%</span>
            </div>
            <label class="focal-point-toggle">
              <input type="checkbox" id="use-custom-focal-point" />
              <span>Use a custom focal point</span>
            </label>
            <div class="focal-point-actions">
              <button type="button" id="choose-focal-point-btn" class="button tiny secondary">
                <i class="${font:far()} fa-crosshairs"></i> Choose on Image
              </button>
              <button type="button" id="reset-focal-point-btn" class="button tiny hollow">Center</button>
            </div>
            <input type="hidden" id="image-focal-point-x" />
            <input type="hidden" id="image-focal-point-y" />
            <small>The focal point is kept visible when CSS crops the image.</small>
          </div>

          <div class="property-group focal-preview-group">
            <label>Crop Preview</label>
            <div id="focal-point-previews" class="focal-point-previews">
              <figure>
                <div class="focal-preview focal-preview-wide"><img alt="" /></div>
                <figcaption>Landscape</figcaption>
              </figure>
              <figure>
                <div class="focal-preview focal-preview-square"><img alt="" /></div>
                <figcaption>Square</figcaption>
              </figure>
              <figure>
                <div class="focal-preview focal-preview-portrait"><img alt="" /></div>
                <figcaption>Portrait</figcaption>
              </figure>
            </div>
          </div>
          
          <div class="property-group">
            <label>Dimensions</label>
            <div id="image-dimensions" class="property-value">-</div>
          </div>
          
          <div class="property-group">
            <label>File Size</label>
            <div id="image-file-size" class="property-value">-</div>
          </div>
          
          <div class="property-group">
            <label>File Type</label>
            <div id="image-file-type" class="property-value">-</div>
          </div>
          
          <div class="property-group">
            <label>Created</label>
            <div id="image-created" class="property-value">-</div>
          </div>
          
          <div class="property-group">
            <label>Modified</label>
            <div id="image-modified" class="property-value">-</div>
          </div>
          
            <div class="property-group" id="thumbnail-info-group" style="display: none;">
              <label>Thumbnail</label>
              <div id="image-thumbnail-info" class="property-value">-</div>
            </div>
          
          <div class="property-actions">
            <button type="button" id="delete-image-btn" class="button tiny expanded alert">
              <i class="${font:far()} fa-trash"></i> Delete Image
            </button>
          </div>
        </form>
        </div>

        <!-- Versions Tab Content -->
        <div id="versions-tab-content" class="tab-content">
          <div class="no-image-selected">
            <p>Select an image to view versions</p>
          </div>
          <div id="versions-list-container" class="hidden">
            <div class="property-group">
              <button type="button" id="upload-new-version-btn" class="button tiny expanded primary">
                <i class="${font:far()} fa-upload"></i> Upload New Version
              </button>
            </div>

            <div id="versions-list">
              <!-- Version history will be loaded here -->
              <div class="loading-message">
                <i class="${font:far()} fa-spinner fa-spin"></i>
                <p>Loading versions...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Hidden file input for image import -->
<input type="file" id="image-file-input" accept="image/*" style="display: none;" multiple />

<!-- Modals and Dialogs -->
<div id="versions-modal" class="reveal" data-reveal>
  <h3>Image Versions</h3>
  <div id="versions-modal-list">
    <!-- Versions will be loaded here -->
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div id="unsaved-changes-modal" class="reveal" data-reveal>
  <h3>Unsaved Changes</h3>
  <p>You have unsaved changes. Do you want to save them before continuing?</p>
  <div class="button-group">
    <button id="save-and-continue-btn" class="button primary">Save & Continue</button>
    <button id="discard-changes-btn" class="button alert">Discard Changes</button>
    <button class="button secondary" data-close>Cancel</button>
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<c:if test="${stockPhotoEnabled}">
  <div id="stock-photo-modal" class="reveal large" data-reveal>
    <h3>Search Unsplash</h3>
    <p>Find a photo, then import it directly into your image library.</p>
    <form id="stock-photo-search-form" class="stock-photo-search-form">
      <div class="input-group">
        <input id="stock-photo-query" class="input-group-field" type="search" placeholder="Search for a photo..." maxlength="200" autocomplete="off" required />
        <div class="input-group-button">
          <button id="stock-photo-search-btn" class="button primary" type="submit">
            <i class="${font:far()} fa-search"></i> Search
          </button>
        </div>
      </div>
    </form>
    <div id="stock-photo-status" class="stock-photo-status" aria-live="polite">
      Enter a search term to browse Unsplash photos.
    </div>
    <div id="stock-photo-results" class="stock-photo-results"></div>
    <div id="stock-photo-pagination" class="stock-photo-pagination"></div>
    <button class="close-button" data-close aria-label="Close modal" type="button">
      <span aria-hidden="true">&times;</span>
    </button>
  </div>
</c:if>

<div id="upload-modal" class="reveal" data-reveal>
  <h3>Uploading Images</h3>
  <div id="upload-progress" style="display: block;">
    <p id="upload-status">Preparing upload...</p>
    <div class="progress" role="progressbar" tabindex="0" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-meter" id="upload-progress-bar" style="width: 0%"></div>
    </div>
  </div>
  <div id="upload-success" style="display: none;">
    <div class="callout success">
      <p><i class="${font:far()} fa-check-circle"></i> Images uploaded successfully!</p>
    </div>
  </div>
  <div id="upload-error" style="display: none;">
    <div class="callout alert">
      <p><i class="${font:far()} fa-exclamation-triangle"></i> <span id="upload-error-message">Upload failed</span></p>
    </div>
    <button class="button secondary" data-close>Close</button>
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div id="save-options-modal" class="reveal" data-reveal>
  <h3>Save Image</h3>
  <p>How would you like to save this modified image?</p>
  <div class="button-group expanded stacked-for-small">
    <button id="save-as-version-btn" class="button primary">
      <i class="${font:far()} fa-layer-group"></i> Save a Version
      <small style="display: block; font-weight: normal; font-size: 0.85rem; margin-top: 0.25rem;">
        Updates the current image (same URL)
      </small>
    </button>
    <button id="save-as-copy-btn" class="button secondary">
      <i class="${font:far()} fa-clone"></i> Save a Copy
      <small style="display: block; font-weight: normal; font-size: 0.85rem; margin-top: 0.25rem;">
        Creates a new image (new URL)
      </small>
    </button>
  </div>
  <button class="button hollow expanded" data-close>Cancel</button>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div id="scale-down-panel" class="image-operation-panel" style="display: none;">
  <div class="operation-panel-heading">
    <div class="operation-panel-icon"><i class="${font:far()} fa-compress-alt"></i></div>
    <div>
      <h4>Scale Down</h4>
      <p>Reduce the image while preserving its aspect ratio.</p>
    </div>
  </div>
  <div class="scale-presets" aria-label="Scale presets">
    <button type="button" class="scale-preset" data-scale-percentage="25">25%</button>
    <button type="button" class="scale-preset active" data-scale-percentage="50">50%</button>
    <button type="button" class="scale-preset" data-scale-percentage="75">75%</button>
  </div>
  <div class="scale-control-card">
    <div class="scale-control-heading">
      <label for="scale-percentage">Target scale</label>
      <output id="scale-percentage-display">50%</output>
    </div>
    <input type="range" id="scale-percentage" min="10" max="99" value="50" step="1" />
    <div class="scale-range-labels"><span>10%</span><span>99%</span></div>
  </div>
  <div class="scale-dimensions-card">
    <div>
      <span>Original</span>
      <strong id="scale-original-dimensions">-</strong>
    </div>
    <i class="${font:far()} fa-arrow-right" aria-hidden="true"></i>
    <div>
      <span>New size</span>
      <strong id="scale-result-dimensions">-</strong>
    </div>
  </div>
  <div class="operation-panel-actions">
    <button id="cancel-scale-btn" type="button" class="button tiny secondary">Cancel</button>
    <button id="apply-scale-btn" type="button" class="button tiny primary">Scale Image</button>
  </div>
</div>

<script>
  // Configuration and Initialization
  const imageEditorConfig = {
    token: '<c:out value="${userSession.formToken}" />',
    selectedImageId: <c:out value="${selectedImageId}" default="-1" />,
    apiBaseUrl: '${ctx}/json',
    contextPath: '${ctx}',
    returnPage: '<c:out value="${returnPage}" />',
    userId: <c:out value="${userSession.userId}" default="-1" />
  };
  
  // Global editor instance
  let imageEditor;
  
  // Initialize the editor when DOM is ready
  document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Visual Image Editor...');

    // Setup tab switching function
    function setupTabs() {
      const tabButtons = document.querySelectorAll('.tab-button');
      const tabContents = document.querySelectorAll('.tab-content');
      
      console.log('Tab buttons found:', tabButtons.length);
      console.log('Tab contents found:', tabContents.length);
      
      tabButtons.forEach(button => {
        button.addEventListener('click', () => {
          const targetTab = button.getAttribute('data-tab');
          console.log('Clicked tab:', targetTab);
          
          if (!targetTab) {
            console.error('No data-tab attribute found on button:', button);
            return;
          }
          
          // Remove active class from all buttons and contents
          tabButtons.forEach(btn => btn.classList.remove('active'));
          tabContents.forEach(content => {
            content.classList.remove('active');
            content.classList.add('hidden');
          });
          
          // Add active class to clicked button and corresponding content
          button.classList.add('active');
          const targetContentId = targetTab + '-tab-content';
          const targetContent = document.getElementById(targetContentId);
          
          if (targetContent) {
            targetContent.classList.add('active');
            targetContent.classList.remove('hidden');
          } else {
            console.error('Tab content element not found. ID:', targetContentId);
          }
          
          // If switching to versions tab, load versions
          if (targetTab === 'versions' && imageEditor) {
            imageEditor.imageProperties.loadVersions();
          }
        });
      });
    }

    setupAppsMenu();
    setupEditorAppSwitcher();
    
    // Setup tab switching
    setupTabs();
    
    // Initialize dark mode from localStorage
    const savedTheme = localStorage.getItem('editor-theme');
    if (savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      const darkModeIcon = document.querySelector('#dark-mode-toggle-menu i');
      if (darkModeIcon) {
        darkModeIcon.classList.replace('fa-moon', 'fa-sun');
      }
    }

    // Create and initialize the editor
    imageEditor = new ImageEditor(imageEditorConfig);
    imageEditor.init();
    
    // Properties Panel Resizing
    const propertiesPanelElement = document.getElementById('image-properties-panel');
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
        localStorage.setItem('image-properties-panel-width', propertiesPanelElement.style.width);
      }
    });
    
    // Restore saved width
    const savedWidth = localStorage.getItem('image-properties-panel-width');
    if (savedWidth) {
      propertiesPanelElement.style.width = savedWidth;
    }
  });
</script>
