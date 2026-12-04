/**
 * Canvas Controller
 * Controls canvas interactions and rendering
 * 
 * @author matt rajkowski
 * @created 10/16/25 12:00 PM
 */

class CanvasController {
  constructor(editor) {
    this.editor = editor;
    this.canvas = null;
    this.selectedElement = null;
    this.selectedContext = null; // { type, rowId, columnId, widgetId }
    this.selectionControlsVisible = true;
  }
  
  /**
   * Initialize canvas controller
   */
  init() {
    this.canvas = document.getElementById('editor-canvas');
    this.addViewportIndicator();
    this.setupViewportChangeListener();
    this.canvas.addEventListener('scroll', () => this.scheduleControlsPosition(), { passive: true });
    window.addEventListener('resize', () => this.scheduleControlsPosition());
    this.canvas.addEventListener('click', (event) => {
      if (!event.target.closest('.control-menu')) {
        this.canvas.querySelectorAll('.control-menu[open]').forEach(menu => menu.removeAttribute('open'));
      }
    });
    console.log('Canvas Controller initialized');
  }

  scheduleControlsPosition() {
    if (!this.selectedElement) {
      return;
    }
    const scheduleFrame = globalThis.requestAnimationFrame || ((callback) => setTimeout(callback, 0));
    const cancelFrame = globalThis.cancelAnimationFrame || clearTimeout;
    if (this.controlsPositionFrame) {
      cancelFrame(this.controlsPositionFrame);
    }
    this.controlsPositionFrame = scheduleFrame(() => {
      this.controlsPositionFrame = null;
      this.positionSelectedControls();
      this.positionOpenControlMenus();
    });
  }

  positionOpenControlMenus() {
    if (!this.canvas) {
      return;
    }
    this.canvas.querySelectorAll('.control-menu[open]').forEach(menu => this.positionControlMenu(menu));
  }

  positionControlMenu(menu) {
    const summary = menu.querySelector(':scope > summary');
    const popover = menu.querySelector(':scope > .control-menu-popover');
    if (!summary || !popover) {
      return;
    }

    popover.style.left = '0';
    popover.style.right = 'auto';
    popover.style.top = '0';

    const summaryRect = summary.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const gutter = 8;
    const offset = 7;

    let left = summaryRect.left;
    left = Math.max(gutter, Math.min(left, viewportWidth - popoverRect.width - gutter));

    let top = summaryRect.bottom + offset;
    if (top + popoverRect.height > viewportHeight - gutter) {
      top = Math.max(gutter, summaryRect.top - popoverRect.height - offset);
    }

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  setupControlMenu(menu) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) {
        return;
      }
      this.canvas.querySelectorAll('.control-menu[open]').forEach(openMenu => {
        if (openMenu !== menu) {
          openMenu.removeAttribute('open');
        }
      });
      this.positionControlMenu(menu);
    });
  }

  positionSelectedControls() {
    if (!this.canvas || !this.selectedElement) {
      return;
    }

    const controls = this.selectedElement.querySelector(':scope > .element-controls');
    if (!controls) {
      return;
    }

    controls.classList.remove('is-compact');
    controls.style.left = '';
    controls.style.right = '';

    const canvasRect = this.canvas.getBoundingClientRect();
    const elementRect = this.selectedElement.getBoundingClientRect();
    let controlsRect = controls.getBoundingClientRect();
    const canvasLeft = canvasRect.left + 8;
    const canvasRight = canvasRect.right - 8;

    if (controlsRect.width > elementRect.width - 20) {
      controls.classList.add('is-compact');
      controlsRect = controls.getBoundingClientRect();
    }

    if (!controlsRect.width || canvasRight <= canvasLeft) {
      return;
    }

    const maxLeft = Math.max(canvasLeft, canvasRight - controlsRect.width);
    const controlsLeft = Math.min(Math.max(controlsRect.left, canvasLeft), maxLeft);
    controls.style.left = `${controlsLeft - elementRect.left}px`;
    controls.style.right = 'auto';
  }

  /**
   * Add viewport indicator to canvas
   */
  addViewportIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'viewport-indicator';
    indicator.id = 'viewport-indicator';
    this.canvas.appendChild(indicator);
    this.updateViewportIndicator();
  }

  /**
   * Update viewport indicator text
   */
  updateViewportIndicator() {
    const indicator = document.getElementById('viewport-indicator');
    if (indicator) {
      const currentViewport = this.editor.getViewportManager().getCurrentViewport();
      const config = this.editor.getViewportManager().getViewportConfig(currentViewport);
      indicator.textContent = config.name + ' View';
    }
  }

  /**
   * Setup listener for viewport changes
   */
  setupViewportChangeListener() {
    document.addEventListener('viewportChanged', (e) => {
      this.updateViewportIndicator();
      
      // Re-render the layout to apply viewport-specific column classes
      const structure = this.editor.getLayoutManager().getStructure();
      this.renderLayout(structure);

      // Restore selection after re-render to keep layout selection persistent
      this.restoreSelection({ updateProperties: true, syncPreview: true });
      
      console.log('Canvas updated for viewport change:', e.detail.current);
    });
  }
  
  /**
   * Render entire layout
   */
  renderLayout(structure) {
    // Clear canvas
    this.canvas.innerHTML = '';
    
    if (!structure || !structure.rows || structure.rows.length === 0) {
      this.renderEmptyCanvas();
      return;
    }
    
    // Render each row
    for (const row of structure.rows) {
      this.renderRow(row.id, row);
    }
  }
  
  /**
   * Render empty canvas placeholder
   */
  renderEmptyCanvas() {
    this.canvas.innerHTML = `
      <div class="empty-canvas" style="cursor: pointer;">
        <i class="fa-solid fa-plus-circle fa-3x margin-bottom-10"></i>
        <h5>Start Building Your Page</h5>
        <p>Click to begin or drag widgets from the palette</p>
      </div>
    `;
    this.canvas.querySelector('.empty-canvas').addEventListener('click', () => {
      this.editor.addRow();
    });
  }
  
  /**
   * Render a row
   */
  renderRow(rowId, row) {
    // Find existing row element or create new one
    let rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
    
    if (!rowElement) {
      rowElement = document.createElement('div');
      rowElement.className = 'canvas-row';
      rowElement.setAttribute('data-row-id', rowId);
      this.canvas.appendChild(rowElement);
    } else {
      rowElement.innerHTML = '';
    }
    
    // Replace presentation classes so removing a property is reflected immediately.
    rowElement.className = 'canvas-row' + (row.cssClass ? ' ' + row.cssClass : '');
    
    // Make the row draggable
    rowElement.draggable = true;
    this.editor.dragDropManager.registerDraggable(rowElement, 'row', { rowId: rowId });

    // Add row controls
    const controls = this.createRowControls(rowId);
    rowElement.appendChild(controls);
    
    // Create grid container
    const gridContainer = document.createElement('div');
    gridContainer.className = 'grid-x grid-margin-x';
    
    // Render columns
    for (const column of row.columns) {
      const columnElement = this.renderColumn(rowId, column);
      gridContainer.appendChild(columnElement);
    }
    
    rowElement.appendChild(gridContainer);
    this.renderLastRowAddButton();
    
    // Make row clickable for selection
    rowElement.addEventListener('click', (e) => {
      if (e.target === rowElement || e.target === gridContainer) {
        this.selectElement(rowElement, { type: 'row', rowId });
      }
    });
  }

  /**
   * Keep an add-row shortcut directly below the last row.
   */
  renderLastRowAddButton() {
    this.canvas.querySelectorAll('.canvas-add-row-button').forEach(button => button.remove());

    const structure = this.editor.getLayoutManager().getStructure();
    const rows = structure && structure.rows ? structure.rows : [];
    const lastRow = rows[rows.length - 1];
    const lastRowElement = lastRow ? this.canvas.querySelector(`[data-row-id="${lastRow.id}"]`) : null;
    if (!lastRowElement) {
      return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'canvas-add-row-button';
    button.dataset.addRowAfter = lastRow.id;
    button.innerHTML = '<i class="fa fa-plus" aria-hidden="true"></i>';
    button.title = 'Add another row';
    button.setAttribute('aria-label', 'Add another row');
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.editor.addRow();
    });
    lastRowElement.insertAdjacentElement('afterend', button);
  }
  
  /**
   * Create row controls
   */
  createRowControls(rowId) {
    const controls = document.createElement('div');
    controls.className = 'element-controls row-controls';
    controls.setAttribute('aria-label', 'Section controls');

    const actions = document.createElement('div');
    actions.className = 'element-toolbar-set';

    const context = document.createElement('span');
    context.className = 'control-context';
    context.innerHTML = '<i class="fa fa-layer-group" aria-hidden="true"></i><span>Section</span>';

    const rows = this.editor.getLayoutManager().getStructure().rows;
    const rowIndex = rows.findIndex(row => row.id === rowId);
    const moveMenu = this.createToolbarMoveMenu('section', [
      { icon: 'fa-arrow-up', label: 'Move up', disabled: rowIndex <= 0, action: () => this.moveRowUp(rowId) },
      { icon: 'fa-arrow-down', label: 'Move down', disabled: rowIndex === -1 || rowIndex >= rows.length - 1, action: () => this.moveRowDown(rowId) }
    ]);

    const addMenu = this.createToolbarAddMenu('section', [
      { icon: 'fa-arrow-up', label: 'Section before', action: () => this.addRowRelative(rowId, 'before') },
      { icon: 'fa-arrow-down', label: 'Section after', action: () => this.addRowRelative(rowId, 'after') }
    ]);

    // Settings button
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'control-btn has-label';
    settingsBtn.innerHTML = '<i class="fa fa-sliders" aria-hidden="true"></i><span>Settings</span>';
    settingsBtn.title = 'Row Settings';
    settingsBtn.setAttribute('aria-label', 'Open section settings');
    settingsBtn.onclick = (e) => {
      e.stopPropagation();
      this.showRowSettings(rowId);
    };

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'control-btn danger';
    deleteBtn.innerHTML = '<i class="fa fa-trash" aria-hidden="true"></i>';
    deleteBtn.title = 'Delete Row';
    deleteBtn.setAttribute('aria-label', 'Delete section');
    deleteBtn.onclick = (e) => {
      console.log('Row delete button clicked');
      e.stopPropagation();
      this.deleteRow(rowId);
    };

    const grip = this.createToolbarGrip('section');
    actions.append(context, moveMenu, addMenu, settingsBtn, deleteBtn, grip);
    controls.appendChild(actions);

    return controls;
  }

  /**
   * Render a column
   */
  renderColumn(rowId, column) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return null;
    
    const columnElement = document.createElement('div');
    columnElement.className = 'canvas-column cell ' + column.cssClass;
    columnElement.setAttribute('data-column-id', column.id);
    columnElement.setAttribute('data-row-id', rowId);
    
    // Create content wrapper for proper spacing
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'column-content';
    contentWrapper.style.cssText = 'padding: 10px; min-height: 40px;';
    
    // Add column controls to content wrapper
    const controls = this.createColumnControls(rowId, column.id, columnElement);
    
    // Add resize handles to the column element (outside content wrapper)
    const leftResizeHandle = document.createElement('div');
    leftResizeHandle.className = 'column-resize-handle left';
    leftResizeHandle.setAttribute('data-column-id', column.id);
    leftResizeHandle.setAttribute('data-side', 'left');
    
    const rightResizeHandle = document.createElement('div');
    rightResizeHandle.className = 'column-resize-handle right';
    rightResizeHandle.setAttribute('data-column-id', column.id);
    rightResizeHandle.setAttribute('data-side', 'right');
    
    // Set up resize handlers
    this.setupColumnResize(leftResizeHandle, rowId, column.id, 'left');
    this.setupColumnResize(rightResizeHandle, rowId, column.id, 'right');
    
    contentWrapper.appendChild(leftResizeHandle);
    contentWrapper.appendChild(rightResizeHandle);
    columnElement.appendChild(controls);
    columnElement.appendChild(contentWrapper);

    
    // Make it a drop zone for widgets
    const dropZoneId = this.editor.dragDropManager.registerDropZone(columnElement, {
      accept: ['widget'],
      onDrop: (e, type, data) => {
        this.editor.dragDropManager.handleColumnDrop(columnElement, rowId, column.id);
      }
    });
    
    // Render widgets in content wrapper
    let emptyMsg = null;
    if (column.widgets && column.widgets.length > 0) {
      for (const widget of column.widgets) {
        const widgetElement = this.renderWidget(rowId, column.id, widget);
        contentWrapper.appendChild(widgetElement);
      }
    } else {
      emptyMsg = document.createElement('button');
      emptyMsg.type = 'button';
      emptyMsg.className = 'empty-column-widget-button';
      emptyMsg.innerHTML = `
        <span class="empty-column-icon"><i class="fa fa-plus" aria-hidden="true"></i></span>
        <span><strong>Add a widget</strong><small>Drop a widget here or choose from the library</small></span>
      `;
      emptyMsg.setAttribute('aria-label', 'Choose a widget for this column');
      emptyMsg.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showWidgetChooser(rowId, column.id, emptyMsg);
      });
      contentWrapper.appendChild(emptyMsg);
    }
    
    // Make column clickable for selection
    columnElement.addEventListener('click', (e) => {
      if (e.target === columnElement || e.target === contentWrapper || (emptyMsg && e.target === emptyMsg)) {
        this.selectElement(columnElement, { type: 'column', rowId, columnId: column.id });
      }
    });
    
    return columnElement;
  }
  
  /**
   * Create column controls
   */
  createColumnControls(rowId, columnId, columnElement) {
    const controls = document.createElement('div');
    controls.className = 'element-controls column-controls';
    controls.setAttribute('aria-label', 'Column controls');

    const parents = document.createElement('div');
    parents.className = 'element-toolbar-set element-toolbar-parents';
    const actions = document.createElement('div');
    actions.className = 'element-toolbar-set';

    const context = document.createElement('span');
    context.className = 'control-context';
    context.innerHTML = '<i class="fa fa-table-columns" aria-hidden="true"></i><span>Column</span>';

    const selectRowBtn = document.createElement('button');
    selectRowBtn.type = 'button';
    selectRowBtn.className = 'control-btn has-label';
    selectRowBtn.innerHTML = '<i class="fa fa-layer-group" aria-hidden="true"></i><span>Section</span>';
    selectRowBtn.title = 'Select Section';
    selectRowBtn.setAttribute('aria-label', 'Select parent section');
    selectRowBtn.onclick = (e) => {
      e.stopPropagation();
      const rowElement = this.canvas.querySelector(`[data-row-id="${rowId}"]`);
      this.selectElement(rowElement, { type: 'row', rowId });
    };

    const addMenu = document.createElement('details');
    addMenu.className = 'control-menu';
    const addSummary = document.createElement('summary');
    addSummary.className = 'control-btn has-label';
    addSummary.innerHTML = '<i class="fa fa-plus" aria-hidden="true"></i><span>Add</span><i class="fa fa-caret-down control-caret" aria-hidden="true"></i>';
    addSummary.title = 'Add a column';
    addSummary.addEventListener('click', (e) => e.stopPropagation());
    const addOptions = document.createElement('div');
    addOptions.className = 'control-menu-popover';
    addOptions.setAttribute('role', 'menu');

    const addBeforeBtn = this.createControlMenuItem('fa-arrow-left', 'Column before', () => {
      this.addColumnBefore(rowId, columnId);
    });
    const addAfterBtn = this.createControlMenuItem('fa-arrow-right', 'Column after', () => {
      this.addColumnAfter(rowId, columnId);
    });
    addOptions.append(addBeforeBtn, addAfterBtn);
    addMenu.append(addSummary, addOptions);
    this.setupControlMenu(addMenu);

    const moveMenu = document.createElement('details');
    moveMenu.className = 'control-menu';
    const moveSummary = document.createElement('summary');
    moveSummary.className = 'control-btn has-label';
    moveSummary.innerHTML = '<i class="fa fa-arrows-left-right" aria-hidden="true"></i><span>Move</span><i class="fa fa-caret-down control-caret" aria-hidden="true"></i>';
    moveSummary.title = 'Move column';
    moveSummary.addEventListener('click', (e) => e.stopPropagation());
    const moveOptions = document.createElement('div');
    moveOptions.className = 'control-menu-popover';
    moveOptions.setAttribute('role', 'menu');

    const columnIndex = this.editor.getLayoutManager().getRow(rowId)?.columns.findIndex(column => column.id === columnId) ?? -1;
    const columnCount = this.editor.getLayoutManager().getRow(rowId)?.columns.length ?? 0;
    const moveLeftBtn = this.createControlMenuItem('fa-arrow-left', 'Move left', () => {
      this.moveColumnLeft(rowId, columnId);
    }, columnIndex <= 0);
    const moveRightBtn = this.createControlMenuItem('fa-arrow-right', 'Move right', () => {
      this.moveColumnRight(rowId, columnId);
    }, columnIndex === -1 || columnIndex >= columnCount - 1);
    moveOptions.append(moveLeftBtn, moveRightBtn);
    moveMenu.append(moveSummary, moveOptions);
    this.setupControlMenu(moveMenu);
    this.setMoveMenuEnabledState(moveMenu);

    // Settings button
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'control-btn has-label';
    settingsBtn.innerHTML = '<i class="fa fa-sliders" aria-hidden="true"></i><span>Settings</span>';
    settingsBtn.title = 'Column Settings';
    settingsBtn.setAttribute('aria-label', 'Open column settings');
    settingsBtn.onclick = (e) => {
      e.stopPropagation();
      this.selectElement(columnElement, { type: 'column', rowId, columnId: columnId });
    };
    
    // Delete Column button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'control-btn danger';
    deleteBtn.innerHTML = '<i class="fa fa-trash" aria-hidden="true"></i>';
    deleteBtn.title = 'Delete Column';
    deleteBtn.setAttribute('aria-label', 'Delete column');
    deleteBtn.onclick = (e) => {
      console.log('Column delete button clicked');
      e.stopPropagation();
      this.deleteColumn(rowId, columnId);
    };

    parents.appendChild(selectRowBtn);
    actions.append(context, moveMenu, addMenu, settingsBtn, deleteBtn);
    controls.append(parents, actions);
    
    return controls;
  }

  createToolbarMoveMenu(subject, options) {
    const moveMenu = document.createElement('details');
    moveMenu.className = 'control-menu';
    const moveSummary = document.createElement('summary');
    moveSummary.className = 'control-btn has-label';
    moveSummary.innerHTML = '<i class="fa fa-arrows-up-down" aria-hidden="true"></i><span>Move</span><i class="fa fa-caret-down control-caret" aria-hidden="true"></i>';
    moveSummary.title = `Move ${subject}`;
    moveSummary.addEventListener('click', (event) => event.stopPropagation());
    const moveOptions = document.createElement('div');
    moveOptions.className = 'control-menu-popover';
    moveOptions.setAttribute('role', 'menu');
    options.forEach(option => moveOptions.appendChild(this.createControlMenuItem(option.icon, option.label, option.action, option.disabled)));
    moveMenu.append(moveSummary, moveOptions);
    this.setupControlMenu(moveMenu);
    this.setMoveMenuEnabledState(moveMenu);
    return moveMenu;
  }

  setMoveMenuEnabledState(moveMenu) {
    const enabled = Array.from(moveMenu.querySelectorAll('.control-menu-item')).some(button => !button.disabled);
    const summary = moveMenu.querySelector(':scope > summary');
    summary.setAttribute('aria-disabled', String(!enabled));
    summary.classList.toggle('disabled', !enabled);
  }

  createToolbarAddMenu(subject, options) {
    const addMenu = document.createElement('details');
    addMenu.className = 'control-menu';
    const addSummary = document.createElement('summary');
    addSummary.className = 'control-btn has-label';
    addSummary.innerHTML = '<i class="fa fa-plus" aria-hidden="true"></i><span>Add</span><i class="fa fa-caret-down control-caret" aria-hidden="true"></i>';
    addSummary.title = `Add ${subject}`;
    addSummary.addEventListener('click', (event) => event.stopPropagation());
    const addOptions = document.createElement('div');
    addOptions.className = 'control-menu-popover';
    addOptions.setAttribute('role', 'menu');
    options.forEach(option => addOptions.appendChild(this.createControlMenuItem(option.icon, option.label, option.action)));
    addMenu.append(addSummary, addOptions);
    this.setupControlMenu(addMenu);
    return addMenu;
  }

  createToolbarGrip(subject) {
    const grip = document.createElement('span');
    grip.className = 'toolbar-grip';
    grip.title = `Drag ${subject}`;
    grip.setAttribute('aria-hidden', 'true');
    grip.innerHTML = '<i class="fa fa-grip-vertical" aria-hidden="true"></i>';
    return grip;
  }

  createControlMenuItem(icon, label, action, disabled = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'control-menu-item';
    button.setAttribute('role', 'menuitem');
    button.disabled = disabled;
    button.setAttribute('aria-disabled', String(disabled));
    button.innerHTML = `<i class="fa ${icon}" aria-hidden="true"></i><span>${label}</span>`;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (button.disabled) {
        return;
      }
      button.closest('details')?.removeAttribute('open');
      action();
    });
    return button;
  }

  /**
   * Open the same widget library used by the palette for a specific column.
   */
  showWidgetChooser(rowId, columnId, trigger) {
    document.getElementById('widget-chooser-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'widget-chooser-overlay';
    overlay.className = 'widget-chooser-overlay';

    const dialog = document.createElement('section');
    dialog.className = 'widget-chooser-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'widget-chooser-title');

    const header = document.createElement('header');
    header.className = 'widget-chooser-header';
    header.innerHTML = `
      <div class="widget-chooser-heading">
        <span class="widget-chooser-heading-icon"><i class="fa fa-puzzle-piece" aria-hidden="true"></i></span>
        <div><h3 id="widget-chooser-title">Add a widget</h3><p>Choose a component to place in this column.</p></div>
      </div>
      <button type="button" class="widget-chooser-close" aria-label="Close widget library"><i class="fa fa-times" aria-hidden="true"></i></button>
    `;

    const search = document.createElement('div');
    search.className = 'widget-chooser-search';
    search.innerHTML = '<i class="fa fa-search" aria-hidden="true"></i>';
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Search widgets...';
    searchInput.setAttribute('aria-label', 'Search widgets');
    search.appendChild(searchInput);

    const library = document.createElement('div');
    library.className = 'widget-chooser-library';
    for (const category of this.editor.widgetRegistry.getCategories()) {
      const categorySection = document.createElement('section');
      categorySection.className = 'widget-chooser-category';
      const title = document.createElement('h4');
      title.textContent = category;
      const grid = document.createElement('div');
      grid.className = 'widget-chooser-grid';

      this.editor.widgetRegistry.widgets.forEach((definition, widgetType) => {
        if (definition.category !== category) {
          return;
        }
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'widget-chooser-item';
        choice.dataset.searchText = `${definition.name} ${definition.description || ''}`.toLowerCase();

        const icon = document.createElement('span');
        icon.className = 'widget-chooser-item-icon';
        icon.innerHTML = `<i class="fa ${definition.icon || 'fa-puzzle-piece'}" aria-hidden="true"></i>`;
        const copy = document.createElement('span');
        copy.className = 'widget-chooser-item-copy';
        const name = document.createElement('strong');
        name.textContent = definition.name;
        const description = document.createElement('small');
        description.textContent = definition.description || 'Add this widget';
        copy.append(name, description);
        const arrow = document.createElement('i');
        arrow.className = 'fa fa-arrow-right widget-chooser-item-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        choice.append(icon, copy, arrow);
        choice.addEventListener('click', () => this.addWidgetFromChooser(rowId, columnId, widgetType, closeChooser));
        grid.appendChild(choice);
      });

      categorySection.append(title, grid);
      library.appendChild(categorySection);
    }

    const emptySearch = document.createElement('div');
    emptySearch.className = 'widget-chooser-empty';
    emptySearch.hidden = true;
    emptySearch.innerHTML = '<i class="fa fa-search" aria-hidden="true"></i><strong>No widgets found</strong><span>Try a different search term.</span>';

    dialog.append(header, search, library, emptySearch);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    document.body.classList.add('widget-chooser-open');

    const closeChooser = () => {
      document.removeEventListener('keydown', handleKeydown);
      overlay.remove();
      document.body.classList.remove('widget-chooser-open');
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };

    const handleKeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeChooser();
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const focusable = Array.from(dialog.querySelectorAll('button:not([disabled]), input:not([disabled])')).filter(element => element.offsetParent !== null);
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    header.querySelector('.widget-chooser-close').addEventListener('click', closeChooser);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        closeChooser();
      }
    });
    searchInput.addEventListener('input', () => {
      const term = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;
      library.querySelectorAll('.widget-chooser-item').forEach(item => {
        const visible = !term || item.dataset.searchText.includes(term);
        item.hidden = !visible;
        if (visible) {
          visibleCount++;
        }
      });
      library.querySelectorAll('.widget-chooser-category').forEach(section => {
        section.hidden = !Array.from(section.querySelectorAll('.widget-chooser-item')).some(item => !item.hidden);
      });
      emptySearch.hidden = visibleCount > 0;
      library.hidden = visibleCount === 0;
    });
    document.addEventListener('keydown', handleKeydown);
    setTimeout(() => searchInput.focus(), 0);
  }

  addWidgetFromChooser(rowId, columnId, widgetType, closeChooser) {
    const widgetId = this.editor.getLayoutManager().addWidget(rowId, columnId, widgetType);
    closeChooser();
    this.renderLayout(this.editor.getLayoutManager().getStructure());
    const widgetElement = this.canvas.querySelector(`[data-widget-id="${widgetId}"]`);
    if (widgetElement) {
      this.selectElement(widgetElement, { type: 'widget', rowId, columnId, widgetId });
    }
    this.editor.saveToHistory();
  }
  
  /**
   * Setup column resize functionality
   */
  setupColumnResize(handle, rowId, columnId, side) {
    let isResizing = false;
    let startX = 0;
    let startColSize = 0;
    let startAdjSize = 0;
    let originalAdjSize = 0;
    let adjacentColumn = null;
    let lastUpdateX = 0; // Track last update position
    let rowElement = null;
    let gridContainer = null;
    let columnIndex = -1;
    let totalColumns = 0;
    let resizeIndependently = false;
    
    handle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      console.log('Column resize started', { rowId, columnId, side });
      
      isResizing = true;
      startX = e.clientX;
      lastUpdateX = e.clientX; // Initialize last update position
      
      // Find the row element and disable its dragging temporarily
      rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
      if (rowElement) {
        rowElement.draggable = false;
        rowElement.style.pointerEvents = 'none';
        gridContainer = rowElement.querySelector('.grid-x');
      }
      
      if (!gridContainer) {
        console.error('Grid container not found');
        
        // Clean up UI state before returning
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        return;
      }
      
      const row = this.editor.getLayoutManager().getRow(rowId);
      if (!row) {
        console.error('Row not found');
        
        // Clean up UI state before returning
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        return;
      }
      
      columnIndex = row.columns.findIndex(c => c.id === columnId);
      totalColumns = row.columns.length;
      
      if (columnIndex === -1) {
        console.error('Column not found');
        
        // Clean up UI state before returning
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        return;
      }
      
      const column = row.columns[columnIndex];
      
      // Enhanced logic to handle edge cases
      if (totalColumns === 1) {
        // Single column - can't resize
        console.log('Cannot resize single column');
        
        // Clean up UI state before returning
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        return;
      }
      
      // Find adjacent column - enhanced logic for last column
      if (side === 'left' && columnIndex > 0) {
        // Left handle - resize with left neighbor
        adjacentColumn = row.columns[columnIndex - 1];
      } else if (side === 'right' && columnIndex < row.columns.length - 1) {
        // Right handle - resize with right neighbor
        adjacentColumn = row.columns[columnIndex + 1];
      } else if (side === 'right' && columnIndex === row.columns.length - 1) {
        // Special case: right handle on last column - allow minimizing by creating space for a new column
        console.log('Right handle on last column - allowing resize to make room for new column');
        adjacentColumn = null; // We'll handle this case specially
      } else {
        // Edge case: no appropriate neighbor for this handle
        console.log('No appropriate adjacent column for this handle');
        
        // Clean up UI state before returning
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        return;
      }
      
      if (!adjacentColumn && !(side === 'right' && columnIndex === row.columns.length - 1)) {
        console.log('No adjacent column available for resizing');
        isResizing = false;
        return;
      }

      startColSize = this.parseColumnSize(column.cssClass);
      startAdjSize = adjacentColumn ? this.parseColumnSize(adjacentColumn.cssClass) : 0;
      originalAdjSize = startAdjSize;
      resizeIndependently = !adjacentColumn;

      if (adjacentColumn) {
        const columnElement = gridContainer.querySelector(`[data-column-id="${column.id}"]`);
        const adjacentElement = gridContainer.querySelector(`[data-column-id="${adjacentColumn.id}"]`);
        if (columnElement && adjacentElement) {
          const columnRect = columnElement.getBoundingClientRect();
          const adjacentRect = adjacentElement.getBoundingClientRect();
          resizeIndependently = Math.abs(columnRect.top - adjacentRect.top) > 1;
        }
      }
      
      console.log('Resize initialized', { 
        startColSize, 
        startAdjSize, 
        columnIndex, 
        totalColumns, 
        side,
        adjacentColumnId: adjacentColumn ? adjacentColumn.id : 'none (last column resize)',
        rowWidth: gridContainer.offsetWidth 
      });
      
      handle.classList.add('resizing');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', mousemoveHandler);
      document.addEventListener('mouseup', mouseupHandler);
      document.addEventListener('keydown', escapeHandler);
    });
    
    const mousemoveHandler = (e) => {
      if (!isResizing || !gridContainer) return;
      
      // Get the current row data
      const row = this.editor.getLayoutManager().getRow(rowId);
      if (!row) {
        console.error('Row not found during resize');
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      // Calculate pixel difference from last update (not from start)
      const pixelDiff = e.clientX - lastUpdateX;
      
      // Get the actual row width (grid container width)
      const rowWidth = gridContainer.offsetWidth;
      if (rowWidth === 0) {
        console.warn('Row width is 0, cannot resize');
        return;
      }
      
      // Calculate how many grid units this pixel difference represents
      const gridUnitWidth = rowWidth / 12;
      
      // Add sensitivity control - require more pixels per grid unit change
      const sensitivity = 2; // Require 2x the grid unit width to change by 1 unit
      let gridUnitsChange = pixelDiff / (gridUnitWidth * sensitivity);
      
      // Only round when we have a significant change (at least 0.5 units)
      if (Math.abs(gridUnitsChange) < 0.5) {
        return; // Don't update for very small movements
      }
      
      // Round to nearest integer for actual grid changes
      gridUnitsChange = Math.round(gridUnitsChange);
      
      // Skip if no actual change
      if (gridUnitsChange === 0) {
        return;
      }
      
      // Wrapped columns are on separate visual rows, so resizing one must not
      // redistribute width from a column that is no longer beside it.
      if (resizeIndependently || !adjacentColumn) {
        const sizeChange = side === 'right' ? gridUnitsChange : -gridUnitsChange;
        const newColSize = Math.max(1, Math.min(12, startColSize + sizeChange));

        if (newColSize !== startColSize) {
          console.log('Updating independent column size', {
            side,
            pixelDiff,
            gridUnitsChange,
            startColSize,
            newColSize
          });

          this.updateSingleColumnSize(rowId, columnId, newColSize);
          startColSize = newColSize;
          lastUpdateX = e.clientX;
        }
        return;
      }
      
      // Normal case: resize with adjacent column
      let newColSize, newAdjSize;
      
      if (side === 'right') {
        // Right handle: moving right increases column, moving left decreases column
        newColSize = startColSize + gridUnitsChange;
        newAdjSize = startAdjSize - gridUnitsChange;
      } else if (side === 'left') {
        // Left handle: moving right decreases column (expanding left neighbor), moving left increases column
        newColSize = startColSize - gridUnitsChange;
        newAdjSize = startAdjSize + gridUnitsChange;
      }
      
      // A one-unit column can wrap while the resized column grows to 12.
      newColSize = Math.max(1, Math.min(12, newColSize));
      newAdjSize = Math.max(1, Math.min(12, newAdjSize));

      if (newColSize + newAdjSize > 12) {
        newAdjSize = originalAdjSize;
        resizeIndependently = true;
      }
      
      // Only update if sizes actually changed
      if (newColSize !== startColSize || newAdjSize !== startAdjSize) {
        console.log('Updating column sizes', { 
          side,
          pixelDiff, 
          gridUnitsChange, 
          startColSize,
          startAdjSize,
          newColSize, 
          newAdjSize,
          total: newColSize + newAdjSize
        });
        
        // Update the column classes immediately for visual feedback
        this.updateColumnSizes(rowId, columnId, adjacentColumn.id, newColSize, newAdjSize);

        const columnElement = gridContainer.querySelector(`[data-column-id="${columnId}"]`);
        const adjacentElement = gridContainer.querySelector(`[data-column-id="${adjacentColumn.id}"]`);
        if (columnElement && adjacentElement) {
          const columnRect = columnElement.getBoundingClientRect();
          const adjacentRect = adjacentElement.getBoundingClientRect();
          resizeIndependently = Math.abs(columnRect.top - adjacentRect.top) > 1;
        }
        
        // Update start sizes and last update position for next iteration
        startColSize = newColSize;
        startAdjSize = newAdjSize;
        lastUpdateX = e.clientX; // Update the reference point
      }
    };
    
    const mouseupHandler = () => {
      if (isResizing) {
        isResizing = false;
        handle.classList.remove('resizing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Re-enable row dragging
        if (rowElement) {
          rowElement.draggable = true;
          rowElement.style.pointerEvents = '';
        }
        
        // Remove event handlers
        document.removeEventListener('mousemove', mousemoveHandler);
        document.removeEventListener('mouseup', mouseupHandler);
        document.removeEventListener('keydown', escapeHandler);
        
        adjacentColumn = null;
        resizeIndependently = false;
        originalAdjSize = 0;
        rowElement = null;
        gridContainer = null;
        
        // Re-render the row to ensure classes are properly applied
        const row = this.editor.getLayoutManager().getRow(rowId);
        if (row) {
          this.renderRow(rowId, row);
          this.editor.saveToHistory();
        }
      }
    };
    
    // Also add escape key handler to cancel resize
    const escapeHandler = (e) => {
      if (e.key === 'Escape' && isResizing) {
        console.log('Resize cancelled by escape key');
        mouseupHandler(); // Use the same cleanup
      }
    };
  }
  
  /**
   * Update column sizes in the data model
   */
  updateColumnSizes(rowId, columnId, adjacentColumnId, newColSize, newAdjSize) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    const column = row.columns.find(c => c.id === columnId);
    const adjacent = row.columns.find(c => c.id === adjacentColumnId);
    
    if (!column || !adjacent) {
      console.error('Column or adjacent column not found', { columnId, adjacentColumnId });
      return;
    }
    
    console.log('updateColumnSizes called', { newColSize, newAdjSize, currentColClass: column.cssClass, currentAdjClass: adjacent.cssClass });
    
    // Get current viewport from viewport manager
    const currentViewport = this.editor.getViewportManager().getCurrentViewport();
    
    // Simplified class update - just update the current viewport size
    const updateColumnClass = (cssClass, newSize) => {
      const classes = cssClass.split(' ').filter(c => c.trim());
      const otherClasses = [];
      let hasCurrentViewport = false;
      
      // Remove old viewport classes and keep other classes
      classes.forEach(cls => {
        if (cls.match(/^(small|medium|large)-\d+$/)) {
          const [viewport] = cls.split('-');
          if (viewport === currentViewport) {
            hasCurrentViewport = true;
            // Skip this class - we'll add the new size
          } else {
            // Keep other viewport classes
            otherClasses.push(cls);
          }
        } else if (cls !== 'canvas-column') {
          otherClasses.push(cls);
        }
      });
      
      // Add the new size for current viewport
      otherClasses.push(`${currentViewport}-${newSize}`);
      
      return otherClasses.filter(c => c).join(' ');
    };
    
    column.cssClass = updateColumnClass(column.cssClass, newColSize);
    adjacent.cssClass = updateColumnClass(adjacent.cssClass, newAdjSize);
    
    console.log('Updated CSS classes for viewport', currentViewport, { 
      newColClass: column.cssClass, 
      newAdjClass: adjacent.cssClass 
    });
    
    // Update the DOM immediately for visual feedback
    const columnElement = document.querySelector(`[data-column-id="${columnId}"]`);
    const adjacentElement = document.querySelector(`[data-column-id="${adjacentColumnId}"]`);
    
    if (!columnElement || !adjacentElement) {
      console.error('Column elements not found in DOM', { columnElement: !!columnElement, adjacentElement: !!adjacentElement });
      return;
    }
    
    // Update column element classes
    const updateElementClasses = (element, newCssClass, newSize) => {
      if (!element) return;
      
      // Remove current viewport grid classes only
      const classesToRemove = [];
      for (let i = 0; i < element.classList.length; i++) {
        const cls = element.classList[i];
        if (cls.startsWith(`${currentViewport}-`)) {
          classesToRemove.push(cls);
        }
      }
      classesToRemove.forEach(cls => element.classList.remove(cls));
      
      // Add new current viewport class
      element.classList.add(`${currentViewport}-${newSize}`);
    };
    
    console.log('Updating column element', { 
      columnId,
      oldClassName: columnElement.className, 
      newSize: newColSize
    });
    
    updateElementClasses(columnElement, column.cssClass, newColSize);
    
    console.log('Updating adjacent element', { 
      adjacentColumnId,
      oldClassName: adjacentElement.className, 
      newSize: newAdjSize
    });
    
    updateElementClasses(adjacentElement, adjacent.cssClass, newAdjSize);
    
    // Tell the layout manager about the change
    this.editor.getLayoutManager().updateRow(rowId, row);
  }
  
  /**
   * Parse column size from CSS class for current viewport
   */
  parseColumnSize(cssClass) {
    return this.editor.getViewportManager().getColumnSize({ cssClass });
  }

  /**
   * Update a single column size in the data model
   */
  updateSingleColumnSize(rowId, columnId, newSize) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    const column = row.columns.find(c => c.id === columnId);
    
    if (!column) {
      console.error('Column not found', { columnId });
      return;
    }
    
    console.log('updateSingleColumnSize called', { newSize, currentColClass: column.cssClass });
    
    // Get current viewport from viewport manager
    const currentViewport = this.editor.getViewportManager().getCurrentViewport();
    
    // Update column class for current viewport
    const updateColumnClass = (cssClass, newSize) => {
      const classes = cssClass.split(' ').filter(c => c.trim());
      const otherClasses = [];
      
      // Remove old viewport classes and keep other classes
      classes.forEach(cls => {
        if (cls.match(/^(small|medium|large)-\d+$/)) {
          const [viewport] = cls.split('-');
          if (viewport !== currentViewport) {
            // Keep other viewport classes
            otherClasses.push(cls);
          }
          // Skip current viewport class - we'll add the new size
        } else if (cls !== 'canvas-column') {
          otherClasses.push(cls);
        }
      });
      
      // Add the new size for current viewport
      otherClasses.push(`${currentViewport}-${newSize}`);
      
      return otherClasses.filter(c => c).join(' ');
    };
    
    column.cssClass = updateColumnClass(column.cssClass, newSize);
    
    console.log('Updated CSS class for viewport', currentViewport, { 
      newColClass: column.cssClass
    });
    
    // Update the DOM immediately for visual feedback
    const columnElement = document.querySelector(`[data-column-id="${columnId}"]`);
    
    if (!columnElement) {
      console.error('Column element not found in DOM');
      return;
    }
    
    // Update column element classes
    const classesToRemove = [];
    for (let i = 0; i < columnElement.classList.length; i++) {
      const cls = columnElement.classList[i];
      if (cls.startsWith(`${currentViewport}-`)) {
        classesToRemove.push(cls);
      }
    }
    classesToRemove.forEach(cls => columnElement.classList.remove(cls));
    
    // Add new current viewport class
    columnElement.classList.add(`${currentViewport}-${newSize}`);
    
    console.log('Updated single column element', { 
      columnId,
      oldClassName: columnElement.className, 
      newSize: newSize
    });
    
    // Tell the layout manager about the change
    this.editor.getLayoutManager().updateRow(rowId, row);
  }
  
  
  /**
   * Add column before the specified column
   */
  addColumnBefore(rowId, columnId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;
    
    const columnIndex = row.columns.findIndex(c => c.id === columnId);
    if (columnIndex === -1) return;
    
    // Create new column with default size
    const newColumnId = 'col-' + (this.editor.getLayoutManager().nextColumnId++);
    const newColumn = {
      id: newColumnId,
      cssClass: 'small-6 cell',
      widgets: []
    };
    
    row.columns.splice(columnIndex, 0, newColumn);
    
    // Adjust existing column sizes to fit
    this.adjustColumnSizes(row, rowId);
    
    // Re-render
    this.renderRow(rowId, row);
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }
  
  /**
   * Add column after the specified column
   */
  addColumnAfter(rowId, columnId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;
    
    const columnIndex = row.columns.findIndex(c => c.id === columnId);
    if (columnIndex === -1) return;
    
    // Create new column with default size
    const newColumnId = 'col-' + (this.editor.getLayoutManager().nextColumnId++);
    const newColumn = {
      id: newColumnId,
      cssClass: 'small-6 cell',
      widgets: []
    };
    
    row.columns.splice(columnIndex + 1, 0, newColumn);
    
    // Adjust existing column sizes to fit
    this.adjustColumnSizes(row, rowId);
    
    // Re-render
    this.renderRow(rowId, row);
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }
  
  /**
   * Adjust column sizes to fit within 12-column grid
   * Enhanced to use remaining space when available instead of resizing existing columns
   */
  adjustColumnSizes(row, rowId) {
    const numColumns = row.columns.length;
    if (numColumns === 0) return;
    
    // Calculate current total used by existing columns (excluding the last added one)
    let currentTotal = 0;
    let hasNewColumn = false;
    
    // Check if we have a column with default size (likely newly added)
    const defaultSizeColumns = row.columns.filter(col => {
      const size = this.parseColumnSize(col.cssClass);
      return size === 6; // Default size from addColumnBefore/After
    });
    
    // If we have exactly one column with size 6 and others with different sizes,
    // it's likely a newly added column
    if (defaultSizeColumns.length === 1 && numColumns > 1) {
      const newColumn = defaultSizeColumns[0];
      const otherColumns = row.columns.filter(col => col.id !== newColumn.id);
      
      // Calculate space used by existing columns
      let existingTotal = 0;
      otherColumns.forEach(col => {
        existingTotal += this.parseColumnSize(col.cssClass);
      });
      
      // If there's remaining space, use it for the new column
      const remainingSpace = 12 - existingTotal;
      if (remainingSpace > 0 && remainingSpace <= 12) {
        console.log('Using remaining space for new column', {
          existingTotal,
          remainingSpace,
          newColumnId: newColumn.id
        });
        
        // Update the new column to use the remaining space
        this.updateSingleColumnSize(row.id, newColumn.id, remainingSpace);
        return; // Don't resize existing columns
      }
    }
    
    // Fallback to original behavior if no remaining space or other conditions not met
    console.log('No remaining space available, resizing all columns proportionally');
    
    // Calculate base size per column
    const baseSize = Math.floor(12 / numColumns);
    const remainder = 12 % numColumns;
    
    row.columns.forEach((col, index) => {
      const size = baseSize + (index < remainder ? 1 : 0);
      
      // Parse existing classes to preserve non-size classes and inheritance pattern
      const classes = col.cssClass.split(' ').filter(c => c.trim());
      const viewportSizes = {};
      const otherClasses = [];
      
      classes.forEach(cls => {
        if (cls.match(/^(small|medium|large)-\d+$/)) {
          const [viewport, sizeStr] = cls.split('-');
          viewportSizes[viewport] = parseInt(sizeStr, 10);
        } else if (cls !== 'cell') {
          otherClasses.push(cls);
        }
      });
      
      // Update all existing viewport sizes proportionally
      const oldSmallSize = viewportSizes.small || 12;
      const ratio = size / oldSmallSize;
      
      Object.keys(viewportSizes).forEach(viewport => {
        const newSize = Math.round(viewportSizes[viewport] * ratio);
        viewportSizes[viewport] = Math.max(1, Math.min(12, newSize));
      });
      
      // Always ensure we have at least a small size
      if (!viewportSizes.small) {
        viewportSizes.small = size;
      }
      
      // Build class string following Foundation inheritance pattern
      const sizeClasses = [];
      
      // Always include small (base size)
      sizeClasses.push(`small-${viewportSizes.small}`);
      
      // Only include medium if different from small
      if (viewportSizes.medium && viewportSizes.medium !== viewportSizes.small) {
        sizeClasses.push(`medium-${viewportSizes.medium}`);
      }
      
      // Only include large if different from inherited value
      const inheritedLargeSize = viewportSizes.medium || viewportSizes.small;
      if (viewportSizes.large && viewportSizes.large !== inheritedLargeSize) {
        sizeClasses.push(`large-${viewportSizes.large}`);
      }
      
      col.cssClass = [...sizeClasses, ...otherClasses, 'cell'].filter(c => c).join(' ');
    });
  }
  
  /**
   * Move column left
   */
  moveColumnLeft(rowId, columnId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;
    
    const columnIndex = row.columns.findIndex(c => c.id === columnId);
    if (columnIndex <= 0) return; // Can't move left if already first
    
    // Swap with previous column
    [row.columns[columnIndex - 1], row.columns[columnIndex]] = [row.columns[columnIndex], row.columns[columnIndex - 1]];
    
    // Re-render
    this.renderRow(rowId, row);
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }
  
  /**
   * Move column right
   */
  moveColumnRight(rowId, columnId) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) return;
    
    const columnIndex = row.columns.findIndex(c => c.id === columnId);
    if (columnIndex === -1 || columnIndex >= row.columns.length - 1) return; // Can't move right if already last
    
    // Swap with next column
    [row.columns[columnIndex], row.columns[columnIndex + 1]] = [row.columns[columnIndex + 1], row.columns[columnIndex]];
    
    // Re-render
    this.renderRow(rowId, row);
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }

  moveRowUp(rowId) {
    const rows = this.editor.getLayoutManager().getStructure().rows;
    const index = rows.findIndex(row => row.id === rowId);
    if (index <= 0) {
      return;
    }
    [rows[index - 1], rows[index]] = [rows[index], rows[index - 1]];
    this.renderLayout(this.editor.getLayoutManager().getStructure());
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }

  moveRowDown(rowId) {
    const rows = this.editor.getLayoutManager().getStructure().rows;
    const index = rows.findIndex(row => row.id === rowId);
    if (index === -1 || index >= rows.length - 1) {
      return;
    }
    [rows[index], rows[index + 1]] = [rows[index + 1], rows[index]];
    this.renderLayout(this.editor.getLayoutManager().getStructure());
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }

  async addRowRelative(rowId, position) {
    const columnLayout = await this.editor.showColumnLayoutPicker();
    if (!columnLayout) {
      return;
    }

    const rows = this.editor.getLayoutManager().getStructure().rows;
    const currentIndex = rows.findIndex(row => row.id === rowId);
    const targetRowId = position === 'before'
      ? rowId
      : (rows[currentIndex + 1] ? rows[currentIndex + 1].id : null);
    const newRowId = this.editor.getLayoutManager().addRow(columnLayout, targetRowId);
    this.renderLayout(this.editor.getLayoutManager().getStructure());
    const rowElement = this.canvas.querySelector(`[data-row-id="${newRowId}"]`);
    if (rowElement) {
      this.selectElement(rowElement, { type: 'row', rowId: newRowId });
    }
    this.editor.saveToHistory();
  }

  moveWidgetUp(rowId, columnId, widgetId) {
    this.moveWidgetWithinColumn(rowId, columnId, widgetId, -1);
  }

  moveWidgetDown(rowId, columnId, widgetId) {
    this.moveWidgetWithinColumn(rowId, columnId, widgetId, 1);
  }

  moveWidgetWithinColumn(rowId, columnId, widgetId, offset) {
    const row = this.editor.getLayoutManager().getRow(rowId);
    const column = row && row.columns.find(item => item.id === columnId);
    if (!column) {
      return;
    }
    const index = column.widgets.findIndex(widget => widget.id === widgetId);
    const targetIndex = index + offset;
    if (index === -1 || targetIndex < 0 || targetIndex >= column.widgets.length) {
      return;
    }
    [column.widgets[index], column.widgets[targetIndex]] = [column.widgets[targetIndex], column.widgets[index]];
    this.renderRow(rowId, row);
    this.restoreSelection({ updateProperties: false, syncPreview: false });
    this.editor.saveToHistory();
  }
  
  /**
   * Delete a column
   */
  async deleteColumn(rowId, columnId) {
    console.log('deleteColumn called with rowId:', rowId, 'columnId:', columnId);
    const row = this.editor.getLayoutManager().getRow(rowId);
    if (!row) {
      console.log('Row not found');
      return;
    }
    
    if (row.columns.length <= 1) {
      this.editor.showAlertDialog('Cannot delete the last column in a row. Delete the row instead.');
      return;
    }
    
    const confirmed = await this.editor.showConfirmDialog('Are you sure you want to delete this column? All widgets in it will be removed.');
    if (confirmed) {
      console.log('User confirmed column deletion');
      const columnIndex = row.columns.findIndex(c => c.id === columnId);
      if (columnIndex !== -1) {
        row.columns.splice(columnIndex, 1);
        console.log('Column removed from row data');
        
        // Adjust remaining column sizes
        this.adjustColumnSizes(row, rowId);
        
        // Re-render
        this.renderRow(rowId, row);
        this.editor.saveToHistory();
        
        // Clear selection
        this.selectedElement = null;
        this.selectedContext = null;
        this.editor.getPropertiesPanel().clear();
        console.log('Column deletion completed');
      } else {
        console.log('Column not found in row');
      }
    } else {
      console.log('User cancelled column deletion');
    }
  }
  
  /**
   * Render a widget
   */
  renderWidget(rowId, columnId, widget) {
    const widgetElement = document.createElement('div');
    widgetElement.className = 'canvas-widget';
    widgetElement.setAttribute('data-widget-id', widget.id);

    // Make the widget draggable
    widgetElement.draggable = true;
    this.editor.dragDropManager.registerDraggable(widgetElement, 'widget', {
      type: widget.type,
      widgetId: widget.id,
      sourceRowId: rowId,
      sourceColumnId: columnId
    });
    
    // Get widget definition from registry
    const definition = this.editor.widgetRegistry.get(widget.type);
    const widgetName = definition ? definition.name : widget.type;
    const widgetIcon = definition ? definition.icon : 'fa-cube';
    
    // Ensure default properties are set before rendering preview
    if (!widget.properties || Object.keys(widget.properties).length === 0) {
      const defaultProps = this.editor.getLayoutManager().getDefaultProperties(widget.type);
      widget.properties = defaultProps;
      console.log('Applied default properties to widget:', widget.id, widget.properties);
    } else {
      console.log('Widget already has properties:', widget.id, widget.properties);
    }
    
    // Create widget preview after defaults are set
    const preview = this.renderWidgetPreview(widget);
    console.log('Preview for widget', widget.id, ':', preview);
    widgetElement.innerHTML = `
      <div style="display:flex;align-items:center;margin-bottom:10px;">
        <i class="fa ${widgetIcon}" style="margin-right:8px;color:#007bff;"></i>
        <strong>${widgetName}</strong>
      </div>
      ${preview}
    `;
    
    // Add widget controls
    const controls = this.createWidgetControls(rowId, columnId, widget.id, widgetName, widgetIcon);
    widgetElement.appendChild(controls);
    
    // Make widget clickable for selection
    widgetElement.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectElement(widgetElement, { type: 'widget', rowId, columnId, widgetId: widget.id });
    });
    
    return widgetElement;
  }
  
  /**
   * Render widget preview
   */
  renderWidgetPreview(widget) {
    const props = widget.properties;
    
    if (!props || Object.keys(props).length === 0) {
      console.log("No properties found for widget:", widget.id);
      return '<div style="font-size:12px;color:#999;">Widget configuration</div>';
    }
    
    const previewValue = this.getPreviewValue(props);
    if (previewValue) {
      console.log("Preview value for widget", widget.id, ":", previewValue);
      return `<div style="font-size:12px;color: var(--editor-text-muted);">${previewValue}</div>`;
    }
    console.log("No preview value could be determined for widget:", widget.id);
    return '<div style="font-size:12px;color:#999;">Widget configuration</div>';
  }
  
  /**
   * Get the display value for widget preview
   */
  getPreviewValue(props) {
    // Check for priority properties first
    const priorityKeys = ['uniqueId', 'name', 'title', 'heading', 'text', 'label'];
    for (const key of priorityKeys) {
      if (props[key]) {
        const value = (key === 'label' && props.value) ? props[key] + ': ' + props.value : props[key];
        console.log(`Found preview value in "${key}":`, value);
        return value;
      }
    }
    
    // Check for any property key containing 'UniqueId'
    const uniqueIdKey = Object.keys(props).find(key => key.includes('UniqueId') && props[key]);
    if (uniqueIdKey) {
      console.log(`Found preview value in "${uniqueIdKey}":`, props[uniqueIdKey]);
      return props[uniqueIdKey];
    }
    
    // Return the first non-empty string property value
    const firstString = Object.values(props).find(value => typeof value === 'string' && value.trim());
    if (firstString) {
      console.log('Found preview value from first string property:', firstString);
    } else {
      console.log('No preview value found in properties:', Object.keys(props));
    }
    return firstString || null;
  }
  
  /**
   * Create widget controls
   */
  createWidgetControls(rowId, columnId, widgetId, widgetName, widgetIcon) {
    const controls = document.createElement('div');
    controls.className = 'element-controls widget-controls';
    controls.setAttribute('aria-label', 'Widget controls');

    const parents = document.createElement('div');
    parents.className = 'element-toolbar-set element-toolbar-parents';
    const actions = document.createElement('div');
    actions.className = 'element-toolbar-set';

    const widget = this.editor.getLayoutManager().getWidget(rowId, columnId, widgetId);
    const definition = widget ? this.editor.widgetRegistry.get(widget.type) : null;
    const displayName = widgetName || (definition && definition.name) || (widget && widget.type) || 'Widget';
    const displayIcon = widgetIcon || (definition && definition.icon) || 'fa-puzzle-piece';
    const context = document.createElement('span');
    context.className = 'control-context';
    const contextIcon = document.createElement('i');
    contextIcon.className = `fa ${displayIcon}`;
    contextIcon.setAttribute('aria-hidden', 'true');
    const contextLabel = document.createElement('span');
    contextLabel.textContent = displayName;
    context.append(contextIcon, contextLabel);

    const selectRowBtn = document.createElement('button');
    selectRowBtn.type = 'button';
    selectRowBtn.className = 'control-btn has-label';
    selectRowBtn.innerHTML = '<i class="fa fa-layer-group" aria-hidden="true"></i><span>Section</span>';
    selectRowBtn.title = 'Select Section';
    selectRowBtn.setAttribute('aria-label', 'Select parent section');
    selectRowBtn.onclick = (event) => {
      event.stopPropagation();
      const rowElement = this.canvas.querySelector(`[data-row-id="${rowId}"]`);
      this.selectElement(rowElement, { type: 'row', rowId });
    };

    const selectColumnBtn = document.createElement('button');
    selectColumnBtn.type = 'button';
    selectColumnBtn.className = 'control-btn has-label';
    selectColumnBtn.innerHTML = '<i class="fa fa-table-columns" aria-hidden="true"></i><span>Column</span>';
    selectColumnBtn.title = 'Select Column';
    selectColumnBtn.setAttribute('aria-label', 'Select parent column');
    selectColumnBtn.onclick = (e) => {
      e.stopPropagation();
      const columnElement = this.canvas.querySelector(`[data-column-id="${columnId}"]`);
      this.selectElement(columnElement, { type: 'column', rowId, columnId });
    };

    const widgets = this.editor.getLayoutManager().getRow(rowId)?.columns.find(column => column.id === columnId)?.widgets || [];
    const widgetIndex = widgets.findIndex(item => item.id === widgetId);
    const moveMenu = this.createToolbarMoveMenu(displayName, [
      { icon: 'fa-arrow-up', label: 'Move up', disabled: widgetIndex <= 0, action: () => this.moveWidgetUp(rowId, columnId, widgetId) },
      { icon: 'fa-arrow-down', label: 'Move down', disabled: widgetIndex === -1 || widgetIndex >= widgets.length - 1, action: () => this.moveWidgetDown(rowId, columnId, widgetId) }
    ]);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'control-btn has-label';
    addBtn.innerHTML = '<i class="fa fa-plus" aria-hidden="true"></i><span>Add</span>';
    addBtn.title = `Add widget after ${displayName}`;
    addBtn.setAttribute('aria-label', 'Add widget');
    addBtn.onclick = (event) => {
      event.stopPropagation();
      this.showWidgetChooser(rowId, columnId, addBtn);
    };
    
    // Edit button
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'control-btn has-label';
    editBtn.innerHTML = '<i class="fa fa-pen" aria-hidden="true"></i><span>Edit</span>';
    editBtn.title = 'Edit Widget';
    editBtn.setAttribute('aria-label', 'Edit widget');
    editBtn.onclick = (e) => {
      e.stopPropagation();
      const element = document.querySelector(`[data-widget-id="${widgetId}"]`);
      this.selectElement(element, { type: 'widget', rowId, columnId, widgetId });
    };
    
    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'control-btn danger';
    deleteBtn.innerHTML = '<i class="fa fa-trash" aria-hidden="true"></i>';
    deleteBtn.title = 'Delete Widget';
    deleteBtn.setAttribute('aria-label', 'Delete widget');
    deleteBtn.onclick = (e) => {
      console.log('Widget delete button clicked');
      e.stopPropagation();
      this.deleteWidget(rowId, columnId, widgetId);
    };

    const grip = this.createToolbarGrip(displayName);
    parents.append(selectRowBtn, selectColumnBtn);
    actions.append(context, moveMenu, addBtn, editBtn, deleteBtn, grip);
    controls.append(parents, actions);
    
    return controls;
  }
  
  /**
   * Select an element
   * @param {Element} element - The DOM element to select
   * @param {Object} context - Context object with type, rowId, columnId, widgetId
   * @param {Object} options - Options object (optional)
   * @param {boolean} options.skipPreviewRefresh - If true, skip refreshing preview (for preview selections)
   * @param {boolean} options.showControls - Whether the selected element's toolbar should be visible
   */
  selectElement(element, context, options) {
    const opts = options || {};

    // Remove previous selection
    if (this.selectedElement) {
      this.selectedElement.classList.remove('selected');
      this.selectedElement.classList.remove('selection-controls-hidden');
    }
    
    // Set new selection
    this.selectedElement = element;
    this.selectedContext = context;
    this.selectionControlsVisible = opts.showControls !== false;
    
    if (element) {
      element.classList.add('selected');
      element.classList.toggle('selection-controls-hidden', !this.selectionControlsVisible);
      if (this.selectionControlsVisible) {
        this.scheduleControlsPosition();
      }
      
      // Update properties panel with skip flag if provided
      this.editor.getPropertiesPanel().show(context, opts.skipPreviewRefresh);

      if (!opts.skipPreviewRefresh && typeof globalThis !== 'undefined' && globalThis.previewHoverManager &&
          typeof globalThis.previewHoverManager.selectElementByContext === 'function') {
        globalThis.previewHoverManager.selectElementByContext(context);
      }
    }
  }

  /**
   * Restore selection after layout re-render
   * @param {Object} options
   * @param {boolean} options.updateProperties - Whether to refresh the properties panel
   * @param {boolean} options.syncPreview - Whether to sync selection to preview
   */
  restoreSelection(options) {
    if (!this.selectedContext) {
      return;
    }

    const opts = options || {};
    const { type, rowId, columnId, widgetId } = this.selectedContext;
    let element = null;

    if (type === 'row') {
      element = this.canvas.querySelector(`[data-row-id="${rowId}"]`);
    } else if (type === 'column') {
      element = this.canvas.querySelector(`[data-row-id="${rowId}"] [data-column-id="${columnId}"]`);
    } else if (type === 'widget') {
      element = this.canvas.querySelector(`[data-row-id="${rowId}"] [data-column-id="${columnId}"] [data-widget-id="${widgetId}"]`);
    }

    if (!element) {
      return;
    }

    if (this.selectedElement && this.selectedElement !== element) {
      this.selectedElement.classList.remove('selected');
      this.selectedElement.classList.remove('selection-controls-hidden');
    }

    this.selectedElement = element;
    element.classList.add('selected');
    element.classList.toggle('selection-controls-hidden', !this.selectionControlsVisible);
    if (this.selectionControlsVisible) {
      this.scheduleControlsPosition();
    }

    if (opts.updateProperties !== false) {
      this.editor.getPropertiesPanel().show(this.selectedContext, true);
    }

    if (opts.syncPreview !== false && typeof globalThis !== 'undefined' && globalThis.previewHoverManager &&
        typeof globalThis.previewHoverManager.selectElementByContext === 'function') {
      globalThis.previewHoverManager.selectElementByContext(this.selectedContext);
    }
  }
  
  /**
   * Get selected element
   */
  getSelectedElement() {
    return this.selectedElement;
  }

  clearSelection() {
    if (this.selectedElement) {
      this.selectedElement.classList.remove('selected');
      this.selectedElement.classList.remove('selection-controls-hidden');
      const controls = this.selectedElement.querySelector(':scope > .element-controls');
      if (controls) {
        controls.classList.remove('is-compact');
        controls.style.left = '';
        controls.style.right = '';
      }
    }
    this.selectedElement = null;
    this.selectedContext = null;
    this.selectionControlsVisible = true;
  }
  
  /**
   * Delete selected element
   */
  deleteElement(element) {
    if (!this.selectedContext) return;
    
    const { type, rowId, columnId, widgetId } = this.selectedContext;
    
    if (type === 'row') {
      this.deleteRow(rowId);
    } else if (type === 'widget') {
      this.deleteWidget(rowId, columnId, widgetId);
    }
  }
  
  /**
   * Delete a row
   */
  async deleteRow(rowId) {
    console.log('deleteRow called with rowId:', rowId);
    const confirmed = await this.editor.showConfirmDialog('Are you sure you want to delete this row? All widgets in it will be removed.');
    if (confirmed) {
      console.log('User confirmed deletion, calling removeRow');
      this.editor.getLayoutManager().removeRow(rowId);
      
      // Remove from DOM
      const rowElement = document.querySelector(`[data-row-id="${rowId}"]`);
      if (rowElement) {
        rowElement.remove();
        console.log('Row element removed from DOM');
      } else {
        console.log('Row element not found in DOM');
      }
      const addRowButton = this.canvas.querySelector(`[data-add-row-after="${rowId}"]`);
      if (addRowButton) {
        addRowButton.remove();
      }
      this.renderLastRowAddButton();
      
      // Clear selection
      this.selectedElement = null;
      this.selectedContext = null;
      this.editor.getPropertiesPanel().clear();
      
      // Save to history
      this.editor.saveToHistory();
      
      // Check if canvas is empty
      if (this.editor.getLayoutManager().getStructure().rows.length === 0) {
        this.renderEmptyCanvas();
      }
    } else {
      console.log('User cancelled deletion');
    }
  }
  
  /**
   * Delete a widget
   */
  async deleteWidget(rowId, columnId, widgetId) {
    console.log('deleteWidget called with rowId:', rowId, 'columnId:', columnId, 'widgetId:', widgetId);
    const confirmed = await this.editor.showConfirmDialog('Are you sure you want to delete this widget?');
    if (confirmed) {
      console.log('User confirmed widget deletion');
      this.editor.getLayoutManager().removeWidget(rowId, columnId, widgetId);
      
      // Re-render the row
      const row = this.editor.getLayoutManager().getRow(rowId);
      this.renderRow(rowId, row);
      
      // Clear selection
      this.selectedElement = null;
      this.selectedContext = null;
      this.editor.getPropertiesPanel().clear();
      
      // Save to history
      this.editor.saveToHistory();
      console.log('Widget deletion completed');
    } else {
      console.log('User cancelled widget deletion');
    }
  }
  
  /**
   * Show row settings
   */
  showRowSettings(rowId) {
    const rowElement = this.canvas ? this.canvas.querySelector(`[data-row-id="${rowId}"]`) : null;
    if (rowElement) {
      this.selectElement(rowElement, { type: 'row', rowId });
      return;
    }

    this.editor.getPropertiesPanel().show({
      type: 'row',
      rowId: rowId
    });
  }

}
