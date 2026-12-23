/**
 * Viewport Manager
 * Manages viewport modes (small, medium, large) and column sizing for different breakpoints
 * 
 * @author matt rajkowski
 * @created 1/4/26 12:00 PM
 */

class ViewportManager {
  constructor(editor) {
    this.editor = editor;
    this.currentViewport = 'medium'; // Default to medium viewport
    this.viewports = {
      small: { name: 'Small', icon: 'fa-mobile-alt', maxWidth: '600px' },
      medium: { name: 'Medium', icon: 'fa-tablet-alt', maxWidth: '64em' },
      large: { name: 'Large', icon: 'fa-desktop', maxWidth: '74em' }
    };
    
    // DOM elements
    this.canvas = null;
    this.viewportButtons = {};
    this.previewFitToWidth = true;
    this.previewFitButton = null;
    this.previewResizeObserver = null;
    this.previewResizeFrame = null;
    this.previewOverlayRedrawFrame = null;
    this.previewSettleFrame = null;
  }

  /**
   * Initialize the viewport manager
   */
  init() {
    this.canvas = document.getElementById('editor-canvas');
    this.createViewportControls();
    this.setupPreviewFitControl();
    this.setupPreviewResizeHandling();
    this.applyViewportStyles();
    console.log('Viewport Manager initialized');
  }

  /**
   * Set up the preview size toggle in the editor title bar.
   */
  setupPreviewFitControl() {
    this.previewFitButton = document.getElementById('toggle-preview-fit');
    if (!this.previewFitButton) {
      return;
    }

    this.previewFitButton.addEventListener('click', () => {
      this.previewFitToWidth = !this.previewFitToWidth;
      this.applyPreviewViewportStyles();
      this.updatePreviewFitControl();

      if (window.previewHoverManager && typeof window.previewHoverManager.redrawLockedOutline === 'function') {
        setTimeout(() => window.previewHoverManager.redrawLockedOutline(), 350);
      }
    });
    this.updatePreviewFitControl();
  }

  /**
   * Reflect whether the preview is fitted to its available width.
   */
  updatePreviewFitControl() {
    if (!this.previewFitButton) {
      return;
    }

    const title = this.previewFitToWidth ? 'Return Preview to Actual Size' : 'Fit Preview to Width';
    this.previewFitButton.setAttribute('aria-pressed', String(this.previewFitToWidth));
    this.previewFitButton.setAttribute('aria-label', title);
    this.previewFitButton.title = title;
    this.previewFitButton.innerHTML = `<i class="fas ${this.previewFitToWidth ? 'fa-compress' : 'fa-expand'}" aria-hidden="true"></i>`;
  }

  /**
   * Refit the preview when its available area changes.
   */
  setupPreviewResizeHandling() {
    const previewContainer = document.getElementById('preview-container');
    if (!previewContainer) {
      return;
    }

    const scheduleFit = () => {
      if (this.previewResizeFrame) {
        cancelAnimationFrame(this.previewResizeFrame);
      }
      this.previewResizeFrame = requestAnimationFrame(() => {
        this.previewResizeFrame = null;
        this.applyPreviewViewportStyles();
      });
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.previewResizeObserver = new ResizeObserver(scheduleFit);
      this.previewResizeObserver.observe(previewContainer);
    } else {
      window.addEventListener('resize', scheduleFit);
    }
  }

  /**
   * Recalculate preview geometry after a layout change before revealing it.
   */
  settlePreviewLayout() {
    if (this.previewSettleFrame) {
      cancelAnimationFrame(this.previewSettleFrame);
    }

    const previewContainer = document.getElementById('preview-container');
    previewContainer?.classList.add('preview-initializing');

    this.previewSettleFrame = requestAnimationFrame(() => {
      this.previewSettleFrame = null;
      this.applyPreviewViewportStyles();
      if (previewContainer) {
        previewContainer.getBoundingClientRect();
        previewContainer.classList.remove('preview-initializing');
      }
    });
  }

  /**
   * Create viewport toggle controls in the toolbar
   */
  createViewportControls() {
    const toolbar = document.getElementById('editor-toolbar');
    const middleSection = toolbar.querySelector('.toolbar-section.center');
    
    if (!middleSection) {
      console.error('Center toolbar section not found');
      return;
    }

    // Create viewport controls container
    const viewportControls = document.createElement('div');
    viewportControls.className = 'viewport-controls';
    viewportControls.style.cssText = `
      display: flex;
      align-items: center;
    `;

    // Create viewport buttons
    Object.keys(this.viewports).forEach(viewportKey => {
      const viewport = this.viewports[viewportKey];
      const button = document.createElement('button');
      // if the button is the first or last, add left/right class for rounded corners
      if (viewportKey === 'small') {
        button.className = `button tiny no-gap left viewport-btn ${viewportKey === this.currentViewport ? 'active' : 'secondary'}`;
      } else if (viewportKey === 'large') {
        button.className = `button tiny no-gap right viewport-btn ${viewportKey === this.currentViewport ? 'active' : 'secondary'}`;
      } else {
        button.className = `button tiny no-gap viewport-btn ${viewportKey === this.currentViewport ? 'active' : 'secondary'}`;
      }
      button.setAttribute('data-viewport', viewportKey);
      button.setAttribute('aria-pressed', String(viewportKey === this.currentViewport));
      button.innerHTML = `<i class="fas ${viewport.icon}"></i> ${viewport.name}`;
      button.title = `Switch to ${viewport.name} viewport`;
      
      button.addEventListener('click', () => this.switchViewport(viewportKey));
      
      this.viewportButtons[viewportKey] = button;
      viewportControls.appendChild(button);
    });

    // Add viewport controls to the middle section
    middleSection.appendChild(viewportControls);
  }

  /**
   * Switch to a different viewport
   */
  switchViewport(viewportKey) {
    if (!this.viewports[viewportKey] || viewportKey === this.currentViewport) {
      return;
    }

    console.log(`Switching viewport from ${this.currentViewport} to ${viewportKey}`);
    
    const previousViewport = this.currentViewport;
    this.currentViewport = viewportKey;

    // Update button states
    Object.keys(this.viewportButtons).forEach(key => {
      const button = this.viewportButtons[key];
      if (key === viewportKey) {
        button.classList.remove('secondary');
        button.classList.add('active');
        button.setAttribute('aria-pressed', 'true');
      } else {
        button.classList.remove('active');
        button.classList.add('secondary');
        button.setAttribute('aria-pressed', 'false');
      }
    });

    // Apply viewport styles
    this.applyViewportStyles();

    // Trigger viewport change event
    const event = new CustomEvent('viewportChanged', {
      detail: { 
        previous: previousViewport, 
        current: viewportKey,
        viewport: this.viewports[viewportKey]
      }
    });
    document.dispatchEvent(event);

    console.log(`Viewport switched to ${viewportKey}`);
  }

  /**
   * Apply viewport-specific styles to the canvas and preview
   */
  applyViewportStyles() {
    if (!this.canvas) return;

    // Remove existing viewport classes
    this.canvas.classList.remove('viewport-small', 'viewport-medium', 'viewport-large');
    
    // Add current viewport class
    this.canvas.classList.add(`viewport-${this.currentViewport}`);
    
    // Apply max-width constraint to simulate viewport
    this.canvas.style.maxWidth = this.viewports[this.currentViewport].maxWidth;
    this.canvas.style.margin = '0 auto';

    // Also apply viewport styles to preview container and iframe
    this.applyPreviewViewportStyles();

    console.log(`Applied viewport styles for ${this.currentViewport}`);
  }

  /**
   * Apply viewport styles to preview iframe
   */
  applyPreviewViewportStyles() {
    const previewContainer = document.getElementById('preview-container');
    const previewIframe = document.getElementById('preview-iframe');
    
    if (!previewContainer || !previewIframe) return;

    // Remove existing viewport classes from preview
    previewContainer.classList.remove('viewport-small', 'viewport-medium', 'viewport-large');
    
    // Add current viewport class to preview
    previewContainer.classList.add(`viewport-${this.currentViewport}`);
    previewContainer.classList.toggle('fit-to-width', this.previewFitToWidth);

    if (this.previewFitToWidth) {
      const viewport = this.viewports[this.currentViewport];
      const iframeHost = previewIframe.parentElement;

      previewContainer.style.maxWidth = 'none';
      previewContainer.style.margin = '20px auto';
      previewIframe.style.position = 'absolute';
      previewIframe.style.top = '0';
      previewIframe.style.left = '0';
      previewIframe.style.width = viewport.maxWidth;
      previewIframe.style.maxWidth = viewport.maxWidth;
      previewIframe.style.transformOrigin = 'top left';

      const hostRect = iframeHost ? iframeHost.getBoundingClientRect() : null;
      const containerRect = previewContainer.getBoundingClientRect();
      const availableWidth = hostRect ? hostRect.width : containerRect.width;
      const availableHeight = hostRect ? hostRect.height : containerRect.height;
      const viewportWidth = previewIframe.clientWidth;
      const scale = viewportWidth > 0 && availableWidth > 0
        ? Math.min(1, availableWidth / viewportWidth)
        : 1;

      previewIframe.style.height = availableHeight > 0
        ? `${availableHeight / scale}px`
        : '100%';
      previewIframe.style.left = `${Math.max(0, (availableWidth - (viewportWidth * scale)) / 2)}px`;
      previewIframe.style.transform = `scale(${scale})`;
      previewIframe.dataset.previewScale = String(scale);
      this.schedulePreviewOverlayRedraw();
      console.log(`Applied fit-to-width preview styles for ${this.currentViewport} at ${scale.toFixed(3)} scale`);
      return;
    }

    previewIframe.style.position = '';
    previewIframe.style.top = '';
    previewIframe.style.left = '';
    previewIframe.style.height = '';
    previewIframe.style.transformOrigin = '';
    previewIframe.style.transform = '';
    delete previewIframe.dataset.previewScale;

    // Apply same max-width constraints to preview
    if (this.currentViewport === 'small') {
      previewContainer.style.maxWidth = this.viewports.small.maxWidth;
      previewContainer.style.margin = '0 auto';
      previewIframe.style.width = '100%';
      previewIframe.style.maxWidth = this.viewports.small.maxWidth;
    } else if (this.currentViewport === 'medium') {
      previewContainer.style.maxWidth = this.viewports.medium.maxWidth;
      previewContainer.style.margin = '0 auto';
      previewIframe.style.width = '64em';
      previewIframe.style.maxWidth = this.viewports.medium.maxWidth;
    } else {
      previewContainer.style.maxWidth = this.viewports.large.maxWidth;
      previewContainer.style.margin = '0 auto';
      previewIframe.style.width = '74em';
      previewIframe.style.maxWidth = this.viewports.large.maxWidth;
    }

    this.schedulePreviewOverlayRedraw();
    console.log(`Applied preview viewport styles for ${this.currentViewport}`);
  }

  /**
   * Keep preview selection overlays aligned after iframe sizing or scaling.
   */
  schedulePreviewOverlayRedraw() {
    if (this.previewOverlayRedrawFrame) {
      cancelAnimationFrame(this.previewOverlayRedrawFrame);
    }

    this.previewOverlayRedrawFrame = requestAnimationFrame(() => {
      this.previewOverlayRedrawFrame = null;
      if (window.previewHoverManager && typeof window.previewHoverManager.redrawLockedOutline === 'function') {
        window.previewHoverManager.redrawLockedOutline();
      }
    });
  }

  /**
   * Get the current viewport
   */
  getCurrentViewport() {
    return this.currentViewport;
  }

  /**
   * Get viewport configuration
   */
  getViewportConfig(viewportKey = null) {
    return viewportKey ? this.viewports[viewportKey] : this.viewports[this.currentViewport];
  }

  /**
   * Update column classes based on current viewport when resizing
   */
  updateColumnForViewport(rowId, columnId, newSize) {
    const layoutManager = this.editor.getLayoutManager();
    const row = layoutManager.getRow(rowId);
    if (!row) return false;

    const column = row.columns.find(c => c.id === columnId);
    if (!column) return false;

    // Parse existing classes
    const classes = column.cssClass.split(' ').filter(c => c.trim());
    const sizePrefix = this.currentViewport + '-';
    
    // Remove existing size class for current viewport
    const filteredClasses = classes.filter(c => !c.startsWith(sizePrefix));
    
    // Add new size class for current viewport
    filteredClasses.push(`${sizePrefix}${newSize}`);
    
    // Update column class
    column.cssClass = filteredClasses.join(' ');
    
    console.log(`Updated column ${columnId} for ${this.currentViewport} viewport: ${column.cssClass}`);
    return true;
  }

  /**
   * Get column size for current viewport, respecting Foundation inheritance
   */
  getColumnSize(column) {
    const classes = column.cssClass.split(' ');
    const currentViewport = this.currentViewport;
    
    // Look for current viewport size first
    const currentSizeClass = classes.find(c => c.startsWith(currentViewport + '-'));
    if (currentSizeClass) {
      const match = currentSizeClass.match(/(\w+)-(\d+)/);
      return match ? parseInt(match[2], 10) : 12;
    }
    
    // Follow Foundation inheritance pattern
    if (currentViewport === 'large') {
      // Large inherits from medium, then small
      const mediumClass = classes.find(c => c.startsWith('medium-'));
      if (mediumClass) {
        const match = mediumClass.match(/medium-(\d+)/);
        return match ? parseInt(match[1], 10) : 12;
      }
    }
    
    if (currentViewport === 'medium' || currentViewport === 'large') {
      // Medium and large (if no medium) inherit from small
      const smallClass = classes.find(c => c.startsWith('small-'));
      if (smallClass) {
        const match = smallClass.match(/small-(\d+)/);
        return match ? parseInt(match[1], 10) : 12;
      }
    }
    
    return 12; // Default fallback
  }

  /**
   * Don't automatically add viewport classes - let Foundation handle inheritance
   */
  ensureViewportClasses(column, baseSize = null) {
    // Foundation CSS handles inheritance automatically
    // Only add viewport classes when they're explicitly different
    return false; // No modification needed
  }
}