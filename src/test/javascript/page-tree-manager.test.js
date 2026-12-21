/**
 * Tests for PageTreeManager drag scrolling and move destination selection.
 */

const { readFileSync } = require('fs');
const { join } = require('path');

const source = readFileSync(join(__dirname, '../../main/webapp/javascript/widgets/editor/page-tree-manager.js'), 'utf8');
const PageTreeManager = new Function(`${source}\nreturn PageTreeManager;`)();

describe('PageTreeManager', () => {
  let manager;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="pages-error"></div>
      <ul id="page-tree"></ul>`;
    manager = new PageTreeManager(null, null);
    window.requestAnimationFrame = jest.fn(callback => {
      window.__dragScrollCallback = callback;
      return 1;
    });
    window.cancelAnimationFrame = jest.fn();
  });

  afterEach(() => {
    delete window.__dragScrollCallback;
    jest.restoreAllMocks();
  });

  test('auto-scrolls toward the lower edge while dragging', () => {
    const pageTree = document.getElementById('page-tree');
    const dragged = document.createElement('li');
    dragged.className = 'page-tree-node dragging';
    pageTree.appendChild(dragged);
    pageTree.getBoundingClientRect = jest.fn(() => ({
      top: 100,
      bottom: 500,
      height: 400
    }));
    pageTree.scrollTop = 20;

    Object.defineProperty(pageTree, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(pageTree, 'clientHeight', { configurable: true, value: 400 });

    manager.draggedElement = dragged;
    manager.updateAutoScroll({ clientY: 490 });
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);

    window.__dragScrollCallback();
    expect(pageTree.scrollTop).toBeGreaterThan(20);
  });

  test('move dialog offers the full hierarchy except the moved branch and searches destinations', async () => {
    manager.pages = [
      { id: 1, title: 'Moving Page', link: '/moving', hasChildren: true },
      { id: 3, title: 'Other Page', link: '/other' }
    ];
    manager.setChildrenList('1', [
      { id: 2, title: 'Child Page', link: '/moving/child' }
    ]);
    manager.traverseHierarchy = jest.fn(() => Promise.resolve());
    manager.reorderPageWithPosition = jest.fn();

    await manager.showMovePageDialog(1, 'Moving Page');

    const modal = document.getElementById('page-move-modal');
    expect(modal).not.toBeNull();
    expect([...modal.querySelectorAll('.page-move-destination-title')].map(item => item.textContent))
      .toEqual(['Root', 'Other Page']);
    expect(modal.querySelector('.page-move-position').style.display).toBe('none');

    const search = modal.querySelector('#page-move-search');
    search.value = 'other';
    search.dispatchEvent(new Event('input'));
    expect(modal.querySelectorAll('.page-move-destination')).toHaveLength(1);

    modal.querySelector('.page-move-destination').click();
    expect(modal.querySelector('.page-move-position').style.display).toBe('flex');
    modal.querySelector('[data-move]').click();

    expect(manager.reorderPageWithPosition).toHaveBeenCalledWith(1, 3, 'inside');
    expect(document.getElementById('page-move-modal')).toBeNull();
  });

  test('root destinations only allow moving inside the root', async () => {
    manager.pages = [{ id: 3, title: 'Other Page', link: '/other' }];
    manager.traverseHierarchy = jest.fn(() => Promise.resolve());

    await manager.showMovePageDialog(9, 'Moving Page');

    const root = document.querySelector('.page-move-destination[data-target-id="-1"]');
    root.click();

    expect(document.querySelector('[name="page-move-position"][value="inside"]').checked).toBe(true);
    expect(document.querySelector('[name="page-move-position"][value="before"]').disabled).toBe(true);
    expect(document.querySelector('[name="page-move-position"][value="after"]').disabled).toBe(true);
    expect(document.querySelector('[data-position="inside"] small').textContent)
      .toBe('As the last page at the top level');
  });

  test('indents destination rows according to their hierarchy depth', async () => {
    manager.pages = [{ id: 1, title: 'Parent', link: '/parent', hasChildren: true }];
    manager.setChildrenList('1', [{ id: 2, title: 'Child', link: '/parent/child' }]);
    manager.traverseHierarchy = jest.fn(() => Promise.resolve());

    await manager.showMovePageDialog(9, 'Moving Page');

    expect(document.querySelector('[data-target-id="1"]').style.getPropertyValue('--page-move-depth')).toBe('1');
    expect(document.querySelector('[data-target-id="2"]').style.getPropertyValue('--page-move-depth')).toBe('2');
  });

  test('keeps context menus inside the viewport', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 300 });
    const getBoundingClientRect = jest.fn(() => ({
      width: 200,
      height: 100
    }));
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(getBoundingClientRect);

    manager.showContextMenu(450, 280, [
      { label: 'Move to...', icon: 'fa-arrows', action: jest.fn() }
    ]);

    const menu = document.querySelector('.context-menu');
    expect(menu.style.left).toBe('292px');
    expect(menu.style.top).toBe('192px');
  });
});
