/**
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 * 
 * Page Tree Manager for Visual Content Editor
 * Handles loading and displaying the hierarchical page structure with drag-and-drop
 * 
 * @author matt rajkowski
 * @created 02/07/26 02:00 PM
 */

class PageTreeManager {
  constructor(editorBridge, pagePropertiesManager = null) {
    this.editorBridge = editorBridge;
    this.pagePropertiesManager = pagePropertiesManager;
    this.pages = [];
    this.expandedNodes = new Set();
    this.selectedPageId = null;
    this.loadedParents = new Set();
    this.isLoading = false;
    this.loadingNodes = new Set();
    this.childrenCache = new Map();
    this.searchResults = [];
    this.searchIndex = 0;
    this.searchQuery = '';
    this.pendingMutations = new Set();
    this.isSyncing = false;
    this.syncTimer = null;
    this.syncIntervalMs = 15000;
    this.isDirty = false;
    this.lastChangeTime = null;
    this.maxInactivityMs = 60000;
    this.autoScrollFrame = null;
    this.autoScrollSpeed = 0;
    this.lastDragOverTime = 0;
  }

  /**
   * Initialize the page tree manager
   */
  init() {
    this.setupEventListeners();
    this.setupSearchListener();
    this.setupExpandToggle();
    this.setupLibraryDropZone();
    this.loadPages();
    this.startAutoSync();
  }

  setupExpandToggle() {
    const toggleButton = document.getElementById('page-tree-expand-toggle');
    if (!toggleButton) return;

    toggleButton.addEventListener('click', () => {
      const shouldExpand = !this.areAllLoadedNodesExpanded();
      this.setExpandToggleDisabled(true);

      const action = shouldExpand ? this.expandAll() : this.collapseAll();
      Promise.resolve(action)
        .catch(error => {
          console.error('[PageTreeManager] Error toggling full tree expansion:', error);
        })
        .finally(() => {
          this.setExpandToggleDisabled(false);
          this.updateExpandToggleLabel();
        });
    });

    this.updateExpandToggleLabel();
  }

  setExpandToggleDisabled(disabled) {
    const toggleButton = document.getElementById('page-tree-expand-toggle');
    if (toggleButton) {
      toggleButton.disabled = disabled;
    }
  }

  updateExpandToggleLabel() {
    const toggleButton = document.getElementById('page-tree-expand-toggle');
    if (!toggleButton) return;

    toggleButton.textContent = this.areAllLoadedNodesExpanded() ? 'Collapse All' : 'Expand All';
  }

  areAllLoadedNodesExpanded() {
    if (!this.expandedNodes.has('root')) {
      return false;
    }

    const loadedBranchIds = [];
    this.childrenCache.forEach(children => {
      if (!Array.isArray(children)) return;
      children.forEach(page => {
        if (page?.hasChildren) {
          loadedBranchIds.push(String(page.id));
        }
      });
    });

    return loadedBranchIds.every(pageId => this.expandedNodes.has(pageId));
  }

  collapseAll() {
    this.expandedNodes.clear();
    this.renderTree();
    this.emitHierarchyUpdated();
    return Promise.resolve();
  }

  expandAll() {
    this.expandedNodes.clear();
    this.expandedNodes.add('root');

    return this.traverseHierarchy(null, page => {
      if (page?.hasChildren) {
        this.expandedNodes.add(String(page.id));
      }
    })
      .then(() => {
        this.renderTree();
        this.emitHierarchyUpdated();
      });
  }

  fetchChildrenData(parentId) {
    const normalizedParentId = this.normalizeParentId(parentId);
    const parentIdParam = normalizedParentId === null ? 'null' : normalizedParentId;

    return fetch(`/json/pages/children?parentId=${parentIdParam}&directChildrenOnly=true${this.pagePropertiesManager ? '&editor=true' : ''}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    })
      .then(response => response.json())
      .then(data => {
        if (data.status !== 'ok' || !Array.isArray(data.data)) {
          return [];
        }

        const children = data.data;
        this.setChildrenList(normalizedParentId, children);
        if (normalizedParentId !== null) {
          this.loadedParents.add(normalizedParentId);
        }
        this.updateParentHasChildren(normalizedParentId);
        return children;
      });
  }

  traverseHierarchy(parentId, visitPage) {
    return this.fetchChildrenData(parentId)
      .then(children => Promise.all(children.map(page => {
        visitPage(page);
        if (!page?.hasChildren) {
          return Promise.resolve();
        }
        return this.traverseHierarchy(page.id, visitPage);
      })));
  }

  getCachedHierarchyPageIds() {
    const pageIds = new Set();
    this.childrenCache.forEach(children => {
      if (!Array.isArray(children)) return;
      children.forEach(page => {
        if (page?.id !== null && page?.id !== undefined) {
          pageIds.add(String(page.id));
        }
      });
    });
    return pageIds;
  }

  collectHierarchyPageIds() {
    const cachedPageIds = this.getCachedHierarchyPageIds();
    if (cachedPageIds.size > 0 || this.childrenCache.has(null)) {
      return Promise.resolve(cachedPageIds);
    }

    const pageIds = new Set();
    return this.traverseHierarchy(null, page => {
      if (page?.id !== null && page?.id !== undefined) {
        pageIds.add(String(page.id));
      }
    }).then(() => pageIds);
  }

  emitHierarchyUpdated() {
    document.dispatchEvent(new CustomEvent('hierarchy-tree-updated'));
  }

  normalizeParentId(parentId) {
    if (parentId === null || parentId === undefined) return null;
    const parentIdStr = String(parentId);
    if (parentIdStr === 'root' || parentIdStr === '-1' || parentIdStr === 'null') {
      return null;
    }
    return parentIdStr;
  }

  getChildrenKey(parentId) {
    return this.normalizeParentId(parentId);
  }

  getChildrenList(parentId) {
    const key = this.getChildrenKey(parentId);
    if (key === null) {
      return this.pages;
    }
    return this.childrenCache.get(key);
  }

  setChildrenList(parentId, children) {
    const key = this.getChildrenKey(parentId);
    if (key === null) {
      this.pages = children;
      this.childrenCache.set(null, children);
      return;
    }
    this.childrenCache.set(key, children);
  }

  findPageById(pageId) {
    const pageIdStr = String(pageId);
    const rootMatch = this.pages.find(page => String(page.id) === pageIdStr);
    if (rootMatch) return rootMatch;

    for (const children of this.childrenCache.values()) {
      if (!Array.isArray(children)) continue;
      const match = children.find(page => String(page.id) === pageIdStr);
      if (match) return match;
    }

    return null;
  }

  findParentId(pageId) {
    const pageIdStr = String(pageId);
    if (this.pages.some(page => String(page.id) === pageIdStr)) {
      return null;
    }

    for (const [parentId, children] of this.childrenCache.entries()) {
      if (!Array.isArray(children)) continue;
      if (children.some(page => String(page.id) === pageIdStr)) {
        return parentId;
      }
    }

    return null;
  }

  removePageFromCache(pageId) {
    const pageIdStr = String(pageId);
    let parentId = null;
    let removedPage = null;

    const rootIndex = this.pages.findIndex(page => String(page.id) === pageIdStr);
    if (rootIndex >= 0) {
      removedPage = this.pages.splice(rootIndex, 1)[0];
    } else {
      for (const [parentKey, children] of this.childrenCache.entries()) {
        if (!Array.isArray(children)) continue;
        const index = children.findIndex(page => String(page.id) === pageIdStr);
        if (index >= 0) {
          removedPage = children.splice(index, 1)[0];
          parentId = parentKey;
          break;
        }
      }
    }

    if (removedPage) {
      const removedKey = String(removedPage.id);
      this.childrenCache.delete(removedKey);
      this.loadedParents.delete(removedKey);
      this.expandedNodes.delete(removedKey);
    }

    return { parentId, removedPage };
  }

  insertPageIntoCache(page, parentId, position, referenceId) {
    const targetParentId = this.normalizeParentId(parentId);
    let children = this.getChildrenList(targetParentId);
    if (!Array.isArray(children)) {
      children = [];
      this.setChildrenList(targetParentId, children);
    }

    const referenceIdStr = referenceId ? String(referenceId) : null;
    let insertIndex = children.length;

    if (referenceIdStr) {
      const referenceIndex = children.findIndex(child => String(child.id) === referenceIdStr);
      if (referenceIndex >= 0) {
        insertIndex = position === 'before' ? referenceIndex : referenceIndex + 1;
      }
    }

    children.splice(insertIndex, 0, page);
    this.setChildrenList(targetParentId, children);
  }

  updateParentHasChildren(parentId) {
    const parentKey = this.normalizeParentId(parentId);
    if (parentKey === null) return;

    const parentPage = this.findPageById(parentKey);
    if (!parentPage) return;

    const children = this.childrenCache.get(parentKey) || [];
    parentPage.hasChildren = children.length > 0;
  }

  startAutoSync() {
    if (this.syncTimer) return;

    this.syncTimer = setInterval(() => this.syncFromServer(), this.syncIntervalMs);
    window.addEventListener('focus', () => this.syncFromServer());
  }

  isInactivityTimeout() {
    if (!this.lastChangeTime) return false;
    return Date.now() - this.lastChangeTime > this.maxInactivityMs;
  }

  markDirty() {
    this.isDirty = true;
    this.lastChangeTime = Date.now();
  }

  clearDirty() {
    this.isDirty = false;
  }

  touchActivity() {
    if (!this.isDirty) return;
    this.lastChangeTime = Date.now();
  }

  syncFromServer() {
    if (!this.isDirty) return;
    if (this.isInactivityTimeout()) {
      this.clearDirty();
      return;
    }
    if (this.isLoading || this.isSyncing || this.pendingMutations.size > 0) return;

    const requests = [];

    requests.push(this.refreshChildren(null, { render: false }));

    this.expandedNodes.forEach(pageId => {
      if (pageId === 'root') return;
      if (this.pendingMutations.has(String(pageId))) return;
      requests.push(this.refreshChildren(pageId, { render: false }));
    });

    if (requests.length === 0) return;

    this.isSyncing = true;
    Promise.all(requests)
      .then(() => {
        this.renderTree();
      })
      .finally(() => {
        this.isSyncing = false;
      });
  }

  refreshChildren(parentId, options = {}) {
    const parentKey = this.normalizeParentId(parentId);
    const parentIdParam = parentKey === null ? 'null' : parentKey;

    return fetch(`/json/pages/children?parentId=${parentIdParam}&directChildrenOnly=true${this.pagePropertiesManager ? '&editor=true' : ''}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    })
      .then(response => response.json())
      .then(data => {
        if (data.status !== 'ok' || !data.data) return;
        const children = Array.isArray(data.data) ? data.data : [];
        this.setChildrenList(parentKey, children);
        if (parentKey !== null) {
          this.loadedParents.add(parentKey);
        }
        this.updateParentHasChildren(parentKey);
        if (options.render !== false) {
          this.renderTree();
        }
      })
      .catch(error => {
        console.error('[PageTreeManager] Error refreshing children:', error);
      });
  }

  /**
   * Set up event listeners for page tree
   */
  setupEventListeners() {
    const pageTree = document.getElementById('page-tree');
    if (pageTree) {
      pageTree.addEventListener('click', (e) => this.handleTreeClick(e));
      pageTree.addEventListener('contextmenu', (e) => this.handleTreeContextMenu(e));
      pageTree.addEventListener('dragstart', (e) => this.handleDragStart(e));
      pageTree.addEventListener('dragover', (e) => this.handleDragOver(e));
      pageTree.addEventListener('drop', (e) => this.handleDrop(e));
      pageTree.addEventListener('dragend', (e) => this.handleDragEnd(e));
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.context-menu')) {
        this.hideContextMenu();
      }
    });
    document.addEventListener('page-properties-saved', event => {
      this.updatePageInCache(event.detail);
    });
    document.addEventListener('page-deleted', event => {
      if (event.detail?.id) {
        const { parentId } = this.removePageFromCache(event.detail.id);
        this.updateParentHasChildren(parentId);
        this.removePageNodes(event.detail.id, parentId);
      }
      this.selectedPageId = null;
      this.updateExpandToggleLabel();
      this.emitHierarchyUpdated();
    });
  }

  updatePageInCache(detail) {
    if (!detail?.page) return;

    const pageId = detail.page.id ?? detail.id;
    const lists = [this.pages, ...this.childrenCache.values()];
    lists.forEach(list => {
      if (!Array.isArray(list)) return;
      list.forEach(page => {
        if (String(page.id) !== String(pageId)
            && page.link !== detail.previousLink
            && page.link !== detail.link) {
          return;
        }
        Object.assign(page, detail.page);
      });
    });

    document.querySelectorAll('#page-tree .page-tree-node[data-page-id]').forEach(node => {
      if (String(node.dataset.pageId) !== String(pageId)
          && node.querySelector(':scope > .page-tree-item .page-link')?.textContent !== detail.previousLink) {
        return;
      }

      const item = node.querySelector(':scope > .page-tree-item');
      const title = item?.querySelector('.page-title');
      const link = item?.querySelector('.page-link');
      const badges = item?.querySelector('.page-badges');
      if (title) title.textContent = detail.page.title || detail.page.link || 'Untitled Page';
      if (link) link.textContent = detail.page.link || '';
      if (badges) badges.innerHTML = this.renderPageBadges(detail.page);
    });
  }

  removePageNodes(pageId, parentId) {
    document.querySelectorAll('#page-tree .page-tree-node[data-page-id]').forEach(node => {
      if (String(node.dataset.pageId) !== String(pageId)) return;
      const insertionDrop = node.previousElementSibling;
      node.remove();
      if (insertionDrop?.classList.contains('page-tree-insert-drop')) {
        insertionDrop.remove();
      }
    });

    if (parentId === null || parentId === undefined) return;
    const parentNode = Array.from(document.querySelectorAll('#page-tree .page-tree-node[data-page-id]'))
      .find(node => String(node.dataset.pageId) === String(parentId));
    const parent = this.findPageById(parentId);
    if (!parent || !parentNode) return;

    const toggle = parentNode.querySelector(':scope > .page-tree-item .tree-toggle');
    if (toggle && !parent.hasChildren) {
      toggle.className = 'tree-toggle empty';
      toggle.innerHTML = '<i class="fa fa-circle" style="font-size: 6px; opacity:0;"></i>';
      this.expandedNodes.delete(String(parentId));
    }
  }

  /**
   * Set up search/filter listener
   */
  setupSearchListener() {
    const searchInput = document.getElementById('pages-search');
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          const query = e.target.value.toLowerCase().trim();
          this.updateSearch(query);
          this.toggleResetButton(searchInput);
        }, 300);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.focusNextSearchResult();
        }
      });

      // Set up reset button
      const resetBtn = searchInput.parentElement.querySelector('.search-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          searchInput.value = '';
          this.updateSearch('');
          this.toggleResetButton(searchInput);
          searchInput.focus();
        });
      }
    }
  }

  /**
   * Toggle the visibility of search reset button based on input value
   */
  toggleResetButton(input) {
    const resetBtn = input.parentElement.querySelector('.search-reset-btn');
    if (resetBtn) {
      resetBtn.style.display = input.value.trim() ? 'flex' : 'none';
    }
  }

  /**
   * Load pages starting from root (parentId=null)
   */
  loadPages() {
    this.isLoading = true;
    this.showLoading();

    console.log('[PageTreeManager] Loading root pages...');

    fetch(`/json/pages/children?parentId=null&directChildrenOnly=true${this.pagePropertiesManager ? '&editor=true' : ''}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    })
      .then(response => response.json())
      .then(data => {
        this.isLoading = false;
        this.hideLoading();

        console.log('[PageTreeManager] Root pages loaded:', data);

        if (data.status === 'ok' && data.data) {
          this.pages = Array.isArray(data.data) ? data.data : [];
          this.childrenCache.set(null, this.pages);
          console.log('[PageTreeManager] Pages set:', this.pages.length);
          this.expandAll().catch(error => {
            console.error('[PageTreeManager] Error expanding initial tree:', error);
            this.expandedNodes.add('root');
            this.renderTree();
            this.updateExpandToggleLabel();
            this.emitHierarchyUpdated();
          });
        } else {
          this.showError(data.error || 'Failed to load pages');
        }
      })
      .catch(error => {
        this.isLoading = false;
        this.hideLoading();
        console.error('Error loading pages:', error);
        this.showError('Error loading pages: ' + error.message);
      });
  }

  /**
   * Load children for a specific page node
   */
  loadPageChildren(parentId) {
    // Guard against undefined or invalid parentId
    if (!parentId || parentId === 'undefined') {
      console.error('[PageTreeManager] Invalid parentId for loading children:', parentId);
      return Promise.reject(new Error('Invalid parent ID'));
    }

    const parentIdStr = String(parentId);

    if (this.childrenCache.has(parentIdStr)) {
      console.log('[PageTreeManager] Children already cached for:', parentIdStr);
      this.loadedParents.add(parentIdStr);
      return Promise.resolve();
    }

    if (this.loadedParents.has(parentIdStr)) {
      console.log('[PageTreeManager] Children already loaded for:', parentIdStr);
      return Promise.resolve();
    }

    console.log('[PageTreeManager] Fetching children for parentId:', parentIdStr);
    this.loadingNodes.add(parentIdStr);
    this.renderTree();

    return this.fetchChildrenData(parentId)
      .then(children => {
        this.loadingNodes.delete(parentIdStr);
        console.log('[PageTreeManager] Cached', children.length, 'children for', parentIdStr);
        this.renderTree();
        this.emitHierarchyUpdated();
      })
      .catch(error => {
        this.loadingNodes.delete(parentIdStr);
        console.error('[PageTreeManager] Error loading page children:', error);
      });
  }

  /**
   * Render the entire tree
   */
  renderTree() {
    const pageTree = document.getElementById('page-tree');
    if (!pageTree) return;

    if (this.pages.length === 0) {
      pageTree.innerHTML = `
        <li class="page-tree-node root-node" data-page-id="root" draggable="false" data-droppable="true">
          <div class="page-tree-item root-item">
            <span class="tree-toggle empty"><i class="fa fa-folder"></i></span>
            <span class="page-icon"><i class="fas fa-folder"></i></span>
            <span class="page-title" style="font-weight: 700;">Root</span>
          </div>
          <ul class="page-children" data-parent-id="root" style="min-height: 20px; list-style: none;">
            ${this.renderDropZone('root', true)}
          </ul>
        </li>
      `;
      return;
    }

    // Wrap pages under Root element
    const isRootExpanded = this.expandedNodes.has('root');
    const expandedClass = isRootExpanded ? 'expanded' : '';
    const chevronIcon = isRootExpanded ? 'fa-chevron-down' : 'fa-chevron-right';

    console.log('[PageTreeManager] Rendering tree - Root expanded:', isRootExpanded, 'Pages count:', this.pages.length);

    const html = `
      <li class="page-tree-node root-node ${expandedClass}" data-page-id="root" draggable="false" data-droppable="true">
        <div class="page-tree-item root-item">
          <span class="tree-toggle ${expandedClass}" data-page-id="root"><i class="fa ${chevronIcon}"></i></span>
          <span class="page-icon"><i class="fas fa-folder"></i></span>
          <span class="page-title" style="font-weight: 700;">Root</span>
        </div>
        <ul class="page-children" data-parent-id="root" style="list-style: none;${isRootExpanded ? '' : ' display: none;'}">
          ${this.renderChildren(this.pages, null)}
          ${this.renderDropZone('root', this.pages.length === 0)}
        </ul>
      </li>
    `;
    pageTree.innerHTML = html;
    this.updateExpandToggleLabel();
  }

  /**
   * Render individual tree node
   */
  renderTreeNode(page, parentId) {
    const selected = this.selectedPageId === page.id ? 'selected' : '';
    // Mark nodes as droppable to enable reordering
    const droppable = 'data-droppable="true"';

    let html = `
      <li class="page-tree-node ${selected}" data-page-id="${page.id}" data-parent-id="${parentId}" ${droppable}>
        <div class="page-tree-item" draggable="true">
    `;

    html += this.renderTreeToggle(page);

    html += `
          <span class="page-icon"><i class="fas fa-file-lines"></i></span>
          <span class="page-title">${this.escapeHtml(page.title || page.link || 'Untitled Page')}</span>
          <span class="page-badges">${this.renderPageBadges(page)}</span>
          <span class="page-link">${this.escapeHtml(page.link)}</span>
    `;

    html += `
        </div>
    `;

    html += this.renderTreeChildren(page);

    html += `</li>`;

    return html;
  }

  renderTreeToggle(page) {
    if (page.hasChildren) {
      const pageIdStr = String(page.id);
      const expanded = this.expandedNodes.has(pageIdStr) ? 'expanded' : '';
      const loading = this.loadingNodes.has(pageIdStr) ? 'loading' : '';
      let icon = 'fa-chevron-right';
      if (this.loadingNodes.has(pageIdStr)) {
        icon = 'fa-spinner fa-spin';
      } else if (expanded) {
        icon = 'fa-chevron-down';
      }

      return `<span class="tree-toggle ${expanded} ${loading}" data-page-id="${page.id}">
        <i class="fa ${icon}"></i>
      </span>`;
    }

    return `<span class="tree-toggle empty" data-page-id=""><i class="fa fa-circle" style="font-size: 6px; opacity:0;"></i></span>`;
  }

  renderPageBadges(page) {
    return typeof PagePropertiesManager !== 'undefined'
      ? PagePropertiesManager.renderPageBadges(page, true)
      : '';
  }

  renderTreeChildren(page) {
    const pageIdStr = String(page.id);
    const cachedChildren = this.childrenCache.get(pageIdStr);
    const isExpanded = this.expandedNodes.has(pageIdStr);

    console.log('[PageTreeManager] Rendering children for page', page.id, '- expanded:', isExpanded, 'cached:', cachedChildren?.length || 0);

    if (page.hasChildren && !isExpanded) {
      return `<ul class="page-children" data-parent-id="${page.id}" style="display: none; list-style: none;"></ul>`;
    }

    let html = `<ul class="page-children" data-parent-id="${page.id}" style="list-style: none;">`;
    if (cachedChildren && cachedChildren.length > 0) {
      html += this.renderChildren(cachedChildren, page.id);
    }
    html += this.renderDropZone(page.id, !cachedChildren || cachedChildren.length === 0);
    html += `</ul>`;

    return html;
  }

  renderChildren(children, parentId) {
    return children.map((child, index) => {
      const insertionTarget = index > 0
        ? `<li class="page-tree-insert-drop" data-parent-id="${parentId ?? 'root'}" data-reference-id="${child.id}">
            <span>Drop here to insert</span>
          </li>`
        : '';
      return `${insertionTarget}${this.renderTreeNode(child, parentId)}`;
    }).join('');
  }

  renderDropZone(parentId, isEmpty = false) {
    const label = isEmpty
      ? 'Drop a page here to add it to this level'
      : 'Drop a page here to add it at the end of this level';
    return `<li class="page-tree-add-drop" data-parent-id="${parentId}">
      <i class="fas fa-plus"></i> ${label}
    </li>`;
  }

  /**
   * Handle tree item click
   */
  handleTreeClick(e) {
    // Handle toggle click
    if (e.target.closest('.tree-toggle')) {
      const toggle = e.target.closest('.tree-toggle');
      const pageId = toggle.dataset.pageId;

      console.log('[PageTreeManager] Toggle clicked - pageId:', pageId, 'Currently expanded:', this.expandedNodes.has(pageId));

      // Skip if pageId is undefined (empty toggle) or invalid
      if (!pageId || pageId === 'undefined') {
        console.log('[PageTreeManager] Skipping empty toggle');
        return;
      }

      if (this.expandedNodes.has(pageId)) {
        console.log('[PageTreeManager] Collapsing node:', pageId);
        this.expandedNodes.delete(pageId);
        this.touchActivity();
      } else {
        console.log('[PageTreeManager] Expanding node:', pageId);
        this.expandedNodes.add(pageId);
        this.touchActivity();
        // Only load children for non-root nodes that have children
        if (pageId !== 'root') {
          this.loadPageChildren(pageId).then(() => {
            this.renderTree();
          });
          return;
        }
      }

      this.renderTree();
      return;
    }

    // Handle page item click
    const item = e.target.closest('.page-tree-item');
    if (!item) return;

    const node = item.closest('li');
    const pageId = node.dataset.pageId;

    // Update selected state
    document.querySelectorAll('.page-tree-node').forEach(el => el.classList.remove('selected'));
    node.classList.add('selected');

    this.selectedPageId = pageId;
    this.hideError();
    this.showPageDetailsFromNode(node);
  }

  showPageDetailsFromNode(node) {
    if (!node || node.dataset.pageId === 'root') return;

    const title = node.querySelector('.page-title')?.textContent || '';
    const link = node.querySelector('.page-link')?.textContent || '';
    const pageId = node.dataset.pageId;

    if (this.pagePropertiesManager && link) {
      this.pagePropertiesManager.show(link);
    } else if (this.editorBridge && typeof this.editorBridge.showProperties === 'function') {
      this.editorBridge.showProperties({
        type: 'Page',
        title,
        id: pageId,
        link,
        fields: [
          { label: 'Title', value: title },
          { label: 'Link', value: link },
          { label: 'ID', value: pageId }
        ]
      });
    }

    if (this.editorBridge && typeof this.editorBridge.showPagePreview === 'function') {
      this.editorBridge.showPagePreview(link);
    }
  }

  /**
   * Handle drag start
   */
  handleDragStart(e) {
    const dragItem = e.target.closest('.page-tree-item');
    const node = dragItem?.closest('.page-tree-node');
    if (!dragItem || !node || node.dataset.pageId === 'root') return;

    if (dragItem && e.dataTransfer.setDragImage) {
      const rect = dragItem.getBoundingClientRect();
      const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const offsetY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
      e.dataTransfer.setDragImage(dragItem, offsetX, offsetY);
    }

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', node.innerHTML);
    const title = node.querySelector('.page-title')?.textContent || '';
    const link = node.querySelector('.page-link')?.textContent || '';
    e.dataTransfer.setData('application/x-page-data', JSON.stringify({
      id: node.dataset.pageId,
      title,
      link
    }));
    node.classList.add('dragging');
    this.draggedElement = node;
  }

  getActiveDraggedNode() {
    const activeDraggingNode = document.querySelector('.page-tree-node.dragging, .page-hierarchy-box.dragging');
    if (activeDraggingNode) {
      return activeDraggingNode;
    }

    if (this.draggedElement?.isConnected) {
      return this.draggedElement;
    }

    // Drop handlers can remove nodes before dragend fires; clear stale references.
    this.draggedElement = null;
    return null;
  }

  /**
   * Handle drag over
   */
  handleDragOver(e) {
    e.preventDefault();
    this.updateAutoScroll(e);
    const draggedNode = this.getActiveDraggedNode();
    const isLibraryDrag = draggedNode?.classList.contains('page-hierarchy-box');
    const isTreeDrag = draggedNode?.closest('#page-tree');

    // Allow drop from library (copy) or tree (move/reorder)
    if (isLibraryDrag) {
      e.dataTransfer.dropEffect = 'copy';
    } else if (isTreeDrag) {
      e.dataTransfer.dropEffect = 'move';
    } else {
      e.dataTransfer.dropEffect = 'none';
    }

    // Clear previous drop zone indicators
    document.querySelectorAll('.drop-before, .drop-after, .drop-inside, .drop-active').forEach(el => {
      el.classList.remove('drop-before', 'drop-after', 'drop-inside', 'drop-active');
    });
    this.currentDropZone = null;

    const insertionDropTarget = e.target.closest('.page-tree-insert-drop');
    if (insertionDropTarget) {
      insertionDropTarget.classList.add('drop-active');
      this.currentDropZone = {
        position: 'before',
        node: insertionDropTarget,
        referencePageId: insertionDropTarget.dataset.referenceId,
        parentPageId: insertionDropTarget.dataset.parentId
      };
      return;
    }

    const levelDropTarget = e.target.closest('.page-tree-add-drop');
    if (levelDropTarget) {
      const parentNode = levelDropTarget.closest('.page-tree-node');
      if (parentNode && draggedNode !== parentNode) {
        levelDropTarget.classList.add('drop-inside');
        this.currentDropZone = { position: 'inside', node: parentNode, element: levelDropTarget };
      }
      return;
    }

    const node = e.target.closest('.page-tree-node');
    if (!node) return;

    // Don't show drag-over on the dragged element itself
    if (this.draggedElement === node) return;

    // Calculate drop zone based on mouse Y position
    const dropZone = this.calculateDropZone(e, node);
    this.currentDropZone = dropZone;
    
    if (dropZone.position === 'before') {
      node.classList.add('drop-before');
    } else if (dropZone.position === 'after') {
      node.classList.add('drop-after');
    } else if (dropZone.position === 'inside') {
      node.classList.add('drop-inside');
    }
  }

  /**
   * Calculate drop zone based on mouse position relative to target element
   * Returns { position: 'before'|'after'|'inside', node }
   */
  calculateDropZone(e, node) {
    const item = node.querySelector('.page-tree-item');
    if (!item) return { position: 'after', node };

    const rect = item.getBoundingClientRect();
    const mouseY = e.clientY;
    const itemTop = rect.top;
    const itemBottom = rect.bottom;
    const itemHeight = rect.height;

    // The outer thirds provide generous reorder targets while the center remains a nesting target.
    const topZone = itemTop + (itemHeight / 3);
    const bottomZone = itemBottom - (itemHeight / 3);

    // For root node, only allow 'inside' (as child)
    if (node.dataset.pageId === 'root') {
      return { position: 'inside', node };
    }

    if (mouseY < topZone) {
      return { position: 'before', node };
    } else if (mouseY > bottomZone) {
      return { position: 'after', node };
    } else {
      return { position: 'inside', node };
    }
  }

  updateAutoScroll(e) {
    const pageTree = document.getElementById('page-tree');
    if (!pageTree || !this.getActiveDraggedNode()) return;

    const rect = pageTree.getBoundingClientRect();
    if (rect.height <= 0) {
      this.stopAutoScroll();
      return;
    }
    const edgeSize = Math.min(64, rect.height / 4);
    const maxSpeed = 20;
    let speed = 0;

    if (e.clientY < rect.top + edgeSize) {
      speed = -maxSpeed * Math.min(1, (rect.top + edgeSize - e.clientY) / edgeSize);
    } else if (e.clientY > rect.bottom - edgeSize) {
      speed = maxSpeed * Math.min(1, (e.clientY - (rect.bottom - edgeSize)) / edgeSize);
    }

    this.autoScrollSpeed = speed;
    this.lastDragOverTime = Date.now();
    if (!speed) {
      this.stopAutoScroll();
      return;
    }
    if (speed && this.autoScrollFrame === null) {
      this.autoScrollFrame = window.requestAnimationFrame(() => this.runAutoScroll());
    }
  }

  runAutoScroll() {
    this.autoScrollFrame = null;
    const pageTree = document.getElementById('page-tree');
    const dragIsActive = Boolean(this.getActiveDraggedNode());
    const dragOverIsRecent = Date.now() - this.lastDragOverTime < 250;

    if (!pageTree || !dragIsActive || !dragOverIsRecent) {
      this.stopAutoScroll();
      return;
    }

    if (this.autoScrollSpeed) {
      const previousScrollTop = pageTree.scrollTop;
      pageTree.scrollTop += this.autoScrollSpeed;
      if (pageTree.scrollTop === previousScrollTop) {
        this.stopAutoScroll();
        return;
      }
    }

    this.autoScrollFrame = window.requestAnimationFrame(() => this.runAutoScroll());
  }

  stopAutoScroll() {
    if (this.autoScrollFrame !== null) {
      window.cancelAnimationFrame(this.autoScrollFrame);
    }
    this.autoScrollFrame = null;
    this.autoScrollSpeed = 0;
    this.lastDragOverTime = 0;
  }

  /**
   * Handle drop
   */
  handleDrop(e) {
    e.preventDefault();
    this.stopAutoScroll();

    const levelDropZone = e.target.closest('.page-tree-add-drop');
    const insertionDropZone = e.target.closest('.page-tree-insert-drop');
    let targetNode = levelDropZone?.closest('.page-tree-node')
      || insertionDropZone
      || e.target.closest('.page-tree-node');
    let droppedOnEmptyChildren = false;
    const draggedNode = this.getActiveDraggedNode();

    // If no node found, check if dropping on empty UL area or page-children elements
    if (!targetNode) {
      // Check if dropping on root UL area (empty drop zone) (#page-tree)
      if (e.target.id === 'page-tree') {
        targetNode = document.querySelector('#page-tree .root-node');
      } else {
        // Check if dropping on .page-children elements (empty drop zones within the tree)
        const childrenList = e.target.closest('.page-children');
        if (childrenList) {
          const parentId = childrenList.dataset.parentId;
          if (parentId) {
            targetNode = document.querySelector(`.page-tree-node[data-page-id="${parentId}"]`);
            droppedOnEmptyChildren = true;
          }
        }
      }
    }

    if (!targetNode || !draggedNode) return;

    const isLibraryDrag = draggedNode.classList.contains('page-hierarchy-box');
    const isTreeDrag = draggedNode.closest('#page-tree');

    if (!isLibraryDrag && !isTreeDrag) {
      this.clearDropZones();
      return;
    }

    const draggedPageId = draggedNode.dataset.pageId;
    const targetPageId = insertionDropZone
      ? insertionDropZone.dataset.referenceId
      : targetNode.dataset.pageId;

    // Don't allow dropping on self
    if (draggedPageId === targetPageId) {
      this.clearDropZones();
      return;
    }

    // Get drop zone information - force 'inside' if dropped on empty children area
    let dropZone = this.currentDropZone || this.calculateDropZone(e, targetNode);
    if (insertionDropZone) {
      dropZone = {
        position: 'before',
        node: insertionDropZone,
        referencePageId: insertionDropZone.dataset.referenceId,
        parentPageId: insertionDropZone.dataset.parentId
      };
    } else if (levelDropZone || droppedOnEmptyChildren) {
      dropZone = { position: 'inside', node: targetNode };
    }

    if (isLibraryDrag) {
      // Adding a page from library to hierarchy
      const pageIdToAdd = draggedPageId;

      if (pageIdToAdd) {
        const parentId = dropZone.position === 'inside'
          ? (targetPageId === 'root' ? -1 : targetPageId)
          : (dropZone.parentPageId === 'root' ? -1 : dropZone.parentPageId ?? targetNode.dataset.parentId ?? -1);
        this.addPageToHierarchy(
          pageIdToAdd,
          parentId,
          dropZone.position === 'inside' ? null : targetPageId,
          dropZone.position === 'inside' ? null : dropZone.position
        );
      }
    } else if (isTreeDrag) {
      // Reordering pages within the tree with position
      this.reorderPageWithPosition(draggedPageId, targetPageId, dropZone.position);
    }

    this.clearDropZones();
  }

  /**
   * Clear all drop zone visual indicators
   */
  clearDropZones() {
    document.querySelectorAll('.drop-before, .drop-after, .drop-inside, .drop-active').forEach(el => {
      el.classList.remove('drop-before', 'drop-after', 'drop-inside', 'drop-active');
    });
    this.currentDropZone = null;
  }

  /**
   * Handle drag end
   */
  handleDragEnd(e) {
    this.stopAutoScroll();
    document.querySelectorAll('.page-tree-node, .page-hierarchy-box').forEach(node => {
      node.classList.remove('dragging', 'drag-over');
    });
    this.clearDropZones();
    this.draggedElement = null;
    const libraryExplorer = document.getElementById('page-library-explorer');
    if (libraryExplorer) {
      libraryExplorer.classList.remove('delete-drop');
    }
    document.body.style.cursor = '';
  }

  handleTreeContextMenu(e) {
    const node = e.target.closest('.page-tree-node');
    if (!node || node.dataset.pageId === 'root') return;

    e.preventDefault();

    const pageId = node.dataset.pageId;
    const title = node.querySelector('.page-title')?.textContent || 'Page';

    this.showContextMenu(e.clientX, e.clientY, [
      {
        label: 'Move to...',
        icon: 'fa-arrows',
        action: () => this.promptMovePage(pageId, title)
      },
      {
        label: 'Remove from Tree',
        icon: 'fa-trash',
        action: () => {
          if (confirm(`Remove "${title}" from the page tree?`)) {
            this.removePageFromHierarchy(pageId);
          }
        }
      }
    ]);
  }

  promptMovePage(pageId, title) {
    this.showMovePageDialog(pageId, title);
  }

  getMoveTargets(excludedPageId) {
    const targets = [{ id: -1, label: 'Root', title: 'Root', link: '', depth: 0, isRoot: true }];
    const visited = new Set();

    const appendChildren = (children, depth) => {
      if (!Array.isArray(children)) return;
      children.forEach(page => {
        if (!page?.id || visited.has(String(page.id))) return;
        visited.add(String(page.id));
        if (this.isPageWithinBranch(page.id, excludedPageId)) return;

        const pageId = String(page.id);
        targets.push({
          id: pageId,
          label: this.getMoveTargetPath(pageId),
          title: page.title || page.link || `Page ${page.id}`,
          link: page.link || '',
          depth
        });
        appendChildren(this.childrenCache.get(pageId), depth + 1);
      });
    };

    appendChildren(this.pages, 1);
    return targets;
  }

  isPageWithinBranch(pageId, ancestorId) {
    let currentId = String(pageId);
    const ancestorIdString = String(ancestorId);
    const visited = new Set();

    while (currentId && currentId !== 'root' && !visited.has(currentId)) {
      if (currentId === ancestorIdString) return true;
      visited.add(currentId);
      const parentId = this.findParentId(currentId);
      if (parentId === null) break;
      currentId = String(parentId);
    }
    return false;
  }

  getMoveTargetPath(pageId) {
    const titles = [];
    let currentId = String(pageId);
    const visited = new Set();

    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const page = this.findPageById(currentId);
      if (!page) break;
      titles.unshift(page.title || page.link || `Page ${page.id}`);
      const parentId = this.findParentId(currentId);
      if (parentId === null) break;
      currentId = String(parentId);
    }
    return titles.join(' / ');
  }

  async showMovePageDialog(pageId, title) {
    document.getElementById('page-move-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'page-move-modal';
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
      <div class="modal-content hierarchy-modal page-move-modal" role="dialog" aria-modal="true" aria-labelledby="page-move-title">
        <h4 id="page-move-title">Move ${this.escapeHtml(title)}</h4>
        <p class="page-move-help">Choose a page or the Root level to select a destination.</p>
        <div class="search-input-wrapper page-move-search-wrapper">
          <input type="search" id="page-move-search" class="property-input no-gap" placeholder="Search destination pages..." autocomplete="off" aria-label="Search destination pages">
        </div>
        <div class="page-move-results" role="listbox" aria-label="Destination pages">
          <p class="page-move-status">Loading destinations...</p>
        </div>
        <p class="page-move-empty" style="display:none;">No matching destinations</p>
        <fieldset class="page-move-position" style="display:none;">
          <legend></legend>
          <label data-position="before">
            <input type="radio" name="page-move-position" value="before">
            <span><strong>Before</strong><small>Same level, immediately above the destination</small></span>
          </label>
          <label data-position="inside">
            <input type="radio" name="page-move-position" value="inside" checked>
            <span><strong>Inside</strong><small>As the last child of the destination</small></span>
          </label>
          <label data-position="after">
            <input type="radio" name="page-move-position" value="after">
            <span><strong>After</strong><small>Same level, immediately below the destination</small></span>
          </label>
        </fieldset>
        <div class="hierarchy-modal-actions">
          <button type="button" class="button small secondary" data-cancel>Cancel</button>
          <button type="button" class="button small primary" data-move disabled>Move Page</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    const searchInput = modal.querySelector('#page-move-search');
    const results = modal.querySelector('.page-move-results');
    const moveButton = modal.querySelector('[data-move]');
    let targets = [];
    let selectedId = null;

    const close = () => {
      document.removeEventListener('keydown', modalKeydown);
      modal.remove();
    };
    const renderTargets = () => {
      const query = searchInput.value.trim().toLowerCase();
      const filteredTargets = targets.filter(target =>
        !query || `${target.label} ${target.link}`.toLowerCase().includes(query));

      results.innerHTML = '';
      filteredTargets.forEach(target => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'page-move-destination';
        button.dataset.targetId = String(target.id);
        button.dataset.root = target.isRoot ? 'true' : 'false';
        button.setAttribute('role', 'option');
        button.setAttribute('aria-selected', String(String(target.id) === selectedId));
        button.style.setProperty('--page-move-depth', target.depth);
        button.innerHTML = `
          <i class="${target.isRoot ? 'fas fa-folder' : 'fas fa-file-lines'}" aria-hidden="true"></i>
          <span class="page-move-destination-title">${this.escapeHtml(target.isRoot ? 'Root' : target.title)}</span>
          <span class="page-move-destination-path">${this.escapeHtml(target.isRoot ? 'Top level of the index' : target.label)}</span>`;
        button.addEventListener('click', () => {
          selectedId = String(target.id);
          results.querySelectorAll('.page-move-destination').forEach(item => {
            const isSelected = item === button;
            item.classList.toggle('selected', isSelected);
            item.setAttribute('aria-selected', String(isSelected));
          });
          this.setMovePositionForTarget(modal, target);
          moveButton.disabled = false;
        });
        results.appendChild(button);
      });

      modal.querySelector('.page-move-empty').style.display = filteredTargets.length ? 'none' : 'block';
    };
    const modalKeydown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(modal.querySelectorAll('button:not([disabled]), input:not([disabled])'))
        .filter(element => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    modal.addEventListener('click', event => {
      if (event.target === modal || event.target.closest('[data-cancel]')) close();
    });
    searchInput.addEventListener('input', renderTargets);
    moveButton.addEventListener('click', () => {
      if (selectedId === null) return;
      const position = modal.querySelector('[name="page-move-position"]:checked')?.value || 'inside';
      close();
      this.reorderPageWithPosition(pageId, Number(selectedId), position);
    });
    document.addEventListener('keydown', modalKeydown);
    searchInput.focus();

    try {
      await this.traverseHierarchy(null, () => {});
      targets = this.getMoveTargets(pageId);
      renderTargets();
    } catch (error) {
      console.error('[PageTreeManager] Error loading move destinations:', error);
      results.innerHTML = '<p class="page-move-status">Unable to load destinations.</p>';
    }
  }

  setMovePositionForTarget(modal, target) {
    const positionFieldset = modal.querySelector('.page-move-position');
    const legend = positionFieldset.querySelector('legend');
    positionFieldset.style.display = 'flex';
    legend.textContent = target.isRoot ? 'Place at the Root level' : `Place relative to "${target.title}"`;

    modal.querySelectorAll('[name="page-move-position"]').forEach(input => {
      const shouldDisable = target.isRoot && input.value !== 'inside';
      input.disabled = shouldDisable;
      input.closest('label').classList.toggle('disabled', shouldDisable);
      input.closest('label').style.display = shouldDisable ? 'none' : 'flex';
    });
    const insideLabel = modal.querySelector('[data-position="inside"] small');
    insideLabel.textContent = target.isRoot ? 'As the last page at the top level' : 'As the last child of the destination';
    modal.querySelector('[name="page-move-position"][value="inside"]').checked = true;
  }

  showContextMenu(x, y, items) {
    this.hideContextMenu();

    const menu = document.createElement('div');
    menu.className = 'context-menu';

    items.forEach(item => {
      const menuItem = document.createElement('div');
      menuItem.className = 'context-menu-item';
      menuItem.innerHTML = `
        <i class="fas ${item.icon}"></i>
        <span>${this.escapeHtml(item.label)}</span>
      `;
      menuItem.addEventListener('click', () => {
        item.action();
        this.hideContextMenu();
      });
      menu.appendChild(menuItem);
    });

    document.body.appendChild(menu);
    const margin = 8;
    const menuRect = menu.getBoundingClientRect();
    const maxLeft = Math.max(margin, window.innerWidth - menuRect.width - margin);
    const maxTop = Math.max(margin, window.innerHeight - menuRect.height - margin);
    menu.style.left = `${Math.min(Math.max(margin, x), maxLeft)}px`;
    menu.style.top = `${Math.min(Math.max(margin, y), maxTop)}px`;
  }

  hideContextMenu() {
    const existingMenu = document.querySelector('.context-menu');
    if (existingMenu) {
      existingMenu.remove();
    }
  }

  setupLibraryDropZone() {
    const libraryExplorer = document.getElementById('page-library-explorer');
    if (!libraryExplorer) return;

    libraryExplorer.addEventListener('dragover', (e) => {
      e.preventDefault();
      libraryExplorer.classList.add('delete-drop');
      e.dataTransfer.dropEffect = 'move';
      document.body.style.cursor = 'not-allowed';
    });

    libraryExplorer.addEventListener('dragleave', () => {
      libraryExplorer.classList.remove('delete-drop');
      document.body.style.cursor = '';
    });

    libraryExplorer.addEventListener('drop', (e) => {
      e.preventDefault();
      libraryExplorer.classList.remove('delete-drop');
      document.body.style.cursor = '';

      const draggedNode = this.getActiveDraggedNode();
      if (!draggedNode?.closest('#page-tree')) return;

      const pageId = draggedNode.dataset.pageId;
      if (pageId && pageId !== 'root') {
        this.removePageFromHierarchy(pageId);
      }

      this.handleDragEnd(e);
    });
  }

  /**
   * Reorder page (drag and drop)
   */
  reorderPage(pageId, targetPageId) {
    this.markDirty();
    const params = new FormData();
    params.append('pageId', pageId);
    params.append('targetPageId', targetPageId);
    params.append('token', globalThis.getFormToken());

    fetch('/json/pages/reorder', {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: params
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'ok') {
          this.refreshChildren(null).finally(() => this.emitHierarchyUpdated());
        } else {
          this.showError(data.error || 'Failed to reorder pages');
        }
      })
      .catch(error => {
        console.error('Error reordering pages:', error);
        this.showError('Error reordering pages: ' + error.message);
      });
  }

  /**
   * Reorder page with specific position (before/after/inside)
   */
  reorderPageWithPosition(pageId, targetPageId, position) {
    this.markDirty();
    const targetNode = document.querySelector(`.page-tree-node[data-page-id="${targetPageId}"]`);
    const targetParentId = targetNode ? targetNode.dataset.parentId : null;
    const originalParentId = this.findParentId(pageId);
    const movedPage = this.removePageFromCache(pageId).removedPage;

    if (movedPage) {
      const newParentId = position === 'inside' ? targetPageId : targetParentId;
      const referenceId = position === 'inside' ? null : targetPageId;
      this.insertPageIntoCache(movedPage, newParentId, position, referenceId);
      this.updateParentHasChildren(originalParentId);
      this.updateParentHasChildren(newParentId);
      if (newParentId) {
        this.expandedNodes.add(String(newParentId));
      }
      this.renderTree();
    }

    const originalParentKey = this.normalizeParentId(originalParentId);
    const newParentKey = this.normalizeParentId(position === 'inside' ? targetPageId : targetParentId);
    if (originalParentKey !== null) {
      this.pendingMutations.add(String(originalParentKey));
    }
    if (newParentKey !== null) {
      this.pendingMutations.add(String(newParentKey));
    }

    const params = new FormData();
    params.append('pageId', pageId);
    params.append('targetPageId', targetPageId);
    params.append('position', position); // 'before', 'after', or 'inside'
    params.append('token', globalThis.getFormToken());

    fetch('/json/pages/reorder', {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: params
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'ok') {
          const refreshes = [
            this.refreshChildren(originalParentId, { render: false }),
            this.refreshChildren(position === 'inside' ? targetPageId : targetParentId, { render: false })
          ];
          Promise.all(refreshes).finally(() => {
            this.renderTree();
            this.emitHierarchyUpdated();
          });
        } else {
          this.showError(data.error || 'Failed to reorder pages');
          this.refreshChildren(originalParentId);
        }
      })
      .catch(error => {
        console.error('Error reordering pages:', error);
        this.showError('Error reordering pages: ' + error.message);
        this.refreshChildren(originalParentId);
      })
      .finally(() => {
        if (originalParentKey !== null) {
          this.pendingMutations.delete(String(originalParentKey));
        }
        if (newParentKey !== null) {
          this.pendingMutations.delete(String(newParentKey));
        }
      });
  }

  addPageToHierarchy(pageId, parentPageId, targetPageId = null, position = null) {
    this.markDirty();
    const parentKey = this.normalizeParentId(parentPageId);
    if (parentKey !== null) {
      this.pendingMutations.add(String(parentKey));
    }

    const params = new FormData();
    params.append('pageId', pageId);
    params.append('parentPageId', parentPageId);
    if (targetPageId) {
      params.append('targetPageId', targetPageId);
      params.append('position', position || 'before');
    }
    params.append('token', globalThis.getFormToken());

    fetch('/json/pages/add-to-hierarchy', {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: params
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'ok') {
          const message = data?.data?.message ? String(data.data.message) : '';
          if (message?.toLowerCase().includes('already in hierarchy')) {
            this.showError(message);
            return;
          }
          this.refreshChildren(parentPageId).finally(() => this.emitHierarchyUpdated());
        } else {
          this.showError(data.error || 'Failed to add page to hierarchy');
        }
      })
      .catch(error => {
        console.error('Error adding page to hierarchy:', error);
        this.showError('Error adding page to hierarchy: ' + error.message);
      })
      .finally(() => {
        if (parentKey !== null) {
          this.pendingMutations.delete(String(parentKey));
        }
      });
  }

  removePageFromHierarchy(pageId) {
    this.markDirty();
    const { parentId } = this.removePageFromCache(pageId);
    if (parentId !== null && parentId !== undefined) {
      this.pendingMutations.add(String(parentId));
    }
    this.updateParentHasChildren(parentId);
    this.renderTree();

    const params = new FormData();
    params.append('pageId', pageId);
    params.append('token', globalThis.getFormToken());

    fetch('/json/pages/remove-from-hierarchy', {
      method: 'POST',
      headers: {
        'Accept': 'application/json'
      },
      body: params
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'ok') {
          this.refreshChildren(parentId).finally(() => this.emitHierarchyUpdated());
        } else {
          this.showError(data.error || 'Failed to remove page from hierarchy');
          this.refreshChildren(parentId);
        }
      })
      .catch(error => {
        console.error('Error removing page from hierarchy:', error);
        this.showError('Error removing page from hierarchy: ' + error.message);
        this.refreshChildren(parentId);
      })
      .finally(() => {
        if (parentId !== null && parentId !== undefined) {
          this.pendingMutations.delete(String(parentId));
        }
      });
  }

  /**
   * Update search results and tree visibility
   */
  updateSearch(query) {
    this.searchQuery = query;
    this.searchIndex = 0;
    this.searchResults = this.collectSearchResults(query);

    this.applySearchFilter(this.searchResults, query);

    if (this.searchResults.length > 0) {
      this.focusSearchResult(0);
      return;
    }

    this.updateSearchIndicator();
  }

  collectSearchResults(query) {
    const results = [];
    const items = document.querySelectorAll('.page-tree-item');

    items.forEach(item => {
      const node = item.closest('.page-tree-node');
      if (!node || node.dataset.pageId === 'root') return;

      const title = item.querySelector('.page-title')?.textContent.toLowerCase() || '';
      const link = item.querySelector('.page-link')?.textContent.toLowerCase() || '';

      if (!query || title.includes(query) || link.includes(query)) {
        results.push(node);
      }
    });

    return results;
  }

  applySearchFilter(results, query) {
    const nodes = document.querySelectorAll('.page-tree-node');

    if (!query) {
      nodes.forEach(node => {
        node.style.display = '';
      });
      return;
    }

    const visibleNodes = new Set();
    const rootNode = document.querySelector('#page-tree .root-node');
    if (rootNode) {
      visibleNodes.add(rootNode);
    }

    results.forEach(node => {
      visibleNodes.add(node);
      this.expandParentsForNode(node, visibleNodes);
    });

    nodes.forEach(node => {
      node.style.display = visibleNodes.has(node) ? '' : 'none';
    });
  }

  expandParentsForNode(node, visibleNodes) {
    let current = node.parentElement;
    while (current) {
      const parentNode = current.closest('.page-tree-node');
      if (!parentNode) break;

      visibleNodes.add(parentNode);
      const parentId = parentNode.dataset.pageId;
      if (parentId && parentId !== 'root') {
        this.expandedNodes.add(String(parentId));
      } else if (parentId === 'root') {
        this.expandedNodes.add('root');
      }

      const toggle = parentNode.querySelector(':scope > .page-tree-item .tree-toggle');
      if (toggle && !toggle.classList.contains('loading')) {
        toggle.classList.add('expanded');
        const icon = toggle.querySelector('i');
        if (icon) {
          icon.className = 'fa fa-chevron-down';
        }
      }

      const childrenContainer = parentNode.querySelector(':scope > .page-children');
      if (childrenContainer) {
        childrenContainer.style.display = '';
      }

      current = parentNode.parentElement;
    }
  }

  focusNextSearchResult() {
    if (!this.searchResults.length) {
      this.updateSearchIndicator();
      return;
    }

    this.searchIndex = (this.searchIndex + 1) % this.searchResults.length;
    this.focusSearchResult(this.searchIndex);
  }

  focusSearchResult(index) {
    const node = this.searchResults[index];
    if (!node) return;

    this.searchResults.forEach(result => result.classList.remove('selected'));
    node.classList.add('selected');

    node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    this.showPageDetailsFromNode(node);
    this.touchActivity();
    this.updateSearchIndicator();
  }

  updateSearchIndicator() {
    const indicator = document.getElementById('pages-search-indicator');
    if (!indicator) return;

    if (!this.searchQuery) {
      indicator.style.display = 'none';
      indicator.textContent = '';
      return;
    }

    const total = this.searchResults.length;
    const current = total ? (this.searchIndex + 1) : 0;
    indicator.textContent = `${current} of ${total}`;
    indicator.style.display = 'block';
  }

  /**
   * Show error message with dismiss button
   */
  showError(message) {
    const errorDiv = document.getElementById('pages-error');
    if (errorDiv) {
      errorDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
          <span>${this.escapeHtml(message)}</span>
          <button type="button" class="close-error-btn" aria-label="Close error" style="background: none; border: none; padding: 0; cursor: pointer; color: #721c24; font-size: 20px; line-height: 1; flex-shrink: 0;">
            ×
          </button>
        </div>
      `;
      errorDiv.style.display = 'block';
      
      // Add click handler for close button
      const closeBtn = errorDiv.querySelector('.close-error-btn');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => this.hideError());
      }
    }
  }

  /**
   * Hide error message
   */
  hideError() {
    const errorDiv = document.getElementById('pages-error');
    if (errorDiv) {
      errorDiv.style.display = 'none';
      errorDiv.innerHTML = '';
    }
  }

  /**
   * Escape HTML special characters
   */
  escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  /**
   * Refresh page tree
   */
  refresh() {
    this.expandedNodes.clear();
    this.loadedParents.clear();
    this.loadingNodes.clear();
    this.childrenCache.clear();
    this.loadPages();
  }

  showLoading() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
      loadingIndicator.style.display = 'inline-block';
    }
  }

  hideLoading() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
      loadingIndicator.style.display = 'none';
    }
  }

}
