/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 */

const { readFileSync } = require('fs');
const { join } = require('path');

const editorRoot = join(__dirname, '../../main/webapp');
const canvasSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/canvas-controller.js'), 'utf8');
const CanvasController = new Function(`${canvasSource}\nreturn CanvasController;`)();
const viewportManagerSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/viewport-manager.js'), 'utf8');
const ViewportManager = new Function(`${viewportManagerSource}\nreturn ViewportManager;`)();
const hoverOverlaySource = readFileSync(join(editorRoot, 'javascript/widgets/editor/hover-overlay.js'), 'utf8');
const HoverOverlay = new Function(`${hoverOverlaySource}\nreturn HoverOverlay;`)();
const previewHoverManagerSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/preview-hover-manager.js'), 'utf8');
const propertiesPanelSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/properties-panel.js'), 'utf8');
const PropertiesPanel = new Function(`${propertiesPanelSource}\nreturn PropertiesPanel;`)();
const xmlTabManagerSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/xml-tab-manager.js'), 'utf8');
const XMLTabManager = new Function(`${xmlTabManagerSource}\nreturn XMLTabManager;`)();
const propertyEditorBridgeSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/property-editor-bridge.js'), 'utf8');
const PropertyEditorBridge = new Function(`${propertyEditorBridgeSource}\nreturn PropertyEditorBridge;`)();
const pageEditorSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/editor-main.js'), 'utf8');
const PageEditor = new Function(`${pageEditorSource}\nreturn PageEditor;`)();
const inlineContentEditorSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/inline-preview-content-editor.js'), 'utf8');
const InlinePreviewContentEditor = new Function(`${inlineContentEditorSource}\nreturn InlinePreviewContentEditor;`)();
const iframeBridgeSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/iframe-hover-bridge.js'), 'utf8');

describe('Visual page editor selection controls', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    delete window.pageEditor;
  });

  test('edits the page full-page class from Page Properties', () => {
    document.body.innerHTML = `
      <div id="properties-panel">
        <div id="properties-content"></div>
      </div>
    `;
    const structure = { cssClass: 'landing-page full-page', rows: [] };
    const layoutManager = {
      getStructure: () => structure,
      updatePageClass: jest.fn(cssClass => {
        structure.cssClass = cssClass;
      })
    };
    const editor = {
      getLayoutManager: () => layoutManager,
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.init();

    const checkbox = document.getElementById('page-remove-top-margin');
    expect(checkbox.checked).toBe(true);

    checkbox.click();

    expect(structure.cssClass).toBe('landing-page');
    expect(layoutManager.updatePageClass).toHaveBeenCalledWith('landing-page');
    expect(editor.saveToHistory).toHaveBeenCalled();
  });

  test('refreshes properties without changing the active tab when requested', () => {
    document.body.innerHTML = '<div id="properties-content"></div>';
    const editor = {
      getLayoutManager: () => ({ getStructure: () => ({ cssClass: '', rows: [] }) })
    };
    const rightPanelTabs = { switchTab: jest.fn() };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');
    panel.setRightPanelTabs(rightPanelTabs);

    panel.show({ type: 'page' }, false, true);

    expect(panel.currentContext).toEqual({ type: 'page' });
    expect(rightPanelTabs.switchTab).not.toHaveBeenCalled();
  });

  test('keeps the XML tab active while refreshing selected element properties', () => {
    const context = { type: 'widget', rowId: 'row-1', columnId: 'column-1', widgetId: 'widget-1' };
    const propertiesPanel = {
      currentContext: context,
      show: jest.fn()
    };
    const manager = new XMLTabManager({
      getPropertiesPanel: () => propertiesPanel
    }, {});

    manager.updatePropertiesPanel();

    expect(propertiesPanel.show).toHaveBeenCalledWith(context, false, true);
  });

  test('navigates up the widget property hierarchy from breadcrumbs', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1">
        <div data-column-id="col-1">
          <div data-widget-id="widget-1"></div>
        </div>
      </div>
    `;
    const widget = { id: 'widget-1', type: 'content', properties: {}, cssClass: '' };
    const row = { id: 'row-1', cssClass: '', columns: [{ id: 'col-1', cssClass: '', widgets: [widget] }] };
    const structure = { cssClass: '', rows: [row] };
    const canvasController = {
      clearSelection: jest.fn(),
      renderRow: jest.fn(),
      selectElement: jest.fn()
    };
    const editor = {
      getLayoutManager: () => ({
        getStructure: () => structure,
        getWidget: () => widget,
        getRow: () => row
      }),
      getCanvasController: () => canvasController,
      widgetRegistry: new Map([
        ['content', { name: 'Content', properties: {} }]
      ]),
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showWidgetProperties('row-1', 'col-1', 'widget-1');

    const breadcrumbs = panel.content.querySelector('.property-breadcrumbs');
    expect(Array.from(breadcrumbs.querySelectorAll('button')).map(button => button.textContent)).toEqual([
      'Page',
      'Section',
      'Column'
    ]);
    expect(breadcrumbs.querySelector('[aria-current="page"]').textContent).toBe('Widget');

    breadcrumbs.querySelector('[data-property-context="row"]').click();
    breadcrumbs.querySelector('[data-property-context="column"]').click();
    breadcrumbs.querySelector('[data-property-context="page"]').click();

    expect(canvasController.selectElement).toHaveBeenNthCalledWith(
      1,
      document.querySelector('[data-row-id="row-1"]'),
      { type: 'row', rowId: 'row-1' }
    );
    expect(canvasController.selectElement).toHaveBeenNthCalledWith(
      2,
      document.querySelector('[data-column-id="col-1"]'),
      { type: 'column', rowId: 'row-1', columnId: 'col-1' }
    );
    expect(canvasController.clearSelection).toHaveBeenCalled();
    expect(panel.currentContext).toEqual({ type: 'page' });
  });

  test('shows only item list properties that apply to the selected view', () => {
    document.body.innerHTML = '<div id="properties-content"></div>';
    const widget = { id: 'widget-1', type: 'itemsList', properties: { view: 'list' }, cssClass: '' };
    const row = { id: 'row-1', cssClass: '', columns: [{ id: 'col-1', cssClass: '', widgets: [widget] }] };
    const definition = {
      name: 'Items List',
      propertyGroups: [
        { name: 'content', label: 'Content' },
        { name: 'list', label: 'List View', views: ['list'] },
        { name: 'table', label: 'Table View', views: ['table'] }
      ],
      properties: {
        view: { type: 'select', label: 'View', options: ['list', 'table'], group: 'content', default: 'list' },
        showBullets: { type: 'checkbox', label: 'Show Bullets', group: 'list', views: ['list'] },
        columns: { type: 'orderedColumns', label: 'Columns', group: 'table', views: ['table'], collectionProperty: 'collectionUniqueId' }
      }
    };
    const editor = {
      getLayoutManager: () => ({
        getWidget: () => widget,
        getRow: () => row
      }),
      getCanvasController: () => ({ renderRow: jest.fn() }),
      widgetRegistry: new Map([['itemsList', definition]]),
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showWidgetProperties('row-1', 'col-1', 'widget-1');

    const listSection = Array.from(panel.content.querySelectorAll('.property-view-section'))
      .find(section => section.textContent.includes('List View'));
    const tableSection = Array.from(panel.content.querySelectorAll('.property-view-section'))
      .find(section => section.textContent.includes('Table View'));
    expect(listSection.hidden).toBe(false);
    expect(tableSection.hidden).toBe(true);

    const view = document.getElementById('prop-view');
    view.value = 'table';
    view.dispatchEvent(new Event('change', { bubbles: true }));

    expect(widget.properties.view).toBe('table');
    expect(listSection.hidden).toBe(true);
    expect(tableSection.hidden).toBe(false);
  });

  test('selects and reorders table columns without free-form entry', () => {
    document.body.innerHTML = `
      <div id="properties-content">
        <div id="column-picker-columns"></div>
        <input type="hidden" id="prop-columns" value="name" />
      </div>
    `;
    const panel = new PropertiesPanel({});
    panel.content = document.getElementById('properties-content');
    const availableColumns = [
      { name: 'name', label: 'Name', custom: false },
      { name: 'summary', label: 'Summary', custom: false },
      { name: 'Status', label: 'Status', custom: true }
    ];

    panel.renderOrderedColumnPicker('columns', availableColumns);
    expect(panel.content.querySelector('[data-column-name="Status"]').closest('.property-column-picker-row').textContent).toContain('Custom field');
    const summaryCheckbox = panel.content.querySelector('[data-column-name="summary"]');
    summaryCheckbox.click();

    const summaryRow = panel.content.querySelector('[data-column-name="summary"]').closest('.property-column-picker-row');
    const moveUp = summaryRow.querySelector('[data-column-move="-1"]');
    moveUp.click();

    expect(document.getElementById('prop-columns').value).toBe('summary,name');
    expect(panel.content.querySelector('[type="text"]')).toBeNull();
  });

  test('renders category choices from collection metadata', () => {
    document.body.innerHTML = `
      <div id="properties-content">
        <select id="prop-category"><option value="News" selected>News</option></select>
      </div>
    `;
    const panel = new PropertiesPanel({});
    panel.content = document.getElementById('properties-content');

    panel.renderCollectionCategoryOptions('category', [
      { name: 'News' },
      { name: 'Events' }
    ]);

    expect(Array.from(document.getElementById('prop-category').options).map(option => option.value)).toEqual([
      '',
      'News',
      'Events'
    ]);
    expect(document.getElementById('prop-category').value).toBe('News');
  });

  test('edits collection filters as structured fields while preserving advanced expressions', () => {
    document.body.innerHTML = `
      <div id="properties-content">
        <div id="filter-editor-filter"></div>
        <input type="hidden" id="prop-filter" />
      </div>
    `;
    document.getElementById('prop-filter').value = 'custom.Status=Active|${item.custom.Code}';
    const panel = new PropertiesPanel({});
    panel.content = document.getElementById('properties-content');

    panel.renderCollectionFilterEditor('filter', [
      { name: 'custom.Status', label: 'Status', options: ['Active', 'Archived'] },
      { name: 'tags', label: 'Tags', options: [] }
    ]);

    const fieldSelects = panel.content.querySelectorAll('.property-filter-field');
    const valueInputs = panel.content.querySelectorAll('.property-filter-value');
    expect(fieldSelects[0].value).toBe('custom.Status');
    expect(fieldSelects[1].value).toBe('__advanced');
    expect(valueInputs[1].value).toBe('${item.custom.Code}');

    valueInputs[0].value = 'Archived';
    valueInputs[0].dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.getElementById('prop-filter').value).toBe('custom.Status=Archived|${item.custom.Code}');
  });

  test('shows canvas controls for selected elements rather than hovered parents', () => {
    const css = readFileSync(join(editorRoot, 'css/visual-page-editor.css'), 'utf8');

    expect(css).toContain('.canvas-widget.selected > .widget-controls');
    expect(css).toContain('.canvas-column.selected > .column-controls');
    expect(css).toContain('.canvas-row.selected > .row-controls');
    expect(css).not.toContain('.canvas-widget:hover .widget-controls');
    expect(css).not.toContain('.canvas-column:hover .column-controls');
    expect(css).not.toContain('.canvas-row:hover .row-controls');
    expect(css).toContain('#editor-canvas .grid-x.grid-margin-x > .cell');
  });

  test('keeps selected controls inside the canvas viewport', () => {
    document.body.innerHTML = `
      <div id="editor-canvas">
        <div class="canvas-widget">
          <div class="element-controls widget-controls"></div>
        </div>
      </div>
    `;

    const canvas = document.getElementById('editor-canvas');
    const widget = canvas.querySelector('.canvas-widget');
    const controls = widget.querySelector('.widget-controls');
    canvas.getBoundingClientRect = jest.fn(() => ({ left: 100, right: 500 }));
    widget.getBoundingClientRect = jest.fn(() => ({ left: 90, width: 300 }));
    controls.getBoundingClientRect = jest.fn(() => ({ left: 60, width: 320 }));

    const controller = new CanvasController({});
    controller.canvas = canvas;
    controller.selectedElement = widget;
    controller.positionSelectedControls();

    expect(controls.classList.contains('is-compact')).toBe(true);
    expect(controls.style.left).toBe('18px');
    expect(controls.style.right).toBe('auto');
  });

  test('keeps a synchronized layout selection highlighted without showing its controls', () => {
    document.body.innerHTML = `
      <div id="editor-canvas">
        <div class="canvas-widget selected">
          <div class="element-controls widget-controls"></div>
        </div>
      </div>
    `;
    const propertiesPanel = { show: jest.fn() };
    const controller = new CanvasController({
      getPropertiesPanel: () => propertiesPanel
    });
    controller.canvas = document.getElementById('editor-canvas');
    const widget = controller.canvas.querySelector('.canvas-widget');

    controller.selectElement(widget, {
      type: 'widget',
      rowId: 'row-1',
      columnId: 'col-1',
      widgetId: 'widget-1'
    }, {
      skipPreviewRefresh: true,
      showControls: false
    });

    expect(widget.classList.contains('selected')).toBe(true);
    expect(widget.classList.contains('selection-controls-hidden')).toBe(true);
    expect(propertiesPanel.show).toHaveBeenCalledWith(
      expect.objectContaining({ widgetId: 'widget-1' }),
      true
    );
  });

  test('selects an empty preview column when its preview row ID is stale', () => {
    document.body.innerHTML = `
      <div id="editor-canvas">
        <div class="canvas-row" data-row-id="row-1">
          <div class="canvas-column" data-column-id="col-2" data-row-id="row-1"></div>
        </div>
      </div>
    `;
    const column = document.querySelector('[data-column-id="col-2"]');
    const canvasController = {
      canvas: document.getElementById('editor-canvas'),
      selectElement: jest.fn()
    };
    const structure = {
      rows: [{
        id: 'row-1',
        columns: [{ id: 'col-1', widgets: [] }, { id: 'col-2', widgets: [] }]
      }]
    };
    window.pageEditor = {
      getCanvasController: () => canvasController,
      getLayoutManager: () => ({
        getStructure: () => structure,
        getRow: rowId => structure.rows.find(row => row.id === rowId)
      })
    };

    const bridge = new PropertyEditorBridge({});
    expect(bridge.openColumnProperties('col-2', 'row-stale')).toBe(true);
    expect(canvasController.selectElement).toHaveBeenCalledWith(
      column,
      { type: 'column', rowId: 'row-1', columnId: 'col-2' },
      { skipPreviewRefresh: true, showControls: false }
    );
  });

  test('positions column submenus inside the viewport as overlays', () => {
    document.body.innerHTML = `
      <div id="editor-canvas">
        <details class="control-menu" open>
          <summary class="control-btn">Add</summary>
          <div class="control-menu-popover"></div>
        </details>
      </div>
    `;

    const controller = new CanvasController({});
    controller.canvas = document.getElementById('editor-canvas');
    const menu = controller.canvas.querySelector('.control-menu');
    const summary = menu.querySelector('summary');
    const popover = menu.querySelector('.control-menu-popover');
    summary.getBoundingClientRect = jest.fn(() => ({ left: 470, top: 280, bottom: 310 }));
    popover.getBoundingClientRect = jest.fn(() => ({ width: 180, height: 90 }));
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 640 });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 360 });

    controller.positionControlMenu(menu);

    expect(popover.style.left).toBe('452px');
    expect(popover.style.top).toBe('183px');
  });

  test('row margin classes replace the canvas default spacing immediately', () => {
    document.body.innerHTML = '<div id="editor-canvas"><div class="canvas-row margin-bottom-100" data-row-id="row-1"></div></div>';
    const controller = new CanvasController({
      dragDropManager: {
        registerDraggable: jest.fn()
      },
      getPropertiesPanel: () => null
    });
    controller.canvas = document.getElementById('editor-canvas');
    controller.createRowControls = jest.fn(() => document.createElement('div'));
    controller.renderLastRowAddButton = jest.fn();

    controller.renderRow('row-1', {
      id: 'row-1',
      cssClass: 'margin-bottom-40 callout success radius',
      columns: []
    });
    const rowElement = document.querySelector('[data-row-id="row-1"]');
    expect(rowElement.className).toBe('canvas-row margin-bottom-40 callout success radius');

    controller.renderRow('row-1', {
      id: 'row-1',
      cssClass: '',
      columns: []
    });
    expect(rowElement.className).toBe('canvas-row');

    const css = readFileSync(join(editorRoot, 'css/visual-page-editor.css'), 'utf8');
    expect(css).toContain('.canvas-row:not([class*="margin-bottom-"])');
  });

  test('moves selection from widget to column to section', () => {
    document.body.innerHTML = `
      <div id="editor-canvas">
        <div class="canvas-row" data-row-id="row-1">
          <div class="canvas-column" data-column-id="col-1-1">
            <div class="canvas-widget" data-widget-id="widget-1-1-1"></div>
          </div>
        </div>
      </div>
    `;

    const propertiesPanel = { show: jest.fn() };
    const controller = new CanvasController({
      getPropertiesPanel: () => propertiesPanel
    });
    controller.canvas = document.getElementById('editor-canvas');

    const widgetControls = controller.createWidgetControls('row-1', 'col-1-1', 'widget-1-1-1');
    widgetControls.querySelector('[title="Select Column"]').click();
    expect(controller.selectedContext).toEqual({
      type: 'column',
      rowId: 'row-1',
      columnId: 'col-1-1'
    });

    const columnControls = controller.createColumnControls(
      'row-1',
      'col-1-1',
      controller.canvas.querySelector('[data-column-id="col-1-1"]')
    );
    columnControls.querySelector('[title="Select Section"]').click();
    expect(controller.selectedContext).toEqual({
      type: 'row',
      rowId: 'row-1'
    });
  });

  test('renders selected preview controls without a hover outline', () => {
    const overlay = new HoverOverlay();
    overlay.renderActionButtonFromBox(
      { top: 100, left: 100, width: 300, height: 200 },
      'widget',
      null
    );
    overlay.renderParentActionButtonFromBox(
      { top: 100, left: 100, width: 300, height: 200 },
      'widget',
      null
    );

    expect(document.querySelector('.preview-hover-button--widget')).not.toBeNull();
    expect(document.querySelector('.preview-hover-parent-button')).not.toBeNull();
    expect(document.querySelector('.preview-hover-parent-button').title).toBe('Select column');
  });

  test('shows an inline content action for content widgets', () => {
    const overlay = new HoverOverlay();
    overlay.renderActionButtonFromBox(
      { top: 100, left: 100, width: 300, height: 200 },
      'widget',
      null,
      'Content',
      null,
      true
    );

    const action = document.querySelector('[data-toolbar-action="edit-content"]');
    expect(action).not.toBeNull();
    expect(action.title).toBe('Edit content');
  });

  test('maps iframe-local selection coordinates into the parent viewport', () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    Object.defineProperty(iframe, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(iframe, 'clientHeight', { configurable: true, value: 300 });
    iframe.getBoundingClientRect = jest.fn(() => ({
      top: 80,
      left: 120,
      right: 520,
      bottom: 380,
      width: 400,
      height: 300
    }));
    Object.defineProperty(iframe.contentWindow, 'innerWidth', { configurable: true, value: 400 });
    Object.defineProperty(iframe.contentWindow, 'innerHeight', { configurable: true, value: 300 });

    const overlay = new HoverOverlay();
    overlay.showLockedOutlineFromBox(
      { top: 30, left: 40, width: 100, height: 60 },
      'widget',
      iframe
    );

    const outline = document.getElementById('preview-hover-outline-locked');
    expect(outline.style.position).toBe('fixed');
    expect(outline.style.top).toBe('110px');
    expect(outline.style.left).toBe('160px');
    expect(outline.style.width).toBe('100px');
    expect(outline.style.height).toBe('60px');
  });

  test('maps selection controls through iframe zoom', () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    Object.defineProperty(iframe, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(iframe, 'clientHeight', { configurable: true, value: 800 });
    iframe.getBoundingClientRect = jest.fn(() => ({
      top: 80,
      left: 120,
      right: 420,
      bottom: 480,
      width: 300,
      height: 400
    }));
    Object.defineProperty(iframe.contentWindow, 'innerWidth', { configurable: true, value: 600 });
    Object.defineProperty(iframe.contentWindow, 'innerHeight', { configurable: true, value: 800 });

    const overlay = new HoverOverlay();
    overlay.showLockedOutlineFromBox(
      { top: 60, left: 80, width: 200, height: 120 },
      'widget',
      iframe
    );

    const outline = document.getElementById('preview-hover-outline-locked');
    expect(outline.style.top).toBe('110px');
    expect(outline.style.left).toBe('160px');
    expect(outline.style.width).toBe('100px');
    expect(outline.style.height).toBe('60px');
  });

  test('zooms a fit preview when the selected viewport is wider than the visible area', () => {
    document.body.innerHTML = `
      <div id="preview-container">
        <div class="preview-iframe-host">
          <iframe id="preview-iframe"></iframe>
        </div>
      </div>
    `;
    const previewContainer = document.getElementById('preview-container');
    const host = previewContainer.querySelector('.preview-iframe-host');
    const iframe = document.getElementById('preview-iframe');
    Object.defineProperty(previewContainer, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(previewContainer, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(host, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(host, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(iframe, 'clientWidth', { configurable: true, value: 600 });

    const frameCallbacks = [];
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = jest.fn(callback => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });
    const manager = new ViewportManager({});
    manager.currentViewport = 'small';
    manager.applyPreviewViewportStyles();

    expect(iframe.style.width).toBe('600px');
    expect(iframe.style.maxWidth).toBe('600px');
    expect(iframe.style.transform).toBe('scale(0.6666666666666666)');
    expect(iframe.style.height).toBe('900px');
    expect(previewContainer.classList.contains('fit-to-width')).toBe(true);

    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  test('keeps fitted viewports at or below their maximum size', () => {
    document.body.innerHTML = `
      <div id="preview-container">
        <div class="preview-iframe-host">
          <iframe id="preview-iframe"></iframe>
        </div>
      </div>
    `;
    const previewContainer = document.getElementById('preview-container');
    const host = previewContainer.querySelector('.preview-iframe-host');
    const iframe = document.getElementById('preview-iframe');
    Object.defineProperty(previewContainer, 'clientWidth', { configurable: true, value: 1200 });
    Object.defineProperty(previewContainer, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(host, 'clientWidth', { configurable: true, value: 1200 });
    Object.defineProperty(host, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(iframe, 'clientWidth', { configurable: true, value: 752 });
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = jest.fn(() => 1);

    const manager = new ViewportManager({});
    manager.currentViewport = 'medium';
    manager.applyPreviewViewportStyles();

    expect(iframe.style.width).toBe('47em');
    expect(iframe.style.transform).toBe('scale(1)');
    expect(iframe.style.left).toBe('224px');

    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  test('redraws locked selection on iframe scroll at the next animation frame', () => {
    const elementDetector = class {
      attachMouseListeners() {}
      detachMouseListeners() {}
    };
    const overlay = class {
      hideOutline() {}
      removeActionButton() {}
      hideLockedOutline() {}
    };
    const propertyBridge = class {};
    const PreviewHoverManager = new Function(
      'ElementDetector',
      'HoverOverlay',
      'PropertyEditorBridge',
      `${previewHoverManagerSource}\nreturn PreviewHoverManager;`
    )(elementDetector, overlay, propertyBridge);
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const manager = new PreviewHoverManager(iframe, {});
    manager.isEnabled = true;
    manager.lockedElement = { type: 'widget', id: 'widget-1' };
    manager._redrawLockedOutline = jest.fn();
    const frameCallbacks = [];
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = jest.fn(callback => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });

    manager._startSelectionTracking();
    frameCallbacks.shift()();
    expect(manager._redrawLockedOutline).toHaveBeenCalledTimes(1);

    iframe.contentWindow.dispatchEvent(new Event('scroll'));
    expect(frameCallbacks).toHaveLength(1);
    frameCallbacks.shift()();
    expect(manager._redrawLockedOutline).toHaveBeenCalledTimes(2);

    manager._stopSelectionTracking();
    window.requestAnimationFrame = originalRequestAnimationFrame;
  });

  test('renders preview controls only for preview-owned selections', () => {
    const elementDetector = class {};
    const overlay = class {
      removeActionButton = jest.fn();
      renderActionButtonFromBox = jest.fn();
      renderParentActionButtonFromBox = jest.fn();
    };
    const propertyBridge = class {};
    const PreviewHoverManager = new Function(
      'ElementDetector',
      'HoverOverlay',
      'PropertyEditorBridge',
      `${previewHoverManagerSource}\nreturn PreviewHoverManager;`
    )(elementDetector, overlay, propertyBridge);
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const manager = new PreviewHoverManager(iframe, {});
    manager.lockedElement = {
      type: 'widget',
      id: 'widget-1',
      rowId: 'row-1',
      columnId: 'col-1'
    };
    const box = { top: 10, left: 20, width: 100, height: 50 };

    manager._renderLockedControls(box, 'widget', true);
    expect(manager.hoverOverlay.removeActionButton).toHaveBeenCalledTimes(1);
    expect(manager.hoverOverlay.renderActionButtonFromBox).not.toHaveBeenCalled();

    manager.lockedControlsVisible = true;
    manager._renderLockedControls(box, 'widget', true);
    expect(manager.hoverOverlay.renderActionButtonFromBox).toHaveBeenCalledTimes(1);
    expect(manager.hoverOverlay.renderParentActionButtonFromBox).toHaveBeenCalledTimes(1);
  });

  test('keeps selection positioning free of positional transitions', () => {
    const css = readFileSync(join(editorRoot, 'css/platform/preview-hover.css'), 'utf8');

    expect(css).not.toContain('transition: all 0.25s');
    expect(css).not.toContain('will-change: transform, top, left, width, height');
  });

  test('waits for the properties tab layout before initializing an HTML editor', () => {
    document.body.innerHTML = `
      <div id="properties-content">
        <textarea id="prop-html" class="html-editor-field"><p>Fallback</p></textarea>
      </div>
    `;
    const frameCallbacks = [];
    const originalRequestAnimationFrame = global.requestAnimationFrame;
    global.requestAnimationFrame = jest.fn(callback => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });
    const editorEvents = {};
    global.hugerte = {
      init: jest.fn(options => {
        options.setup({
          on: jest.fn((eventName, callback) => {
            editorEvents[eventName] = callback;
          })
        });
        return Promise.resolve([]);
      })
    };
    const panel = new PropertiesPanel({});
    panel.content = document.getElementById('properties-content');
    const textarea = document.getElementById('prop-html');

    panel.initHtmlEditors('row-1', 'column-1', 'widget-1', {
      properties: {
        html: { type: 'html' }
      }
    });

    expect(textarea.dataset.editorLoading).toBe('true');
    expect(global.hugerte.init).not.toHaveBeenCalled();

    frameCallbacks.shift()();
    expect(global.hugerte.init).not.toHaveBeenCalled();

    frameCallbacks.shift()();
    expect(global.hugerte.init).toHaveBeenCalledTimes(1);

    editorEvents.init();
    expect(textarea.dataset.editorLoading).toBeUndefined();

    delete global.hugerte;
    global.requestAnimationFrame = originalRequestAnimationFrame;
  });

  test('keeps fallback HTML collapsed until it is opened', () => {
    global.hugerte = {
      init: jest.fn(() => Promise.resolve([]))
    };
    const panel = new PropertiesPanel({});
    const html = panel.renderPropertyField('html', {
      type: 'html',
      label: 'Fallback HTML Content (optional)'
    }, '<p>Fallback</p>');

    document.body.innerHTML = `<div id="properties-content">${html}</div>`;
    panel.content = document.getElementById('properties-content');
    const details = panel.content.querySelector('details');
    expect(details.open).toBe(false);

    panel.initHtmlEditors('row-1', 'column-1', 'widget-1', {
      properties: { html: { type: 'html' } }
    });
    expect(global.hugerte.init).not.toHaveBeenCalled();

    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    expect(panel.pendingHtmlEditorFrames).toHaveLength(1);

    delete global.hugerte;
  });

  test('renders icon groups with an accessible selected option', () => {
    const panel = new PropertiesPanel({});
    const html = panel.renderPropertyField('alignment', {
      type: 'iconGroup',
      label: 'Text Alignment',
      options: [
        { value: 'left', label: 'Left', icon: 'fa fa-align-left' },
        { value: 'center', label: 'Center', icon: 'fa fa-align-center' }
      ]
    }, 'center');

    document.body.innerHTML = `<div id="properties-content">${html}</div>`;
    const group = document.querySelector('[data-property-icon-group="alignment"]');
    const buttons = group.querySelectorAll('[role="radio"]');

    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute('aria-label')).toBe('Left');
    expect(buttons[1].classList.contains('active')).toBe(true);
    expect(buttons[1].getAttribute('aria-checked')).toBe('true');
    expect(document.getElementById('prop-alignment').value).toBe('center');
  });

  test('opens repository content with a regular HugeRTE editor in the preview widget', async () => {
    document.body.innerHTML = `
      <iframe id="preview-iframe"></iframe>
      <form id="editor-form"><input name="token" value="token-value"></form>
    `;
    const iframe = document.getElementById('preview-iframe');
    const previewDocument = iframe.contentDocument;
    previewDocument.body.innerHTML = '<div data-widget="widget-1"><p>Published preview</p></div>';
    const editorEvents = {};
    const editorBody = document.createElement('div');
    const editor = {
      on: jest.fn((name, callback) => {
        editorEvents[name] = callback;
      }),
      focus: jest.fn(),
      remove: jest.fn(),
      getContent: jest.fn(() => '<p>Edited</p>'),
      execCommand: jest.fn(),
      nodeChanged: jest.fn(),
      getBody: jest.fn(() => editorBody)
    };
    global.hugerte = {
      init: jest.fn(options => {
        options.setup(editor);
        return Promise.resolve([editor]);
      })
    };
    global.fetch = jest.fn().mockResolvedValue({
      json: jest.fn().mockResolvedValue({
        status: 'ok',
        data: { content: '<p>Published</p>', draft_content: '<p>Draft</p>' }
      })
    });
    window.previewHoverManager = {
      clearSelection: jest.fn(),
      disable: jest.fn(),
      enable: jest.fn()
    };
    window.refreshPreview = jest.fn();

    const inlineEditor = new InlinePreviewContentEditor();
    await inlineEditor.open({
      uniqueId: 'hero-copy',
      widgetId: 'widget-1',
      fallbackHtml: '<p>Fallback</p>'
    });

    expect(global.hugerte.init).toHaveBeenCalledWith(expect.objectContaining({
      target: previewDocument.querySelector('.cms-inline-content-editor-target'),
      inline: false,
      toolbar_mode: 'wrap'
    }));
    expect(previewDocument.querySelector('.cms-inline-content-editor-target').value).toBe('<p>Draft</p>');
    expect(previewDocument.querySelector('[data-action="draft"]')).not.toBeNull();
    expect(previewDocument.querySelector('[data-action="remove-draft"]')).not.toBeNull();
    const host = previewDocument.querySelector('.cms-inline-content-editor-host');
    const controls = previewDocument.querySelector('.cms-inline-content-editor-controls');
    expect(host.nextElementSibling).toBe(controls);
    expect(window.previewHoverManager.clearSelection).toHaveBeenCalled();
    expect(window.previewHoverManager.disable).toHaveBeenCalled();

    const initHandler = editorEvents.init;
    initHandler();
    const deleteEvent = new KeyboardEvent('keydown', {
      key: 'Delete',
      keyCode: 46,
      bubbles: true,
      cancelable: true
    });
    editorBody.dispatchEvent(deleteEvent);
    expect(deleteEvent.defaultPrevented).toBe(false);
    expect(editor.execCommand).not.toHaveBeenCalled();

    await inlineEditor.save(true);
    expect(global.fetch).toHaveBeenLastCalledWith('/json/content/save-draft', expect.objectContaining({
      method: 'POST'
    }));
    expect(window.refreshPreview).toHaveBeenCalled();
    expect(editor.remove).toHaveBeenCalled();
    expect(previewDocument.querySelector('.cms-inline-content-editor-host')).toBeNull();
    expect(iframe.src).toBe('');

    delete global.fetch;
    delete global.hugerte;
    delete window.refreshPreview;
    delete window.previewHoverManager;
  });

  test('sizes the inline editor to the visible portion of its widget', () => {
    const inlineEditor = new InlinePreviewContentEditor();
    const previewDocument = document.implementation.createHTMLDocument();
    Object.defineProperty(previewDocument.documentElement, 'clientHeight', {
      configurable: true,
      value: 500
    });

    expect(inlineEditor.getEditorHeight(
      { top: 50, bottom: 750, height: 700 },
      previewDocument
    )).toBe(500);
    Object.defineProperty(previewDocument.documentElement, 'clientHeight', {
      configurable: true,
      value: 800
    });
    expect(inlineEditor.getEditorHeight(
      { top: 50, bottom: 750, height: 700 },
      previewDocument
    )).toBe(750);
    expect(inlineEditor.getEditorHeight(
      { top: 20, bottom: 120, height: 100 },
      previewDocument
    )).toBe(180);
  });

  test('does not handle page editor shortcuts while inline content is being edited', () => {
    const deleteElement = jest.fn();
    const editor = Object.create(PageEditor.prototype);
    editor.canvasController = {
      getSelectedElement: jest.fn(() => document.body),
      deleteElement
    };
    editor.saveToHistory = jest.fn();
    window.inlinePreviewContentEditor = { session: {} };
    const event = {
      key: 'Backspace',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      preventDefault: jest.fn()
    };

    editor.handleKeyboardShortcuts(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(deleteElement).not.toHaveBeenCalled();
    expect(editor.saveToHistory).not.toHaveBeenCalled();
    delete window.inlinePreviewContentEditor;
  });

  test('offers to discard a stale inline editor before opening another', async () => {
    const staleSession = {
      uniqueId: 'old-copy',
      iframe: null,
      widget: document.body,
      hiddenChildren: [],
      editor: null,
      host: null,
      controls: null
    };
    const inlineEditor = new InlinePreviewContentEditor();
    inlineEditor.session = staleSession;
    window.confirm = jest.fn(() => false);

    const opened = await inlineEditor.open({
      uniqueId: 'new-copy',
      widgetId: 'widget-2'
    });

    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Discard'));
    expect(opened).toBe(false);
    expect(inlineEditor.session).toBe(staleSession);

    delete window.confirm;
  });

  test('removes an existing draft without publishing editor content', async () => {
    document.body.innerHTML = `
      <iframe id="preview-iframe"></iframe>
      <form id="editor-form"><input name="token" value="token-value"></form>
    `;
    const iframe = document.getElementById('preview-iframe');
    iframe.contentDocument.body.innerHTML = '<div data-widget="widget-1"></div>';
    global.hugerte = {
      init: jest.fn(options => {
        const body = document.createElement('div');
        const editor = {
          on: jest.fn(),
          focus: jest.fn(),
          remove: jest.fn(),
          getBody: jest.fn(() => body)
        };
        options.setup(editor);
        return Promise.resolve([editor]);
      })
    };
    global.fetch = jest.fn().mockResolvedValueOnce({
      json: jest.fn().mockResolvedValue({
        status: 'ok',
        data: { content: '<p>Published</p>', draft_content: '<p>Draft</p>' }
      })
    }).mockResolvedValueOnce({
      json: jest.fn().mockResolvedValue({
        status: 'ok',
        data: { has_draft: false }
      })
    });
    window.previewHoverManager = {
      clearSelection: jest.fn(),
      disable: jest.fn()
    };
    window.refreshPreview = jest.fn();

    const inlineEditor = new InlinePreviewContentEditor();
    await inlineEditor.open({
      uniqueId: 'hero-copy',
      widgetId: 'widget-1'
    });
    await inlineEditor.removeDraft();

    const request = global.fetch.mock.calls[1];
    expect(request[0]).toBe('/json/content/save-draft');
    expect(request[1].body.get('uniqueId')).toBe('hero-copy');
    expect(request[1].body.get('removeDraft')).toBe('true');
    expect(request[1].body.has('content')).toBe(false);
    expect(window.refreshPreview).toHaveBeenCalled();

    delete global.fetch;
    delete global.hugerte;
    delete window.refreshPreview;
    delete window.previewHoverManager;
  });

  test('removes an HTML editor before replacing widget properties with a section', () => {
    document.body.innerHTML = `
      <div id="properties-content">
        <textarea id="prop-html" class="html-editor-field"></textarea>
      </div>
    `;
    const remove = jest.fn();
    const originalRequestAnimationFrame = global.requestAnimationFrame;
    const originalCancelAnimationFrame = global.cancelAnimationFrame;
    global.hugerte = {
      get: jest.fn(() => ({ remove }))
    };
    global.requestAnimationFrame = jest.fn(() => 1);
    global.cancelAnimationFrame = jest.fn();
    const panel = new PropertiesPanel({});
    panel.content = document.getElementById('properties-content');
    panel.showRowProperties = jest.fn();

    panel.show({ type: 'row', rowId: 'row-1' });

    expect(global.hugerte.get).toHaveBeenCalledWith('prop-html');
    expect(remove).toHaveBeenCalledTimes(1);
    expect(panel.showRowProperties).toHaveBeenCalledWith('row-1');

    delete global.hugerte;
    global.requestAnimationFrame = originalRequestAnimationFrame;
    global.cancelAnimationFrame = originalCancelAnimationFrame;
  });

  test('resizes a wrapped column without changing its neighbor', () => {
    document.body.innerHTML = `
      <div class="canvas-row" data-row-id="row-1">
        <div class="grid-x">
          <div class="canvas-column small-12" data-column-id="col-1">
            <div class="column-resize-handle right"></div>
          </div>
          <div class="canvas-column small-9" data-column-id="col-2"></div>
        </div>
      </div>
    `;

    const first = {
      id: 'col-1',
      cssClass: 'small-12 cell'
    };
    const second = {
      id: 'col-2',
      cssClass: 'small-9 cell'
    };
    const row = { id: 'row-1', columns: [first, second] };
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateRow: jest.fn()
      }),
      getViewportManager: () => ({
        getCurrentViewport: () => 'small',
        getColumnSize: column => parseInt(column.cssClass.match(/small-(\d+)/)[1], 10)
      }),
      saveToHistory: jest.fn()
    };
    const controller = new CanvasController(editor);
    controller.renderRow = jest.fn();

    const grid = document.querySelector('.grid-x');
    Object.defineProperty(grid, 'offsetWidth', { configurable: true, value: 1200 });
    const firstElement = document.querySelector('[data-column-id="col-1"]');
    const secondElement = document.querySelector('[data-column-id="col-2"]');
    firstElement.getBoundingClientRect = jest.fn(() => ({ top: 0 }));
    secondElement.getBoundingClientRect = jest.fn(() => ({ top: 80 }));

    const handle = firstElement.querySelector('.column-resize-handle');
    controller.setupColumnResize(handle, 'row-1', 'col-1', 'right');
    handle.dispatchEvent(new MouseEvent('mousedown', { clientX: 1000, bubbles: true }));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 800, bubbles: true }));

    expect(first.cssClass).toContain('small-11');
    expect(second.cssClass).toBe('small-9 cell');
    expect(secondElement.className).not.toContain('small-11');

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });

  test('restores the neighbor size when a column reaches 12 and wraps it', () => {
    document.body.innerHTML = `
      <div class="canvas-row" data-row-id="row-1">
        <div class="grid-x">
          <div class="canvas-column small-10" data-column-id="col-1">
            <div class="column-resize-handle right"></div>
          </div>
          <div class="canvas-column small-2" data-column-id="col-2"></div>
        </div>
      </div>
    `;

    const first = {
      id: 'col-1',
      cssClass: 'small-10 cell'
    };
    const second = {
      id: 'col-2',
      cssClass: 'small-2 cell'
    };
    const row = { id: 'row-1', columns: [first, second] };
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateRow: jest.fn()
      }),
      getViewportManager: () => ({
        getCurrentViewport: () => 'small',
        getColumnSize: column => parseInt(column.cssClass.match(/small-(\d+)/)[1], 10)
      }),
      saveToHistory: jest.fn()
    };
    const controller = new CanvasController(editor);
    controller.renderRow = jest.fn();

    const grid = document.querySelector('.grid-x');
    Object.defineProperty(grid, 'offsetWidth', { configurable: true, value: 1200 });
    const firstElement = document.querySelector('[data-column-id="col-1"]');
    const secondElement = document.querySelector('[data-column-id="col-2"]');
    firstElement.getBoundingClientRect = jest.fn(() => ({ top: 0 }));
    secondElement.getBoundingClientRect = jest.fn(() => ({ top: 0 }));

    const handle = firstElement.querySelector('.column-resize-handle');
    controller.setupColumnResize(handle, 'row-1', 'col-1', 'right');
    handle.dispatchEvent(new MouseEvent('mousedown', { clientX: 1000, bubbles: true }));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 1200, bubbles: true }));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 1400, bubbles: true }));

    expect(first.cssClass).toContain('small-12');
    expect(second.cssClass).toContain('small-2');
    expect(firstElement.className).toContain('small-12');
    expect(secondElement.className).toContain('small-2');

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });

  test('opening column properties does not rewrite presentation classes', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1">
        <div data-column-id="col-1"></div>
      </div>
    `;
    const column = {
      id: 'col-1',
      cssClass: 'small-12 medium-9 cell align-center text-center inline-card'
    };
    const row = {
      id: 'row-1',
      cssClass: 'align-center text-center',
      columns: [column]
    };
    const updateColumnClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateColumnClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');
    const canvasColumn = document.querySelector('[data-column-id="col-1"]');
    canvasColumn.scrollIntoView = jest.fn();

    panel.showColumnProperties('row-1', 'col-1');

    expect(updateColumnClass).not.toHaveBeenCalled();
    expect(editor.saveToHistory).not.toHaveBeenCalled();
    expect(column.cssClass).toBe('small-12 medium-9 cell align-center text-center inline-card');
    expect(row.cssClass).toBe('align-center text-center');
    expect(document.getElementById('column-css-custom').value)
      .toBe('cell align-center inline-card');
    expect(document.getElementById('column-alignment').value).toBe('text-center');
  });

  test('column property controls update the layout model', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1">
        <div data-column-id="col-1"></div>
      </div>
    `;
    const column = {
      id: 'col-1',
      cssClass: 'small-12 padding-top-20 callout primary radius align-right text-bold',
      hr: false,
      sticky: false
    };
    const row = { id: 'row-1', columns: [column] };
    const updateColumnClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateColumnClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn(),
      updateSaveIndicator: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');
    document.querySelector('[data-column-id="col-1"]').scrollIntoView = jest.fn();

    panel.showColumnProperties('row-1', 'col-1');

    expect(document.querySelectorAll('#properties-content .property-range')).toHaveLength(5);
    expect(document.querySelector('[data-property-choice="column-alignment"]')).not.toBeNull();
    expect(document.querySelector('[data-property-choice="column-callout"] [data-value="header"]')).not.toBeNull();
    expect(document.querySelector('[data-property-choice="column-callout"] [data-value="platform-bleed-section-content"]')).not.toBeNull();
    expect(document.querySelector('[data-property-choice="column-callout"] [data-value="platform-bleed-section-panel"]')).not.toBeNull();
    expect(document.querySelector('[data-property-choice="column-text"]')).toBeNull();
    expect(document.getElementById('column-callout').value).toBe('callout primary');
    expect(document.getElementById('column-callout-border').value).toBe('radius');
    expect(document.getElementById('column-css-custom').value).toBe('align-right text-bold');
    expect(document.getElementById('column-order-small').value).toBe('');

    const widthSlider = document.getElementById('column-size-small-slider');
    widthSlider.value = '4';
    widthSlider.dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.getElementById('column-size-small').value).toBe('small-4');
    expect(updateColumnClass).toHaveBeenLastCalledWith(
      'row-1',
      'col-1',
      'small-4 padding-top-20 callout primary radius align-right text-bold'
    );

    const noBorder = document.querySelector('[data-property-choice="column-callout-border"] [data-value="no-border"]');
    noBorder.click();

    expect(updateColumnClass).toHaveBeenLastCalledWith(
      'row-1',
      'col-1',
      'small-4 padding-top-20 callout primary no-border align-right text-bold'
    );

    const smallOrder = document.getElementById('column-order-small');
    smallOrder.value = '2';
    smallOrder.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('[data-property-choice="column-alignment"] [data-value="text-right"]').click();

    expect(updateColumnClass).toHaveBeenLastCalledWith(
      'row-1',
      'col-1',
      'small-4 small-order-2 padding-top-20 callout primary no-border text-right align-right text-bold'
    );

    document.querySelector('[data-property-choice="column-callout"] [data-value="platform-bleed-section-panel"]').click();

    expect(updateColumnClass).toHaveBeenLastCalledWith(
      'row-1',
      'col-1',
      'small-4 small-order-2 padding-top-20 platform-bleed-section-panel no-border text-right align-right text-bold'
    );
  });

  test('column properties keep only one size class per breakpoint', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1">
        <div data-column-id="col-1"></div>
      </div>
    `;
    const column = {
      id: 'col-1',
      cssClass: 'small-12 medium-2 medium-5 large-auto large-4 cell',
      hr: false,
      sticky: false
    };
    const row = { id: 'row-1', columns: [column] };
    const updateColumnClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateColumnClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');
    document.querySelector('[data-column-id="col-1"]').scrollIntoView = jest.fn();

    panel.showColumnProperties('row-1', 'col-1');

    expect(updateColumnClass).toHaveBeenCalledWith(
      'row-1',
      'col-1',
      'small-12 medium-2 large-auto cell'
    );
    expect(document.getElementById('column-size-medium').value).toBe('medium-2');
    expect(document.getElementById('column-size-large').value).toBe('large-auto');
    expect(document.getElementById('column-css-custom').value).toBe('cell');

    const custom = document.getElementById('column-css-custom');
    custom.value = 'cell small-3 medium-auto large-6 rounded';
    custom.dispatchEvent(new Event('input', { bubbles: true }));

    expect(updateColumnClass).toHaveBeenLastCalledWith(
      'row-1',
      'col-1',
      'small-12 medium-2 large-auto cell rounded'
    );
  });

  test('opening row properties does not rewrite the layout or history', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1"></div>
    `;
    const row = {
      id: 'row-1',
      cssClass: 'margin-top-20 margin-bottom-10 align-center',
      columns: []
    };
    const updateRowClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateRowClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showRowProperties('row-1');

    expect(updateRowClass).not.toHaveBeenCalled();
    expect(editor.saveToHistory).not.toHaveBeenCalled();
    expect(row.cssClass).toBe('margin-top-20 margin-bottom-10 align-center');
    expect(document.getElementById('row-horizontal-alignment').value).toBe('align-center');
    expect(document.getElementById('row-css-class').value).toBe('');
  });

  test('row appearance controls update managed classes and preserve custom classes', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1"></div>
    `;
    const row = {
      id: 'row-1',
      cssClass: 'margin-top-0 platform-no-margin callout primary radius align-middle custom-row',
      columns: []
    };
    const updateRowClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateRowClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn(),
      updateSaveIndicator: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showRowProperties('row-1');

    expect(document.getElementById('row-margin-top-value').textContent).toBe('0px');
    expect(document.getElementById('row-margin-style').value).toBe('platform-no-margin');
    expect(document.getElementById('row-box-style').value).toBe('callout primary');
    expect(document.getElementById('row-border-style').value).toBe('radius');
    expect(document.getElementById('row-horizontal-alignment').value).toBe('');
    expect(document.getElementById('row-vertical-alignment').value).toBe('align-middle');
    expect(document.getElementById('row-css-class').value).toBe('custom-row');
    expect(document.querySelector('[data-property-choice="row-box-style"] [data-value="callout header"]')).not.toBeNull();

    document.querySelector('[data-property-choice="row-box-style"] [data-value="callout header"]').click();
    document.querySelector('[data-property-choice="row-horizontal-alignment"] [data-value="align-right"]').click();
    document.querySelector('[data-property-choice="row-vertical-alignment"] [data-value="align-bottom"]').click();

    expect(updateRowClass).toHaveBeenLastCalledWith(
      'row-1',
      'margin-top-0 platform-no-margin callout header radius align-right align-bottom custom-row'
    );
  });

  test('row appearance controls manage bleed variations', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1"></div>
    `;
    const row = {
      id: 'row-1',
      cssClass: 'platform-bleed-section primary custom-row',
      columns: []
    };
    const updateRowClass = jest.fn();
    const editor = {
      getLayoutManager: () => ({
        getRow: () => row,
        updateRowClass
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      saveToHistory: jest.fn(),
      updateSaveIndicator: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showRowProperties('row-1');

    expect(document.getElementById('row-box-style').value).toBe('platform-bleed-section primary');
    expect(document.getElementById('row-css-class').value).toBe('custom-row');

    document.querySelector('[data-property-choice="row-box-style"] [data-value="platform-bleed-section secondary"]').click();

    expect(updateRowClass).toHaveBeenLastCalledWith(
      'row-1',
      'platform-bleed-section secondary custom-row'
    );
  });

  test('widget appearance controls update managed classes and preserve custom classes', () => {
    document.body.innerHTML = `
      <div id="properties-content"></div>
      <div data-row-id="row-1">
        <div data-column-id="col-1">
          <div data-widget-id="widget-1"></div>
        </div>
      </div>
    `;
    const widget = {
      id: 'widget-1',
      type: 'content',
      properties: {},
      cssClass: 'callout secondary round text-bold text-center custom-widget'
    };
    const row = { id: 'row-1', columns: [{ id: 'col-1', widgets: [widget] }] };
    const editor = {
      getLayoutManager: () => ({
        getWidget: () => widget,
        getRow: () => row
      }),
      getCanvasController: () => ({
        renderRow: jest.fn()
      }),
      widgetRegistry: new Map([
        ['content', { name: 'Content', properties: {} }]
      ]),
      saveToHistory: jest.fn(),
      updateSaveIndicator: jest.fn()
    };
    const panel = new PropertiesPanel(editor);
    panel.content = document.getElementById('properties-content');

    panel.showWidgetProperties('row-1', 'col-1', 'widget-1');

    expect(document.getElementById('widget-box-style').value).toBe('callout secondary');
    expect(document.getElementById('widget-border-style').value).toBe('round');
    expect(document.querySelector('[data-property-toggle="widget-text-style"] [data-value="text-bold"]').classList.contains('active')).toBe(true);
    expect(document.querySelector('[data-property-toggle="widget-text-style"] [data-value="text-middle"]')).toBeNull();
    expect(document.querySelector('[data-property-choice="widget-box-style"] [data-value="platform-bleed-section-content"]')).not.toBeNull();
    expect(document.querySelector('[data-property-choice="widget-box-style"] [data-value="platform-bleed-section-panel"]')).not.toBeNull();
    expect(document.getElementById('widget-alignment').value).toBe('text-center');
    expect(document.getElementById('widget-css-class').value).toBe('custom-widget');

    document.querySelector('[data-property-choice="widget-box-style"] [data-value="callout primary"]').click();
    document.querySelector('[data-property-choice="widget-box-style"] [data-value="platform-bleed-section-panel"]').click();
    document.querySelector('[data-property-toggle="widget-text-style"] [data-value="text-underline"]').click();
    document.querySelector('[data-property-choice="widget-alignment"] [data-value="text-right"]').click();

    expect(widget.cssClass).toBe('platform-bleed-section-panel round text-bold text-underline text-right custom-widget');
  });

  test('image properties can browse and upload an image', () => {
    const requests = [];
    class MockXMLHttpRequest {
      open(method, url) {
        this.method = method;
        this.url = url;
      }

      send(formData) {
        this.formData = formData;
        requests.push(this);
      }
    }

    const originalXMLHttpRequest = global.XMLHttpRequest;
    const originalJQuery = global.jQuery;
    const foundation = jest.fn();
    global.XMLHttpRequest = MockXMLHttpRequest;
    global.jQuery = jest.fn(() => ({ foundation }));

    try {
      const panel = new PropertiesPanel({
        config: {
          imageUploadUrl: '/image-upload?widget=imageUpload1&token=test-token'
        }
      });
      document.body.innerHTML = `
        <div id="properties-content">
          ${panel.renderPropertyField('image', { type: 'image', label: 'Image', required: true }, '/old.jpg', 'page')}
        </div>
        <div id="imageBrowserReveal"></div>
      `;

      panel.initImageProperties('row-1', 'col-1', 'widget-1', {
        properties: {
          image: { type: 'image' }
        }
      });

      document.getElementById('browse-image-image').click();
      expect(document.getElementById('imageBrowserReveal').dataset.inputId).toBe('prop-image');
      expect(document.getElementById('imageBrowserReveal').dataset.previewId).toBe('image-preview-image');
      expect(foundation).toHaveBeenCalledWith('open');

      const uploadInput = document.getElementById('upload-image-image');
      Object.defineProperty(uploadInput, 'files', {
        configurable: true,
        value: [new File(['image'], 'new.jpg', { type: 'image/jpeg' })]
      });
      uploadInput.dispatchEvent(new Event('change'));

      expect(requests).toHaveLength(1);
      expect(requests[0].method).toBe('POST');
      expect(requests[0].url).toBe('/image-upload?widget=imageUpload1&token=test-token');
      requests[0].status = 200;
      requests[0].responseText = '{"location":"/assets/img/new.jpg"}';
      requests[0].onload();

      expect(document.getElementById('prop-image').value).toBe('/assets/img/new.jpg');
      expect(document.getElementById('image-preview-image').src).toContain('/assets/img/new.jpg');
      expect(document.getElementById('image-status-image').textContent).toBe('Image uploaded');
    } finally {
      global.XMLHttpRequest = originalXMLHttpRequest;
      global.jQuery = originalJQuery;
    }
  });

  test('selects the clicked preview element without following its content action', () => {
    const listeners = {};
    const parent = { postMessage: jest.fn() };
    const bridgeWindow = {
      self: {},
      top: {},
      parent,
      addEventListener: (type, listener) => {
        listeners[type] = listener;
      }
    };

    new Function('window', 'document', iframeBridgeSource)(bridgeWindow, document);
    listeners.message({ data: { type: 'previewHover:enable' } });

    document.body.innerHTML = `
      <section data-row-id="row-1">
        <div data-col-id="col-1-1">
          <div data-widget="widget-1-1-1">
            <a id="widget-link" href="#navigated">Open</a>
          </div>
        </div>
      </section>
    `;

    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    const dispatched = document.getElementById('widget-link').dispatchEvent(clickEvent);
    expect(dispatched).toBe(false);
    expect(parent.postMessage).toHaveBeenCalledWith({
      type: 'previewHover:elementSelected',
      data: expect.objectContaining({
        type: 'widget',
        id: 'widget-1-1-1',
        rowId: 'row-1',
        columnId: 'col-1-1'
      })
    }, '*');

    listeners.message({ data: { type: 'previewHover:disable' } });
  });

  test.each([
    ['successful publish', true, false],
    ['partial publish', true, true],
    ['failed publish', false, true]
  ])('refreshes preview only after a %s', (name, layoutSuccess, infoFailed) => {
    const saveBtn = document.createElement('button');
    const editor = Object.create(PageEditor.prototype);
    editor.elements = { saveBtn };
    editor.hideLoadingIndicator = jest.fn();
    editor.updateSaveIndicator = jest.fn();
    editor.showSaveToast = jest.fn();
    const refreshPreview = jest.fn();
    window.refreshPreview = refreshPreview;

    editor.processSaveResults({
      layout: { needed: true, success: layoutSuccess, error: layoutSuccess ? null : 'layout failed' },
      info: { needed: infoFailed, success: false, error: 'info failed' },
      css: { needed: false, success: false, error: null }
    }, 'Publish');

    expect(refreshPreview).toHaveBeenCalledTimes(layoutSuccess ? 1 : 0);
    delete window.refreshPreview;
  });
});
