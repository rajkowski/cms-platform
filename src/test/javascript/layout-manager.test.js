/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 * 
 * Info Tab Manager
 * Manages the Info tab content and page metadata editing in the visual editor
 * 
 * @author matt rajkowski
 * @created 1/10/26 12:00 PM
 */

const { readFileSync } = require('fs');
const { join } = require('path');

const source = readFileSync(join(__dirname, '../../main/webapp/javascript/widgets/editor/layout-manager.js'), 'utf8');
const LayoutManager = new Function(`${source}\nreturn LayoutManager;`)();
const templateSource = readFileSync(join(__dirname, '../../main/webapp/javascript/widgets/editor/pre-designed-templates.js'), 'utf8');
const templateWindow = {};
new Function('window', templateSource)(templateWindow);

describe('LayoutManager role attributes', () => {
  const createManager = () => new LayoutManager(null, { get: () => ({}) });

  test.each([
    ['populated', ' role="Editor,Admin"', ['Editor', 'Admin']],
    ['empty', ' role=""', []],
    ['absent', '', []]
  ])('round-trips %s roles through XML and publish JSON', (name, attribute, expectedRoles) => {
    const manager = createManager();
    manager.fromXML(`<page${attribute}><section${attribute}><column${attribute}><widget name="content"${attribute}/></column></section></page>`);

    const structure = JSON.parse(JSON.stringify(manager.getStructure()));
    const row = structure.rows[0];
    const column = row.columns[0];
    const widget = column.widgets[0];
    for (const item of [structure, row, column, widget]) {
      expect(item.role).toEqual(expectedRoles);
      expect(item.rolePresent).toBe(attribute !== '');
    }

    const xml = manager.toXML();
    const previewXml = manager.toXML(true);
    for (const output of [xml, previewXml]) {
      const document = new DOMParser().parseFromString(output, 'text/xml');
      for (const tag of ['page', 'section', 'column', 'widget']) {
        const element = document.getElementsByTagName(tag)[0];
        expect(element.hasAttribute('role')).toBe(attribute !== '');
        if (attribute) expect(element.getAttribute('role')).toBe(expectedRoles.join(','));
      }
    }
  });

  test('escapes role values in generated XML', () => {
    const manager = createManager();
    manager.fromXML('<page role="A&amp;B"><section><column><widget name="content"/></column></section></page>');
    expect(manager.toXML()).toContain('<page role="A&amp;B">');
  });
});

describe('LayoutManager generated widget properties', () => {
  test('gives each content widget a unique repository ID', () => {
    const widgetRegistry = {
      get: type => type === 'content' ? {
        properties: {
          uniqueId: { type: 'contentUniqueId', default: 'GENERATE' }
        }
      } : null
    };
    const manager = new LayoutManager(null, widgetRegistry);
    const rowId = manager.addRow(['small-4', 'small-4', 'small-4']);
    const row = manager.getRow(rowId);

    const repositoryIds = row.columns.map(column => {
      const widgetId = manager.addWidget(rowId, column.id, 'content');
      return manager.getWidget(rowId, column.id, widgetId).properties.uniqueId;
    });

    expect(new Set(repositoryIds).size).toBe(repositoryIds.length);
    expect(repositoryIds.every(id => id.startsWith('content-'))).toBe(true);
  });

  test('uses the page name and template label for repository IDs', () => {
    const widgetRegistry = {
      get: type => type === 'content' ? {
        properties: {
          title: { type: 'text' },
          uniqueId: { type: 'contentUniqueId', default: 'GENERATE' },
          html: { type: 'html' }
        }
      } : null
    };
    const editor = { config: { webPageLink: '/customer-stories' } };
    const manager = new LayoutManager(editor, widgetRegistry);
    const rowId = manager.addRow(['small-12']);
    const columnId = manager.getRow(rowId).columns[0].id;
    const widgetId = manager.addWidget(rowId, columnId, 'content', null, {
      title: 'Banner Title',
      uniqueId: '${webPageName}-banner-title',
      html: '<h2>Customer stories</h2>'
    });

    const widget = manager.getWidget(rowId, columnId, widgetId);
    expect(widget.properties.uniqueId).toMatch(/^customer-stories-banner-title-\d{14}$/);
    expect(widget.properties.title).toBe('Banner Title');
    expect(widget.properties.html).toBe('<h2>Customer stories</h2>');
  });

  test('normalizes nested page links for template repository IDs', () => {
    const widgetRegistry = {
      get: () => ({
        properties: {
          uniqueId: { type: 'contentUniqueId', default: 'GENERATE' }
        }
      })
    };
    const editor = { config: { webPageLink: '/Products & Services/New Product/' } };
    const manager = new LayoutManager(editor, widgetRegistry);
    const rowId = manager.addRow(['small-12']);
    const columnId = manager.getRow(rowId).columns[0].id;
    const widgetId = manager.addWidget(rowId, columnId, 'content', null, {
      uniqueId: '${webPageName}-overview'
    });

    const uniqueId = manager.getWidget(rowId, columnId, widgetId).properties.uniqueId;
    expect(uniqueId).toMatch(/^products-and-services-new-product-overview-\d{14}$/);
  });

  test('gives every repository-backed template widget a helpful prefix', () => {
    const repositoryWidgetTypes = new Set(['content', 'contentAccordion', 'contentCards']);

    Object.values(templateWindow.preDesignedTemplates).flat().forEach(row => {
      row.widgets?.filter(widget => repositoryWidgetTypes.has(widget.type)).forEach(widget => {
        expect(widget.properties.uniqueId).toMatch(/^\$\{webPageName\}-[a-z0-9]+(?:-[a-z0-9]+)*$/);
      });
    });
  });
});
