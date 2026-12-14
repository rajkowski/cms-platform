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

const source = readFileSync(join(__dirname, '../../main/webapp/javascript/widgets/editor/widget-registry.js'), 'utf8');
const WidgetRegistry = new Function(`${source}\nreturn WidgetRegistry;`)();

describe('WidgetRegistry featured widgets', () => {
  test('places Essential and Useful categories first and preserves their requested order', () => {
    const registry = new WidgetRegistry();

    expect(registry.getCategories().slice(0, 2)).toEqual(['Essential Widgets', 'Useful Widgets']);
    expect(registry.getEntriesByCategory('Essential Widgets').map(([type]) => type)).toEqual([
      'content',
      'pageBreadcrumb',
      'pageSummary',
      'pageChildren',
      'pageTableOfContents',
      'pageFiles',
      'pageLabels'
    ]);
    expect(registry.getEntriesByCategory('Useful Widgets').map(([type]) => type)).toEqual([
      'image',
      'hero',
      'contentSlider',
      'tableOfContents',
      'contentTabs',
      'statisticCard',
      'itemsList',
      'blogPostList',
      'form',
      'upcomingCalendarEvents'
    ]);
  });

  test('uses the requested display names', () => {
    const registry = new WidgetRegistry();

    expect(registry.get('tableOfContents').name).toBe('Vertical Menu');
    expect(registry.get('contentTabs').name).toBe('Horizontal Tabs');
    expect(registry.get('image').properties.image.type).toBe('image');
  });

  test('provides configurable hero layout, padding, and overlay controls', () => {
    const hero = new WidgetRegistry().get('hero');

    expect(hero.properties.alignment.type).toBe('iconGroup');
    expect(hero.properties.alignment.options.map(option => option.icon)).toEqual([
      'fa fa-align-left',
      'fa fa-align-center',
      'fa fa-align-right'
    ]);
    expect(hero.properties.view.type).toBe('iconGroup');
    expect(hero.properties.view.default).toBe('default');
    expect(hero.properties.view.options.map(option => option.value)).toEqual(['default', 'side-by-side']);
    expect(hero.properties.view.options.every(option => option.icon)).toBe(true);
    expect(hero.properties.padding).toMatchObject({ type: 'range', min: 0, max: 20, unit: 'rem' });
    expect(hero.properties.overlayOpacity).toMatchObject({ type: 'range', min: 0, max: 100, unit: '%' });
  });

  test('organizes item list properties by view and provides an ordered column selector', () => {
    const itemsList = new WidgetRegistry().get('itemsList');

    expect(itemsList.name).toBe('Items List');
    expect(itemsList.propertyGroups.map(group => group.name)).toEqual([
      'content',
      'results',
      'display',
      'list',
      'cards',
      'table',
      'tags'
    ]);
    expect(itemsList.properties.columns).toMatchObject({
      type: 'orderedColumns',
      group: 'table',
      views: ['table'],
      collectionProperty: 'collectionUniqueId'
    });
    expect(itemsList.properties.smallGridCount.views).toEqual(['cards', 'category-cards']);
    expect(itemsList.properties.showBullets.views).toEqual(['list']);
    expect(itemsList.properties.category.type).toBe('collectionCategory');
    expect(itemsList.properties.filter.type).toBe('collectionFilter');
    expect(itemsList.properties.privacyType).toBeUndefined();
  });
});
