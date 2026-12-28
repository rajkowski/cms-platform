/**
 * Copyright 2026 Matt Rajkowski
 * Licensed under the Apache License, Version 2.0
 *
 * Generates page XML and CSS in memory for the visual page editor.
 */
class AIPageTabManager {
  constructor(editor) {
    this.editor = editor;
    this.enabled = Boolean(editor.config.aiPageGenerationEnabled);
    this.generateButton = null;
    this.promptInput = null;
    this.status = null;
  }

  init() {
    this.generateButton = document.getElementById('ai-page-generate-btn');
    this.promptInput = document.getElementById('ai-page-prompt');
    this.status = document.getElementById('ai-page-status');
    if (!this.generateButton || !this.promptInput) {
      return;
    }
    this.generateButton.disabled = !this.enabled;
    this.generateButton.addEventListener('click', () => this.generate());
    this.promptInput.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        this.generate();
      }
    });
  }

  async generate() {
    if (!this.enabled || this.generateButton.disabled) {
      return;
    }
    const prompt = this.promptInput.value.trim();
    if (!prompt) {
      this.setStatus('Describe the page you want to generate.', true);
      this.promptInput.focus();
      return;
    }

    const originalContent = this.generateButton.innerHTML;
    this.generateButton.disabled = true;
    this.generateButton.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Generating...';
    this.setStatus('Generating a preview-only draft...', false);

    try {
      const formData = new FormData();
      formData.append('token', this.editor.config.token);
      formData.append('prompt', prompt);
      formData.append('mode', document.querySelector('input[name="ai-generation-mode"]:checked')?.value || 'mockup');
      formData.append('currentXml', this.editor.getLayoutManager().toXML());
      formData.append('currentCss', this.editor.getCSSTabManager().getCSS());
      formData.append('widgetCatalog', JSON.stringify(this.editor.widgetRegistry.getAICatalog()));

      const response = await fetch('/json/aiPage', {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      });
      const result = await response.json();
      if (!response.ok || result.error) {
        throw new Error(result.error || 'AI page generation failed.');
      }

      this.editor.loadExistingLayout(result.xml);
      this.editor.getCSSTabManager().setCSS(result.css, 'AI draft - not saved');
      this.editor.saveToHistory();
      this.editor.updateSaveIndicator();
      if (typeof window.setPreviewState === 'function') {
        window.setPreviewState('preview', { refresh: true });
      } else if (typeof window.refreshPreview === 'function') {
        window.refreshPreview();
      }
      this.setStatus('Draft generated in memory. Review the preview before publishing.', false);
    } catch (error) {
      console.error('AI page generation failed:', error);
      this.setStatus(error.message || 'AI page generation failed. Please try again.', true);
    } finally {
      this.generateButton.disabled = !this.enabled;
      this.generateButton.innerHTML = originalContent;
    }
  }

  setStatus(message, isError) {
    if (!this.status) {
      return;
    }
    this.status.textContent = message;
    this.status.classList.toggle('error', Boolean(isError));
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIPageTabManager;
}
