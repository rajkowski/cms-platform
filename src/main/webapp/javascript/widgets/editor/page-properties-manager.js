/**
 * Copyright 2026 Matt Rajkowski
 * Licensed under the Apache License, Version 2.0
 */

class PagePropertiesManager {
  constructor(editorBridge) {
    this.editorBridge = editorBridge;
    this.currentLink = null;
  }

  async show(link) {
    this.currentLink = link;
    const container = document.getElementById('properties-content');
    if (!container) return;

    container.innerHTML = '<p class="properties-loading"><i class="fas fa-spinner fa-spin"></i> Loading page properties...</p>';
    try {
      const response = await fetch(`/json/webPageInfo?link=${encodeURIComponent(link)}`, {
        headers: { 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to load page properties');
      }
      if (this.currentLink !== link) return;
      this.render(data);
      return data;
    } catch (error) {
      if (this.currentLink !== link) return;
      container.innerHTML = `<div class="properties-error">${this.escapeHtml(error.message)}</div>`;
      return null;
    }
  }

  render(page) {
    const container = document.getElementById('properties-content');
    if (!container) return;
    const isHome = page.link === '/';
    const frequencyOptions = Object.entries(page.sitemapChangeFrequencyOptions || {}).map(([value, label]) =>
      `<option value="${this.escapeHtmlAttribute(value)}" ${page.sitemapChangeFrequency === value ? 'selected' : ''}>${this.escapeHtml(label)}</option>`).join('');

    container.innerHTML = `
      <form id="hierarchy-page-properties-form" class="hierarchy-page-properties-form">
        <input type="hidden" name="link" value="${this.escapeHtmlAttribute(page.link)}">
        <div class="hierarchy-properties-heading">
          <div>
            <h4>Page Properties</h4>
            <p>ID ${page.id}</p>
          </div>
          <div class="page-badges">${PagePropertiesManager.renderPageBadges(page, true)}</div>
        </div>

        <section class="hierarchy-property-section">
          <h5>Page Details</h5>
          ${this.input('Page link', 'newLink', page.link, 'text', isHome, true)}
          ${this.input('Redirect URL', 'redirectUrl', page.redirectUrl, 'text', false, false, '/another-page')}
          ${this.input('Page title', 'title', page.title)}
          ${this.textarea('Description', 'description', page.description, 'Describe this page...')}
          ${this.input('Keywords', 'keywords', page.keywords, 'text', false, false, 'Comma-separated keywords')}
          ${this.input('Tags', 'tags', (page.tags || []).join(', '), 'text', false, false, 'Comma-separated tags')}
          ${this.input('Social sharing image', 'imageUrl', page.imageUrl, 'text', false, false, '/images/social.jpg')}
        </section>

        <section class="hierarchy-property-section">
          <h5>Visibility</h5>
          ${this.checkbox('Publish page', 'publish', !page.draft)}
          ${this.checkbox('Include in search', 'searchable', page.searchable)}
          ${this.checkbox('Include in sitemap.xml', 'showInSitemap', page.showInSitemap)}
          <label class="navigation-property-label" for="hierarchy-sitemap-priority">Sitemap priority
            <input id="hierarchy-sitemap-priority" class="property-input" type="number" min="0" max="1" step="0.1" name="sitemapPriority" value="${page.sitemapPriority ?? 0}">
          </label>
          <label class="navigation-property-label" for="hierarchy-sitemap-frequency">Change frequency
            <select id="hierarchy-sitemap-frequency" class="property-input" name="sitemapChangeFrequency">
              <option value=""></option>${frequencyOptions}
            </select>
          </label>
        </section>

        ${isHome ? '' : `
          <section class="hierarchy-property-section">
            <h5>Access</h5>
            ${this.choiceInput('Roles', 'roles', page.roles, 'role')}
            ${this.choiceInput('Groups', 'groups', page.groups, 'group')}
          </section>`}

        <button type="submit" class="button small primary expanded"><i class="fas fa-save"></i> Save Page Properties</button>
        ${window.HIERARCHY_EDITOR_OPTIONS?.canDeletePage ? `
          <button type="button" class="button small alert expanded" data-delete-page>
            <i class="fas fa-trash"></i> Delete Page
          </button>` : ''}
      </form>`;

    container.querySelectorAll('[data-choice-browser]').forEach(button => {
      button.addEventListener('click', () => this.openChoiceBrowser(button));
    });
    container.querySelector('form').addEventListener('submit', event => this.save(event));
    container.querySelector('[data-delete-page]')?.addEventListener('click', event => this.deletePage(event, page));
  }

  input(label, name, value, type = 'text', readonly = false, required = false, placeholder = '') {
    const id = `hierarchy-page-${name}`;
    return `<label class="navigation-property-label" for="${id}">${this.escapeHtml(label)}
      <input id="${id}" class="property-input" type="${type}" name="${name}" value="${this.escapeHtmlAttribute(value || '')}" placeholder="${this.escapeHtmlAttribute(placeholder)}" ${readonly ? 'readonly' : ''} ${required ? 'required' : ''}>
    </label>`;
  }

  textarea(label, name, value, placeholder = '') {
    const id = `hierarchy-page-${name}`;
    return `<label class="navigation-property-label" for="${id}">${this.escapeHtml(label)}
      <textarea id="${id}" class="property-input" name="${name}" rows="3" placeholder="${this.escapeHtmlAttribute(placeholder)}">${this.escapeHtml(value || '')}</textarea>
    </label>`;
  }

  checkbox(label, name, checked) {
    const id = `hierarchy-page-${name}`;
    return `<div class="hierarchy-property-check">
      <input id="${id}" type="checkbox" name="${name}" value="true" ${checked ? 'checked' : ''}>
      <label for="${id}">${this.escapeHtml(label)}</label>
    </div>`;
  }

  choiceInput(label, name, selectedValues, type) {
    const values = Array.isArray(selectedValues) ? selectedValues : [];
    const labels = this.optionsFor(type).filter(option => values.includes(option.value)).map(option => option.label);
    return `<div class="navigation-property-picker">
      <span class="navigation-property-label">${this.escapeHtml(label)}</span>
      <input type="hidden" name="${name}" value="${this.escapeHtmlAttribute(values.join(', '))}">
      <div class="navigation-property-picker-summary" data-choice-summary>${labels.length ? this.escapeHtml(labels.join(', ')) : `No ${this.escapeHtml(label.toLowerCase())} selected`}</div>
      <button type="button" class="button tiny secondary no-gap" data-choice-browser data-choice-name="${name}" data-choice-type="${type}">
        <i class="fas fa-list-check"></i> Browse
      </button>
    </div>`;
  }

  openChoiceBrowser(button) {
    const input = button.parentElement.querySelector('input[type="hidden"]');
    const type = button.dataset.choiceType;
    const selected = new Set((input.value || '').split(',').map(value => value.trim()).filter(Boolean));
    this.showChoiceModal(type, selected, values => {
      input.value = values.join(', ');
      const labels = this.optionsFor(type).filter(option => values.includes(option.value)).map(option => option.label);
      button.parentElement.querySelector('[data-choice-summary]').textContent = labels.join(', ') || `No ${button.dataset.choiceName} selected`;
    });
  }

  showChoiceModal(type, selected, callback) {
    document.getElementById('hierarchy-choice-modal')?.remove();
    const options = this.optionsFor(type);
    const title = type === 'role' ? 'Choose Roles' : 'Choose Groups';
    const overlay = document.createElement('div');
    overlay.id = 'hierarchy-choice-modal';
    overlay.className = 'modal-overlay active';
    overlay.innerHTML = `
      <div class="modal-content hierarchy-modal" role="dialog" aria-modal="true" aria-labelledby="hierarchy-choice-title">
        <h4 id="hierarchy-choice-title">${title}</h4>
        <div class="hierarchy-choice-list">
          ${options.map((option, index) => `
            <div class="hierarchy-choice-row">
              <input id="hierarchy-choice-${index}" type="checkbox" value="${this.escapeHtmlAttribute(option.value)}" ${selected.has(option.value) ? 'checked' : ''}>
              <label for="hierarchy-choice-${index}">${this.escapeHtml(option.label)}</label>
            </div>`).join('')}
        </div>
        <div class="hierarchy-modal-actions">
          <button type="button" class="button small secondary" data-cancel>Cancel</button>
          <button type="button" class="button small primary" data-apply>Apply</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', event => {
      if (event.target === overlay || event.target.closest('[data-cancel]')) {
        overlay.remove();
      } else if (event.target.closest('[data-apply]')) {
        callback(Array.from(overlay.querySelectorAll('input:checked')).map(input => input.value));
        overlay.remove();
      }
    });
  }

  optionsFor(type) {
    return type === 'role'
      ? (window.HIERARCHY_EDITOR_OPTIONS?.roles || [])
      : (window.HIERARCHY_EDITOR_OPTIONS?.groups || []);
  }

  async save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const previousLink = form.elements.link.value;
    const values = new FormData(form);
    const payload = new FormData();
    for (const name of ['link', 'newLink', 'redirectUrl', 'title', 'description', 'keywords', 'tags', 'imageUrl', 'sitemapPriority', 'sitemapChangeFrequency', 'roles', 'groups']) {
      payload.append(name, values.get(name) || '');
    }
    for (const name of ['publish', 'searchable', 'showInSitemap']) {
      payload.append(name, form.elements[name]?.checked ? 'true' : 'false');
    }
    payload.append('token', globalThis.getFormToken());

    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch('/json/saveWebPageInfo', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: payload
      });
      const data = await response.json();
      if (!response.ok || data.error || data.success === false) {
        throw new Error(data.error || data.message || 'Failed to save page properties');
      }
      this.currentLink = data.link;
      const page = await this.show(data.link);
      this.editorBridge?.showPagePreview(data.link);
      document.dispatchEvent(new CustomEvent('page-properties-saved', {
        detail: {
          id: page?.id ?? data.id,
          link: data.link,
          previousLink,
          page
        }
      }));
    } catch (error) {
      this.editorBridge?.showError(`Unable to save page properties: ${error.message}`);
    } finally {
      submit.disabled = false;
    }
  }

  async deletePage(event, page) {
    if (!confirm(`Are you sure you want to delete "${page.title || page.link}"? This cannot be undone.`)) {
      return;
    }

    const button = event.currentTarget;
    const payload = new FormData();
    payload.append('id', page.id);
    payload.append('token', globalThis.getFormToken());
    button.disabled = true;

    try {
      const response = await fetch('/json/deleteWebPage', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: payload
      });
      const data = await response.json();
      if (!response.ok || data.error || data.success === false) {
        throw new Error(data.error || data.message || 'Failed to delete page');
      }
      this.currentLink = null;
      document.getElementById('properties-content').innerHTML =
        '<p style="color: var(--editor-text-muted); font-size: 14px;">Select content to view its properties</p>';
      document.dispatchEvent(new CustomEvent('page-deleted', { detail: { id: page.id, link: page.link } }));
    } catch (error) {
      this.editorBridge?.showError(`Unable to delete page: ${error.message}`);
      button.disabled = false;
    }
  }

  static renderPageBadges(page, existingPage = false) {
    if (!page) return '';
    const pageExists = existingPage || page.pageExists !== false;
    const isAnchor = String(page.link || '').startsWith('#');
    if (!pageExists) {
      return isAnchor ? '' : '<span class="page-status-badge status-404">404</span>';
    }
    const isDraft = page.pageDraft ?? page.draft;
    const redirectUrl = page.pageRedirectUrl ?? page.redirectUrl;
    const hasPageXml = page.pageHasPageXml ?? page.hasPageXml;
    const seoIncomplete = page.pageSeoIncomplete ?? page.seoIncomplete;
    let status = 'Live';
    let className = 'status-live';
    if (isDraft) {
      status = 'Draft';
      className = 'status-draft';
    } else if (redirectUrl) {
      status = 'Redirect';
      className = 'status-redirect';
    } else if (hasPageXml === false) {
      status = '404';
      className = 'status-404';
    }
    const isHomePage = (page.link || page.pageLink) === '/';
    const seo = seoIncomplete && !isHomePage ? '<span class="page-status-badge status-seo" title="Page title is missing">SEO: Page Title</span>' : '';
    return `<span class="page-status-badge ${className}">${status}</span>${seo}`;
  }

  escapeHtml(text) {
    const element = document.createElement('div');
    element.textContent = text ?? '';
    return element.innerHTML;
  }

  escapeHtmlAttribute(text) {
    return this.escapeHtml(text).replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }
}
