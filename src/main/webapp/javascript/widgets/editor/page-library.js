/**
 * Page Library Manager for Visual Content Editor
 * Handles loading and rendering draggable web pages for the Pages view library
 *
 * @author matt rajkowski
 * @created 02/08/26 04:00 PM
 */

class PageLibraryManager {
  constructor(editorBridge, pageTreeManager = null, pagePropertiesManager = null) {
    this.editorBridge = editorBridge;
    this.pageTreeManager = pageTreeManager;
    this.pagePropertiesManager = pagePropertiesManager;
    this.pages = [];
    this.isLoading = false;
    this.activeFilter = 'all';
    this.hierarchyPageIds = new Set();
  }

  /**
   * Initialize the page library
   */
  init() {
    this.setupEventListeners();
    this.loadPages();
  }

  /**
   * Refresh the page library
   */
  refresh() {
    this.loadPages();
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    const container = document.getElementById('page-library-content');
    if (container) {
      container.addEventListener('click', (e) => {
        const pageBox = e.target.closest('.page-hierarchy-box');
        if (!pageBox) return;

        document.querySelectorAll('.page-hierarchy-box').forEach(el => el.classList.remove('selected'));
        pageBox.classList.add('selected');

        // Show selected page in right pane preview/properties
        this.showSelectedPagePreview(pageBox);
      });
    }

    this.setupSearchListener();
    this.setupFilterListener();

    document.addEventListener('hierarchy-tree-updated', () => {
      this.refreshHierarchyMembership();
    });
    document.addEventListener('page-properties-saved', event => this.updatePage(event.detail));
    document.addEventListener('page-deleted', event => this.removePage(event.detail));
  }

  setupFilterListener() {
    const filterToggle = document.getElementById('page-library-filter-toggle');
    if (!filterToggle) return;

    filterToggle.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-filter]');
      if (!button) return;

      const filter = button.dataset.filter;
      if (!filter || filter === this.activeFilter) return;

      this.activeFilter = filter;
      this.updateFilterButtons();
      this.applyActiveFilters();
    });

    this.updateFilterButtons();
  }

  /**
   * Set up the search input listener for filtering pages in the library
   */
  setupSearchListener() {
    const searchInput = document.getElementById('page-library-search');
    if (!searchInput) return;

    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        this.applyActiveSearch();
      }, 200);
    });

    // Set up reset button
    const resetBtn = searchInput.parentElement.querySelector('.search-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        this.applyActiveSearch();
        searchInput.focus();
      });
    }
  }

  /**
   * Show selected page in right pane preview/properties
   */
  showSelectedPagePreview(pageBox) {
    const pageId = pageBox.dataset.pageId;
    const title = pageBox.querySelector('.page-box-header span')?.textContent || 'Page';
    const link = pageBox.querySelector('.page-box-link')?.textContent || '';

    // Hide any error messages when page is selected
    this.hideError();

    // Show properties and preview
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
   * Load web pages from the server
   */
  loadPages() {
    if (this.isLoading) return;

    const container = document.getElementById('page-library-content');
    if (!container) return;

    this.isLoading = true;
    this.showLoading(container);

    fetch('/json/webPageList', {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        this.isLoading = false;
        const pages = Array.isArray(data) ? data : [];
        this.pages = pages.map(page => this.normalizePage(page)).filter(page => page.link);
        this.renderLibrary(container);
        this.refreshHierarchyMembership();
      })
      .catch(error => {
        this.isLoading = false;
        this.showError(container, 'Error loading pages: ' + error.message);
      });
  }

  normalizePage(page) {
    if (!page) {
      return { id: null, title: '', link: '', pageExists: true };
    }

    const id = page.id ?? page.pageId ?? page.webPageId ?? page.web_page_id ?? null;
    const title = page.title || page.name || page.link || 'Untitled Page';
    const link = this.resolvePageLink(page);

    return {
      id,
      title,
      link,
      pageExists: true,
      draft: Boolean(page.draft),
      redirectUrl: page.redirectUrl || '',
      hasPageXml: page.hasPageXml !== false,
      seoIncomplete: Boolean(page.seoIncomplete)
    };
  }

  resolvePageLink(page) {
    if (!page) return '';

    return page.link || page.pageLink || page.url || page.path || '';
  }

  updatePage(detail) {
    if (!detail?.page) return;

    const normalizedPage = this.normalizePage(detail.page);
    const pageId = normalizedPage.id ?? detail.id;
    const existing = this.pages.find(page =>
      String(page.id) === String(pageId) || page.link === detail.previousLink || page.link === detail.link);
    if (!existing) return;

    Object.assign(existing, normalizedPage);
    document.querySelectorAll('.page-hierarchy-box').forEach(node => {
      if (String(node.dataset.pageId) !== String(existing.id)) return;

      const title = node.querySelector('.page-box-header > span:first-child');
      const badges = node.querySelector('.page-badges');
      const link = node.querySelector('.page-box-link');
      if (title) title.textContent = existing.title;
      if (badges) badges.innerHTML = this.renderPageBadges(existing);
      if (link) link.textContent = existing.link;
    });
    this.applyActiveFilters();
  }

  removePage(detail) {
    if (!detail?.id) return;

    const pageId = String(detail.id);
    this.pages = this.pages.filter(page => String(page.id) !== pageId);
    document.querySelectorAll('.page-hierarchy-box').forEach(node => {
      if (String(node.dataset.pageId) === pageId) {
        node.closest('.page-hierarchy-node')?.remove();
      }
    });
    this.applyActiveFilters();
  }

  showLoading(container) {
    container.innerHTML = `
      <div class="page-library-status" style="text-align: center; padding: 40px; color: var(--editor-text-muted);">
        Loading pages...
      </div>
    `;
  }

  showError(container, message) {
    container.innerHTML = `
      <div class="page-library-status" style="text-align: center; padding: 40px; color: #c33;">
        ${this.escapeHtml(message)}
      </div>
    `;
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

  renderLibrary(container) {
    container.innerHTML = '';

    if (this.pages.length === 0) {
      container.innerHTML = `
        <div class="page-library-status" style="text-align: center; padding: 40px; color: var(--editor-text-muted);">
          No pages found
        </div>
      `;
      return;
    }

    const section = document.createElement('div');
    section.className = 'page-hierarchy-section';
    section.style.padding = '10px 0';

    const list = document.createElement('div');
    list.className = 'page-hierarchy-container';

    const sortedPages = [...this.pages].sort((a, b) => {
      return String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base' });
    });

    sortedPages.forEach(page => {
      const wrapper = document.createElement('div');
      wrapper.className = 'page-hierarchy-node';

      const pageEl = document.createElement('div');
      pageEl.className = 'page-hierarchy-box';
      pageEl.dataset.pageId = page.id ?? '';
      pageEl.draggable = true;
      pageEl.style.display = 'flex';
      pageEl.style.alignItems = 'center';
      pageEl.style.gap = '10px';
      pageEl.style.padding = '12px';
      pageEl.style.cursor = 'grab';

      pageEl.innerHTML = `
        <i class="fas fa-file-lines"></i>
        <div style="flex: 1;">
          <div class="page-box-header">
            <span>${this.escapeHtml(page.title)}</span>
            <span class="page-badges">${this.renderPageBadges(page)}</span>
          </div>
          <div class="page-box-link">${this.escapeHtml(page.link)}</div>
        </div>
      `;

      pageEl.addEventListener('dragstart', (e) => {
        if (e.dataTransfer.setDragImage) {
          const dragImage = this.createDragImage(page);
          e.dataTransfer.setDragImage(dragImage, 18, 18);
          setTimeout(() => dragImage.remove(), 0);
        }
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('application/x-page-data', JSON.stringify({
          id: page.id,
          title: page.title,
          link: page.link,
          draft: page.draft,
          redirectUrl: page.redirectUrl,
          hasPageXml: page.hasPageXml,
          seoIncomplete: page.seoIncomplete,
          pageExists: page.pageExists
        }));
        pageEl.classList.add('dragging');
        pageEl.style.opacity = '0.6';
      });

      pageEl.addEventListener('dragend', () => {
        pageEl.classList.remove('dragging');
        pageEl.style.opacity = '';
      });

      wrapper.appendChild(pageEl);
      list.appendChild(wrapper);
    });

    section.appendChild(list);
    container.appendChild(section);
  }

  createDragImage(page) {
    const dragImage = document.createElement('div');
    dragImage.className = 'page-library-drag-image';
    dragImage.setAttribute('aria-hidden', 'true');

    const icon = document.createElement('i');
    icon.className = 'fas fa-file-lines';

    const title = document.createElement('span');
    title.textContent = page.title;

    dragImage.append(icon, title);
    document.body.appendChild(dragImage);
    return dragImage;
  }

  renderPageBadges(page) {
    return typeof PagePropertiesManager !== 'undefined'
      ? PagePropertiesManager.renderPageBadges(page, true)
      : '';
  }

  refreshHierarchyMembership() {
    if (!this.pageTreeManager || typeof this.pageTreeManager.collectHierarchyPageIds !== 'function') {
      this.hierarchyPageIds = new Set();
      this.applyActiveFilters();
      return;
    }

    Promise.resolve(this.pageTreeManager.collectHierarchyPageIds())
      .then(pageIds => {
        this.hierarchyPageIds = pageIds instanceof Set ? pageIds : new Set(pageIds || []);
        this.applyActiveFilters();
      })
      .catch(error => {
        console.error('[PageLibraryManager] Error loading hierarchy membership:', error);
        this.hierarchyPageIds = new Set();
        this.applyActiveFilters();
      });
  }

  updateFilterButtons() {
    const buttons = document.querySelectorAll('#page-library-filter-toggle button[data-filter]');
    buttons.forEach(button => {
      button.classList.toggle('active', button.dataset.filter === this.activeFilter);
    });
  }

  applyActiveFilters() {
    const searchInput = document.getElementById('page-library-search');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const availableOnly = this.activeFilter !== 'all';
    const nodes = document.querySelectorAll('.page-hierarchy-container .page-hierarchy-node');
    let visibleCount = 0;

    nodes.forEach(node => {
      const box = node.querySelector('.page-hierarchy-box');
      const title = box?.querySelector('.page-box-header span')?.textContent.toLowerCase() || '';
      const link = box?.querySelector('.page-box-link')?.textContent.toLowerCase() || '';
      const pageId = box?.dataset.pageId || '';
      const matchesSearch = !query || title.includes(query) || link.includes(query);
      const isInHierarchy = pageId ? this.hierarchyPageIds.has(String(pageId)) : false;
      const matchesFilter = !availableOnly || !isInHierarchy;
      const isVisible = matchesSearch && matchesFilter;

      node.style.display = isVisible ? '' : 'none';
      if (isVisible) {
        visibleCount += 1;
      }
    });

    this.updateEmptyState(visibleCount, query);
    this.toggleResetButton(query);
  }

  updateEmptyState(visibleCount, query) {
    const container = document.getElementById('page-library-content');
    if (!container) return;

    let emptyState = container.querySelector('.page-library-empty-state');
    if (!emptyState) {
      emptyState = document.createElement('div');
      emptyState.className = 'page-library-status page-library-empty-state';
      emptyState.style.textAlign = 'center';
      emptyState.style.padding = '40px';
      emptyState.style.color = 'var(--editor-text-muted)';
      container.appendChild(emptyState);
    }

    if (visibleCount > 0 || this.pages.length === 0) {
      emptyState.style.display = 'none';
      emptyState.textContent = '';
      return;
    }

    if (query) {
      emptyState.textContent = 'No pages match the current filters';
    } else {
      emptyState.textContent = this.activeFilter === 'all'
        ? 'No pages match the current search'
        : 'All pages are already in the hierarchy';
    }
    emptyState.style.display = 'block';
  }

  toggleResetButton(query) {
    const searchInput = document.getElementById('page-library-search');
    if (!searchInput) return;

    const resetBtn = searchInput.parentElement.querySelector('.search-reset-btn');
    if (resetBtn) {
      resetBtn.style.display = query ? 'flex' : 'none';
    }
  }

  applyActiveSearch() {
    this.applyActiveFilters();
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
