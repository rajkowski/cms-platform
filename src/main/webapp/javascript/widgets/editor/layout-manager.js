/**
 * Layout Manager
 * Manages the page structure (rows, columns, widgets)
 * 
 * @author matt rajkowski
 * @created 10/16/25 12:00 PM
 */

class LayoutManager {
  constructor(editor, widgetRegistry) {
    this.editor = editor;
    this.widgetRegistry = widgetRegistry;
    this.structure = {
      rows: []
    };
    this.nextRowId = 1;
    this.nextColumnId = 1;
    this.nextWidgetId = 1;
  }

  /**
   * Reset internal ID counters for rows, columns, and widgets.
   * Call when switching pages so IDs start fresh and align with preview.
   */
  resetIds() {
    this.nextRowId = 1;
    this.nextColumnId = 1;
    this.nextWidgetId = 1;
  }

  /**
   * Add a new row with specified column layout
   * @param {Array} columnClasses Array of CSS classes for each column
   * @param {string|null} targetRowId Optional ID of the row to insert before
   * @returns {string} Row ID
   */
  addRow(columnClasses, targetRowId = null) {
    const rowNum = this.nextRowId++;
    const rowId = 'row-' + rowNum;

    const row = {
      id: rowId,
      num: rowNum,
      cssClass: '',
      columns: columnClasses.map(cssClass => {
        const colNum = this.nextColumnId++;
        const columnId = 'col-' + colNum;
        
        // Only use the base class (typically small-X) - let Foundation handle inheritance
        const fullCssClass = cssClass + ' cell';
        
        return {
          id: columnId,
          num: colNum,
          cssClass: fullCssClass,
          widgets: []
        };
      })
    };

    if (targetRowId) {
      const targetIndex = this.structure.rows.findIndex(r => r.id === targetRowId);
      if (targetIndex !== -1) {
        this.structure.rows.splice(targetIndex, 0, row);
      } else {
        this.structure.rows.push(row);
      }
    } else {
      this.structure.rows.push(row);
    }

    console.log('Row added:', rowId);

    return rowId;
  }

  /**
   * Extract size number from a CSS class like 'small-6'
   */
  extractSizeFromClass(cssClass) {
    const match = cssClass.match(/(?:small|medium|large)-(\d+)/);
    return match ? parseInt(match[1], 10) : 12;
  }

  /**
   * Build CSS classes for all viewports with the same size
   */
  buildViewportClasses(size) {
    return `small-${size} medium-${size} large-${size}`;
  }

  /**
   * Ensure a CSS class string follows Foundation inheritance pattern
   * Only add larger viewport classes if they differ from the inherited size
   */
  ensureProperViewportClasses(cssClass) {
    // Don't modify existing classes - preserve the original inheritance pattern
    // Foundation CSS will handle inheritance automatically
    return cssClass;
  }

  /**
   * Remove a row
   */
  removeRow(rowId) {
    const index = this.structure.rows.findIndex(r => r.id === rowId);
    if (index !== -1) {
      this.structure.rows.splice(index, 1);
      console.log('Row removed:', rowId);
      return true;
    }
    return false;
  }

  /**
   * Update a row in the structure
   */
  updateRow(rowId, updatedRow) {
    const index = this.structure.rows.findIndex(r => r.id === rowId);
    if (index !== -1) {
      this.structure.rows[index] = updatedRow;
      return true;
    }
    return false;
  }

  /**
   * Update page CSS classes
   */
  updatePageClass(cssClass) {
    this.structure.cssClass = cssClass;
    return true;
  }

  /**
   * Get a row by ID
   */
  getRow(rowId) {
    return this.structure.rows.find(r => r.id === rowId);
  }

  /**
   * Update row CSS class
   */
  updateRowClass(rowId, cssClass) {
    const row = this.getRow(rowId);
    if (row) {
      row.cssClass = cssClass;
      return true;
    }
    return false;
  }

  /**
   * Move a row to a new position
   */
  moveRow(draggedRowId, targetRowId) {
    const draggedIndex = this.structure.rows.findIndex(r => r.id === draggedRowId);
    if (draggedIndex === -1) {
      console.error('Dragged row not found');
      return false;
    }

    const [draggedRow] = this.structure.rows.splice(draggedIndex, 1);

    if (targetRowId) {
      const targetIndex = this.structure.rows.findIndex(r => r.id === targetRowId);
      if (targetIndex !== -1) {
        this.structure.rows.splice(targetIndex, 0, draggedRow);
      } else {
        // If target is not found (e.g., it was the placeholder), append to the end
        this.structure.rows.push(draggedRow);
      }
    } else {
      // If no target, move to the end
      this.structure.rows.push(draggedRow);
    }

    console.log(`Row ${draggedRowId} moved`);
    return true;
  }

  /**
   * Move a row to the end of the list
   */
  moveRowToEnd(draggedRowId) {
    const draggedIndex = this.structure.rows.findIndex(r => r.id === draggedRowId);
    if (draggedIndex === -1) return false;

    const draggedRow = this.structure.rows.splice(draggedIndex, 1)[0];
    this.structure.rows.push(draggedRow);

    console.log(`Row ${draggedRowId} moved to end`);
    return true;
  }

  /**
   * Add a widget to a column
   */
  addWidget(rowId, columnId, widgetType, targetWidgetId = null, templateProperties = null) {
    const row = this.getRow(rowId);
    if (!row) return null;

    const column = row.columns.find(c => c.id === columnId);
    if (!column) return null;

    const widgetNum = this.nextWidgetId++;
    const widgetId = 'widget-' + widgetNum;
    const defaultProps = this.getDefaultProperties(widgetType, templateProperties);
    const widget = {
      id: widgetId,
      num: widgetNum,
      type: widgetType,
      properties: defaultProps
    };

    if (targetWidgetId) {
      const targetIndex = column.widgets.findIndex(w => w.id === targetWidgetId);
      if (targetIndex !== -1) {
        column.widgets.splice(targetIndex, 0, widget);
      } else {
        column.widgets.push(widget);
      }
    } else {
      column.widgets.push(widget);
    }

    console.log('Widget added:', widgetId, widgetType, 'properties:', defaultProps);

    return widgetId;
  }

  /**
   * Move a widget from one column to another
   */
  moveWidget(sourceRowId, sourceColumnId, widgetId, targetRowId, targetColumnId, targetWidgetId = null) {
    const sourceRow = this.getRow(sourceRowId);
    if (!sourceRow) return false;

    const sourceColumn = sourceRow.columns.find(c => c.id === sourceColumnId);
    if (!sourceColumn) return false;

    const widgetIndex = sourceColumn.widgets.findIndex(w => w.id === widgetId);
    if (widgetIndex === -1) return false;

    // Remove from source
    const [widget] = sourceColumn.widgets.splice(widgetIndex, 1);

    // Add to target
    const targetRow = this.getRow(targetRowId);
    if (!targetRow) return false;

    const targetColumn = targetRow.columns.find(c => c.id === targetColumnId);
    if (!targetColumn) return false;

    if (targetWidgetId) {
      const targetIndex = targetColumn.widgets.findIndex(w => w.id === targetWidgetId);
      if (targetIndex !== -1) {
        targetColumn.widgets.splice(targetIndex, 0, widget);
      } else {
        targetColumn.widgets.push(widget);
      }
    } else {
      targetColumn.widgets.push(widget);
    }

    console.log(`Widget ${widgetId} moved from ${sourceColumnId} to ${targetColumnId}`);
    return true;
  }

  /**
   * Remove a widget
   */
  removeWidget(rowId, columnId, widgetId) {
    const row = this.getRow(rowId);
    if (!row) return false;

    const column = row.columns.find(c => c.id === columnId);
    if (!column) return false;

    const index = column.widgets.findIndex(w => w.id === widgetId);
    if (index !== -1) {
      column.widgets.splice(index, 1);
      console.log('Widget removed:', widgetId);
      return true;
    }

    return false;
  }

  /**
   * Get a widget
   */
  getWidget(rowId, columnId, widgetId) {
    const row = this.getRow(rowId);
    if (!row) return null;

    const column = row.columns.find(c => c.id === columnId);
    if (!column) return null;

    return column.widgets.find(w => w.id === widgetId);
  }

  /**
   * Update widget properties
   */
  updateWidgetProperties(rowId, columnId, widgetId, properties) {
    const widget = this.getWidget(rowId, columnId, widgetId);
    if (widget) {
      widget.properties = { ...widget.properties, ...properties };
      return true;
    }
    return false;
  }

  /**
   * Update column CSS class
   */
  updateColumnClass(rowId, columnId, cssClass) {
    const row = this.getRow(rowId);
    if (!row) return false;

    const column = row.columns.find(c => c.id === columnId);
    if (column) {
      column.cssClass = cssClass;
      return true;
    }
    return false;
  }

  /**
   * Get default properties for a widget type
   */
  getDefaultProperties(widgetType, templateProperties = null) {
    if (!this.widgetRegistry) {
      console.warn('WidgetRegistry not available');
      return {};
    }

    const widgetDefinition = this.widgetRegistry.get(widgetType);
    console.log('Getting defaults for widget type:', widgetType);
    console.log('Widget definition:', widgetDefinition);

    if (!widgetDefinition) {
      console.warn('No widget definition found for:', widgetType);
      return templateProperties ? { ...templateProperties } : {};
    }

    if (!widgetDefinition.properties) {
      console.warn('Widget definition has no properties for:', widgetType);
      return templateProperties ? { ...templateProperties } : {};
    }

    // Extract defaults from property definitions
    const defaults = {};
    for (const [propName, propDef] of Object.entries(widgetDefinition.properties)) {
      const hasTemplateValue = templateProperties && Object.prototype.hasOwnProperty.call(templateProperties, propName);
      const templateValue = hasTemplateValue ? templateProperties[propName] : undefined;

      if (propDef?.type === 'contentUniqueId' && typeof templateValue === 'string' && templateValue.includes('${webPageName}')) {
        defaults[propName] = this.generateUniqueId(this.resolveTemplateUniqueIdPrefix(templateValue));
      } else if (hasTemplateValue) {
        defaults[propName] = templateValue;
      } else if (propDef && propDef.hasOwnProperty('default')) {
        const defaultValue = propDef.default;

        // Handle special case for uniqueId generation
        if (defaultValue === 'GENERATE') {
          defaults[propName] = this.generateUniqueId(widgetType);
        } else {
          defaults[propName] = defaultValue;
        }
      }
    }

    if (templateProperties) {
      Object.assign(defaults, Object.fromEntries(
        Object.entries(templateProperties).filter(([propName]) => !widgetDefinition.properties.hasOwnProperty(propName))
      ));
    }

    console.log('Extracted defaults:', defaults);
    return defaults;
  }

  resolveTemplateUniqueIdPrefix(prefix) {
    const pageLink = this.editor?.config?.webPageLink || '';
    const pagePath = pageLink.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '') || 'home';
    const webPageName = pagePath
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9/ -]+/g, '')
      .replace(/[ /]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    return prefix.replace(/\$\{webPageName\}/g, webPageName || 'home').replace(/-+$/g, '');
  }

  /**
   * Generate unique ID for repository references
   */
  generateUniqueId(prefix) {
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const ts = d.getFullYear().toString() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds());
    const baseId = String(prefix).replace(/-+$/g, '') + '-' + ts;
    const usedIds = new Set();

    this.structure.rows.forEach(row => {
      row.columns.forEach(column => {
        column.widgets.forEach(widget => {
          Object.entries(widget.properties || {}).forEach(([name, value]) => {
            if ((name === 'uniqueId' || name.endsWith('UniqueId')) && value) {
              usedIds.add(String(value));
            }
          });
        });
      });
    });

    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = baseId + '-' + suffix++;
    }
    return uniqueId;
  }

  /**
   * Get the entire structure
   */
  getStructure() {
    return this.structure;
  }

  /**
   * Set the entire structure
   */
  setStructure(structure) {
    this.structure = structure;
  }

  /**
   * Convert structure to XML
   */
  toXML(forPreview = false) {
    let xml = '<page';
    if (this.structure.cssClass) {
      xml += ` class="${this.escapeXml(this.structure.cssClass)}"`;
    }
    if (this.structure.role?.length || this.structure.rolePresent) {
      xml += ` role="${this.escapeXml(this.structure.role.join(','))}"`;
    }
    if (this.structure.editor) {
      xml += ` editor="${this.escapeXml(this.structure.editor)}"`;
    }
    xml += '>\n';

    for (const row of this.structure.rows) {
      xml += '  <section';
      if (forPreview) {
        xml += ` num="${this.escapeXml(row.num)}"`;
      }
      if (row.cssClass) {
        xml += ` class="${this.escapeXml(row.cssClass)}"`;
      }
      if (row.role?.length || row.rolePresent) {
        xml += ` role="${this.escapeXml(row.role.join(','))}"`;
      }
      if (row.hr) {
        xml += ' hr="true"';
      }
      xml += '>\n';

      for (const column of row.columns) {
        xml += '    <column';
        if (forPreview) {
          xml += ` num="${this.escapeXml(column.num)}"`;
        }
        if (column.cssClass) {
          xml += ` class="${this.escapeXml(column.cssClass)}"`;
        }
        if (column.role?.length || column.rolePresent) {
          xml += ` role="${this.escapeXml(column.role.join(','))}"`;
        }
        if (column.hr) {
          xml += ' hr="true"';
        }
        if (column.sticky) {
          xml += ' sticky="true"';
        }
        xml += '>\n';
        for (const widget of column.widgets) {
          xml += this.widgetToXml(widget, '      ', forPreview);
        }
        xml += '    </column>\n';
      }

      xml += '  </section>\n';
    }

    xml += '</page>';

    return xml;
  }

  /**
   * Convert widget to XML
   */
  widgetToXml(widget, indent, forPreview = false) {

    console.log('Converting widget to XML:', widget);

    // Use the widget registry to guide XML generation, with null safety
    const widgetDefinition = this.widgetRegistry.get(widget.type);
    const widgetProperties = widgetDefinition ? (widgetDefinition.properties || {}) : {};

    let xml = indent + `<widget name="${this.escapeXml(widget.type)}"`;
    if (widget.elementId) {
      xml += ` id="${this.escapeXml(widget.elementId)}"`;
    }
    if (forPreview) {
      xml += ` num="${this.escapeXml(widget.num)}"`;
    }
    if (widget.cssClass && widget.cssClass.trim()) {
      xml += ` class="${this.escapeXml(widget.cssClass)}"`;
    }
    if (widget.role?.length || widget.rolePresent) {
      xml += ` role="${this.escapeXml(widget.role.join(','))}"`;
    }
    if (widget.hr) {
      xml += ' hr="true"';
    }
    if (widget.sticky) {
      xml += ' sticky="true"';
    }
    xml += '>\n';

    for (const [key, value] of Object.entries(widget.properties)) {
      if (Array.isArray(value)) {
        // Handle array properties (like links)
        xml += indent + `  <${key}>\n`;
        for (const item of value) {
          // Generic based on schema, with null safety
          const attributeName = (widgetProperties[key] && widgetProperties[key].schema && widgetProperties[key].schema.items) 
            ? widgetProperties[key].schema.items.name || 'item'
            : 'item';
          xml += indent + `    <${attributeName}`;
          for (const [attr, attrValue] of Object.entries(item)) {
            xml += ` ${attr}="${this.escapeXml(attrValue)}"`;
          }
          xml += ' />\n';
        }
        xml += indent + `  </${key}>\n`;
      } else if (widgetProperties.hasOwnProperty(key) && widgetProperties[key].type === 'xml') {
        // Handle XML string properties
        xml += indent + `  <${key}>\n`;
        xml += indent + indent + value + '\n';
        xml += indent + `  </${key}>\n`;
      } else if (key === 'html') {
        // Handle CDATA content - preserve as-is
        xml += indent + `  <${key}><![CDATA[${value}]]></${key}>\n`;
      } else {
        // Handle simple properties
        xml += indent + `  <${key}>${this.escapeXml(value)}</${key}>\n`;
      }
    }

    xml += indent + '</widget>\n';

    return xml;
  }

  /**
   * Load structure from XML
   */
  fromXML(xmlString) {
    // Parse XML string
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');

    // Check for parsing errors
    const parserError = xmlDoc.getElementsByTagName('parsererror');
    if (parserError.length > 0) {
      throw new Error('XML parsing error: ' + parserError[0].textContent);
    }

    // Reset structure
    this.structure = { rows: [] };

    // Parse page element
    const pageElement = xmlDoc.getElementsByTagName('page')[0];
    if (!pageElement) {
      throw new Error('No <page> element found');
    }
    this.structure.role = this.parseRoles(pageElement);
    this.structure.rolePresent = pageElement.hasAttribute('role');
    this.structure.cssClass = pageElement.getAttribute('class') || '';
    this.structure.editor = pageElement.getAttribute('editor') || '';

    // Parse sections (rows)
    const sections = pageElement.getElementsByTagName('section');
    for (const section of sections) {
      const rowNum = this.nextRowId++;
      const rowId = 'row-' + rowNum;
      const row = {
        id: rowId,
        num: rowNum,
        cssClass: section.getAttribute('class') || '',
        role: this.parseRoles(section),
        rolePresent: section.hasAttribute('role'),
        hr: section.getAttribute('hr') === 'true',
        columns: []
      };

      // Parse columns
      const columns = section.getElementsByTagName('column');
      for (const column of columns) {        
        const colNum = this.nextColumnId++;
        const columnId = 'col-' + colNum;
        let cssClass = column.getAttribute('class') || '';
        
        // Preserve original classes - don't add missing viewport classes
        // Foundation CSS handles inheritance automatically
        
        const col = {
          id: columnId,
          num: colNum,
          cssClass: cssClass,
          role: this.parseRoles(column),
          rolePresent: column.hasAttribute('role'),
          hr: column.getAttribute('hr') === 'true',
          sticky: column.getAttribute('sticky') === 'true',
          widgets: []
        };

        // Parse widgets
        const widgets = column.getElementsByTagName('widget');
        for (const widget of widgets) {
          const widgetNum = this.nextWidgetId++;
          const widgetId = 'widget-' + widgetNum;
          const w = {
            id: widgetId,
            num: widgetNum,
            type: widget.getAttribute('name') || '',
            elementId: widget.getAttribute('id') || '',
            cssClass: widget.getAttribute('class') || '',
            role: this.parseRoles(widget),
            rolePresent: widget.hasAttribute('role'),
            hr: widget.getAttribute('hr') === 'true',
            sticky: widget.getAttribute('sticky') === 'true',
            properties: this.parseWidgetProperties(widget)
          };

          col.widgets.push(w);
        }

        row.columns.push(col);
      }

      this.structure.rows.push(row);
    }
  }

  parseRoles(element) {
    return (element.getAttribute('role') || '').split(',').map(role => role.trim()).filter(Boolean);
  }

  /**
   * Parse widget properties from XML element
   */
  parseWidgetProperties(widgetElement) {
    const widgetType = widgetElement.getAttribute('name');
    const properties = {};

    console.log('Parsing properties for widget type:', widgetType);

    for (const child of widgetElement.children) {
      const tagName = child.tagName;

      if (child.children.length > 0) {
        // Check for XML array - with null safety
        const widgetDefinition = this.widgetRegistry.get(widgetType);
        const widgetProperties = widgetDefinition ? (widgetDefinition.properties || {}) : {};
        
        if (widgetProperties.hasOwnProperty(tagName) && widgetProperties[tagName].type === 'xml') {
          properties[tagName] = [];
          const itemsName = (widgetProperties[tagName].schema && widgetProperties[tagName].schema.items) 
            ? widgetProperties[tagName].schema.items.name 
            : 'item';
          const items = child.getElementsByTagName(itemsName);
          for (const item of items) {
            const itemObj = {};
            for (const attr of item.attributes) {
              itemObj[attr.name] = attr.value;
            }
            properties[tagName].push(itemObj);
          }
          console.log(`Parsed XML array property: ${tagName}`, properties[tagName]);
        } else {
          // Handle unknown complex elements - preserve as text content
          properties[tagName] = child.innerHTML || child.textContent;
        }
      } else {
        // Simple property - check for CDATA content
        let content = child.textContent;
        
        // Check if this is a CDATA section by looking at the raw XML
        const serializer = new XMLSerializer();
        const childXml = serializer.serializeToString(child);
        if (childXml.includes('<![CDATA[') && childXml.includes(']]>')) {
          // Extract CDATA content - preserve variable expressions
          const cdataMatch = childXml.match(/<!\[CDATA\[(.*?)\]\]>/s);
          if (cdataMatch) {
            content = cdataMatch[1];
          }
        }
        
        properties[tagName] = content;
      }
    }

    return properties;
  }

  /**
   * Escape XML special characters
   */
  escapeXml(str) {
    if (typeof str !== 'string') return str;

    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
