/**
 * Visual Hierarchy Editor Module
 * Handles hierarchy-focused views: page tree list, page library, and preview/properties integration.
 *
 * @author matt rajkowski
 * @created 06/15/26 04:00 PM
 */

class VisualHierarchyEditor {
  constructor(editorBridge, pageTreeManager, pageLibraryManager, navigationTreeManager) {
    this.editorBridge = editorBridge;
    this.pageTreeManager = pageTreeManager;
    this.pageLibraryManager = pageLibraryManager;
    this.navigationTreeManager = navigationTreeManager;
    this.pagesReady = false;
    this.libraryReady = false;
    this.mode = 'index';
  }

  activate(mode = this.mode) {
    this.mode = mode;
    this.ensurePagesReady();
    this.ensurePageLibraryReady();
    this.showMode(mode);
  }

  ensurePagesReady() {
    if (!this.pagesReady) {
      this.pageTreeManager.init();
      this.pagesReady = true;
    }
  }


  ensurePageLibraryReady() {
    if (!this.libraryReady) {
      this.pageLibraryManager.init();
      this.libraryReady = true;
      return;
    }

    this.pageLibraryManager.refresh();
  }

  showMode(mode) {
    const isNavigation = mode === 'navigation';
    document.getElementById('index-explorer')?.classList.toggle('active', !isNavigation);
    document.getElementById('navigation-explorer')?.classList.toggle('active', isNavigation);
    document.querySelectorAll('#hierarchy-mode-toggle button[data-mode]').forEach(button => {
      button.classList.toggle('active', button.dataset.mode === mode);
    });

    const icon = document.getElementById('middle-panel-icon');
    const title = document.getElementById('middle-panel-title-text');
    if (icon) icon.className = `fas ${isNavigation ? 'fa-bars' : 'fa-folder-tree'}`;
    if (title) title.textContent = isNavigation ? 'Menu' : 'Index';

    const navigationPreview = document.getElementById('navigation-horizontal-preview');
    const iframeContainer = document.getElementById('preview-iframe-container');
    if (navigationPreview) navigationPreview.style.display = isNavigation ? 'block' : 'none';
    if (iframeContainer) iframeContainer.style.display = isNavigation ? 'none' : 'block';

    if (isNavigation) {
      this.navigationTreeManager.activate();
      document.querySelectorAll('.right-panel-tabs-nav a').forEach(link =>
        link.classList.toggle('active', link.dataset.tab === 'preview'));
      document.querySelectorAll('.right-panel-tab-content').forEach(tab =>
        tab.classList.toggle('active', tab.dataset.tab === 'preview'));
    }
  }
}