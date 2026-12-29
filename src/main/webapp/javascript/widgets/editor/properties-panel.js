/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 * 
 * Properties Panel
 * Manages the properties editing panel
 * 
 * @author matt rajkowski
 * @created 10/16/25 12:00 PM
 */

class PropertiesPanel {
  constructor(editor) {
    this.editor = editor;
    this.panel = null;
    this.content = null;
    this.currentContext = null;
    this.rightPanelTabs = null;
    this.htmlEditorGeneration = 0;
    this.pendingHtmlEditorFrames = [];
    this.collectionDetailsCache = new Map();
  }
  
  /**
   * Initialize properties panel
   */
  init() {
    this.panel = document.getElementById('properties-panel');
    this.content = document.getElementById('properties-content');
    this.showPageProperties();
    console.log('Properties Panel initialized');
  }
  
  /**
   * Set the RightPanelTabs reference for tab switching
   * @param {RightPanelTabs} rightPanelTabs - The right panel tabs manager
   */
  setRightPanelTabs(rightPanelTabs) {
    this.rightPanelTabs = rightPanelTabs;
  }

  renderPropertiesBreadcrumbs(context) {
    const hierarchy = [
      { type: 'page', label: 'Page' },
      { type: 'row', label: 'Section' },
      { type: 'column', label: 'Column' },
      { type: 'widget', label: 'Widget' }
    ];
    const currentIndex = hierarchy.findIndex(item => item.type === context.type);
    const items = hierarchy.slice(0, Math.max(currentIndex, 0) + 1).map(item => {
      const current = item.type === context.type;
      if (current) {
        return `<li><span aria-current="page">${item.label}</span></li>`;
      }
      return `<li><button type="button" data-property-context="${item.type}" data-row-id="${this.escapeHtml(context.rowId || '')}" data-column-id="${this.escapeHtml(context.columnId || '')}" aria-label="Show ${item.label} properties">${item.label}</button></li>`;
    }).join('');

    return `<nav class="property-breadcrumbs" aria-label="Property hierarchy">
      <ol>${items}</ol>
    </nav>`;
  }

  setPropertiesContent(html, context) {
    this.currentContext = { ...context };
    this.content.innerHTML = `${this.renderPropertiesBreadcrumbs(context)}${html}`;
    const scrollContainer = this.content.closest('.right-panel-tab-content');
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
    this.content.querySelectorAll('[data-property-context]').forEach(button => {
      button.addEventListener('click', () => {
        const type = button.getAttribute('data-property-context');
        const nextContext = { type };
        if (type === 'row' || type === 'column' || type === 'widget') {
          nextContext.rowId = button.getAttribute('data-row-id');
        }
        if (type === 'column' || type === 'widget') {
          nextContext.columnId = button.getAttribute('data-column-id');
        }
        this.navigateToPropertiesContext(nextContext);
      });
    });
  }

  navigateToPropertiesContext(context) {
    const canvasController = this.editor?.getCanvasController ? this.editor.getCanvasController() : null;
    if (context.type === 'page') {
      if (canvasController && typeof canvasController.clearSelection === 'function') {
        canvasController.clearSelection();
      }
      if (globalThis.previewHoverManager && typeof globalThis.previewHoverManager.clearSelection === 'function') {
        globalThis.previewHoverManager.clearSelection();
      }
      this.show(context);
      return;
    }

    const rowElement = Array.from(document.querySelectorAll('[data-row-id]'))
      .find(element => !element.closest('#properties-content') && element.dataset.rowId === String(context.rowId));
    let element = rowElement;
    if (rowElement && (context.type === 'column' || context.type === 'widget')) {
      element = Array.from(rowElement.querySelectorAll('[data-column-id]'))
        .find(column => column.dataset.columnId === String(context.columnId));
    }
    if (element && context.type === 'widget') {
      element = Array.from(element.querySelectorAll('[data-widget-id]'))
        .find(widget => widget.dataset.widgetId === String(context.widgetId));
    }
    if (element && canvasController && typeof canvasController.selectElement === 'function') {
      canvasController.selectElement(element, context);
      return;
    }
    this.show(context);
  }
  
  /**
   * Show properties for selected element
   * @param {Object} context - Context object with type, rowId, columnId, widgetId
   * @param {boolean} skipPreviewRefresh - If true, don't auto-refresh preview when showing (useful for preview mode selections)
   * @param {boolean} preserveActiveTab - If true, refresh the panel without activating it
   */
  show(context, skipPreviewRefresh, preserveActiveTab) {
    // Remove editors before replacing their host DOM, including row and column transitions.
    this.cleanupHtmlEditors();

    // Switch to Properties tab when showing element properties
    if (this.rightPanelTabs && !preserveActiveTab) {
      this.rightPanelTabs.switchTab('properties');
    }
    
    this.currentContext = context;
    this.skipPreviewRefresh = skipPreviewRefresh || false;
    
    switch (context.type) {
      case 'page':
        this.showPageProperties();
        break;
      case 'row':
        this.showRowProperties(context.rowId);
        break;
      case 'column':
        this.showColumnProperties(context.rowId, context.columnId);
        break;
      case 'widget':
        this.showWidgetProperties(context.rowId, context.columnId, context.widgetId);
        break;
      default:
        this.clear();
    }
  }

  /**
   * Show page properties
   */
  showPageProperties() {
    if (!this.content || !this.editor?.getLayoutManager) {
      return;
    }

    const layoutManager = this.editor.getLayoutManager();
    const structure = layoutManager.getStructure();
    const removeTopMargin = (structure.cssClass || '').split(/\s+/).includes('full-page');

    this.setPropertiesContent(`<h6>Page Properties</h6>
      <section class="property-section">
        <div class="property-section-title">
          <span>Appearance</span>
        </div>
        <label class="property-switch-row" for="page-remove-top-margin">
          <span>
            <strong>Remove the Top Margin</strong>
            <small>Remove the default space above the page content.</small>
          </span>
          <span class="property-switch">
            <input type="checkbox" id="page-remove-top-margin" ${removeTopMargin ? 'checked' : ''} />
            <span class="property-switch-track" aria-hidden="true"></span>
          </span>
        </label>
      </section>`, { type: 'page' });

    const removeTopMarginInput = document.getElementById('page-remove-top-margin');
    if (removeTopMarginInput) {
      removeTopMarginInput.addEventListener('change', () => {
        const currentStructure = layoutManager.getStructure();
        const currentClasses = (currentStructure.cssClass || '').split(/\s+/).filter(Boolean);
        const classes = currentClasses.filter(cssClass => cssClass !== 'full-page');
        if (removeTopMarginInput.checked) {
          classes.push('full-page');
        }
        layoutManager.updatePageClass(classes.join(' '));
        if (this.editor.saveToHistory) {
          this.editor.saveToHistory();
        }
        this.refreshPreviewIfActive();
      });
    }
  }
  
  /**
   * Show row properties
   */
  showRowProperties(rowId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;

    // Highlight the row in the preview if preview is enabled (for preview-layout mode)
    if (typeof globalThis !== 'undefined' && globalThis.previewHoverManager &&
        typeof globalThis.previewHoverManager.selectElementByContext === 'function') {
      const previewStateGroup = document.getElementById('preview-state-group');
      const currentPreviewState = previewStateGroup ? previewStateGroup.dataset.previewState : 'preview';
      if (currentPreviewState !== 'layout') {
        console.debug('PropertiesPanel: Highlighting row in preview');
        globalThis.previewHoverManager.selectElementByContext({
          type: 'row',
          rowId
        });
      }
    }
    
    // Parse current CSS classes
    const cssClasses = (row.cssClass || '').split(' ').filter(c => c.trim());

    const marginStyleOptions = [
      { value: '', label: 'Default' },
      { value: 'platform-no-margin', label: 'Full Width' }
    ];
    const boxStyleOptions = [
      { value: '', label: 'None' },
      { value: 'callout', label: 'Default' },
      { value: 'callout box', label: 'Box' },
      { value: 'callout primary', label: 'Primary' },
      { value: 'callout secondary', label: 'Secondary' },
      { value: 'callout success', label: 'Success' },
      { value: 'callout warning', label: 'Warning' },
      { value: 'callout header', label: 'Header' },
      { value: 'platform-bleed-section', label: 'Bleed' },
      { value: 'platform-bleed-section primary', label: 'Bleed Primary' },
      { value: 'platform-bleed-section secondary', label: 'Bleed Secondary' },
      { value: 'platform-bleed-section success', label: 'Bleed Success' },
      { value: 'platform-bleed-section warning', label: 'Bleed Warning' },
      { value: 'platform-bleed-section alert', label: 'Bleed Alert' }
    ];
    const borderStyleOptions = [
      { value: '', label: 'Default' },
      { value: 'no-border', label: 'No border' },
      { value: 'radius', label: 'Radius' },
      { value: 'round', label: 'Round' }
    ];
    const horizontalAlignmentOptions = [
      { value: '', label: 'Default' },
      { value: 'align-left', label: 'Left' },
      { value: 'align-center', label: 'Center' },
      { value: 'align-right', label: 'Right' }
    ];
    const verticalAlignmentOptions = [
      { value: '', label: 'Default' },
      { value: 'align-top', label: 'Top' },
      { value: 'align-middle', label: 'Middle' },
      { value: 'align-bottom', label: 'Bottom' }
    ];
    const findOptionValue = (options) => options
      .slice()
      .sort((a, b) => b.value.length - a.value.length)
      .find(option => option.value && option.value.split(' ').every(cssClass => cssClasses.includes(cssClass)))?.value || '';

    const marginStyle = findOptionValue(marginStyleOptions);
    const boxStyle = findOptionValue(boxStyleOptions);
    const borderStyle = findOptionValue(borderStyleOptions);
    const legacyCombinedAlignment = cssClasses.includes('align-center-middle') ? 'align-center-middle' : '';
    const horizontalAlignment = legacyCombinedAlignment ? 'align-center' : findOptionValue(horizontalAlignmentOptions);
    const verticalAlignment = legacyCombinedAlignment ? 'align-middle' : findOptionValue(verticalAlignmentOptions);
    
    let html = `<h6>Section Properties</h6>`;
    
    // Margin class to value mappings
    const marginTopValues = {
      '': -1, 'margin-top-0': 0, 'margin-top-1': 1, 'margin-top-2': 2, 'margin-top-3': 3,
      'margin-top-4': 4, 'margin-top-5': 5, 'margin-top-10': 10, 'margin-top-15': 15,
      'margin-top-20': 20, 'margin-top-25': 25, 'margin-top-30': 30, 'margin-top-35': 35,
      'margin-top-40': 40, 'margin-top-50': 50, 'margin-top-75': 75, 'margin-top-100': 100,
      'margin-top-150': 150, 'margin-top-200': 200, 'margin-top-240': 240, 'margin-top-250': 250
    };
    
    const marginBottomValues = {
      '': -1, 'margin-bottom-0': 0, 'margin-bottom-5': 5, 'margin-bottom-10': 10, 'margin-bottom-15': 15,
      'margin-bottom-20': 20, 'margin-bottom-25': 25, 'margin-bottom-30': 30, 'margin-bottom-35': 35,
      'margin-bottom-40': 40, 'margin-bottom-50': 50, 'margin-bottom-75': 75, 'margin-bottom-100': 100,
      'margin-bottom-150': 150, 'margin-bottom-200': 200, 'margin-bottom-250': 250, 'margin-bottom-300': 300,
      'margin-bottom-400': 400
    };
    
    // Valid margin values for sliders
    const topMarginOptions = [-1, 0, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 35, 40, 50, 75, 100, 150, 200, 240, 250];
    const bottomMarginOptions = [-1, 0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 75, 100, 150, 200, 250, 300, 400];
    
    const getClassValue = (prefix) => cssClasses.find(c => c.startsWith(prefix)) || '';
    const marginTopClass = getClassValue('margin-top-');
    const marginBottomClass = getClassValue('margin-bottom-');
    const marginTopValue = marginTopValues[marginTopClass] ?? -1;
    const marginBottomValue = marginBottomValues[marginBottomClass] ?? -1;
    
    // Find initial indices for sliders
    const topMarginIndex = topMarginOptions.indexOf(marginTopValue);
    const bottomMarginIndex = bottomMarginOptions.indexOf(marginBottomValue);
    
    const handledClasses = [marginStyle, boxStyle, borderStyle, legacyCombinedAlignment, horizontalAlignment, verticalAlignment]
      .filter(cssClass => cssClass)
      .flatMap(cssClass => cssClass.split(' '));

    // Extract additional classes (non-managed classes)
    const additionalClasses = cssClasses
      .filter(c => !c.startsWith('margin-top-') && !c.startsWith('margin-bottom-') && !handledClasses.includes(c))
      .join(' ');

    const renderChoiceControl = (id, label, options, currentValue) => {
      const buttons = options.map(option => {
        const selected = option.value === currentValue;
        return `<button type="button" class="property-choice-button${selected ? ' active' : ''}" data-value="${this.escapeHtml(option.value)}" role="radio" aria-checked="${selected}" tabindex="${selected ? '0' : '-1'}">
          <span>${option.label}</span>
        </button>`;
      }).join('');
      return `<div class="property-group">
        <div class="property-label" id="${id}-label">${label}</div>
        <div class="property-choice-group" role="radiogroup" aria-labelledby="${id}-label" data-property-choice="${id}">
          ${buttons}
        </div>
        <input type="hidden" id="${id}" value="${this.escapeHtml(currentValue)}" />
      </div>`;
    };
    
    // Margin section with snap sliders
    html += `<div style="border-bottom:1px solid var(--editor-border);padding-bottom:10px;margin-bottom:10px;">
      <div style="font-weight:bold;font-size:13px;margin-bottom:8px;">Margins</div>
      
      <div class="property-group">
      <div class="property-label">Top Margin: <span id="row-margin-top-value">${marginTopValue === -1 ? 'default' : marginTopValue + 'px'}</span></div>
      <input type="range" class="property-input" id="row-margin-top" min="0" max="${topMarginOptions.length - 1}" value="${topMarginIndex >= 0 ? topMarginIndex : 0}" style="width:100%;cursor:pointer;" data-values='${JSON.stringify(topMarginOptions)}' />
      </div>
      
      <div class="property-group">
      <div class="property-label">Bottom Margin: <span id="row-margin-bottom-value">${marginBottomValue === -1 ? 'default' : marginBottomValue + 'px'}</span></div>
      <input type="range" class="property-input" id="row-margin-bottom" min="0" max="${bottomMarginOptions.length - 1}" value="${bottomMarginIndex >= 0 ? bottomMarginIndex : 0}" style="width:100%;cursor:pointer;" data-values='${JSON.stringify(bottomMarginOptions)}' />
      </div>
    </div>`;

    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Appearance</span>
      </div>
      ${renderChoiceControl('row-margin-style', 'Margin Style', marginStyleOptions, marginStyle)}
      ${renderChoiceControl('row-box-style', 'Box Style', boxStyleOptions, boxStyle)}
      ${renderChoiceControl('row-border-style', 'Border Style', borderStyleOptions, borderStyle)}
      ${renderChoiceControl('row-horizontal-alignment', 'Align Columns', horizontalAlignmentOptions, horizontalAlignment)}
      ${renderChoiceControl('row-vertical-alignment', 'Vertical Align Columns', verticalAlignmentOptions, verticalAlignment)}
    </section>`;
    
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Behavior</span>
      </div>
      <label class="property-switch-row" for="row-hr">
        <span>
          <strong>Horizontal line</strong>
          <small>Add a divider before this row.</small>
        </span>
        <span class="property-switch">
          <input type="checkbox" id="row-hr" ${row.hr ? 'checked' : ''} />
          <span class="property-switch-track" aria-hidden="true"></span>
        </span>
      </label>
    </section>`;
    
    html += `<div class="property-group">
      <div class="property-label">Additional CSS Classes</div>
      <input type="text" class="property-input" id="row-css-class" value="${this.escapeHtml(additionalClasses)}" placeholder="e.g., align-center" />
      <div style="font-size:12px;color:var(--editor-text-muted);margin-top:5px;">Any additional custom classes (space-separated)</div>
    </div>`;
    
    // CSS preview
    html += `<div class="property-group" style="background:var(--editor-panel-bg);padding:10px;border-radius:4px;margin:10px 0;border:1px solid var(--editor-border);">
      <div style="font-weight:bold;font-size:12px;margin-bottom:5px;">Applied Classes</div>
      <div id="row-css-preview" style="font-family:monospace;font-size:11px;word-break:break-all;max-height:80px;overflow-y:auto;"></div>
    </div>`;
    
    this.setPropertiesContent(html, { type: 'row', rowId });
    
    // Set up event listener for live preview
    const marginTopSelect = document.getElementById('row-margin-top');
    const marginBottomSelect = document.getElementById('row-margin-bottom');
    const additionalClassesInput = document.getElementById('row-css-class');
    const preview = document.getElementById('row-css-preview');
    
    // Helper to convert value to class
    const valueToTopMarginClass = (val) => {
      for (const [cls, v] of Object.entries(marginTopValues)) {
        if (v === val) return cls;
      }
      return '';
    };
    
    const valueToBottomMarginClass = (val) => {
      for (const [cls, v] of Object.entries(marginBottomValues)) {
        if (v === val) return cls;
      }
      return '';
    };
    
    const updatePreview = (applyChanges = true) => {
      // Get slider indices and convert to actual values
      const topIndex = parseInt(marginTopSelect?.value || 0);
      const bottomIndex = parseInt(marginBottomSelect?.value || 0);
      const topMarginValues_list = JSON.parse(marginTopSelect?.getAttribute('data-values') || '[]');
      const bottomMarginValues_list = JSON.parse(marginBottomSelect?.getAttribute('data-values') || '[]');
      
      const marginTopVal = topMarginValues_list[topIndex] || 0;
      const marginBottomVal = bottomMarginValues_list[bottomIndex] || 0;
      
      const marginTop = valueToTopMarginClass(marginTopVal);
      const marginBottom = valueToBottomMarginClass(marginBottomVal);
      const marginStyle = document.getElementById('row-margin-style')?.value || '';
      const boxStyle = document.getElementById('row-box-style')?.value || '';
      const borderStyle = document.getElementById('row-border-style')?.value || '';
      const horizontalAlignment = document.getElementById('row-horizontal-alignment')?.value || '';
      const verticalAlignment = document.getElementById('row-vertical-alignment')?.value || '';
      const additionalClasses = additionalClassesInput?.value.trim() || '';
      const finalClasses = [marginTop, marginBottom, marginStyle, boxStyle, borderStyle, horizontalAlignment, verticalAlignment, additionalClasses].filter(c => c).join(' ');
      if (preview) {
        preview.textContent = finalClasses || '(no classes applied)';
      }
      
      // Update slider value displays
      const topValueDisplay = document.getElementById('row-margin-top-value');
      const bottomValueDisplay = document.getElementById('row-margin-bottom-value');
      if (topValueDisplay) topValueDisplay.textContent = marginTopVal === -1 ? 'default' : marginTopVal + 'px';
      if (bottomValueDisplay) bottomValueDisplay.textContent = marginBottomVal === -1 ? 'default' : marginBottomVal + 'px';
      
      // Save immediately to the data model only after a property is edited.
      const finalClass = finalClasses || '';
      if (applyChanges && this.editor && this.editor.getLayoutManager) {
        this.editor.getLayoutManager().updateRowClass(rowId, finalClass);
        const row = this.editor.getLayoutManager().getRow(rowId);
        if (row && this.editor.getCanvasController) {
          this.editor.getCanvasController().renderRow(rowId, row);
          // Re-highlight the row after re-render
          setTimeout(() => {
            const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
            if (rowElement) {
              rowElement.classList.add('selected');
            }
          }, 0);
        }
        if (this.editor.saveToHistory) {
          this.editor.saveToHistory();
        }
        
        // Enhancement: Auto-refresh preview when property is edited and preview is active
        this.refreshPreviewIfActive();
      }
    };
    
    const self = this;
    if (marginTopSelect) marginTopSelect.addEventListener('input', function() { updatePreview.call(self); });
    if (marginBottomSelect) marginBottomSelect.addEventListener('input', function() { updatePreview.call(self); });
    if (additionalClassesInput) additionalClassesInput.addEventListener('input', function() { updatePreview.call(self); });
    this.content.querySelectorAll('[data-property-choice]').forEach(group => {
      group.querySelectorAll('[data-value]').forEach(button => {
        const selectChoice = function() {
          const target = document.getElementById(group.getAttribute('data-property-choice'));
          if (target) target.value = this.getAttribute('data-value') || '';
          group.querySelectorAll('[data-value]').forEach(choice => {
            const selected = choice === this;
            choice.classList.toggle('active', selected);
            choice.setAttribute('aria-checked', String(selected));
            choice.tabIndex = selected ? 0 : -1;
          });
          updatePreview.call(self);
        };
        button.addEventListener('click', selectChoice);
        button.addEventListener('keydown', function(event) {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          const buttons = Array.from(group.querySelectorAll('[data-value]'));
          const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
          const next = buttons[(buttons.indexOf(this) + direction + buttons.length) % buttons.length];
          next.focus();
          selectChoice.call(next);
        });
      });
    });
    
    // Opening properties must not rewrite the model or history.
    updatePreview(false);
    self.skipPreviewRefresh = false;
    
    // Add hr checkbox listener
    const hrCheckbox = document.getElementById('row-hr');
    if (hrCheckbox) {
      hrCheckbox.addEventListener('change', function() {
        const row = self.editor.getLayoutManager().getRow(rowId);
        if (row) {
          row.hr = this.checked;
          if (self.editor.getCanvasController) {
            self.editor.getCanvasController().renderRow(rowId, row);
            // Re-highlight the row after re-render
            setTimeout(() => {
              const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
              if (rowElement) {
                rowElement.classList.add('selected');
              }
            }, 0);
          }
          if (self.editor.saveToHistory) {
            self.editor.saveToHistory();
          }
          
          // Enhancement: Auto-refresh preview when property is edited and preview is active
          self.refreshPreviewIfActive();
        }
      });
    }
    
    // Highlight the row in the canvas
    this.highlightRow(rowId);
  }
  
  /**
   * Show column properties
   */
  showColumnProperties(rowId, columnId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;
    
    const column = row.columns.find(c => c.id === columnId);
    if (!column) return;

    // Highlight the column in the preview if preview is enabled (for preview-layout mode)
    if (typeof globalThis !== 'undefined' && globalThis.previewHoverManager &&
        typeof globalThis.previewHoverManager.selectElementByContext === 'function') {
      const previewStateGroup = document.getElementById('preview-state-group');
      const currentPreviewState = previewStateGroup ? previewStateGroup.dataset.previewState : 'preview';
      if (currentPreviewState !== 'layout') {
        console.debug('PropertiesPanel: Highlighting column in preview');
        globalThis.previewHoverManager.selectElementByContext({
          type: 'column',
          rowId,
          columnId
        });
      }
    }
    
    // Parse current CSS classes
    const cssClasses = (column.cssClass || '').split(' ').filter(c => c.trim());
    const isColumnSizeClass = cssClass => /^(?:small|medium|large)-(?:\d+|auto|shrink)$/.test(cssClass);
    
    // Size options (small, medium, large)
    const sizeOptions = [
      '', 'small-1', 'small-2', 'small-3', 'small-4', 'small-5', 'small-6',
      'small-7', 'small-8', 'small-9', 'small-10', 'small-11', 'small-12', 'small-auto', 'small-shrink'
    ];
    
    const mediumOptions = [
      '', 'medium-1', 'medium-2', 'medium-3', 'medium-4', 'medium-5', 'medium-6',
      'medium-7', 'medium-8', 'medium-9', 'medium-10', 'medium-11', 'medium-12', 'medium-auto', 'medium-shrink'
    ];
    
    const largeOptions = [
      '', 'large-1', 'large-2', 'large-3', 'large-4', 'large-5', 'large-6',
      'large-7', 'large-8', 'large-9', 'large-10', 'large-11', 'large-12', 'large-auto', 'large-shrink'
    ];

    const orderOptions = [
      '', '1', '2', '3', '4', '5', '6'
    ];
    
    const paddingOptions = [
      { value: '', label: 'None' },
      { value: 'padding-top-5', label: '5px' },
      { value: 'padding-top-10', label: '10px' },
      { value: 'padding-top-15', label: '15px' },
      { value: 'padding-top-20', label: '20px' },
      { value: 'padding-top-30', label: '30px' },
      { value: 'padding-top-40', label: '40px' },
      { value: 'padding-top-50', label: '50px' },
      { value: 'padding-top-60', label: '60px' }
    ];
    
    const paddingBottomOptions = [
      { value: '', label: 'None' },
      { value: 'padding-bottom-0', label: '0px' },
      { value: 'padding-bottom-5', label: '5px' },
      { value: 'padding-bottom-10', label: '10px' },
      { value: 'padding-bottom-15', label: '15px' },
      { value: 'padding-bottom-20', label: '20px' },
      { value: 'padding-bottom-30', label: '30px' },
      { value: 'padding-bottom-40', label: '40px' },
      { value: 'padding-bottom-50', label: '50px' },
      { value: 'padding-bottom-60', label: '60px' },
      { value: 'padding-bottom-75', label: '75px' },
      { value: 'padding-bottom-100', label: '100px' }
    ];
    
    const calloutOptions = [
      { value: '', label: 'None' },
      { value: 'callout', label: 'Default' },
      { value: 'callout box', label: 'Box' },
      { value: 'callout primary', label: 'Primary' },
      { value: 'callout secondary', label: 'Secondary' },
      { value: 'callout success', label: 'Success' },
      { value: 'callout warning', label: 'Warning' },
      { value: 'header', label: 'Header' },
      { value: 'platform-bleed-section-content', label: 'Bleed Content' },
      { value: 'platform-bleed-section-panel', label: 'Bleed Panel' }
    ];

    const calloutBorderOptions = [
      { value: '', label: 'Default' },
      { value: 'no-border', label: 'No border' },
      { value: 'radius', label: 'Radius' },
      { value: 'round', label: 'Round' }
    ];

    const alignmentOptions = [
      { value: '', label: 'Default' },
      { value: 'text-left', label: 'Left' },
      { value: 'text-center', label: 'Center' },
      { value: 'text-right', label: 'Right' },
      { value: 'text-justify', label: 'Justify' }
    ];
    
    // Get current values
    const findSupportedClass = (options) => cssClasses.find(cssClass =>
      options.some(option => option === cssClass || (option.value && option.value === cssClass))
    ) || '';
    const smallClass = findSupportedClass(sizeOptions);
    const mediumClass = findSupportedClass(mediumOptions);
    const largeClass = findSupportedClass(largeOptions);
    const smallOrderClass = cssClasses.find(cssClass => /^small-order-[1-6]$/.test(cssClass)) || '';
    const mediumOrderClass = cssClasses.find(cssClass => /^medium-order-[1-6]$/.test(cssClass)) || '';
    const largeOrderClass = cssClasses.find(cssClass => /^large-order-[1-6]$/.test(cssClass)) || '';
    const smallOrder = smallOrderClass ? smallOrderClass.split('-').pop() : '';
    const mediumOrder = mediumOrderClass ? mediumOrderClass.split('-').pop() : '';
    const largeOrder = largeOrderClass ? largeOrderClass.split('-').pop() : '';
    const paddingTopClass = findSupportedClass(paddingOptions);
    const paddingBottomClass = findSupportedClass(paddingBottomOptions);
    const calloutClass = calloutOptions
      .slice()
      .sort((a, b) => b.value.length - a.value.length)
      .find(option => option.value && option.value.split(' ').every(cssClass => cssClasses.includes(cssClass)))?.value || '';
    const calloutBorderClass = findSupportedClass(calloutBorderOptions);
    const alignment = findSupportedClass(alignmentOptions);
    // Calculate unhandled classes to add to custom CSS
    const handledClasses = [smallClass, mediumClass, largeClass, smallOrderClass, mediumOrderClass, largeOrderClass, paddingTopClass, paddingBottomClass, calloutClass, calloutBorderClass, alignment]
      .filter(c => c)
      .flatMap(c => c.split(' '));
    const unhandledClasses = cssClasses
      .filter(c => !handledClasses.includes(c) && !isColumnSizeClass(c))
      .join(' ');
    const hasDuplicateColumnSize = ['small', 'medium', 'large'].some(size =>
      cssClasses.filter(cssClass => cssClass.startsWith(`${size}-`) && isColumnSizeClass(cssClass)).length > 1
    );
    if (hasDuplicateColumnSize && this.editor?.getLayoutManager) {
      const canonicalClasses = [
        smallClass,
        mediumClass,
        largeClass,
        ...cssClasses.filter(cssClass => !isColumnSizeClass(cssClass))
      ].filter(Boolean).join(' ');
      this.editor.getLayoutManager().updateColumnClass(rowId, columnId, canonicalClasses);
    }

    const getSizeLabel = (size, fallback) => {
      if (!size) return fallback;
      if (size.endsWith('-auto')) return 'Auto';
      if (size.endsWith('-shrink')) return 'Content';
      const columns = size.split('-').pop();
      return `${columns} / 12`;
    };

    const renderRangeControl = (id, label, options, currentValue, defaultLabel) => {
      const values = options.map(option => typeof option === 'string' ? option : option.value);
      const labels = options.map(option => {
        if (typeof option === 'string') return getSizeLabel(option, defaultLabel);
        return option.label;
      });
      const currentIndex = Math.max(0, values.indexOf(currentValue));
      const dataValues = JSON.stringify(values).replace(/'/g, '&#39;');
      const dataLabels = JSON.stringify(labels).replace(/'/g, '&#39;');
      return `<div class="property-group property-range-group">
        <div class="property-control-header">
          <label class="property-label" id="${id}-label" for="${id}-slider">${label}</label>
          <output class="property-value-badge" id="${id}-output" for="${id}-slider">${labels[currentIndex]}</output>
        </div>
        <input type="range" class="property-range" id="${id}-slider" min="0" max="${values.length - 1}" step="1" value="${currentIndex}" data-target="${id}" data-values='${dataValues}' data-labels='${dataLabels}' aria-labelledby="${id}-label" />
        <input type="hidden" id="${id}" value="${this.escapeHtml(currentValue)}" />
      </div>`;
    };

    const renderResponsiveControl = (size, sizeOptions, sizeClass, fallback, order) => {
      const orderOptionsMarkup = orderOptions.map(value =>
        `<option value="${value}"${value === order ? ' selected' : ''}>${value || 'Default'}</option>`
      ).join('');
      return `<div class="property-responsive-control">
        ${renderRangeControl(`column-size-${size}`, `${size.charAt(0).toUpperCase() + size.slice(1)} Width`, sizeOptions, sizeClass, fallback)}
        <div class="property-group property-order-group">
          <label class="property-label" for="column-order-${size}">Position</label>
          <select class="property-input" id="column-order-${size}">${orderOptionsMarkup}</select>
        </div>
      </div>`;
    };

    const renderChoiceControl = (id, label, options, currentValue, compact = false) => {
      const buttons = options.map(option => {
        const selected = option.value === currentValue;
        const icon = option.icon ? `<i class="${option.icon}" aria-hidden="true"></i>` : '';
        return `<button type="button" class="property-choice-button${selected ? ' active' : ''}" data-value="${this.escapeHtml(option.value)}" role="radio" aria-checked="${selected}" tabindex="${selected ? '0' : '-1'}">
          ${icon}<span>${option.shortLabel || option.label}</span>
        </button>`;
      }).join('');
      return `<div class="property-group">
        <div class="property-label" id="${id}-label">${label}</div>
        <div class="property-choice-group${compact ? ' property-choice-group-compact' : ''}" role="radiogroup" aria-labelledby="${id}-label" data-property-choice="${id}">
          ${buttons}
        </div>
        <input type="hidden" id="${id}" value="${this.escapeHtml(currentValue)}" />
      </div>`;
    };

    let html = `<div class="properties-heading">
      <div>
        <h6>Column Properties</h6>
        <p>Adjust layout and appearance for this column.</p>
      </div>
    </div>`;

    // Size section
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Responsive width</span>
        <span class="property-section-hint">12-column grid</span>
      </div>
      ${renderResponsiveControl('small', sizeOptions, smallClass, 'Inherit', smallOrder)}
      ${renderResponsiveControl('medium', mediumOptions, mediumClass, 'Same as small', mediumOrder)}
      ${renderResponsiveControl('large', largeOptions, largeClass, 'Same as medium', largeOrder)}
    </section>`;

    // Spacing section
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Spacing</span>
        <span class="property-section-hint">Padding</span>
      </div>
      ${renderRangeControl('column-padding-top', 'Top', paddingOptions, paddingTopClass, 'None')}
      ${renderRangeControl('column-padding-bottom', 'Bottom', paddingBottomOptions, paddingBottomClass, 'None')}
    </section>`;

    // Appearance section
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Appearance</span>
      </div>
      ${renderChoiceControl('column-callout', 'Box style', calloutOptions, calloutClass)}
      ${renderChoiceControl('column-callout-border', 'Border style', calloutBorderOptions, calloutBorderClass)}
      ${renderChoiceControl('column-alignment', 'Align Text', alignmentOptions, alignment)}
    </section>`;

    // Switches
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Behavior</span>
      </div>
      <label class="property-switch-row" for="column-hr">
        <span>
          <strong>Horizontal line</strong>
          <small>Add a divider before this column.</small>
        </span>
        <span class="property-switch">
          <input type="checkbox" id="column-hr" ${column.hr ? 'checked' : ''} />
          <span class="property-switch-track" aria-hidden="true"></span>
        </span>
      </label>
      <label class="property-switch-row" for="column-sticky">
        <span>
          <strong>Sticky</strong>
          <small>Keep this column visible while scrolling.</small>
        </span>
        <span class="property-switch">
          <input type="checkbox" id="column-sticky" ${column.sticky ? 'checked' : ''} />
          <span class="property-switch-track" aria-hidden="true"></span>
        </span>
      </label>
    </section>`;

    html += `<section class="property-section property-section-custom">
      <div class="property-section-title">
        <label for="column-css-custom">Custom classes</label>
      </div>
      <div class="property-text-control">
        <i class="fas fa-code" aria-hidden="true"></i>
        <input type="text" class="property-input" id="column-css-custom" value="${this.escapeHtml(unhandledClasses)}" placeholder="e.g. rounded shadow" autocomplete="off" spellcheck="false" />
      </div>
      <p class="property-help">Separate multiple CSS classes with spaces.</p>
    </section>`;
    
    // CSS preview
    html += `<div class="property-code-preview">
      <div class="property-code-preview-title">
        <span>Applied classes</span>
        <i class="fas fa-code" aria-hidden="true"></i>
      </div>
      <code id="column-css-preview"></code>
    </div>`;
    
    this.setPropertiesContent(html, { type: 'column', rowId, columnId });
    
    // Set up event listener for live preview
    const self = this;
    const updatePreview = (applyChanges = true) => {
      const small = document.getElementById('column-size-small')?.value || '';
      const medium = document.getElementById('column-size-medium')?.value || '';
      const large = document.getElementById('column-size-large')?.value || '';
      const smallOrder = document.getElementById('column-order-small')?.value || '';
      const mediumOrder = document.getElementById('column-order-medium')?.value || '';
      const largeOrder = document.getElementById('column-order-large')?.value || '';
      const paddingTop = document.getElementById('column-padding-top')?.value || '';
      const paddingBottom = document.getElementById('column-padding-bottom')?.value || '';
      const callout = document.getElementById('column-callout')?.value || '';
      const calloutBorder = document.getElementById('column-callout-border')?.value || '';
      const alignment = document.getElementById('column-alignment')?.value || '';
      const customInput = document.getElementById('column-css-custom');
      const rawCustom = customInput?.value || '';
      const customClasses = rawCustom.split(/\s+/).filter(Boolean);
      const custom = customClasses.filter(cssClass => !isColumnSizeClass(cssClass)).join(' ');
      if (customInput && customClasses.some(isColumnSizeClass)) {
        customInput.value = custom;
      }
      
      const classes = [
        small,
        medium,
        large,
        smallOrder ? `small-order-${smallOrder}` : '',
        mediumOrder ? `medium-order-${mediumOrder}` : '',
        largeOrder ? `large-order-${largeOrder}` : '',
        paddingTop,
        paddingBottom,
        callout,
        calloutBorder,
        alignment,
        custom
      ].filter(c => c);
      const preview = document.getElementById('column-css-preview');
      if (preview) {
        preview.textContent = classes.length > 0 ? classes.join(' ') : '(no classes applied)';
      }
      
      // Save to data model
      if (applyChanges && self.editor && self.editor.getLayoutManager) {
        self.editor.getLayoutManager().updateColumnClass(rowId, columnId, classes.join(' '));
        const row = self.editor.getLayoutManager().getRow(rowId);
        if (row && self.editor.getCanvasController) {
          self.editor.getCanvasController().renderRow(rowId, row);
          // Re-highlight the column after re-render
          setTimeout(() => {
            const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
            if (rowElement) {
              const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
              if (columnElement) {
                columnElement.classList.add('selected');
              }
            }
          }, 0);
        }
        if (self.editor.saveToHistory) {
          self.editor.saveToHistory();
        }
        
        // Enhancement: Auto-refresh preview when property is edited and preview is active
        self.refreshPreviewIfActive();
      }
    };
    
    ['column-order-small', 'column-order-medium', 'column-order-large', 'column-css-custom'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', function() { updatePreview(); });
        el.addEventListener('input', function() { updatePreview(); });
      }
    });

    this.content.querySelectorAll('.property-range[data-target]').forEach(control => {
      control.addEventListener('input', function() {
        const values = JSON.parse(this.getAttribute('data-values') || '[]');
        const labels = JSON.parse(this.getAttribute('data-labels') || '[]');
        const index = Number.parseInt(this.value, 10);
        const target = document.getElementById(this.getAttribute('data-target'));
        const output = document.getElementById(`${this.getAttribute('data-target')}-output`);
        if (target) target.value = values[index] || '';
        if (output) output.textContent = labels[index] || '';
        updatePreview();
      });
    });

    this.content.querySelectorAll('[data-property-choice]').forEach(group => {
      group.querySelectorAll('[data-value]').forEach(button => {
        const selectChoice = function() {
          const target = document.getElementById(group.getAttribute('data-property-choice'));
          if (target) target.value = this.getAttribute('data-value') || '';
          group.querySelectorAll('[data-value]').forEach(choice => {
            const selected = choice === this;
            choice.classList.toggle('active', selected);
            choice.setAttribute('aria-checked', String(selected));
            choice.tabIndex = selected ? 0 : -1;
          });
          updatePreview();
        };
        button.addEventListener('click', selectChoice);
        button.addEventListener('keydown', function(event) {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          const buttons = Array.from(group.querySelectorAll('[data-value]'));
          const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
          const next = buttons[(buttons.indexOf(this) + direction + buttons.length) % buttons.length];
          next.focus();
          selectChoice.call(next);
        });
      });
    });
    
    // Opening properties must not rewrite the model or history.
    updatePreview(false);
    self.skipPreviewRefresh = false;
    
    // Add hr checkbox listener
    const hrCheckbox = document.getElementById('column-hr');
    if (hrCheckbox) {
      hrCheckbox.addEventListener('change', function() {
        const row = self.editor.getLayoutManager().getRow(rowId);
        if (row) {
          const column = row.columns.find(c => c.id === columnId);
          if (column) {
            column.hr = this.checked;
            if (self.editor.getCanvasController) {
              self.editor.getCanvasController().renderRow(rowId, row);
              // Re-highlight the column after re-render
              setTimeout(() => {
                const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                if (rowElement) {
                  const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                  if (columnElement) {
                    columnElement.classList.add('selected');
                  }
                }
              }, 0);
            }
            if (self.editor.saveToHistory) {
              self.editor.saveToHistory();
            }
            
            // Enhancement: Auto-refresh preview when property is edited and preview is active
            self.refreshPreviewIfActive();
          }
        }
      });
    }
    
    // Add sticky checkbox listener
    const stickyCheckbox = document.getElementById('column-sticky');
    if (stickyCheckbox) {
      stickyCheckbox.addEventListener('change', function() {
        const row = self.editor.getLayoutManager().getRow(rowId);
        if (row) {
          const column = row.columns.find(c => c.id === columnId);
          if (column) {
            column.sticky = this.checked;
            if (self.editor.getCanvasController) {
              self.editor.getCanvasController().renderRow(rowId, row);
              // Re-highlight the column after re-render
              setTimeout(() => {
                const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                if (rowElement) {
                  const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                  if (columnElement) {
                    columnElement.classList.add('selected');
                  }
                }
              }, 0);
            }
            if (self.editor.saveToHistory) {
              self.editor.saveToHistory();
            }
            
            // Enhancement: Auto-refresh preview when property is edited and preview is active
            self.refreshPreviewIfActive();
          }
        }
      });
    }
    
    // Highlight the column in the canvas
    this.highlightColumn(rowId, columnId);
  }
  
  /**
   * Show widget properties
   */
  showWidgetProperties(rowId, columnId, widgetId) {
    // Clear any previously highlighted row or column
    this.clearHighlight();
    
    console.debug('PropertiesPanel: showWidgetProperties called with:', { rowId, columnId, widgetId });
    const widget = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    if (!widget) {
      console.warn('PropertiesPanel: Widget not found in layout manager:', { rowId, columnId, widgetId });
      return;
    }

    // Highlight the widget in the preview if preview is enabled (for preview-layout mode)
    if (globalThis.previewHoverManager && typeof globalThis.previewHoverManager.selectElementByContext === 'function') {
      const previewStateGroup = document.getElementById('preview-state-group');
      const currentPreviewState = previewStateGroup ? previewStateGroup.dataset.previewState : 'preview';
      // Only highlight in preview if preview is enabled (preview or preview-layout mode)
      if (currentPreviewState !== 'layout') {
        console.debug('PropertiesPanel: Highlighting widget in preview');
        globalThis.previewHoverManager.selectElementByContext({
          type: 'widget',
          rowId: rowId,
          columnId: columnId,
          widgetId: widgetId
        });
      }
    }
    
    console.debug('PropertiesPanel: Found widget:', widget);
    const definition = this.editor.widgetRegistry.get(widget.type);
    if (!definition) {
      console.warn('PropertiesPanel: Widget definition not found for type:', widget.type);
      this.setPropertiesContent('<p>Widget definition not found</p>', { type: 'widget', rowId, columnId, widgetId });
      return;
    }

    const widgetCssClasses = (widget.cssClass || '').split(' ').filter(cssClass => cssClass.trim());
    const widgetBoxStyleOptions = [
      { value: '', label: 'None' },
      { value: 'callout', label: 'Default' },
      { value: 'callout box', label: 'Box' },
      { value: 'callout primary', label: 'Primary' },
      { value: 'callout secondary', label: 'Secondary' },
      { value: 'callout success', label: 'Success' },
      { value: 'callout warning', label: 'Warning' },
      { value: 'platform-bleed-section-content', label: 'Bleed Content' },
      { value: 'platform-bleed-section-panel', label: 'Bleed Panel' }
    ];
    const widgetBorderStyleOptions = [
      { value: '', label: 'Default' },
      { value: 'no-border', label: 'No border' },
      { value: 'radius', label: 'Radius' },
      { value: 'round', label: 'Round' }
    ];
    const widgetTextStyleOptions = [
      { value: 'text-bold', label: 'Bold' },
      { value: 'text-underline', label: 'Underline' },
      { value: 'text-strike', label: 'Strikethrough' },
      { value: 'text-no-wrap', label: 'No Wrap' }
    ];
    const widgetAlignmentOptions = [
      { value: '', label: 'Default' },
      { value: 'text-left', label: 'Left' },
      { value: 'text-right', label: 'Right' },
      { value: 'text-center', label: 'Center' },
      { value: 'text-justify', label: 'Justify' }
    ];
    const findWidgetOptionValue = (options) => options
      .slice()
      .sort((a, b) => b.value.length - a.value.length)
      .find(option => option.value && option.value.split(' ').every(cssClass => widgetCssClasses.includes(cssClass)))?.value || '';
    const widgetBoxStyle = findWidgetOptionValue(widgetBoxStyleOptions);
    const widgetBorderStyle = findWidgetOptionValue(widgetBorderStyleOptions);
    const widgetTextStyles = widgetTextStyleOptions
      .map(option => option.value)
      .filter(cssClass => widgetCssClasses.includes(cssClass));
    const widgetAlignment = findWidgetOptionValue(widgetAlignmentOptions);
    const handledWidgetClasses = [widgetBoxStyle, widgetBorderStyle, ...widgetTextStyles, widgetAlignment]
      .filter(cssClass => cssClass)
      .flatMap(cssClass => cssClass.split(' '));
    const customWidgetClasses = widgetCssClasses.filter(cssClass => !handledWidgetClasses.includes(cssClass)).join(' ');

    const renderWidgetChoiceControl = (id, label, options, currentValue) => {
      const buttons = options.map(option => {
        const selected = option.value === currentValue;
        return `<button type="button" class="property-choice-button${selected ? ' active' : ''}" data-value="${this.escapeHtml(option.value)}" role="radio" aria-checked="${selected}" tabindex="${selected ? '0' : '-1'}">
          <span>${option.label}</span>
        </button>`;
      }).join('');
      return `<div class="property-group">
        <div class="property-label" id="${id}-label">${label}</div>
        <div class="property-choice-group" role="radiogroup" aria-labelledby="${id}-label" data-property-choice="${id}">
          ${buttons}
        </div>
        <input type="hidden" id="${id}" value="${this.escapeHtml(currentValue)}" />
      </div>`;
    };

    const renderWidgetToggleControl = (id, label, options, selectedValues) => {
      const buttons = options.map(option => {
        const selected = selectedValues.includes(option.value);
        return `<button type="button" class="property-choice-button${selected ? ' active' : ''}" data-value="${this.escapeHtml(option.value)}" aria-pressed="${selected}">
          <span>${option.label}</span>
        </button>`;
      }).join('');
      return `<div class="property-group">
        <div class="property-label" id="${id}-label">${label}</div>
        <div class="property-choice-group" aria-labelledby="${id}-label" data-property-toggle="${id}">
          ${buttons}
        </div>
      </div>`;
    };
    
    let html = `<div class="properties-heading">
      <div>
        <h6>${this.escapeHtml(definition.name)} Properties</h6>
        ${definition.description ? `<p>${this.escapeHtml(definition.description)}</p>` : ''}
      </div>
    </div>`;
    
    // Get the page link for generating unique IDs
    let pageLink = 'page';
    if (this.editor && this.editor.pagesTabManager && this.editor.pagesTabManager.getSelectedPageLink) {
      pageLink = this.editor.pagesTabManager.getSelectedPageLink();
      // Remove leading "/" if present
      if (pageLink && pageLink.startsWith('/')) {
        pageLink = pageLink.substring(1);
      }
    }
    
    const widgetProperties = Object.entries(definition.properties);
    if (widgetProperties.length > 0) {
      const propertyGroups = definition.propertyGroups || [{ name: 'default', label: 'Widget Specific', hint: 'Primary options' }];
      const groupedProperties = new Set();
      const selectedViewDefinition = definition.properties.view;
      const selectedView = widget.properties.hasOwnProperty('view')
        ? widget.properties.view
        : (selectedViewDefinition?.default || 'list');

      for (const group of propertyGroups) {
        const groupProperties = widgetProperties.filter(([propName, propDef]) => (propDef.group || 'default') === group.name);
        if (groupProperties.length === 0) {
          continue;
        }
        const groupViews = Array.isArray(group.views) ? group.views : null;
        const groupVisible = !groupViews || groupViews.includes(String(selectedView));
        html += `<section class="property-section widget-specific-properties property-view-section"${groupViews ? ` data-property-views="${this.escapeHtml(groupViews.join(','))}"` : ''}${groupVisible ? '' : ' hidden'}>
          <div class="property-section-title">
            <span>${this.escapeHtml(group.label || group.name)}</span>
            ${group.hint ? `<span class="property-section-hint">${this.escapeHtml(group.hint)}</span>` : ''}
          </div>`;
        for (const [propName, propDef] of groupProperties) {
          groupedProperties.add(propName);
          const propValue = widget.properties.hasOwnProperty(propName) ? widget.properties[propName] : undefined;
          html += this.renderPropertyField(propName, propDef, propValue, pageLink, selectedView);
        }
        html += '</section>';
      }

      const ungroupedProperties = widgetProperties.filter(([propName]) => !groupedProperties.has(propName));
      if (ungroupedProperties.length > 0) {
        html += `<section class="property-section widget-specific-properties">
          <div class="property-section-title">
            <span>Other Options</span>
          </div>`;
        for (const [propName, propDef] of ungroupedProperties) {
          const propValue = widget.properties.hasOwnProperty(propName) ? widget.properties[propName] : undefined;
          html += this.renderPropertyField(propName, propDef, propValue, pageLink, selectedView);
        }
        html += '</section>';
      }
    }

    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Appearance</span>
      </div>
      ${renderWidgetChoiceControl('widget-box-style', 'Box Style', widgetBoxStyleOptions, widgetBoxStyle)}
      ${renderWidgetChoiceControl('widget-border-style', 'Border Style', widgetBorderStyleOptions, widgetBorderStyle)}
      ${renderWidgetToggleControl('widget-text-style', 'Text Style', widgetTextStyleOptions, widgetTextStyles)}
      ${renderWidgetChoiceControl('widget-alignment', 'Align Text', widgetAlignmentOptions, widgetAlignment)}
    </section>`;
    
    html += `<section class="property-section">
      <div class="property-section-title">
        <span>Behavior</span>
      </div>
      <label class="property-switch-row" for="widget-hr">
        <span>
          <strong>Horizontal line</strong>
          <small>Add a divider before this widget.</small>
        </span>
        <span class="property-switch">
          <input type="checkbox" id="widget-hr" ${widget.hr ? 'checked' : ''} />
          <span class="property-switch-track" aria-hidden="true"></span>
        </span>
      </label>
      <label class="property-switch-row" for="widget-sticky">
        <span>
          <strong>Sticky</strong>
          <small>Keep this widget in view while the page scrolls.</small>
        </span>
        <span class="property-switch">
          <input type="checkbox" id="widget-sticky" ${widget.sticky ? 'checked' : ''} />
          <span class="property-switch-track" aria-hidden="true"></span>
        </span>
      </label>
      <div class="property-group widget-css-class-control">
        <div class="property-label">Additional CSS Classes</div>
        <input type="text" class="property-input" id="widget-css-class" value="${this.escapeHtml(customWidgetClasses)}" placeholder="e.g., margin-50" />
        <p class="property-help">Any additional custom classes (space-separated)</p>
      </div>
    </section>`;
    
    this.setPropertiesContent(html, { type: 'widget', rowId, columnId, widgetId });

    // Set up event listeners for immediate save for all widget properties
    const self = this;
    
    // Add listeners to all property inputs
    if (definition && definition.properties) {
      for (const propName of Object.keys(definition.properties)) {
        const element = document.getElementById(`prop-${propName}`);
        if (element) {
          const updatePropertyOnChange = () => {
            const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
            if (widgetData) {
              const propDef = definition.properties[propName];
              if (propDef.type === 'checkbox') {
                widgetData.properties[propName] = element.checked ? 'true' : 'false';
              } else {
                widgetData.properties[propName] = element.value;
                if (propDef.type === 'range') {
                  const output = document.getElementById(`prop-${propName}-output`);
                  if (output) {
                    output.textContent = `${element.value}${propDef.unit || ''}`;
                  }
                }
              }
              if (self.editor.getCanvasController) {
                const row = self.editor.getLayoutManager().getRow(rowId);
                self.editor.getCanvasController().renderRow(rowId, row);
                // Re-highlight the widget after re-render
                setTimeout(() => {
                  const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                  if (rowElement) {
                    const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                    if (columnElement) {
                      const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                      if (widgetElement) {
                        widgetElement.classList.add('selected');
                      }
                    }
                  }
                }, 0);
              }
              if (self.editor.saveToHistory) {
                self.editor.saveToHistory();
              }

              if (propName === 'view') {
                self.updatePropertyViewVisibility(element.value);
              }
              
              // Enhancement: Auto-refresh preview when property is edited and preview is active
              self.refreshPreviewIfActive();
            }
          };

          element.addEventListener('change', updatePropertyOnChange);
          element.addEventListener('input', updatePropertyOnChange);

          const iconGroup = this.content.querySelector(`[data-property-icon-group="${propName}"]`);
          if (iconGroup) {
            iconGroup.querySelectorAll('[data-value]').forEach(button => {
              const selectChoice = function() {
                element.value = this.getAttribute('data-value') || '';
                iconGroup.querySelectorAll('[data-value]').forEach(choice => {
                  const selected = choice === this;
                  choice.classList.toggle('active', selected);
                  choice.setAttribute('aria-checked', String(selected));
                  choice.tabIndex = selected ? 0 : -1;
                });
                updatePropertyOnChange();
              };
              button.addEventListener('click', selectChoice);
              button.addEventListener('keydown', function(event) {
                if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
                event.preventDefault();
                const buttons = Array.from(iconGroup.querySelectorAll('[data-value]'));
                const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
                const next = buttons[(buttons.indexOf(this) + direction + buttons.length) % buttons.length];
                next.focus();
                selectChoice.call(next);
              });
            });
          }
        }
      }
    }
    
    // Update widget CSS class and set up listeners for CSS class and HR checkbox
    
    const hrCheckbox = document.getElementById('widget-hr');
    if (hrCheckbox) {
      hrCheckbox.addEventListener('change', function() {
        const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
        if (widgetData) {
          widgetData.hr = this.checked;
          if (self.editor.getCanvasController) {
            const row = self.editor.getLayoutManager().getRow(rowId);
            self.editor.getCanvasController().renderRow(rowId, row);
            // Re-highlight the widget after re-render
            setTimeout(() => {
              const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
              if (rowElement) {
                const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                if (columnElement) {
                  const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                  if (widgetElement) {
                    widgetElement.classList.add('selected');
                  }
                }
              }
            }, 0);
          }
          if (self.editor.saveToHistory) {
            self.editor.saveToHistory();
          }
          
          // Enhancement: Auto-refresh preview when property is edited and preview is active
          self.refreshPreviewIfActive();
        }
      });
    }
    
    // Add sticky checkbox listener
    const stickyCheckbox = document.getElementById('widget-sticky');
    if (stickyCheckbox) {
      stickyCheckbox.addEventListener('change', function() {
        const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
        if (widgetData) {
          widgetData.sticky = this.checked;
          if (self.editor.getCanvasController) {
            const row = self.editor.getLayoutManager().getRow(rowId);
            self.editor.getCanvasController().renderRow(rowId, row);
            // Re-highlight the widget after re-render
            setTimeout(() => {
              const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
              if (rowElement) {
                const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                if (columnElement) {
                  const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                  if (widgetElement) {
                    widgetElement.classList.add('selected');
                  }
                }
              }
            }, 0);
          }
          if (self.editor.saveToHistory) {
            self.editor.saveToHistory();
          }
          
          // Enhancement: Auto-refresh preview when property is edited and preview is active
          self.refreshPreviewIfActive();
        }
      });
    }
    
    const updateWidgetCssClass = () => {
      const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
      if (!widgetData) return;
      const boxStyle = document.getElementById('widget-box-style')?.value || '';
      const borderStyle = document.getElementById('widget-border-style')?.value || '';
      const textStyles = Array.from(document.querySelectorAll('[data-property-toggle="widget-text-style"] .property-choice-button.active'))
        .map(button => button.getAttribute('data-value'))
        .filter(Boolean);
      const alignment = document.getElementById('widget-alignment')?.value || '';
      const custom = document.getElementById('widget-css-class')?.value.trim() || '';
      widgetData.cssClass = [boxStyle, borderStyle, ...textStyles, alignment, custom].filter(cssClass => cssClass).join(' ');
      if (self.editor.getCanvasController) {
        const row = self.editor.getLayoutManager().getRow(rowId);
        self.editor.getCanvasController().renderRow(rowId, row);
        setTimeout(() => {
          const widgetElement = document.querySelector(`[data-row-id="${rowId}"] [data-column-id="${columnId}"] [data-widget-id="${widgetId}"]`);
          if (widgetElement) {
            widgetElement.classList.add('selected');
          }
        }, 0);
      }
      if (self.editor.saveToHistory) {
        self.editor.saveToHistory();
      }
      self.refreshPreviewIfActive();
    };

    this.content.querySelectorAll('[data-property-choice]').forEach(group => {
      group.querySelectorAll('[data-value]').forEach(button => {
        const selectChoice = function() {
          const target = document.getElementById(group.getAttribute('data-property-choice'));
          if (target) target.value = this.getAttribute('data-value') || '';
          group.querySelectorAll('[data-value]').forEach(choice => {
            const selected = choice === this;
            choice.classList.toggle('active', selected);
            choice.setAttribute('aria-checked', String(selected));
            choice.tabIndex = selected ? 0 : -1;
          });
          updateWidgetCssClass();
        };
        button.addEventListener('click', selectChoice);
        button.addEventListener('keydown', function(event) {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          const buttons = Array.from(group.querySelectorAll('[data-value]'));
          const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
          const next = buttons[(buttons.indexOf(this) + direction + buttons.length) % buttons.length];
          next.focus();
          selectChoice.call(next);
        });
      });
    });

    this.content.querySelectorAll('[data-property-toggle]').forEach(group => {
      group.querySelectorAll('[data-value]').forEach(button => {
        button.addEventListener('click', function() {
          const selected = !this.classList.contains('active');
          this.classList.toggle('active', selected);
          this.setAttribute('aria-pressed', String(selected));
          updateWidgetCssClass();
        });
      });
    });

    // Add listener for CSS class input
    const cssClassInput = document.getElementById('widget-css-class');
    if (cssClassInput) {
      cssClassInput.addEventListener('input', updateWidgetCssClass);
    }

    // Initialize color pickers
    this.initColorPickers(rowId, columnId, widgetId, definition);
    
    // Initialize HTML editors
    this.initHtmlEditors(rowId, columnId, widgetId, definition);
    
    // Initialize XML properties
    this.initXmlProperties(rowId, columnId, widgetId, definition);
    
    // Initialize contentUniqueId properties
    this.initContentUniqueIdProperties(rowId, columnId, widgetId, definition);

    // Initialize formUniqueId properties
    this.initFormUniqueIdProperties(rowId, columnId, widgetId, definition);
    
    // Initialize collectionUniqueId properties
    this.initCollectionUniqueIdProperties(rowId, columnId, widgetId, definition);

    // Initialize collection-driven ordered column properties
    this.initOrderedColumnProperties(rowId, columnId, widgetId, definition);

    // Initialize collection-driven category and filter properties
    this.initCollectionFilterProperties(rowId, columnId, widgetId, definition);

    // Initialize visual content selector previews
    this.initCssSelectorProperties(rowId, columnId, widgetId, definition);

    // Initialize buttons that open property URLs
    this.initOpenInNewTabProperties(rowId, columnId, widgetId, definition);
    
    // Initialize icon pickers
    this.initIconPickers(rowId, columnId, widgetId, definition);

    // Initialize image browser and upload controls
    this.initImageProperties(rowId, columnId, widgetId, definition);
  }

  /**
   * Initialize image browsers and uploads for image properties
   */
  initImageProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type !== 'image') {
        return;
      }

      const input = document.getElementById(`prop-${propName}`);
      const browseButton = document.getElementById(`browse-image-${propName}`);
      const uploadInput = document.getElementById(`upload-image-${propName}`);
      const preview = document.getElementById(`image-preview-${propName}`);
      const status = document.getElementById(`image-status-${propName}`);
      if (!input || !browseButton || !uploadInput) {
        return;
      }

      const updatePreview = () => {
        if (!preview) {
          return;
        }
        preview.src = input.value.trim();
        preview.style.display = input.value.trim() ? 'block' : 'none';
      };

      browseButton.addEventListener('click', () => {
        const reveal = document.getElementById('imageBrowserReveal');
        if (!reveal || !globalThis.jQuery) {
          if (status) {
            status.textContent = 'The image browser is unavailable.';
          }
          return;
        }
        reveal.dataset.inputId = input.id;
        reveal.dataset.previewId = preview ? preview.id : '';
        globalThis.jQuery(reveal).foundation('open');
      });

      input.addEventListener('input', updatePreview);
      uploadInput.addEventListener('change', () => {
        const file = uploadInput.files && uploadInput.files[0];
        if (!file) {
          return;
        }
        const uploadUrl = this.editor?.config?.imageUploadUrl;
        if (!uploadUrl) {
          if (status) {
            status.textContent = 'Image upload is unavailable.';
          }
          return;
        }
        if (status) {
          status.textContent = 'Uploading...';
        }
        uploadInput.disabled = true;

        const formData = new FormData();
        formData.append('file', file);
        const request = new XMLHttpRequest();
        request.open('POST', uploadUrl);
        request.onload = () => {
          let response;
          try {
            response = JSON.parse(request.responseText);
          } catch (error) {
            response = null;
          }
          uploadInput.disabled = false;
          uploadInput.value = '';
          if (request.status < 200 || request.status >= 300 || !response?.location) {
            if (status) {
              status.textContent = 'Upload failed. Use a PNG, JPEG, GIF, or WebP image.';
            }
            return;
          }
          input.value = response.location;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (status) {
            status.textContent = 'Image uploaded';
          }
        };
        request.onerror = () => {
          uploadInput.disabled = false;
          uploadInput.value = '';
          if (status) {
            status.textContent = 'Upload failed. Please try again.';
          }
        };
        request.send(formData);
      });
    });
  }
  
  /**
   * Initialize XML array properties with add/edit/delete functionality
   */
  initXmlProperties(rowId, columnId, widgetId, widgetDef) {
    // Find all XML property edit buttons
    const editButtons = this.content.querySelectorAll('button[id^="edit-"]');
    
    editButtons.forEach((button) => {
      const propName = button.id.replace('edit-', '');
      const propDef = widgetDef.properties[propName];
      
      if (!propDef || propDef.type !== 'xml') return;
      
      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.openXmlPropertyModal(propName, propDef, rowId, columnId, widgetId);
      });
    });
  }
  
  /**
   * Open modal dialog for editing XML properties with table-like spreadsheet view
   */
  openXmlPropertyModal(propName, propDef, rowId, columnId, widgetId) {
    const schema = propDef.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'item';
    const attributes = itemSchema.attributes || {};
    
    // Get current widget data to fetch existing items
    const widgetData = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    const currentValue = widgetData?.properties[propName] || '';
    
    // Parse existing items
    let items = [];
    if (currentValue && typeof currentValue === 'string') {
      items = this.parseXmlArrayFromString(currentValue, schema);
    } else if (Array.isArray(currentValue)) {
      items = currentValue;
    }
    
    // Create and show modal
    this.showXmlPropertyModal(propName, propDef.label, itemName, attributes, items, (updatedItems) => {
      // Save the updated items
      this.saveXmlProperty(propName, propDef, updatedItems, rowId, columnId, widgetId);
      
      // Update the summary in the panel
      const summary = document.getElementById(`xml-summary-${propName}`);
      if (summary) {
        if (updatedItems.length === 0) {
          summary.innerHTML = `<div style="color:var(--editor-text-muted);font-style:italic;flex:1;">No ${itemName} entries yet</div><button type="button" class="button small radius no-gap" style="margin-left:10px;">Edit</button>`;
        } else {
          summary.innerHTML = `<div style="color:var(--editor-text);flex:1;"><strong>${updatedItems.length}</strong> ${itemName}${updatedItems.length === 1 ? '' : 's'} configured</div><button type="button" class="button small radius no-gap" style="margin-left:10px;">Edit</button>`;
        }
        
        // Re-attach edit button listener
        const editBtn = summary.querySelector('button');
        if (editBtn) {
          editBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.openXmlPropertyModal(propName, propDef, rowId, columnId, widgetId);
          });
        }
      }
    });
  }
  
  /**
   * Show modal dialog with spreadsheet-like view for XML property items
   */
  showXmlPropertyModal(propName, propLabel, itemName, attributes, items, onSave) {
    // Create modal HTML
    let modalHtml = `
      <div id="xml-property-modal-${propName}" class="xml-property-modal" style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
      ">
        <div class="xml-property-modal-content" style="
          background: var(--editor-panel-bg);
          border-radius: 8px;
          padding: 30px;
          max-width: 90%;
          max-height: 90vh;
          overflow: auto;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
          min-width: 600px;
        ">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h4 style="margin: 0; color: var(--editor-text);">Edit ${propLabel}</h4>
            <button type="button" class="close-modal" style="
              background: none;
              border: none;
              font-size: 24px;
              cursor: pointer;
              color: var(--editor-text);
              padding: 0;
              width: 30px;
              height: 30px;
              display: flex;
              align-items: center;
              justify-content: center;
            ">×</button>
          </div>
          
          <!-- Spreadsheet table -->
          <div style="overflow-x: auto; margin-bottom: 20px; border: 1px solid var(--editor-border); border-radius: 4px;">
            <table id="xml-items-table-${propName}" class="xml-items-table" style="
              width: 100%;
              border-collapse: collapse;
              background: var(--editor-bg);
            ">
              <thead style="background: var(--editor-hover-bg); border-bottom: 2px solid var(--editor-border);">
                <tr>
                  <th style="padding: 10px; text-align: center; width: 30px; color: var(--editor-text); font-weight: bold;" title="Drag to reorder"><i class="fa fa-bars"></i></th>
                  <th style="padding: 10px; text-align: center; width: 40px; color: var(--editor-text); font-weight: bold;">№</th>
    `;

    // Add column headers for each attribute
    for (const [attrName, attrDef] of Object.entries(attributes)) {
      const columnLabel = attrDef.label || attrName;
      const requiredMark = attrDef.required ? ' <span style="color: #dc3545;">*</span>' : '';
      modalHtml += `<th style="padding: 10px; text-align: left; color: var(--editor-text); font-weight: bold; white-space: nowrap;">${columnLabel}${requiredMark}</th>`;
    }
    
    modalHtml += `
                  <th style="padding: 10px; text-align: center; width: 50px; color: var(--editor-text); font-weight: bold;">Actions</th>
                </tr>
              </thead>
              <tbody id="xml-modal-tbody-${propName}">
    `;
    
    // Add rows for each item
    items.forEach((item, index) => {
      modalHtml += this.renderXmlModalTableRow(propName, index, item, itemName, attributes);
    });
    
    modalHtml += `
              </tbody>
            </table>
          </div>
          
          <!-- Empty state -->
          <div id="xml-modal-empty-${propName}" style="
            display: ${items.length === 0 ? 'block' : 'none'};
            text-align: center;
            color: var(--editor-text-muted);
            font-style: italic;
            padding: 40px 20px;
          ">
            No ${itemName} entries yet
          </div>
          
          <!-- Action buttons -->
          <div style="display: flex; gap: 10px; margin-bottom: 20px;">
            <button type="button" id="add-item-${propName}" class="button radius" style="flex: 0 0 auto;">
              Add ${itemName}
            </button>
            <button type="button" id="duplicate-row-${propName}" class="button radius secondary" style="flex: 0 0 auto; display: none;">
              Duplicate Selected
            </button>
          </div>
          
          <!-- Modal footer -->
          <div style="display: flex; gap: 10px; justify-content: flex-end; border-top: 1px solid var(--editor-border); padding-top: 20px;">
            <button type="button" class="button radius secondary cancel-modal">Cancel</button>
            <button type="button" class="button radius save-modal">Apply Changes</button>
          </div>
        </div>
      </div>
    `;
    
    // Insert modal into DOM
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHtml;
    document.body.appendChild(modalContainer);
    
    const modal = document.getElementById(`xml-property-modal-${propName}`);
    const tbody = document.getElementById(`xml-modal-tbody-${propName}`);
    const emptyState = document.getElementById(`xml-modal-empty-${propName}`);
    const table = document.getElementById(`xml-items-table-${propName}`);
    const addBtn = document.getElementById(`add-item-${propName}`);
    const saveBtn = modal.querySelector('.save-modal');
    const cancelBtn = modal.querySelector('.cancel-modal');
    const closeBtn = modal.querySelector('.close-modal');
    
    // Track current items in modal
    let currentItems = [...items];
    // Initialize table, listeners, and Dragula on open
    this.updateXmlModalTable(propName, itemName, attributes, currentItems, tbody, emptyState, table);
    
    // Add button handler
    addBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const newItem = {};
      for (const [attrName, attrDef] of Object.entries(attributes)) {
        newItem[attrName] = attrDef.default || '';
      }
      currentItems.push(newItem);
      this.updateXmlModalTable(propName, itemName, attributes, currentItems, tbody, emptyState, table);
    });
    
    // Save button handler
    saveBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const savedItems = this.getXmlItemsFromModal(propName, attributes);
      onSave(savedItems);
      modal.remove();
    });
    
    // Cancel button handler
    const closeModal = () => {
      modal.remove();
    };
    
    cancelBtn.addEventListener('click', closeModal);
    closeBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }
  
  /**
   * Render a single row in the XML items table
   */
  renderXmlModalTableRow(propName, index, item, itemName, attributes) {
    let html = `<tr class="xml-modal-row" data-item-index="${index}" data-original-index="${index}" style="border-bottom: 1px solid var(--editor-border); background: var(--editor-bg); transition: background-color 0.2s ease;">`;
    
    // Drag handle - only this cell is draggable
    html += `<td class="drag-handle" draggable="true" style="padding: 10px; text-align: center; color: var(--editor-text-muted); font-size: 16px; cursor: grab; background: var(--editor-panel-bg); user-select: none;"><i class="fa fa-grip-vertical"></i></td>`;
    
    // Row number
    html += `<td style="padding: 10px; text-align: center; color: var(--editor-text-muted); font-size: 12px; background: var(--editor-panel-bg);">${index + 1}</td>`;
    
    // Attribute fields
    for (const [attrName, attrDef] of Object.entries(attributes)) {
      const attrValue = (item && item[attrName]) || attrDef.default || '';
      const fieldId = `xml-modal-field-${propName}-${index}-${attrName}`;
      
      html += `<td style="padding: 8px; color: var(--editor-text);">`;
      
      // Render based on attribute type
      if (attrDef.type === 'select' && attrDef.options) {
        html += `<select id="${fieldId}" class="xml-modal-field property-input no-gap" data-attr="${attrName}" data-index="${index}" style="width: 100%; padding: 5px; border: 1px solid var(--editor-border); border-radius: 3px;">`;
        for (const option of attrDef.options) {
          const optionValue = typeof option === 'object' ? option.value : option;
          const optionLabel = typeof option === 'object' ? option.label : option;
          const selected = attrValue === optionValue ? 'selected' : '';
          html += `<option value="${optionValue}" ${selected}>${optionLabel}</option>`;
        }
        html += `</select>`;
      } else if (attrDef.type === 'checkbox') {
        const checked = attrValue === 'true' || attrValue === true ? 'checked' : '';
        html += `<input type="checkbox" id="${fieldId}" class="xml-modal-field no-gap" data-attr="${attrName}" data-index="${index}" ${checked} style="cursor: pointer;" />`;
      } else {
        html += `<input type="text" id="${fieldId}" class="xml-modal-field property-input no-gap" data-attr="${attrName}" data-index="${index}" value="${this.escapeHtml(attrValue)}" style="width: 100%; padding: 5px; border: 1px solid var(--editor-border); border-radius: 3px;" />`;
      }
      
      html += `</td>`;
    }
    
    // Actions column
    html += `<td style="padding: 8px; text-align: center;">`;
    html += `<button type="button" class="delete-row-btn" data-index="${index}" style="
      padding: 4px 8px;
      font-size: 11px;
      background: var(--editor-hover-bg);
      border: 1px solid var(--editor-border);
      border-radius: 3px;
      cursor: pointer;
      color: #dc3545;
    ">Delete</button>`;
    html += `</td>`;
    
    html += `</tr>`;
    
    return html;
  }
  
  /**
   * Update the modal table with current items
   */
  updateXmlModalTable(propName, itemName, attributes, currentItems, tbody, emptyState, table) {
    console.debug('XML Modal: updateXmlModalTable()', { propName, itemCount: currentItems.length });
    
    // Destroy any existing Dragula instance BEFORE clearing DOM
    if (tbody._dragula) {
      console.debug('XML Modal: destroying dragula instance before DOM clear');
      tbody._dragula.destroy();
      tbody._dragula = null;
    }
    
    // Remove old event listeners if they exist
    if (tbody._dragHandlers) {
      tbody.removeEventListener('dragstart', tbody._dragHandlers.dragstart);
      tbody.removeEventListener('dragend', tbody._dragHandlers.dragend);
      tbody.removeEventListener('dragover', tbody._dragHandlers.dragover);
      tbody.removeEventListener('dragleave', tbody._dragHandlers.dragleave);
      tbody.removeEventListener('drop', tbody._dragHandlers.drop);
      tbody._dragHandlers = null;
    }
    
    // Clear and rebuild table body
    tbody.innerHTML = '';
    
    currentItems.forEach((item, index) => {
      const rowHtml = this.renderXmlModalTableRow(propName, index, item, itemName, attributes);
      tbody.insertAdjacentHTML('beforeend', rowHtml);
    });
    
    // Update empty state
    if (currentItems.length === 0) {
      emptyState.style.display = 'block';
      table.style.display = 'none';
    } else {
      emptyState.style.display = 'none';
      table.style.display = 'table';
    }
    
    // Attach event listeners to delete buttons and input fields
    this.attachXmlModalListeners(propName, itemName, attributes, currentItems, tbody, emptyState, table);
    console.debug('XML Modal: attached input/delete listeners', { propName });
    
    // Attach drag and drop listeners
    this.attachXmlModalDragListeners(propName, itemName, attributes, currentItems, tbody, emptyState, table);
    console.debug('XML Modal: attached drag listeners', { propName });
  }
  
  /**
   * Attach drag and drop event listeners for row reordering
   */
  attachXmlModalDragListeners(propName, itemName, attributes, currentItems, tbody, emptyState, table) {
    console.debug('Dragula: attachXmlModalDragListeners()', { propName, itemCount: currentItems.length });
    this.ensureDragulaLoaded(() => {
      console.debug('Dragula: ensure loaded callback start', { propName });
      // Note: destroy is now done in updateXmlModalTable BEFORE DOM rebuild
      const drake = dragula([tbody], {
        // Scope mirror container to the modal/table to reduce global side-effects
        mirrorContainer: (table && table.closest && table.closest('.modal-content')) || (table && table.parentElement) || document.body,
        direction: 'vertical',
        copy: false,
        revertOnSpill: true,
        accepts: (el, target, source, sibling) => target === source,
        moves: (el, source, handle, sibling) => {
          if (!handle) return false;
          const isHandle = handle.classList.contains('drag-handle') || !!handle.closest('.drag-handle');
          console.debug('Dragula: moves()', { allow: isHandle, handleClass: handle.className, hasClosest: !!handle.closest });
          return isHandle;
        },
        invalid: (el, handle) => {
          if (!handle) return true;
          const isDelete = handle.classList.contains('delete-row-btn') || !!handle.closest('.delete-row-btn');
          const isInput = ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(handle.tagName);
          const invalid = isDelete || isInput;
          console.debug('Dragula: invalid()', { isDelete, isInput, invalid });
          return invalid;
        }
      });
      console.debug('Dragula: initialized', { rows: tbody.querySelectorAll('tr.xml-modal-row').length });
      // Safety cleanup: remove any lingering dragula classes/mirror nodes after drag ends
      drake.on('dragend', () => {
        try {
          if (document && document.body && document.body.classList) {
            document.body.classList.remove('gu-unselectable');
          }
          Array.prototype.slice.call(document.querySelectorAll('.gu-mirror')).forEach(node => {
            if (node && node.parentNode) node.parentNode.removeChild(node);
          });
        } catch (e) {
          console.debug('Dragula cleanup guard error:', e);
        }
      });
      drake.on('drop', () => {
        const rows = Array.from(tbody.querySelectorAll('tr.xml-modal-row'));
        const order = rows.map(r => Number.parseInt(r.dataset.originalIndex, 10));
        console.debug('Dragula: drop()', { order });
        const newItems = order.map(i => currentItems[i]);
        currentItems.splice(0, currentItems.length, ...newItems);
        this.updateXmlModalTable(propName, itemName, attributes, currentItems, tbody, emptyState, table);
      });
      tbody._dragula = drake;
      console.debug('Dragula: instance stored on tbody');
    });
  }

  /**
   * Ensure Dragula JS/CSS are loaded before usage
   */
  ensureDragulaLoaded(callback) {
    if (typeof globalThis !== 'undefined' && globalThis.dragula) {
      console.debug('Dragula: already loaded');
      callback && callback();
      return;
    }
    if (this._dragulaLoading) {
      console.debug('Dragula: load in progress; queueing callback');
      this._dragulaCallbacks = this._dragulaCallbacks || [];
      this._dragulaCallbacks.push(callback);
      return;
    }
    this._dragulaLoading = true;
    this._dragulaCallbacks = this._dragulaCallbacks || [];
    if (callback) this._dragulaCallbacks.push(callback);
    const head = document.head || document.getElementsByTagName('head')[0];
    const cssHref = '/javascript/dragula-3.7.3/dragula.min.css';
    if (!document.querySelector(`link[href="${cssHref}"]`)) {
      console.debug('Dragula: injecting CSS', { href: cssHref });
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssHref;
      head.appendChild(link);
    }
    
    setTimeout(() => {
      this._dragulaLoading = false;
      const callbacks = this._dragulaCallbacks || [];
      this._dragulaCallbacks = [];
      console.debug('Dragula: script already present; executing callbacks', { count: callbacks.length });
      callbacks.forEach(cb => { if (cb) cb(); });
    }, 0);
  
  }
  
  /**
   * Attach event listeners to modal table elements
   */
  attachXmlModalListeners(propName, itemName, attributes, currentItems, tbody, emptyState, table) {
    // Delete button listeners - attach directly to buttons for reliability
    const deleteButtons = tbody.querySelectorAll('.delete-row-btn');
    deleteButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.stopImmediatePropagation();
        console.debug('XML Modal: delete clicked', { propName, index: Number.parseInt(btn.dataset.index, 10) });
        const indexToDelete = Number.parseInt(btn.dataset.index, 10);
        currentItems.splice(indexToDelete, 1);
        this.updateXmlModalTable(propName, itemName, attributes, currentItems, tbody, emptyState, table);
      }, true); // Use capture phase to ensure it fires first
    });
    
    // Input field change listeners
    const fields = tbody.querySelectorAll('.xml-modal-field');
    fields.forEach((field) => {
      field.addEventListener('change', () => {
        this.updateXmlModalItemsFromTable(propName, attributes, currentItems, tbody);
      });
      field.addEventListener('input', () => {
        this.updateXmlModalItemsFromTable(propName, attributes, currentItems, tbody);
      });
    });
  }
  
  /**
   * Update currentItems array from modal table values
   */
  updateXmlModalItemsFromTable(propName, attributes, currentItems, tbody) {
    const rows = tbody.querySelectorAll('tr[data-item-index]');
    rows.forEach((row, index) => {
      const item = {};
      for (const [attrName] of Object.entries(attributes)) {
        const fieldId = `xml-modal-field-${propName}-${index}-${attrName}`;
        const field = document.getElementById(fieldId);
        if (field) {
          const attrDef = attributes[attrName];
          if (attrDef.type === 'checkbox') {
            item[attrName] = field.checked ? 'true' : 'false';
          } else {
            item[attrName] = field.value;
          }
        }
      }
      currentItems[index] = item;
    });
  }
  
  /**
   * Get XML items from modal table
   */
  getXmlItemsFromModal(propName, attributes) {
    const items = [];
    const tbody = document.getElementById(`xml-modal-tbody-${propName}`);
    if (!tbody) return items;
    
    const rows = tbody.querySelectorAll('tr[data-item-index]');
    rows.forEach((row, index) => {
      const item = {};
      for (const [attrName] of Object.entries(attributes)) {
        const fieldId = `xml-modal-field-${propName}-${index}-${attrName}`;
        const field = document.getElementById(fieldId);
        if (field) {
          const attrDef = attributes[attrName];
          if (attrDef.type === 'checkbox') {
            item[attrName] = field.checked ? 'true' : 'false';
          } else {
            item[attrName] = field.value;
          }
        }
      }
      items.push(item);
    });
    
    return items;
  }

  /**
   * Add a new XML item to the array
   */
  addXmlItem(propName, propDef, rowId, columnId, widgetId) {
    const schema = propDef.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'item';
    const attributes = itemSchema.attributes || {};
    
    // Get current items
    const itemsContainer = document.getElementById(`xml-items-${propName}`);
    
    const currentItems = this.getXmlItemsFromUI(propName, itemName, attributes);
    
    // Create new item with defaults
    const newItem = {};
    for (const [attrName, attrDef] of Object.entries(attributes)) {
      if (attrDef.default === undefined) {
        newItem[attrName] = '';
      } else {
        newItem[attrName] = attrDef.default;
      }
    }
    
    currentItems.push(newItem);
    
    // Re-render items container
    const newItemIndex = currentItems.length - 1;
    const itemHtml = this.renderXmlItem(propName, newItemIndex, newItem, itemName, attributes);
    
    // Remove empty state message if present
    const emptyMessage = itemsContainer.querySelector('div[style*="font-style:italic"]');
    if (emptyMessage) {
      emptyMessage.remove();
    }
    
    // Add new item HTML
    itemsContainer.insertAdjacentHTML('beforeend', itemHtml);
    
    // Attach listeners to new item
    this.attachXmlItemListeners(propDef, propName, rowId, columnId, widgetId);
    
    // Save to widget
    this.saveXmlProperty(propName, propDef, currentItems, rowId, columnId, widgetId);
  }
  
  /**
   * Get XML items from the current UI state
   */
  getXmlItemsFromUI(propName, itemName, attributes) {
    const items = [];
    const container = document.getElementById(`xml-items-${propName}`);
    if (!container) return items;
    
    // Get all items within this specific container
    const itemElements = container.querySelectorAll(`div.xml-item[data-item-index]`);
    
    itemElements.forEach((element) => {
      const item = {};
      for (const attrName of Object.keys(attributes)) {
        const fieldId = `xml-field-${propName}-${element.dataset.itemIndex}-${attrName}`;
        const field = document.getElementById(fieldId);
        if (field) {
          const attrDef = attributes[attrName];
          if (attrDef.type === 'checkbox') {
            item[attrName] = field.checked ? 'true' : 'false';
          } else {
            item[attrName] = field.value;
          }
        }
      }
      items.push(item);
    });
    
    return items;
  }
  
  /**
   * Attach event listeners to XML item controls
   */
  attachXmlItemListeners(propDef, propName, rowId, columnId, widgetId) {
    const schema = propDef.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'item';
    const attributes = itemSchema.attributes || {};
    
    // Attach delete button listeners
    const deleteButtons = this.content.querySelectorAll(`button.delete-xml-item[data-prop="${propName}"]`);
    deleteButtons.forEach((btn) => {
      // Remove previous listeners by cloning and replacing
      const newBtn = btn.cloneNode(true);
      btn.parentNode.replaceChild(newBtn, btn);
      
      newBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const indexToDelete = Number.parseInt(newBtn.dataset.index, 10);
        this.deleteXmlItem(propName, indexToDelete, propDef, rowId, columnId, widgetId);
      });
    });
    
    // Attach input field listeners
    const fields = this.content.querySelectorAll(`input[id^="xml-field-${propName}"], select[id^="xml-field-${propName}"]`);
    fields.forEach((field) => {
      // Remove previous listeners by cloning and replacing
      const newField = field.cloneNode(true);
      field.parentNode.replaceChild(newField, field);
      
      newField.addEventListener('change', () => {
        const items = this.getXmlItemsFromUI(propName, itemName, attributes);
        this.saveXmlProperty(propName, propDef, items, rowId, columnId, widgetId);
      });
      
      newField.addEventListener('input', () => {
        const items = this.getXmlItemsFromUI(propName, itemName, attributes);
        this.saveXmlProperty(propName, propDef, items, rowId, columnId, widgetId);
      });
    });
  }
  
  /**
   * Delete an XML item from the array
   */
  deleteXmlItem(propName, indexToDelete, propDef, rowId, columnId, widgetId) {
    const schema = propDef.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'item';
    const attributes = itemSchema.attributes || {};
    
    // Get current items and remove the one at the index
    const currentItems = this.getXmlItemsFromUI(propName, itemName, attributes);
    currentItems.splice(indexToDelete, 1);
    
    // Re-render the container
    const itemsContainer = document.getElementById(`xml-items-${propName}`);
    itemsContainer.innerHTML = '';
    
    if (currentItems.length === 0) {
      itemsContainer.innerHTML = `<div style="color:var(--editor-text-muted);font-style:italic;text-align:center;padding:20px;">No ${itemName} entries yet</div>`;
    } else {
      currentItems.forEach((item, index) => {
        const itemHtml = this.renderXmlItem(propName, index, item, itemName, attributes);
        itemsContainer.insertAdjacentHTML('beforeend', itemHtml);
      });
    }
    
    // Reattach listeners
    this.attachXmlItemListeners(propDef, propName, rowId, columnId, widgetId);
    
    // Save to widget
    this.saveXmlProperty(propName, propDef, currentItems, rowId, columnId, widgetId);
  }
  
  /**
   * Save XML property to widget data
   */
  saveXmlProperty(propName, propDef, items, rowId, columnId, widgetId) {
    const schema = propDef.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'undefined';
    
    // Convert items array back to XML string
    const xmlString = this.convertXmlItemsToString(items, itemName);
    console.log('Save XML property:', propName, xmlString);
    
    // Save to widget
    const widgetData = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    if (widgetData) {
      widgetData.properties[propName] = xmlString;
      
      // Re-render and save to history
      if (this.editor.getCanvasController) {
        const row = this.editor.getLayoutManager().getRow(rowId);
        this.editor.getCanvasController().renderRow(rowId, row);
        
        // Re-highlight the widget after re-render
        setTimeout(() => {
          const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
          if (rowElement) {
            const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
            if (columnElement) {
              const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
              if (widgetElement) {
                widgetElement.classList.add('selected');
              }
            }
          }
        }, 0);
      }
      
      if (this.editor.saveToHistory) {
        this.editor.saveToHistory();
      }
      
      // Enhancement: Auto-refresh preview when property is edited and preview is active
      // Use a small delay to ensure DOM updates have settled
      setTimeout(() => {
        this.refreshPreviewIfActive();
        this.refreshPreviewIfActive();
      }, 100);
    }
  }
  
  /**
   * Initialize color pickers for any color properties
   */
  initColorPickers(rowId, columnId, widgetId, widgetDef) {
    const colorInputs = this.content.querySelectorAll('input[data-type="color"]');
    const self = this;
    
    colorInputs.forEach(input => {
      $(input).spectrum({
        // color: input.value,
        flat: false,
        preferredFormat: "hex",
        chooseText: "Choose",
        cancelText: "Cancel",
        showPalette: true,
        palette: [
          ["#000","#444","#666","#999","#ccc","#eee","#f3f3f3","#fff"],
          ["#f00","#f90","#ff0","#0f0","#0ff","#00f","#90f","#f0f"],
          ["#f4cccc","#fce5cd","#fff2cc","#d9ead3","#d0e0e3","#cfe2f3","#d9d2e9","#ead1dc"],
          ["#ea9999","#f9cb9c","#ffe599","#b6d7a8","#a2c4c9","#9fc5e8","#b4a7d6","#d5a6bd"],
          ["#e06666","#f6b26b","#ffd966","#93c47d","#76a5af","#6fa8dc","#8e7cc3","#c27ba0"],
          ["#c00","#e69138","#f1c232","#6aa84f","#45818e","#3d85c6","#674ea7","#a64d79"],
          ["#900","#b45f06","#bf9000","#38761d","#134f5c","#0b5394","#351c75","#741b47"],
          ["#600","#783f04","#7f6000","#274e13","#0c343d","#073763","#20124d","#4c1130"]
        ],
        showSelectionPalette: true,
        showInput: true,
        showInitial: true,
        showAlpha: false,
        allowEmpty: true,
        change: function(color) {
          // Handle color change
          const propName = input.id.replace('prop-', '');
          const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
          if (widgetData && widgetDef && widgetDef.properties && widgetDef.properties[propName]) {
            widgetData.properties[propName] = color.toHexString();
            if (self.editor.getCanvasController) {
              const row = self.editor.getLayoutManager().getRow(rowId);
              self.editor.getCanvasController().renderRow(rowId, row);
              // Re-highlight the widget after re-render
              setTimeout(() => {
                const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                if (rowElement) {
                  const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                  if (columnElement) {
                    const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                    if (widgetElement) {
                      widgetElement.classList.add('selected');
                    }
                  }
                }
              }, 0);
            }
            if (self.editor.saveToHistory) {
              self.editor.saveToHistory();
            }
            
            // Enhancement: Auto-refresh preview when property is edited and preview is active
            self.refreshPreviewIfActive();
          }
        }
      });
    });
  }

  /**
   * Initialize HTML editors for any html type properties
   */
  initHtmlEditors(rowId, columnId, widgetId, widgetDef) {
    const htmlFields = this.content.querySelectorAll('textarea.html-editor-field');
    const self = this;
    const generation = this.htmlEditorGeneration;
    
    if (!htmlFields || htmlFields.length === 0) return;
    
    // Check if editor is available
    if (typeof hugerte === 'undefined') {
      console.warn('Editor is not loaded');
      return;
    }
    
    htmlFields.forEach(textarea => {
      const propName = textarea.id.replace('prop-', '');
      const details = textarea.closest('details.fallback-html-property');

      const initializeEditor = () => {
        if (textarea.dataset.editorInitialized === 'true' || textarea.dataset.editorLoading === 'true') {
          return;
        }
        textarea.dataset.editorLoading = 'true';
        const frameId = requestAnimationFrame(() => {
          this.pendingHtmlEditorFrames = this.pendingHtmlEditorFrames.filter(id => id !== frameId);
          if (generation !== this.htmlEditorGeneration || !textarea.isConnected) {
            return;
          }

          const layoutFrameId = requestAnimationFrame(() => {
            this.pendingHtmlEditorFrames = this.pendingHtmlEditorFrames.filter(id => id !== layoutFrameId);
            if (generation !== this.htmlEditorGeneration || !textarea.isConnected) {
              return;
            }

            try {
              const editorPromise = hugerte.init({
                selector: `#${textarea.id}`,
                inline: false,
                menubar: false,
                branding: false,
                height: 200,
                plugins: 'fullscreen link lists code',
                toolbar: 'fullscreen | blocks | bold italic underline | alignleft aligncenter alignright | bullist numlist hr | link | code',
                content_style: 'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif; font-size: 14px; }',
                setup: function(editor) {
                  editor.on('init', function() {
                    delete textarea.dataset.editorLoading;
                    textarea.dataset.editorInitialized = 'true';
                  });

                  editor.on('change', function() {
                    editor.save();

                    const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
                    if (widgetData && widgetDef && widgetDef.properties && widgetDef.properties[propName]) {
                      widgetData.properties[propName] = textarea.value;

                      if (self.editor.getCanvasController) {
                        const row = self.editor.getLayoutManager().getRow(rowId);
                        self.editor.getCanvasController().renderRow(rowId, row);

                        setTimeout(() => {
                          const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                          if (rowElement) {
                            const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                            if (columnElement) {
                              const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                              if (widgetElement) {
                                widgetElement.classList.add('selected');
                              }
                            }
                          }
                        }, 0);
                      }

                      if (self.editor.saveToHistory) {
                        self.editor.saveToHistory();
                      }
                      self.refreshPreviewIfActive();
                    }
                  });

                  editor.on('blur', function() {
                    editor.save();
                  });
                }
              });

              if (editorPromise && typeof editorPromise.then === 'function') {
                editorPromise.then(editors => {
                  if (generation !== this.htmlEditorGeneration) {
                    const initializedEditors = Array.isArray(editors) ? editors : [editors];
                    initializedEditors.forEach(editor => {
                      if (editor && typeof editor.remove === 'function') {
                        editor.remove();
                      }
                    });
                  }
                }).catch(error => {
                  delete textarea.dataset.editorLoading;
                  console.error('Failed to initialize HTML editor:', error);
                });
              }
            } catch (error) {
              delete textarea.dataset.editorLoading;
              console.error('Failed to initialize HTML editor:', error);
            }
          });
          this.pendingHtmlEditorFrames.push(layoutFrameId);
        });
        this.pendingHtmlEditorFrames.push(frameId);
      };

      if (details && !details.open) {
        const initializeWhenOpened = () => {
          if (details.open) {
            details.removeEventListener('toggle', initializeWhenOpened);
            initializeEditor();
          }
        };
        details.addEventListener('toggle', initializeWhenOpened);
        return;
      }
      initializeEditor();
    });
  }

  /**
   * Render a property field
   */
  renderPropertyField(name, definition, value, pageLink = 'page', selectedView = null) {
    const propertyViews = Array.isArray(definition.views) ? definition.views : null;
    const propertyHidden = propertyViews && selectedView !== null && !propertyViews.includes(String(selectedView));
    let html = `<div class="property-group"${propertyViews ? ` data-property-views="${this.escapeHtml(propertyViews.join(','))}"` : ''}${definition.disabledBy ? ` data-disabled-by="${this.escapeHtml(definition.disabledBy)}"` : ''}${propertyHidden ? ' hidden' : ''}>`;
    
    // Handle GENERATE special case - generate a unique ID
    let displayValue = value;
    
    // If value is undefined, use the default from definition
    if (value === undefined) {
      if (definition.default === 'GENERATE') {
        displayValue = this.generateUniqueId(pageLink);
      } else if (definition.default !== undefined) {
        displayValue = definition.default;
      } else {
        displayValue = '';
      }
    } else if (value === 'GENERATE') {
      // Generate a unique ID using the page link
      displayValue = this.generateUniqueId(pageLink);
    }
    
    switch (definition.type) {
      case 'text':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        if (definition.openInNewTab) {
          html += '<div class="property-input-action">';
        }
        html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}" ${definition.required ? 'required' : ''} />`;
        if (definition.openInNewTab) {
          html += `<button type="button" class="button tiny radius property-open-link" data-open-link-input="${this.escapeHtml(name)}" title="Open ${this.escapeHtml(definition.label)} in a new tab" aria-label="Open ${this.escapeHtml(definition.label)} in a new tab"><i class="fa fa-external-link-alt" aria-hidden="true"></i></button>`;
          html += '</div>';
        }
        break;
      
      case 'textarea':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<textarea class="property-input" id="prop-${name}" rows="5" ${definition.required ? 'required' : ''}>${this.escapeHtml(displayValue)}</textarea>`;
        break;

      case 'cssSelector':
        html += `<label class="property-label" for="prop-${name}">${definition.label}${definition.required ? ' *' : ''}</label>`;
        html += `<div class="remote-selector-visual" aria-label="Remote content target preview">`;
        html += `<span class="remote-selector-page"><i class="fa fa-window-maximize" aria-hidden="true"></i> Remote page</span>`;
        html += `<span class="remote-selector-connector" aria-hidden="true"></span>`;
        html += `<span class="remote-selector-fragment"><i class="fa fa-object-group" aria-hidden="true"></i> <code data-css-selector-preview="${this.escapeHtml(name)}">${this.escapeHtml(displayValue || 'entire page')}</code></span>`;
        html += '</div>';
        html += `<div class="remote-selector-input">`;
        html += `<i class="fa fa-crosshairs" aria-hidden="true"></i>`;
        html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}" placeholder="main, #content, or .article-body" ${definition.required ? 'required' : ''} />`;
        html += '</div>';
        html += '<div class="remote-selector-examples"><span>#section-id</span><span>.css-class</span><span>article &gt; main</span></div>';
        break;
        
      case 'html':
        html += `<details class="fallback-html-property"><summary class="property-label">${definition.label}${definition.required ? ' *' : ''}</summary>`;
        html += `<div id="hugerte-container-${name}" class="hugerte-editor-container"></div>`;
        html += `<textarea class="property-input html-editor-field" id="prop-${name}" rows="5" ${definition.required ? 'required' : ''}>${this.escapeHtml(displayValue)}</textarea>`;
        html += `</details>`;
        break;
        
      case 'number':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<input type="number" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}"${definition.min !== undefined ? ` min="${definition.min}"` : ''}${definition.max !== undefined ? ` max="${definition.max}"` : ''}${definition.step !== undefined ? ` step="${definition.step}"` : ''} ${definition.required ? 'required' : ''} />`;
        break;

      case 'range':
        html += `<div class="property-control-header">
          <label class="property-label" for="prop-${name}">${definition.label}${definition.required ? ' *' : ''}</label>
          <output class="property-value-badge" id="prop-${name}-output" for="prop-${name}">${this.escapeHtml(displayValue)}${this.escapeHtml(definition.unit || '')}</output>
        </div>`;
        html += `<input type="range" class="property-range" id="prop-${name}" value="${this.escapeHtml(displayValue)}" min="${definition.min ?? 0}" max="${definition.max ?? 100}" step="${definition.step ?? 1}" aria-describedby="prop-${name}-output" ${definition.required ? 'required' : ''} />`;
        break;
        
      case 'checkbox': {
        const checked = displayValue === 'true' || displayValue === true ? 'checked' : '';
        html += `<label><input type="checkbox" id="prop-${name}" ${checked} /> ${definition.label}${definition.required ? ' *' : ''}</label>`;
        break;
      }

      case 'color':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<input type="text" class="property-input" data-type="color" id="prop-${name}" value="${this.escapeHtml(displayValue)}" />`;
        break;
        
      case 'select':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<select class="property-input" id="prop-${name}">`;
        if (definition.options) {
          const hasCurrentOption = definition.options.some(option => {
            const optionValue = typeof option === 'object' ? option.value : option;
            return String(displayValue) === String(optionValue);
          });
          if (displayValue !== '' && !hasCurrentOption) {
            html += `<option value="${this.escapeHtml(displayValue)}" selected>Custom: ${this.escapeHtml(displayValue)}</option>`;
          }
          for (const option of definition.options) {
            // Support both simple array format: ['value1', 'value2']
            // and labeled format: [{value: 'value1', label: 'Display Label 1'}, {value: 'value2', label: 'Display Label 2'}]
            const optionValue = typeof option === 'object' ? option.value : option;
            const optionLabel = typeof option === 'object' ? option.label : option;
            const selected = String(displayValue) === String(optionValue) ? 'selected' : '';
            html += `<option value="${this.escapeHtml(optionValue)}" ${selected}>${this.escapeHtml(optionLabel)}</option>`;
          }
        }
        html += '</select>';
        break;

      case 'iconGroup': {
        const groupLabelId = `prop-${name}-label`;
        const options = definition.options || [];
        html += `<div class="property-label" id="${groupLabelId}">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<div class="property-icon-group" role="radiogroup" aria-labelledby="${groupLabelId}" data-property-icon-group="${this.escapeHtml(name)}" style="--property-choice-count:${options.length}">`;
        for (const option of options) {
          const optionValue = typeof option === 'object' ? option.value : option;
          const optionLabel = typeof option === 'object' ? option.label : option;
          const optionIcon = typeof option === 'object' ? option.icon : '';
          const selected = String(displayValue) === String(optionValue);
          html += `<button type="button" class="property-choice-button${selected ? ' active' : ''}" data-value="${this.escapeHtml(optionValue)}" role="radio" aria-checked="${selected}" aria-label="${this.escapeHtml(optionLabel)}" title="${this.escapeHtml(optionLabel)}" tabindex="${selected ? '0' : '-1'}">`;
          if (optionIcon) {
            html += `<i class="${this.escapeHtml(optionIcon)}" aria-hidden="true"></i>`;
          }
          html += `</button>`;
        }
        html += `</div>`;
        html += `<input type="hidden" id="prop-${name}" value="${this.escapeHtml(displayValue)}" />`;
        break;
      }
        
      case 'icon':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<div style="display: flex; gap: 8px; align-items: center;">`;
        html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}" placeholder="fa-icon" style="flex: 1;" />`;
        html += `<button type="button" class="button tiny radius no-gap" id="pick-icon-${name}" style="white-space: nowrap;">
          <i class="fa fa-icons"></i> Pick
        </button>`;
        if (displayValue) {
          html += `<div id="icon-preview-${name}" style="font-size: 24px; color: #6f6f6f; min-width: 30px; text-align: center;">
            <i class="fa ${this.escapeHtml(displayValue)}"></i>
          </div>`;
        } else {
          html += `<div id="icon-preview-${name}" style="font-size: 24px; color: #6f6f6f; min-width: 30px; text-align: center;"></div>`;
        }
        html += `</div>`;
        break;

      case 'image':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<div style="display:flex;gap:6px;align-items:center;">`;
        html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}" placeholder="/assets/image.jpg" style="flex:1;" ${definition.required ? 'required' : ''} />`;
        html += `<button type="button" class="button tiny radius no-gap" id="browse-image-${name}" style="white-space:nowrap;" aria-label="Browse images for ${this.escapeHtml(definition.label)}"><i class="fa fa-images"></i> Browse</button>`;
        html += `<label class="button tiny radius no-gap" for="upload-image-${name}" style="white-space:nowrap;cursor:pointer;margin:0;"><i class="fa fa-upload"></i> Upload</label>`;
        html += `<input type="file" id="upload-image-${name}" accept="image/png,image/jpeg,image/gif,image/webp" style="display:none;" />`;
        html += `</div>`;
        html += `<div id="image-status-${name}" style="font-size:12px;color:var(--editor-text-muted);margin-top:5px;min-height:1.25em;"></div>`;
        html += `<img id="image-preview-${name}" src="${this.escapeHtml(displayValue)}" alt="Selected image preview" style="display:${displayValue ? 'block' : 'none'};max-width:100%;max-height:140px;margin-top:8px;border:1px solid var(--editor-border);border-radius:4px;" />`;
        break;
      
      case 'contentUniqueId':
        html += this.renderContentUniqueIdProperty(name, definition, displayValue, pageLink);
        break;

      case 'formUniqueId':
        html += this.renderFormUniqueIdProperty(name, definition, displayValue);
        break;

      case 'collectionUniqueId':
        html += this.renderCollectionUniqueIdProperty(name, definition, displayValue, pageLink);
        break;

      case 'orderedColumns':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<div class="property-column-picker" id="column-picker-${name}" data-collection-property="${this.escapeHtml(definition.collectionProperty || 'collectionUniqueId')}">`;
        html += `<div class="property-column-picker-status"><i class="fa fa-spinner fa-spin"></i> Loading available fields...</div>`;
        html += `</div>`;
        html += `<input type="hidden" id="prop-${name}" value="${this.escapeHtml(displayValue)}" />`;
        break;

      case 'collectionCategory':
        html += `<label class="property-label" for="prop-${name}">${definition.label}${definition.required ? ' *' : ''}</label>`;
        html += `<select class="property-input" id="prop-${name}" data-collection-property="${this.escapeHtml(definition.collectionProperty || 'collectionUniqueId')}">`;
        html += `<option value="">Any category</option>`;
        if (displayValue) {
          html += `<option value="${this.escapeHtml(displayValue)}" selected>${this.escapeHtml(displayValue)}</option>`;
        }
        html += '</select>';
        break;

      case 'collectionFilter':
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<div class="property-filter-editor" id="filter-editor-${name}">`;
        html += '<div class="property-filter-status"><i class="fa fa-spinner fa-spin"></i> Loading available filters...</div>';
        html += '</div>';
        html += `<input type="hidden" id="prop-${name}" value="${this.escapeHtml(displayValue)}" />`;
        break;

      case 'xml':
        html += this.renderXmlProperty(name, definition, value);
        break;
                
      default:
        html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
        html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(displayValue)}" />`;
    }

    if (definition.description) {
      html += `<p class="property-help">${this.escapeHtml(definition.description)}</p>`;
    }
    html += '</div>';
    return html;
  }

  updatePropertyViewVisibility(view) {
    this.content.querySelectorAll('[data-property-views]').forEach(element => {
      const views = (element.dataset.propertyViews || '').split(',').filter(Boolean);
      element.hidden = views.length > 0 && !views.includes(String(view));
    });
  }

  initCssSelectorProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type !== 'cssSelector') {
        return;
      }
      const input = document.getElementById(`prop-${propName}`);
      const preview = this.content.querySelector(`[data-css-selector-preview="${propName}"]`);
      if (!input || !preview) {
        return;
      }
      const updatePreview = () => {
        preview.textContent = input.value.trim() || 'entire page';
      };
      input.addEventListener('input', updatePreview);
      updatePreview();
    });
  }

  initOpenInNewTabProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (!propDef.openInNewTab) {
        return;
      }
      const input = document.getElementById(`prop-${propName}`);
      const button = this.content.querySelector(`[data-open-link-input="${propName}"]`);
      if (!input || !button) {
        return;
      }

      const getSafeUrl = () => {
        try {
          const url = new URL(input.value.trim());
          return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
        } catch {
          return null;
        }
      };
      const updateButton = () => {
        button.disabled = !getSafeUrl();
      };
      input.addEventListener('input', updateButton);
      button.addEventListener('click', () => {
        const url = getSafeUrl();
        if (url) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
      updateButton();
    });
  }

  loadCollectionDetails(uniqueId) {
    const collectionId = String(uniqueId || '').trim();
    if (!collectionId) {
      return Promise.reject(new Error('Choose a collection to load its options'));
    }
    if (!this.collectionDetailsCache.has(collectionId)) {
      const request = fetch(`/json/collectionDetails?uniqueId=${encodeURIComponent(collectionId)}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      })
        .then(response => {
          if (!response.ok) {
            throw new Error(`Collection request failed (${response.status})`);
          }
          return response.json();
        })
        .then(data => {
          if (data.error) {
            throw new Error(data.error);
          }
          return data;
        })
        .catch(error => {
          this.collectionDetailsCache.delete(collectionId);
          throw error;
        });
      this.collectionDetailsCache.set(collectionId, request);
    }
    return this.collectionDetailsCache.get(collectionId);
  }

  initCollectionFilterProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (!['collectionCategory', 'collectionFilter'].includes(propDef.type)) {
        return;
      }

      const collectionProperty = propDef.collectionProperty || 'collectionUniqueId';
      const collectionInput = document.getElementById(`prop-${collectionProperty}`);
      const propertyInput = document.getElementById(`prop-${propName}`);
      const editor = document.getElementById(`filter-editor-${propName}`);
      if (!collectionInput || !propertyInput) {
        return;
      }

      let requestNumber = 0;
      const loadOptions = () => {
        requestNumber += 1;
        const currentRequest = requestNumber;
        const uniqueId = collectionInput.value.trim();
        if (!uniqueId) {
          if (propDef.type === 'collectionCategory') {
            propertyInput.innerHTML = '<option value="">Any category</option>';
          } else if (editor) {
            editor.innerHTML = '<div class="property-filter-status">Choose a collection to see its available filters.</div>';
          }
          return;
        }
        if (editor) {
          editor.innerHTML = '<div class="property-filter-status"><i class="fa fa-spinner fa-spin"></i> Loading available filters...</div>';
        }
        this.loadCollectionDetails(uniqueId)
          .then(data => {
            if (currentRequest !== requestNumber) {
              return;
            }
            if (propDef.type === 'collectionCategory') {
              this.renderCollectionCategoryOptions(propName, data.categories || []);
            } else {
              this.renderCollectionFilterEditor(propName, data.filterFields || []);
            }
          })
          .catch(error => {
            if (currentRequest !== requestNumber) {
              return;
            }
            console.error(`Error loading collection options for ${propName}:`, error);
            if (propDef.type === 'collectionCategory') {
              propertyInput.innerHTML = '<option value="">Collection options could not be loaded</option>';
            } else if (editor) {
              editor.innerHTML = '<div class="property-filter-status property-filter-error">Collection filters could not be loaded. Try choosing the collection again.</div>';
            }
          });
      };

      collectionInput.addEventListener('change', loadOptions);
      collectionInput.addEventListener('collection-selected', loadOptions);
      loadOptions();
    });
  }

  renderCollectionCategoryOptions(propName, categories) {
    const input = document.getElementById(`prop-${propName}`);
    if (!input) {
      return;
    }
    const currentValue = input.value;
    const categoryOptions = categories.map(category => ({
      name: String(category.name || '')
    })).filter(category => category.name);
    if (currentValue && !categoryOptions.some(category => category.name === currentValue)) {
      categoryOptions.unshift({ name: currentValue });
    }
    input.innerHTML = '<option value="">Any category</option>' + categoryOptions
      .map(category => `<option value="${this.escapeHtml(category.name)}"${currentValue === category.name ? ' selected' : ''}>${this.escapeHtml(category.name)}</option>`)
      .join('');
  }

  parseCollectionFilters(value) {
    if (!value) {
      return [];
    }
    return String(value).split('|').map(expression => expression.trim()).filter(Boolean).map(expression => {
      if (expression.startsWith('custom.')) {
        const separator = expression.indexOf('=');
        if (separator > 0) {
          return { field: expression.substring(0, separator).trim(), value: expression.substring(separator + 1).trim() };
        }
      }
      const tagsMatch = expression.match(/^tags\s+in\s+\((.*)\)$/i);
      if (tagsMatch) {
        const values = tagsMatch[1].split(',').map(tag => tag.trim().replace(/^"(.*)"$/, '$1')).filter(Boolean);
        return { field: 'tags', value: values.join(', ') };
      }
      return { field: '__advanced', value: expression };
    });
  }

  renderCollectionFilterEditor(propName, fields) {
    const input = document.getElementById(`prop-${propName}`);
    const editor = document.getElementById(`filter-editor-${propName}`);
    if (!input || !editor) {
      return;
    }
    const availableFields = fields.map(field => ({
      name: String(field.name || ''),
      label: String(field.label || field.name || ''),
      options: Array.isArray(field.options) ? field.options.map(String) : []
    })).filter(field => field.name);
    availableFields.push({ name: '__advanced', label: 'Advanced expression', options: [] });

    let filters = this.parseCollectionFilters(input.value);
    for (const filter of filters) {
      if (!availableFields.some(field => field.name === filter.field)) {
        availableFields.push({ name: filter.field, label: filter.field.replace(/^custom\./, ''), options: [] });
      }
    }

    const saveFilters = () => {
      const expressions = filters.map(filter => {
        const value = String(filter.value || '').trim();
        if (!value) {
          return '';
        }
        if (filter.field === 'tags') {
          const tags = value.split(',').map(tag => tag.trim()).filter(Boolean)
            .map(tag => `"${tag.replace(/"/g, '\\"')}"`);
          return tags.length > 0 ? `tags in (${tags.join(',')})` : '';
        }
        if (filter.field === '__advanced') {
          return value;
        }
        return `${filter.field}=${value}`;
      }).filter(Boolean);
      input.value = expressions.join('|');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    const render = () => {
      editor.innerHTML = `
        <div class="property-filter-rows">
          ${filters.map((filter, index) => {
            const field = availableFields.find(option => option.name === filter.field) || availableFields[0];
            const optionsId = `filter-options-${propName}-${index}`;
            return `<div class="property-filter-row">
              <select class="property-filter-field" data-filter-index="${index}" aria-label="Filter field">
                ${availableFields.map(option => `<option value="${this.escapeHtml(option.name)}"${option.name === filter.field ? ' selected' : ''}>${this.escapeHtml(option.label)}</option>`).join('')}
              </select>
              <input type="text" class="property-filter-value" data-filter-index="${index}" value="${this.escapeHtml(filter.value)}" list="${optionsId}" placeholder="${filter.field === 'tags' ? 'tag_1, tag_2' : 'Value'}" aria-label="Filter value" />
              <datalist id="${optionsId}">${field.options.map(option => `<option value="${this.escapeHtml(option)}"></option>`).join('')}</datalist>
              <button type="button" class="property-filter-remove" data-filter-index="${index}" aria-label="Remove filter"><i class="fa fa-times" aria-hidden="true"></i></button>
            </div>`;
          }).join('')}
        </div>
        <button type="button" class="button tiny secondary no-gap property-filter-add"><i class="fa fa-plus" aria-hidden="true"></i> Add filter</button>`;

      editor.querySelectorAll('.property-filter-field').forEach(select => {
        select.addEventListener('change', () => {
          const index = Number(select.dataset.filterIndex);
          filters[index].field = select.value;
          filters[index].value = '';
          saveFilters();
          render();
        });
      });
      editor.querySelectorAll('.property-filter-value').forEach(valueInput => {
        valueInput.addEventListener('input', () => {
          filters[Number(valueInput.dataset.filterIndex)].value = valueInput.value;
          saveFilters();
        });
      });
      editor.querySelectorAll('.property-filter-remove').forEach(button => {
        button.addEventListener('click', () => {
          filters.splice(Number(button.dataset.filterIndex), 1);
          saveFilters();
          render();
        });
      });
      editor.querySelector('.property-filter-add')?.addEventListener('click', () => {
        filters.push({ field: availableFields[0]?.name || '__advanced', value: '' });
        render();
      });
    };
    render();
  }

  initOrderedColumnProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type !== 'orderedColumns') {
        return;
      }

      const input = document.getElementById(`prop-${propName}`);
      const picker = document.getElementById(`column-picker-${propName}`);
      const collectionProperty = propDef.collectionProperty || 'collectionUniqueId';
      const collectionInput = document.getElementById(`prop-${collectionProperty}`);
      if (!input || !picker || !collectionInput) {
        return;
      }

      let requestNumber = 0;
      const loadColumns = () => {
        const uniqueId = collectionInput.value.trim();
        requestNumber += 1;
        const currentRequest = requestNumber;
        if (!uniqueId) {
          picker.innerHTML = '<div class="property-column-picker-status">Choose a collection to see its available fields.</div>';
          return;
        }

        picker.innerHTML = '<div class="property-column-picker-status"><i class="fa fa-spinner fa-spin"></i> Loading available fields...</div>';
        this.loadCollectionDetails(uniqueId)
          .then(data => {
            if (currentRequest !== requestNumber || !picker.isConnected) {
              return;
            }
            this.renderOrderedColumnPicker(propName, Array.isArray(data.tableColumns) ? data.tableColumns : []);
          })
          .catch(error => {
            if (currentRequest !== requestNumber || !picker.isConnected) {
              return;
            }
            console.error('Error loading collection fields:', error);
            picker.innerHTML = '<div class="property-column-picker-status property-column-picker-error">The collection fields could not be loaded. Try choosing the collection again.</div>';
          });
      };

      collectionInput.addEventListener('change', loadColumns);
      collectionInput.addEventListener('collection-selected', loadColumns);
      loadColumns();
    });
  }

  renderOrderedColumnPicker(propName, availableColumns) {
    const input = document.getElementById(`prop-${propName}`);
    const picker = document.getElementById(`column-picker-${propName}`);
    if (!input || !picker) {
      return;
    }

    const normalizeColumnName = token => token.split('=', 1)[0].trim().replace(/^custom\./, '');
    const selectedTokens = input.value.split(',').map(token => token.trim()).filter(Boolean);
    const columnOptions = availableColumns.map(column => ({
      name: String(column.name || ''),
      label: String(column.label || column.name || ''),
      custom: Boolean(column.custom)
    })).filter(column => column.name);

    for (const token of selectedTokens) {
      const name = normalizeColumnName(token);
      if (!columnOptions.some(column => column.name === name)) {
        columnOptions.push({ name, label: name, custom: token.startsWith('custom.') });
      }
    }

    const selectedNames = selectedTokens.map(normalizeColumnName);
    const selectedRows = selectedTokens.map(token => {
      const name = normalizeColumnName(token);
      return { token, column: columnOptions.find(option => option.name === name) || { name, label: name, custom: false } };
    });
    const availableRows = columnOptions.filter(column => !selectedNames.includes(column.name));

    const renderRow = (row, selected, index) => `
      <div class="property-column-picker-row${selected ? ' selected' : ''}">
        <label>
          <input type="checkbox" data-column-name="${this.escapeHtml(row.column.name)}" ${selected ? 'checked' : ''} />
          <span>${this.escapeHtml(row.column.label)}</span>
          ${row.column.custom ? '<small>Custom field</small>' : ''}
        </label>
        ${selected ? `<span class="property-column-picker-actions">
          <button type="button" data-column-move="-1" data-column-index="${index}" aria-label="Move ${this.escapeHtml(row.column.label)} up" ${index === 0 ? 'disabled' : ''}><i class="fa fa-arrow-up" aria-hidden="true"></i></button>
          <button type="button" data-column-move="1" data-column-index="${index}" aria-label="Move ${this.escapeHtml(row.column.label)} down" ${index === selectedRows.length - 1 ? 'disabled' : ''}><i class="fa fa-arrow-down" aria-hidden="true"></i></button>
        </span>` : ''}
      </div>`;

    picker.innerHTML = `
      <div class="property-column-picker-heading">
        <span>Displayed fields</span>
        <small>${selectedTokens.length} of ${columnOptions.length}</small>
      </div>
      <div class="property-column-picker-list" role="group" aria-label="Available table columns">
        ${selectedRows.map((row, index) => renderRow(row, true, index)).join('')}
        ${availableRows.map(row => renderRow({ token: row.name, column: row }, false)).join('')}
      </div>`;

    const saveSelection = tokens => {
      input.value = tokens.join(',');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      this.renderOrderedColumnPicker(propName, columnOptions);
    };

    picker.querySelectorAll('[data-column-name]').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        const name = checkbox.dataset.columnName;
        const nextTokens = selectedTokens.filter(token => normalizeColumnName(token) !== name);
        if (checkbox.checked) {
          nextTokens.push(name);
        }
        saveSelection(nextTokens);
      });
    });
    picker.querySelectorAll('[data-column-move]').forEach(button => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.columnIndex);
        const nextIndex = index + Number(button.dataset.columnMove);
        const nextTokens = selectedTokens.slice();
        if (nextIndex < 0 || nextIndex >= nextTokens.length) {
          return;
        }
        [nextTokens[index], nextTokens[nextIndex]] = [nextTokens[nextIndex], nextTokens[index]];
        saveSelection(nextTokens);
      });
    });
  }

  /**
   * Render an XML property with modal-based array management interface
   */
  renderXmlProperty(name, definition, value) {
    let html = '<div class="property-group">';
    html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
    
    // Parse existing items from value
    let items = [];
    if (value && typeof value === 'string') {
      // Try to parse XML string
      items = this.parseXmlArrayFromString(value, definition.schema);
    } else if (Array.isArray(value)) {
      items = value;
    }
    
    // Get schema info
    const schema = definition.schema || {};
    const itemSchema = schema.items || {};
    const itemName = itemSchema.name || 'item';
    
    // Display summary of current values in the panel
    html += `<div id="xml-summary-${name}" style="border:1px solid var(--editor-border);border-radius:4px;padding:10px;margin:10px 0;background:var(--editor-panel-bg);min-height:40px;display:flex;align-items:center;justify-content:space-between;">`;
    
    if (items.length === 0) {
      html += `<div style="color:var(--editor-text-muted);font-style:italic;flex:1;">No ${itemName} entries yet</div>`;
    } else {
      html += `<div style="color:var(--editor-text);flex:1;">`;
      html += `<strong>${items.length}</strong> ${itemName}${items.length === 1 ? '' : 's'} configured`;
      html += `</div>`;
    }
    
    // Edit button to open modal
    html += `<button type="button" id="edit-${name}" class="button small radius no-gap" style="margin-left:10px;">Edit</button>`;
    
    html += `</div>`;
    
    // Hidden storage for array data
    html += `<input type="hidden" id="prop-${name}" data-items-count="${items.length}" />`;
    
    html += '</div>';
    
    return html;
  }

  /**
   * Render a single XML item in the array
   */
  renderXmlItem(propName, index, item, itemName, attributes) {
    let html = `<div class="xml-item" data-item-index="${index}" style="border:1px solid var(--editor-border);border-radius:3px;padding:10px;margin-bottom:10px;background:var(--editor-panel-bg);">`;
    
    // Item header with index and delete button
    html += `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">`;
    html += `<div style="font-weight:bold;font-size:12px;color:var(--editor-text-muted);">${itemName} #${index + 1}</div>`;
    html += `<button type="button" class="delete-xml-item" data-prop="${propName}" data-index="${index}" style="padding:3px 8px;font-size:11px;background:var(--editor-hover-bg);border:1px solid var(--editor-border);border-radius:3px;cursor:pointer;color:var(--editor-text);">Delete</button>`;
    html += `</div>`;
    
    // Render attribute fields
    html += `<div style="display:grid;gap:10px;">`;
    for (const [attrName, attrDef] of Object.entries(attributes)) {
      const attrValue = (item && item[attrName]) || attrDef.default || '';
      const fieldId = `xml-field-${propName}-${index}-${attrName}`;
      
      html += `<div>`;
      html += `<label style="display:block;font-size:12px;font-weight:bold;margin-bottom:3px;color:var(--editor-text);">
        ${attrDef.label || attrName}${attrDef.required ? ' <span style="color:#dc3545;">*</span>' : ''}
      </label>`;
      
      // Render based on attribute type
      if (attrDef.type === 'select' && attrDef.options) {
        html += `<select id="${fieldId}" class="property-input" data-attr="${attrName}" style="width:100%;">`;
        for (const option of attrDef.options) {
          // Support both simple array format: ['value1', 'value2']
          // and labeled format: [{value: 'value1', label: 'Display Label 1'}, {value: 'value2', label: 'Display Label 2'}]
          const optionValue = typeof option === 'object' ? option.value : option;
          const optionLabel = typeof option === 'object' ? option.label : option;
          const selected = attrValue === optionValue ? 'selected' : '';
          html += `<option value="${optionValue}" ${selected}>${optionLabel}</option>`;
        }
        html += `</select>`;
      } else if (attrDef.type === 'checkbox') {
        const checked = attrValue === 'true' || attrValue === true ? 'checked' : '';
        html += `<label style="display:flex;align-items:center;"><input type="checkbox" id="${fieldId}" class="property-input" data-attr="${attrName}" ${checked} /> <span style="margin-left:5px;font-size:12px;color:var(--editor-text);">${attrDef.checkboxLabel || 'Yes'}</span></label>`;
      } else {
        html += `<input type="text" id="${fieldId}" class="property-input" data-attr="${attrName}" value="${this.escapeHtml(attrValue)}" style="width:100%;" />`;
      }
      html += `</div>`;
    }
    html += `</div>`;
    
    html += `</div>`;
    
    return html;
  }

  /**
   * Parse XML string into array of items
   */
  parseXmlArrayFromString(xmlString, schema) {
    try {
      console.log(`Parsing XML string for schema:`, schema);
      if (!xmlString) return [];
      
      const itemSchema = schema?.items || {};
      const itemName = itemSchema.name || 'item';
      
      // Parse XML
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(`<root>${xmlString}</root>`, 'text/xml');
      
      if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
        console.error('XML Parse error');
        return [];
      }
      
      // Extract items
      const items = [];
      const elements = xmlDoc.getElementsByTagName(itemName);
      
      for (let i = 0; i < elements.length; i++) {
        const element = elements[i];
        const item = {};
        
        // Get all attributes
        for (const attr of element.attributes) {
          item[attr.name] = attr.value;
        }
        
        items.push(item);
      }
      
      return items;
    } catch (e) {
      console.error('Error parsing XML:', e);
      return [];
    }
  }

  /**
   * Convert XML items array back to XML string
   */
  convertXmlItemsToString(items, itemName) {
    if (!items || items.length === 0) return '';
    
    let xml = '';
    for (const item of items) {
      xml += `<${itemName}`;
      for (const [key, value] of Object.entries(item)) {
        // Skip empty attributes
        if (value.length === 0) continue;
        // Append the attribute
        console.log('Converting item attribute:', key, value);
        const escapedValue = String(value).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        xml += ` ${key}="${escapedValue}"`;
      }
      xml += ` />`;
    }
    
    console.log('Converted XML string:', xml);
    return xml;
  }
  
  /**
   * Generate a unique ID for properties (e.g., content repository IDs)
   */
  generateUniqueId(baseName) {
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const ts = d.getFullYear().toString() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds());
    return `${baseName ?? 'id'}-${ts}`;
  }
  
  /**
   * Save row properties
   */
  saveRowProperties(rowId) {
    const marginTopSelect = document.getElementById('row-margin-top');
    const marginBottomSelect = document.getElementById('row-margin-bottom');
    const topMarginValues = JSON.parse(marginTopSelect?.getAttribute('data-values') || '[]');
    const bottomMarginValues = JSON.parse(marginBottomSelect?.getAttribute('data-values') || '[]');
    const marginTopValue = topMarginValues[Number.parseInt(marginTopSelect?.value || '0', 10)];
    const marginBottomValue = bottomMarginValues[Number.parseInt(marginBottomSelect?.value || '0', 10)];
    const marginTop = Number.isInteger(marginTopValue) && marginTopValue !== -1 ? `margin-top-${marginTopValue}` : '';
    const marginBottom = Number.isInteger(marginBottomValue) && marginBottomValue !== -1 ? `margin-bottom-${marginBottomValue}` : '';
    const marginStyle = document.getElementById('row-margin-style')?.value || '';
    const boxStyle = document.getElementById('row-box-style')?.value || '';
    const borderStyle = document.getElementById('row-border-style')?.value || '';
    const alignment = document.getElementById('row-alignment')?.value || '';
    const additionalClasses = document.getElementById('row-css-class')?.value.trim() || '';
    const hrCheckbox = document.getElementById('row-hr');
    
    const finalClasses = [marginTop, marginBottom, marginStyle, boxStyle, borderStyle, alignment, additionalClasses].filter(c => c).join(' ');
    
    this.editor.getLayoutManager().updateRowClass(rowId, finalClasses);
    
    // Update hr attribute
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (row) {
      row.hr = hrCheckbox && hrCheckbox.checked;
    }
    
    // Re-render the row
    this.editor.getCanvasController().renderRow(rowId, row);
    
    // Save to history and mark as dirty
    this.editor.saveToHistory();
    this.editor.updateSaveIndicator();
  }
  
  /**
   * Save column properties
   */
  saveColumnProperties(rowId, columnId) {
    const small = document.getElementById('column-size-small')?.value || '';
    const medium = document.getElementById('column-size-medium')?.value || '';
    const large = document.getElementById('column-size-large')?.value || '';
    const paddingTop = document.getElementById('column-padding-top')?.value || '';
    const paddingBottom = document.getElementById('column-padding-bottom')?.value || '';
    const callout = document.getElementById('column-callout')?.value || '';
    const calloutBorder = document.getElementById('column-callout-border')?.value || '';
    const custom = (document.getElementById('column-css-custom')?.value || '')
      .split(/\s+/)
      .filter(cssClass => cssClass && !/^(?:small|medium|large)-(?:\d+|auto|shrink)$/.test(cssClass))
      .join(' ');
    const hrCheckbox = document.getElementById('column-hr');
    const stickyCheckbox = document.getElementById('column-sticky');
    
    const classes = [small, medium, large, paddingTop, paddingBottom, callout, calloutBorder, custom].filter(c => c);
    const finalCssClass = classes.join(' ');
    
    this.editor.getLayoutManager().updateColumnClass(rowId, columnId, finalCssClass);
    
    // Update hr and sticky attributes
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (row) {
      const column = row.columns.find(c => c.id === columnId);
      if (column) {
        column.hr = hrCheckbox && hrCheckbox.checked;
        column.sticky = stickyCheckbox && stickyCheckbox.checked;
      }
    }
    
    // Re-render the row
    this.editor.getCanvasController().renderRow(rowId, row);
    
    // Save to history and mark as dirty
    this.editor.saveToHistory();
    this.editor.updateSaveIndicator();
  }
  
  /**
   * Save widget properties
   */
  saveWidgetProperties(rowId, columnId, widgetId) {
    const widget = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    if (!widget) return;
    
    const definition = this.editor.widgetRegistry.get(widget.type);
    if (!definition) return;
    
    // Collect property values
    const properties = {};
    
    for (const propName of Object.keys(definition.properties)) {
      const propDef = definition.properties[propName];
      const element = document.getElementById(`prop-${propName}`);
      
      if (!element) continue;
      
      if (propDef.type === 'xml') {
        // For XML properties, extract items from UI and convert to XML string
        const schema = propDef.schema || {};
        const itemSchema = schema.items || {};
        const itemName = itemSchema.name || 'item';
        const attributes = itemSchema.attributes || {};
        
        const items = this.getXmlItemsFromUI(propName, itemName, attributes);
        properties[propName] = this.convertXmlItemsToString(items, itemName);
        console.log('Save XML widget property', propName, properties[propName]);
      } else if (propDef.type === 'checkbox') {
        properties[propName] = element.checked ? 'true' : 'false';
      } else {
        properties[propName] = element.value;
      }
    }
    
    // Update widget properties
    this.editor.getLayoutManager().updateWidgetProperties(rowId, columnId, widgetId, properties);
    
    // Update widget CSS class, hr, and sticky attributes
    const cssClassInput = document.getElementById('widget-css-class');
    const boxStyle = document.getElementById('widget-box-style')?.value || '';
    const borderStyle = document.getElementById('widget-border-style')?.value || '';
    const textStyle = document.getElementById('widget-text-style')?.value || '';
    const alignment = document.getElementById('widget-alignment')?.value || '';
    const hrCheckbox = document.getElementById('widget-hr');
    const stickyCheckbox = document.getElementById('widget-sticky');
    const widgetData = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    if (widgetData) {
      if (cssClassInput) {
        const custom = cssClassInput.value.trim();
        widgetData.cssClass = [boxStyle, borderStyle, textStyle, alignment, custom].filter(cssClass => cssClass).join(' ');
      }
      if (hrCheckbox) {
        widgetData.hr = hrCheckbox.checked;
      }
      if (stickyCheckbox) {
        widgetData.sticky = stickyCheckbox.checked;
      }
    }
    
    // Re-render the row
    const row = this.editor.getLayoutManager().getRow(rowId);
    this.editor.getCanvasController().renderRow(rowId, row);
    
    // Save to history and mark as dirty
    this.editor.saveToHistory();
    this.editor.updateSaveIndicator();
  }
  
  /**
   * Highlight a row in the canvas
   */
  highlightRow(rowId) {
    // Remove any previous highlighting
    this.clearHighlight();
    
    const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
    if (rowElement) {
      rowElement.classList.add('selected');
      if (rowElement.getClientRects().length > 0) {
        rowElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }
  
  /**
   * Highlight a column in the canvas
   */
  highlightColumn(rowId, columnId) {
    // Remove any previous highlighting
    this.clearHighlight();
    
    const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
    const columnElement = rowElement ? rowElement.querySelector(`[data-column-id="${columnId}"]`) : null;
    if (columnElement) {
      columnElement.classList.add('selected');
      if (columnElement.getClientRects().length > 0) {
        columnElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }
  
  /**
   * Clear highlighting from row and columns elements
   */
  clearHighlight() {
    document.querySelectorAll('.canvas-row.selected, .canvas-column.selected').forEach(el => {
      el.classList.remove('selected');
    });
  }
  
  /**
   * Clear properties panel
   */
  clear() {
    // Clean up editors before clearing content
    this.cleanupHtmlEditors();

    const canvasController = this.editor?.getCanvasController ? this.editor.getCanvasController() : null;
    if (canvasController && typeof canvasController.clearSelection === 'function') {
      canvasController.clearSelection();
    }

    this.currentContext = { type: 'page' };
    this.clearHighlight();
    this.showPageProperties();

    if (typeof globalThis !== 'undefined' && globalThis.previewHoverManager && typeof globalThis.previewHoverManager.clearSelection === 'function') {
      globalThis.previewHoverManager.clearSelection();
    }
    
    // Restore to previous non-properties tab when clearing
    if (this.rightPanelTabs) {
      this.rightPanelTabs.restorePreviousTab();
    }
  }
  
  /**
   * Cleanup editors
   */
  cleanupHtmlEditors() {
    this.htmlEditorGeneration++;
    this.pendingHtmlEditorFrames.forEach(frameId => cancelAnimationFrame(frameId));
    this.pendingHtmlEditorFrames = [];

    if (typeof hugerte !== 'undefined') {
      const htmlFields = this.content.querySelectorAll('textarea.html-editor-field');
      htmlFields.forEach(textarea => {
        const editor = hugerte.get(textarea.id);
        if (editor) {
          editor.remove();
        }
      });
    }
  }
  
  /**
   * Render contentUniqueId property with content repository integration
   */
  renderContentUniqueIdProperty(name, definition, value, pageLink) {
    let html = '<div class="property-group">';
    html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
    html += `<div style="display:flex;gap:5px;margin-bottom:5px;">`;
    html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(value)}" style="flex:1;" />`;
    html += `<button type="button" class="button small radius no-gap" id="browse-content-${name}" style="white-space:nowrap;">Browse</button>`;
    html += `<button type="button" class="button small radius no-gap" id="edit-content-${name}" style="white-space:nowrap;display:none;">Edit</button>`;
    html += `</div>`;
    html += `</div>`;
    
    return html;
  }
  
  /**
   * Initialize contentUniqueId property handlers
   */
  initContentUniqueIdProperties(rowId, columnId, widgetId, widgetDef) {
    const self = this;
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type === 'contentUniqueId') {
        const input = document.getElementById(`prop-${propName}`);
        const browseBtn = document.getElementById(`browse-content-${propName}`);
        const editBtn = document.getElementById(`edit-content-${propName}`);
        
        if (!input || !browseBtn) {
          console.log('Missing required elements for property:', propName);
          return;
        }
        
        // Browse button - show content list modal
        browseBtn.addEventListener('click', () => {
          self.showContentBrowserModal(propName, propDef, rowId, columnId, widgetId);
        });
        
        // Edit button - open content editor
        if (editBtn) {
          editBtn.addEventListener('click', () => {
            const uniqueId = input.value;
            if (uniqueId) {
              self.openContentEditor(uniqueId, rowId, columnId, widgetId, widgetDef);
            }
          });
        } else {
          console.log('Edit button not found for property:', propName);
        }
        
        // Show edit button if value exists
        input.addEventListener('input', () => {
          if (input.value && input.value.trim()) {
            if (editBtn) editBtn.style.display = 'inline-block';
          } else {
            if (editBtn) editBtn.style.display = 'none';
          }
        });
        
        // Initial state
        if (input.value && input.value.trim()) {
          if (editBtn) editBtn.style.display = 'inline-block';
        }
      }
    });
  }

  renderFormUniqueIdProperty(name, definition, value) {
    let html = `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
    html += '<div style="display:flex;gap:5px;margin-bottom:5px;">';
    html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(value)}" style="flex:1;" />`;
    html += `<button type="button" class="button small radius no-gap" id="browse-form-${name}" style="white-space:nowrap;">Browse</button>`;
    html += '</div>';
    return html;
  }

  initFormUniqueIdProperties(rowId, columnId, widgetId, widgetDef) {
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type !== 'formUniqueId') {
        return;
      }

      const input = document.getElementById(`prop-${propName}`);
      const browseButton = document.getElementById(`browse-form-${propName}`);
      if (!input || !browseButton) {
        return;
      }

      const updateDependentFields = () => {
        const repositorySelected = input.value.trim().length > 0;
        this.content.querySelectorAll(`[data-disabled-by="${propName}"]`).forEach(group => {
          group.classList.toggle('property-disabled', repositorySelected);
          group.querySelectorAll('input, select, textarea, button').forEach(control => {
            control.disabled = repositorySelected;
          });
        });
      };

      input.addEventListener('input', updateDependentFields);
      input.addEventListener('change', updateDependentFields);
      browseButton.addEventListener('click', () => {
        this.showFormBrowserModal(propName, rowId, columnId, widgetId);
      });
      updateDependentFields();
    });
  }

  showFormBrowserModal(propName, rowId, columnId, widgetId) {
    let modal = document.getElementById('form-browser-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'form-browser-modal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-content" style="max-width:700px;">
          <h4 style="color:var(--editor-text);margin:0 0 15px;flex-shrink:0;">Select a Form</h4>
          <div id="form-browser-list" style="flex:1;overflow-y:auto;border:1px solid #ddd;border-radius:4px;padding:15px;background:#f9f9f9;min-height:200px;"></div>
          <div style="text-align:right;margin-top:15px;display:flex;gap:10px;justify-content:flex-end;flex-shrink:0;">
            <button type="button" class="button tiny secondary radius" id="close-form-browser-modal">Cancel</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeModal = () => {
        modal.classList.remove('active');
        if (modal.escapeKeyHandler) {
          document.removeEventListener('keydown', modal.escapeKeyHandler, true);
          modal.escapeKeyHandler = null;
        }
      };
      document.getElementById('close-form-browser-modal').addEventListener('click', closeModal);
      modal.addEventListener('click', event => {
        if (event.target === modal) {
          closeModal();
        }
      });
      modal.closeFormBrowser = closeModal;
    }

    this.loadFormList(propName, rowId, columnId, widgetId);
    modal.classList.add('active');
    modal.escapeKeyHandler = event => {
      if (event.key === 'Escape' || event.keyCode === 27) {
        event.preventDefault();
        event.stopPropagation();
        modal.closeFormBrowser();
      }
    };
    document.addEventListener('keydown', modal.escapeKeyHandler, true);
  }

  loadFormList(propName, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('form-browser-list');
    listContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--editor-text-muted);"><i class="fa fa-spinner fa-spin"></i> Loading forms...</div>';

    fetch('/json/formDefinitions', {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`Form request failed (${response.status})`);
        }
        return response.json();
      })
      .then(data => {
        if (Array.isArray(data.formDefinitions)) {
          this.renderFormList(data.formDefinitions, propName, rowId, columnId, widgetId);
        } else if (data.error) {
          throw new Error(data.error);
        } else {
          throw new Error('Invalid form list response');
        }
      })
      .catch(error => {
        console.error('Error loading form definitions:', error);
        listContainer.innerHTML = '<div style="padding:20px;color:#dc3545;">Error loading forms</div>';
      });
  }

  renderFormList(formDefinitions, propName, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('form-browser-list');
    if (!formDefinitions.length) {
      listContainer.innerHTML = '<div style="padding:20px;color:var(--editor-text-muted);">No forms available</div>';
      return;
    }

    listContainer.innerHTML = `<div style="display:grid;gap:10px;">${formDefinitions.map(form => {
      const uniqueId = form.uniqueId || '';
      const title = form.name || form.title || uniqueId;
      const status = form.enabled === false ? ' (disabled)' : '';
      return `
        <button type="button" class="form-repository-item" data-unique-id="${this.escapeHtml(uniqueId)}" style="padding:12px;border:1px solid var(--editor-border);border-radius:4px;cursor:pointer;background:var(--editor-bg);text-align:left;">
          <div style="font-weight:600;color:var(--editor-text);margin-bottom:5px;">${this.escapeHtml(title)}${this.escapeHtml(status)}</div>
          <div style="font-size:12px;color:var(--editor-text-muted);">${this.escapeHtml(uniqueId)}</div>
        </button>
      `;
    }).join('')}</div>`;

    listContainer.querySelectorAll('.form-repository-item').forEach(item => {
      item.addEventListener('click', () => {
        const input = document.getElementById(`prop-${propName}`);
        if (!input) {
          return;
        }
        input.value = item.getAttribute('data-unique-id') || '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        document.getElementById('form-browser-modal')?.closeFormBrowser();
      });
    });
  }
  
  /**
   * Show content browser modal
   */
  showContentBrowserModal(propName, propDef, rowId, columnId, widgetId) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('content-browser-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'content-browser-modal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-content" style="max-width:800px;">
          <h4 style="color:var(--editor-text);margin: 0 0 15px 0; flex-shrink: 0;">Select a Content Item</h4>
          <div id="content-browser-list" style="flex: 1; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; padding: 15px; background: #f9f9f9; min-height: 200px;">
            <div style="text-align:center;padding:40px;color:var(--editor-text-muted);">
              <i class="fa fa-spinner fa-spin"></i> Loading content...
            </div>
          </div>
          <div style="text-align: right; margin-top: 15px; display: flex; gap: 10px; justify-content: flex-end; flex-shrink: 0;">
            <button type="button" class="button tiny secondary radius" id="close-content-browser-modal">Cancel</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      
      // Close button
      document.getElementById('close-content-browser-modal').addEventListener('click', () => {
        modal.classList.remove('active');
        // Remove escape key listener when modal is closed
        if (modal.escapeKeyHandler) {
          document.removeEventListener('keydown', modal.escapeKeyHandler, true);
          console.log('Content browser - Escape key listener removed');
        }
      });
      
      // Close on overlay click
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
          // Remove escape key listener when modal is closed
          if (modal.escapeKeyHandler) {
            document.removeEventListener('keydown', modal.escapeKeyHandler, true);
            console.log('Content browser - Escape key listener removed');
          }
        }
      });
    }
    
    // Load content list
    this.loadContentList(propName, propDef, rowId, columnId, widgetId);
    
    // Show modal
    modal.classList.add('active');
    
    // Add escape key listener when modal is shown
    modal.escapeKeyHandler = (e) => {
      console.log('Content browser - Key pressed:', e.key, 'Modal visible:', modal.classList.contains('active'));
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        e.stopPropagation();
        console.log('Content browser - Escape key detected, hiding modal');
        modal.classList.remove('active');
        // Remove escape key listener
        if (modal.escapeKeyHandler) {
          document.removeEventListener('keydown', modal.escapeKeyHandler, true);
          console.log('Content browser - Escape key listener removed');
        }
      }
    };
    document.addEventListener('keydown', modal.escapeKeyHandler, true);
  }
  
  /**
   * Load content list from server
   */
  loadContentList(propName, propDef, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('content-browser-list');
    listContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--editor-text-muted);"><i class="fa fa-spinner fa-spin"></i> Loading content...</div>';
    
    // Fetch content list from server
    fetch('/json/contentList', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => {
      if (data && data.contentList && Array.isArray(data.contentList)) {
        this.renderContentList(data.contentList, propName, propDef, rowId, columnId, widgetId);
      } else {
        listContainer.innerHTML = '<div style="padding:20px;color:var(--editor-text-muted);">No content available</div>';
      }
    })
    .catch(error => {
      console.error('Error loading content list:', error);
      listContainer.innerHTML = '<div style="padding:20px;color:#dc3545;">Error loading content list</div>';
    });
  }
  
  /**
   * Render content list in modal
   */
  renderContentList(contentList, propName, propDef, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('content-browser-list');
    const self = this;
    
    if (contentList.length === 0) {
      listContainer.innerHTML = '<div style="padding:20px;color:var(--editor-text-muted);">No content available</div>';
      return;
    }
    
    let html = '<div style="display:grid;gap:10px;">';
    contentList.forEach(content => {
      const uniqueId = content.uniqueId || content.contentUniqueId || '';
      const contentSnippet = content.content || uniqueId || 'No content';
      html += `
        <div class="content-item" data-unique-id="${this.escapeHtml(uniqueId)}" style="
          padding:12px;
          border:1px solid var(--editor-border);
          border-radius:4px;
          cursor:pointer;
          background:var(--editor-bg);
          transition:all 0.2s;
        ">
          <div style="font-weight:600;color:var(--editor-text);margin-bottom:5px;">${this.escapeHtml(uniqueId)}</div>
          <div style="font-size:12px;color:var(--editor-text-muted);">${this.escapeHtml(contentSnippet)}</div>
        </div>
      `;
    });
    html += '</div>';
    
    listContainer.innerHTML = html;
    
    // Add click handlers
    listContainer.querySelectorAll('.content-item').forEach(item => {
      item.addEventListener('click', () => {
        const uniqueId = item.getAttribute('data-unique-id');
        const input = document.getElementById(`prop-${propName}`);
        const editBtn = document.getElementById(`edit-content-${propName}`);
        
        if (input) {
          input.value = uniqueId;
          if (editBtn) {
            editBtn.style.display = 'inline-block';
          }
          
          // Update widget property
          const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
          if (widgetData) {
            widgetData.properties[propName] = uniqueId;
            if (self.editor.getCanvasController) {
              const row = self.editor.getLayoutManager().getRow(rowId);
              self.editor.getCanvasController().renderRow(rowId, row);
              setTimeout(() => {
                const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                if (rowElement) {
                  const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                  if (columnElement) {
                    const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                    if (widgetElement) {
                      widgetElement.classList.add('selected');
                    }
                  }
                }
              }, 0);
            }
            if (self.editor.saveToHistory) {
              self.editor.saveToHistory();
            }
            
            // Enhancement: Auto-refresh preview when property is edited and preview is active
            self.refreshPreviewIfActive();
          }
        }
        
        // Close modal
        const contentModal = document.getElementById('content-browser-modal');
        contentModal.classList.remove('active');
        // Remove escape key listener when modal is closed
        if (contentModal.escapeKeyHandler) {
          document.removeEventListener('keydown', contentModal.escapeKeyHandler, true);
          console.log('Content browser - Escape key listener removed');
        }
      });
      
      item.addEventListener('mouseenter', () => {
        item.style.borderColor = 'var(--editor-selected-border)';
        item.style.background = 'var(--editor-hover-bg)';
      });
      
      item.addEventListener('mouseleave', () => {
        item.style.borderColor = 'var(--editor-border)';
        item.style.background = 'var(--editor-bg)';
      });
    });
  }
  
  /**
   * Open content editor for a uniqueId
   */
  openContentEditor(uniqueId, rowId, columnId, widgetId, widgetDef) {
    if (!window.inlinePreviewContentEditor) {
      console.error('Inline content editor is not available');
      return;
    }
    const widgetData = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    const fallbackHtml = widgetData && widgetData.properties ? widgetData.properties.html || '' : '';
    window.inlinePreviewContentEditor.open({
      uniqueId,
      widgetId,
      fallbackHtml
    }).catch(error => {
      console.error('Failed to open inline content editor:', error);
      if (this.editor && typeof this.editor.showSaveToast === 'function') {
        this.editor.showSaveToast(error.message, 'error');
      }
    });
  }
  
  /**
   * Initialize icon pickers for any icon properties
   */
  initIconPickers(rowId, columnId, widgetId, widgetDef) {
    const self = this;
    
    // Find all icon property pick buttons
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type === 'icon') {
        const pickBtn = document.getElementById(`pick-icon-${propName}`);
        const input = document.getElementById(`prop-${propName}`);
        const preview = document.getElementById(`icon-preview-${propName}`);
        
        if (pickBtn && input) {
          pickBtn.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Show icon picker modal
            if (window.iconPickerModal) {
              window.iconPickerModal.show((selectedIcon) => {
                // Update input value
                input.value = selectedIcon;
                
                // Update preview
                if (preview) {
                  if (selectedIcon) {
                    preview.innerHTML = `<i class="fa ${selectedIcon}"></i>`;
                    preview.style.color = '#6f6f6f';
                  } else {
                    preview.innerHTML = '';
                    preview.style.color = '#6f6f6f';
                  }
                }
                
                // Save to widget
                const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
                if (widgetData) {
                  widgetData.properties[propName] = selectedIcon;
                  
                  if (self.editor.getCanvasController) {
                    const row = self.editor.getLayoutManager().getRow(rowId);
                    self.editor.getCanvasController().renderRow(rowId, row);
                    
                    // Re-highlight the widget after re-render
                    setTimeout(() => {
                      const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                      if (rowElement) {
                        const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                        if (columnElement) {
                          const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                          if (widgetElement) {
                            widgetElement.classList.add('selected');
                          }
                        }
                      }
                    }, 0);
                  }
                  
                  if (self.editor.saveToHistory) {
                    self.editor.saveToHistory();
                  }
                  
                  // Auto-refresh preview when property is edited and preview is active
                  self.refreshPreviewIfActive();
                }
              }, input.value);
            }
          });
          
          // Also update preview when user types manually
          input.addEventListener('input', () => {
            if (preview) {
              const iconClass = input.value.trim();
              if (iconClass) {
                const escapedIconClass = iconClass.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                preview.innerHTML = `<i class="fa ${escapedIconClass}"></i>`;
                preview.style.color = '#333';
              } else {
                preview.innerHTML = '';
                preview.style.color = '#ccc';
              }
            }
          });
        }
      }
    });
  }

  /**
   * Render collectionUniqueId property with collection repository integration
   */
  renderCollectionUniqueIdProperty(name, definition, value, pageLink) {
    let html = '<div class="property-group">';
    html += `<div class="property-label">${definition.label}${definition.required ? ' *' : ''}</div>`;
    html += `<div style="display:flex;gap:5px;margin-bottom:5px;">`;
    html += `<input type="text" class="property-input" id="prop-${name}" value="${this.escapeHtml(value)}" style="flex:1;" />`;
    html += `<button type="button" class="button small radius no-gap" id="browse-collection-${name}" style="white-space:nowrap;">Browse</button>`;
    // html += `<button type="button" class="button small radius no-gap" id="edit-collection-${name}" style="white-space:nowrap;display:none;">Edit</button>`;
    html += `</div>`;
    html += `</div>`;
    
    return html;
  }
  
  /**
   * Initialize collectionUniqueId property handlers
   */
  initCollectionUniqueIdProperties(rowId, columnId, widgetId, widgetDef) {
    const self = this;
    Object.entries(widgetDef.properties).forEach(([propName, propDef]) => {
      if (propDef.type === 'collectionUniqueId') {
        const input = document.getElementById(`prop-${propName}`);
        const browseBtn = document.getElementById(`browse-collection-${propName}`);
        const editBtn = document.getElementById(`edit-collection-${propName}`);
        
        if (!input || !browseBtn) {
          console.log('Missing required elements for property:', propName);
          return;
        }
        
        // Browse button - show collection list modal
        browseBtn.addEventListener('click', () => {
          self.showCollectionBrowserModal(propName, propDef, rowId, columnId, widgetId);
        });
        
        // Edit button - open collection editor
        if (editBtn) {
          editBtn.addEventListener('click', () => {
            const uniqueId = input.value;
            if (uniqueId) {
              self.openCollectionEditor(uniqueId);
            }
          });
        }
        
        // Show edit button if value exists
        input.addEventListener('input', () => {
          if (input.value && input.value.trim()) {
            if (editBtn) editBtn.style.display = 'inline-block';
          } else {
            if (editBtn) editBtn.style.display = 'none';
          }
        });
        
        // Initial state
        if (input.value && input.value.trim()) {
          if (editBtn) editBtn.style.display = 'inline-block';
        }
      }
    });
  }

  /**
   * Show collection browser modal
   */
  showCollectionBrowserModal(propName, propDef, rowId, columnId, widgetId) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('collection-browser-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'collection-browser-modal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-content" style="max-width:800px;">
          <h4 style="color:var(--editor-text);margin: 0 0 15px 0; flex-shrink: 0;">Select a Collection</h4>
          <div id="collection-browser-list" style="flex: 1; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; padding: 15px; background: #f9f9f9; min-height: 200px;">
            <div style="text-align:center;padding:40px;color:var(--editor-text-muted);">
              <i class="fa fa-spinner fa-spin"></i> Loading collections...
            </div>
          </div>
          <div style="text-align: right; margin-top: 15px; display: flex; gap: 10px; justify-content: flex-end; flex-shrink: 0;">
            <button type="button" class="button tiny secondary radius" id="close-collection-browser-modal">Cancel</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      
      // Close button
      document.getElementById('close-collection-browser-modal').addEventListener('click', () => {
        modal.classList.remove('active');
        // Remove escape key listener when modal is closed
        if (modal.escapeKeyHandler) {
          document.removeEventListener('keydown', modal.escapeKeyHandler, true);
          console.log('Collection browser - Escape key listener removed');
        }
      });
      
      // Close on overlay click
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
          // Remove escape key listener when modal is closed
          if (modal.escapeKeyHandler) {
            document.removeEventListener('keydown', modal.escapeKeyHandler, true);
            console.log('Collection browser - Escape key listener removed');
          }
        }
      });
    }
    
    // Load collection list
    this.loadCollectionList(propName, propDef, rowId, columnId, widgetId);
    
    // Show modal
    modal.classList.add('active');
    
    // Add escape key listener when modal is shown
    modal.escapeKeyHandler = (e) => {
      console.log('Collection browser - Key pressed:', e.key, 'Modal visible:', modal.classList.contains('active'));
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        e.stopPropagation();
        console.log('Collection browser - Escape key detected, hiding modal');
        modal.classList.remove('active');
        // Remove escape key listener
        if (modal.escapeKeyHandler) {
          document.removeEventListener('keydown', modal.escapeKeyHandler, true);
          console.log('Collection browser - Escape key listener removed');
        }
      }
    };
    document.addEventListener('keydown', modal.escapeKeyHandler, true);
  }
  
  /**
   * Load collection list from server
   */
  loadCollectionList(propName, propDef, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('collection-browser-list');
    listContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--editor-text-muted);"><i class="fa fa-spinner fa-spin"></i> Loading collections...</div>';
    
    // Fetch collection list from server
    fetch('/json/dataCollections', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(response => response.json())
    .then(data => {
      if (data && data.collections && Array.isArray(data.collections)) {
        this.renderCollectionList(data.collections, propName, propDef, rowId, columnId, widgetId);
      } else {
        listContainer.innerHTML = '<div style="padding:20px;color:var(--editor-text-muted);">No collections available</div>';
      }
    })
    .catch(error => {
      console.error('Error loading collection list:', error);
      listContainer.innerHTML = '<div style="padding:20px;color:#dc3545;">Error loading collection list</div>';
    });
  }
  
  /**
   * Render collection list in modal
   */
  renderCollectionList(collectionList, propName, propDef, rowId, columnId, widgetId) {
    const listContainer = document.getElementById('collection-browser-list');
    const self = this;
    
    if (collectionList.length === 0) {
      listContainer.innerHTML = '<div style="padding:20px;color:var(--editor-text-muted);">No collections available</div>';
      return;
    }
    
    let html = '<div style="display:grid;gap:10px;">';
    collectionList.forEach(collection => {
      const uniqueId = collection.uniqueId || collection.collectionUniqueId || '';
      const collectionName = collection.name || collection.title || uniqueId || 'Unnamed Collection';
      const description = collection.description || '';
      html += `
        <div class="collection-item" data-unique-id="${this.escapeHtml(uniqueId)}" style="
          padding:12px;
          border:1px solid var(--editor-border);
          border-radius:4px;
          cursor:pointer;
          background:var(--editor-bg);
          transition:all 0.2s;
        ">
          <div style="font-weight:600;color:var(--editor-text);margin-bottom:5px;">${this.escapeHtml(collectionName)}</div>
          <div style="font-size:12px;color:var(--editor-text-muted);">${this.escapeHtml(uniqueId)}</div>
          ${description ? `<div style="font-size:11px;color:var(--editor-text-muted);margin-top:4px;">${this.escapeHtml(description)}</div>` : ''}
        </div>
      `;
    });
    html += '</div>';
    
    listContainer.innerHTML = html;
    
    // Add click handlers
    listContainer.querySelectorAll('.collection-item').forEach(item => {
      item.addEventListener('click', () => {
        const uniqueId = item.getAttribute('data-unique-id');
        const input = document.getElementById(`prop-${propName}`);
        const editBtn = document.getElementById(`edit-collection-${propName}`);
        
        if (input) {
          input.value = uniqueId;
          input.dispatchEvent(new CustomEvent('collection-selected', { bubbles: true }));
          if (editBtn) {
            editBtn.style.display = 'inline-block';
          }
          
          // Update widget property
          const widgetData = self.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
          if (widgetData) {
            widgetData.properties[propName] = uniqueId;
            if (self.editor.getCanvasController) {
              const row = self.editor.getLayoutManager().getRow(rowId);
              self.editor.getCanvasController().renderRow(rowId, row);
              setTimeout(() => {
                const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
                if (rowElement) {
                  const columnElement = rowElement.querySelector(`[data-column-id="${columnId}"]`);
                  if (columnElement) {
                    const widgetElement = columnElement.querySelector(`[data-widget-id="${widgetId}"]`);
                    if (widgetElement) {
                      widgetElement.classList.add('selected');
                    }
                  }
                }
              }, 0);
            }
            if (self.editor.saveToHistory) {
              self.editor.saveToHistory();
            }
            
            // Enhancement: Auto-refresh preview when property is edited and preview is active
            self.refreshPreviewIfActive();
          }
        }
        
        // Close modal
        const collectionModal = document.getElementById('collection-browser-modal');
        collectionModal.classList.remove('active');
        // Remove escape key listener when modal is closed
        if (collectionModal.escapeKeyHandler) {
          document.removeEventListener('keydown', collectionModal.escapeKeyHandler, true);
          console.log('Collection browser - Escape key listener removed');
        }
      });
      
      item.addEventListener('mouseenter', () => {
        item.style.borderColor = 'var(--editor-selected-border)';
        item.style.background = 'var(--editor-hover-bg)';
      });
      
      item.addEventListener('mouseleave', () => {
        item.style.borderColor = 'var(--editor-border)';
        item.style.background = 'var(--editor-bg)';
      });
    });
  }

  /**
   * Open collection editor for a uniqueId
   */
  openCollectionEditor(uniqueId) {
    // Get the currently selected web page
    const webPageLink = window.pageEditor && window.pageEditor.pagesTabManager 
      ? window.pageEditor.pagesTabManager.getSelectedPageLink() 
      : '/';
    
    // Open collection editor in the preview iframe
    const url = `/collection-editor?uniqueId=${encodeURIComponent(uniqueId)}&returnPage=${encodeURIComponent(webPageLink)}`;
    
    // Use the global openPageInIframe function if available
    if (typeof window.openPageInIframe === 'function') {
      window.openPageInIframe(url, 'Loading collection editor...');
    } else {
      console.log('window.openPageInIframe function not available, falling back to window.open');
      // Fallback to opening in new window if function not available
      window.open(url, '_blank');
    }
  }
  
  /**
   * Escape HTML special characters
   */
  escapeHtml(str) {
    if (typeof str !== 'string') return str;
    
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  
  /**
   * Enhancement: Auto-refresh preview when property is edited and preview is active
   * Respects the skipPreviewRefresh flag set during show() to avoid refreshing on initial selection
   */
  refreshPreviewIfActive() {
    // If skipPreviewRefresh was set during show(), don't auto-refresh
    if (this.skipPreviewRefresh) {
      console.debug('PropertiesPanel: Skipping preview refresh (skipPreviewRefresh flag set)');
      this.skipPreviewRefresh = false; // Reset flag for next time
      return;
    }
    
    // Check if preview mode is active by looking at the toggle button state
    const previewStateGroup = document.getElementById('preview-state-group');
    const previewState = previewStateGroup && previewStateGroup.dataset ? previewStateGroup.dataset.previewState : null;
    const isPreviewEnabled = previewState ? previewState !== 'layout' : false;
    if (isPreviewEnabled) {
      // Call the global refreshPreview function if it exists
      if (typeof window.refreshPreview === 'function') {
        window.refreshPreview();
      }
    }
  }
}
