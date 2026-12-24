/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const viewerScript = fs.readFileSync(
  path.resolve(__dirname, '../../main/webapp/javascript/widgets/image-editor/image-viewer-manager.js'),
  'utf8'
);
const propertiesScript = fs.readFileSync(
  path.resolve(__dirname, '../../main/webapp/javascript/widgets/image-editor/image-properties-manager.js'),
  'utf8'
);
const editorScript = fs.readFileSync(
  path.resolve(__dirname, '../../main/webapp/javascript/widgets/image-editor/image-editor-main.js'),
  'utf8'
);

test('reset redraws the original image after a crop and straighten', () => {
  const context = vm.createContext({
    document,
    console,
    confirm: jest.fn(() => true),
    requestAnimationFrame: callback => callback()
  });
  const ImageViewerManager = vm.runInContext(`${viewerScript}\nImageViewerManager;`, context);
  const editor = {
    clearModified: jest.fn(),
    updateSaveButton: jest.fn()
  };
  const viewer = new ImageViewerManager(editor);
  const originalImage = { width: 1200, height: 800 };
  const croppedImage = { width: 600, height: 400 };
  const originalImageData = { width: 1200, height: 800 };
  const restoredImageData = { width: 1200, height: 800 };
  const ctx = {
    drawImage: jest.fn(),
    getImageData: jest.fn(() => restoredImageData),
    putImageData: jest.fn(),
    restore: jest.fn(),
    rotate: jest.fn(),
    save: jest.fn(),
    scale: jest.fn(),
    translate: jest.fn()
  };

  viewer.canvas = document.createElement('canvas');
  viewer.ctx = ctx;
  viewer.savedOriginalImageData = originalImageData;
  viewer.savedOriginalImageElement = originalImage;
  viewer.currentImageElement = croppedImage;
  viewer.originalImageData = { width: 600, height: 400 };

  viewer.resetChanges();

  expect(viewer.currentImageElement).toBe(originalImage);
  expect(viewer.canvas.width).toBe(1200);
  expect(viewer.canvas.height).toBe(800);
  expect(ctx.drawImage).toHaveBeenCalledWith(originalImage, -600, -400);
  expect(editor.clearModified).toHaveBeenCalledTimes(1);
});

test('clicking scale again closes and unselects the scale panel', () => {
  document.body.innerHTML = `
    <div id="image-properties-panel" class="operation-active">
      <div id="properties-panel-default" style="display: none;"></div>
      <div id="scale-down-panel" style="display: block;"></div>
    </div>
    <button id="adjustments-btn" aria-pressed="false"></button>
    <button id="crop-selection-btn" aria-pressed="false"></button>
    <button id="scale-down-btn" class="active" aria-pressed="true"></button>
  `;
  const context = vm.createContext({
    document,
    console,
    requestAnimationFrame: callback => callback()
  });
  const ImageViewerManager = vm.runInContext(`${viewerScript}\nImageViewerManager;`, context);
  const viewer = new ImageViewerManager({});

  viewer.showScaleDownDialog();

  expect(document.getElementById('scale-down-panel').style.display).toBe('none');
  expect(document.getElementById('properties-panel-default').style.display).toBe('flex');
  expect(document.getElementById('image-properties-panel').classList.contains('operation-active')).toBe(false);
  expect(document.getElementById('scale-down-btn').classList.contains('active')).toBe(false);
  expect(document.getElementById('scale-down-btn').getAttribute('aria-pressed')).toBe('false');
});

test.each([
  ['image/jpeg', 'photo.jpg', 'image/jpeg'],
  ['image/webp', 'photo.webp', 'image/webp'],
  ['image/png', 'photo.png', 'image/png'],
  ['image/gif', 'photo.gif', 'image/png']
])('exports %s source data using a browser-supported format', async (fileType, filename, expectedMimeType) => {
  const context = vm.createContext({ document, console });
  const ImageViewerManager = vm.runInContext(`${viewerScript}\nImageViewerManager;`, context);
  const viewer = new ImageViewerManager({});
  const blob = new Blob(['image'], { type: expectedMimeType });
  viewer.currentImage = { fileType, filename };
  viewer.canvas = {
    toBlob: jest.fn((callback, mimeType, quality) => {
      callback(blob);
    })
  };

  await expect(viewer.getImageBlob()).resolves.toBe(blob);
  expect(viewer.canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), expectedMimeType, 0.92);
});

test('scaling requires confirmation before creating a new version', async () => {
  document.body.innerHTML = `
    <input id="scale-percentage" value="50">
    <button id="apply-scale-btn">Scale Image</button>
  `;
  const confirm = jest.fn(() => false);
  const fetch = jest.fn();
  const context = vm.createContext({
    document,
    console,
    confirm,
    fetch,
    URLSearchParams
  });
  const ImageViewerManager = vm.runInContext(`${viewerScript}\nImageViewerManager;`, context);
  const viewer = new ImageViewerManager({
    config: {
      apiBaseUrl: '/cms/json',
      token: 'form-token'
    }
  });
  viewer.currentImage = { id: 42 };

  await viewer.applyScaleDown();

  expect(confirm).toHaveBeenCalledWith(
    'Scale this image now? This will create a new version immediately.'
  );
  expect(fetch).not.toHaveBeenCalled();
  expect(document.getElementById('apply-scale-btn').disabled).toBe(false);
});

test('property changes enable the shared save button and can be cleared by reverting values', () => {
  document.body.innerHTML = `
    <button id="save-image-btn" disabled></button>
    <input id="image-title" value="Original title">
    <input id="image-filename" value="image.jpg">
    <input id="image-alt-text" value="">
    <textarea id="image-description"></textarea>
    <input type="checkbox" id="use-custom-focal-point">
    <input id="image-focal-point-x" value="50">
    <input id="image-focal-point-y" value="50">
  `;
  let properties;
  const editor = {
    modified: false,
    updateSaveButton: jest.fn(() => {
      document.getElementById('save-image-btn').disabled = !properties.hasUnsavedChanges();
    })
  };
  const context = vm.createContext({ document, console });
  const ImagePropertiesManager = vm.runInContext(`${propertiesScript}\nImagePropertiesManager;`, context);
  properties = new ImagePropertiesManager(editor);
  properties.currentImage = { id: 42 };
  properties.savedFormData = properties.getFormData();

  document.getElementById('image-title').value = 'Updated title';
  properties.onMetadataChanged();
  expect(properties.hasUnsavedChanges()).toBe(true);
  expect(document.getElementById('save-image-btn').disabled).toBe(false);
  expect(editor.updateSaveButton).toHaveBeenCalled();

  document.getElementById('image-title').value = 'Original title';
  properties.onMetadataChanged();
  expect(properties.hasUnsavedChanges()).toBe(false);
  expect(document.getElementById('save-image-btn').disabled).toBe(true);
});

test('shared save saves properties without opening image save options', async () => {
  document.body.innerHTML = '<button id="save-image-btn" disabled>Save</button>';
  class EmptyManager {}
  const context = vm.createContext({
    document,
    console,
    ImageLibraryManager: EmptyManager,
    ImageViewerManager: EmptyManager,
    ImagePropertiesManager: EmptyManager
  });
  const ImageEditor = vm.runInContext(`${editorScript}\nImageEditor;`, context);
  const editor = new ImageEditor({ token: 'token' });
  editor.imageProperties.hasUnsavedChanges = jest.fn(() => true);
  editor.saveProperties = jest.fn();

  await editor.saveImageVersion();

  expect(editor.saveProperties).toHaveBeenCalledTimes(1);
});

test('shared image save persists property changes first', async () => {
  document.body.innerHTML = '<button id="save-image-btn">Save</button>';
  class EmptyManager {}
  const context = vm.createContext({
    document,
    console,
    alert: jest.fn(),
    ImageLibraryManager: EmptyManager,
    ImageViewerManager: EmptyManager,
    ImagePropertiesManager: EmptyManager
  });
  const ImageEditor = vm.runInContext(`${editorScript}\nImageEditor;`, context);
  const editor = new ImageEditor({ token: 'token' });
  let propertiesDirty = true;
  editor.modified = true;
  editor.imageProperties.hasUnsavedChanges = jest.fn(() => propertiesDirty);
  editor.imageProperties.saveMetadata = jest.fn(async () => {
    propertiesDirty = false;
    return true;
  });
  editor.imageProperties.getCurrentImage = jest.fn(() => ({ id: 42 }));
  editor.imageViewer.clearSelection = jest.fn();
  editor.imageViewer.getImageBlob = jest.fn(async () => ({}));
  editor.saveImageFile = jest.fn(async () => ({ imageId: 84 }));
  editor.showLoading = jest.fn();
  editor.hideLoading = jest.fn();
  editor.showToast = jest.fn();
  editor.imageLibrary.selectImage = jest.fn();
  editor.imageLibrary.loadImages = jest.fn();

  await editor.performSave(false);

  expect(editor.imageProperties.saveMetadata.mock.invocationCallOrder[0])
    .toBeLessThan(editor.saveImageFile.mock.invocationCallOrder[0]);
  expect(editor.saveImageFile).toHaveBeenCalledTimes(1);
  expect(editor.imageProperties.saveMetadata).toHaveBeenCalledWith(false);
});
