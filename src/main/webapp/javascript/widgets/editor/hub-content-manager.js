/**
 * Hub Content Manager for the Visual Content Editor
 * Provides a unified content quality dashboard and documentation workflow.
 *
 * @author matt rajkowski
 * @created 12/28/26 3:30 PM
 */

class HubContentManager {
  constructor(editorBridge) {
    this.editorBridge = editorBridge;
    this.items = [];
    this.currentHubType = 'all';
    this.currentView = 'list';
    this.searchQuery = '';
    this.sort = 'recent';
    this.offset = 0;
    this.limit = 50;
    this.hasMore = false;
    this.calendar = null;
    this.selectedItem = null;
    this.searchTimer = null;
    this.loadSequence = 0;
  }

  init() {
    this.setupEventListeners();
    this.load(true);
  }

  setupEventListeners() {
    const hubList = document.getElementById('hub-list-container');
    hubList?.addEventListener('click', (event) => {
      const item = event.target.closest('.hub-item[data-hub-type]');
      if (item) {
        this.switchHubType(item.dataset.hubType);
      }
    });

    document.getElementById('hub-view-buttons')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-view]');
      if (button) {
        this.switchView(button.dataset.view);
      }
    });

    document.getElementById('quality-sort')?.addEventListener('change', (event) => {
      this.sort = event.target.value;
      this.load(true);
    });

    document.getElementById('quality-search')?.addEventListener('input', (event) => {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.searchQuery = event.target.value.trim();
        this.load(true);
      }, 300);
    });

    document.getElementById('quality-refresh')?.addEventListener('click', () => this.load(true));
    document.getElementById('quality-load-more')?.addEventListener('click', () => this.load(false));
    document.getElementById('quality-list')?.addEventListener('click', (event) => {
      const row = event.target.closest('[data-quality-index]');
      if (row) {
        this.selectItem(Number.parseInt(row.dataset.qualityIndex, 10));
      }
    });
    document.getElementById('quality-hierarchy')?.addEventListener('click', event => this.handleStructureClick(event));
    document.getElementById('quality-navigation')?.addEventListener('click', event => this.handleStructureClick(event));
  }

  handleStructureClick(event) {
    const row = event.target.closest('[data-quality-index]');
    if (row) {
      this.selectItem(Number.parseInt(row.dataset.qualityIndex, 10));
    }
  }

  switchHubType(hubType) {
    this.currentHubType = hubType || 'all';
    document.querySelectorAll('#hub-list-container .hub-item').forEach(item => {
      item.classList.toggle('selected', item.dataset.hubType === this.currentHubType);
    });
    const middlePanel = document.getElementById('middle-panel');
    if (middlePanel) middlePanel.scrollTop = 0;
    this.showDashboard();
    this.load(true);
  }

  switchView(view) {
    this.currentView = view;
    document.querySelectorAll('#hub-view-buttons [data-view]').forEach(button => {
      button.classList.toggle('active', button.dataset.view === view);
    });
    this.render();
    this.load(true);
  }

  showDashboard() {
    const dashboard = document.getElementById('quality-dashboard');
    const contentEditor = document.getElementById('content-editor');
    const calendarView = document.getElementById('calendar-view');
    const tools = document.getElementById('content-tools');
    if (dashboard) dashboard.style.display = this.currentView === 'calendar' ? 'none' : 'flex';
    if (contentEditor) contentEditor.style.display = 'none';
    if (calendarView) calendarView.style.display = this.currentView === 'calendar' ? 'flex' : 'none';
    if (tools) tools.style.display = 'none';

    const icon = document.getElementById('middle-panel-icon');
    const title = document.getElementById('middle-panel-title-text');
    if (icon) icon.className = 'fas fa-layer-group';
    if (title) title.textContent = this.currentHubType === 'all' ? 'All Content' : this.typeLabel(this.currentHubType);
  }

  load(reset) {
    const sequence = ++this.loadSequence;
    if (reset) {
      this.offset = 0;
      this.items = [];
    }
    const status = document.getElementById('quality-status');
    if (status) status.textContent = 'Loading content...';

    const params = new URLSearchParams({
      elementType: this.currentHubType,
      search: this.searchQuery,
      sort: this.sort,
      view: this.currentView,
      offset: String(this.offset),
      limit: String(this.currentView === 'list' ? this.limit : 1000)
    });
    fetch(`/json/content/quality?${params}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    })
      .then(response => response.json())
      .then(response => {
        if (sequence !== this.loadSequence) return;
        if (response.status !== 'ok' || !response.data) {
          throw new Error(response.error || 'Failed to load content');
        }
        const loaded = Array.isArray(response.data.items) ? response.data.items : [];
        this.items = reset ? loaded : this.items.concat(loaded);
        this.offset += loaded.length;
        this.hasMore = Boolean(response.data.meta?.hasMore);
        this.renderStats(response.data.stats || {});
        this.render();
        if (status) status.textContent = this.items.length ? `${this.items.length} content item${this.items.length === 1 ? '' : 's'}` : 'No content found';
        if (this.hasMore && this.currentView !== 'list') {
          this.load(false);
        }
      })
      .catch(error => {
        if (sequence !== this.loadSequence) return;
        console.error('Unable to load content quality data', error);
        if (status) status.textContent = error.message;
      });
  }

  renderStats(stats) {
    this.setText('quality-total', stats.total);
    this.setText('quality-tracked', stats.tracked);
    this.setText('quality-review-due', stats.reviewDue);
    const attention = Number(stats.stale || 0) + Number(stats.overdue || 0);
    this.setText('quality-stale', attention);
  }

  setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value ?? '0';
  }

  render() {
    const list = document.getElementById('quality-list');
    const hierarchy = document.getElementById('quality-hierarchy');
    const navigation = document.getElementById('quality-navigation');
    const calendarView = document.getElementById('calendar-view');
    const dashboard = document.getElementById('quality-dashboard');
    if (!list || !hierarchy || !navigation) return;

    list.style.display = this.currentView === 'list' ? 'flex' : 'none';
    hierarchy.style.display = this.currentView === 'hierarchy' ? 'grid' : 'none';
    navigation.style.display = this.currentView === 'navigation' ? 'grid' : 'none';
    if (calendarView) calendarView.style.display = this.currentView === 'calendar' ? 'flex' : 'none';
    if (dashboard) dashboard.style.display = this.currentView === 'calendar' ? 'none' : 'flex';

    const loadMore = document.getElementById('quality-load-more');
    if (loadMore) loadMore.style.display = this.currentView === 'list' && this.hasMore ? 'inline-flex' : 'none';

    if (this.currentView === 'list') {
      this.renderList();
    } else if (this.currentView === 'hierarchy') {
      this.renderHierarchy();
    } else if (this.currentView === 'navigation') {
      this.renderNavigation();
    } else if (this.currentView === 'calendar') {
      this.renderCalendar();
    }
  }

  renderList() {
    const list = document.getElementById('quality-list');
    if (!list) return;
    list.innerHTML = this.items.map((item, index) => `
      <button type="button" class="quality-list-item ${this.isSelected(item) ? 'selected' : ''}"
        data-quality-index="${index}">
        <span class="quality-item-icon"><i class="${this.iconFor(item.elementType)}"></i></span>
        <span class="quality-item-main">
          <span class="quality-item-title">${this.escapeHtml(item.title || 'Untitled')}</span>
          <span class="quality-item-path">${this.escapeHtml(item.path || this.typeLabel(item.elementType))}</span>
        </span>
        <span class="quality-item-badges">
          <span class="quality-type-badge">${this.escapeHtml(this.typeLabel(item.elementType))}</span>
          ${item.draft ? '<span class="quality-draft-badge">Draft</span>' : ''}
          ${item.workflowId ? `<span class="quality-workflow-badge">${this.escapeHtml(item.workflowStage || 'Tracked')}</span>` : '<span class="quality-untracked-badge">Untracked</span>'}
        </span>
        <span class="quality-item-date">
          <small>Updated</small>
          <strong>${this.escapeHtml(this.formatDate(item.modified))}</strong>
        </span>
      </button>`).join('');
  }

  renderHierarchy() {
    const container = document.getElementById('quality-hierarchy');
    if (!container) return;
    const childrenByParent = new Map();
    const entries = this.items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => (a.item.hierarchyDepth ?? 0) - (b.item.hierarchyDepth ?? 0)
        || (a.item.hierarchySortOrder ?? 0) - (b.item.hierarchySortOrder ?? 0)
        || a.index - b.index);
    const itemIds = new Set(entries.map(({ item }) => String(item.elementId)));
    entries.forEach(entry => {
        const parentId = entry.item.hierarchyParentId == null ? 'root' : String(entry.item.hierarchyParentId);
        const groupId = parentId !== 'root' && !itemIds.has(parentId) ? 'root' : parentId;
        if (!childrenByParent.has(groupId)) childrenByParent.set(groupId, []);
        childrenByParent.get(groupId).push(entry);
      });
    container.innerHTML = this.renderHierarchyNodes(childrenByParent, 'root') ||
      '<div class="quality-empty">No web pages are linked in the page hierarchy.</div>';
  }

  renderHierarchyNodes(childrenByParent, parentId, visited = new Set()) {
    const entries = childrenByParent.get(parentId) || [];
    return entries.map(({ item, index }) => {
      const pageId = String(item.elementId);
      const children = visited.has(pageId) ? '' : this.renderHierarchyNodes(childrenByParent, pageId, new Set([...visited, pageId]));
      return `
        <div class="quality-tree-branch">
          <button type="button" class="quality-tree-node ${this.isSelected(item) ? 'selected' : ''}" data-quality-index="${index}">
            <i class="${this.iconFor(item.elementType)}"></i>
            <span>${this.escapeHtml(item.title || 'Untitled')}<small>${this.escapeHtml(item.path || '')}</small></span>
            ${this.workflowBadge(item)}
          </button>
          ${children ? `<div class="quality-tree-children">${children}</div>` : ''}
        </div>`;
    }).join('');
  }

  renderNavigation() {
    const container = document.getElementById('quality-navigation');
    if (!container) return;
    const groups = new Map();
    this.items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => (a.item.navigationOrder ?? 0) - (b.item.navigationOrder ?? 0))
      .forEach(entry => {
        const group = entry.item.navigationGroup || 'Menu';
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push(entry);
      });
    container.innerHTML = groups.size
      ? Array.from(groups).map(([name, entries]) => `
        <section class="quality-nav-group">
          <h5><i class="fas fa-sitemap"></i> ${this.escapeHtml(name)}</h5>
          ${entries.map(({ item, index }) => `
            <button type="button" class="${this.isSelected(item) ? 'selected' : ''}" data-quality-index="${index}">
              <span>${this.escapeHtml(item.navigationTitle || item.title || item.path)}</span>
              <small>${this.escapeHtml(item.path || item.navigationLink || '')}</small>
              ${this.workflowBadge(item)}
            </button>`).join('')}
        </section>`).join('')
      : '<div class="quality-empty">No content links are present in the menu tabs or menu items.</div>';
  }

  renderCalendar() {
    const container = document.getElementById('calendar-container');
    if (!container || typeof FullCalendar === 'undefined') return;
    if (this.calendar) this.calendar.destroy();
    this.calendar = new FullCalendar.Calendar(container, {
      initialView: 'dayGridMonth',
      height: 'auto',
      dayMaxEvents: false,
      headerToolbar: { left: 'title', center: '', right: 'prev,next today' },
      events: this.items.filter(item => item.modified).map(item => ({
        id: `${item.elementType}-${item.elementId}`,
        title: `${item.title || 'Untitled'} · ${this.typeLabel(item.elementType)}`,
        start: new Date(item.modified),
        allDay: true,
        color: this.calendarColor(item.elementType),
        extendedProps: { index: this.items.indexOf(item), trackingStatus: this.trackingStatus(item) }
      })),
      eventDidMount: info => {
        info.el.title = info.event.extendedProps.trackingStatus;
        info.el.setAttribute('aria-label', `${info.event.title}; ${info.event.extendedProps.trackingStatus}`);
      },
      eventClick: info => this.selectItem(info.event.extendedProps.index)
    });
    this.calendar.render();
  }

  selectItem(index) {
    const item = this.items[index];
    if (!item) return;
    this.selectedItem = item;
    this.render();

    if (item.elementType === 'content') {
      const dashboard = document.getElementById('quality-dashboard');
      const tools = document.getElementById('content-tools');
      if (dashboard) dashboard.style.display = 'none';
      if (tools) tools.style.display = 'flex';
      this.editorBridge.loadContent(item.elementId, item.title);
    } else if (item.path && item.path.startsWith('/')) {
      this.editorBridge.showPagePreview(item.path);
    }
    this.renderProperties(item);
  }

  renderProperties(item) {
    const properties = document.getElementById('properties-content');
    if (!properties) return;
    properties.innerHTML = `<div class="property-group"><strong>Loading documentation workflow...</strong></div>`;

    const params = new URLSearchParams({
      elementType: item.elementType,
      elementId: String(item.elementId)
    });
    fetch(`/json/content/documentation-workflow?${params}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    })
      .then(response => response.json())
      .then(response => {
        if (response.status !== 'ok') throw new Error(response.error || 'Unable to load workflow');
        const workflow = response.data && response.data.elementType ? response.data : null;
        this.renderWorkflowForm(item, workflow);
      })
      .catch(error => {
        properties.innerHTML = `<p class="property-error">${this.escapeHtml(error.message)}</p>`;
      });
  }

  renderWorkflowForm(item, workflow) {
    const properties = document.getElementById('properties-content');
    if (!properties) return;
    const tracked = Boolean(workflow);
    const values = workflow || {};
    properties.innerHTML = `
      <div class="workflow-property-header">
        <span class="quality-item-icon"><i class="${this.iconFor(item.elementType)}"></i></span>
        <div><h5>${this.escapeHtml(item.title || 'Untitled')}</h5><small>${this.escapeHtml(this.typeLabel(item.elementType))}</small></div>
      </div>
      <dl class="workflow-element-details">
        <div><dt>Last updated</dt><dd>${this.escapeHtml(this.formatDate(item.modified))}</dd></div>
        <div><dt>Publish state</dt><dd>${item.draft ? 'Draft changes' : 'Current'}</dd></div>
      </dl>
      <form id="documentation-workflow-form" class="documentation-workflow-form">
        <label class="workflow-track-toggle">
          <input type="checkbox" id="workflow-track" ${tracked ? 'checked' : ''} />
          <span><strong>Track with documentation workflow</strong><small>Lifecycle tracking is separate from Draft and Published status.</small></span>
        </label>
        <div class="workflow-fields ${tracked ? '' : 'disabled'}">
          <label>Stage<select name="stage" class="property-input">
            ${['Draft', 'Review', 'Approval', 'Issued', 'Effective', 'Obsolete'].map(stage =>
              `<option value="${stage}" ${values.stage === stage || (!values.stage && stage === 'Draft') ? 'selected' : ''}>${stage}</option>`).join('')}
          </select></label>
          <label>Approved Date<input type="date" name="approvedDate" class="property-input" value="${this.escapeHtml(values.approvedDate || '')}" /></label>
          <label>Effective Date<input type="date" name="effectiveDate" class="property-input" value="${this.escapeHtml(values.effectiveDate || '')}" /></label>
          <label>Proposed Obsolescence Date<input type="date" name="proposedObsolescenceDate" class="property-input" value="${this.escapeHtml(values.proposedObsolescenceDate || '')}" /></label>
          <label class="workflow-checkbox"><input type="checkbox" name="obsolescenceApproved" ${values.obsolescenceApproved ? 'checked' : ''} /> Obsolescence Approved</label>
          <label>Obsolete Date<input type="date" name="obsoleteDate" class="property-input" value="${this.escapeHtml(values.obsoleteDate || '')}" /></label>
          <div class="workflow-inline-fields">
            <label>Review every (months)<input type="number" min="1" max="1200" name="periodicReviewFrequency" class="property-input" value="${values.periodicReviewFrequency || 36}" /></label>
            <label>Start review (days before)<input type="number" min="0" max="3650" name="daysBeforePeriodicReview" class="property-input" value="${values.daysBeforePeriodicReview ?? 180}" /></label>
          </div>
          <label class="workflow-checkbox"><input type="checkbox" name="notificationsEnabled" ${values.notificationsEnabled !== false ? 'checked' : ''} /> Enable review notifications</label>
          <div class="workflow-calculated">
            <span>Review starts<strong>${this.escapeHtml(values.periodicReviewStartDate || 'Calculated on save')}</strong></span>
            <span>Next review<strong>${this.escapeHtml(values.nextPeriodicReviewDate || 'Calculated on save')}</strong></span>
          </div>
        </div>
        <div class="workflow-form-actions">
          <button type="submit" class="button tiny primary radius">${tracked ? 'Save Workflow' : 'Start Tracking'}</button>
          ${tracked ? '<button type="button" id="workflow-untrack" class="button tiny alert radius">Stop Tracking</button>' : ''}
        </div>
        <div id="workflow-form-status" class="workflow-form-status"></div>
      </form>`;

    const track = document.getElementById('workflow-track');
    track?.addEventListener('change', () => {
      properties.querySelector('.workflow-fields')?.classList.toggle('disabled', !track.checked);
      const button = properties.querySelector('.workflow-form-actions button[type="submit"]');
      if (button) button.textContent = track.checked ? (tracked ? 'Save Workflow' : 'Start Tracking') : 'Stop Tracking';
    });
    document.getElementById('documentation-workflow-form')?.addEventListener('submit', event => {
      event.preventDefault();
      if (!track?.checked) {
        this.deleteWorkflow(item);
        return;
      }
      this.saveWorkflow(item, event.currentTarget);
    });
    document.getElementById('workflow-untrack')?.addEventListener('click', () => this.deleteWorkflow(item));
  }

  saveWorkflow(item, form) {
    const formData = new FormData(form);
    formData.append('elementType', item.elementType);
    formData.append('elementId', String(item.elementId));
    formData.append('title', item.title || '');
    formData.set('obsolescenceApproved', form.elements.obsolescenceApproved.checked ? 'true' : 'false');
    formData.set('notificationsEnabled', form.elements.notificationsEnabled.checked ? 'true' : 'false');
    formData.append('token', window.getFormToken ? window.getFormToken() : '');
    this.workflowRequest('/json/content/documentation-workflow', 'POST', formData, item);
  }

  deleteWorkflow(item) {
    const formData = new FormData();
    formData.append('elementType', item.elementType);
    formData.append('elementId', String(item.elementId));
    formData.append('token', window.getFormToken ? window.getFormToken() : '');
    this.workflowRequest('/json/content/documentation-workflow', 'DELETE', formData, item);
  }

  workflowRequest(url, method, body, item) {
    const status = document.getElementById('workflow-form-status');
    if (status) status.textContent = 'Saving...';
    fetch(url, { method, body, headers: { 'Accept': 'application/json' } })
      .then(response => response.json())
      .then(response => {
        if (response.status !== 'ok') throw new Error(response.error || 'Unable to save workflow');
        if (status) status.textContent = method === 'DELETE' ? 'Documentation workflow removed.' : 'Documentation workflow saved.';
        this.load(true);
        setTimeout(() => this.renderProperties(item), 150);
      })
      .catch(error => {
        if (status) status.textContent = error.message;
      });
  }

  isSelected(item) {
    return this.selectedItem &&
      this.selectedItem.elementType === item.elementType &&
      String(this.selectedItem.elementId) === String(item.elementId);
  }

  workflowBadge(item) {
    return item.workflowId
      ? `<span class="quality-workflow-badge">${this.escapeHtml(item.workflowStage || 'Tracked')}</span>`
      : '';
  }

  trackingStatus(item) {
    return item.workflowId
      ? `Tracked · ${item.workflowStage || 'Tracked'}`
      : 'Untracked';
  }

  calendarColor(type) {
    return {
      pages: '#2563eb',
      content: '#7c3aed',
      blogs: '#db2777',
      calendars: '#ea580c',
      files: '#64748b',
      images: '#16a34a',
      items: '#0891b2',
      wikis: '#ca8a04',
      datasets: '#be123c'
    }[type] || '#4f46e5';
  }

  typeLabel(type) {
    return {
      pages: 'Web Pages',
      content: 'Content',
      blogs: 'Blog Posts',
      calendars: 'Calendar Events',
      files: 'Files',
      images: 'Images',
      items: 'Items',
      wikis: 'Wiki Pages',
      datasets: 'Datasets',
      all: 'All Content'
    }[type] || type;
  }

  iconFor(type) {
    return {
      pages: 'fas fa-file-lines',
      content: 'fas fa-pen-to-square',
      blogs: 'fas fa-blog',
      calendars: 'fas fa-calendar',
      files: 'fas fa-file',
      images: 'fas fa-image',
      items: 'fas fa-boxes-stacked',
      wikis: 'fas fa-book',
      datasets: 'fas fa-table'
    }[type] || 'fas fa-file';
  }

  formatDate(timestamp) {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Unknown';
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  escapeHtml(value) {
    const element = document.createElement('div');
    element.textContent = value == null ? '' : String(value);
    return element.innerHTML;
  }

  refresh() {
    this.load(true);
  }
}
