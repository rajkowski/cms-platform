/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 */

const { readFileSync } = require('fs');
const { join } = require('path');

const editorRoot = join(__dirname, '../../main/webapp');
const canvasSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/canvas-controller.js'), 'utf8');
const CanvasController = new Function(`${canvasSource}\nreturn CanvasController;`)();
const hoverOverlaySource = readFileSync(join(editorRoot, 'javascript/widgets/editor/hover-overlay.js'), 'utf8');
const HoverOverlay = new Function(`${hoverOverlaySource}\nreturn HoverOverlay;`)();
const iframeBridgeSource = readFileSync(join(editorRoot, 'javascript/widgets/editor/iframe-hover-bridge.js'), 'utf8');

describe('Visual page editor selection controls', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('shows canvas controls for selected elements rather than hovered parents', () => {
    const css = readFileSync(join(editorRoot, 'css/visual-page-editor.css'), 'utf8');

    expect(css).toContain('.canvas-widget.selected > .widget-controls');
    expect(css).toContain('.canvas-column.selected > .column-controls');
    expect(css).toContain('.canvas-row.selected > .row-controls');
    expect(css).not.toContain('.canvas-widget:hover .widget-controls');
    expect(css).not.toContain('.canvas-column:hover .column-controls');
    expect(css).not.toContain('.canvas-row:hover .row-controls');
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
});
