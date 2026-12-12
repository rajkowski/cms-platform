/**
 * Copyright 2026 Matt Rajkowski
 * Licensed under the Apache License, Version 2.0
 *
 * Patterns Tab Manager
 * Stores reusable editor compositions in the browser and supports JSON import/export.
 *
 * @author matt rajkowski
 */

class PatternsTabManager {
  constructor(editor) {
    this.editor = editor;
    this.storageKey = 'visual-page-editor-patterns-v1';
    this.maxFileSize = 2 * 1024 * 1024;
    this.patterns = this.loadPatterns();
  }

  init() {
    this.elements = {
      saveButton: document.getElementById('save-pattern-btn'),
      uploadButton: document.getElementById('upload-patterns-btn'),
      downloadButton: document.getElementById('download-patterns-btn'),
      fileInput: document.getElementById('patterns-file-input'),
      list: document.getElementById('patterns-list'),
      status: document.getElementById('patterns-status')
    };

    if (!this.elements.list) {
      return;
    }

    this.elements.saveButton.addEventListener('click', () => this.saveSelection());
    this.elements.uploadButton.addEventListener('click', () => this.elements.fileInput.click());
    this.elements.downloadButton.addEventListener('click', () => this.downloadPatterns());
    this.elements.fileInput.addEventListener('change', event => this.uploadPatterns(event));
    this.render();
  }

  loadPatterns() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
      return Array.isArray(saved) ? saved.filter(pattern => this.isValidPattern(pattern)) : [];
    } catch (error) {
      console.warn('Unable to load saved page editor patterns:', error);
      return [];
    }
  }

  persistPatterns() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.patterns));
      return true;
    } catch (error) {
      console.error('Unable to save page editor patterns:', error);
      this.setStatus('Patterns could not be saved in this browser.', true);
      return false;
    }
  }

  saveSelection() {
    const controller = this.editor.getCanvasController();
    const context = controller ? controller.selectedContext : null;
    if (!context) {
      this.setStatus('Select a widget, column, or section in the layout editor first.', true);
      return;
    }

    const pattern = this.createPatternFromContext(context);
    if (!pattern) {
      this.setStatus('The selected element cannot be saved as a pattern.', true);
      return;
    }

    const suggestedName = this.getSuggestedName(pattern);
    const name = window.prompt('Name this pattern', suggestedName);
    if (name === null) {
      return;
    }
    pattern.name = name.trim() || suggestedName;
    pattern.id = `pattern-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    pattern.createdAt = new Date().toISOString();

    this.patterns.unshift(pattern);
    if (this.persistPatterns()) {
      this.render();
      this.setStatus(`Saved "${pattern.name}".`);
    }
  }

  createPatternFromContext(context) {
    const layoutManager = this.editor.getLayoutManager();
    const row = layoutManager.getRow(context.rowId);
    if (!row) {
      return null;
    }

    if (context.type === 'widget' && context.columnId) {
      const widget = layoutManager.getWidget(context.rowId, context.columnId, context.widgetId);
      return widget ? { kind: 'widget', content: this.clone(widget) } : null;
    }

    if (context.type === 'column' && context.columnId) {
      const column = row.columns.find(item => item.id === context.columnId);
      return column ? { kind: 'column', content: this.clone(column) } : null;
    }

    if (context.type === 'row') {
      return { kind: 'section', content: this.clone(row) };
    }

    return null;
  }

  getSuggestedName(pattern) {
    if (pattern.kind === 'widget') {
      const definition = this.editor.widgetRegistry.get(pattern.content.type);
      return definition ? definition.name : 'Widget pattern';
    }
    if (pattern.kind === 'column') {
      return `${pattern.content.widgets.length} widget column`;
    }
    return `${pattern.content.columns.length} column section`;
  }

  render() {
    this.elements.list.replaceChildren();
    this.elements.downloadButton.disabled = this.patterns.length === 0;

    if (this.patterns.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'patterns-empty';
      empty.textContent = 'No saved patterns yet. Select an element in the editor and save it here.';
      this.elements.list.appendChild(empty);
      return;
    }

    this.patterns.forEach(pattern => {
      const item = document.createElement('div');
      item.className = 'pattern-palette-item';
      item.draggable = true;
      item.dataset.patternId = pattern.id;

      const preview = document.createElement('div');
      preview.className = `pattern-preview pattern-preview-${pattern.kind}`;
      preview.setAttribute('aria-hidden', 'true');
      preview.innerHTML = this.buildPatternPreview(pattern);

      const details = document.createElement('div');
      details.className = 'pattern-details';
      const name = document.createElement('strong');
      name.textContent = pattern.name || 'Imported pattern';
      const description = document.createElement('span');
      description.textContent = this.describePattern(pattern);
      details.append(name, description);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'pattern-delete';
      const patternName = pattern.name || 'Imported pattern';
      remove.title = `Delete ${patternName}`;
      remove.setAttribute('aria-label', `Delete ${patternName}`);
      remove.innerHTML = '<i class="fa fa-trash" aria-hidden="true"></i>';
      remove.addEventListener('click', event => {
        event.stopPropagation();
        this.deletePattern(pattern.id);
      });

      item.append(preview, details, remove);
      item.addEventListener('dragstart', event => {
        const manager = this.editor.dragDropManager;
        manager.draggedType = 'pattern';
        manager.draggedData = { pattern };
        manager.draggedElement = null;
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('application/x-cms-editor-pattern', JSON.stringify(pattern));
        event.dataTransfer.setData('text/plain', pattern.name);
        item.style.opacity = '0.5';
      });
      item.addEventListener('dragend', () => {
        item.style.opacity = '1';
        const manager = this.editor.dragDropManager;
        manager.handleDragEnd();
      });
      this.elements.list.appendChild(item);
    });
  }

  buildPatternPreview(pattern) {
    if (pattern.kind === 'widget') {
      const definition = this.editor.widgetRegistry.get(pattern.content.type);
      const icon = definition && definition.icon ? definition.icon : 'fa-puzzle-piece';
      return `<i class="fa ${this.escapeAttribute(icon)}" aria-hidden="true"></i>`;
    }

    const columns = pattern.kind === 'section' ? pattern.content.columns || [] : [pattern.content];
    return columns.map(() => '<span></span>').join('');
  }

  describePattern(pattern) {
    if (pattern.kind === 'widget') {
      const definition = this.editor.widgetRegistry.get(pattern.content.type);
      return definition ? definition.name : pattern.content.type;
    }
    if (pattern.kind === 'column') {
      const count = pattern.content.widgets.length;
      return `${count} widget${count === 1 ? '' : 's'}`;
    }
    const count = pattern.content.columns.length;
    return `Section · ${count} column${count === 1 ? '' : 's'}`;
  }

  deletePattern(patternId) {
    const pattern = this.patterns.find(item => item.id === patternId);
    if (!pattern || !window.confirm(`Delete "${pattern.name || 'Imported pattern'}"?`)) {
      return;
    }
    this.patterns = this.patterns.filter(item => item.id !== patternId);
    if (this.persistPatterns()) {
      this.render();
      this.setStatus(`Deleted "${pattern.name}".`);
    }
  }

  downloadPatterns() {
    if (this.patterns.length === 0) {
      return;
    }
    const payload = JSON.stringify({
      format: 'cms-platform-editor-patterns',
      version: 1,
      patterns: this.patterns
    }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'page-editor-patterns.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    this.setStatus(`Downloaded ${this.patterns.length} pattern${this.patterns.length === 1 ? '' : 's'}.`);
  }

  async uploadPatterns(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    if (file.size > this.maxFileSize) {
      this.setStatus('The pattern file must be smaller than 2 MB.', true);
      return;
    }

    try {
      const payload = JSON.parse(await file.text());
      const imported = Array.isArray(payload) ? payload : payload.patterns;
      if (!Array.isArray(imported)) {
        throw new Error('The file does not contain a patterns array.');
      }

      const validPatterns = imported.filter(pattern => this.isValidPattern(pattern));
      if (validPatterns.length === 0) {
        throw new Error('The file does not contain any valid patterns.');
      }

      const normalized = validPatterns.map(pattern => ({
        ...this.clone(pattern),
        name: typeof pattern.name === 'string' && pattern.name.trim() ? pattern.name.trim() : 'Imported pattern',
        id: `pattern-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        createdAt: new Date().toISOString()
      }));
      this.patterns = [...normalized, ...this.patterns];
      if (this.persistPatterns()) {
        this.render();
        this.setStatus(`Imported ${normalized.length} pattern${normalized.length === 1 ? '' : 's'}.`);
      }
    } catch (error) {
      console.error('Unable to import page editor patterns:', error);
      this.setStatus(error.message || 'Unable to import the pattern file.', true);
    }
  }

  isValidPattern(pattern) {
    if (!pattern || !['widget', 'column', 'section'].includes(pattern.kind) || !pattern.content || typeof pattern.content !== 'object') {
      return false;
    }
    if (pattern.kind === 'widget') {
      return typeof pattern.content.type === 'string';
    }
    if (pattern.kind === 'column') {
      return this.isValidColumn(pattern.content);
    }
    return Array.isArray(pattern.content.columns)
      && pattern.content.columns.length > 0
      && pattern.content.columns.every(column => this.isValidColumn(column));
  }

  isValidColumn(column) {
    return Boolean(column)
      && Array.isArray(column.widgets)
      && column.widgets.every(widget => Boolean(widget) && typeof widget.type === 'string');
  }

  setStatus(message, isError = false) {
    this.elements.status.textContent = message;
    this.elements.status.classList.toggle('error', isError);
  }

  clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  escapeAttribute(value) {
    return String(value).replace(/[^a-z0-9_-]/gi, '');
  }
}
