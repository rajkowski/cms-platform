/*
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
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const propertiesScript = fs.readFileSync(path.resolve(__dirname, '../../main/webapp/javascript/widgets/editor/visual-workspace-editor-properties.js'), 'utf8');

let requests;
let context;

class MockXMLHttpRequest {
  open(method, url) {
    this.method = method;
    this.url = url;
  }

  send(formData) {
    this.formData = formData;
    requests.push(this);
  }
}

function renderImageInput() {
  document.body.innerHTML = `
    <div id="visual-workspace-editor-wrapper" data-context-path="/cms"
         data-image-upload-url="/cms/image-upload?widget=imageUpload1&token=test-token"></div>
    <input id="site-setting-7" data-property-input value="/old-logo.png">
    <input id="site-setting-7-upload" type="file" data-image-upload-input="site-setting-7"
           data-image-upload-preview="site-setting-7-preview">
    <span data-image-upload-status-for="site-setting-7"></span>
    <img id="site-setting-7-preview" data-image-preview-for="site-setting-7" src="/old-logo.png">
    <button data-image-browser-input="site-setting-7" data-image-browser-preview="site-setting-7-preview">Browse</button>
    <div id="imageBrowserReveal"></div>`;
}

beforeEach(() => {
  requests = [];
  renderImageInput();
  const jQuery = jest.fn(() => ({ on: jest.fn() }));
  jQuery.ajax = jest.fn(() => ({ done: jest.fn() }));
  context = vm.createContext({
    document,
    window,
    URL,
    Event,
    CustomEvent,
    Array,
    FormData,
    XMLHttpRequest: MockXMLHttpRequest,
    $: jQuery,
    alert: jest.fn()
  });
  window.alert = jest.fn();
  vm.runInContext(propertiesScript, context);
});

afterEach(() => {
  document.body.innerHTML = '';
  window.history.replaceState({}, '', '/');
});

test('opens the category selected by the tab URL parameter', () => {
  document.body.innerHTML = `
    <button data-property-category-select="Site: Identity" data-property-category-error="false">Identity</button>
    <button data-property-category-select="Site: Announcement" data-property-category-error="false">Announcement</button>
    <section data-property-category="Site: Identity"></section>
    <section data-property-category="Site: Announcement" hidden></section>`;
  window.history.replaceState({}, '', '/admin/visual-workspace-editor?tab=announcement');

  vm.runInContext(propertiesScript, context);

  const buttons = document.querySelectorAll('[data-property-category-select]');
  const panels = document.querySelectorAll('[data-property-category]');
  expect(buttons[0].classList.contains('active')).toBe(false);
  expect(buttons[1].classList.contains('active')).toBe(true);
  expect(panels[0].hidden).toBe(true);
  expect(panels[1].hidden).toBe(false);
});

test('uploads a logo and updates the tracked image input and preview', () => {
  const fileInput = document.getElementById('site-setting-7-upload');
  const valueInput = document.getElementById('site-setting-7');
  const inputEvent = jest.fn();
  valueInput.addEventListener('input', inputEvent);
  const file = new File(['image'], 'logo.png', { type: 'image/png' });
  Object.defineProperty(fileInput, 'files', { configurable: true, value: [file] });

  fileInput.dispatchEvent(new Event('change'));

  expect(requests).toHaveLength(1);
  expect(requests[0].method).toBe('POST');
  expect(requests[0].url).toBe('/cms/image-upload?widget=imageUpload1&token=test-token');
  requests[0].status = 200;
  requests[0].responseText = '{"location":"/assets/img/logo.png"}';
  requests[0].onload();

  expect(valueInput.value).toBe('/assets/img/logo.png');
  expect(document.getElementById('site-setting-7-preview').src).toContain('/assets/img/logo.png');
  expect(inputEvent).toHaveBeenCalledTimes(1);
  expect(fileInput.disabled).toBe(false);
  expect(fileInput.files).toHaveLength(1);
  expect(document.querySelector('[data-image-upload-status-for="site-setting-7"]').textContent).toBe('Image uploaded');
});

test('shows an error and re-enables the upload control when an upload fails', () => {
  const fileInput = document.getElementById('site-setting-7-upload');
  Object.defineProperty(fileInput, 'files', {
    configurable: true,
    value: [new File(['not-image'], 'logo.txt', { type: 'text/plain' })]
  });
  fileInput.dispatchEvent(new Event('change'));

  requests[0].status = 400;
  requests[0].onload();

  expect(fileInput.disabled).toBe(false);
  expect(window.alert).toHaveBeenCalledWith('There was an error with the file. Make sure to use a .jpg or .png');
  expect(document.querySelector('[data-image-upload-status-for="site-setting-7"]').textContent).toContain('Upload failed');
});
