/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const editorScript = fs.readFileSync(
  path.resolve(__dirname, '../../main/webapp/javascript/widgets/image-editor/image-editor-main.js'),
  'utf8'
);

let ImageEditor;
let editor;
let context;
let modal;

beforeEach(() => {
  document.body.innerHTML = `
    <div id="stock-photo-modal">
      <form id="stock-photo-search-form">
        <input id="stock-photo-query">
        <button id="stock-photo-search-btn">Search</button>
      </form>
      <div id="stock-photo-status"></div>
      <div id="stock-photo-results"></div>
      <div id="stock-photo-pagination"></div>
    </div>
  `;
  modal = { open: jest.fn(), close: jest.fn() };
  context = vm.createContext({
    document,
    URLSearchParams,
    FormData,
    console: { log: jest.fn(), error: jest.fn() },
    setTimeout,
    clearTimeout,
    fetch: jest.fn(),
    Foundation: { Reveal: jest.fn(() => modal) },
    $: jest.fn(() => ({})),
    ImageLibraryManager: class {},
    ImageViewerManager: class {},
    ImagePropertiesManager: class {}
  });
  ImageEditor = vm.runInContext(`${editorScript}\nImageEditor;`, context);
  editor = new ImageEditor({
    apiBaseUrl: '/cms/json',
    contextPath: '/cms',
    token: 'form-token'
  });
  editor.showToast = jest.fn();
});

test('opens the stock photo search modal', () => {
  editor.createFromStockPhoto();

  expect(context.Foundation.Reveal).toHaveBeenCalledTimes(1);
  expect(modal.open).toHaveBeenCalledTimes(1);
});

test('searches and renders attributed Unsplash photos', async () => {
  context.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      photos: [{
        id: 'photo-1',
        thumbnailUrl: 'https://images.unsplash.com/photo-1?w=400',
        altDescription: 'A sunlit desk',
        photographer: 'Example Photographer',
        photographerUrl: 'https://unsplash.com/@example?utm_source=CMS+Platform&utm_medium=referral',
        photoUrl: 'https://unsplash.com/photos/photo-1?utm_source=CMS+Platform&utm_medium=referral'
      }],
      page: 1,
      perPage: 20,
      total: 1,
      totalPages: 1
    })
  });
  editor.stockPhotoQuery = 'sunlit desk';

  await editor.searchStockPhotos();

  const requestUrl = new URL(context.fetch.mock.calls[0][0], 'http://localhost');
  expect(requestUrl.pathname).toBe('/cms/json/unsplash');
  expect(requestUrl.searchParams.get('query')).toBe('sunlit desk');
  expect(requestUrl.searchParams.get('page')).toBe('1');
  expect(document.querySelector('.stock-photo-item img').getAttribute('src')).toBe(
    'https://images.unsplash.com/photo-1?w=400');
  expect(document.querySelector('.stock-photo-attribution').textContent).toContain('Example Photographer');
  expect(document.getElementById('stock-photo-status').textContent).toBe('1 photo found.');
});

test('imports the selected photo and refreshes the image library', async () => {
  const button = document.createElement('button');
  editor.imageLibrary = {
    loadImages: jest.fn().mockResolvedValue(),
    selectImage: jest.fn()
  };
  editor.stockPhotoModal = modal;
  context.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      success: true,
      image: { id: 37, filename: 'unsplash-photo-1.jpg' }
    })
  });

  await editor.importStockPhoto('photo-1', button);

  expect(context.fetch.mock.calls[0][0]).toBe('/cms/json/unsplash');
  expect(context.fetch.mock.calls[0][1].method).toBe('POST');
  expect(context.fetch.mock.calls[0][1].body.get('token')).toBe('form-token');
  expect(context.fetch.mock.calls[0][1].body.get('photoId')).toBe('photo-1');
  expect(editor.imageLibrary.loadImages).toHaveBeenCalledWith(false, true);
  expect(editor.imageLibrary.selectImage).toHaveBeenCalledWith(37);
  expect(modal.close).toHaveBeenCalledTimes(1);
});
