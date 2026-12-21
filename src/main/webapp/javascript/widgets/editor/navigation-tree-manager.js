/**
 * Navigation Tree Manager
 * Handles site navigation tabs, menu items, drag/drop, properties, and preview.
 *
 * @author matt rajkowski
 * @created 12/20/26 03:00 PM
 */

class NavigationTreeManager {
  constructor(editorBridge) {
    this.editorBridge = editorBridge;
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

    const search = document.getElementById('navigation-search');
    search?.addEventListener('input', () => this.render());
    search?.parentElement.querySelector('.search-reset-btn')?.addEventListener('click', () => {
      search.value = '';
      this.render();
      search.focus();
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

    tree.innerHTML = visibleTabs.map(tab => this.renderTab(tab, query)).join('');
    if (!visibleTabs.length) {
      tree.innerHTML = '<li class="navigation-empty">No navigation entries found.</li>';
    }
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
          <span class="navigation-link">${this.escapeHtml(tab.link || '')}</span>
          <span class="navigation-status ${tab.enabled && !tab.draft ? 'is-active' : ''}">${tab.draft ? 'Draft' : (tab.enabled ? 'Live' : 'Hidden')}</span>
          ${tab.home ? '' : '<button type="button" class="navigation-action" data-action="add-item" title="Add menu item"><i class="fas fa-plus"></i></button>'}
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
          <span class="navigation-link">${this.escapeHtml(item.link || '')}</span>
          <span class="navigation-status ${item.enabled && !item.draft ? 'is-active' : ''}">${item.draft ? 'Draft' : (item.enabled ? 'Live' : 'Hidden')}</span>
          <button type="button" class="navigation-action" data-action="delete-item" title="Delete menu item"><i class="fas fa-trash"></i></button>
        </div>
      </li>`;
  }

  handleClick(event) {
    const action = event.target.closest('[data-action]')?.dataset.action;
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

    this.selected = node.dataset.nodeType === 'item'
      ? { type: 'item', id: item.id, record: item, tab }
      : { type: 'tab', id: tab.id, record: tab };
    this.render();
    this.showProperties();
    this.showHorizontalPreview();
    document.getElementById('properties-tab')?.classList.add('active');
    document.getElementById('preview-tab')?.classList.remove('active');
    this.activatePropertiesTab();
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
    const node = event.target.closest('.navigation-node, .navigation-add-drop');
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
    const node = event.target.closest('.navigation-node, .navigation-add-drop');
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
    const title = values.title || prompt('Menu tab title');
    if (!title) return;
    const link = values.link ?? prompt('Menu tab link', '/');
    if (!link) return;
    const result = await this.post('/json/sitemap/create-tab', { title, link });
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
    const title = values.title || prompt('Menu item title');
    if (!title) return;
    const link = values.link ?? prompt('Menu item link', '/');
    if (!link) return;
    await this.post('/json/sitemap/create-item', { tabId: tab.id, title, link });
    await this.load();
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
        ${this.propertyInput('Link', 'link', record.link, true, isHome)}
        ${this.propertyInput('Icon', 'icon', record.icon)}
        ${this.propertyInput('Page title', 'pageTitle', record.pageTitle)}
        ${this.propertyInput('Keywords', 'pageKeywords', record.pageKeywords)}
        ${this.propertyTextarea('Page description', 'pageDescription', record.pageDescription)}
        ${this.propertyInput('Roles', 'roles', (record.roles || []).join(', '), false, false, 'Comma-separated roles')}
        ${this.propertyInput('Groups', 'groups', (record.groups || []).join(', '), false, false, 'Comma-separated groups')}
        ${this.propertyTextarea('Comments', 'comments', record.comments)}
        <div class="navigation-property-checks">
          <label><input type="checkbox" name="enabled" ${record.enabled ? 'checked' : ''}> Enabled</label>
          <label><input type="checkbox" name="draft" ${record.draft ? 'checked' : ''}> Draft</label>
        </div>
        <button type="submit" class="button small primary expanded"><i class="fas fa-save"></i> Save Properties</button>
      </form>`;

    properties.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      await this.saveProperties(event.currentTarget);
    });
    properties.querySelector('[data-delete-tab]')?.addEventListener('click', () => this.deleteTab(record));
  }

  propertyInput(label, name, value, required = false, disabled = false, help = '') {
    return `<label class="navigation-property-label">${this.escapeHtml(label)}
      <input class="property-input" type="text" name="${name}" value="${this.escapeHtml(value || '')}" ${required ? 'required' : ''} ${disabled ? 'readonly' : ''}>
      ${help ? `<small>${this.escapeHtml(help)}</small>` : ''}
    </label>`;
  }

  propertyTextarea(label, name, value) {
    return `<label class="navigation-property-label">${this.escapeHtml(label)}
      <textarea class="property-input" name="${name}" rows="3">${this.escapeHtml(value || '')}</textarea>
    </label>`;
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
      pageTitle: values.get('pageTitle'),
      pageKeywords: values.get('pageKeywords'),
      pageDescription: values.get('pageDescription'),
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
              : `${tab.icon ? `<i class="${this.escapeHtml(tab.icon)}"></i>` : ''}<span>${this.escapeHtml(tab.title)}</span>`}
            ${(tab.items || []).some(item => item.enabled && !item.draft) ? '<i class="fas fa-caret-down"></i>' : ''}
            ${(tab.items || []).some(item => item.enabled && !item.draft) ? `
              <div class="horizontal-menu-items">
                ${(tab.items || []).filter(item => item.enabled && !item.draft).map(item => `
                  <div>${item.icon ? `<i class="${this.escapeHtml(item.icon)}"></i>` : ''}${this.escapeHtml(item.title)}</div>
                `).join('')}
              </div>` : ''}
          </div>
        `).join('')}
      </div>
      <p class="horizontal-menu-caption">Horizontal navigation preview (enabled, non-draft entries)</p>`;
  }

  activatePropertiesTab() {
    document.querySelectorAll('.right-panel-tabs-nav a').forEach(link =>
      link.classList.toggle('active', link.dataset.tab === 'properties'));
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
}
