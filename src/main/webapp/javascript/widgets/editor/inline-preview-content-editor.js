/**
 * Copyright 2026 Matt Rajkowski
 * Licensed under the Apache License, Version 2.0
 */

class InlinePreviewContentEditor {
  constructor() {
    this.session = null;
  }

  async open({ uniqueId, widgetId, fallbackHtml = '' }) {
    if (this.session) {
      const discard = window.confirm('You have another content editor open. Discard those unsaved changes and continue?');
      if (!discard) {
        return false;
      }
      this.finish(false, false);
    }

    const iframe = document.getElementById('preview-iframe');
    const iframeDocument = iframe && iframe.contentDocument;
    if (!iframeDocument) {
      throw new Error('The page preview is not ready');
    }

    const widget = iframeDocument.querySelector(`[data-widget="${widgetId}"]`);
    if (!widget) {
      throw new Error('The selected content widget is not available in the preview');
    }

    const content = await this.loadContent(uniqueId, fallbackHtml);
    const session = {
      uniqueId,
      iframe,
      widget,
      hasDraft: content.hasDraft,
      hiddenChildren: Array.from(widget.children).map(element => ({
        element,
        hidden: element.hidden
      })),
      editor: null
    };
    this.session = session;

    if (window.previewHoverManager) {
      if (typeof window.previewHoverManager.clearSelection === 'function') {
        window.previewHoverManager.clearSelection();
      }
      if (typeof window.previewHoverManager.disable === 'function') {
        window.previewHoverManager.disable();
      }
    }

    session.hiddenChildren.forEach(item => {
      item.element.hidden = true;
    });

    const controls = this.createControls();
    const host = iframeDocument.createElement('div');
    host.id = `cms-inline-content-${Date.now()}`;
    host.className = 'cms-inline-content-editor-host';
    const editorTarget = iframeDocument.createElement('textarea');
    editorTarget.className = 'cms-inline-content-editor-target';
    editorTarget.value = content.html;
    host.appendChild(editorTarget);
    widget.appendChild(host);
    widget.appendChild(controls);
    session.controls = controls;
    session.host = host;

    controls.querySelector('[data-action="save"]').addEventListener('click', () => this.save(false));
    controls.querySelector('[data-action="draft"]').addEventListener('click', () => this.save(true));
    const removeDraftButton = controls.querySelector('[data-action="remove-draft"]');
    if (removeDraftButton) {
      removeDraftButton.addEventListener('click', () => this.removeDraft());
    }
    controls.querySelector('[data-action="cancel"]').addEventListener('click', () => this.cancel());

    if (typeof hugerte === 'undefined') {
      this.cancel();
      throw new Error('The content editor is not loaded');
    }

    try {
      const editors = await hugerte.init({
        target: editorTarget,
        inline: false,
        branding: false,
        resize: true,
        height: Math.max(320, Math.min(600, Math.ceil(widget.getBoundingClientRect().height))),
        setup: editor => {
          session.editor = editor;
          editor.on('init', () => {
            editor.focus();
          });
        },
        menubar: false,
        relative_urls: false,
        convert_urls: true,
        convert_unsafe_embeds: true,
        sandbox_iframes: true,
        content_css: Array.from(iframeDocument.querySelectorAll('link[rel="stylesheet"]'))
          .map(link => link.href)
          .filter(Boolean),
        content_style: "body.platform-content { overflow: auto !important; }",
        body_class: 'web-content platform-content',
        noneditable_class: 'mceNonEditable',
        browser_spellcheck: true,
        plugins: 'advlist autolink lists link code',
        contextmenu_never_use_native: true,
        toolbar: 'blocks | bold italic underline | alignleft aligncenter alignright | bullist numlist hr | link | removeformat | undo redo | code',
        toolbar_mode: 'wrap',
        extended_valid_elements: 'span[*]'
      });

      if (!session.editor && editors && editors.length) {
        session.editor = editors[0];
      }
    } catch (error) {
      this.cancel();
      throw error;
    }
  }

  async loadContent(uniqueId, fallbackHtml) {
    const response = await fetch(`/json/content/get?uniqueId=${encodeURIComponent(uniqueId)}`, {
      headers: { 'Accept': 'application/json' }
    });
    const data = await response.json();
    if (data.status === 'ok' && data.data) {
      const hasDraft = Boolean(data.data.draft_content);
      return {
        html: hasDraft ? data.data.draft_content : data.data.content || '',
        hasDraft
      };
    }
    if (data.error === 'Content not found') {
      return {
        html: fallbackHtml,
        hasDraft: false
      };
    }
    throw new Error(data.error || 'Failed to load content');
  }

  createControls() {
    const doc = this.session.widget.ownerDocument;
    const controls = doc.createElement('div');
    controls.className = 'cms-inline-content-editor-controls';
    controls.innerHTML = `
      <strong>Editing ${this.escapeHtml(this.session.uniqueId)}</strong>
      <span class="cms-inline-content-editor-status" aria-live="polite"></span>
      <div>
        <button type="button" class="button tiny success" data-action="save">Save</button>
        <button type="button" class="button tiny secondary" data-action="draft">Save as Draft</button>
        ${this.session.hasDraft ? '<button type="button" class="button tiny warning" data-action="remove-draft">Remove Draft</button>' : ''}
        <button type="button" class="button tiny secondary" data-action="cancel">Cancel</button>
      </div>
    `;

    const style = doc.createElement('style');
    style.textContent = `
      .cms-inline-content-editor-controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: 12px;
        padding: 8px;
        border: 1px solid #1779ba;
        border-radius: 4px;
        background: #fff;
        color: #222;
      }
      .cms-inline-content-editor-controls .button { margin: 0 0 0 6px; }
      .cms-inline-content-editor-status { flex: 1; text-align: right; color: #666; font-size: 12px; }
      .cms-inline-content-editor-host {
        position: relative;
        width: 100%;
        outline: 2px solid #1779ba;
        outline-offset: 2px;
        background: #fff;
      }
      .cms-inline-content-editor-host .tox-tinymce { width: 100% !important; }
    `;
    doc.head.appendChild(style);
    controls._styleElement = style;
    return controls;
  }

  async save(isDraft) {
    const session = this.session;
    if (!session || !session.editor || session.saving) {
      return;
    }

    session.saving = true;
    const buttons = session.controls.querySelectorAll('button');
    buttons.forEach(button => {
      button.disabled = true;
    });
    const status = session.controls.querySelector('.cms-inline-content-editor-status');
    status.textContent = isDraft ? 'Saving draft...' : 'Saving...';

    const params = new FormData();
    params.append('uniqueId', session.uniqueId);
    params.append('content', session.editor.getContent());
    params.append('token', window.pageEditor?.token || document.querySelector('#editor-form input[name="token"]')?.value || '');

    try {
      const response = await fetch(isDraft ? '/json/content/save-draft' : '/json/content/publish', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: params
      });
      const data = await response.json();
      if (data.status !== 'ok') {
        throw new Error(data.error || 'Failed to save content');
      }
      this.finish(true);
    } catch (error) {
      session.saving = false;
      buttons.forEach(button => {
        button.disabled = false;
      });
      status.textContent = error.message;
      console.error('Error saving inline content:', error);
    }
  }

  async removeDraft() {
    const session = this.session;
    if (!session || session.saving) {
      return;
    }

    session.saving = true;
    const buttons = session.controls.querySelectorAll('button');
    buttons.forEach(button => {
      button.disabled = true;
    });
    session.controls.querySelector('.cms-inline-content-editor-status').textContent = 'Removing draft...';

    const params = new FormData();
    params.append('uniqueId', session.uniqueId);
    params.append('removeDraft', 'true');
    params.append('token', window.pageEditor?.token || document.querySelector('#editor-form input[name="token"]')?.value || '');

    try {
      const response = await fetch('/json/content/save-draft', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: params
      });
      const data = await response.json();
      if (data.status !== 'ok') {
        throw new Error(data.error || 'Failed to remove draft');
      }
      this.finish(true);
    } catch (error) {
      session.saving = false;
      buttons.forEach(button => {
        button.disabled = false;
      });
      session.controls.querySelector('.cms-inline-content-editor-status').textContent = error.message;
      console.error('Error removing inline content draft:', error);
    }
  }

  cancel() {
    this.finish(false);
  }

  finish(refreshPreview, reactivatePreview = true) {
    const session = this.session;
    if (!session) {
      return;
    }

    if (session.editor && typeof session.editor.remove === 'function') {
      session.editor.remove();
    }
    if (session.controls) {
      if (session.controls._styleElement) {
        session.controls._styleElement.remove();
      }
      session.controls.remove();
    }
    if (session.host) {
      session.host.remove();
    }
    session.hiddenChildren.forEach(item => {
      if (item.element.isConnected) {
        item.element.hidden = item.hidden;
      }
    });
    this.session = null;

    if (refreshPreview && typeof window.refreshPreview === 'function') {
      window.refreshPreview();
    } else if (reactivatePreview && window.previewHoverManager && typeof window.previewHoverManager.enable === 'function') {
      window.previewHoverManager.enable(true);
    }
  }

  escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }
}

window.inlinePreviewContentEditor = new InlinePreviewContentEditor();
