/**
 * Copyright 2026 Matt Rajkowski
 * Licensed under the Apache License, Version 2.0
 */

class InlinePreviewContentEditor {
  constructor() {
    this.session = null;
    this.previewEditorScript = null;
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
    const previewEditor = await this.loadPreviewEditor(iframeDocument);
    if (iframe.contentDocument !== iframeDocument || !widget.isConnected) {
      throw new Error('The page preview changed while the content editor was loading');
    }
    if (this.session) {
      throw new Error('Another content editor is already open');
    }

    const widgetBounds = widget.getBoundingClientRect();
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
    const anchor = iframeDocument.createElement('div');
    anchor.className = 'cms-inline-content-editor-anchor';
    const surface = iframeDocument.createElement('div');
    surface.className = 'cms-inline-content-editor-surface';
    const host = iframeDocument.createElement('div');
    host.id = `cms-inline-content-${Date.now()}`;
    host.className = 'cms-inline-content-editor-host';
    const editorTarget = iframeDocument.createElement('textarea');
    editorTarget.className = 'cms-inline-content-editor-target';
    editorTarget.value = content.html;
    host.appendChild(editorTarget);
    surface.append(host, controls);
    anchor.appendChild(surface);
    widget.appendChild(anchor);
    session.controls = controls;
    session.anchor = anchor;
    session.resize = () => this.sizeEditor(anchor, surface);

    controls.querySelector('[data-action="save"]').addEventListener('click', () => this.save(false));
    controls.querySelector('[data-action="draft"]').addEventListener('click', () => this.save(true));
    const removeDraftButton = controls.querySelector('[data-action="remove-draft"]');
    if (removeDraftButton) {
      removeDraftButton.addEventListener('click', () => this.removeDraft());
    }
    controls.querySelector('[data-action="cancel"]').addEventListener('click', () => this.cancel());

    try {
      const pageEditorConfig = window.pageEditor?.config || {};
      const contextPath = this.getContextPath(pageEditorConfig);
      const pluginUrl = name => `${contextPath}/javascript/tinymce-plugins/${name}/plugin.js`;
      const imageUploadUrl = pageEditorConfig.imageUploadUrl
        || `${contextPath}/image-upload?widget=imageUpload1&token=${encodeURIComponent(window.pageEditor?.token || '')}`;

      iframeDocument.defaultView.addEventListener('resize', session.resize);
      session.resize();
      const editors = await previewEditor.init({
        target: editorTarget,
        inline: false,
        branding: false,
        resize: true,
        height: this.getEditorHeight(widgetBounds, iframeDocument),
        setup: editor => {
          session.editor = editor;
          editor.on('init', () => {
            editor.focus();
          });
        },
        ui_mode: 'split',
        menubar: false,
        document_base_url: hugerte.documentBaseURL,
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
        contextmenu: 'notesContext link',
        contextmenu_never_use_native: true,
        plugins: 'advlist autolink lists link image visualblocks code media table wordcount fontawesome contentblock versionhistory cards notes panels templates imageversion',
        toolbar: 'blocks | link image table fontawesome | bold italic backcolor | alignleft aligncenter alignright | bullist numlist | hr removeformat code',
        external_plugins: {
          "contentblock": pluginUrl('contentblock'),
          "fontawesome": pluginUrl('fontawesome'),
          "versionhistory": pluginUrl('versionhistory'),
          "cards": pluginUrl('cards'),
          "notes": pluginUrl('notes'),
          "panels": pluginUrl('panels'),
          "templates": pluginUrl('templates'),
          "imageversion": pluginUrl('imageversion')
        },
        toolbar_mode: 'floating',
        toolbar_location: 'top',
        statusbar: false,
        image_class_list: [
          {title: 'None', value: ''},
          {title: 'Image Left/Wrap Text Right', value: 'image-left'},
          {title: 'Image Right/Wrap Text left', value: 'image-right'},
          {title: 'Image Center On Line', value: 'image-center'}
        ],
        link_class_list: [
          {title: 'None', value: ''},
          {title: 'Button', value: 'button'},
          {title: 'Button Primary', value: 'button primary'},
          {title: 'Button Primary Radius', value: 'button primary radius'},
          {title: 'Button Primary Round', value: 'button primary round'},
          {title: 'Button Secondary', value: 'button secondary'},
          {title: 'Button Secondary Radius', value: 'button secondary radius'},
          {title: 'Button Secondary Round', value: 'button secondary round'},
          {title: 'Button Box', value: 'button box'},
          {title: 'Button Box Radius', value: 'button box radius'},
          {title: 'Button Box Round', value: 'button box round'},
          {title: 'Call to Action', value: 'button call-to-action'}
        ],
        extended_valid_elements: 'span[*]',
        file_picker_types: 'file image media',
        // link_default_target: '_blank',
        file_picker_callback: (callback, value, meta) => {
          this.openFileBrowser(session.editor || previewEditor.activeEditor, value, meta.filetype, callback, contextPath);
        },
        images_upload_handler: (blobInfo, progress) => {
          const editor = session.editor || previewEditor.activeEditor;
          const imageVersionPlugin = editor?.plugins?.imageversion;
          if (!imageVersionPlugin) {
            return Promise.reject(new Error('The image version editor plugin is not loaded'));
          }
          return imageVersionPlugin.uploadImageFromEditor(blobInfo, progress);
        },
        image_version_upload_url: imageUploadUrl,
        automatic_uploads: true
        // paste_word_valid_elements: "p,a,b,strong,i,em,h1,h2,h3,h4,h5,ol,ul,li"
        // paste_retain_style_properties: "color"
        // paste_as_text: true
      });

      if (!session.editor && editors && editors.length) {
        session.editor = editors[0];
      }
    } catch (error) {
      this.cancel();
      throw error;
    }
  }

  getEditorHeight(widgetBounds, doc) {
    const toolbarHeight = 70;
    const viewportHeight = doc.documentElement.clientHeight || doc.defaultView?.innerHeight || 0;
    const visibleHeight = Math.max(
      0,
      Math.min(widgetBounds.bottom, viewportHeight) - Math.max(widgetBounds.top, 0)
    );
    return Math.max(
      180,
      Math.min(Math.ceil(widgetBounds.height) + toolbarHeight, Math.ceil(visibleHeight) + toolbarHeight)
    );
  }

  sizeEditor(anchor, surface) {
    const gutter = 12;
    const viewportWidth = anchor.ownerDocument.documentElement.clientWidth;
    const minWidth = Math.min(480, Math.max(0, viewportWidth - 2 * gutter));
    const bounds = anchor.getBoundingClientRect();
    if (bounds.width >= minWidth) {
      surface.style.width = '';
      surface.style.left = '';
      return;
    }

    // Keep the wider editor inside the preview even when its widget is near an edge.
    const left = Math.min(Math.max(bounds.left, gutter), viewportWidth - gutter - minWidth);
    surface.style.width = `${minWidth}px`;
    surface.style.left = `${left - bounds.left}px`;
  }

  async loadPreviewEditor(doc) {
    const cached = this.previewEditorScript;
    if (cached && cached.script.ownerDocument === doc && cached.script.isConnected) {
      return cached.ready;
    }

    if (typeof hugerte === 'undefined') {
      throw new Error('The content editor is not loaded');
    }

    // HugeRTE positions overlays relative to the window where its script runs.
    const script = doc.createElement('script');
    script.src = `${hugerte.baseURL}/hugerte${hugerte.suffix}.js`;
    const ready = new Promise((resolve, reject) => {
      script.onload = () => {
        const editor = doc.defaultView?.hugerte;
        if (typeof editor?.init === 'function') {
          resolve(editor);
        } else {
          script.remove();
          reject(new Error('The content editor did not initialize in the page preview'));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Failed to load the content editor in the page preview'));
      };
    });
    this.previewEditorScript = { script, ready };
    doc.head.appendChild(script);
    return ready;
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

  getContextPath(pageEditorConfig) {
    if (pageEditorConfig.contextPath) {
      return pageEditorConfig.contextPath.replace(/\/$/, '');
    }

    const imageUploadUrl = pageEditorConfig.imageUploadUrl;
    if (imageUploadUrl) {
      const uploadPath = new URL(imageUploadUrl, window.location.href).pathname;
      const endpointIndex = uploadPath.indexOf('/image-upload');
      if (endpointIndex !== -1) {
        return uploadPath.substring(0, endpointIndex);
      }
    }
    return '';
  }

  openFileBrowser(editor, value, type, callback, contextPath) {
    if (!editor?.windowManager || typeof editor.windowManager.openUrl !== 'function') {
      throw new Error('The content editor browser is not available');
    }

    let cmsType = 'image';
    if (type === 'media') {
      cmsType = 'video';
    } else if (type === 'file') {
      cmsType = 'file';
    }

    const instanceApi = editor.windowManager.openUrl({
      title: 'Browser',
      url: `${contextPath}/${cmsType}-browser`,
      width: 850,
      height: 650,
      onMessage: (dialogApi, details) => {
        callback(details.content);
        instanceApi.close();
      }
    });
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
      .cms-inline-content-editor-anchor { width: 100%; }
      .cms-inline-content-editor-surface { position: relative; z-index: 1; }
      .cms-inline-content-editor-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px;
        border-radius: 4px;
        background: #fff;
        color: #222;
      }
      .cms-inline-content-editor-controls > div { display: flex; flex-wrap: wrap; gap: 6px; }
      .cms-inline-content-editor-controls .button { margin: 0; }
      .cms-inline-content-editor-status { flex: 1; text-align: right; color: #666; font-size: 12px; }
      .cms-inline-content-editor-status:empty { display: none; }
      .cms-inline-content-editor-host {
        position: relative;
        width: 100%;
        background: #fff;
      }
      .cms-inline-content-editor-host > .tox-hugerte { width: 100% !important; }
      .cms-inline-content-editor-host > .tox-hugerte .tox-edit-area::before { border: 0; }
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

    try {
      const imageVersionPlugin = session.editor.plugins?.imageversion;
      if (imageVersionPlugin?.hasPendingUploads?.()) {
        await imageVersionPlugin.flushPendingUploads(!isDraft);
      }

      const params = new FormData();
      params.append('uniqueId', session.uniqueId);
      params.append('content', session.editor.getContent());
      params.append('token', window.pageEditor?.token || document.querySelector('#editor-form input[name="token"]')?.value || '');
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
      const imageVersionPlugin = session.editor.plugins?.imageversion;
      if (imageVersionPlugin?.hasPendingUploads?.()) {
        imageVersionPlugin.flushPendingUploads(false);
      }
      session.editor.remove();
    }
    if (session.controls) {
      if (session.controls._styleElement) {
        session.controls._styleElement.remove();
      }
      session.controls.remove();
    }
    if (session.anchor) {
      session.anchor.ownerDocument.defaultView?.removeEventListener('resize', session.resize);
      session.anchor.remove();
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
