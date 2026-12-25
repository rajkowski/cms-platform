/**
 * Copyright 2026 Matt Rajkowski
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

class VisualDataEditor {
  constructor(options) {
    this.token = options.token || '';
    this.viewMode = options.viewMode || 'collections';
    this.uniqueId = options.uniqueId || '';
    this.collectionId = Number(options.collectionId) || 0;
    this.datasetId = Number(options.datasetId) || 0;
    this.contextPath = (options.contextPath || '').replace(/\/$/, '');
    this.collections = [];
    this.datasets = [];
    this.selectedItem = null;
    this.selectedType = null;
    this.activeTab = options.tab || this.requestedTab() || 'overview';
    this.isDirty = false;
    this.loadingRequests = 0;
  }

  init() {
    this.setupEvents();
    this.setupDarkMode();
    this.setupResize();
    this.setLibraryTab(this.viewMode === 'datasets' ? 'datasets-tab' : 'collections-tab');
    this.loadInitialData();
  }

  setupEvents() {
    this.setupCreateModals();
    document.getElementById('new-collection-btn')?.addEventListener('click', () => this.newCollection());
    document.getElementById('new-dataset-btn')?.addEventListener('click', () => this.newDataset());
    document.getElementById('reload-btn')?.addEventListener('click', () => this.reload());
    document.querySelectorAll('.new-collection-action').forEach(button => button.addEventListener('click', () => this.newCollection()));
    document.querySelectorAll('.import-dataset-action').forEach(button => button.addEventListener('click', () => this.newDataset()));
    document.getElementById('create-first-collection-btn')?.addEventListener('click', () => this.newCollection());
    document.getElementById('create-first-dataset-btn')?.addEventListener('click', () => this.newDataset());
    document.getElementById('collections-search')?.addEventListener('input', event => this.filterList('collections', event.target.value));
    document.getElementById('datasets-search')?.addEventListener('input', event => this.filterList('datasets', event.target.value));
    document.querySelectorAll('.library-tabs-container .tabs-nav a').forEach(tab => {
      tab.addEventListener('click', event => {
        event.preventDefault();
        this.setLibraryTab(tab.getAttribute('href').substring(1));
      });
    });
    document.querySelectorAll('.right-panel-tabs-nav a').forEach(tab => {
      tab.addEventListener('click', event => {
        event.preventDefault();
        this.setSideTab(tab.dataset.tab);
      });
    });
    document.querySelectorAll('.confirm-exit').forEach(link => link.addEventListener('click', event => {
      if (!this.canLeave()) {
        event.preventDefault();
      }
    }));
    window.addEventListener('beforeunload', event => {
      if (this.isDirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
  }

  setupCreateModals() {
    document.querySelectorAll('.data-editor-modal').forEach(modal => {
      modal.querySelector('.modal-close')?.addEventListener('click', () => this.closeModal(modal));
      modal.querySelector('.modal-cancel')?.addEventListener('click', () => this.closeModal(modal));
      modal.addEventListener('click', event => {
        if (event.target === modal) {
          this.closeModal(modal);
        }
      });
    });
    document.addEventListener('keydown', event => {
      const modal = document.querySelector('.data-editor-modal.active');
      if (modal && event.key === 'Escape') {
        this.closeModal(modal);
      } else if (modal && event.key === 'Tab') {
        const controls = [...modal.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')]
          .filter(control => control.offsetParent !== null);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    });

    document.getElementById('new-collection-form')?.addEventListener('submit', event => this.createCollection(event));
    document.getElementById('import-dataset-form')?.addEventListener('submit', event => this.importDataset(event));
    document.querySelectorAll('input[name="import-source"]').forEach(input => {
      input.addEventListener('change', () => this.updateImportSource());
    });
    document.getElementById('add-import-request-header-btn')?.addEventListener('click', () => this.addImportRequestHeader());
  }

  setupDarkMode() {
    const enabled = localStorage.getItem('editor-theme') === 'dark';
    this.setDarkMode(enabled);
    document.getElementById('dark-mode-toggle-menu')?.addEventListener('click', event => {
      event.preventDefault();
      this.setDarkMode(document.body.dataset.theme !== 'dark');
    });
  }

  setDarkMode(enabled) {
    const icon = document.querySelector('#dark-mode-toggle-menu i');
    if (enabled) {
      document.body.dataset.theme = 'dark';
      localStorage.setItem('editor-theme', 'dark');
      icon?.classList.replace('fa-moon', 'fa-sun');
    } else {
      delete document.body.dataset.theme;
      localStorage.setItem('editor-theme', 'light');
      icon?.classList.replace('fa-sun', 'fa-moon');
    }
  }

  setupResize() {
    const handle = document.getElementById('properties-panel-resize-handle');
    const panel = document.getElementById('data-properties-panel');
    if (!handle || !panel) {
      return;
    }
    let resizing = false;
    let startX = 0;
    let startWidth = 0;
    handle.addEventListener('mousedown', event => {
      resizing = true;
      startX = event.clientX;
      startWidth = panel.offsetWidth;
      handle.classList.add('resizing');
      document.body.style.cursor = 'col-resize';
      event.preventDefault();
    });
    document.addEventListener('mousemove', event => {
      if (resizing) {
        const width = Math.max(250, Math.min(600, startWidth + startX - event.clientX));
        panel.style.width = `${width}px`;
      }
    });
    document.addEventListener('mouseup', () => {
      resizing = false;
      handle.classList.remove('resizing');
      document.body.style.cursor = '';
    });
  }

  async loadInitialData() {
    await Promise.all([this.loadCollections(), this.loadDatasets()]);
    if (this.datasetId) {
      this.selectDataset(this.datasetId, true);
    } else {
      const collection = this.collections.find(item => item.id === this.collectionId || item.uniqueId === this.uniqueId);
      if (collection) {
        this.selectCollection(collection, true);
      }
    }
  }

  async loadCollections() {
    this.loading(true);
    this.hideError('collections');
    try {
      const data = await this.request('/json/dataCollections');
      this.collections = data.collections || [];
      this.renderCollections();
    } catch (error) {
      this.showError('collections', error.message);
    } finally {
      this.loading(false);
    }
  }

  async loadDatasets() {
    this.loading(true);
    this.hideError('datasets');
    try {
      const data = await this.request('/json/dataDatasets');
      this.datasets = data.datasets || [];
      this.renderDatasets();
    } catch (error) {
      this.showError('datasets', error.message);
    } finally {
      this.loading(false);
    }
  }

  renderCollections() {
    const list = document.getElementById('collections-list');
    const empty = document.getElementById('collections-empty');
    document.getElementById('collections-count').textContent = `(${this.collections.length})`;
    empty.style.display = this.collections.length ? 'none' : 'block';
    list.innerHTML = this.collections.map(item => `
      <li class="data-list-item" data-id="${item.id}">
        <div class="data-list-item-icon"><i class="fa fa-folder"></i></div>
        <div class="data-list-item-content">
          <div class="data-list-item-title">${this.escape(item.name)}</div>
          <div class="data-list-item-meta">${this.number(item.itemCount)} items</div>
        </div>
      </li>`).join('');
    list.querySelectorAll('[data-id]').forEach(row => row.addEventListener('click', () => {
      const collection = this.collections.find(item => item.id === Number(row.dataset.id));
      if (collection) {
        this.selectCollection(collection);
      }
    }));
    this.filterList('collections', document.getElementById('collections-search').value);
    this.markActive();
  }

  renderDatasets() {
    const list = document.getElementById('datasets-list');
    const empty = document.getElementById('datasets-empty');
    document.getElementById('datasets-count').textContent = `(${this.datasets.length})`;
    empty.style.display = this.datasets.length ? 'none' : 'block';
    list.innerHTML = this.datasets.map(item => `
      <li class="data-list-item" data-id="${item.id}">
        <div class="data-list-item-icon"><i class="fa fa-database"></i></div>
        <div class="data-list-item-content">
          <div class="data-list-item-title">${this.escape(item.name)}</div>
          <div class="data-list-item-meta">${this.datasetRecordSummary(item)} ${item.syncEnabled ? '<span class="status-badge active">Sync</span>' : ''}</div>
        </div>
      </li>`).join('');
    list.querySelectorAll('[data-id]').forEach(row => row.addEventListener('click', () => this.selectDataset(Number(row.dataset.id))));
    this.filterList('datasets', document.getElementById('datasets-search').value);
    this.markActive();
  }

  datasetRecordSummary(item) {
    const parts = [];
    if (item.rowsProcessed > -1) {
      parts.push(this.number(item.rowsProcessed));
    }
    if (item.rowCount > -1) {
      parts.push(`${parts.length ? '/ ' : ''}${this.number(item.rowCount)} record${item.rowCount === 1 ? '' : 's'}`);
    }
    return parts.join(' ');
  }

  filterList(type, query) {
    query = query.trim().toLowerCase();
    document.querySelectorAll(`#${type}-list .data-list-item`).forEach(row => {
      row.style.display = row.querySelector('.data-list-item-title').textContent.toLowerCase().includes(query) ? '' : 'none';
    });
  }

  setLibraryTab(id) {
    document.querySelectorAll('.library-tabs-container .tabs-nav a').forEach(tab => tab.classList.toggle('active', tab.hash === `#${id}`));
    document.querySelectorAll('.library-tabs-container .tab-content').forEach(content => content.classList.toggle('active', content.id === id));
  }

  setSideTab(name) {
    document.querySelectorAll('.right-panel-tabs-nav a').forEach(tab => tab.classList.toggle('active', tab.dataset.tab === name));
    document.querySelectorAll('.right-panel-tab-content').forEach(content => content.classList.toggle('active', content.dataset.tab === name));
  }

  async selectCollection(collection, preserveTab = false) {
    if (!this.canLeave()) {
      return;
    }
    this.selectedType = 'collection';
    this.selectedItem = collection;
    if (!preserveTab) {
      this.activeTab = 'overview';
    }
    this.setLibraryTab('collections-tab');
    try {
      this.selectedItem = await this.request(`/json/collectionDetails?uniqueId=${encodeURIComponent(collection.uniqueId)}`);
      await this.renderCollection();
      this.updateUrl();
      this.loadCollectionRecords();
    } catch (error) {
      this.notify(error.message, true);
    }
  }

  async selectDataset(id, preserveTab = false) {
    if (!this.canLeave()) {
      return;
    }
    this.selectedType = 'dataset';
    if (!preserveTab) {
      this.activeTab = 'overview';
    }
    this.setLibraryTab('datasets-tab');
    try {
      this.selectedItem = await this.request(`/json/datasetDetails?id=${id}`);
      await this.renderDataset();
      this.updateUrl();
      this.loadDatasetRecords();
    } catch (error) {
      this.notify(error.message, true);
    }
  }

  async renderCollection() {
    const item = this.selectedItem;
    this.setCurrentLabel(`Collection: ${item.name}`);
    this.markActive();
    const canvas = document.getElementById('data-editor-canvas');
    const tabs = [
      ['overview', 'Overview', 'fa-info-circle'],
      ['settings', 'Settings', 'fa-cog'],
      ['permissions', 'Permissions', 'fa-lock'],
      ['theme', 'Theme', 'fa-palette'],
      ['tabs', 'Tabs', 'fa-th-list'],
      ['categories', 'Categories', 'fa-tags'],
      ['columns', 'Columns', 'fa-columns'],
      ['fields', 'Fields', 'fa-th'],
      ['relationships', 'Relationships', 'fa-link']
    ];
    this.activateAvailableTab(tabs);
    canvas.innerHTML = this.editorShell(item.name, 'fa-folder', tabs);
    this.bindEditorTabs(() => this.renderCollectionTab());
    this.renderCollectionTab();
    this.renderCollectionSidePanel();
  }

  renderCollectionTab() {
    const item = this.selectedItem;
    const methods = {
      overview: () => this.collectionOverview(),
      settings: () => this.collectionSettings(),
      permissions: () => this.collectionPermissions(),
      theme: () => this.collectionTheme(),
      tabs: () => this.collectionTabs(),
      categories: () => this.collectionCategories(),
      columns: () => this.collectionColumns(),
      fields: () => this.collectionFields(),
      relationships: () => this.collectionRelationships()
    };
    document.getElementById('data-native-content').innerHTML = methods[this.activeTab]();
    this.bindDirty();
    if (this.activeTab === 'settings') {
      document.getElementById('collection-settings-form')?.addEventListener('submit', event => this.submitCollection(event, 'settings'));
    } else if (this.activeTab === 'permissions') {
      document.getElementById('collection-permissions-form')?.addEventListener('submit', event => this.submitCollection(event, 'permissions'));
    } else if (this.activeTab === 'theme') {
      document.getElementById('collection-theme-form')?.addEventListener('submit', event => this.submitCollection(event, 'theme'));
    } else if (this.activeTab === 'tabs') {
      this.bindCollectionTabs();
    } else if (this.activeTab === 'categories') {
      this.bindCategories();
    } else if (this.activeTab === 'columns') {
      document.getElementById('collection-columns-form')?.addEventListener('submit', event => this.saveColumns(event));
    } else if (this.activeTab === 'fields') {
      document.getElementById('collection-fields-form')?.addEventListener('submit', event => this.saveCustomFields(event));
    } else if (this.activeTab === 'relationships') {
      this.bindRelationships();
    } else if (this.activeTab === 'overview') {
      document.getElementById('delete-collection-btn')?.addEventListener('click', () => this.deleteCollection());
    }
  }

  async deleteCollection() {
    if (!confirm(`Delete "${this.selectedItem.name}"? This cannot be undone and may fail if it contains records.`)) {
      return;
    }
    const form = new FormData();
    form.set('token', this.token);
    form.set('id', this.selectedItem.id);
    form.set('action', 'deleteCollection');
    form.set('name', this.selectedItem.name);
    await this.post('/json/saveCollection', form);
    this.selectedItem = null;
    this.selectedType = null;
    this.isDirty = false;
    this.updateUrl('collections');
    await this.loadCollections();
    this.notify('Collection deleted successfully');
    document.getElementById('data-editor-canvas').innerHTML = '<div class="empty-canvas"><i class="fa fa-folder fa-3x"></i><h5>Select a collection to continue</h5></div>';
  }

  collectionOverview() {
    const item = this.selectedItem;
    return `<div class="data-panel-body">
      <div class="data-stat-grid">
        ${this.stat('Items', item.itemCount, 'fa-cubes')}
        ${this.stat('Categories', item.categoryCount, 'fa-tags')}
        ${this.stat('Columns', item.activeTableColumns?.length || 0, 'fa-columns')}
        ${this.stat('Relationships', item.relationships?.length || 0, 'fa-link')}
      </div>
      <section class="data-editor-card"><h4>Collection Details</h4>
        ${this.detail('Unique ID', item.uniqueId)}${this.detail('Description', item.description || 'No description')}
        ${this.detail('Guest Access', item.allowsGuests ? 'Enabled' : 'Disabled')}${this.detail('Search', item.showSearch ? 'Enabled' : 'Disabled')}
        <div class="data-form-actions"><button id="delete-collection-btn" class="button alert radius" type="button">Delete Collection</button></div>
      </section>
    </div>`;
  }

  collectionSettings() {
    const item = this.selectedItem;
    return `<form id="collection-settings-form" class="data-panel-body data-editor-form">
      <section class="data-editor-card"><h4>Details</h4>
        ${this.input('Name', 'name', item.name, true)}
        ${this.input('Icon', 'icon', item.icon)}
        ${this.input('Listings Link', 'listingsLink', item.listingsLink)}
        ${this.input('Default Item Link Text', 'itemUrlText', item.itemUrlText)}
        ${this.textarea('Description', 'description', item.description)}
        <div class="data-form-toggles">${this.checkbox('showSearch', 'Show search', item.showSearch)}
        ${this.checkbox('showListingsLink', 'Show listings link', item.showListingsLink)}</div>
      </section>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Settings</button></div>
    </form>`;
  }

  collectionPermissions() {
    const item = this.selectedItem;
    return `<form id="collection-permissions-form" class="data-panel-body data-editor-form">
      <section class="data-editor-card"><h4>Guest Privacy</h4>
        <label>Guest access type<select name="guestPrivacyType">
          <option value="-1">Not configured</option><option value="2000" ${item.guestPrivacyType === 2000 ? 'selected' : ''}>All Records (Login to Collaborate)</option>
          <option value="3000" ${item.guestPrivacyType === 3000 ? 'selected' : ''}>All Records (Read-Only)</option>
          <option value="4000" ${item.guestPrivacyType === 4000 ? 'selected' : ''}>Summary Only</option>
        </select></label>
        <h5>Group Permissions</h5>
        <div class="data-permissions-table"><div class="data-permissions-head"><span>Group</span><span>Access</span><span>Add</span><span>Edit</span><span>Delete</span></div>
          ${(item.groups || []).map(group => `<div class="data-permissions-row" data-group-id="${group.id}">
            <strong>${this.escape(group.name)}</strong>
            <select class="group-privacy"><option value="-1">None</option><option value="2000" ${group.privacyType === 2000 ? 'selected' : ''}>All Records</option>
            <option value="3000" ${group.privacyType === 3000 ? 'selected' : ''}>Read-Only</option><option value="4000" ${group.privacyType === 4000 ? 'selected' : ''}>Summary</option>
            <option value="1000" ${group.privacyType === 1000 ? 'selected' : ''}>Assigned Records</option></select>
            <input class="group-add" type="checkbox" ${group.add ? 'checked' : ''}><input class="group-edit" type="checkbox" ${group.edit ? 'checked' : ''}><input class="group-delete" type="checkbox" ${group.delete ? 'checked' : ''}>
          </div>`).join('')}
        </div>
      </section>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Permissions</button></div>
    </form>`;
  }

  collectionTheme() {
    const fields = [
      ['headerBgColor', 'Header Background'], ['headerTextColor', 'Header Text'], ['menuBgColor', 'Menu Background'], ['menuTextColor', 'Menu Text'],
      ['menuBorderColor', 'Menu Border'], ['menuActiveBgColor', 'Active Background'], ['menuActiveTextColor', 'Active Text'], ['menuActiveBorderColor', 'Active Border'],
      ['menuHoverBgColor', 'Hover Background'], ['menuHoverTextColor', 'Hover Text'], ['menuHoverBorderColor', 'Hover Border']
    ];
    return `<form id="collection-theme-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Collection Theme</h4>
      <div class="data-color-grid">${fields.map(([name, label]) => `<label>${label}<span class="data-color-field"><input type="color" value="${this.color(this.selectedItem[name])}" data-color-target="${name}"><input name="${name}" type="text" value="${this.escape(this.selectedItem[name] || '')}" placeholder="#000000"></span></label>`).join('')}</div>
      </section><div class="data-form-actions"><button class="button success radius" type="submit">Save Theme</button></div></form>`;
  }

  collectionTabs() {
    return `<section class="data-panel-body data-editor-card"><div class="data-card-heading"><h4>Navigation Tabs</h4><button id="add-collection-tab" class="button tiny primary radius" type="button">Add Tab</button></div>
      <div id="collection-tabs-list">${(this.selectedItem.tabs || []).map(tab => this.collectionTabRow(tab)).join('')}</div>
      <div class="data-form-actions"><button id="save-collection-tabs" class="button success radius" type="button">Save Tabs</button></div></section>`;
  }

  collectionTabRow(tab = {}) {
    return `<div class="data-editor-row collection-tab-row" data-id="${tab.id || -1}">
      <input class="tab-enabled" type="checkbox" title="Enabled" ${tab.enabled !== false ? 'checked' : ''}>
      <input class="tab-order" type="number" min="0" value="${tab.order || ''}" title="Order">
      <input class="tab-name" type="text" value="${this.escape(tab.name || '')}" placeholder="Tab name">
      <input class="tab-link" type="text" value="${this.escape(tab.link || '')}" placeholder="/tab-link">
      <button class="button tiny alert remove-row" type="button"><i class="fa fa-trash"></i></button>
    </div>`;
  }

  collectionCategories() {
    return `<div class="data-panel-body"><section class="data-editor-card"><div class="data-card-heading"><h4>Categories</h4><button id="new-category-btn" class="button tiny primary radius" type="button">Add Category</button></div>
      <div id="category-list">${(this.selectedItem.categories || []).map(category => this.categoryCard(category)).join('')}</div></section><section id="category-form-host"></section></div>`;
  }

  categoryCard(category = {}) {
    return `<div class="data-editor-row category-card" data-category-id="${category.id || -1}">
      <div><strong>${this.escape(category.name || 'New category')}</strong><small>${this.escape(category.description || '')}</small></div>
      <button class="button tiny secondary edit-category" type="button">Edit</button><button class="button tiny alert delete-category" type="button">Delete</button>
    </div>`;
  }

  collectionColumns() {
    const active = new Set(this.selectedItem.activeTableColumns || []);
    const columns = (this.selectedItem.tableColumns || []).slice().sort((left, right) => {
      const leftIndex = (this.selectedItem.activeTableColumns || []).indexOf(left.name);
      const rightIndex = (this.selectedItem.activeTableColumns || []).indexOf(right.name);
      return (leftIndex < 0 ? 999 : leftIndex) - (rightIndex < 0 ? 999 : rightIndex);
    });
    return `<form id="collection-columns-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Visible Table Columns</h4><p class="help-text">Choose the fields displayed in collection table views.</p>
      <div class="data-checkbox-grid">${columns.map(column => `<label class="data-check-card"><input type="checkbox" name="column" value="${this.escape(column.name)}" ${active.has(column.name) ? 'checked' : ''}><span><strong>${this.escape(column.label || column.name)}</strong><small>${column.custom ? 'Custom field' : 'Standard field'}</small></span><input class="column-order" type="number" min="1" value="${active.has(column.name) ? (this.selectedItem.activeTableColumns.indexOf(column.name) + 1) : ''}" title="Display order"></label>`).join('')}</div>
      </section><div class="data-form-actions"><button class="button success radius" type="submit">Save Columns</button></div></form>`;
  }

  collectionFields() {
    return `<form id="collection-fields-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Custom Fields</h4>
      <p class="help-text">Define custom fields using the collection JSON schema.</p><textarea name="customFields" class="json-editor" rows="18">${this.escape(JSON.stringify(this.selectedItem.customFields || {}, null, 2))}</textarea>
      </section><div class="data-form-actions"><button class="button success radius" type="submit">Save Custom Fields</button></div></form>`;
  }

  collectionRelationships() {
    const relatedIds = new Set((this.selectedItem.relationships || []).map(item => item.collectionId === this.selectedItem.id ? item.relatedCollectionId : item.collectionId));
    return `<div class="data-panel-body"><section class="data-editor-card"><h4>Relationships</h4>
      <form id="add-relationship-form" class="inline-form"><select name="relatedCollectionId" required><option value="">Choose a collection...</option>
        ${this.collections.filter(item => !relatedIds.has(item.id)).map(item => `<option value="${item.id}">${this.escape(item.name)}</option>`).join('')}</select>
        <button class="button primary radius" type="submit">Add Relationship</button></form>
      <div id="relationship-list">${(this.selectedItem.relationships || []).map(item => `<div class="data-editor-row relationship-row" data-relationship-id="${item.id}"><i class="fa fa-folder"></i><strong>${this.escape(item.relatedName)}</strong><button class="button tiny alert delete-relationship" type="button">Remove</button></div>`).join('')}</div>
      </section></div>`;
  }

  renderCollectionSidePanel() {
    document.getElementById('records-tab-content').innerHTML = '<p class="data-panel-placeholder">Loading items...</p>';
    document.getElementById('source-tab-content').innerHTML = '<p class="data-panel-placeholder">Source content is unavailable for collections.</p>';
  }

  bindCollectionTabs() {
    document.getElementById('add-collection-tab').addEventListener('click', () => {
      const list = document.getElementById('collection-tabs-list');
      list.insertAdjacentHTML('beforeend', this.collectionTabRow({ id: -1, order: list.children.length + 1, enabled: true }));
      this.bindRemoveRows(list);
      this.dirty();
    });
    this.bindRemoveRows(document.getElementById('collection-tabs-list'));
    document.getElementById('save-collection-tabs').addEventListener('click', () => {
      const tabs = [...document.querySelectorAll('.collection-tab-row')].map(row => ({
        id: Number(row.dataset.id), enabled: row.querySelector('.tab-enabled').checked,
        order: Number(row.querySelector('.tab-order').value), name: row.querySelector('.tab-name').value,
        link: row.querySelector('.tab-link').value
      }));
      this.postCollection('tabs', { tabs: JSON.stringify(tabs) });
    });
  }

  bindCategories() {
    const showForm = category => {
      document.getElementById('category-form-host').innerHTML = `<form id="category-form" class="data-editor-card data-editor-form"><h4>${category.id ? 'Edit Category' : 'Add Category'}</h4>
        ${this.input('Name', 'name', category.name, true)}${this.input('Unique ID', 'uniqueId', category.uniqueId)}${this.textarea('Description', 'categoryDescription', category.description)}
        ${this.input('Icon', 'icon', category.icon)}${this.input('Header Background', 'headerBgColor', category.headerBgColor)}${this.input('Header Text', 'headerTextColor', category.headerTextColor)}
        ${this.input('Default Item Link Text', 'itemUrlText', category.itemUrlText)}<div class="data-form-actions"><button class="button success radius" type="submit">Save Category</button></div></form>`;
      this.bindDirty();
      document.getElementById('category-form').addEventListener('submit', event => {
        event.preventDefault();
        const data = this.formObject(event.currentTarget);
        data.categoryId = category.id || -1;
        this.postCollection('category', data);
      });
    };
    document.getElementById('new-category-btn').addEventListener('click', () => showForm({}));
    document.querySelectorAll('.edit-category').forEach(button => button.addEventListener('click', () => {
      const id = Number(button.closest('[data-category-id]').dataset.categoryId);
      this.request(`/json/collectionDetails?uniqueId=${encodeURIComponent(this.selectedItem.uniqueId)}`).then(details => {
        showForm(details.categories.find(item => item.id === id));
      });
    }));
    document.querySelectorAll('.delete-category').forEach(button => button.addEventListener('click', () => {
      if (confirm('Delete this category?')) {
        this.postCollection('deleteCategory', { categoryId: button.closest('[data-category-id]').dataset.categoryId });
      }
    }));
  }

  bindRelationships() {
    document.getElementById('add-relationship-form').addEventListener('submit', event => {
      event.preventDefault();
      this.postCollection('relationship', this.formObject(event.currentTarget));
    });
    document.querySelectorAll('.delete-relationship').forEach(button => button.addEventListener('click', () => {
      if (confirm('Remove this relationship?')) {
        this.postCollection('deleteRelationship', { relationshipId: button.closest('[data-relationship-id]').dataset.relationshipId });
      }
    }));
  }

  async submitCollection(event, action) {
    event.preventDefault();
    const data = this.formObject(event.currentTarget);
    if (action === 'permissions') {
      data.groups = JSON.stringify([...document.querySelectorAll('.data-permissions-row')].map(row => ({
        groupId: Number(row.dataset.groupId), privacyType: Number(row.querySelector('.group-privacy').value),
        add: row.querySelector('.group-add').checked, edit: row.querySelector('.group-edit').checked, delete: row.querySelector('.group-delete').checked
      })));
    }
    this.postCollection(action, data);
  }

  async saveColumns(event) {
    event.preventDefault();
    const columns = [...event.currentTarget.querySelectorAll('.data-check-card')]
      .filter(card => card.querySelector('input[name="column"]').checked)
      .sort((left, right) => Number(left.querySelector('.column-order').value || 999) - Number(right.querySelector('.column-order').value || 999))
      .map(card => card.querySelector('input[name="column"]').value);
    this.postCollection('columns', { columns: JSON.stringify(columns) });
  }

  async saveCustomFields(event) {
    event.preventDefault();
    this.postCollection('customFields', this.formObject(event.currentTarget));
  }

  async postCollection(action, values) {
    const form = new FormData();
    form.set('token', this.token);
    form.set('id', this.selectedItem.id);
    form.set('action', action);
    Object.entries(values).forEach(([key, value]) => form.set(key, value));
    await this.postAndReload('/json/saveCollection', form, `Collection ${action === 'deleteCategory' ? 'category deleted' : 'saved'} successfully`);
  }

  async renderDataset() {
    const item = this.selectedItem;
    this.setCurrentLabel(`Dataset: ${item.name}`);
    this.markActive();
    const tabs = [
      ['overview', 'Overview', 'fa-info-circle'], ['details', 'Details', 'fa-edit'],
      ['source', 'Source & Upload', 'fa-cloud-download-alt'], ['configuration', 'Configuration', 'fa-cog'],
      ['mapping', 'Field Mapping', 'fa-random'], ['sync', 'Schedule & Sync', 'fa-sync']
    ];
    this.activateAvailableTab(tabs);
    document.getElementById('data-editor-canvas').innerHTML = this.editorShell(item.name, 'fa-database', tabs);
    this.bindEditorTabs(() => this.renderDatasetTab());
    this.renderDatasetTab();
    this.renderDatasetSidePanel();
  }

  renderDatasetTab() {
    const item = this.selectedItem;
    const content = {
      overview: () => `<div class="data-panel-body"><div class="data-stat-grid">${this.stat('Rows', item.rowCount, 'fa-table')}${this.stat('Columns', item.columnCount, 'fa-columns')}${this.stat('Synced Records', item.syncRecordCount, 'fa-check')}${this.stat('Size', this.bytes(item.fileLength), 'fa-file')}</div><section class="data-editor-card"><h4>Dataset Status</h4>${this.detail('File', item.filename)}${this.detail('Source', item.sourceUrl || 'Uploaded file')}${this.detail('Synchronization', item.syncEnabled ? 'Enabled' : 'Disabled')}${this.detail('Schedule', item.scheduleEnabled ? item.scheduleFrequency : 'Disabled')}<div class="data-form-actions">${item.webPath ? `<a class="button secondary radius" href="${this.escape(this.url(`/assets/dataset/${item.webPath}-${item.id}/${encodeURIComponent(item.filename)}`))}">Download File</a>` : ''}<button id="delete-dataset-btn" class="button alert radius" type="button">Delete Dataset</button></div></section></div>`,
      details: () => `<form id="dataset-details-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Dataset Details</h4>${this.input('Name', 'name', item.name, true)}${this.textarea('Description', 'sourceInfo', item.sourceInfo)}</section><div class="data-form-actions"><button class="button success radius" type="submit">Save Details</button></div></form>`,
      source: () => this.datasetSource(),
      configuration: () => `<form id="dataset-configuration-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Parsing Configuration</h4>${this.input('JSON Records Path', 'recordsPath', item.recordsPath)}${this.input('JSON Paging URL Path', 'pagingUrlPath', item.pagingUrlPath)}${this.textarea('JSON Column Configuration', 'columnConfiguration', item.columnConfiguration, 12)}<p class="help-text">Use dot notation such as example.data.summary=summary.</p></section><div class="data-form-actions"><button class="button success radius" type="submit">Save Configuration</button></div></form>`,
      mapping: () => this.datasetMapping(),
      sync: () => this.datasetSync()
    };
    document.getElementById('data-native-content').innerHTML = content[this.activeTab]();
    this.bindDirty();
    if (this.activeTab === 'details') {
      document.getElementById('dataset-details-form').addEventListener('submit', event => this.saveDatasetForm(event, 'details'));
    } else if (this.activeTab === 'source') {
      this.bindDatasetSource();
    } else if (this.activeTab === 'configuration') {
      document.getElementById('dataset-configuration-form').addEventListener('submit', event => this.saveDatasetForm(event, 'configuration'));
    } else if (this.activeTab === 'mapping') {
      this.bindDatasetMapping();
    } else if (this.activeTab === 'sync') {
      this.bindDatasetSync();
    } else if (this.activeTab === 'overview') {
      document.getElementById('delete-dataset-btn')?.addEventListener('click', () => this.deleteDataset());
    }
  }

  async deleteDataset() {
    if (!confirm(`Delete "${this.selectedItem.name}"? This cannot be undone.`)) {
      return;
    }
    const form = new FormData();
    form.set('token', this.token);
    form.set('id', this.selectedItem.id);
    await this.post('/json/datasetDelete', form);
    this.selectedItem = null;
    this.selectedType = null;
    this.isDirty = false;
    this.updateUrl('datasets');
    await this.loadDatasets();
    this.notify('Dataset deleted successfully');
    document.getElementById('data-editor-canvas').innerHTML = '<div class="empty-canvas"><i class="fa fa-database fa-3x"></i><h5>Select a dataset to continue</h5></div>';
  }

  datasetSource() {
    const item = this.selectedItem;
    return `<div class="data-panel-body"><form id="dataset-source-form" class="data-editor-card data-editor-form"><h4>Remote Source</h4>
      ${this.input('Source URL', 'sourceUrl', item.sourceUrl, false, 'url')}<label>File Type<select name="fileType">${this.options({
        'text/csv': 'CSV', 'text/tab-separated-values': 'TSV', 'application/json': 'JSON', 'application/vnd.geo+json': 'GeoJSON', 'application/rss+xml': 'XML/RSS'
      }, item.fileType)}</select></label>${this.textarea('Request Configuration (JSON)', 'requestConfig', JSON.stringify(item.requestConfig || {}, null, 2), 8)}
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Source</button><button id="download-source-btn" class="button primary radius" type="button">Save & Download</button></div></form>
      <form id="dataset-upload-form" class="data-editor-card data-editor-form"><h4>Replace Uploaded File</h4><label>File<input type="file" name="file" accept=".csv,.tsv,.json,.geojson,.xml,.rss" required></label><div class="data-form-actions"><button class="button primary radius" type="submit">Upload & Process</button></div></form></div>`;
  }

  datasetMapping() {
    const item = this.selectedItem;
    const mappings = item.fieldMappings || [];
    const values = item.fieldOptions || [];
    return `<form id="dataset-mapping-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Target Collection</h4>
      <label>Collection<select name="collectionUniqueId"><option value="">No collection</option>${this.collections.map(collection => `<option value="${this.escape(collection.uniqueId)}" ${collection.uniqueId === item.collectionUniqueId ? 'selected' : ''}>${this.escape(collection.name)}</option>`).join('')}</select></label>
      <label>Category<select name="categoryId" id="dataset-category-select"><option value="">No specific category</option></select></label>
      <label>Unique Merge Column<select name="uniqueColumnName"><option value="">Choose...</option>${(item.fieldTitles || item.columnNames || []).map(value => `<option value="${this.escape(value)}" ${value === item.uniqueColumnName ? 'selected' : ''}>${this.escape(value)}</option>`).join('')}</select></label>
      </section><section class="data-editor-card"><h4>Column Mapping</h4><div class="mapping-table native-mapping-table">
        <div class="mapping-header"><strong>Dataset Column</strong><strong>Collection Field</strong><strong>Options</strong></div>
        ${(item.columnNames || item.fieldTitles || []).map((column, index) => `<div class="mapping-row" data-index="${index}"><span title="${this.escape(column)}">${this.escape(column)}</span>
          <input class="mapping-target" value="${this.escape(mappings[index] || '')}" placeholder="name, custom.field"><input class="mapping-options" value="${this.escape(values[index] || '')}" placeholder="caps; lowercase; skipDuplicates"></div>`).join('')}
      </div><p class="help-text">Options support caps, uppercase, lowercase, split, setValue, prepend, append, replace, blank, uriEncode, validateUrl, conditions, and skipDuplicates.</p></section>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Mapping</button></div></form>`;
  }

  datasetSync() {
    const item = this.selectedItem;
    const frequencies = { 'PT1H': 'Hourly', 'P1D': 'Daily', 'P7D': 'Weekly', 'P14D': 'Every 2 weeks', 'P1M': 'Monthly', 'P2M': 'Every 2 months', 'P3M': 'Every 3 months', 'P6M': 'Every 6 months', 'P1Y': 'Yearly' };
    return `<div class="data-panel-body"><form id="dataset-sync-form" class="data-editor-card data-editor-form"><h4>Download Schedule</h4>
      ${this.checkbox('scheduleEnabled', 'Download on a schedule', item.scheduleEnabled)}<label>Frequency<select name="scheduleFrequency">${this.options(frequencies, item.scheduleFrequency, true)}</select></label>
      <h4>Collection Synchronization</h4>${this.checkbox('syncEnabled', 'Automatically sync to a collection', item.syncEnabled)}
      <label>Merge Type<select name="syncMergeType"><option value="">Choose</option><option value="sync" ${item.syncMergeType === 'sync' ? 'selected' : ''}>Full Merge: Add, Update, and Delete</option></select></label>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Schedule</button><button id="sync-now-btn" class="button primary radius" type="button">Sync Now</button><button id="remove-synced-btn" class="button alert radius" type="button">Remove Synced Records</button></div></form>
      <section class="data-editor-card"><h4>Last Sync</h4>${this.detail('Records', item.syncRecordCount || 0)}${this.detail('Added', item.syncAddCount || 0)}${this.detail('Updated', item.syncUpdateCount || 0)}${this.detail('Deleted', item.syncDeleteCount || 0)}</section></div>`;
  }

  renderDatasetSidePanel() {
    document.getElementById('records-tab-content').innerHTML = '<p class="data-panel-placeholder">Loading records...</p>';
    document.getElementById('source-tab-content').innerHTML = '<p class="data-panel-placeholder">Loading source...</p>';
  }

  bindDatasetSource() {
    document.getElementById('dataset-source-form').addEventListener('submit', event => this.saveDatasetForm(event, 'details'));
    document.getElementById('download-source-btn').addEventListener('click', event => {
      const form = event.currentTarget.closest('form');
      this.saveDataset(this.formObject(form), 'download');
    });
    document.getElementById('dataset-upload-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      form.set('token', this.token);
      form.set('id', this.selectedItem.id);
      form.set('name', this.selectedItem.name);
      await this.postAndReload('/json/datasetImport', form, 'Dataset uploaded successfully');
    });
  }

  bindDatasetMapping() {
    const collectionSelect = document.querySelector('#dataset-mapping-form [name="collectionUniqueId"]');
    const categorySelect = document.getElementById('dataset-category-select');
    const loadCategories = async () => {
      const collection = this.collections.find(item => item.uniqueId === collectionSelect.value);
      categorySelect.innerHTML = '<option value="">No specific category</option>';
      if (collection) {
        const details = await this.request(`/json/collectionDetails?uniqueId=${encodeURIComponent(collection.uniqueId)}`);
        categorySelect.innerHTML += (details.categories || []).map(category => `<option value="${category.id}" ${category.id === this.selectedItem.categoryId ? 'selected' : ''}>${this.escape(category.name)}</option>`).join('');
      }
    };
    collectionSelect.addEventListener('change', loadCategories);
    loadCategories();
    document.getElementById('dataset-mapping-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const mapping = [...form.querySelectorAll('.mapping-row')].map(row => ({
        mapping: row.querySelector('.mapping-target').value,
        options: row.querySelector('.mapping-options').value
      }));
      const values = this.formObject(form);
      values.mapping = JSON.stringify(mapping);
      this.saveDataset(values, 'mapping');
    });
  }

  bindDatasetSync() {
    document.getElementById('dataset-sync-form').addEventListener('submit', event => this.saveDatasetForm(event, 'schedule'));
    document.getElementById('sync-now-btn').addEventListener('click', async () => {
      if (!confirm('Start synchronizing this dataset now?')) {
        return;
      }
      const form = new FormData();
      form.set('token', this.token);
      form.set('datasetId', this.selectedItem.id);
      await this.postAndReload('/json/datasetSync', form, 'Synchronization started');
    });
    document.getElementById('remove-synced-btn').addEventListener('click', async () => {
      if (!confirm('Remove all records created by this dataset?')) {
        return;
      }
      const form = new FormData();
      form.set('token', this.token);
      form.set('datasetId', this.selectedItem.id);
      form.set('removeAll', 'true');
      await this.postAndReload('/json/datasetSync', form, 'Synced records removed');
    });
  }

  async saveDatasetForm(event, action) {
    event.preventDefault();
    await this.saveDataset(this.formObject(event.currentTarget), action);
  }

  async saveDataset(values, action) {
    const form = new FormData();
    form.set('token', this.token);
    form.set('id', this.selectedItem.id);
    form.set('action', action);
    Object.entries(values).forEach(([key, value]) => form.set(key, value));
    await this.postAndReload('/json/saveDataset', form, 'Dataset saved successfully');
  }

  newCollection() {
    this.openModal('new-collection-modal', '#collection-name');
  }

  newDataset() {
    this.openModal('import-dataset-modal', '#dataset-name');
  }

  openModal(id, focusSelector) {
    const modal = document.getElementById(id);
    if (!modal) {
      return;
    }
    modal.querySelector('form')?.reset();
    this.modalReturnFocus = document.activeElement;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    if (id === 'import-dataset-modal') {
      document.getElementById('import-request-headers-container').innerHTML = '<div class="empty-headers">No headers configured</div>';
      this.updateImportSource();
    }
    requestAnimationFrame(() => modal.querySelector(focusSelector)?.focus());
  }

  closeModal(modal) {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (this.modalReturnFocus instanceof HTMLElement) {
      this.modalReturnFocus.focus();
    }
    this.modalReturnFocus = null;
  }

  async createCollection(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!formElement.reportValidity() || !this.canLeave()) {
      return;
    }
    const form = new FormData(formElement);
    form.set('token', this.token);
    form.set('action', 'settings');
    form.set('guestPrivacyType', form.get('allowsGuests') ? '3000' : '-1');
    form.delete('allowsGuests');
    const submit = formElement.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const result = await this.post('/json/saveCollection', form);
      this.isDirty = false;
      this.closeModal(document.getElementById('new-collection-modal'));
      this.setLibraryTab('collections-tab');
      await this.loadCollections();
      this.notify('Collection created successfully');
      const created = this.collections.find(item => item.id === result.collection?.id);
      if (created) {
        await this.selectCollection(created);
      }
    } finally {
      submit.disabled = false;
    }
  }

  async importDataset(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!formElement.reportValidity() || !this.canLeave()) {
      return;
    }
    const kind = formElement.querySelector('input[name="import-source"]:checked')?.value || 'file';
    const form = new FormData(formElement);
    if (kind === 'file') {
      const file = form.get('file');
      form.delete('sourceUrl');
      if (!file || !file.size) {
        this.notify('Choose a dataset file', true);
        return;
      }
      form.set('fileType', this.datasetFileType(form.get('fileType'), file.name));
    } else {
      const sourceUrl = String(form.get('sourceUrl') || '').trim();
      form.delete('file');
      if (!sourceUrl) {
        this.notify('Enter a source URL', true);
        return;
      }
      form.set('sourceUrl', sourceUrl);
      form.set('fileType', this.datasetFileType(form.get('fileType'), sourceUrl));
      const requestConfig = this.importRequestConfig();
      if (requestConfig) {
        form.set('requestConfig', requestConfig);
      }
    }
    if (!form.get('fileType')) {
      this.notify('Choose a file format for this dataset', true);
      return;
    }
    form.delete('import-source');
    form.set('token', this.token);
    const submit = formElement.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const result = await this.post('/json/datasetImport', form);
      this.isDirty = false;
      this.closeModal(document.getElementById('import-dataset-modal'));
      this.setLibraryTab('datasets-tab');
      await this.loadDatasets();
      this.notify('Dataset imported successfully');
      if (result.datasetId) {
        await this.selectDataset(result.datasetId);
      }
    } finally {
      submit.disabled = false;
    }
  }

  updateImportSource() {
    const kind = document.querySelector('input[name="import-source"]:checked')?.value || 'file';
    const fileSection = document.getElementById('file-upload-section');
    const urlSection = document.getElementById('url-section');
    if (fileSection) {
      fileSection.style.display = kind === 'file' ? '' : 'none';
    }
    if (urlSection) {
      urlSection.style.display = kind === 'url' ? '' : 'none';
    }
    const file = document.getElementById('dataset-file');
    const url = document.getElementById('dataset-url');
    if (file) {
      file.required = kind === 'file';
    }
    if (url) {
      url.required = kind === 'url';
    }
  }

  datasetFileType(selected, source) {
    if (selected) {
      return selected;
    }
    const path = String(source || '').split(/[?#]/)[0].toLowerCase();
    if (path.endsWith('.csv')) {
      return 'text/csv';
    }
    if (path.endsWith('.tsv')) {
      return 'text/tab-separated-values';
    }
    if (path.endsWith('.geojson')) {
      return 'application/vnd.geo+json';
    }
    if (path.endsWith('.json')) {
      return 'application/json';
    }
    if (path.endsWith('.xml') || path.endsWith('.rss')) {
      return 'application/rss+xml';
    }
    return '';
  }

  addImportRequestHeader(name = '', value = '') {
    const container = document.getElementById('import-request-headers-container');
    if (!container) {
      return;
    }
    container.querySelector('.empty-headers')?.remove();
    const row = document.createElement('div');
    row.className = 'import-request-header-row';
    row.innerHTML = `<input type="text" class="request-header-name property-input" aria-label="Header name" placeholder="Header name" value="${this.escape(name)}">
      <input type="text" class="request-header-value property-input" aria-label="Header value" placeholder="Header value" value="${this.escape(value)}">
      <button type="button" class="button tiny secondary radius remove-request-header" aria-label="Remove request header"><i class="fa fa-times"></i></button>`;
    row.querySelector('.remove-request-header').addEventListener('click', () => {
      row.remove();
      if (!container.querySelector('.import-request-header-row')) {
        container.innerHTML = '<div class="empty-headers">No headers configured</div>';
      }
    });
    container.appendChild(row);
  }

  importRequestConfig() {
    const headers = {};
    document.querySelectorAll('.import-request-header-row').forEach(row => {
      const name = row.querySelector('.request-header-name')?.value.trim();
      const value = row.querySelector('.request-header-value')?.value.trim();
      if (name && value) {
        headers[name] = value;
      }
    });
    return Object.keys(headers).length ? JSON.stringify({ headers }) : '';
  }

  async loadCollectionRecords() {
    const data = await this.request(`/json/collectionItems?uniqueId=${encodeURIComponent(this.selectedItem.uniqueId)}&limit=50&offset=0`);
    this.renderRecords(data.items || [], 'collection', 'records-tab-content');
  }

  async loadDatasetRecords() {
    const data = await this.request(`/json/datasetRecords?datasetId=${this.selectedItem.id}&limit=50&offset=0`);
    this.renderRecords(data.records || [], 'dataset', 'records-tab-content');
    this.renderSource(data.sourceText || '');
  }

  renderRecords(records, type, targetId) {
    const target = document.getElementById(targetId);
    if (!target) {
      return;
    }
    if (!records.length) {
      target.innerHTML = '<div class="data-empty-records"><i class="fa fa-inbox"></i><p>No records found.</p></div>';
      return;
    }
    const keys = type === 'dataset' ? [...new Set(records.flatMap(Object.keys))] : ['id', 'name', 'uniqueId', 'summary'];
    target.innerHTML = `<div class="data-records-table-wrap"><table class="data-records-table"><thead><tr>${keys.map(key => `<th>${this.escape(this.title(key))}</th>`).join('')}</tr></thead>
      <tbody>${records.map(record => `<tr>${keys.map(key => `<td>${this.escape(record[key] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  renderSource(sourceText) {
    const target = document.getElementById('source-tab-content');
    if (!target) {
      return;
    }
    if (!sourceText) {
      target.innerHTML = '<p class="data-panel-placeholder">Source content is unavailable.</p>';
      return;
    }
    target.innerHTML = `<p class="data-panel-placeholder">File content preview (up to 12,000 characters)</p><pre class="data-source-preview">${this.escape(sourceText)}</pre>`;
  }

  editorShell(title, icon, tabs) {
    return `<div class="data-native-editor">
      <header class="data-native-header"><div><i class="fa ${icon}"></i><h3>${this.escape(title)}</h3></div></header>
      <nav class="data-native-tabs">${tabs.map(([key, label, tabIcon]) => `<button type="button" class="${key === this.activeTab ? 'active' : ''}" data-native-tab="${key}"><i class="fa ${tabIcon}"></i>${label}</button>`).join('')}</nav>
      <div id="data-native-content" class="data-native-content"></div>
    </div>`;
  }

  bindEditorTabs(renderer) {
    document.querySelectorAll('[data-native-tab]').forEach(button => button.addEventListener('click', () => {
      if (!this.canLeave()) {
        return;
      }
      this.activeTab = button.dataset.nativeTab;
      document.querySelectorAll('[data-native-tab]').forEach(tab => tab.classList.toggle('active', tab === button));
      this.updateUrl();
      renderer();
    }));
  }

  activateAvailableTab(tabs) {
    if (!tabs.some(([name]) => name === this.activeTab)) {
      this.activeTab = 'overview';
    }
  }

  bindRemoveRows(container) {
    container.querySelectorAll('.remove-row').forEach(button => button.onclick = () => {
      button.closest('.data-editor-row').remove();
      this.dirty();
    });
  }

  bindDirty() {
    document.querySelectorAll('#data-editor-canvas input, #data-editor-canvas select, #data-editor-canvas textarea').forEach(input => {
      input.addEventListener('input', () => this.dirty());
      input.addEventListener('change', () => this.dirty());
    });
    document.querySelectorAll('[data-color-target]').forEach(color => color.addEventListener('input', () => {
      color.closest('label').querySelector(`input[name="${color.dataset.colorTarget}"]`).value = color.value;
    }));
  }

  async postAndReload(path, form, message) {
    const result = await this.post(path, form);
    this.isDirty = false;
    this.notify(message);
    if (this.selectedType === 'collection') {
      const collectionId = result.collection?.id || this.selectedItem.id;
      await this.loadCollections();
      const collection = this.collections.find(item => item.id === collectionId) || this.selectedItem;
      await this.selectCollection(collection, true);
    } else {
      await this.loadDatasets();
      await this.selectDataset(this.selectedItem.id, true);
    }
  }

  async post(path, form) {
    this.loading(true);
    try {
      return await this.request(path, { method: 'POST', body: form });
    } catch (error) {
      this.notify(error.message, true);
      throw error;
    } finally {
      this.loading(false);
    }
  }

  async request(path, options) {
    const response = await fetch(this.url(path), options);
    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error(`Invalid server response (${response.status})`);
    }
    if (!response.ok || data.error || data.success === false) {
      throw new Error(data.message || data.error || `Request failed (${response.status})`);
    }
    return data;
  }

  async reload() {
    if (!this.canLeave()) {
      return;
    }
    await Promise.all([this.loadCollections(), this.loadDatasets()]);
    if (this.selectedType === 'collection' && this.selectedItem) {
      this.selectCollection(this.selectedItem, true);
    } else if (this.selectedType === 'dataset' && this.selectedItem) {
      this.selectDataset(this.selectedItem.id, true);
    }
  }

  url(path) {
    return `${this.contextPath}${path}`;
  }

  requestedTab() {
    if (typeof window === 'undefined') {
      return '';
    }
    return new URL(window.location.href).searchParams.get('tab') || '';
  }

  updateUrl(view) {
    if (typeof window === 'undefined' || !window.history?.replaceState) {
      return;
    }
    const url = new URL(window.location.href);
    const selectedView = this.selectedType === 'collection' ? 'collections' : this.selectedType === 'dataset' ? 'datasets' : view;
    if (selectedView) {
      url.searchParams.set('view', selectedView);
    }
    url.searchParams.delete('collectionId');
    url.searchParams.delete('datasetId');
    url.searchParams.delete('uniqueId');
    url.searchParams.delete('tab');
    if (this.selectedType === 'collection' && this.selectedItem?.id) {
      url.searchParams.set('collectionId', this.selectedItem.id);
      url.searchParams.set('tab', this.activeTab);
    } else if (this.selectedType === 'dataset' && this.selectedItem?.id) {
      url.searchParams.set('datasetId', this.selectedItem.id);
      url.searchParams.set('tab', this.activeTab);
    }
    window.history.replaceState(window.history.state, '', url);
  }

  canLeave() {
    if (!this.isDirty) {
      return true;
    }
    if (confirm('You have unsaved changes. Continue without saving?')) {
      this.isDirty = false;
      return true;
    }
    return false;
  }

  dirty() {
    this.isDirty = true;
  }

  markActive() {
    document.querySelectorAll('#collections-list .data-list-item').forEach(row => row.classList.toggle('active', this.selectedType === 'collection' && Number(row.dataset.id) === Number(this.selectedItem?.id)));
    document.querySelectorAll('#datasets-list .data-list-item').forEach(row => row.classList.toggle('active', this.selectedType === 'dataset' && Number(row.dataset.id) === Number(this.selectedItem?.id)));
  }

  setCurrentLabel(label) {
    document.getElementById('editor-current-label').textContent = label;
  }

  formObject(form) {
    const values = {};
    new FormData(form).forEach((value, key) => {
      values[key] = value;
    });
    return values;
  }

  input(label, name, value = '', required = false, type = 'text') {
    return `<label>${label}${required ? ' <span class="required">*</span>' : ''}<input type="${type}" name="${name}" value="${this.escape(value || '')}" ${required ? 'required' : ''}></label>`;
  }

  textarea(label, name, value = '', rows = 4) {
    return `<label>${label}<textarea name="${name}" rows="${rows}">${this.escape(value || '')}</textarea></label>`;
  }

  checkbox(name, label, checked) {
    return `<label class="native-checkbox"><input type="checkbox" name="${name}" value="true" ${checked ? 'checked' : ''}>${label}</label>`;
  }

  options(values, selected, empty = false) {
    return `${empty ? '<option value="">Choose...</option>' : ''}${Object.entries(values).map(([value, label]) => `<option value="${this.escape(value)}" ${value === selected ? 'selected' : ''}>${this.escape(label)}</option>`).join('')}`;
  }

  stat(label, value, icon) {
    return `<div class="stat-card"><div class="stat-icon"><i class="fa ${icon}"></i></div><div><div class="stat-value">${this.escape(value ?? 0)}</div><div class="stat-label">${label}</div></div></div>`;
  }

  detail(label, value) {
    return `<div class="data-detail-row"><span>${label}</span><strong>${this.escape(value ?? '')}</strong></div>`;
  }

  info(label, value) {
    return `<div class="data-info-row"><span>${label}</span><strong>${value ?? ''}</strong></div>`;
  }

  loading(show) {
    this.loadingRequests = Math.max(0, this.loadingRequests + (show ? 1 : -1));
    document.getElementById('loading-indicator').style.display = this.loadingRequests ? 'block' : 'none';
  }

  showError(section, message) {
    const target = document.getElementById(`${section}-error`);
    target.textContent = message;
    target.style.display = 'block';
  }

  hideError(section) {
    const target = document.getElementById(`${section}-error`);
    target.textContent = '';
    target.style.display = 'none';
  }

  notify(message, error = false) {
    let notification = document.getElementById('data-editor-notification');
    if (!notification) {
      notification = document.createElement('div');
      notification.id = 'data-editor-notification';
      notification.setAttribute('role', 'status');
      document.body.appendChild(notification);
    }
    notification.textContent = message;
    notification.classList.toggle('error', error);
    notification.classList.add('visible');
    clearTimeout(this.notificationTimer);
    this.notificationTimer = setTimeout(() => notification.classList.remove('visible'), 5000);
  }

  bytes(value) {
    const bytes = Number(value) || 0;
    if (!bytes) {
      return '0 B';
    }
    const unit = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${Math.round(bytes / Math.pow(1024, unit) * 10) / 10} ${['B', 'KB', 'MB', 'GB'][unit]}`;
  }

  number(value) {
    return Number(value || 0).toLocaleString();
  }

  title(value) {
    return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
  }

  color(value) {
    return /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
  }

  escape(value) {
    const element = document.createElement('div');
    element.textContent = value == null ? '' : String(value);
    return element.innerHTML;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VisualDataEditor;
}
