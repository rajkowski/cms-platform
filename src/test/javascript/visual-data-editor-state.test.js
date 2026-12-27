/*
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

const VisualDataEditor = require('../../main/webapp/javascript/widgets/editor/visual-data-editor.js');

describe('Visual data editor state', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/data-editor');
    document.body.innerHTML = '';
    localStorage.clear();
  });

  test('toggles side panel visibility and persists the preference', () => {
    document.body.innerHTML = `
      <div id="visual-data-editor-container"></div>
      <button id="toggle-left-panel" aria-pressed="true"></button>
      <button id="toggle-right-panel" aria-pressed="true"></button>`;
    localStorage.setItem('editor-left-panel-hidden', 'true');
    const editor = new VisualDataEditor({});

    editor.setupPanelVisibility();

    const container = document.getElementById('visual-data-editor-container');
    const leftButton = document.getElementById('toggle-left-panel');
    const rightButton = document.getElementById('toggle-right-panel');
    expect(container.classList.contains('left-panel-hidden')).toBe(true);
    expect(leftButton.getAttribute('aria-label')).toBe('Show Left Panel');
    expect(leftButton.getAttribute('aria-pressed')).toBe('false');

    leftButton.click();
    rightButton.click();

    expect(container.classList.contains('left-panel-hidden')).toBe(false);
    expect(container.classList.contains('right-panel-hidden')).toBe(true);
    expect(localStorage.getItem('editor-left-panel-hidden')).toBe('false');
    expect(localStorage.getItem('editor-right-panel-hidden')).toBe('true');
    expect(rightButton.getAttribute('aria-label')).toBe('Show Right Panel');
    expect(rightButton.getAttribute('aria-pressed')).toBe('false');
  });

  test('restores the requested tab and bookmarks a selected dataset', async () => {
    window.history.replaceState({}, '', '/data-editor?view=datasets&datasetId=42&tab=mapping');
    const editor = new VisualDataEditor({ datasetId: 42 });
    editor.canLeave = jest.fn(() => true);
    editor.setLibraryTab = jest.fn();
    editor.request = jest.fn(async () => ({ id: 42, name: 'Customers' }));
    editor.renderDataset = jest.fn();
    editor.loadDatasetRecords = jest.fn();

    await editor.selectDataset(42, true);

    expect(editor.activeTab).toBe('mapping');
    expect(window.location.search).toContain('view=datasets');
    expect(window.location.search).toContain('datasetId=42');
    expect(window.location.search).toContain('tab=mapping');
  });

  test('shows collection header swatches and previews theme changes live', () => {
    document.body.innerHTML = `
      <ul id="collections-list"></ul>
      <div id="collections-empty"></div>
      <span id="collections-count"></span>
      <input id="collections-search">
      <div id="data-native-content"></div>`;
    const editor = new VisualDataEditor({});
    editor.collections = [
      { id: 7, name: 'Products', itemCount: 3, icon: 'box', headerBgColor: '#123456' },
      { id: 8, name: 'Services', itemCount: 2 }
    ];
    editor.selectedItem = {
      name: 'Products',
      allowsGuests: true,
      showListingsLink: true,
      showSearch: true,
      tabs: [{ name: 'Overview', enabled: true }]
    };

    editor.renderCollections();
    document.getElementById('data-native-content').innerHTML = editor.collectionTheme();
    editor.bindCollectionThemePreview();
    const headerBackground = document.querySelector('[name="headerBgColor"]');
    headerBackground.value = '#abcdef';
    headerBackground.dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.querySelector('.collection-color-swatch').style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(document.querySelectorAll('.data-list-item-icon i')[0].classList.contains('fa-box')).toBe(true);
    expect(document.querySelectorAll('.data-list-item-icon i')[1].classList.contains('fa-folder')).toBe(true);
    expect(document.querySelector('.collection-theme-preview-header').style.getPropertyValue('--collection-preview-header-bg')).toBe('#abcdef');
  });

  test('shows the collection icon in the editor header with a folder fallback', async () => {
    document.body.innerHTML = `
      <span id="editor-current-label"></span>
      <div id="data-editor-canvas"></div>
      <div id="records-tab-content"></div>
      <div id="source-tab-content"></div>`;
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 7,
      name: 'Products',
      icon: 'car',
      tabs: []
    };

    await editor.renderCollection();
    expect(document.querySelector('.data-native-header i').classList.contains('fa-car')).toBe(true);

    editor.selectedItem.icon = '';
    await editor.renderCollection();
    expect(document.querySelector('.data-native-header i').classList.contains('fa-folder')).toBe(true);
  });

  test('shows the collection unique id as an editable settings field', () => {
    const editor = new VisualDataEditor({});
    editor.selectedItem = { name: 'Products', uniqueId: 'featured-products' };

    const markup = editor.collectionSettings();

    expect(markup).toContain('name="uniqueId"');
    expect(markup).toContain('value="featured-products"');
    expect(markup).toMatch(/name="uniqueId"[^>]*required/);
  });

  test('separates collection privacy and group permissions with one save action', () => {
    document.body.innerHTML = '<div id="data-editor-canvas"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = { groups: [{ id: 1, name: 'Editors' }] };

    document.getElementById('data-editor-canvas').innerHTML = editor.collectionPermissions();

    const form = document.getElementById('collection-permissions-form');
    const cards = form.querySelectorAll(':scope > .data-editor-card');
    expect(cards).toHaveLength(2);
    expect(cards[0].querySelector('h4').textContent).toBe('Guest Privacy');
    expect(cards[1].querySelector('h4').textContent).toBe('Group Permissions');
    expect(form.querySelectorAll('button[type="submit"]')).toHaveLength(1);
  });

  test('provides collection icon and listings page link choosers', () => {
    document.body.innerHTML = '<div id="data-editor-canvas"><div id="data-native-content"></div></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      name: 'Products',
      uniqueId: 'products',
      icon: 'box',
      listingsLink: '/products'
    };
    window.iconPickerModal = {
      show: jest.fn((callback, currentIcon) => {
        expect(currentIcon).toBe('fa-box');
        callback('fa-briefcase');
      })
    };
    window.pageLinkPickerModal = {
      show: jest.fn((callback, currentLink) => {
        expect(currentLink).toBe('/products');
        callback('/catalog/products');
      })
    };
    document.getElementById('data-native-content').innerHTML = editor.collectionSettings();
    editor.bindDirty();
    editor.bindCollectionSettings();

    document.querySelector('[data-browse-icon]').click();
    document.querySelector('[data-browse-link]').click();

    expect(document.querySelector('[name="icon"]').value).toBe('briefcase');
    expect(document.querySelector('.data-icon-preview').innerHTML).toContain('fa-briefcase');
    expect(document.querySelector('[name="listingsLink"]').value).toBe('/catalog/products');
    expect(editor.isDirty).toBe(true);
  });

  test('adds, filters, reorders, removes, and saves collection table columns', () => {
    document.body.innerHTML = '<div id="data-editor-canvas"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      activeTableColumns: ['name', 'summary'],
      tableColumns: [
        { name: 'name', label: 'Name' },
        { name: 'summary', label: 'Text Summary' },
        { name: 'category', label: 'Category', custom: true },
        { name: 'description', label: 'Description' }
      ]
    };
    editor.postCollection = jest.fn();
    document.getElementById('data-editor-canvas').innerHTML = editor.collectionColumns();
    editor.bindCollectionColumns();

    const search = document.getElementById('collection-column-search');
    search.value = 'custom';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelector('[data-column-name="category"]').hidden).toBe(false);
    expect(document.querySelector('[data-column-name="description"]').hidden).toBe(true);
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));

    document.querySelector('[data-column-name="category"] [data-column-action="add"]').click();
    const selectedCategory = document.querySelector('#selected-collection-columns [data-column-name="category"]');
    selectedCategory.querySelector('[data-column-action="up"]').click();
    selectedCategory.querySelector('[data-column-action="remove"]').click();
    document.querySelector('[data-column-name="description"] [data-column-action="add"]').click();
    document.querySelector('#selected-collection-columns [data-column-name="summary"] [data-column-action="up"]').click();

    document.querySelector('#collection-columns-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(editor.postCollection).toHaveBeenCalledWith('columns', {
      columns: JSON.stringify(['summary', 'name', 'description'])
    });
    expect(editor.isDirty).toBe(true);
  });

  test('uses configured collection table columns and keeps the record number column', () => {
    document.body.innerHTML = '<div id="records-tab-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      activeTableColumns: ['id', 'name', 'sku'],
      tableColumns: [
        { name: 'id', label: 'Id' },
        { name: 'name', label: 'Product' },
        { name: 'sku', label: 'SKU', custom: true }
      ]
    };

    editor.renderRecords([
      { id: 12, name: 'Widget', customFields: { sku: 'W-12' } }
    ], 'collection', 'records-tab-content');

    const headers = [...document.querySelectorAll('th')].map(header => header.textContent);
    const cells = [...document.querySelectorAll('td')].map(cell => cell.textContent);
    expect(headers).toEqual(['#', 'Product', 'SKU']);
    expect(cells).toEqual(['1', 'Widget', 'W-12']);
    expect(headers).not.toContain('Id');
  });

  test('falls back to the name column when a collection has no table column setting', () => {
    document.body.innerHTML = '<div id="records-tab-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      activeTableColumns: [],
      tableColumns: [{ name: 'name', label: 'Record name' }]
    };

    editor.renderRecords([{ id: 4, name: 'Example' }], 'collection', 'records-tab-content');

    expect([...document.querySelectorAll('th')].map(header => header.textContent)).toEqual(['#', 'Record name']);
  });

  test('shows only the first two complete collection records in the source preview', () => {
    document.body.innerHTML = '<div id="source-tab-content"></div>';
    const editor = new VisualDataEditor({});
    const records = [
      { id: 1, name: 'One', description: 'First', customFields: { color: 'Red' } },
      { id: 2, name: 'Two', description: 'Second', customFields: { color: 'Blue' } },
      { id: 3, name: 'Three', description: 'Third', customFields: { color: 'Green' } }
    ];

    editor.renderCollectionSource(records);

    expect(JSON.parse(document.querySelector('.data-source-preview').textContent)).toEqual(records.slice(0, 2));
    expect(document.querySelector('.data-panel-placeholder').textContent).toContain('first 2 accessible records');
  });

  test('provides an icon browser and color choosers when editing a category', () => {
    document.body.innerHTML = `
      <div id="data-editor-canvas">
        <button id="new-category-btn" type="button">Add Category</button>
        <div id="category-form-host"></div>
      </div>`;
    const editor = new VisualDataEditor({});
    window.iconPickerModal = {
      show: jest.fn((callback, currentIcon) => {
        expect(currentIcon).toBe('');
        callback('fa-tags');
      })
    };

    editor.bindCategories();
    document.getElementById('new-category-btn').click();
    document.querySelector('[data-browse-icon]').click();

    expect(window.iconPickerModal.show).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[name="icon"]').value).toBe('fa-tags');
    expect(document.querySelector('.data-icon-preview').innerHTML).toContain('fa-tags');
    expect(document.querySelector('[data-color-target="headerBgColor"]')).not.toBeNull();
    expect(document.querySelector('[data-color-target="headerTextColor"]')).not.toBeNull();
    expect(document.querySelector('[name="itemUrlText"]').getAttribute('placeholder')).toBe('View Site');
  });

  test('generates a new category unique id until it is manually edited', () => {
    document.body.innerHTML = `
      <div id="data-editor-canvas">
        <button id="new-category-btn" type="button">Add Category</button>
        <div id="category-form-host"></div>
      </div>`;
    const editor = new VisualDataEditor({});

    editor.bindCategories();
    document.getElementById('new-category-btn').click();
    const nameInput = document.querySelector('#category-form [name="name"]');
    const uniqueIdInput = document.querySelector('#category-form [name="uniqueId"]');

    nameInput.value = 'Featured Products!';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    expect(uniqueIdInput.value).toBe('featured-products');

    uniqueIdInput.value = 'Custom.Category';
    uniqueIdInput.dispatchEvent(new Event('input', { bubbles: true }));
    expect(uniqueIdInput.value).toBe('customcategory');
    nameInput.value = 'Different Category';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    expect(uniqueIdInput.value).toBe('customcategory');
  });

  test('visually manages all collection custom field types and serializes their JSON', () => {
    document.body.innerHTML = '<div id="data-editor-canvas"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      customFields: [
        { label: 'Status', name: 'status', type: 'list', list: 'open=Open, closed=Closed' }
      ]
    };
    editor.postCollection = jest.fn();
    document.getElementById('data-editor-canvas').innerHTML = editor.collectionFields();
    editor.bindCollectionFields();

    expect([...document.querySelectorAll('.custom-field-type option')].map(option => option.value)).toEqual([
      'text', 'textarea', 'html', 'list', 'multi-select list'
    ]);
    expect(document.querySelector('.custom-field-options').hidden).toBe(false);
    expect(document.querySelector('.field-item').classList.contains('expanded')).toBe(false);
    expect(document.querySelector('[data-field-action="toggle"]').getAttribute('aria-expanded')).toBe('false');

    document.getElementById('add-custom-field').click();
    const added = document.querySelector('.field-item:last-child');
    expect(added.classList.contains('expanded')).toBe(true);
    added.querySelector('.custom-field-label').value = 'Notes';
    added.querySelector('.custom-field-label').dispatchEvent(new Event('input', { bubbles: true }));
    expect(added.querySelector('.custom-field-name').value).toBe('notes');
    const type = added.querySelector('.custom-field-type');
    type.value = 'textarea';
    type.dispatchEvent(new Event('change', { bubbles: true }));
    const firstField = document.querySelector('.field-item:first-child');
    expect(firstField.draggable).toBe(true);
    firstField.querySelector('.field-item-handle').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    firstField.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }));
    added.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }));
    added.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
    expect(firstField.classList.contains('dragging')).toBe(false);

    document.getElementById('collection-fields-form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    expect(editor.postCollection).toHaveBeenCalledWith('customFields', {
      customFields: JSON.stringify([
        { label: 'Notes', name: 'notes', type: 'textarea' },
        { label: 'Status', name: 'status', type: 'list', list: 'open=Open, closed=Closed' }
      ], null, 2)
    });
  });

  test('generates collection and new custom field reference names until manually edited', () => {
    document.body.innerHTML = `
      <form id="new-collection-form">
        <input id="collection-name">
        <input id="collection-unique-id">
      </form>
      <div id="data-editor-canvas"></div>`;
    const editor = new VisualDataEditor({});
    editor.setupCollectionNameGeneration();
    editor.selectedItem = { customFields: [] };
    document.getElementById('data-editor-canvas').innerHTML = editor.collectionFields();
    editor.bindCollectionFields();

    const collectionName = document.getElementById('collection-name');
    const uniqueId = document.getElementById('collection-unique-id');
    collectionName.value = 'Featured Products!';
    collectionName.dispatchEvent(new Event('input', { bubbles: true }));
    expect(uniqueId.value).toBe('featured-products');

    uniqueId.value = 'custom';
    uniqueId.dispatchEvent(new Event('input', { bubbles: true }));
    collectionName.value = 'Different Name';
    collectionName.dispatchEvent(new Event('input', { bubbles: true }));
    expect(uniqueId.value).toBe('custom');

    document.getElementById('add-custom-field').click();
    const label = document.querySelector('.custom-field-label');
    const referenceName = document.querySelector('.custom-field-name');
    label.value = 'Opening Hours';
    label.dispatchEvent(new Event('input', { bubbles: true }));
    expect(referenceName.value).toBe('opening-hours');
    label.value = 'Business Hours';
    label.dispatchEvent(new Event('input', { bubbles: true }));
    expect(referenceName.value).toBe('business-hours');
    referenceName.value = 'Store.Hours';
    referenceName.dispatchEvent(new Event('input', { bubbles: true }));
    label.value = 'Hours';
    label.dispatchEvent(new Event('input', { bubbles: true }));
    expect(referenceName.value).toBe('Store.Hours');
    expect(referenceName.checkValidity()).toBe(true);
  });

  test('shows a configured icon and color swatch in category rows', () => {
    const editor = new VisualDataEditor({});

    document.body.innerHTML = editor.categoryCard({
      id: 9,
      name: 'Featured',
      icon: 'fa-star',
      headerBgColor: '#123456'
    });

    expect(document.querySelector('.category-card-icon i').classList.contains('fa-star')).toBe(true);
    expect(document.querySelector('.category-card-color').style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(editor.categoryCard({ id: 10, name: 'Plain' })).not.toContain('category-card-color');
  });

  test('preserves the active tab while saving and reselecting', async () => {
    const editor = new VisualDataEditor({ tab: 'theme' });
    editor.selectedType = 'collection';
    editor.selectedItem = { id: 7, uniqueId: 'products' };
    editor.activeTab = 'theme';
    editor.post = jest.fn(async () => ({ collection: { id: 7, uniqueId: 'featured-products' } }));
    editor.notify = jest.fn();
    editor.loadCollections = jest.fn(async () => {
      editor.collections = [{ id: 7, uniqueId: 'featured-products' }];
    });
    editor.selectCollection = jest.fn();

    await editor.postAndReload('/json/saveCollection', new FormData(), 'Collection saved');

    expect(editor.selectCollection).toHaveBeenCalledWith(
      { id: 7, uniqueId: 'featured-products' },
      true
    );
    expect(editor.activeTab).toBe('theme');
  });

  test('falls back to overview for a tab unavailable on the selected object', () => {
    const editor = new VisualDataEditor({ tab: 'configuration' });

    editor.activateAvailableTab([
      ['overview', 'Overview'],
      ['settings', 'Settings']
    ]);

    expect(editor.activeTab).toBe('overview');
  });

  test('renders dataset records and source in the side panel', async () => {
    document.body.innerHTML = '<div id="records-tab-content"></div><div id="source-tab-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = { id: 42 };
    editor.request = jest.fn(async () => ({
      records: [{ name: 'Example' }],
      transformedRecords: [{ name: 'EXAMPLE' }],
      sourceText: 'name\nExample'
    }));
    editor.selectedItem.fieldOptions = ['uppercase'];

    await editor.loadDatasetRecords();

    expect(document.getElementById('records-tab-content').textContent).toContain('Transformation preview');
    expect(document.getElementById('records-tab-content').textContent).toContain('EXAMPLE');
    expect(document.getElementById('records-tab-content').textContent).not.toContain('Example');
    expect(document.getElementById('source-tab-content').textContent).toContain('name');
    expect(document.getElementById('source-tab-content').textContent).toContain('Example');
    expect(document.querySelector('#records-tab-content tbody tr td:first-child').textContent).toBe('1');
  });

  test('uses renamed columns in the transformation preview and updates them live', async () => {
    document.body.innerHTML = `
      <div id="data-native-content"></div>
      <div id="records-tab-content"></div>
      <div id="source-tab-content"></div>`;
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: 'customers',
      columnNames: ['raw_name'],
      fieldTitles: ['Name'],
      fieldMappings: ['name'],
      fieldOptions: ['uppercase']
    };
    editor.collections = [{ id: 7, uniqueId: 'customers', name: 'Customers' }];
    editor.collectionDetails.set('customers', { categories: [] });
    editor.request = jest.fn(async () => ({
      records: [{ raw_name: 'Ada' }],
      transformedRecords: [{ raw_name: 'ADA' }]
    }));

    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();
    await editor.loadDatasetRecords();

    expect(document.querySelector('#records-tab-content th[data-column-index="0"]').textContent)
      .toBe('Name');
    const input = document.querySelector('.mapping-title');
    input.value = 'Customer Name';
    input.dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.querySelector('#records-tab-content th[data-column-index="0"]').textContent)
      .toBe('Customer Name');
  });

  test('detects supported dataset formats from local and remote filenames', () => {
    const editor = new VisualDataEditor({});

    expect(editor.datasetFileType('', 'customers.csv')).toBe('text/csv');
    expect(editor.datasetFileType('', 'https://example.com/regions.geojson?version=2')).toBe('application/vnd.geo+json');
    expect(editor.datasetFileType('application/json', 'feed.xml')).toBe('application/json');
    expect(editor.datasetFileType('', 'unknown.data')).toBe('');
  });

  test('serializes configured import request headers', () => {
    document.body.innerHTML = `
      <div id="import-request-headers-container">
        <div class="import-request-header-row">
          <input class="request-header-name" value="Authorization">
          <input class="request-header-value" value="Bearer token">
        </div>
      </div>`;
    const editor = new VisualDataEditor({});

    expect(JSON.parse(editor.importRequestConfig())).toEqual({
      headers: { Authorization: 'Bearer token' }
    });
  });

  test('renders a first-class verification stage with parser controls and preview data', () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      filename: 'customers.csv',
      fileType: 'text/csv',
      rowCount: 2,
      columnCount: 2,
      columnNames: ['Name', 'Email'],
      fieldTitles: ['Name', 'Email'],
      columnConfiguration: '',
      requestConfig: { parser: { delimiter: ';', quote: '"', hasHeader: true } }
    };
    editor.datasetRecords = [
      { Name: 'Ada', Email: 'ada@example.com' },
      { Name: 'Grace', Email: 'grace@example.com' }
    ];

    document.getElementById('data-native-content').innerHTML = editor.datasetVerification();
    editor.renderDatasetVerificationPreview(editor.datasetRecords);

    expect(document.querySelector('.dataset-setup-progress').textContent).toContain('Verify data');
    expect(document.querySelector('[name="delimiter"]').value).toBe(';');
    expect(document.querySelector('#dataset-verification-preview').textContent).toContain('Ada');
    expect([...document.querySelectorAll('#dataset-verification-preview tbody tr td:first-child')]
      .map(cell => cell.textContent)).toEqual(['1', '2']);
  });

  test('selects the Connect and Map tab when data verification continues', () => {
    document.body.innerHTML = '<div id="data-editor-canvas"></div>';
    const editor = new VisualDataEditor({ tab: 'verify' });
    editor.selectedType = 'dataset';
    editor.selectedItem = {
      id: 42,
      filename: 'customers.csv',
      fileType: 'text/csv',
      rowCount: 2,
      columnCount: 2,
      columnNames: ['Name', 'Email'],
      requestConfig: {}
    };
    editor.renderDatasetTab = jest.fn();
    editor.canLeave = jest.fn(() => true);
    document.getElementById('data-editor-canvas').innerHTML = editor.editorShell('Customers', 'fa-database', [
      ['overview', 'Overview', 'fa-info-circle'],
      ['verify', 'Verify Data', 'fa-clipboard-check'],
      ['mapping', 'Connect & Map', 'fa-random']
    ]);
    document.getElementById('data-native-content').innerHTML = editor.datasetVerification();
    document.getElementById('data-native-content').scrollTop = 250;
    editor.bindDatasetVerification();

    document.getElementById('continue-to-dataset-mapping').click();

    expect(editor.activeTab).toBe('mapping');
    expect(document.querySelector('[data-native-tab="mapping"]').classList.contains('active')).toBe(true);
    expect(document.querySelector('[data-native-tab="verify"]').classList.contains('active')).toBe(false);
    expect(editor.renderDatasetTab).toHaveBeenCalledTimes(1);
    expect(window.location.search).toContain('tab=mapping');
    expect(document.getElementById('data-native-content').scrollTop).toBe(0);
  });

  test('scrolls tab content to the top when a tab is clicked', () => {
    document.body.innerHTML = `
      <button data-native-tab="overview"></button>
      <button data-native-tab="mapping"></button>
      <div id="data-native-content"></div>`;
    const editor = new VisualDataEditor({});
    const render = jest.fn();
    editor.canLeave = jest.fn(() => true);
    document.getElementById('data-native-content').scrollTop = 180;
    editor.bindEditorTabs(render);

    document.querySelector('[data-native-tab="mapping"]').click();

    expect(editor.activeTab).toBe('mapping');
    expect(render).toHaveBeenCalledTimes(1);
    expect(document.getElementById('data-native-content').scrollTop).toBe(0);
  });

  test('maps matching columns and reports connection readiness', () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: 'customers',
      columnNames: ['Name', 'Email', 'Website'],
      fieldTitles: ['Name', 'Email', 'Website'],
      fieldMappings: [],
      fieldOptions: []
    };
    editor.collections = [{ id: 7, uniqueId: 'customers', name: 'Customers' }];
    editor.collectionDetails.set('customers', { categories: [] });

    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.autoMapDatasetColumns();

    expect([...document.querySelectorAll('.mapping-target')].map(select => select.value)).toEqual(['name', 'email', 'url']);
    expect(document.getElementById('dataset-mapping-readiness').textContent).toContain('Ready to connect');
  });

  test('syncs to the newly selected collection instead of the persisted target', async () => {
    document.body.innerHTML = `
      <div id="data-native-content"></div>
      <form id="dataset-sync-form"></form>
      <button id="sync-now-btn"></button>
      <button id="remove-synced-btn"></button>`;
    const editor = new VisualDataEditor({});
    editor.token = 'token';
    editor.selectedType = 'dataset';
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: 'old-collection',
      categoryId: 12,
      columnNames: ['Name'],
      fieldTitles: ['Name'],
      fieldMappings: ['name'],
      fieldOptions: []
    };
    editor.collections = [
      { id: 1, name: 'Old', uniqueId: 'old-collection' },
      { id: 2, name: 'New', uniqueId: 'new-collection' }
    ];
    editor.collectionDetails.set('old-collection', { categories: [] });
    editor.collectionDetails.set('new-collection', { categories: [] });
    editor.postAndReload = jest.fn();
    window.confirm = jest.fn(() => true);
    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();
    const mappingSelect = document.querySelector('[name="collectionUniqueId"]');
    mappingSelect.value = 'new-collection';
    mappingSelect.dispatchEvent(new Event('change', { bubbles: true }));
    editor.bindDatasetSync();

    document.getElementById('sync-now-btn').click();
    await Promise.resolve();

    const submitted = editor.postAndReload.mock.calls[0][1];
    expect(submitted.get('collectionUniqueId')).toBe('new-collection');
    expect(editor.selectedItem.categoryId).toBe(-1);
  });

  test('saves mappings without a collection and blocks sync until one is selected', async () => {
    document.body.innerHTML = `
      <div id="data-native-content"></div>
      <form id="dataset-sync-form"></form>
      <button id="sync-now-btn"></button>
      <button id="remove-synced-btn"></button>`;
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: null,
      columnNames: ['Name'],
      fieldTitles: ['Name'],
      fieldMappings: ['name'],
      fieldOptions: []
    };
    editor.collections = [];
    editor.saveDataset = jest.fn();
    editor.postAndReload = jest.fn();
    editor.notify = jest.fn();
    window.confirm = jest.fn(() => true);
    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();

    document.getElementById('dataset-mapping-form').dispatchEvent(new Event('submit', {
      bubbles: true,
      cancelable: true
    }));

    expect(editor.saveDataset).toHaveBeenCalledWith(
      expect.objectContaining({ collectionUniqueId: '' }),
      'mapping'
    );
    expect(editor.notify).not.toHaveBeenCalledWith('Choose a target collection', true);

    editor.bindDatasetSync();
    document.getElementById('sync-now-btn').click();

    expect(editor.notify).toHaveBeenCalledWith('Choose a target collection before syncing', true);
    expect(editor.postAndReload).not.toHaveBeenCalled();
    expect(window.confirm).not.toHaveBeenCalled();
  });

  test('shows synchronization progress and refreshes until completion', async () => {
    jest.useFakeTimers();
    document.body.innerHTML = `
      <div id="data-native-content"></div>
      <span id="datasets-count"></span>
      <input id="datasets-search" value="">
      <div id="datasets-empty"></div>
      <ul id="datasets-list"></ul>`;
    const editor = new VisualDataEditor({});
    editor.selectedType = 'dataset';
    editor.activeTab = 'overview';
    editor.selectedItem = {
      id: 42,
      rowCount: 200,
      rowsProcessed: 50,
      processStatus: 1,
      syncStatus: 1,
      syncMessage: ''
    };
    editor.datasets = [{ id: 42, name: 'Customers', rowCount: 200, rowsProcessed: 50 }];
    editor.renderDatasetTab = jest.fn();
    editor.request = jest.fn(async () => ({
      ...editor.selectedItem,
      rowsProcessed: 200,
      processStatus: 0,
      syncStatus: 0,
      syncMessage: 'Synchronized 200 records'
    }));

    document.getElementById('data-native-content').innerHTML = editor.datasetOverview();
    expect(document.querySelector('.dataset-sync-progress-track').getAttribute('aria-valuenow')).toBe('25');
    expect(document.querySelector('.dataset-sync-progress').textContent).toContain('50 of 200');

    editor.startDatasetStatusRefresh();
    jest.advanceTimersByTime(1500);
    await Promise.resolve();
    await Promise.resolve();

    expect(editor.request).toHaveBeenCalledWith('/json/datasetDetails?id=42');
    expect(editor.renderDatasetTab).toHaveBeenCalled();
    expect(editor.datasetSynchronizationRunning()).toBe(false);
    expect(editor.datasetStatusRefreshTimer).toBeNull();
    expect(editor.datasets[0].rowsProcessed).toBe(200);
    expect(document.getElementById('datasets-list').textContent).toContain('200 / 200 records');
    jest.useRealTimers();
  });

  test('shows and refreshes synchronization progress on the Sync tab', async () => {
    jest.useFakeTimers();
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedType = 'dataset';
    editor.activeTab = 'sync';
    editor.selectedItem = {
      id: 42,
      rowCount: 10,
      rowsProcessed: 4,
      processStatus: 1,
      syncStatus: 1,
      syncMessage: ''
    };
    editor.renderDatasetTab = jest.fn();
    editor.request = jest.fn(async () => ({
      ...editor.selectedItem,
      rowsProcessed: 10,
      processStatus: 0,
      syncStatus: 0,
      syncMessage: 'Synchronized 10 records'
    }));

    document.getElementById('data-native-content').innerHTML = editor.datasetSync();
    expect(document.querySelector('.dataset-sync-progress').textContent).toContain('4 of 10');

    editor.startDatasetStatusRefresh();
    jest.advanceTimersByTime(1500);
    await Promise.resolve();
    await Promise.resolve();

    expect(editor.renderDatasetTab).toHaveBeenCalledTimes(1);
    expect(editor.datasetSynchronizationRunning()).toBe(false);
    document.getElementById('data-native-content').innerHTML = editor.datasetSync();
    expect(document.querySelector('.dataset-sync-progress-track').getAttribute('aria-valuenow')).toBe('100');
    expect(document.querySelector('.dataset-sync-progress').textContent).toContain('Synchronized 10 records');
    jest.useRealTimers();
  });

  test('keeps synchronization progress after completion without a server message', () => {
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      rowCount: 10,
      rowsProcessed: 4,
      processStatus: 1,
      syncStatus: 1,
      syncMessage: ''
    };

    expect(editor.datasetSynchronizationProgress()).toContain('Synchronization in progress');

    editor.selectedItem = {
      ...editor.selectedItem,
      rowsProcessed: 4,
      processStatus: 0,
      syncStatus: 0
    };
    const completed = editor.datasetSynchronizationProgress();

    expect(completed).toContain('Synchronization complete');
    expect(completed).toContain('aria-valuenow="100"');
    expect(completed).toContain('10 of 10 rows processed');
  });

  test('dismisses dataset synchronization status across automatic refreshes', () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedType = 'dataset';
    editor.selectedItem = {
      id: 42,
      rowCount: 10,
      rowsProcessed: 4,
      processStatus: 1,
      syncStatus: 1,
      syncMessage: ''
    };

    document.getElementById('data-native-content').innerHTML = editor.datasetOverview();
    editor.bindDatasetSynchronizationDismissal();
    document.querySelector('.dataset-sync-dismiss').click();

    expect(document.querySelector('.dataset-sync-progress')).toBeNull();
    expect(editor.datasetOverview()).not.toContain('dataset-sync-progress');

    editor.selectedItem.id = 43;
    expect(editor.datasetOverview()).toContain('dataset-sync-progress');
  });

  test('shows synchronization status again when a new sync starts', async () => {
    document.body.innerHTML = `
      <form id="dataset-sync-form"></form>
      <button id="sync-now-btn"></button>
      <button id="remove-synced-btn"></button>`;
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: 'customers'
    };
    editor.dismissedDatasetSynchronizations.add(42);
    editor.notify = jest.fn();
    editor.postAndReload = jest.fn(async () => {});
    window.confirm = jest.fn(() => true);

    editor.bindDatasetSync();
    document.getElementById('sync-now-btn').click();
    await Promise.resolve();

    expect(editor.dismissedDatasetSynchronizations.has(42)).toBe(false);
    expect(editor.postAndReload).toHaveBeenCalledWith('/json/datasetSync', expect.any(FormData), 'Synchronization started');
  });

  test('configures multiple dataset transformations with values in a modal', () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      columnNames: ['Name', 'Website'],
      fieldTitles: ['Name', 'Website'],
      fieldMappings: ['name', 'url'],
      fieldOptions: ['uppercase', 'lowercase;replace("old","new");validateUrl']
    };

    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();

    const buttons = document.querySelectorAll('.mapping-options-configure');
    expect(buttons[0].textContent).toBe('1 option');
    expect(buttons[1].textContent).toBe('3 options (Custom)');

    buttons[1].click();
    expect(document.getElementById('dataset-transform-modal').classList.contains('active')).toBe(true);
    expect([...document.querySelectorAll('.dataset-transform-option')].map(row => row.dataset.transform)).toEqual([
      'lowercase', 'replace', 'validateUrl', 'caps', 'uppercase', 'split', 'setValue',
      'prepend', 'append', 'blank', 'uriEncode', 'equals', 'notEquals', 'contains', 'startsWith',
      'skipDuplicates', 'custom'
    ]);
    expect(document.querySelector('[data-transform="lowercase"] .dataset-transform-select').checked).toBe(true);
    expect([...document.querySelectorAll('[data-transform="replace"] .dataset-transform-value')]
      .map(input => input.value)).toEqual(['old', 'new']);
    expect([...document.querySelectorAll('.dataset-transform-option')]
      .filter(row => row.querySelector('.dataset-transform-select').checked)
      .map(row => row.dataset.transform)).toEqual(['lowercase', 'replace', 'validateUrl']);

    document.querySelector('[data-transform="append"] .dataset-transform-select').click();
    document.querySelector('[data-transform="append"] .dataset-transform-value').value = '!';
    document.querySelector('[data-transform="append"] .dataset-transform-move-up').click();
    document.querySelector('[data-transform="append"] .dataset-transform-move-up').click();
    document.querySelector('[data-transform="append"] .dataset-transform-move-up').click();
    document.querySelector('#dataset-transform-form').dispatchEvent(new Event('submit', {
      bubbles: true,
      cancelable: true
    }));

    expect(document.querySelectorAll('.mapping-options')[1].value)
      .toBe('append("!");lowercase;replace("old","new");validateUrl');
    expect(buttons[1].textContent).toBe('4 options (Custom)');
  });

  test('renders the source column name in each custom field mapping option', () => {
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      columnNames: ['raw_company', 'raw_note'],
      fieldTitles: ['Company & Partners', 'Internal <note>']
    };

    document.body.innerHTML = editor.datasetMapping();

    const customLabels = [...document.querySelectorAll('.mapping-target option[value="custom"]')]
      .map(option => option.textContent);
    expect(customLabels).toEqual([
      'Custom field (Company & Partners)',
      'Custom field (Internal <note>)'
    ]);
    expect(document.querySelectorAll('.mapping-target')[1]
      .querySelector('option[value="custom"]').outerHTML).toContain('Internal &lt;note&gt;');
  });

  test('renames mapping columns without changing their source names', async () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      collectionUniqueId: 'customers',
      categoryId: -1,
      columnNames: ['raw_company'],
      fieldTitles: ['Company'],
      fieldMappings: ['name'],
      fieldTypes: [],
      fieldOptions: []
    };
    editor.collections = [{ id: 7, uniqueId: 'customers', name: 'Customers' }];
    editor.collectionDetails.set('customers', { categories: [] });
    editor.saveDataset = jest.fn();
    editor.dirty = jest.fn();

    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();
    const input = document.querySelector('.mapping-title');
    input.value = 'Customer name';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('dataset-mapping-form').dispatchEvent(new Event('submit', {
      bubbles: true,
      cancelable: true
    }));

    const values = editor.saveDataset.mock.calls[0][0];
    expect(input.value).toBe('Customer name');
    expect(document.querySelector('.mapping-source').textContent).toContain('Source: raw_company');
    expect(document.querySelector('[name="uniqueColumnName"] option[data-column-index="0"]').value)
      .toBe('Customer name');
    expect(JSON.parse(values.mapping)[0]).toEqual(expect.objectContaining({
      title: 'Customer name',
      mapping: 'name'
    }));
    expect(editor.selectedItem.columnNames).toEqual(['raw_company']);
  });

  test('lets custom mappings choose and preserve a field type', () => {
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      columnNames: ['Active', 'Price'],
      fieldTitles: ['Active', 'Price'],
      fieldMappings: ['custom', 'custom'],
      fieldTypes: ['boolean', 'money'],
      fieldOptions: ['', '']
    };
    document.body.innerHTML = editor.datasetMapping();

    const typeSelects = [...document.querySelectorAll('.mapping-type')];
    expect(typeSelects.map(select => select.value)).toEqual(['boolean', 'money']);
    expect(typeSelects.every(select => !select.disabled)).toBe(true);
    expect(typeSelects.map(select => select.closest('label').hidden)).toEqual([false, false]);
  });

  test('infers friendly custom field types from sample values', () => {
    const editor = new VisualDataEditor({});
    editor.datasetRecords = [{
      active: 'yes',
      ratio: '12.5%',
      price: '$42.10',
      website: 'https://example.com'
    }];

    expect(editor.datasetSampleType(0)).toBe('boolean');
    expect(editor.datasetSampleType(1)).toBe('percent');
    expect(editor.datasetSampleType(2)).toBe('money');
    expect(editor.datasetSampleType(3)).toBe('url');
  });

  test('preserves repeated transformations entered through custom options', () => {
    document.body.innerHTML = '<div id="data-native-content"></div>';
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      columnNames: ['Name'],
      fieldTitles: ['Name'],
      fieldMappings: ['name'],
      fieldOptions: ['append("A");uppercase;append("B")']
    };

    document.getElementById('data-native-content').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();
    document.querySelector('.mapping-options-configure').click();

    const selectedRows = [...document.querySelectorAll('.dataset-transform-option')]
      .filter(row => row.querySelector('.dataset-transform-select').checked);
    expect(selectedRows.map(row => row.dataset.transform)).toEqual(['append', 'uppercase', 'append']);
    expect(selectedRows.filter(row => row.dataset.transform === 'append')
      .map(row => row.querySelector('.dataset-transform-value').value)).toEqual(['A', 'B']);

    selectedRows[2].querySelector('.dataset-transform-move-up').click();
    document.querySelector('#dataset-transform-form').dispatchEvent(new Event('submit', {
      bubbles: true,
      cancelable: true
    }));

    expect(document.querySelector('.mapping-options').value)
      .toBe('append("A");append("B");uppercase');
  });

  test('creates a collection with explicit guest privacy from the modal', async () => {
    document.body.innerHTML = `
      <div id="new-collection-modal">
        <form id="new-collection-form">
          <input name="name" value="Public Directory" required>
          <input type="checkbox" name="allowsGuests" checked>
          <button type="submit">Create</button>
        </form>
      </div>
      <div id="collections-tab"></div>`;
    const form = document.getElementById('new-collection-form');
    const editor = new VisualDataEditor({});
    editor.canLeave = jest.fn(() => true);
    editor.post = jest.fn(async () => ({ collection: { id: 9 } }));
    editor.closeModal = jest.fn();
    editor.setLibraryTab = jest.fn();
    editor.loadCollections = jest.fn(async () => {
      editor.collections = [{ id: 9, name: 'Public Directory' }];
    });
    editor.notify = jest.fn();
    editor.selectCollection = jest.fn();

    await editor.createCollection({ preventDefault: jest.fn(), currentTarget: form });

    const submitted = editor.post.mock.calls[0][1];
    expect(submitted.get('guestPrivacyType')).toBe('3000');
    expect(submitted.has('allowsGuests')).toBe(false);
    expect(editor.selectCollection).toHaveBeenCalledWith({ id: 9, name: 'Public Directory' });
  });

  test('creates and selects a new target collection without leaving the dataset mapping', async () => {
    document.body.innerHTML = `
      <div id="data-editor-canvas"></div>
      <div id="new-collection-modal" class="data-editor-modal" aria-hidden="true">
        <form id="new-collection-form">
          <input id="collection-name" name="name" value="Imported Customers" required>
          <button type="submit">Create</button>
        </form>
      </div>`;
    const editor = new VisualDataEditor({});
    editor.selectedItem = {
      id: 42,
      name: 'Customers import',
      collectionUniqueId: 'leads',
      columnNames: ['Name'],
      fieldTitles: ['Name'],
      fieldMappings: ['name'],
      fieldOptions: []
    };
    editor.collections = [{ id: 7, name: 'Leads', uniqueId: 'leads' }];
    editor.collectionDetails.set('leads', { categories: [] });
    editor.isDirty = true;
    editor.canLeave = jest.fn(() => false);
    editor.post = jest.fn(async () => ({
      collection: { id: 9, name: 'Imported Customers', uniqueId: 'imported-customers' }
    }));
    editor.loadCollections = jest.fn(async () => {
      editor.collections = [
        ...editor.collections,
        { id: 9, name: 'Imported Customers', uniqueId: 'imported-customers' }
      ];
    });
    editor.notify = jest.fn();
    editor.setLibraryTab = jest.fn();
    editor.selectCollection = jest.fn();
    editor.request = jest.fn(async () => ({ categories: [] }));
    document.getElementById('data-editor-canvas').innerHTML = editor.datasetMapping();
    editor.bindDatasetMapping();

    const select = document.querySelector('[name="collectionUniqueId"]');
    select.value = '__new_collection__';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(document.getElementById('new-collection-modal').classList.contains('active')).toBe(true);
    expect(editor.canLeave).not.toHaveBeenCalled();

    await editor.createCollection({
      preventDefault: jest.fn(),
      currentTarget: document.getElementById('new-collection-form')
    });

    expect(select.value).toBe('imported-customers');
    expect(select.options[select.selectedIndex].textContent).toBe('Imported Customers');
    expect(editor.selectedItem.collectionUniqueId).toBe('imported-customers');
    expect(editor.isDirty).toBe(true);
    expect(editor.setLibraryTab).not.toHaveBeenCalled();
    expect(editor.selectCollection).not.toHaveBeenCalled();
  });
});
