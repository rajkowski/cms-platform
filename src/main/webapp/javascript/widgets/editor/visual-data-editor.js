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
    this.datasetRecords = [];
    this.collectionDetails = new Map();
    this.datasetStatusRefreshTimer = null;
    this.observedDatasetSynchronizations = new Set();
    this.dismissedDatasetSynchronizations = new Set();
  }

  init() {
    this.setupEvents();
    this.setupDarkMode();
    this.setupPanelVisibility();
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
    this.setupCollectionNameGeneration();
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

  setupPanelVisibility() {
    const container = document.getElementById('visual-data-editor-container');
    if (!container) {
      return;
    }
    const toggles = [
      {
        button: document.getElementById('toggle-left-panel'),
        hiddenClass: 'left-panel-hidden',
        storageKey: 'editor-left-panel-hidden',
        panelName: 'Left Panel'
      },
      {
        button: document.getElementById('toggle-right-panel'),
        hiddenClass: 'right-panel-hidden',
        storageKey: 'editor-right-panel-hidden',
        panelName: 'Right Panel'
      }
    ];
    toggles.forEach(toggle => {
      if (!toggle.button) {
        return;
      }
      const update = isHidden => {
        container.classList.toggle(toggle.hiddenClass, isHidden);
        toggle.button.setAttribute('aria-pressed', String(!isHidden));
        toggle.button.setAttribute('aria-label', `${isHidden ? 'Show' : 'Hide'} ${toggle.panelName}`);
        toggle.button.setAttribute('title', `${isHidden ? 'Show' : 'Hide'} ${toggle.panelName}`);
      };
      update(localStorage.getItem(toggle.storageKey) === 'true');
      toggle.button.addEventListener('click', () => {
        const isHidden = !container.classList.contains(toggle.hiddenClass);
        update(isHidden);
        localStorage.setItem(toggle.storageKey, String(isHidden));
      });
    });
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
        <span class="collection-color-swatch" title="Header background color" aria-label="Header background color: ${this.escapeAttribute(item.headerBgColor || 'Default')}"></span>
        <div class="data-list-item-icon"><i class="fa ${this.escapeAttribute(this.fontAwesomeIconClass(item.icon) || 'fa-folder')}"></i></div>
        <div class="data-list-item-content">
          <div class="data-list-item-title">${this.escape(item.name)}</div>
          <div class="data-list-item-meta">${this.number(item.itemCount)} items</div>
        </div>
      </li>`).join('');
    list.querySelectorAll('[data-id]').forEach(row => {
      const collection = this.collections.find(item => item.id === Number(row.dataset.id));
      row.querySelector('.collection-color-swatch').style.backgroundColor = collection?.headerBgColor || 'transparent';
    });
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
    this.stopDatasetStatusRefresh();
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
    this.stopDatasetStatusRefresh();
    this.selectedType = 'dataset';
    if (!preserveTab) {
      this.activeTab = 'overview';
    }
    this.datasetRecords = [];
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
      ['categories', 'Categories', 'fa-tags'],
      ['fields', 'Fields', 'fa-th'],
      ['columns', 'Columns', 'fa-columns'],
      ['theme', 'Theme', 'fa-palette'],
      ['tabs', 'Menu', 'fa-th-list'],
      ['relationships', 'Relationships', 'fa-link']
    ];
    this.activateAvailableTab(tabs);
    canvas.innerHTML = this.editorShell(item.name, this.fontAwesomeIconClass(item.icon) || 'fa-folder', tabs);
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
      this.bindCollectionSettings();
      document.getElementById('collection-settings-form')?.addEventListener('submit', event => this.submitCollection(event, 'settings'));
    } else if (this.activeTab === 'permissions') {
      document.getElementById('collection-permissions-form')?.addEventListener('submit', event => this.submitCollection(event, 'permissions'));
    } else if (this.activeTab === 'theme') {
      document.getElementById('collection-theme-form')?.addEventListener('submit', event => this.submitCollection(event, 'theme'));
      this.bindCollectionThemePreview();
    } else if (this.activeTab === 'tabs') {
      this.bindCollectionTabs();
    } else if (this.activeTab === 'categories') {
      this.bindCategories();
    } else if (this.activeTab === 'columns') {
      this.bindCollectionColumns();
    } else if (this.activeTab === 'fields') {
      this.bindCollectionFields();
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
        ${this.input('Unique ID', 'uniqueId', item.uniqueId, true)}
        ${this.iconInput('Icon', 'icon', item.icon, true)}
        ${this.linkInput('Listings Link', 'listingsLink', item.listingsLink)}
        ${this.input('Default Item Link Text', 'itemUrlText', item.itemUrlText)}
        ${this.textarea('Description', 'description', item.description)}
        <div class="data-form-toggles">${this.checkbox('showSearch', 'Show search on the item page', item.showSearch)}
        ${this.checkbox('showListingsLink', 'Show listings link to return to the records', item.showListingsLink)}</div>
      </section>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Settings</button></div>
    </form>`;
  }

  bindCollectionSettings() {
    const form = document.getElementById('collection-settings-form');
    if (!form) {
      return;
    }
    form.querySelectorAll('[data-browse-icon]').forEach(button => button.addEventListener('click', () => {
      const field = button.closest('.data-icon-field');
      const input = field.querySelector('input[name="icon"]');
      const currentIcon = this.fontAwesomeIconClass(input.value);
      window.iconPickerModal?.show(icon => {
        input.value = button.dataset.iconValueFormat === 'name' ? this.fontAwesomeIconName(icon) : icon;
        field.querySelector('.data-icon-preview').innerHTML = this.iconPreview(input.value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, currentIcon);
    }));
    form.querySelector('[name="icon"]')?.addEventListener('input', event => {
      event.target.closest('.data-icon-field').querySelector('.data-icon-preview').innerHTML = this.iconPreview(event.target.value);
    });
    form.querySelectorAll('[data-browse-link]').forEach(button => button.addEventListener('click', () => {
      const input = button.closest('.data-link-field').querySelector('input[name="listingsLink"]');
      window.pageLinkPickerModal?.show(link => {
        input.value = link;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, input.value);
    }));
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
      </section>
      <section class="data-editor-card"><h4>Group Permissions</h4>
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
    const tabs = (this.selectedItem.tabs || []).filter(tab => tab.enabled !== false).sort((left, right) => Number(left.order || 0) - Number(right.order || 0));
    const previewTabs = tabs.length ? tabs.slice(0, 4) : [{ name: 'Overview' }, { name: 'Details' }, { name: 'Related' }];
    return `<form id="collection-theme-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Collection Theme</h4>
      <div class="collection-theme-preview" aria-label="Live collection header preview">
        <div class="collection-theme-preview-heading">
          <span>Header Preview</span>
          <small>Hover the navigation to preview hover colors</small>
        </div>
        <div class="collection-theme-preview-header item-menu menu-bar">
          <div class="collection-theme-preview-main">
            <div class="collection-theme-preview-logo"><i class="fa fa-folder"></i></div>
            <div class="collection-theme-preview-title">
              <strong>Example Item</strong>
              ${this.selectedItem.showListingsLink !== false ? `<a href="#">${this.escape(this.selectedItem.name || 'Collection')}</a>` : ''}
            </div>
            <nav aria-label="Preview collection navigation">
              <ul>${previewTabs.map((tab, index) => `<li class="${index === 0 ? 'is-selected' : ''}"><a href="#">${this.escape(tab.name || `Tab ${index + 1}`)}</a></li>`).join('')}</ul>
            </nav>
          </div>
          <div class="collection-theme-preview-tools">
            ${this.selectedItem.allowsGuests === false ? '<span class="collection-theme-preview-private">PRIVATE</span>' : ''}
            ${this.selectedItem.showSearch ? '<div class="collection-theme-preview-search"><input type="search" placeholder="Search" tabindex="-1"><button type="button">Search</button></div>' : ''}
            <button type="button" class="collection-theme-preview-admin" aria-label="Collection settings"><i class="fa fa-cog"></i></button>
          </div>
        </div>
      </div>
      <div class="data-color-grid">${fields.map(([name, label]) => `<label>${label}<span class="data-color-field"><input type="color" value="${this.color(this.selectedItem[name])}" data-color-target="${name}"><input name="${name}" type="text" value="${this.escape(this.selectedItem[name] || '')}" placeholder="#000000"></span></label>`).join('')}</div>
      </section><div class="data-form-actions"><button class="button success radius" type="submit">Save Theme</button></div></form>`;
  }

  collectionTabs() {
    const tabs = Array.isArray(this.selectedItem.tabs) ? this.selectedItem.tabs : [];
    return `<section class="data-panel-body data-editor-card"><div class="data-card-heading"><h4>Collection Item Menu Tabs</h4><button id="add-collection-tab" class="button tiny primary radius no-gap" type="button">Add Tab</button></div>
      <div id="collection-tabs-list">${tabs.map(tab => this.collectionTabRow(tab)).join('')}</div>
      <div id="collection-tabs-empty" class="collection-tabs-empty" ${tabs.length ? 'hidden' : ''}>
        <i class="fa fa-th-list"></i>
        <strong>No menu tabs yet</strong>
        <span>Add a tab to create navigation for this collection.</span>
      </div>
      <div class="data-form-actions"><button id="save-collection-tabs" class="button success radius" type="button">Save Tabs</button></div></section>`;
  }

  collectionTabRow(tab = {}) {
    return `<div class="data-editor-row collection-tab-row" data-id="${tab.id || -1}">
      <input class="tab-enabled" type="checkbox" title="Enabled" ${tab.enabled !== false ? 'checked' : ''}>
      <input class="tab-order" type="number" min="0" value="${tab.order || ''}" title="Order">
      <input class="tab-name" type="text" value="${this.escape(tab.name || '')}" placeholder="Tab name">
      <input class="tab-link" type="text" value="${this.escape(tab.link || '')}" placeholder="/documents, /videos, /chat, /members">
      <button class="button tiny alert remove-row no-gap" type="button"><i class="fa fa-trash"></i></button>
    </div>`;
  }

  collectionCategories() {
    const categories = Array.isArray(this.selectedItem.categories) ? this.selectedItem.categories : [];
    return `<div class="data-panel-body"><section class="data-editor-card"><div class="data-card-heading"><h4>Categories</h4><button id="new-category-btn" class="button tiny primary radius no-gap" type="button">Add Category</button></div>
      <div id="category-list">${categories.map(category => this.categoryCard(category)).join('')}</div>
      <div id="collection-categories-empty" class="collection-categories-empty" ${categories.length ? 'hidden' : ''}>
        <i class="fa fa-tags"></i>
        <strong>No categories yet</strong>
        <span>Add a category to organize the records in this collection.</span>
      </div></section><section id="category-form-host"></section></div>`;
  }

  categoryCard(category = {}) {
    const icon = category.icon
      ? `<span class="category-card-icon" title="Category icon"><i class="fa ${this.escapeAttribute(category.icon)}"></i></span>`
      : '';
    const swatch = category.headerBgColor && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(category.headerBgColor)
      ? `<span class="category-card-color" style="background-color:${category.headerBgColor}" title="Header background ${this.escapeAttribute(category.headerBgColor)}" aria-label="Header background ${this.escapeAttribute(category.headerBgColor)}"></span>`
      : '';
    return `<div class="data-editor-row category-card" data-category-id="${category.id || -1}">
      <div class="category-card-summary">${swatch}${icon}<div><strong>${this.escape(category.name || 'New category')}</strong><small>${this.escape(category.description || '')}</small></div></div>
      <button class="button tiny secondary edit-category no-gap" type="button">Edit</button><button class="button tiny alert delete-category no-gap" type="button">Delete</button>
    </div>`;
  }

  collectionColumns() {
    const activeNames = (this.selectedItem.activeTableColumns || []).map(name => String(name));
    const activeSet = new Set(activeNames);
    const columns = (this.selectedItem.tableColumns || []).map(column => ({
      name: String(column.name || ''),
      label: String(column.label || column.name || ''),
      custom: Boolean(column.custom)
    })).filter(column => column.name);
    activeNames.forEach(name => {
      if (!columns.some(column => column.name === name)) {
        columns.push({ name, label: name, custom: false });
      }
    });
    const selected = activeNames.map(name => columns.find(column => column.name === name)).filter(Boolean);
    const available = columns.filter(column => !activeSet.has(column.name));
    return `<form id="collection-columns-form" class="data-panel-body data-editor-form"><section class="data-editor-card">
      <div class="collection-columns-titlebar"><div><h4>Visible Table Columns</h4><p class="help-text">Choose the fields displayed in collection table views.</p></div><button class="button success radius" type="submit">Save Columns</button></div>
      <div class="collection-columns-layout">
        <section class="collection-columns-pane selected-columns-pane" aria-labelledby="selected-columns-title">
          <div class="collection-columns-heading"><div><h5 id="selected-columns-title">Columns to include</h5><p>Drag rows or use the arrows to set the display order.</p></div><span class="collection-columns-count selected">${selected.length}</span></div>
          <div id="selected-collection-columns" class="collection-columns-list selected" role="list" aria-label="Columns included in table views">
            ${selected.map((column, index) => this.collectionColumnRow(column, true, index, selected.length)).join('')}
            <p class="collection-columns-empty" ${selected.length ? 'hidden' : ''}>Add columns from the available fields.</p>
          </div>
        </section>
        <section class="collection-columns-pane available-columns-pane" aria-labelledby="available-columns-title">
          <div class="collection-columns-heading"><div><h5 id="available-columns-title">Available columns</h5><p>Add a field to include it in the table.</p></div><span class="collection-columns-count available">${available.length}</span></div>
          <label class="collection-column-search"><i class="fa fa-search" aria-hidden="true"></i><input id="collection-column-search" type="search" placeholder="Search available columns..." aria-label="Search available columns" autocomplete="off"></label>
          <div id="available-collection-columns" class="collection-columns-list available" role="list" aria-label="Available table columns">
            ${available.map(column => this.collectionColumnRow(column, false)).join('')}
            <p class="collection-columns-no-results" hidden>No columns match your search.</p>
          </div>
        </section>
      </div>
      </section></form>`;
  }

  collectionColumnRow(column, selected, index = 0, selectedCount = 0) {
    const name = this.escapeAttribute(column.name);
    const label = this.escape(column.label || column.name);
    const ariaLabel = this.escapeAttribute(column.label || column.name);
    const fieldType = column.custom ? 'Custom field' : 'Standard field';
    if (!selected) {
      return `<div class="collection-column-row available" role="listitem" data-column-name="${name}" data-column-label="${ariaLabel}" data-column-custom="${column.custom}">
        <button type="button" class="collection-column-add" data-column-action="add" aria-label="Add ${ariaLabel}"><i class="fa fa-plus" aria-hidden="true"></i></button>
        <span class="collection-column-details"><strong>${label}</strong><small>${fieldType}</small></span>
      </div>`;
    }
    return `<div class="collection-column-row selected" role="listitem" draggable="true" data-column-name="${name}" data-column-label="${ariaLabel}" data-column-custom="${column.custom}">
      <input type="hidden" name="column" value="${name}">
      <span class="collection-column-grip" aria-hidden="true"><i class="fa fa-grip-vertical"></i></span>
      <span class="collection-column-position" aria-hidden="true">${index + 1}</span>
      <span class="collection-column-details"><strong>${label}</strong><small>${fieldType}</small></span>
      <span class="collection-column-actions">
        <button type="button" data-column-action="up" aria-label="Move ${ariaLabel} up" ${index === 0 ? 'disabled' : ''}><i class="fa fa-arrow-up" aria-hidden="true"></i></button>
        <button type="button" data-column-action="down" aria-label="Move ${ariaLabel} down" ${index === selectedCount - 1 ? 'disabled' : ''}><i class="fa fa-arrow-down" aria-hidden="true"></i></button>
        <button type="button" class="collection-column-remove" data-column-action="remove" aria-label="Remove ${ariaLabel}"><i class="fa fa-times" aria-hidden="true"></i></button>
      </span>
    </div>`;
  }

  bindCollectionColumns() {
    const form = document.getElementById('collection-columns-form');
    if (!form) {
      return;
    }
    form.addEventListener('submit', event => this.saveColumns(event));

    const selectedList = form.querySelector('#selected-collection-columns');
    const availableList = form.querySelector('#available-collection-columns');
    const search = form.querySelector('#collection-column-search');
    let draggedRow = null;

    const columnFromRow = row => ({
      name: row.dataset.columnName || '',
      label: row.dataset.columnLabel || row.dataset.columnName || '',
      custom: row.dataset.columnCustom === 'true'
    });
    const refresh = () => {
      const rows = [...selectedList.querySelectorAll('.collection-column-row.selected')];
      rows.forEach((row, index) => {
        row.querySelector('.collection-column-position').textContent = String(index + 1);
        row.querySelector('[data-column-action="up"]').disabled = index === 0;
        row.querySelector('[data-column-action="down"]').disabled = index === rows.length - 1;
      });
      form.querySelector('.collection-columns-count.selected').textContent = String(rows.length);
      selectedList.querySelector('.collection-columns-empty').hidden = rows.length > 0;
      const availableRows = [...availableList.querySelectorAll('.collection-column-row.available')];
      form.querySelector('.collection-columns-count.available').textContent = String(availableRows.length);
      const query = search.value.trim().toLocaleLowerCase();
      let visibleCount = 0;
      availableRows.forEach(row => {
        const fieldType = row.dataset.columnCustom === 'true' ? 'custom field' : 'standard field';
        const visible = !query || `${row.dataset.columnLabel} ${row.dataset.columnName} ${fieldType}`.toLocaleLowerCase().includes(query);
        row.hidden = !visible;
        if (visible) {
          visibleCount += 1;
        }
      });
      const noResults = availableList.querySelector('.collection-columns-no-results');
      noResults.textContent = availableRows.length === 0 ? 'All available columns are included.' : 'No columns match your search.';
      noResults.hidden = visibleCount > 0;
    };

    form.addEventListener('click', event => {
      const action = event.target.closest('[data-column-action]');
      if (!action) {
        return;
      }
      const row = action.closest('.collection-column-row');
      if (action.dataset.columnAction === 'add') {
        const column = columnFromRow(row);
        selectedList.querySelector('.collection-columns-empty').insertAdjacentHTML('beforebegin', this.collectionColumnRow(column, true));
        row.remove();
      } else if (action.dataset.columnAction === 'remove') {
        const column = columnFromRow(row);
        availableList.querySelector('.collection-columns-no-results').insertAdjacentHTML('beforebegin', this.collectionColumnRow(column, false));
        row.remove();
      } else {
        const rows = [...selectedList.querySelectorAll('.collection-column-row.selected')];
        const index = rows.indexOf(row);
        const nextIndex = index + (action.dataset.columnAction === 'up' ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < rows.length) {
          if (nextIndex < index) {
            selectedList.insertBefore(row, rows[nextIndex]);
          } else {
            selectedList.insertBefore(row, rows[nextIndex].nextSibling);
          }
        }
      }
      if (event.target.classList.contains('custom-field-label') && row.querySelector('.custom-field-name')) {
        row.querySelector('.field-item-reference').textContent = row.querySelector('.custom-field-name').value.trim() || 'reference-name';
      } else if (event.target.classList.contains('custom-field-name')) {
        row.querySelector('.field-item-reference').textContent = event.target.value.trim() || 'reference-name';
      }
      refresh();
      this.dirty();
    });
    search.addEventListener('input', refresh);
    selectedList.addEventListener('dragstart', event => {
      draggedRow = event.target.closest('.collection-column-row.selected');
      if (draggedRow) {
        draggedRow.classList.add('dragging');
        event.dataTransfer.effectAllowed = 'move';
      }
    });
    selectedList.addEventListener('dragover', event => {
      if (!draggedRow) {
        return;
      }
      event.preventDefault();
      const target = event.target.closest('.collection-column-row.selected');
      if (!target || target === draggedRow) {
        return;
      }
      const bounds = target.getBoundingClientRect();
      selectedList.insertBefore(draggedRow, event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling);
    });
    selectedList.addEventListener('dragend', () => {
      if (draggedRow) {
        draggedRow.classList.remove('dragging');
        draggedRow = null;
        refresh();
        this.dirty();
      }
    });
    refresh();
  }

  collectionFields() {
    const fields = Array.isArray(this.selectedItem.customFields) ? this.selectedItem.customFields : [];
    return `<form id="collection-fields-form" class="data-panel-body data-editor-form">
      <section class="data-editor-card">
        <div class="data-card-heading">
          <div><h4>Custom Fields</h4><p class="help-text">Add fields to the forms used when creating and editing collection records.</p></div>
          <div class="data-card-heading-actions">
            <button id="discover-custom-fields" class="button tiny secondary radius" type="button"><i class="fa fa-magic"></i> Find Fields in Records</button>
            <button id="add-custom-field" class="button tiny primary radius" type="button"><i class="fa fa-plus"></i> Add Field</button>
          </div>
        </div>
        <div id="custom-fields-list" class="fields-list">
          ${fields.map((field, index) => this.collectionFieldRow(field, index)).join('')}
        </div>
        <div id="custom-fields-empty" class="custom-fields-empty" ${fields.length ? 'hidden' : ''}>
          <i class="fa fa-list-ul"></i>
          <strong>No custom fields yet</strong>
          <span>Add a field to collect additional information for each record.</span>
        </div>
        <section id="custom-field-discovery" class="custom-field-discovery" aria-live="polite" hidden>
          <div class="custom-field-discovery-heading">
            <div><h5>Fields found in records</h5><p class="help-text">Choose the fields to add to this collection. Your existing records will not be changed.</p></div>
            <label class="native-checkbox"><input id="select-all-discovered-fields" type="checkbox" checked>Select all</label>
          </div>
          <div id="discovered-custom-fields-list" class="discovered-custom-fields-list"></div>
          <div class="custom-field-discovery-actions"><button id="add-discovered-custom-fields" class="button tiny success radius" type="button"><i class="fa fa-plus"></i> Add Selected Fields</button></div>
        </section>
        <div id="custom-fields-error" class="custom-fields-error" role="alert" hidden></div>
        <details class="custom-fields-json-preview">
          <summary>JSON preview</summary>
          <pre id="custom-fields-json-preview"></pre>
        </details>
        <textarea name="customFields" id="custom-fields-json" hidden>${this.escape(JSON.stringify(fields))}</textarea>
      </section>
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Custom Fields</button></div>
    </form>`;
  }

  collectionFieldRow(field = {}, index = 0) {
    const type = field.type || 'text';
    const types = [
      ['text', 'Single-line text'],
      ['textarea', 'Multi-line text'],
      ['html', 'HTML / rich text'],
      ['list', 'Select list'],
      ['multi-select list', 'Multi-select list']
    ];
    const usesList = type === 'list' || type === 'multi-select list';
    const supportedType = types.some(([value]) => value === type) ? type : 'text';
    return `<article class="field-item" data-field-index="${index}" data-generate-field-name="${field.name ? 'false' : 'true'}" draggable="true">
      <div class="field-item-header">
        <span class="field-item-handle" aria-label="Drag to reorder field" title="Drag to reorder"><i class="fa fa-grip-vertical"></i></span>
        <button class="field-item-title" type="button" data-field-action="toggle" aria-expanded="false">
          <strong class="field-item-label">${this.escape(field.label || 'New field')}</strong>
          <span class="field-type-badge">${this.escape(types.find(([value]) => value === supportedType)?.[1] || supportedType)}</span>
          <code class="field-item-reference">${this.escape(field.name || 'reference-name')}</code>
          <i class="fa fa-chevron-down field-item-chevron"></i>
        </button>
        <div class="field-item-actions">
          <button class="button tiny secondary no-gap" type="button" data-field-action="up" aria-label="Move field up" title="Move up"><i class="fa fa-arrow-up"></i></button>
          <button class="button tiny secondary no-gap" type="button" data-field-action="down" aria-label="Move field down" title="Move down"><i class="fa fa-arrow-down"></i></button>
          <button class="button tiny alert no-gap" type="button" data-field-action="remove" aria-label="Remove field" title="Remove"><i class="fa fa-trash"></i></button>
        </div>
      </div>
      <div class="field-item-details">
        <label>Display label <span class="required">*</span><input class="custom-field-label" type="text" value="${this.escapeAttribute(field.label || '')}" placeholder="e.g. Open" required></label>
        <label>Reference name <span class="required">*</span><input class="custom-field-name" type="text" maxlength="255" value="${this.escapeAttribute(field.name || '')}" placeholder="generated-from-label" required></label>
        <label>Field type<select class="custom-field-type">${types.map(([value, label]) => `<option value="${value}" ${value === supportedType ? 'selected' : ''}>${this.escape(label)}</option>`).join('')}</select></label>
        <label class="custom-field-options" ${usesList ? '' : 'hidden'}>List choices <span class="required">*</span>
          <input class="custom-field-list" type="text" value="${this.escapeAttribute(field.list || '')}" placeholder="choice1=Choice 1, choice2=Choice 2" ${usesList ? 'required' : 'disabled'}>
          <small class="help-text">Comma-separated values, or use <code>value=Display Name</code>.</small>
        </label>
      </div>
    </article>`;
  }

  bindCollectionFields() {
    const form = document.getElementById('collection-fields-form');
    if (!form) {
      return;
    }
    const list = form.querySelector('#custom-fields-list');
    const refresh = () => this.refreshCollectionFields(form);
    let draggedRow = null;
    let dragHandleRow = null;
    form.querySelector('#add-custom-field').addEventListener('click', () => {
      list.insertAdjacentHTML('beforeend', this.collectionFieldRow({}, list.children.length));
      this.dirty();
      refresh();
      list.lastElementChild.querySelector('[data-field-action="toggle"]').setAttribute('aria-expanded', 'true');
      list.lastElementChild.classList.add('expanded');
      list.lastElementChild.querySelector('.custom-field-label').focus();
    });
    form.querySelector('#discover-custom-fields').addEventListener('click', () => this.discoverCustomFields(form));
    form.querySelector('#select-all-discovered-fields').addEventListener('change', event => {
      form.querySelectorAll('input[name="discoveredCustomField"]').forEach(input => {
        input.checked = event.currentTarget.checked;
      });
    });
    form.querySelector('#add-discovered-custom-fields').addEventListener('click', () => this.addDiscoveredCustomFields(form));
    list.addEventListener('input', event => {
      const row = event.target.closest('.field-item');
      if (!row) {
        return;
      }
      if (event.target.classList.contains('custom-field-label')) {
        row.querySelector('.field-item-label').textContent = event.target.value.trim() || 'New field';
        if (row.dataset.generateFieldName === 'true') {
          row.querySelector('.custom-field-name').value = this.generateReferenceName(event.target.value);
        }
      } else if (event.target.classList.contains('custom-field-name')) {
        row.dataset.generateFieldName = 'false';
      }
      refresh();
    });
    list.addEventListener('change', event => {
      if (event.target.classList.contains('custom-field-type')) {
        const row = event.target.closest('.field-item');
        const usesList = event.target.value === 'list' || event.target.value === 'multi-select list';
        const options = row.querySelector('.custom-field-options');
        const optionsInput = row.querySelector('.custom-field-list');
        options.hidden = !usesList;
        optionsInput.disabled = !usesList;
        optionsInput.required = usesList;
        refresh();
      }
    });
    list.addEventListener('click', event => {
      const action = event.target.closest('[data-field-action]');
      if (!action) {
        return;
      }
      const row = action.closest('.field-item');
      if (action.dataset.fieldAction === 'toggle') {
        const expanded = !row.classList.contains('expanded');
        row.classList.toggle('expanded', expanded);
        action.setAttribute('aria-expanded', String(expanded));
      } else if (action.dataset.fieldAction === 'remove') {
        if (!confirm('Delete this custom field?')) {
          return;
        }
        row.remove();
      } else {
        const sibling = action.dataset.fieldAction === 'up' ? row.previousElementSibling : row.nextElementSibling;
        if (sibling) {
          if (action.dataset.fieldAction === 'up') {
            list.insertBefore(row, sibling);
          } else {
            list.insertBefore(sibling, row);
          }
        }
      }
      this.dirty();
      refresh();
    });
    list.addEventListener('pointerdown', event => {
      dragHandleRow = event.target.closest('.field-item-handle')?.closest('.field-item') || null;
    });
    list.addEventListener('pointerup', () => {
      if (!draggedRow) {
        dragHandleRow = null;
      }
    });
    list.addEventListener('dragstart', event => {
      const sourceRow = event.target.closest('.field-item');
      if (!dragHandleRow || sourceRow !== dragHandleRow) {
        event.preventDefault();
        dragHandleRow = null;
        return;
      }
      draggedRow = dragHandleRow;
      draggedRow.classList.add('dragging');
      event.dataTransfer?.setData('text/plain', draggedRow.dataset.fieldIndex);
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        const bounds = draggedRow.getBoundingClientRect();
        event.dataTransfer.setDragImage(
          draggedRow,
          Math.max(0, Math.min(event.clientX - bounds.left, bounds.width)),
          Math.max(0, Math.min(event.clientY - bounds.top, bounds.height))
        );
      }
    });
    list.addEventListener('dragover', event => {
      if (!draggedRow) {
        return;
      }
      const target = event.target.closest('.field-item');
      if (!target || target === draggedRow) {
        return;
      }
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
      const bounds = target.getBoundingClientRect();
      list.insertBefore(draggedRow, event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling);
    });
    list.addEventListener('drop', event => {
      if (!draggedRow) {
        return;
      }
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
      draggedRow.classList.remove('dragging');
      draggedRow = null;
      dragHandleRow = null;
      this.dirty();
      refresh();
    });
    list.addEventListener('dragend', () => {
      if (!draggedRow) {
        return;
      }
      draggedRow.classList.remove('dragging');
      draggedRow = null;
      dragHandleRow = null;
      this.dirty();
      refresh();
    });
    form.addEventListener('submit', event => this.saveCustomFields(event));
    refresh();
  }

  async discoverCustomFields(form) {
    const button = form.querySelector('#discover-custom-fields');
    const discovery = form.querySelector('#custom-field-discovery');
    const resultList = form.querySelector('#discovered-custom-fields-list');
    button.disabled = true;
    button.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Finding Fields...';
    try {
      const details = await this.request(`/json/collectionDetails?uniqueId=${encodeURIComponent(this.selectedItem.uniqueId)}&includeRecordCustomFields=true`);
      this.selectedItem.recordCustomFields = details.recordCustomFields || [];
      const configuredNames = new Set([...form.querySelectorAll('.custom-field-name')]
        .map(input => input.value.trim().toLocaleLowerCase()).filter(Boolean));
      const candidates = this.selectedItem.recordCustomFields.filter(field =>
        field?.name && !configuredNames.has(field.name.trim().toLocaleLowerCase()));
      if (!candidates.length) {
        discovery.hidden = true;
        this.notify('No additional fields were found in the collection records.');
        return;
      }
      resultList.innerHTML = candidates.map((field, index) => {
        const label = field.label?.trim() || this.title(field.name);
        const type = field.type || 'text';
        return `<label class="discovered-custom-field">
          <input type="checkbox" name="discoveredCustomField" value="${index}" checked>
          <span><strong>${this.escape(label)}</strong><code>${this.escape(field.name)}</code></span>
          <small>${this.escape(type)}</small>
        </label>`;
      }).join('');
      form.querySelector('#select-all-discovered-fields').checked = true;
      discovery.dataset.candidates = JSON.stringify(candidates);
      discovery.hidden = false;
      discovery.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
      discovery.hidden = true;
      this.notify(error.message, true);
    } finally {
      button.disabled = false;
      button.innerHTML = '<i class="fa fa-magic"></i> Find Fields in Records';
    }
  }

  addDiscoveredCustomFields(form) {
    const discovery = form.querySelector('#custom-field-discovery');
    const candidates = JSON.parse(discovery.dataset.candidates || '[]');
    const selectedIndexes = [...form.querySelectorAll('input[name="discoveredCustomField"]:checked')]
      .map(input => Number(input.value));
    const list = form.querySelector('#custom-fields-list');
    const configuredNames = new Set([...form.querySelectorAll('.custom-field-name')]
      .map(input => input.value.trim().toLocaleLowerCase()).filter(Boolean));
    let added = 0;
    selectedIndexes.forEach(index => {
      const candidate = candidates[index];
      if (!candidate || configuredNames.has(candidate.name.trim().toLocaleLowerCase())) {
        return;
      }
      list.insertAdjacentHTML('beforeend', this.collectionFieldRow({
        label: candidate.label?.trim() || this.title(candidate.name),
        name: candidate.name,
        type: candidate.type || 'text'
      }, list.children.length));
      configuredNames.add(candidate.name.trim().toLocaleLowerCase());
      added += 1;
    });
    if (!added) {
      this.notify('Choose at least one field to add.');
      return;
    }
    discovery.hidden = true;
    this.dirty();
    this.refreshCollectionFields(form);
    this.notify(`${added} custom field${added === 1 ? '' : 's'} added. Review and save the changes.`);
  }

  refreshCollectionFields(form) {
    const rows = [...form.querySelectorAll('#custom-fields-list .field-item')];
    const fields = rows.map(row => {
      const field = {
        label: row.querySelector('.custom-field-label').value.trim(),
        name: row.querySelector('.custom-field-name').value.trim(),
        type: row.querySelector('.custom-field-type').value
      };
      if (field.type === 'list' || field.type === 'multi-select list') {
        field.list = row.querySelector('.custom-field-list').value.trim();
      }
      return field;
    });
    const json = JSON.stringify(fields, null, 2);
    form.querySelector('#custom-fields-json').value = json;
    form.querySelector('#custom-fields-json-preview').textContent = json;
    form.querySelector('#custom-fields-empty').hidden = rows.length > 0;
    rows.forEach((row, index) => {
      row.dataset.fieldIndex = String(index);
      row.querySelector('[data-field-action="up"]').disabled = index === 0;
      row.querySelector('[data-field-action="down"]').disabled = index === rows.length - 1;
      const selectedType = row.querySelector('.custom-field-type').selectedOptions[0];
      row.querySelector('.field-type-badge').textContent = selectedType.textContent;
      row.querySelector('.field-item-reference').textContent = row.querySelector('.custom-field-name').value.trim() || 'reference-name';
    });
    const names = new Set();
    let duplicateName = '';
    rows.forEach(row => {
      const input = row.querySelector('.custom-field-name');
      const name = input.value.trim().toLocaleLowerCase();
      if (name && names.has(name)) {
        duplicateName = input.value.trim();
        input.setCustomValidity('Field names must be unique.');
      } else {
        input.setCustomValidity('');
      }
      names.add(name);
    });
    const error = form.querySelector('#custom-fields-error');
    error.hidden = !duplicateName;
    error.textContent = duplicateName ? `The form name "${duplicateName}" is used more than once.` : '';
  }

  collectionRelationships() {
    const relationships = Array.isArray(this.selectedItem.relationships) ? this.selectedItem.relationships : [];
    const relatedIds = new Set(relationships.map(item => item.collectionId === this.selectedItem.id ? item.relatedCollectionId : item.collectionId));
    return `<div class="data-panel-body"><section class="data-editor-card"><h4>Relationships</h4>
      <form id="add-relationship-form" class="inline-form"><select name="relatedCollectionId" required><option value="">Choose a collection...</option>
        ${this.collections.filter(item => !relatedIds.has(item.id)).map(item => `<option value="${item.id}">${this.escape(item.name)}</option>`).join('')}</select>
        <button class="button primary radius no-gap" type="submit">Add Relationship</button></form>
      <div id="relationship-list">${relationships.map(item => `<div class="data-editor-row relationship-row" data-relationship-id="${item.id}"><i class="fa fa-folder"></i><strong>${this.escape(item.relatedName)}</strong><button class="button tiny alert delete-relationship no-gap" type="button">Remove</button></div>`).join('')}</div>
      <div id="collection-relationships-empty" class="collection-relationships-empty" ${relationships.length ? 'hidden' : ''}>
        <i class="fa fa-link"></i>
        <strong>No relationships yet</strong>
        <span>Add a relationship to connect this collection with another collection.</span>
      </div>
      </section></div>`;
  }

  renderCollectionSidePanel() {
    document.getElementById('records-tab-content').innerHTML = '<p class="data-panel-placeholder">Loading items...</p>';
    document.getElementById('source-tab-content').innerHTML = '<p class="data-panel-placeholder">Source content is unavailable for collections.</p>';
  }

  bindCollectionTabs() {
    const list = document.getElementById('collection-tabs-list');
    const refresh = () => {
      document.getElementById('collection-tabs-empty').hidden = list.children.length > 0;
    };
    document.getElementById('add-collection-tab').addEventListener('click', () => {
      list.insertAdjacentHTML('beforeend', this.collectionTabRow({ id: -1, order: list.children.length + 1, enabled: true }));
      this.bindRemoveRows(list, refresh);
      refresh();
      this.dirty();
    });
    this.bindRemoveRows(list, refresh);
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
        ${this.iconInput('Icon', 'icon', category.icon)}${this.colorInput('Header Background', 'headerBgColor', category.headerBgColor)}${this.colorInput('Header Text', 'headerTextColor', category.headerTextColor)}
        ${this.input('Default Item Link Text', 'itemUrlText', category.itemUrlText, false, 'text', 'View Site')}<div class="data-form-actions"><button class="button success radius" type="submit">Save Category</button></div></form>`;
      const categoryForm = document.getElementById('category-form');
      const nameInput = categoryForm.querySelector('[name="name"]');
      const uniqueIdInput = categoryForm.querySelector('[name="uniqueId"]');
      if (!category.id) {
        nameInput.addEventListener('input', () => {
          if (uniqueIdInput.dataset.edited !== 'true') {
            uniqueIdInput.value = this.generateReferenceName(nameInput.value);
          }
        });
        uniqueIdInput.addEventListener('input', () => {
          uniqueIdInput.dataset.edited = 'true';
          uniqueIdInput.value = this.generateReferenceName(uniqueIdInput.value, true);
        });
      }
      this.bindDirty();
      document.querySelectorAll('#category-form [data-browse-icon]').forEach(button => button.addEventListener('click', () => {
        const field = button.closest('label');
        const input = field.querySelector('input[name="icon"]');
        window.iconPickerModal?.show(icon => {
          input.value = icon;
          field.querySelector('.data-icon-preview').innerHTML = icon ? `<i class="fa ${this.escapeAttribute(icon)}"></i>` : '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }, input.value);
      }));
      categoryForm.addEventListener('submit', event => {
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
    const columns = [...event.currentTarget.querySelectorAll('#selected-collection-columns .collection-column-row.selected')]
      .map(row => row.querySelector('input[name="column"]').value);
    this.postCollection('columns', { columns: JSON.stringify(columns) });
  }

  async saveCustomFields(event) {
    event.preventDefault();
    this.refreshCollectionFields(event.currentTarget);
    if (!event.currentTarget.reportValidity()) {
      return;
    }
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
      ['overview', 'Overview', 'fa-info-circle'],
      ['details', 'Settings', 'fa-cog'],
      ['verify', 'Verify Data', 'fa-clipboard-check'],
      ['mapping', 'Connect & Map', 'fa-random'],
      ['sync', 'Sync', 'fa-sync'],
      ['source', 'Source', 'fa-cloud-download-alt']
    ];
    this.activateAvailableTab(tabs);
    document.getElementById('data-editor-canvas').innerHTML = this.editorShell(item.name, 'fa-database', tabs);
    this.bindEditorTabs(() => this.renderDatasetTab());
    this.renderDatasetTab();
    this.renderDatasetSidePanel();
    this.startDatasetStatusRefresh();
  }

  renderDatasetTab() {
    const item = this.selectedItem;
    const content = {
      overview: () => this.datasetOverview(),
      details: () => `<form id="dataset-details-form" class="data-panel-body data-editor-form"><section class="data-editor-card"><h4>Dataset Details</h4>${this.input('Name', 'name', item.name, true)}${this.textarea('Description', 'sourceInfo', item.sourceInfo)}</section><div class="data-form-actions"><button class="button success radius" type="submit">Save Details</button></div></form>`,
      source: () => this.datasetSource(),
      verify: () => this.datasetVerification(),
      mapping: () => this.datasetMapping(),
      sync: () => this.datasetSync()
    };
    document.getElementById('data-native-content').innerHTML = content[this.activeTab]();
    this.bindDirty();
    this.bindDatasetSynchronizationDismissal();
    if (this.activeTab === 'details') {
      document.getElementById('dataset-details-form').addEventListener('submit', event => this.saveDatasetForm(event, 'details'));
    } else if (this.activeTab === 'source') {
      this.bindDatasetSource();
    } else if (this.activeTab === 'verify') {
      this.bindDatasetVerification();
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
    this.stopDatasetStatusRefresh();
    this.isDirty = false;
    this.updateUrl('datasets');
    await this.loadDatasets();
    this.notify('Dataset deleted successfully');
    document.getElementById('data-editor-canvas').innerHTML = '<div class="empty-canvas"><i class="fa fa-database fa-3x"></i><h5>Select a dataset to continue</h5></div>';
  }

  datasetOverview() {
    const item = this.selectedItem;
    return `<div class="data-panel-body">
      <div class="data-stat-grid">${this.stat('Rows', item.rowCount, 'fa-table')}${this.stat('Columns', item.columnCount, 'fa-columns')}${this.stat('Synced', item.syncRecordCount, 'fa-check')}${this.stat('Size', this.bytes(item.fileLength), 'fa-file')}</div>
      ${this.datasetSynchronizationProgress()}
      <section class="data-editor-card"><h4>Dataset Status</h4>${this.detail('File', item.filename)}${this.detail('Source', item.sourceUrl || 'Uploaded file')}${this.detail('Synchronization', item.syncEnabled ? 'Enabled' : 'Disabled')}${this.detail('Schedule', item.scheduleEnabled ? item.scheduleFrequency : 'Disabled')}
      <div class="data-form-actions">${item.webPath ? `<a class="button secondary radius" href="${this.escape(this.url(`/assets/dataset/${item.webPath}-${item.id}/${encodeURIComponent(item.filename)}`))}">Download File</a>` : ''}<button id="delete-dataset-btn" class="button alert radius" type="button">Delete Dataset</button></div></section>
    </div>`;
  }

  datasetSynchronizationRunning() {
    return Number(this.selectedItem?.processStatus) === 1 || Number(this.selectedItem?.syncStatus) === 1;
  }

  datasetSynchronizationProgress() {
    const item = this.selectedItem;
    if (this.dismissedDatasetSynchronizations.has(item.id)) {
      return '';
    }
    const running = this.datasetSynchronizationRunning();
    if (running) {
      this.observedDatasetSynchronizations.add(item.id);
    }
    const total = Math.max(0, Number(item.rowCount) || 0);
    const processed = Math.min(total, Math.max(0, Number(item.rowsProcessed) || 0));
    const percent = total > 0 ? Math.round((processed / total) * 100) : 0;
    if (running) {
      return `<section class="data-editor-card dataset-sync-progress" aria-live="polite">
        <div class="data-card-heading"><h4>Synchronization in progress</h4><div class="data-card-heading-actions"><span class="status-badge syncing">Syncing</span>${this.datasetSynchronizationDismissButton()}</div></div>
        <p class="help-text">${this.number(processed)} of ${this.number(total)} rows processed</p>
        <div class="dataset-sync-progress-track" role="progressbar" aria-label="Synchronization progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><div style="width:${percent}%"></div></div>
        <small>${percent}% complete. This page refreshes automatically.</small>
      </section>`;
    }
    if (item.syncMessage || this.observedDatasetSynchronizations.has(item.id)) {
      const completedProcessed = total > 0 ? total : processed;
      return `<section class="data-editor-card dataset-sync-progress complete" aria-live="polite">
        <div class="data-card-heading"><h4>Synchronization complete</h4><div class="data-card-heading-actions"><span class="status-badge active">Complete</span>${this.datasetSynchronizationDismissButton()}</div></div>
        <p class="help-text">${this.number(completedProcessed)} of ${this.number(total)} rows processed</p>
        <div class="dataset-sync-progress-track" role="progressbar" aria-label="Synchronization progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><div style="width:100%"></div></div>
        <small>100% complete. ${this.escape(item.syncMessage || 'Synchronization finished.')}</small>
      </section>`;
    }
    return '';
  }

  datasetSynchronizationDismissButton() {
    return '<button class="dataset-sync-dismiss" type="button" aria-label="Dismiss synchronization status" title="Dismiss synchronization status"><i class="fa fa-times" aria-hidden="true"></i></button>';
  }

  bindDatasetSynchronizationDismissal() {
    document.querySelector('.dataset-sync-dismiss')?.addEventListener('click', event => {
      const card = event.currentTarget.closest('.dataset-sync-progress');
      this.dismissedDatasetSynchronizations.add(this.selectedItem.id);
      this.observedDatasetSynchronizations.delete(this.selectedItem.id);
      card?.remove();
    });
  }

  startDatasetStatusRefresh() {
    this.stopDatasetStatusRefresh();
    if (this.selectedType !== 'dataset' || !this.selectedItem || !this.datasetSynchronizationRunning()) {
      return;
    }
    const datasetId = this.selectedItem.id;
    this.datasetStatusRefreshTimer = setTimeout(async () => {
      if (this.selectedType !== 'dataset' || this.selectedItem?.id !== datasetId) {
        return;
      }
      try {
        this.selectedItem = await this.request(`/json/datasetDetails?id=${datasetId}`);
        this.updateDatasetListItem(this.selectedItem);
        if (this.activeTab === 'overview' || this.activeTab === 'sync') {
          this.renderDatasetTab();
        }
        this.startDatasetStatusRefresh();
      } catch (error) {
        this.stopDatasetStatusRefresh();
        this.notify(error.message, true);
      }
    }, 1500);
  }

  updateDatasetListItem(dataset) {
    const index = this.datasets.findIndex(item => item.id === dataset.id);
    if (index === -1) {
      return;
    }
    this.datasets[index] = { ...this.datasets[index], ...dataset };
    this.renderDatasets();
  }

  stopDatasetStatusRefresh() {
    if (this.datasetStatusRefreshTimer) {
      clearTimeout(this.datasetStatusRefreshTimer);
      this.datasetStatusRefreshTimer = null;
    }
  }

  datasetSource() {
    const item = this.selectedItem;
    return `<div class="data-panel-body"><form id="dataset-source-form" class="data-editor-card data-editor-form"><h4>Remote Source</h4>
      ${this.input('Source URL', 'sourceUrl', item.sourceUrl, false, 'url')}<label>File Type<select name="fileType">${this.options({
        'text/csv': 'CSV', 'text/tab-separated-values': 'TSV', 'application/json': 'JSON', 'application/vnd.geo+json': 'GeoJSON', 'application/rss+xml': 'XML/RSS'
      }, this.baseDatasetFileType(item.fileType))}</select></label>${this.textarea('Request Configuration (JSON)', 'requestConfig', JSON.stringify(item.requestConfig || {}, null, 2), 8)}
      <div class="data-form-actions"><button class="button success radius" type="submit">Save Source</button><button id="download-source-btn" class="button primary radius" type="button">Save & Download</button></div></form>
      <form id="dataset-upload-form" class="data-editor-card data-editor-form"><h4>Replace Uploaded File</h4><label>File<input type="file" name="file" accept=".csv,.tsv,.json,.geojson,.xml,.rss" required></label><div class="data-form-actions"><button class="button primary radius" type="submit">Upload & Process</button></div></form></div>`;
  }

  datasetVerification() {
    const item = this.selectedItem;
    const parser = this.datasetParserConfig(item);
    const fileType = this.baseDatasetFileType(item.fileType);
    const delimited = fileType === 'text/csv' || fileType === 'text/tab-separated-values';
    const csvDelimited = fileType === 'text/csv';
    const isJson = fileType.includes('json');
    return `<div class="data-panel-body dataset-setup">
      <div class="dataset-setup-progress">
        <div class="dataset-setup-step complete"><span>1</span><strong>Import</strong></div>
        <div class="dataset-setup-step active"><span>2</span><strong>Verify data</strong></div>
        <div class="dataset-setup-step"><span>3</span><strong>Connect & map</strong></div>
      </div>
      <section class="data-editor-card dataset-verify-intro">
        <div><h4>Does this data look right?</h4><p>Review the parsed columns and sample rows. If a file was interpreted incorrectly, adjust its processing settings and preview it again.</p></div>
        <div class="dataset-quality-pill"><i class="fa fa-check-circle"></i>${this.number(item.rowCount)} rows detected</div>
      </section>
      <section class="data-editor-card"><div class="data-card-heading"><div><h4>Parsed data preview</h4><p class="help-text">${this.number(item.columnCount)} columns from ${this.escape(item.filename || 'the imported source')}</p></div><button id="refresh-dataset-preview" class="button tiny secondary radius" type="button"><i class="fa fa-sync"></i> Refresh</button></div>
        <div id="dataset-verification-preview"><p class="data-panel-placeholder">Loading parsed data...</p></div>
      </section>
      <form id="dataset-configuration-form" class="data-editor-card data-editor-form dataset-parser-form">
        <div class="data-card-heading"><div><h4>Parsing options</h4><p class="help-text">Change the processor or delimiter, then reprocess the preview.</p></div></div>
        <div class="parser-settings-grid">
          <label>Process file as<select name="fileType">${this.options({
            'text/csv': 'Delimited CSV', 'text/tab-separated-values': 'Tab-separated values',
            'application/json': 'JSON', 'application/vnd.geo+json': 'GeoJSON', 'application/rss+xml': 'XML / RSS'
          }, fileType)}</select></label>
          <label class="csv-parser-setting csv-delimiter-setting" ${csvDelimited ? '' : 'hidden'}>Delimiter<select name="delimiter">${this.options({
            '': 'Comma (,)', ';': 'Semicolon (;)', '|': 'Pipe (|)', '\t': 'Tab', 'auto': 'Auto-detect'
          }, parser.delimiter || '')}</select></label>
          <label class="csv-parser-setting csv-delimiter-setting" ${csvDelimited ? '' : 'hidden'}>Quote character<select name="quote">${this.options({
            '"': 'Double quote (")', "'": "Single quote (')"
          }, parser.quote || '"')}</select></label>
          <label class="csv-parser-setting native-checkbox" ${delimited ? '' : 'hidden'}><input type="checkbox" name="hasHeader" value="true" ${parser.hasHeader !== false ? 'checked' : ''}>First row contains column names</label>
        </div>
        <div class="json-parser-settings" ${isJson ? '' : 'hidden'}>
          <label>JSON records path<input type="text" name="recordsPath" value="${this.escape(item.recordsPath || '')}" placeholder="/data/results"></label>
          <label>JSON paging URL path<input type="text" name="pagingUrlPath" value="${this.escape(item.pagingUrlPath || '')}" placeholder="/next"></label>
          <label class="json-columns-setting">Columns to extract<textarea name="columnConfiguration" rows="8" placeholder="profile.name=Name&#10;profile.email=Email">${this.escape(item.columnConfiguration || '')}</textarea><small class="help-text">One source path per line. Use path=label to rename a column.</small></label>
        </div>
        <div class="data-form-actions parser-actions">
          <button id="auto-detect-json-columns" class="button secondary radius" type="button" ${isJson ? '' : 'hidden'}><i class="fa fa-magic"></i> Detect columns</button>
          <button class="button primary radius" type="submit"><i class="fa fa-sync"></i> Reprocess preview</button>
          <button id="continue-to-dataset-mapping" class="button success radius" type="button">Data looks good <i class="fa fa-arrow-right"></i></button>
        </div>
      </form>
    </div>`;
  }

  datasetMapping() {
    const item = this.selectedItem;
    const mappings = item.fieldMappings || [];
    const types = item.fieldTypes || [];
    const values = item.fieldOptions || [];
    return `<form id="dataset-mapping-form" class="data-panel-body data-editor-form dataset-setup">
      <div class="dataset-setup-progress">
        <div class="dataset-setup-step complete"><span>1</span><strong>Import</strong></div>
        <div class="dataset-setup-step complete"><span>2</span><strong>Verify data</strong></div>
        <div class="dataset-setup-step active"><span>3</span><strong>Connect & map</strong></div>
      </div>
      <section class="data-editor-card dataset-connection-card"><div class="data-card-heading"><div><h4>Connect to a collection</h4><p class="help-text">Choose where imported records will be created and updated.</p></div><i class="fa fa-folder-open dataset-connection-icon"></i></div>
        <div class="dataset-connection-grid">
          <label>Target collection<select name="collectionUniqueId">${this.datasetCollectionOptions(item.collectionUniqueId)}</select></label>
          <label>Category<select name="categoryId" id="dataset-category-select"><option value="">No specific category</option></select></label>
          <label>Merge by column<select name="uniqueColumnName"><option value="">Do not merge by a column</option>${this.datasetColumns().map((value, index) => `<option value="${this.escapeAttribute(value)}" data-column-index="${index}" ${value === item.uniqueColumnName ? 'selected' : ''}>${this.escape(value)}</option>`).join('')}</select></label>
        </div>
        <p id="dataset-collection-description" class="dataset-collection-description"></p>
      </section>
      <section class="data-editor-card"><div class="data-card-heading"><div><h4>Map dataset columns</h4><p class="help-text">Connect each source column to the collection field that should receive it.</p></div><button id="auto-map-dataset-columns" class="button tiny secondary radius" type="button"><i class="fa fa-magic"></i> Auto-map matches</button></div>
        <div class="dataset-mapping-summary" id="dataset-mapping-summary"></div>
        <div class="mapping-table dataset-mapping-table">
          <div class="mapping-header"><strong>Column name</strong><strong>Collection field</strong><strong>Transform & options</strong></div>
          ${this.datasetColumns().map((column, index) => `<div class="mapping-row" data-index="${index}" data-source-column="${this.escapeAttribute(this.selectedItem.columnNames?.[index] || column)}">
            <div class="mapping-source"><label class="mapping-title-label"><span class="show-for-sr">Column name</span><input class="mapping-title" type="text" value="${this.escapeAttribute(column)}" maxlength="250" required aria-label="Rename ${this.escapeAttribute(column)}"></label><small>Source: ${this.escape(this.selectedItem.columnNames?.[index] || column)}</small><small data-sample-index="${index}">${this.escape(this.datasetSampleValue(index) || 'No sample value')}</small></div>
            <div class="mapping-target-wrap"><select class="mapping-target" aria-label="Map ${this.escape(column)}">${this.datasetMappingOptions(mappings[index] || '', column)}</select>
              <label class="mapping-type-control" ${mappings[index] === 'custom' ? '' : 'hidden'}><span>Use as</span><select class="mapping-type" aria-label="Type for ${this.escape(column)}" ${mappings[index] === 'custom' ? '' : 'disabled'}>${this.datasetMappingTypeOptions(types[index] || this.datasetSampleType(index))}</select></label>
            </div>
            <div class="mapping-options-wrap"><button class="mapping-options-configure button tiny secondary radius no-gap" type="button" aria-label="Configure transforms for ${this.escape(column)}">${this.escape(this.datasetMappingTransformSummary(values[index] || ''))}</button><input class="mapping-options" aria-label="Options for ${this.escape(column)}" value="${this.escapeAttribute(values[index] || '')}" placeholder="No transformations"></div>
          </div>`).join('')}
        </div>
      </section>
      <div class="dataset-form-footer"><div id="dataset-mapping-readiness" class="dataset-mapping-readiness"></div><button class="button success radius" type="submit"><i class="fa fa-plug"></i> Save Connection</button></div>
    </form>
    <div id="dataset-transform-modal" class="modal-overlay data-editor-modal" aria-hidden="true">
      <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="dataset-transform-title">
        <button type="button" class="modal-close" aria-label="Close transformation options">&times;</button>
        <div class="data-modal-heading">
          <div class="data-modal-icon dataset"><i class="fa fa-wand-magic-sparkles"></i></div>
          <div>
            <h4 id="dataset-transform-title">Transform &amp; Options</h4>
            <p>Select one or more options. They will run in the order shown.</p>
          </div>
        </div>
        <form id="dataset-transform-form">
          <div id="dataset-transform-options" class="dataset-transform-options"></div>
          <div class="dataset-transform-preview"><span>Result</span><code id="dataset-transform-preview">No transformations</code></div>
          <div class="data-modal-actions">
            <button type="button" class="button secondary radius modal-cancel">Cancel</button>
            <button type="submit" class="button success radius">Apply Options</button>
          </div>
        </form>
      </div>
    </div>`;
  }

  datasetCollectionOptions(selected) {
    return `<option value="">Choose a collection...</option>${this.collections.map(collection =>
      `<option value="${this.escape(collection.uniqueId)}" ${collection.uniqueId === selected ? 'selected' : ''}>${this.escape(collection.name)}</option>`).join('')}<option value="__new_collection__">+ Create a new collection...</option>`;
  }

  datasetColumns() {
    const columnNames = this.selectedItem.columnNames || [];
    const titles = this.selectedItem.fieldTitles || [];
    return columnNames.map((column, index) => titles[index] || column);
  }

  datasetSampleValue(index) {
    if (!this.datasetRecords.length) {
      return '';
    }
    return Object.values(this.datasetRecords[0])[index] ?? '';
  }

  datasetSampleType(index) {
    const value = String(this.datasetSampleValue(index) || '').trim();
    if (/^(?:https?:\/\/|www\.)/i.test(value)) {
      return 'url';
    }
    if (/^(?:true|false|yes|no)$/i.test(value)) {
      return 'boolean';
    }
    if (/%$/.test(value)) {
      return 'percent';
    }
    if (/^[-(]?\s*[$€£¥₹]/.test(value)) {
      return 'money';
    }
    if (/^-?\d+$/.test(value.replaceAll(',', ''))) {
      return 'number';
    }
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(value.replaceAll(',', ''))) {
      return 'decimal';
    }
    return 'text';
  }

  datasetMappingTypeOptions(selected) {
    const types = [
      ['text', 'Text'], ['boolean', 'Boolean'], ['percent', 'Percent'], ['money', 'Money'],
      ['number', 'Number'], ['decimal', 'Decimal'], ['url', 'URL']
    ];
    return types.map(([value, label]) =>
      `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`).join('');
  }

  datasetMappingOptions(selected, sourceName) {
    const displaySourceName = this.escape(String(sourceName || 'source name').trim() || 'source name');
    const fields = [
      ['', ''],
      ['custom', `Custom field (${displaySourceName})`],
      ['name', 'Name (required)'], ['category', 'Category'], ['summary', 'HTML summary'],
      ['textSummary', 'Text summary'], ['description', 'HTML description'], ['textDescription', 'Text description'],
      ['keywords', 'Keywords'], ['tags', 'Tags'], ['geopoint', 'Geo point'], ['latitude', 'Latitude'],
      ['longitude', 'Longitude'], ['location', 'Location'], ['street', 'Street'], ['addressLine2', 'Address line 2'],
      ['addressLine3', 'Address line 3'], ['city', 'City'], ['state', 'State'], ['postalCode', 'Postal code'],
      ['country', 'Country'], ['county', 'County'], ['phoneNumber', 'Phone'], ['email', 'Email'], ['cost', 'Cost'],
      ['startDate', 'Start date'], ['endDate', 'End date'], ['expectedDate', 'Expected date'], ['expirationDate', 'Expiration date'],
      ['url', 'URL'], ['imageUrl', 'Image URL'], ['barcode', 'Barcode'], ['assignedTo', 'Assigned to'],
      ['privacyType', 'Privacy type']
    ];
    return fields.map(([value, label]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${value === 'custom' ? label : this.escape(label)}</option>`).join('');
  }

  datasetMappingTransforms() {
    return [
      { name: 'caps', label: 'Capitalize' },
      { name: 'uppercase', label: 'Uppercase' },
      { name: 'lowercase', label: 'Lowercase' },
      { name: 'split', label: 'Split', values: ['Separator'] },
      { name: 'setValue', label: 'Set value', values: ['Value'] },
      { name: 'prepend', label: 'Prepend', values: ['Value'] },
      { name: 'append', label: 'Append', values: ['Value'] },
      { name: 'replace', label: 'Replace', values: ['Term', 'Value'] },
      { name: 'blank', label: 'Blank matching value', values: ['Value'] },
      { name: 'uriEncode', label: 'URI encode' },
      { name: 'validateUrl', label: 'Validate URL' },
      { name: 'equals', label: 'Only equals', values: ['Value'], skip: true },
      { name: 'notEquals', label: 'Exclude equals', values: ['Value'], skip: true },
      { name: 'contains', label: 'Only contains', values: ['Value'], skip: true },
      { name: 'startsWith', label: 'Only starts with', values: ['Value'], skip: true },
      { name: 'skipDuplicates', label: 'Skip duplicates', skip: true },
      { name: 'custom', label: 'Custom option', custom: true }
    ];
  }

  datasetMappingTransformSummary(options) {
    const count = this.parseDatasetMappingTransforms(options).length;
    if (!count) {
      return 'Choose options...';
    }
    return count === 1 ? '1 option' : `${count} options`;
  }

  parseDatasetMappingTransforms(options) {
    return String(options || '').split(';').map(value => value.trim()).filter(Boolean).map(token => {
      const match = token.match(/^([a-zA-Z]+)(?:\((.*)\))?$/);
      if (!match) {
        return { token };
      }
      const definition = this.datasetMappingTransforms().find(option => option.name === match[1]);
      if (!definition) {
        return { token };
      }
      const values = definition.values
        ? (match[2] || '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(value =>
          value.trim().replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"'))
        : [];
      return { token, name: definition.name, values };
    });
  }

  datasetTransformValue(value) {
    return `"${String(value || '').replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
  }

  serializeDatasetTransform(row) {
    if (row.dataset.transform === 'custom') {
      return row.querySelector('.dataset-transform-custom')?.value.trim() || '';
    }
    const option = this.datasetMappingTransforms().find(item => item.name === row.dataset.transform);
    if (!option) {
      return '';
    }
    if (!option.values) {
      return option.name;
    }
    const values = [...row.querySelectorAll('.dataset-transform-value')].map(input => input.value.trim());
    return `${option.name}(${values.map(value => this.datasetTransformValue(value)).join(',')})`;
  }

  baseDatasetFileType(fileType) {
    return String(fileType || '').split(';')[0];
  }

  datasetParserConfig(item) {
    const requestConfig = item.requestConfig;
    if (!requestConfig || typeof requestConfig !== 'object' || !requestConfig.parser || typeof requestConfig.parser !== 'object') {
      return {};
    }
    return requestConfig.parser;
  }

  datasetSync() {
    const item = this.selectedItem;
    const frequencies = { 'PT1H': 'Hourly', 'P1D': 'Daily', 'P7D': 'Weekly', 'P14D': 'Every 2 weeks', 'P1M': 'Monthly', 'P2M': 'Every 2 months', 'P3M': 'Every 3 months', 'P6M': 'Every 6 months', 'P1Y': 'Yearly' };
    return `<div class="data-panel-body">${this.datasetSynchronizationProgress()}<form id="dataset-sync-form" class="data-editor-card data-editor-form"><h4>Download Schedule</h4>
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

  bindDatasetVerification() {
    const form = document.getElementById('dataset-configuration-form');
    const fileType = form.querySelector('[name="fileType"]');
    const updateControls = () => {
      const type = fileType.value;
      const delimited = type === 'text/csv' || type === 'text/tab-separated-values';
      form.querySelectorAll('.csv-parser-setting').forEach(control => {
        control.hidden = !delimited;
      });
      form.querySelectorAll('.csv-delimiter-setting').forEach(control => {
        control.hidden = type !== 'text/csv';
      });
      form.querySelectorAll('.json-parser-settings, #auto-detect-json-columns').forEach(control => {
        control.hidden = !type.includes('json');
      });
    };
    fileType.addEventListener('change', updateControls);
    document.getElementById('refresh-dataset-preview')?.addEventListener('click', () => this.loadDatasetRecords());
    document.getElementById('auto-detect-json-columns')?.addEventListener('click', () => {
      form.querySelector('[name="columnConfiguration"]').value = '';
      this.dirty();
      this.notify('Column extraction will be detected when you reprocess the preview');
    });
    document.getElementById('continue-to-dataset-mapping')?.addEventListener('click', () => {
      this.showEditorTab('mapping', () => this.renderDatasetTab());
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const values = this.formObject(form);
      const requestConfig = this.selectedItem.requestConfig && typeof this.selectedItem.requestConfig === 'object'
        ? { ...this.selectedItem.requestConfig } : {};
      requestConfig.parser = {
        delimiter: values.delimiter || '',
        quote: values.quote || '"',
        hasHeader: form.querySelector('[name="hasHeader"]').checked
      };
      values.requestConfig = JSON.stringify(requestConfig);
      delete values.delimiter;
      delete values.quote;
      delete values.hasHeader;
      if (!values.fileType.includes('json')) {
        delete values.columnConfiguration;
      }
      await this.saveDataset(values, 'configuration');
    });
    this.renderDatasetVerificationPreview(this.datasetRecords);
  }

  renderDatasetVerificationPreview(records) {
    const target = document.getElementById('dataset-verification-preview');
    if (!target) {
      return;
    }
    if (!records.length) {
      target.innerHTML = '<div class="dataset-preview-empty"><i class="fa fa-table"></i><strong>No parsed rows yet</strong><p>Adjust the settings below, then reprocess the file.</p></div>';
      return;
    }
    const keys = [...new Set(records.flatMap(Object.keys))];
    target.innerHTML = `<div class="dataset-preview-scroll"><table class="dataset-preview-table"><thead><tr><th><span>#</span><small>Record</small></th>${keys.map(key => `<th><span>${this.escape(key)}</span><small>Text</small></th>`).join('')}</tr></thead>
      <tbody>${records.slice(0, 8).map((record, index) => `<tr><td>${index + 1}</td>${keys.map(key => `<td title="${this.escape(record[key] ?? '')}">${this.escape(record[key] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="dataset-preview-footer"><span><i class="fa fa-eye"></i> Previewing ${Math.min(records.length, 8)} of ${this.number(this.selectedItem.rowCount)}</span><span>${keys.length} parsed columns</span></div>`;
  }

  bindDatasetMapping() {
    const collectionSelect = document.querySelector('#dataset-mapping-form [name="collectionUniqueId"]');
    const categorySelect = document.getElementById('dataset-category-select');
    const loadCategories = async () => {
      if (collectionSelect.value === '__new_collection__') {
        categorySelect.innerHTML = '<option value="">No specific category</option>';
        document.getElementById('dataset-collection-description').textContent = 'Create a collection for this dataset.';
        this.updateDatasetMappingReadiness();
        return;
      }
      const collection = this.collections.find(item => item.uniqueId === collectionSelect.value);
      categorySelect.innerHTML = '<option value="">No specific category</option>';
      document.getElementById('dataset-collection-description').textContent = collection
        ? `${collection.name} is ready to receive mapped dataset records.`
        : 'Choose a collection to continue.';
      if (collection) {
        try {
          let details = this.collectionDetails.get(collection.uniqueId);
          if (!details) {
            details = await this.request(`/json/collectionDetails?uniqueId=${encodeURIComponent(collection.uniqueId)}`);
            this.collectionDetails.set(collection.uniqueId, details);
          }
          categorySelect.innerHTML += (details.categories || []).map(category => `<option value="${category.id}" ${category.id === this.selectedItem.categoryId ? 'selected' : ''}>${this.escape(category.name)}</option>`).join('');
        } catch (error) {
          document.getElementById('dataset-collection-description').textContent = 'Collection details could not be loaded.';
          this.notify(error.message, true);
        }
      }
      this.updateDatasetMappingReadiness();
    };
    collectionSelect.addEventListener('change', () => {
      if (collectionSelect.value === '__new_collection__') {
        this.datasetCollectionCreation = {
          select: collectionSelect,
          previousValue: collectionSelect.dataset.previousValue || this.selectedItem.collectionUniqueId || ''
        };
        this.newCollection();
        loadCategories();
        return;
      }
      this.selectedItem.collectionUniqueId = collectionSelect.value;
      this.selectedItem.categoryId = -1;
      collectionSelect.dataset.previousValue = collectionSelect.value;
      loadCategories();
    });
    collectionSelect.dataset.previousValue = collectionSelect.value;
    loadCategories();
    document.getElementById('auto-map-dataset-columns')?.addEventListener('click', () => this.autoMapDatasetColumns());
    document.querySelectorAll('.mapping-options-wrap').forEach(wrapper => {
      const input = wrapper.querySelector('.mapping-options');
      const button = wrapper.querySelector('.mapping-options-configure');
      button.addEventListener('click', () => this.openDatasetTransformModal(input));
      input.addEventListener('input', () => {
        button.textContent = this.datasetMappingTransformSummary(input.value);
      });
    });
    this.bindDatasetTransformModal();
    document.querySelectorAll('.mapping-target').forEach(input => {
      input.addEventListener('change', () => {
        const row = input.closest('.mapping-row');
        const typeControl = row.querySelector('.mapping-type-control');
        const isCustom = input.value === 'custom';
        typeControl.hidden = !isCustom;
        typeControl.querySelector('select').disabled = !isCustom;
        if (isCustom && !this.selectedItem.fieldTypes?.[Number(row.dataset.index)]) {
          typeControl.querySelector('select').value = this.datasetSampleType(Number(row.dataset.index));
        }
        this.updateDatasetMappingReadiness();
      });
    });
    document.querySelectorAll('.mapping-options, .mapping-type').forEach(input => {
      input.addEventListener('change', () => this.updateDatasetMappingReadiness());
      input.addEventListener('input', () => this.updateDatasetMappingReadiness());
    });
    document.querySelectorAll('.mapping-title').forEach(input => {
      input.addEventListener('input', () => {
        const row = input.closest('.mapping-row');
        const index = Number(row.dataset.index);
        const title = input.value.trim();
        if (!Array.isArray(this.selectedItem.fieldTitles)) {
          this.selectedItem.fieldTitles = [];
        }
        this.selectedItem.fieldTitles[index] = title;
        const customOption = row.querySelector('.mapping-target option[value="custom"]');
        customOption.textContent = `Custom field (${title || row.dataset.sourceColumn || 'column'})`;
        row.querySelector('.mapping-target').setAttribute('aria-label', `Map ${title || row.dataset.sourceColumn}`);
        row.querySelector('.mapping-type').setAttribute('aria-label', `Type for ${title || row.dataset.sourceColumn}`);
        const mergeOption = document.querySelector(`#dataset-mapping-form [name="uniqueColumnName"] option[data-column-index="${index}"]`);
        if (mergeOption) {
          mergeOption.value = title;
          mergeOption.textContent = title || row.dataset.sourceColumn;
        }
        const previewHeader = document.querySelector(`#records-tab-content th[data-column-index="${index}"]`);
        if (previewHeader) {
          previewHeader.textContent = title || row.dataset.sourceColumn;
        }
        this.dirty();
      });
    });
    this.updateDatasetMappingReadiness();
    document.getElementById('dataset-mapping-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const targets = [...form.querySelectorAll('.mapping-target')].map(input => input.value);
      if (!targets.includes('name')) {
        this.notify('Map at least one dataset column to the required Name field', true);
        return;
      }
      const titles = [...form.querySelectorAll('.mapping-title')].map(input => input.value.trim());
      if (titles.some(title => !title)) {
        this.notify('Every dataset column needs a name', true);
        return;
      }
      const mapping = [...form.querySelectorAll('.mapping-row')].map(row => ({
        title: row.querySelector('.mapping-title').value.trim(),
        mapping: row.querySelector('.mapping-target').value,
        type: row.querySelector('.mapping-target').value === 'custom'
          ? row.querySelector('.mapping-type').value : '',
        options: row.querySelector('.mapping-options').value
      }));
      const values = this.formObject(form);
      values.mapping = JSON.stringify(mapping);
      this.saveDataset(values, 'mapping');
    });
  }

  bindDatasetTransformModal() {
    const modal = document.getElementById('dataset-transform-modal');
    const form = document.getElementById('dataset-transform-form');
    if (!modal || !form) {
      return;
    }
    modal.querySelector('.modal-close')?.addEventListener('click', () => this.closeDatasetTransformModal());
    modal.querySelector('.modal-cancel')?.addEventListener('click', () => this.closeDatasetTransformModal());
    modal.addEventListener('click', event => {
      if (event.target === modal) {
        this.closeDatasetTransformModal();
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!this.datasetTransformActiveInput) {
        return;
      }
      this.datasetTransformActiveInput.value = this.selectedDatasetTransforms();
      this.datasetTransformActiveInput.dispatchEvent(new Event('input', { bubbles: true }));
      this.dirty();
      this.closeDatasetTransformModal();
    });
  }

  openDatasetTransformModal(input) {
    const modal = document.getElementById('dataset-transform-modal');
    if (!modal) {
      return;
    }
    const parsed = this.parseDatasetMappingTransforms(input.value);
    const transforms = this.datasetMappingTransforms();
    const orderedTransforms = [
      ...parsed.map(option => ({
        definition: transforms.find(transform => transform.name === (option.name || 'custom')),
        values: option.values || [],
        custom: option.name ? '' : option.token,
        selected: true
      })),
      ...transforms.filter(transform => !parsed.some(option => option.name === transform.name)).map(definition => ({
        definition,
        values: [],
        custom: '',
        selected: false
      }))
    ];
    document.getElementById('dataset-transform-options').innerHTML = orderedTransforms
      .filter(item => item.definition)
      .map(item => this.datasetTransformRowHtml(item.definition, item.values, item.custom, item.selected))
      .join('');
    this.datasetTransformActiveInput = input;
    this.modalReturnFocus = document.activeElement;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    modal.querySelectorAll('.dataset-transform-option').forEach(row => this.bindDatasetTransformRow(row));
    this.updateDatasetTransformOrderControls();
    this.updateDatasetTransformPreview();
    requestAnimationFrame(() => modal.querySelector('.dataset-transform-select')?.focus());
  }

  datasetTransformRowHtml(option, values = [], custom = '', selected = false) {
    const valueInputs = option.custom
      ? `<label>Option<input class="dataset-transform-custom property-input" type="text" value="${this.escapeAttribute(custom)}" placeholder="Custom transformation"></label>`
      : (option.values || []).map((label, valueIndex) =>
        `<label>${this.escape(label)}<input class="dataset-transform-value property-input" type="text" data-value-index="${valueIndex}" value="${this.escapeAttribute(values[valueIndex] || '')}" placeholder="${this.escape(label)}"></label>`
      ).join('');
    return `<label class="dataset-transform-option" data-transform="${option.name}">
      <input type="checkbox" class="dataset-transform-select" ${selected ? 'checked' : ''}>
      <span class="dataset-transform-name"><strong>${this.escape(option.label)}</strong><small>${this.escape(option.name)}${option.skip ? ' · Row filter' : ''}</small></span>
      <span class="dataset-transform-values" ${selected ? '' : 'hidden'}>${valueInputs}</span>
      <span class="dataset-transform-order" ${selected ? '' : 'hidden'}>
        <button class="button tiny secondary radius dataset-transform-move-up" type="button" aria-label="Move ${this.escape(option.label)} earlier"><i class="fa fa-arrow-up"></i></button>
        <button class="button tiny secondary radius dataset-transform-move-down" type="button" aria-label="Move ${this.escape(option.label)} later"><i class="fa fa-arrow-down"></i></button>
        <button class="button tiny secondary radius dataset-transform-add-another" type="button" aria-label="Add another ${this.escape(option.label)}"><i class="fa fa-plus"></i></button>
      </span>
    </label>`;
  }

  bindDatasetTransformRow(row) {
    const control = row.querySelector('.dataset-transform-select');
    control.addEventListener('change', () => {
      row.querySelector('.dataset-transform-values').hidden = !control.checked;
      row.querySelector('.dataset-transform-order').hidden = !control.checked;
      if (control.checked) {
        const selectedRows = [...row.parentElement.querySelectorAll('.dataset-transform-option')]
          .filter(item => item !== row && item.querySelector('.dataset-transform-select').checked);
        const lastSelected = selectedRows[selectedRows.length - 1];
        row.parentElement.insertBefore(row, lastSelected ? lastSelected.nextSibling : row.parentElement.firstChild);
      }
      this.updateDatasetTransformOrderControls();
      this.updateDatasetTransformPreview();
    });
    row.querySelectorAll('.dataset-transform-move-up, .dataset-transform-move-down').forEach(button => {
      button.addEventListener('click', event => {
        event.preventDefault();
        this.moveDatasetTransform(button.closest('.dataset-transform-option'), button.classList.contains('dataset-transform-move-up') ? -1 : 1);
      });
    });
    row.querySelector('.dataset-transform-add-another').addEventListener('click', event => {
      event.preventDefault();
      const option = this.datasetMappingTransforms().find(item => item.name === row.dataset.transform);
      const wrapper = document.createElement('div');
      wrapper.innerHTML = this.datasetTransformRowHtml(option, [], '', true);
      const duplicate = wrapper.firstElementChild;
      row.parentElement.insertBefore(duplicate, row.nextSibling);
      this.bindDatasetTransformRow(duplicate);
      this.updateDatasetTransformOrderControls();
      this.updateDatasetTransformPreview();
      duplicate.querySelector('.dataset-transform-value, .dataset-transform-custom')?.focus();
    });
    row.querySelectorAll('.dataset-transform-value, .dataset-transform-custom').forEach(control =>
      control.addEventListener('input', () => this.updateDatasetTransformPreview()));
  }

  closeDatasetTransformModal() {
    const modal = document.getElementById('dataset-transform-modal');
    if (!modal) {
      return;
    }
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (this.modalReturnFocus instanceof HTMLElement) {
      this.modalReturnFocus.focus();
    }
    this.modalReturnFocus = null;
    this.datasetTransformActiveInput = null;
  }

  selectedDatasetTransforms() {
    return [...document.querySelectorAll('.dataset-transform-option')]
      .filter(row => row.querySelector('.dataset-transform-select').checked)
      .map(row => this.serializeDatasetTransform(row))
      .filter(Boolean)
      .join(';');
  }

  moveDatasetTransform(row, direction) {
    const rows = [...row.parentElement.querySelectorAll('.dataset-transform-option')]
      .filter(item => item.querySelector('.dataset-transform-select').checked);
    const index = rows.indexOf(row);
    const target = rows[index + direction];
    if (!target) {
      return;
    }
    if (direction < 0) {
      row.parentElement.insertBefore(row, target);
    } else {
      row.parentElement.insertBefore(target, row);
    }
    this.updateDatasetTransformOrderControls();
    this.updateDatasetTransformPreview();
  }

  updateDatasetTransformOrderControls() {
    const rows = [...document.querySelectorAll('.dataset-transform-option')]
      .filter(row => row.querySelector('.dataset-transform-select').checked);
    rows.forEach((row, index) => {
      row.querySelector('.dataset-transform-move-up').disabled = index === 0;
      row.querySelector('.dataset-transform-move-down').disabled = index === rows.length - 1;
    });
  }

  updateDatasetTransformPreview() {
    const preview = document.getElementById('dataset-transform-preview');
    if (preview) {
      preview.textContent = this.selectedDatasetTransforms() || 'No transformations';
    }
  }

  autoMapDatasetColumns() {
    const aliases = {
      title: 'name', itemname: 'name', displayname: 'name', name: 'name', description: 'description',
      summary: 'summary', email: 'email', emailaddress: 'email', phone: 'phoneNumber', phonenumber: 'phoneNumber',
      city: 'city', state: 'state', zip: 'postalCode', zipcode: 'postalCode', postalcode: 'postalCode',
      street: 'street', address: 'street', country: 'country', url: 'url', website: 'url', image: 'imageUrl',
      imageurl: 'imageUrl', latitude: 'latitude', longitude: 'longitude', lat: 'latitude', lon: 'longitude',
      lng: 'longitude', category: 'category', tags: 'tags', keywords: 'keywords', cost: 'cost'
    };
    let mapped = 0;
    document.querySelectorAll('.mapping-row').forEach(row => {
      const column = row.querySelector('.mapping-title').value;
      const normalized = column.toLowerCase().replace(/[^a-z0-9]/g, '');
      const target = aliases[normalized];
      if (target) {
        row.querySelector('.mapping-target').value = target;
        mapped++;
      }
    });
    this.dirty();
    this.updateDatasetMappingReadiness();
    this.notify(mapped ? `Matched ${mapped} column${mapped === 1 ? '' : 's'}` : 'No automatic matches found');
  }

  updateDatasetMappingReadiness() {
    const form = document.getElementById('dataset-mapping-form');
    if (!form) {
      return;
    }
    const targets = [...form.querySelectorAll('.mapping-target')].map(input => input.value);
    const mapped = targets.filter(Boolean).length;
    const collectionUniqueId = form.querySelector('[name="collectionUniqueId"]').value;
    const hasCollection = Boolean(collectionUniqueId && collectionUniqueId !== '__new_collection__');
    const hasName = targets.includes('name');
    const summary = document.getElementById('dataset-mapping-summary');
    summary.innerHTML = `<span><strong>${mapped}</strong> of ${targets.length} columns mapped</span><span class="${hasName ? 'ready' : 'attention'}"><i class="fa ${hasName ? 'fa-check' : 'fa-exclamation-circle'}"></i>${hasName ? 'Name mapped' : 'Name field required'}</span>`;
    const readiness = document.getElementById('dataset-mapping-readiness');
    readiness.className = `dataset-mapping-readiness ${hasName ? 'ready' : 'attention'}`;
    readiness.innerHTML = hasName
      ? `<i class="fa fa-check-circle"></i>${hasCollection ? 'Ready to connect this dataset' : 'Mappings ready; choose a collection before syncing'}`
      : '<i class="fa fa-circle-info"></i>Map Name to continue';
  }

  bindDatasetSync() {
    document.getElementById('dataset-sync-form').addEventListener('submit', event => this.saveDatasetForm(event, 'schedule'));
    document.getElementById('sync-now-btn').addEventListener('click', async () => {
      if (!this.selectedItem.collectionUniqueId) {
        this.notify('Choose a target collection before syncing', true);
        return;
      }
      if (!confirm('Start synchronizing this dataset now?')) {
        return;
      }
      const form = new FormData();
      form.set('token', this.token);
      form.set('datasetId', this.selectedItem.id);
      form.set('collectionUniqueId', this.selectedItem.collectionUniqueId || '');
      this.observedDatasetSynchronizations.add(this.selectedItem.id);
      this.dismissedDatasetSynchronizations.delete(this.selectedItem.id);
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

  setupCollectionNameGeneration() {
    const nameInput = document.getElementById('collection-name');
    const uniqueIdInput = document.getElementById('collection-unique-id');
    if (!nameInput || !uniqueIdInput) {
      return;
    }
    nameInput.addEventListener('input', () => {
      if (uniqueIdInput.dataset.edited !== 'true') {
        uniqueIdInput.value = this.generateReferenceName(nameInput.value);
      }
    });
    uniqueIdInput.addEventListener('input', () => {
      uniqueIdInput.dataset.edited = 'true';
      uniqueIdInput.value = this.generateReferenceName(uniqueIdInput.value, true);
    });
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
    if (id === 'new-collection-modal') {
      const uniqueIdInput = document.getElementById('collection-unique-id');
      delete uniqueIdInput?.dataset.edited;
    }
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
    if (modal.id === 'new-collection-modal' && this.datasetCollectionCreation) {
      const { select, previousValue } = this.datasetCollectionCreation;
      this.datasetCollectionCreation = null;
      if (select.isConnected) {
        select.value = previousValue;
        select.dataset.previousValue = previousValue;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (this.modalReturnFocus instanceof HTMLElement) {
      this.modalReturnFocus.focus();
    }
    this.modalReturnFocus = null;
  }

  async createCollection(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const datasetCreation = this.datasetCollectionCreation;
    if (!formElement.reportValidity() || (!datasetCreation && !this.canLeave())) {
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
      if (!datasetCreation) {
        this.isDirty = false;
      }
      this.datasetCollectionCreation = null;
      this.closeModal(document.getElementById('new-collection-modal'));
      await this.loadCollections();
      let created = this.collections.find(item => item.id === result.collection?.id);
      if (!created && result.collection?.uniqueId) {
        created = result.collection;
        this.collections.push(created);
      }
      if (datasetCreation && created?.uniqueId) {
        this.notify(`Collection "${created.name}" created${datasetCreation.select.isConnected ? ' and selected' : ''}`);
        if (!datasetCreation.select.isConnected) {
          return;
        }
        datasetCreation.select.innerHTML = this.datasetCollectionOptions(created.uniqueId);
        datasetCreation.select.value = created.uniqueId;
        datasetCreation.select.dataset.previousValue = created.uniqueId;
        this.selectedItem.collectionUniqueId = created.uniqueId;
        datasetCreation.select.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        this.setLibraryTab('collections-tab');
        this.notify('Collection created successfully');
        if (created) {
          await this.selectCollection(created);
        }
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
        this.activeTab = 'verify';
        await this.selectDataset(result.datasetId, true);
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
    const records = data.items || [];
    this.renderRecords(records, 'collection', 'records-tab-content');
    this.renderCollectionSource(records);
  }

  async loadDatasetRecords() {
    try {
      const data = await this.request(`/json/datasetRecords?datasetId=${this.selectedItem.id}&limit=50&offset=0`);
      this.datasetRecords = data.records || [];
      const hasTransformations = (this.selectedItem.fieldOptions || []).some(Boolean);
      this.renderRecords(data.transformedRecords || this.datasetRecords, 'dataset', 'records-tab-content', hasTransformations);
      this.renderSource(data.sourceText || '');
      this.renderDatasetVerificationPreview(this.datasetRecords);
      document.querySelectorAll('[data-sample-index]').forEach(sample => {
        sample.textContent = this.datasetSampleValue(Number(sample.dataset.sampleIndex)) || 'No sample value';
      });
    } catch (error) {
      this.datasetRecords = [];
      document.getElementById('records-tab-content').innerHTML = '<div class="data-empty-records error">Parsed records could not be loaded.</div>';
      this.renderDatasetVerificationPreview(this.datasetRecords);
      this.notify(error.message, true);
    }
  }

  renderRecords(records, type, targetId, transformed = false) {
    const target = document.getElementById(targetId);
    if (!target) {
      return;
    }
    if (!records.length) {
      target.innerHTML = '<div class="data-empty-records"><i class="fa fa-inbox"></i><p>No records found.</p></div>';
      return;
    }
    const columns = type === 'dataset'
      ? [...new Set(records.flatMap(Object.keys))].map(name => {
        const index = (this.selectedItem.columnNames || []).indexOf(name);
        return {
          name,
          index,
          label: index >= 0 ? this.datasetColumns()[index] : this.title(name)
        };
      })
      : this.collectionRecordColumns();
    const transformedNotice = transformed
      ? '<div class="data-records-preview-notice"><i class="fa fa-wand-magic-sparkles"></i> Transformation preview</div>'
      : '';
    target.innerHTML = `${transformedNotice}<div class="data-records-table-wrap"><table class="data-records-table"><thead><tr><th>#</th>${columns.map(column => `<th${column.index >= 0 ? ` data-column-index="${column.index}"` : ''}>${this.escape(column.label)}</th>`).join('')}</tr></thead>
      <tbody>${records.map((record, index) => `<tr><td>${index + 1}</td>${columns.map(column => `<td>${this.escape(this.recordValue(record, column.name))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  collectionRecordColumns() {
    const configured = Array.isArray(this.selectedItem?.activeTableColumns)
      ? this.selectedItem.activeTableColumns.filter(name => String(name).toLowerCase() !== 'id')
      : [];
    const names = configured.length ? configured : ['name'];
    const available = Array.isArray(this.selectedItem?.tableColumns) ? this.selectedItem.tableColumns : [];
    return names.map(name => {
      const match = available.find(column => column.name === name);
      return {
        name,
        label: match?.label || this.title(name)
      };
    });
  }

  recordValue(record, name) {
    const value = record[name] ?? record.customFields?.[name] ?? '';
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return String(value);
  }

  renderCollectionSource(records) {
    const preview = records.slice(0, 2);
    if (!preview.length) {
      this.renderSource('');
      return;
    }
    this.renderSource(JSON.stringify(preview, null, 2), 'Collection records preview (first 2 accessible records)');
  }

  renderSource(sourceText, description = 'File content preview (up to 12,000 characters)') {
    const target = document.getElementById('source-tab-content');
    if (!target) {
      return;
    }
    if (!sourceText) {
      target.innerHTML = '<p class="data-panel-placeholder">Source content is unavailable.</p>';
      return;
    }
    target.innerHTML = `<p class="data-panel-placeholder">${this.escape(description)}</p><pre class="data-source-preview">${this.escape(sourceText)}</pre>`;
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
      this.showEditorTab(button.dataset.nativeTab, renderer);
    }));
  }

  showEditorTab(name, renderer) {
    if (!this.canLeave()) {
      return;
    }
    this.activeTab = name;
    document.querySelectorAll('[data-native-tab]').forEach(tab => tab.classList.toggle('active', tab.dataset.nativeTab === name));
    this.updateUrl();
    renderer();
    document.getElementById('data-native-content').scrollTop = 0;
  }

  activateAvailableTab(tabs) {
    if (!tabs.some(([name]) => name === this.activeTab)) {
      this.activeTab = 'overview';
    }
  }

  bindRemoveRows(container, refresh = () => {}) {
    container.querySelectorAll('.remove-row').forEach(button => button.onclick = () => {
      if (!confirm('Delete this tab?')) {
        return;
      }
      button.closest('.data-editor-row').remove();
      refresh();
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

  bindCollectionThemePreview() {
    const form = document.getElementById('collection-theme-form');
    if (!form) {
      return;
    }
    const update = () => this.updateCollectionThemePreview(form);
    form.querySelectorAll('[name], [data-color-target]').forEach(input => {
      input.addEventListener('input', update);
      input.addEventListener('change', update);
    });
    update();
  }

  updateCollectionThemePreview(form) {
    const preview = form.querySelector('.collection-theme-preview-header');
    if (!preview) {
      return;
    }
    const properties = {
      headerBgColor: '--collection-preview-header-bg',
      headerTextColor: '--collection-preview-header-text',
      menuBgColor: '--collection-preview-menu-bg',
      menuTextColor: '--collection-preview-menu-text',
      menuBorderColor: '--collection-preview-menu-border',
      menuActiveBgColor: '--collection-preview-active-bg',
      menuActiveTextColor: '--collection-preview-active-text',
      menuActiveBorderColor: '--collection-preview-active-border',
      menuHoverBgColor: '--collection-preview-hover-bg',
      menuHoverTextColor: '--collection-preview-hover-text',
      menuHoverBorderColor: '--collection-preview-hover-border'
    };
    Object.entries(properties).forEach(([name, property]) => {
      const value = form.elements.namedItem(name)?.value?.trim();
      if (value) {
        preview.style.setProperty(property, value);
      } else {
        preview.style.removeProperty(property);
      }
    });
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

  input(label, name, value = '', required = false, type = 'text', placeholder = '') {
    return `<label>${label}${required ? ' <span class="required">*</span>' : ''}<input type="${type}" name="${name}" value="${this.escape(value || '')}" placeholder="${this.escapeAttribute(placeholder)}" ${required ? 'required' : ''}></label>`;
  }

  iconInput(label, name, value = '', useIconName = false) {
    const icon = value || '';
    return `<label>${label}<span class="data-icon-field">
      <span class="data-icon-preview">${this.iconPreview(icon)}</span>
      <input type="text" name="${name}" value="${this.escapeAttribute(icon)}">
      <button type="button" class="button tiny secondary radius" data-browse-icon data-icon-value-format="${useIconName ? 'name' : 'class'}" title="Browse ${label.toLowerCase()}"><i class="fa fa-icons"></i> Browse</button>
    </span></label>`;
  }

  linkInput(label, name, value = '') {
    return `<label>${label}<span class="data-link-field">
      <input type="text" name="${name}" value="${this.escapeAttribute(value || '')}" placeholder="/page">
      <button type="button" class="button tiny secondary radius" data-browse-link title="Browse ${label.toLowerCase()}"><i class="fa fa-search"></i> Browse</button>
    </span></label>`;
  }

  colorInput(label, name, value = '') {
    const color = value || '';
    return `<label>${label}<span class="data-color-field">
      <input type="color" value="${this.color(color)}" data-color-target="${name}" aria-label="${this.escapeAttribute(label)}">
      <input name="${name}" type="text" value="${this.escapeAttribute(color)}" placeholder="#000000">
    </span></label>`;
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

  generateReferenceName(value, preserveTrailingHyphen = false) {
    const referenceName = String(value || '').toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-/, '');
    return preserveTrailingHyphen ? referenceName : referenceName.replace(/-$/, '');
  }

  color(value) {
    return /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
  }

  fontAwesomeIconName(icon) {
    return String(icon || '').trim().replace(/^fa-/, '');
  }

  fontAwesomeIconClass(icon) {
    const value = this.fontAwesomeIconName(icon);
    return value ? `fa-${value}` : '';
  }

  iconPreview(icon) {
    const iconClass = this.fontAwesomeIconClass(icon);
    return iconClass ? `<i class="fa ${this.escapeAttribute(iconClass)}"></i>` : '';
  }

  escape(value) {
    const element = document.createElement('div');
    element.textContent = value == null ? '' : String(value);
    return element.innerHTML;
  }

  escapeAttribute(value) {
    return this.escape(value).replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VisualDataEditor;
}
