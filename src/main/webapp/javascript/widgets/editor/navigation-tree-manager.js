/**
 * Navigation Tree Manager
 * Handles site navigation tabs, menu items, drag/drop, properties, and preview.
 *
 * @author matt rajkowski
 * @created 12/20/26 03:00 PM
 */

class NavigationTreeManager {
  constructor(editorBridge, pagePropertiesManager = null) {
    this.editorBridge = editorBridge;
    this.pagePropertiesManager = pagePropertiesManager;
    this.tabs = [];
    this.selected = null;
    this.dragged = null;
    this.dropTarget = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.setupEventListeners();
    this.load();
  }

  activate() {
    this.init();
    this.render();
    this.showHorizontalPreview();
  }

  setupEventListeners() {
    const tree = document.getElementById('navigation-tree');
    tree?.addEventListener('click', (event) => this.handleClick(event));
    tree?.addEventListener('dragstart', (event) => this.handleDragStart(event));
    tree?.addEventListener('dragover', (event) => this.handleDragOver(event));
    tree?.addEventListener('dragleave', (event) => this.handleDragLeave(event));
    tree?.addEventListener('drop', (event) => this.handleDrop(event));
    tree?.addEventListener('dragend', () => this.clearDropState());

    document.getElementById('add-navigation-tab')?.addEventListener('click', () => this.createTab());
    document.getElementById('refresh-navigation')?.addEventListener('click', () => this.load());
    document.getElementById('page-library-explorer')?.addEventListener('drop', (event) => this.handlePagesPanelDrop(event));
    document.addEventListener('page-properties-saved', event => this.updatePage(event.detail));
    document.addEventListener('page-deleted', event => this.updateDeletedPage(event.detail));

    const search = document.getElementById('navigation-search');
    search?.addEventListener('input', () => this.render());
    search?.parentElement.querySelector('.search-reset-btn')?.addEventListener('click', () => {
      search.value = '';
      this.render();
      search.focus();
    });
  }

  updatePage(detail) {
    if (!detail?.page) return;
    this.updatePageRecords(detail.previousLink, record => {
      Object.assign(record, {
        link: detail.page.link,
        pageDraft: Boolean(detail.page.draft),
        pageRedirectUrl: detail.page.redirectUrl || '',
        pageHasPageXml: detail.page.hasPageXml !== false,
        pageSeoIncomplete: Boolean(detail.page.seoIncomplete),
        pageExists: true
      });
    });
  }

  updateDeletedPage(detail) {
    if (!detail?.link) return;
    this.updatePageRecords(detail.link, record => {
      record.pageExists = false;
      record.pageDraft = false;
      record.pageRedirectUrl = '';
      record.pageHasPageXml = false;
      record.pageSeoIncomplete = false;
    });
  }

  updatePageRecords(link, update) {
    if (!link) return;
    this.tabs.forEach(tab => {
      [tab, ...(tab.items || [])].forEach(record => {
        if (record.link !== link) return;
        update(record);
        const node = Array.from(document.querySelectorAll('#navigation-tree .navigation-node'))
          .find(candidate =>
            candidate.dataset.nodeType === (record === tab ? 'tab' : 'item')
            && String(candidate.dataset.nodeId) === String(record.id));
        const row = node?.querySelector(':scope > .navigation-row');
        const linkElement = row?.querySelector('.navigation-link');
        const badges = row?.querySelector('.page-badges');
        if (linkElement) linkElement.textContent = record.link || '';
        if (badges) badges.innerHTML = PagePropertiesManager.renderPageBadges(record);
      });
    });
  }

  async load() {
    try {
      const response = await fetch('/json/sitemap/structure', { headers: { 'Accept': 'application/json' } });
      const data = await response.json();
      if (data.status !== 'ok' || !data.data) {
        throw new Error(data.error || 'Failed to load navigation');
      }
      this.tabs = Array.isArray(data.data.menuTabs) ? data.data.menuTabs : [];
      if (this.selected) {
        this.selected = this.findSelected(this.selected.type, this.selected.id);
      }
      this.render();
      if (this.selected) this.showProperties();
      this.showHorizontalPreview();
    } catch (error) {
      this.showError(error.message);
    }
  }

  findSelected(type, id) {
    for (const tab of this.tabs) {
      if (type === 'tab' && String(tab.id) === String(id)) return { type, id, record: tab };
      for (const item of tab.items || []) {
        if (type === 'item' && String(item.id) === String(id)) return { type, id, record: item, tab };
      }
    }
    return null;
  }

  render() {
    const tree = document.getElementById('navigation-tree');
    if (!tree) return;

    const query = (document.getElementById('navigation-search')?.value || '').trim().toLowerCase();
    const resetButton = document.querySelector('#navigation-search')?.parentElement.querySelector('.search-reset-btn');
    if (resetButton) resetButton.style.display = query ? 'flex' : 'none';

    const visibleTabs = this.tabs.filter(tab => {
      if (!query) return true;
      return [tab.title, tab.link, ...(tab.items || []).flatMap(item => [item.title, item.link])]
        .some(value => String(value || '').toLowerCase().includes(query));
    });

    tree.innerHTML = `${visibleTabs.map(tab => this.renderTab(tab, query)).join('')}${this.renderNewTabDrop()}`;
    if (!visibleTabs.length) {
      tree.innerHTML = `${query ? '<li class="navigation-empty">No navigation entries found.</li>' : ''}${this.renderNewTabDrop()}`;
    }
  }

  renderNewTabDrop() {
    return `<li class="navigation-new-tab-drop" data-node-type="new-tab">
      <i class="fas fa-plus"></i> Drop a page here or click to add a Menu
    </li>`;
  }

  renderTab(tab, query) {
    const selected = this.selected?.type === 'tab' && String(this.selected.id) === String(tab.id);
    const items = (tab.items || []).filter(item => {
      return !query || [tab.title, tab.link, item.title, item.link]
        .some(value => String(value || '').toLowerCase().includes(query));
    });
    return `
      <li class="navigation-node ${selected ? 'selected' : ''}" data-node-type="tab" data-node-id="${tab.id}" data-tab-id="${tab.id}" draggable="${tab.home ? 'false' : 'true'}">
        <div class="navigation-row navigation-tab-row ${tab.home ? 'home-node' : ''}">
          <span class="navigation-drag-handle"><i class="fas ${tab.home ? 'fa-house' : 'fa-grip-vertical'}"></i></span>
          <span class="navigation-name">${this.escapeHtml(tab.title)}</span>
          <span class="page-badges">${PagePropertiesManager.renderPageBadges(tab)}</span>
          <span class="navigation-link">${this.escapeHtml(tab.link || '')}</span>
          ${tab.enabled ? '' : `<span class="navigation-status ${tab.draft ? 'is-draft' : ''}">${tab.draft ? 'Draft' : 'Hidden'}</span>`}
          ${tab.home ? '' : '<button type="button" class="navigation-action" data-action="add-item" title="Add menu item"><i class="fas fa-plus"></i></button>'}
          ${tab.home ? '' : '<button type="button" class="navigation-action" data-action="delete-tab" title="Delete menu tab"><i class="fas fa-trash"></i></button>'}
        </div>
        <ul class="navigation-items">
          ${items.map(item => this.renderItem(tab, item)).join('')}
          ${tab.home ? '' : `
            <li class="navigation-add-drop" data-node-type="inside-tab" data-tab-id="${tab.id}">
              <i class="fas fa-plus"></i> Drop a page, menu tab, or menu item here
            </li>`}
        </ul>
      </li>`;
  }

  renderItem(tab, item) {
    const selected = this.selected?.type === 'item' && String(this.selected.id) === String(item.id);
    return `
      <li class="navigation-node navigation-item-node ${selected ? 'selected' : ''}" data-node-type="item" data-node-id="${item.id}" data-tab-id="${tab.id}" draggable="true">
        <div class="navigation-row navigation-item-row">
          <span class="navigation-drag-handle"><i class="fas fa-grip-vertical"></i></span>
          <span class="navigation-name">${this.escapeHtml(item.title)}</span>
          <span class="page-badges">${PagePropertiesManager.renderPageBadges(item)}</span>
          <span class="navigation-link">${this.escapeHtml(item.link || '')}</span>
          ${item.enabled ? '' : `<span class="navigation-status ${item.draft ? 'is-draft' : ''}">${item.draft ? 'Draft' : 'Hidden'}</span>`}
          <button type="button" class="navigation-action" data-action="delete-item" title="Delete menu item"><i class="fas fa-trash"></i></button>
        </div>
      </li>`;
  }

  handleClick(event) {
    const action = event.target.closest('[data-action]')?.dataset.action;
    const addDrop = event.target.closest('.navigation-new-tab-drop, .navigation-add-drop');
    if (!action && addDrop) {
      if (addDrop.dataset.nodeType === 'new-tab') {
        this.createTab();
      } else {
        this.createItem(this.tabs.find(tab => String(tab.id) === addDrop.dataset.tabId));
      }
      return;
    }
    const node = event.target.closest('.navigation-node');
    if (!node) return;
    const tab = this.tabs.find(entry => String(entry.id) === node.dataset.tabId);
    const item = tab?.items?.find(entry => String(entry.id) === node.dataset.nodeId);

    if (action === 'add-item') {
      event.stopPropagation();
      this.createItem(tab);
      return;
    }
    if (action === 'delete-item') {
      event.stopPropagation();
      this.deleteItem(item);
      return;
    }
    if (action === 'delete-tab') {
      event.stopPropagation();
      this.deleteTab(tab);
      return;
    }

    const isFirstSelection = !this.selected;
    this.selected = node.dataset.nodeType === 'item'
      ? { type: 'item', id: item.id, record: item, tab }
      : { type: 'tab', id: tab.id, record: tab };
    this.editorBridge?.showPagePreview?.(this.selected.record.link);
    this.render();
    this.showProperties();
    this.showHorizontalPreview();
    if (isFirstSelection) this.activateRightPanelTab('preview');
  }

  handleDragStart(event) {
    const node = event.target.closest('.navigation-node');
    if (!node) return;
    this.dragged = {
      type: node.dataset.nodeType,
      id: node.dataset.nodeId,
      tabId: node.dataset.tabId,
      element: node
    };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(`application/x-navigation-${this.dragged.type}`, JSON.stringify(this.dragged));
    node.classList.add('dragging');
  }

  handleDragOver(event) {
    const node = event.target.closest('.navigation-node, .navigation-add-drop, .navigation-new-tab-drop');
    if (!node || !this.hasPageOrNavigationDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = Array.from(event.dataTransfer.types).includes('application/x-page-data') ? 'copy' : 'move';
    const row = node.querySelector('.navigation-row') || node;
    const rect = row.getBoundingClientRect();
    let position = 'inside';
    if (row !== node || node.dataset.nodeType !== 'inside-tab') {
      const third = rect.height / 3;
      position = event.clientY < rect.top + third ? 'before' : (event.clientY > rect.bottom - third ? 'after' : 'inside');
    }
    if (this.dragged?.element === node) return;
    this.clearDropVisuals();
    node.classList.add(`navigation-drop-${position}`);
    this.dropTarget = { element: node, position };
  }

  handleDragLeave(event) {
    const node = event.target.closest('.navigation-node, .navigation-add-drop, .navigation-new-tab-drop');
    if (node && !node.contains(event.relatedTarget)) {
      node.classList.remove('navigation-drop-before', 'navigation-drop-after', 'navigation-drop-inside');
    }
  }

  async handleDrop(event) {
    event.preventDefault();
    const pageData = event.dataTransfer.getData('application/x-page-data');
    const target = this.dropTarget;
    if (!target) return;
    const targetNode = target.element;
    const tabId = Number(targetNode.dataset.tabId);

    if (pageData) {
      const page = JSON.parse(pageData);
      if (targetNode.dataset.nodeType === 'new-tab') {
        await this.createTab({ title: page.title, link: page.link });
        this.clearDropState();
        return;
      }
      const targetTab = this.tabs.find(tab => String(tab.id) === String(tabId));
      if (targetNode.dataset.nodeType === 'tab' && target.position !== 'inside') {
        await this.createTab({ title: page.title, link: page.link, targetTabId: tabId, position: target.position });
      } else if (targetTab?.home) {
        await this.createTab({ title: page.title, link: page.link });
      } else if (tabId) {
        await this.createItem(targetTab, page);
      } else {
        await this.createTab({ title: page.title, link: page.link });
      }
      this.clearDropState();
      return;
    }

    if (this.dragged?.type === 'tab' && targetNode.dataset.nodeType === 'tab') {
      await this.post('/json/sitemap/reorder-tab', {
        tabId: this.dragged.id,
        targetTabId: targetNode.dataset.nodeId,
        position: target.position === 'after' ? 'after' : 'before'
      });
    } else if (this.dragged?.type === 'tab' && targetNode.dataset.nodeType === 'inside-tab') {
      await this.post('/json/sitemap/reorder-tab', {
        tabId: this.dragged.id,
        targetTabId: targetNode.dataset.tabId,
        position: 'inside'
      });
    } else if (this.dragged?.type === 'item') {
      const targetItemId = targetNode.dataset.nodeType === 'item' ? targetNode.dataset.nodeId : '';
      await this.post('/json/sitemap/reorder-item', {
        itemId: this.dragged.id,
        targetItemId,
        newMenuTabId: tabId,
        position: target.position === 'after' ? 'after' : 'before'
      });
    }
    this.clearDropState();
    await this.load();
  }

  async handlePagesPanelDrop(event) {
    const dragged = this.dragged;
    if (!dragged || (dragged.type !== 'tab' && dragged.type !== 'item')) return;

    event.preventDefault();
    document.getElementById('page-library-explorer')?.classList.remove('delete-drop');
    document.body.style.cursor = '';

    const tab = this.tabs.find(entry => String(entry.id) === String(dragged.tabId));
    if (dragged.type === 'tab') {
      await this.deleteTab(tab, false);
    } else {
      const item = tab?.items?.find(entry => String(entry.id) === String(dragged.id));
      await this.deleteItem(item, false);
    }
    this.clearDropState();
  }

  hasPageOrNavigationDrag(event) {
    return Array.from(event.dataTransfer.types).some(type =>
      type === 'application/x-page-data' || type.startsWith('application/x-navigation-'));
  }

  clearDropVisuals() {
    document.querySelectorAll('.navigation-drop-before, .navigation-drop-after, .navigation-drop-inside')
      .forEach(element => element.classList.remove('navigation-drop-before', 'navigation-drop-after', 'navigation-drop-inside'));
  }

  clearDropState() {
    this.clearDropVisuals();
    document.querySelectorAll('#navigation-tree .dragging').forEach(element => element.classList.remove('dragging'));
    this.dragged = null;
    this.dropTarget = null;
  }

  async createTab(values = {}) {
    if (!values.title) {
      this.showCreateModal('tab', null, values);
      return;
    }
    const result = await this.post('/json/sitemap/create-tab', values);
    if (!result) return;
    if (values.targetTabId) {
      await this.post('/json/sitemap/reorder-tab', {
        tabId: result.id,
        targetTabId: values.targetTabId,
        position: values.position || 'before'
      });
    }
    await this.load();
  }

  async createItem(tab, values = {}) {
    if (!tab || tab.home) {
      this.showError('Choose a menu tab other than Home.');
      return;
    }
    if (!values.title) {
      this.showCreateModal('item', tab, values);
      return;
    }
    await this.post('/json/sitemap/create-item', { ...values, tabId: tab.id });
    await this.load();
  }

  showCreateModal(type, tab = null, initial = {}) {
    document.getElementById('navigation-create-modal')?.remove();
    const isTab = type === 'tab';
    const title = isTab ? 'Add Menu' : 'Add a Menu Item';
    const modal = document.createElement('div');
    modal.id = 'navigation-create-modal';
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
      <div class="modal-content hierarchy-modal hierarchy-navigation-modal" role="dialog" aria-modal="true" aria-labelledby="navigation-create-title">
        <h4 id="navigation-create-title">${title}</h4>
        <form id="navigation-create-form" class="navigation-properties-form">
          ${this.propertyInput('Title', 'title', initial.title, true)}
          ${this.browseableInput('Link', 'link', initial.link, 'link', false, '/page-link', true)}
          ${this.browseableInput('Icon', 'icon', initial.icon, 'icon', false, 'fa-icon')}
          ${this.choiceInput('Roles', 'roles', initial.roles, 'role')}
          ${this.choiceInput('Groups', 'groups', initial.groups, 'group')}
          ${this.propertyTextarea('Comments', 'comments', initial.comments)}
          <div class="navigation-property-checks">
            ${this.propertyCheckbox('Enabled', 'enabled', initial.enabled !== false)}
            ${this.propertyCheckbox('Draft', 'draft', Boolean(initial.draft))}
          </div>
          <div class="hierarchy-modal-actions">
            <button type="button" class="button small secondary" data-cancel>Cancel</button>
            <button type="submit" class="button small primary"><i class="fas fa-plus"></i> ${isTab ? 'Add Menu' : 'Add Menu Item'}</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(modal);
    this.bindBrowseControls(modal);
    modal.querySelector('[name="title"]').focus();
    modal.addEventListener('click', event => {
      if (event.target === modal || event.target.closest('[data-cancel]')) modal.remove();
    });
    modal.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = new FormData(form);
      const submitValues = {};
      for (const [name, value] of values.entries()) submitValues[name] = value;
      submitValues.enabled = form.elements.enabled.checked;
      submitValues.draft = form.elements.draft.checked;
      const endpoint = isTab ? '/json/sitemap/create-tab' : '/json/sitemap/create-item';
      if (!isTab) submitValues.tabId = tab.id;
      const result = await this.post(endpoint, submitValues);
      if (!result) return;
      modal.remove();
      await this.load();
    });
  }

  async deleteItem(item, confirmDeletion = true) {
    if (!item || (confirmDeletion && !confirm(`Delete "${item.title}" from navigation?`))) return;
    if (await this.post('/json/sitemap/delete-item', { itemId: item.id })) {
      this.selected = null;
      await this.load();
    }
  }

  showProperties() {
    if (!this.selected) return;
    const record = this.selected.record;
    const isHome = this.selected.type === 'tab' && record.home;
    const properties = document.getElementById('properties-content');
    if (!properties) return;
    properties.innerHTML = `
      <form id="navigation-properties-form" class="navigation-properties-form">
        <div class="navigation-properties-heading">
          <div>
            <h4>${this.selected.type === 'tab' ? 'Menu Tab' : 'Menu Item'}</h4>
            <p>ID ${record.id}</p>
          </div>
          ${this.selected.type === 'tab' && !isHome ? '<button type="button" class="button tiny alert no-gap" data-delete-tab><i class="fas fa-trash"></i></button>' : ''}
        </div>
        ${this.propertyInput('Title', 'title', record.title, true)}
        ${this.browseableInput('Link', 'link', record.link, 'link', isHome, '/', true)}
        ${this.browseableInput('Icon', 'icon', record.icon, 'icon')}
        ${this.choiceInput('Roles', 'roles', record.roles, 'role')}
        ${this.choiceInput('Groups', 'groups', record.groups, 'group')}
        ${this.propertyTextarea('Comments', 'comments', record.comments)}
        <div class="navigation-property-checks">
          ${this.propertyCheckbox('Enabled', 'enabled', record.enabled)}
          ${this.propertyCheckbox('Draft', 'draft', record.draft)}
        </div>
        <button type="submit" class="button small primary expanded"><i class="fas fa-save"></i> Save Properties</button>
      </form>`;

    properties.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      await this.saveProperties(event.currentTarget);
    });
    this.bindBrowseControls(properties);
    properties.querySelector('[data-delete-tab]')?.addEventListener('click', () => this.deleteTab(record));
  }

  propertyInput(label, name, value, required = false, disabled = false, help = '') {
    return `<label class="navigation-property-label">${this.escapeHtml(label)}
      <input class="property-input" type="text" name="${name}" value="${this.escapeHtmlAttribute(value || '')}" ${required ? 'required' : ''} ${disabled ? 'readonly' : ''}>
      ${help ? `<small>${this.escapeHtml(help)}</small>` : ''}
    </label>`;
  }

  propertyTextarea(label, name, value) {
    return `<label class="navigation-property-label">${this.escapeHtml(label)}
      <textarea class="property-input" name="${name}" rows="3">${this.escapeHtml(value || '')}</textarea>
    </label>`;
  }

  browseableInput(label, name, value, browseType, readonly = false, placeholder = '', required = false) {
    const current = value || '';
    const id = `navigation-${name}-${Math.random().toString(36).slice(2)}`;
    const preview = browseType === 'icon'
      ? `<span class="navigation-icon-preview">${current ? `<i class="${this.iconClass(current)}"></i>` : ''}</span>`
      : '';
    return `<div class="navigation-property-picker">
      <label class="navigation-property-label" for="${id}">${this.escapeHtml(label)}
        <span class="navigation-browse-field">
          <input id="${id}" class="property-input" type="text" name="${name}" value="${this.escapeHtmlAttribute(current)}" placeholder="${this.escapeHtmlAttribute(placeholder)}" ${readonly ? 'readonly' : ''} ${required ? 'required' : ''}>
          ${readonly ? '' : `<button type="button" class="button tiny secondary no-gap" data-browse="${browseType}" title="Browse ${this.escapeHtml(label.toLowerCase())}"><i class="fas ${browseType === 'icon' ? 'fa-icons' : 'fa-search'}"></i></button>`}
          ${preview}
        </span>
      </label>
    </div>`;
  }

  choiceInput(label, name, selectedValues, type) {
    const values = Array.isArray(selectedValues) ? selectedValues : [];
    const labels = this.optionsFor(type).filter(option => values.includes(option.value)).map(option => option.label);
    return `<div class="navigation-property-picker">
      <span class="navigation-property-label">${this.escapeHtml(label)}</span>
      <input type="hidden" name="${name}" value="${this.escapeHtmlAttribute(values.join(', '))}">
      <div class="navigation-property-picker-summary" data-choice-summary>${this.escapeHtml(labels.join(', ') || `No ${label.toLowerCase()} selected`)}</div>
      <button type="button" class="button tiny secondary no-gap" data-choice-browser data-choice-name="${name}" data-choice-type="${type}">
        <i class="fas fa-list-check"></i> Browse
      </button>
    </div>`;
  }

  propertyCheckbox(label, name, checked) {
    const id = `navigation-${name}-${Math.random().toString(36).slice(2)}`;
    return `<div class="hierarchy-property-check">
      <input id="${id}" type="checkbox" name="${name}" value="true" ${checked ? 'checked' : ''}>
      <label for="${id}">${this.escapeHtml(label)}</label>
    </div>`;
  }

  bindBrowseControls(root) {
    root.querySelectorAll('[data-browse="link"]').forEach(button => {
      button.addEventListener('click', () => {
        const input = button.parentElement.querySelector('input[name="link"]');
        window.pageLinkPickerModal?.show(link => {
          input.value = link;
        }, input.value);
      });
    });
    root.querySelectorAll('[data-browse="icon"]').forEach(button => {
      button.addEventListener('click', () => {
        const input = button.parentElement.querySelector('input[name="icon"]');
        window.iconPickerModal?.show(icon => {
          input.value = icon;
          const preview = button.parentElement.querySelector('.navigation-icon-preview');
          if (preview) preview.innerHTML = icon ? `<i class="${this.iconClass(icon)}"></i>` : '';
        }, input.value);
      });
    });
    root.querySelectorAll('[data-choice-browser]').forEach(button => {
      button.addEventListener('click', () => {
        const input = button.parentElement.querySelector('input[type="hidden"]');
        const selected = new Set((input.value || '').split(',').map(value => value.trim()).filter(Boolean));
        this.pagePropertiesManager?.showChoiceModal(button.dataset.choiceType, selected, values => {
          input.value = values.join(', ');
          const labels = this.optionsFor(button.dataset.choiceType).filter(option => values.includes(option.value)).map(option => option.label);
          button.parentElement.querySelector('[data-choice-summary]').textContent = labels.join(', ') || `No ${button.dataset.choiceName} selected`;
        });
      });
    });
  }

  optionsFor(type) {
    return type === 'role'
      ? (window.HIERARCHY_EDITOR_OPTIONS?.roles || [])
      : (window.HIERARCHY_EDITOR_OPTIONS?.groups || []);
  }

  iconClass(icon) {
    const value = String(icon || '').trim();
    if (!value) return '';
    return value.includes(' ') ? value : `fas ${value}`;
  }

  async saveProperties(form) {
    const values = new FormData(form);
    const recordId = this.selected.type === 'tab'
      ? { tabId: this.selected.id }
      : { itemId: this.selected.id };
    const payload = {
      ...recordId,
      title: values.get('title'),
      link: values.get('link'),
      icon: values.get('icon'),
      roles: values.get('roles'),
      groups: values.get('groups'),
      comments: values.get('comments'),
      enabled: form.elements.enabled.checked,
      draft: form.elements.draft.checked
    };
    const endpoint = this.selected.type === 'tab' ? '/json/sitemap/update-tab' : '/json/sitemap/update-item';
    if (await this.post(endpoint, payload)) await this.load();
  }

  async deleteTab(tab, confirmDeletion = true) {
    if (!tab || (confirmDeletion && !confirm(`Delete "${tab.title}" and all of its menu items?`))) return;
    if (await this.post('/json/sitemap/delete-tab', { tabId: tab.id })) {
      this.selected = null;
      await this.load();
    }
  }

  showHorizontalPreview() {
    const preview = document.getElementById('navigation-horizontal-preview');
    if (!preview) return;
    preview.innerHTML = `
      <div class="horizontal-menu-bar">
        ${this.tabs.filter(tab => tab.enabled && !tab.draft).map(tab => `
          <div class="horizontal-menu-tab">
            ${tab.home
              ? '<i class="fas fa-house" role="img" aria-label="Home" title="Home"></i>'
              : `${tab.icon ? `<i class="${this.escapeHtml(this.iconClass(tab.icon))}"></i>` : ''}<span>${this.escapeHtml(tab.title)}</span>`}
            ${(tab.items || []).some(item => item.enabled && !item.draft) ? '<i class="fas fa-caret-down"></i>' : ''}
            ${(tab.items || []).some(item => item.enabled && !item.draft) ? `
              <div class="horizontal-menu-items">
                ${(tab.items || []).filter(item => item.enabled && !item.draft).map(item => `
                  <div>${item.icon ? `<i class="${this.escapeHtml(this.iconClass(item.icon))}"></i>` : ''}${this.escapeHtml(item.title)}</div>
                `).join('')}
              </div>` : ''}
          </div>
        `).join('')}
      </div>
      <p class="horizontal-menu-caption">Horizontal navigation preview (enabled, non-draft entries)</p>`;
  }

  activateRightPanelTab(tabId) {
    document.querySelectorAll('.right-panel-tabs-nav a').forEach(link =>
      link.classList.toggle('active', link.dataset.tab === tabId));
    document.querySelectorAll('.right-panel-tab-content').forEach(tab =>
      tab.classList.toggle('active', tab.dataset.tab === tabId));
  }

  async post(endpoint, values) {
    const form = new FormData();
    Object.entries(values || {}).forEach(([key, value]) => {
      if (value !== null && value !== undefined) form.append(key, String(value));
    });
    form.append('token', globalThis.getFormToken());
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: form });
      const data = await response.json();
      if (data.status !== 'ok') throw new Error(data.error || 'Request failed');
      return data.data || true;
    } catch (error) {
      this.showError(error.message);
      return null;
    }
  }

  showError(message) {
    if (this.editorBridge?.showError) {
      this.editorBridge.showError(message);
    } else {
      console.error(message);
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
  }

  escapeHtmlAttribute(text) {
    return this.escapeHtml(text).replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }
}
