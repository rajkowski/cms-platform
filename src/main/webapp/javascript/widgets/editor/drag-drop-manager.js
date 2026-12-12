/**
 * Drag and Drop Manager
 * Handles all drag-and-drop interactions for widgets, rows, and columns
 * 
 * @author matt rajkowski
 * @created 10/16/25 12:00 PM
 */

class DragDropManager {
  constructor(editor) {
    this.editor = editor;
    this.draggedElement = null;
    this.draggedType = null; // 'widget', 'row', 'column'
    this.draggedData = null;
    this.dropZones = new Map();
    this.widgetPlaceholder = null;
    this.rowPlaceholder = null;
    this.draggedItem = null;
  }
  
  /**
   * Initialize drag and drop functionality
   */
  init() {
    this.initPaletteItems();
    this.initCanvasListeners();
    const previewIframe = document.getElementById('preview-iframe');
    if (previewIframe) {
      previewIframe.addEventListener('load', () => this.attachPreviewDropZone(previewIframe));
    }
    this.attachPreviewContainerDropZone();
  }
  
  /**
   * Initialize palette item listeners
   */
  initPaletteItems() {
    const paletteItems = document.querySelectorAll('.widget-palette-item, .layout-palette-item');
    paletteItems.forEach(item => {
      item.addEventListener('dragstart', (e) => this.handleDragStart(e));
      item.addEventListener('dragend', (e) => this.handleDragEnd(e));
    });
  }

  /**
   * Initialize canvas listeners
   */
  initCanvasListeners() {
    console.log('Initializing Drag and Drop Manager...');
    
    // Set up canvas drop zones
    this.setupCanvasDropZones();
  }

  /**
   * Register a draggable element
   */
  registerDraggable(element, type, data) {
    element.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      this.draggedElement = element;
      this.draggedType = type;
      this.draggedData = data;
      
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(data));
      
      // Use a timeout to avoid the element disappearing immediately
      setTimeout(() => {
        element.style.opacity = '0.5';
      }, 0);
      
      console.log('Drag started:', type, data);
    });
    
    element.addEventListener('dragend', (e) => {
      e.stopPropagation();
      element.style.opacity = '1';
      this.draggedElement = null;
      this.draggedType = null;
      this.draggedData = null;
      
      // Clear any lingering drag-over styles
      document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      
      // Remove placeholders
      if (this.widgetPlaceholder) {
        this.widgetPlaceholder.remove();
        this.widgetPlaceholder = null;
      }
      if (this.rowPlaceholder) {
        this.rowPlaceholder.remove();
        this.rowPlaceholder = null;
      }

      console.log('Drag ended');
    });
  }
  
  /**
   * Set up draggable widgets in the palette
   */
  setupPaletteWidgets() {
    // Draggable widgets
    const paletteItems = document.querySelectorAll('.widget-palette-item');
    paletteItems.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        const widgetType = item.getAttribute('data-widget-type');
        this.draggedType = 'widget';
        this.draggedData = { type: widgetType };
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', widgetType);
        item.style.opacity = '0.5';
        console.log('Drag started:', widgetType);
      });
      
      item.addEventListener('dragend', () => {
        item.style.opacity = '1';
        this.draggedType = null;
        this.draggedData = null;
        console.log('Drag ended');
      });
    });

    // Draggable layouts
    const layoutItems = document.querySelectorAll('.layout-palette-item');
    layoutItems.forEach(item => {
      item.addEventListener('dragstart', (e) => {
        const layout = item.getAttribute('data-layout');
        this.draggedType = 'layout';
        this.draggedData = { layout: layout };
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', layout);
        item.style.opacity = '0.5';
        console.log('Drag started: layout', layout);
      });

      item.addEventListener('dragend', () => {
        item.style.opacity = '1';
        this.draggedType = null;
        this.draggedData = null;
        console.log('Drag ended');
      });
    });
  }
  
  /**
   * Set up drop zones in the canvas
   */
  setupCanvasDropZones() {
    const canvas = document.getElementById('editor-canvas');
    
    // Canvas-level drop zone (for rows and widgets)
    this.registerDropZone(canvas, {
      accept: ['widget', 'row', 'layout', 'pattern'],
      onDrop: (e, type, data) => this.handleCanvasDrop(e, type, data)
    });
  }
  
  /**
   * Register a drop zone
   */
  registerDropZone(element, config) {
    const zoneId = this.generateId();
    this.dropZones.set(zoneId, { element, config });
    
    element.setAttribute('data-dropzone-id', zoneId);
    
    let dragEnterCounter = 0;

    // Drag over
    element.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Check if this drop zone accepts the dragged type
      if (this.canAcceptDrop(config, this.draggedType)) {
        e.dataTransfer.dropEffect = 'copy';

        if ((this.draggedType === 'widget' ||
          (this.draggedType === 'pattern' && this.draggedData.pattern.kind === 'widget')) &&
          element.classList.contains('canvas-column')) {
          this.handleWidgetDragOver(e, element);
        } else if ((this.draggedType === 'row' || this.draggedType === 'layout' ||
          (this.draggedType === 'pattern' && this.draggedData.pattern.kind !== 'widget')) && element.id === 'editor-canvas') {
          this.handleRowDragOver(e, element);
        }
      } else {
        e.dataTransfer.dropEffect = 'none';
      }
    });
    
    // Drag enter
    element.addEventListener('dragenter', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (this.canAcceptDrop(config, this.draggedType)) {
        dragEnterCounter++;
        element.classList.add('drag-over');
      }
    });
    
    // Drag leave
    element.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (this.canAcceptDrop(config, this.draggedType)) {
        dragEnterCounter--;
        if (dragEnterCounter === 0) {
          element.classList.remove('drag-over');
          if (this.widgetPlaceholder) {
            this.widgetPlaceholder.remove();
            this.widgetPlaceholder = null;
          }
          if (this.rowPlaceholder) {
            this.rowPlaceholder.remove();
            this.rowPlaceholder = null;
          }
        }
      }
    });
    
    // Drop
    element.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      dragEnterCounter = 0;
      element.classList.remove('drag-over');
      
      if (this.canAcceptDrop(config, this.draggedType)) {
        if (config.onDrop) {
          config.onDrop(e, this.draggedType, this.draggedData);
        }
        // Handle row reordering
        if (this.draggedType === 'row' && config.accept.includes('row')) {
          this.handleRowDrop(e, element);
        }
      }

      // Clean up placeholders
      if (this.widgetPlaceholder) {
        this.widgetPlaceholder.remove();
        this.widgetPlaceholder = null;
      }
      if (this.rowPlaceholder) {
        this.rowPlaceholder.remove();
        this.rowPlaceholder = null;
      }
    });
    
    return zoneId;
  }
  
  /**
   * Unregister a drop zone
   */
  unregisterDropZone(zoneId) {
    this.dropZones.delete(zoneId);
  }
  
  /**
   * Check if a drop zone can accept a dragged element
   */
  canAcceptDrop(config, draggedType) {
    if (!config.accept || config.accept.length === 0) {
      return true;
    }
    return config.accept.includes(draggedType);
  }
  
  /**
   * Handle drop on canvas
   */
  handleCanvasDrop(e, type, data) {
    console.log('Dropped on canvas:', type, data);
    
    if (type === 'layout') {
      const targetRowId = this.rowPlaceholder ? this.rowPlaceholder.nextElementSibling?.getAttribute('data-row-id') : null;
      const columnLayout = this.draggedData.layout.split(',');
      const rowId = this.editor.getLayoutManager().addRow(columnLayout, targetRowId);
      this.commitLayoutChange(null, rowId);

    } else if (type === 'pattern') {
      const targetRowId = this.rowPlaceholder ? this.rowPlaceholder.nextElementSibling?.getAttribute('data-row-id') : null;
      this.insertPattern(data.pattern, targetRowId);

    } else if (type === 'widget') {
      // Create a new row with one column and add the widget
      const columnLayout = ['small-12'];
      const rowId = this.editor.getLayoutManager().addRow(columnLayout);
      const row = this.editor.getLayoutManager().getRow(rowId);
      
      // Add widget to the first column
      const newWidgetId = this.editor.getLayoutManager().addWidget(rowId, row.columns[0].id, this.draggedData.type);
      this.commitLayoutChange(newWidgetId, rowId);
    }
  }
  
  /**
   * Handle drop of a row
   */
  handleRowDrop(e, dropZoneElement) {
    if (!this.draggedElement) return;
    
    const draggedRowId = this.draggedData.rowId;
    const targetRowId = this.rowPlaceholder ? this.rowPlaceholder.nextElementSibling?.getAttribute('data-row-id') : null;

    if (draggedRowId !== targetRowId) {
      this.editor.getLayoutManager().moveRow(draggedRowId, targetRowId);
      this.editor.getCanvasController().renderLayout(this.editor.getLayoutManager().getStructure());
      this.editor.saveToHistory();
    }
  }
  
  /**
   * Find closest row to a vertical position
   */
  findClosestRow(y, canvasElement) {
    const rows = canvasElement.querySelectorAll('.canvas-row');
    let closest = {
      element: null,
      offset: Number.NEGATIVE_INFINITY,
      position: 'after'
    };

    rows.forEach(row => {
      // Skip the currently dragged row
      if (row === this.draggedElement) return;

      const box = row.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;

      if (offset < 0 && offset > closest.offset) {
        closest = { element: row, offset: offset, position: 'before' };
      }
    });

    if (closest.element) {
      return closest;
    }

    // If no row is found to be 'before', find the closest 'after'
    let closestAfter = {
      element: null,
      offset: Number.POSITIVE_INFINITY,
      position: 'after'
    };

    rows.forEach(row => {
      // Skip the currently dragged row
      if (row === this.draggedElement) return;
      
      const box = row.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset > 0 && offset < closestAfter.offset) {
        closestAfter = { element: row, offset: offset, position: 'after' };
      }
    });

    return closestAfter.element ? closestAfter : { element: null, position: 'after' };
  }

  /**
   * Handle drop on a specific column
   */
  handleColumnDrop(columnElement, rowId, columnId, targetWidgetIdOverride) {
    console.log('Dropped on column:', rowId, columnId);

    if (this.draggedType === 'pattern') {
      const pattern = this.draggedData.pattern;
      if (pattern.kind === 'widget') {
        const targetWidgetId = targetWidgetIdOverride !== undefined
          ? targetWidgetIdOverride
          : (this.widgetPlaceholder ? this.widgetPlaceholder.nextElementSibling?.getAttribute('data-widget-id') : null);
        this.insertPatternWidget(rowId, columnId, pattern.content, targetWidgetId);
      } else {
        this.insertPattern(pattern, rowId);
      }
      return;
    }

    if (this.draggedType === 'widget') {
      const targetWidgetId = targetWidgetIdOverride !== undefined
        ? targetWidgetIdOverride
        : (this.widgetPlaceholder ? this.widgetPlaceholder.nextElementSibling?.getAttribute('data-widget-id') : null);
      let newWidgetId = null;

      // If the widget is from the palette, it has a 'type'
      // If it's from the canvas, it has 'widgetId', 'sourceRowId', 'sourceColumnId'
      if (this.draggedData.widgetId) {
        // Moving an existing widget
        this.editor.getLayoutManager().moveWidget(
          this.draggedData.sourceRowId,
          this.draggedData.sourceColumnId,
          this.draggedData.widgetId,
          rowId,
          columnId,
          targetWidgetId
        );
        newWidgetId = this.draggedData.widgetId;
      } else {
        // Adding a new widget from the palette
        newWidgetId = this.editor.getLayoutManager().addWidget(rowId, columnId, this.draggedData.type, targetWidgetId);
      }
      this.commitLayoutChange(newWidgetId, rowId);
    }
  }

  attachPreviewDropZone(iframe) {
    const previewDocument = iframe && (iframe.contentDocument || iframe.contentWindow?.document);
    if (!previewDocument || previewDocument.documentElement?.dataset.editorDropZone === 'true') {
      return;
    }
    previewDocument.documentElement.dataset.editorDropZone = 'true';

    const clearDropHighlights = () => {
      previewDocument.querySelectorAll('.preview-drop-active-row, .preview-drop-active-column')
        .forEach(element => element.classList.remove('preview-drop-active-row', 'preview-drop-active-column'));
    };

    previewDocument.addEventListener('dragover', event => {
      if (!this.draggedType || !['widget', 'layout', 'pattern'].includes(this.draggedType)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'copy';
      clearDropHighlights();

      const target = event.target instanceof iframe.contentWindow.Element ? event.target : null;
      const column = target && target.closest('[data-col-id]');
      const row = target && target.closest('[data-row-id]');
      if (this.draggedType === 'widget' ||
          (this.draggedType === 'pattern' && this.draggedData.pattern.kind === 'widget')) {
        if (column) {
          column.classList.add('preview-drop-active-column');
        }
      } else if (row) {
        row.classList.add('preview-drop-active-row');
      }
    });

    previewDocument.addEventListener('dragleave', event => {
      if (!previewDocument.contains(event.relatedTarget)) {
        clearDropHighlights();
      }
    });

    previewDocument.addEventListener('drop', event => {
      if (!this.draggedType || !['widget', 'layout', 'pattern'].includes(this.draggedType)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      clearDropHighlights();

      const target = event.target instanceof iframe.contentWindow.Element ? event.target : null;
      if (this.draggedType === 'widget' ||
          (this.draggedType === 'pattern' && this.draggedData.pattern.kind === 'widget')) {
        this.dropWidgetIntoPreview(target, event.clientY);
      } else {
        this.dropStructureIntoPreview(target, event.clientY);
      }
    });

    previewDocument.addEventListener('dragend', clearDropHighlights);
  }

  attachPreviewContainerDropZone() {
    const container = document.getElementById('preview-container');
    if (!container) {
      return;
    }

    container.addEventListener('dragover', event => {
      if (!this.draggedType || !['widget', 'layout', 'pattern'].includes(this.draggedType)) {
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      container.classList.add('preview-drop-active');
    });

    container.addEventListener('dragleave', event => {
      if (!container.contains(event.relatedTarget)) {
        container.classList.remove('preview-drop-active');
      }
    });

    container.addEventListener('drop', event => {
      if (!this.draggedType || !['widget', 'layout', 'pattern'].includes(this.draggedType)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      container.classList.remove('preview-drop-active');

      if (this.draggedType === 'widget' ||
          (this.draggedType === 'pattern' && this.draggedData.pattern.kind === 'widget')) {
        this.dropWidgetIntoPreview(null, event.clientY);
      } else {
        this.dropStructureIntoPreview(null, event.clientY);
      }
    });

    container.addEventListener('dragend', () => container.classList.remove('preview-drop-active'));
  }

  dropWidgetIntoPreview(target, clientY) {
    const column = target && target.closest('[data-col-id]');
    const row = target && target.closest('[data-row-id]');
    if (column && row) {
      const rowId = row.getAttribute('data-row-id');
      const columnId = column.getAttribute('data-col-id');
      const targetWidgetId = this.findPreviewTargetWidget(column, clientY);
      this.handleColumnDrop(column, rowId, columnId, targetWidgetId);
      return;
    }

    if (this.draggedType === 'pattern') {
      this.insertPattern(this.draggedData.pattern);
      return;
    }

    const targetRowId = this.findPreviewTargetRow(target, clientY);
    const rowId = this.editor.getLayoutManager().addRow(['small-12'], targetRowId);
    const newRow = this.editor.getLayoutManager().getRow(rowId);
    this.editor.getLayoutManager().addWidget(rowId, newRow.columns[0].id, this.draggedData.type);
    this.commitPreviewInsertion(rowId);
  }

  dropStructureIntoPreview(target, clientY) {
    const targetRowId = this.findPreviewTargetRow(target, clientY);
    if (this.draggedType === 'layout') {
      const rowId = this.editor.getLayoutManager().addRow(this.draggedData.layout.split(','), targetRowId);
      this.commitPreviewInsertion(rowId);
      return;
    }
    this.insertPattern(this.draggedData.pattern, targetRowId);
  }

  findPreviewTargetRow(target, clientY) {
    const row = target && target.closest('[data-row-id]');
    if (!row) {
      return null;
    }
    const rect = row.getBoundingClientRect();
    const rows = Array.from(row.ownerDocument.querySelectorAll('[data-row-id]'));
    if (clientY <= rect.top + (rect.height / 2)) {
      return row.getAttribute('data-row-id');
    }
    const nextRow = rows[rows.indexOf(row) + 1];
    return nextRow ? nextRow.getAttribute('data-row-id') : null;
  }

  findPreviewTargetWidget(column, clientY) {
    const widgets = Array.from(column.querySelectorAll('[data-widget]'));
    for (const widget of widgets) {
      const rect = widget.getBoundingClientRect();
      if (clientY <= rect.top + (rect.height / 2)) {
        return widget.getAttribute('data-widget');
      }
    }
    return null;
  }

  commitPreviewInsertion(rowId) {
    const structure = this.editor.getLayoutManager().getStructure();
    const row = structure.rows.find(item => item.id === rowId);
    const column = row && row.columns[row.columns.length - 1];
    const widget = column && column.widgets[column.widgets.length - 1];
    this.commitLayoutChange(widget ? widget.id : null, rowId);
  }

  commitLayoutChange(widgetId = null, rowId = null) {
    const canvasController = this.editor.getCanvasController();
    canvasController.renderLayout(this.editor.getLayoutManager().getStructure());
    this.editor.saveToHistory();
    this.selectAfterDrop(canvasController, widgetId, rowId);
  }

  selectAfterDrop(canvasController, widgetId = null, rowId = null) {
    const canvas = canvasController.canvas;
    if (!canvas) {
      return;
    }
    const widget = widgetId ? canvas.querySelector(`[data-widget-id="${widgetId}"]`) : null;
    if (widget) {
      const column = widget.closest('[data-column-id]');
      const row = widget.closest('.canvas-row[data-row-id]');
      const context = {
        type: 'widget',
        rowId: row ? row.getAttribute('data-row-id') : null,
        columnId: column ? column.getAttribute('data-column-id') : null,
        widgetId
      };
      canvasController.selectElement(widget, context, { skipPreviewRefresh: true });
      widget.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (rowId) {
      const row = canvas.querySelector(`.canvas-row[data-row-id="${rowId}"]`);
      if (row) {
        canvasController.selectElement(row, { type: 'row', rowId }, { skipPreviewRefresh: true });
        row.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  insertPattern(pattern, targetRowId = null) {
    if (!pattern || !pattern.content) {
      return;
    }

    const layoutManager = this.editor.getLayoutManager();
    let row = null;
    if (pattern.kind === 'widget') {
      const rowNum = layoutManager.nextRowId++;
      const columnNum = layoutManager.nextColumnId++;
      row = {
        id: `row-${rowNum}`,
        num: rowNum,
        cssClass: '',
        columns: [{
          id: `col-${columnNum}`,
          num: columnNum,
          cssClass: 'small-12 cell',
          widgets: [this.clonePatternWidget(pattern.content)]
        }]
      };
    } else if (pattern.kind === 'column') {
      const rowNum = layoutManager.nextRowId++;
      row = {
        id: `row-${rowNum}`,
        num: rowNum,
        cssClass: '',
        columns: [this.clonePatternColumn(pattern.content)]
      };
    } else if (pattern.kind === 'section') {
      row = this.clonePatternRow(pattern.content);
    }

    if (!row) {
      return;
    }

    const targetIndex = targetRowId
      ? layoutManager.structure.rows.findIndex(item => item.id === targetRowId)
      : -1;
    if (targetIndex >= 0) {
      layoutManager.structure.rows.splice(targetIndex, 0, row);
    } else {
      layoutManager.structure.rows.push(row);
    }

    this.commitLayoutChange(null, row.id);
  }

  insertPatternWidget(rowId, columnId, source, targetWidgetId) {
    const layoutManager = this.editor.getLayoutManager();
    const row = layoutManager.getRow(rowId);
    const column = row && row.columns.find(item => item.id === columnId);
    if (!column) {
      return;
    }

    const widget = this.clonePatternWidget(source);
    const targetIndex = targetWidgetId
      ? column.widgets.findIndex(item => item.id === targetWidgetId)
      : -1;
    if (targetIndex >= 0) {
      column.widgets.splice(targetIndex, 0, widget);
    } else {
      column.widgets.push(widget);
    }

    this.commitLayoutChange(widget.id);
  }

  clonePatternRow(source) {
    const layoutManager = this.editor.getLayoutManager();
    const rowNum = layoutManager.nextRowId++;
    const row = this.copyPatternObject(source);
    row.id = `row-${rowNum}`;
    row.num = rowNum;
    row.columns = (source.columns || []).map(column => this.clonePatternColumn(column));
    return row;
  }

  clonePatternColumn(source) {
    const layoutManager = this.editor.getLayoutManager();
    const columnNum = layoutManager.nextColumnId++;
    const column = this.copyPatternObject(source);
    column.id = `col-${columnNum}`;
    column.num = columnNum;
    column.widgets = (source.widgets || []).map(widget => this.clonePatternWidget(widget));
    return column;
  }

  clonePatternWidget(source) {
    const layoutManager = this.editor.getLayoutManager();
    const widgetNum = layoutManager.nextWidgetId++;
    const widget = this.copyPatternObject(source);
    widget.id = `widget-${widgetNum}`;
    widget.num = widgetNum;
    widget.properties = this.copyPatternObject(source.properties || {});
    const definition = this.editor.widgetRegistry.get(widget.type);
    Object.entries(definition?.properties || {}).forEach(([name, property]) => {
      if (property?.type === 'contentUniqueId' && widget.properties[name]) {
        widget.properties[name] = layoutManager.generateUniqueId(widget.type);
      }
    });
    return widget;
  }

  copyPatternObject(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /**
   * Handle row drag over for visual feedback
   */
  handleRowDragOver(e, canvasElement) {
    if (!this.rowPlaceholder) {
      this.rowPlaceholder = document.createElement('div');
      this.rowPlaceholder.className = 'row-drag-placeholder';
    }

    const closestRow = this.findClosestRow(e.clientY, canvasElement);
    if (closestRow.element) {
      if (closestRow.position === 'before') {
        closestRow.element.parentNode.insertBefore(this.rowPlaceholder, closestRow.element);
      } else {
        closestRow.element.parentNode.insertBefore(this.rowPlaceholder, closestRow.element.nextSibling);
      }
    } else {
      canvasElement.appendChild(this.rowPlaceholder);
    }
  }

  /**
   * Find the closest widget to a vertical position within a column
   */
  findClosestWidget(y, columnElement) {
    const widgets = columnElement.querySelectorAll('.canvas-widget');
    let closest = {
      element: null,
      offset: Number.NEGATIVE_INFINITY,
      position: 'after'
    };

    widgets.forEach(widget => {
      // Skip the currently dragged widget
      if (widget === this.draggedElement) return;

      const box = widget.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;

      if (offset < 0 && offset > closest.offset) {
        closest = { element: widget, offset: offset, position: 'before' };
      }
    });

    if (closest.element) {
      return closest;
    }

    // If no widget is found to be 'before', find the closest 'after'
    let closestAfter = {
      element: null,
      offset: Number.POSITIVE_INFINITY,
      position: 'after'
    };

    widgets.forEach(widget => {
      if (widget === this.draggedElement) return;
      
      const box = widget.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset > 0 && offset < closestAfter.offset) {
        closestAfter = { element: widget, offset: offset, position: 'after' };
      }
    });

    return closestAfter.element ? closestAfter : { element: null, position: 'after' };
  }

  /**
   * Handle widget drag over for visual feedback
   */
  handleWidgetDragOver(e, columnElement) {
    if (!this.widgetPlaceholder) {
      this.widgetPlaceholder = document.createElement('div');
      this.widgetPlaceholder.className = 'widget-drag-placeholder';
    }

    const closestWidget = this.findClosestWidget(e.clientY, columnElement);
    if (closestWidget.element) {
      if (closestWidget.position === 'before') {
        closestWidget.element.parentNode.insertBefore(this.widgetPlaceholder, closestWidget.element);
      } else {
        closestWidget.element.parentNode.insertBefore(this.widgetPlaceholder, closestWidget.element.nextSibling);
      }
    } else {
      columnElement.appendChild(this.widgetPlaceholder);
    }
  }

  /**
   * Handle drag start for any draggable item
   */
  handleDragStart(e) {
    const target = e.currentTarget;
    target.style.opacity = '0.5';
    this.draggedItem = target;

    const widgetType = target.getAttribute('data-widget-type');
    const layout = target.getAttribute('data-layout');
    const rowId = target.getAttribute('data-row-id');
    const columnId = target.getAttribute('data-column-id');
    const widgetId = target.getAttribute('data-widget-id');

    if (widgetType) {
      this.draggedType = 'widget';
      this.draggedData = { type: widgetType };
      e.dataTransfer.effectAllowed = 'copy';
    } else if (layout) {
      this.draggedType = 'layout';
      this.draggedData = { layout: layout };
      e.dataTransfer.effectAllowed = 'copy';
    } else if (rowId && !columnId) {
      this.draggedType = 'row';
      this.draggedData = { rowId: rowId };
      e.dataTransfer.effectAllowed = 'move';
      this.draggedElement = target;
    } else if (widgetId) {
      this.draggedType = 'widget';
      this.draggedData = { 
        widgetId: widgetId,
        sourceRowId: rowId,
        sourceColumnId: columnId
      };
      e.dataTransfer.effectAllowed = 'move';
      this.draggedElement = target;
    }
    
    e.dataTransfer.setData('text/plain', JSON.stringify(this.draggedData));
    console.log('Drag started:', this.draggedType, this.draggedData);
  }

  /**
   * Handle drag end for any draggable item
   */
  handleDragEnd(e) {
    if (this.draggedItem) {
      this.draggedItem.style.opacity = '1';
    }
    
    this.draggedItem = null;
    this.draggedType = null;
    this.draggedData = null;
    this.draggedElement = null;

    // Clean up placeholders
    if (this.widgetPlaceholder) {
      this.widgetPlaceholder.remove();
      this.widgetPlaceholder = null;
    }
    if (this.rowPlaceholder) {
      this.rowPlaceholder.remove();
      this.rowPlaceholder = null;
    }

    // Clean up drag-over styles
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

    console.log('Drag ended');
  }

  /**
   * Generate a unique ID
   */
  generateId() {
    return `zone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
