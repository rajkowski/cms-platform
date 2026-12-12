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

const { readFileSync } = require('fs');
const { join } = require('path');

const source = readFileSync(join(__dirname, '../../main/webapp/javascript/widgets/editor/drag-drop-manager.js'), 'utf8');
const DragDropManager = new Function(`${source}\nreturn DragDropManager;`)();

describe('DragDropManager patterns', () => {
  test.each([
    ['section', { cssClass: '', columns: [{ cssClass: 'small-12 cell', widgets: [{ type: 'content', properties: {} }] }] }],
    ['column', { cssClass: 'small-12 cell', widgets: [{ type: 'content', properties: {} }] }],
    ['widget', { type: 'content', properties: {} }]
  ])('immediately renders and announces an inserted %s pattern', (kind, content) => {
    const structure = { rows: [] };
    const layoutManager = {
      structure,
      nextRowId: 1,
      nextColumnId: 1,
      nextWidgetId: 1,
      getStructure: jest.fn(() => structure),
      generateUniqueId: jest.fn(type => `${type}-unique-id`)
    };
    const canvasController = { renderLayout: jest.fn() };
    const editor = {
      getLayoutManager: jest.fn(() => layoutManager),
      getCanvasController: jest.fn(() => canvasController),
      saveToHistory: jest.fn(),
      widgetRegistry: { get: jest.fn(() => ({ properties: {} })) }
    };
    const layoutChanged = jest.fn();
    document.addEventListener('layoutChanged', layoutChanged);

    const manager = new DragDropManager(editor);
    manager.insertPattern({ kind, content });

    expect(structure.rows).toHaveLength(1);
    expect(canvasController.renderLayout).toHaveBeenCalledWith(structure);
    expect(editor.saveToHistory).toHaveBeenCalledTimes(1);
    expect(layoutChanged).toHaveBeenCalledTimes(1);
    expect(layoutChanged.mock.calls[0][0].detail).toEqual({ source: 'canvas' });

    document.removeEventListener('layoutChanged', layoutChanged);
  });
});
