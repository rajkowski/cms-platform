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
    editor.datasetRecords = [{ Name: 'Ada', Email: 'ada@example.com' }];

    document.getElementById('data-native-content').innerHTML = editor.datasetVerification();
    editor.renderDatasetVerificationPreview(editor.datasetRecords);

    expect(document.querySelector('.dataset-setup-progress').textContent).toContain('Verify data');
    expect(document.querySelector('[name="delimiter"]').value).toBe(';');
    expect(document.querySelector('#dataset-verification-preview').textContent).toContain('Ada');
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
});
