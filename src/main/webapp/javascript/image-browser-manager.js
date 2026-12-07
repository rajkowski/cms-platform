/**
 * Image Browser Manager
 * Handles loading, displaying, searching, and paging images in the editor image browser
 * 
 * @author github copilot
 * @created 2/14/26
 */

window.ImageBrowserManager = window.ImageBrowserManager || class ImageBrowserManager {
  constructor(config) {
    this.config = config;
    this.currentPage = 1;
    this.pageSize = 20;
    this.totalImages = 0;
    this.searchTerm = '';
    this.images = [];
    this.loading = false;
    this.hasMore = true;
    this.lazyLoadObserver = null;
    this.stockPhotoMode = false;
    this.stockPhotoQuery = '';
    this.stockPhotoPage = 1;
    this.stockPhotoTotalPages = 0;
  }

  /**
   * Initialize the image browser
   */
  init() {
    console.log('Initializing Image Browser Manager...');
    this.setupEventListeners();
    this.setupLazyLoading();
    this.loadImages();
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Search input with debouncing
    const searchInput = document.getElementById('image-search');
    if (searchInput) {
      searchInput.addEventListener('input', this.debounce((e) => {
        if (this.stockPhotoMode) {
          this.stockPhotoQuery = e.target.value.trim();
          this.searchStockPhotos(1);
        } else {
          this.searchTerm = e.target.value.trim();
          this.currentPage = 1;
          this.images = [];
          this.hasMore = true;
          this.loadImages();
        }
      }, 300));
    }

    // Clear search button
    const clearSearchBtn = document.getElementById('clear-search-btn');
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        document.getElementById('image-search').value = '';
        if (this.stockPhotoMode) {
          this.stockPhotoQuery = '';
          this.showStockPhotoStatus('Enter a search term to browse Unsplash photos.');
          this.renderStockPhotos([]);
        } else {
          this.searchTerm = '';
          this.currentPage = 1;
          this.images = [];
          this.hasMore = true;
          this.loadImages();
        }
      });
    }

    const stockPhotoButton = document.getElementById('stock-photo-browse-btn');
    if (stockPhotoButton) {
      stockPhotoButton.addEventListener('click', () => this.toggleStockPhotoMode());
    }

    const imageGrid = document.getElementById('image-grid-container');
    if (imageGrid) {
      imageGrid.addEventListener('click', (event) => {
        const importButton = event.target.closest('[data-stock-photo-import]');
        if (importButton) {
          this.importStockPhoto(importButton.dataset.stockPhotoImport, importButton);
        }
      });
    }
  }

  /**
   * Setup lazy loading with Intersection Observer
   */
  setupLazyLoading() {
    const container = document.getElementById('image-grid-container');
    if (!container) return;

    // Create a sentinel element for lazy loading trigger
    const sentinel = document.createElement('div');
    sentinel.id = 'lazy-load-sentinel';
    sentinel.style.height = '1px';
    sentinel.style.clear = 'both';
    container.appendChild(sentinel);

    // Create Intersection Observer
    this.lazyLoadObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !this.loading && this.hasMore) {
            console.log('Lazy loading more images...');
            this.loadMoreImages();
          }
        });
      },
      {
        root: null,
        rootMargin: '100px',
        threshold: 0.1
      }
    );

    // Start observing the sentinel
    this.lazyLoadObserver.observe(sentinel);
  }

  /**
   * Load images from the server
   */
  async loadImages(append = false) {
    if (this.stockPhotoMode) return;
    if (this.loading) return;

    this.loading = true;
    if (!append) {
      this.showLoadingState();
    }

    try {
      const params = new URLSearchParams({
        page: this.currentPage,
        limit: this.pageSize
      });

      if (this.searchTerm) {
        params.append('search', this.searchTerm);
      }

      const response = await fetch(`${this.config.apiBaseUrl}/imageLibrary?${params}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Loaded images:', data);

      if (append) {
        this.images = [...this.images, ...(data.images || [])];
      } else {
        this.images = data.images || [];
      }
      this.totalImages = data.total || 0;

      // Check if there are more images to load
      this.hasMore = this.images.length < this.totalImages;

      this.updateImageCount();
      this.renderImages(append);

    } catch (error) {
      console.error('Error loading images:', error);
      this.showErrorState('Failed to load images. Please try again.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Load more images for lazy loading
   */
  async loadMoreImages() {
    if (this.stockPhotoMode) return;
    if (!this.hasMore || this.loading) return;

    this.currentPage++;
    await this.loadImages(true);
  }

  /**
   * Update the image count display
   */
  updateImageCount() {
    const countDisplay = document.getElementById('image-count');
    if (countDisplay) {
      if (this.searchTerm) {
        countDisplay.textContent = `Found ${this.totalImages} image${this.totalImages !== 1 ? 's' : ''}`;
      } else {
        countDisplay.textContent = `${this.totalImages} image${this.totalImages !== 1 ? 's' : ''}`;
      }
    }
  }

  /**
   * Show loading state
   */
  showLoadingState() {
    const container = document.getElementById('image-grid-container');
    if (container) {
      container.innerHTML = `
        <div class="loading-message" style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #999;">
          <p>Loading images...</p>
        </div>
      `;
    }
  }

  /**
   * Show error state
   */
  showErrorState(message) {
    const container = document.getElementById('image-grid-container');
    if (container) {
      container.innerHTML = `
        <div class="error-message" style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #999;">
          <p>${this.escapeHtml(message)}</p>
        </div>
      `;
    }
  }

  /**
   * Render images in the grid
   */
  renderImages(append = false) {
    const container = document.getElementById('image-grid-container');
    if (!container) return;

    if (this.images.length === 0 && !append) {
      this.showEmptyState();
      return;
    }

    // Get sentinel element BEFORE clearing (if it exists)
    let sentinel = document.getElementById('lazy-load-sentinel');
    
    if (!append) {
      // If we're not appending, preserve the sentinel before clearing
      if (sentinel && sentinel.parentNode === container) {
        sentinel.remove();
      }
      container.innerHTML = '';
    } else {
      // If appending, just remove sentinel temporarily to re-add at the end
      if (sentinel && sentinel.parentNode === container) {
        sentinel.remove();
      }
    }

    const startIndex = append ? (this.currentPage - 1) * this.pageSize : 0;
    const imagesToRender = append ? this.images.slice(startIndex) : this.images;

    imagesToRender.forEach(image => {
      const imageItem = this.createImageGridItem(image);
      container.appendChild(imageItem);
    });

    // Re-append or recreate sentinel for lazy loading
    if (!sentinel) {
      // Recreate sentinel if it was lost
      sentinel = document.createElement('div');
      sentinel.id = 'lazy-load-sentinel';
      sentinel.style.height = '1px';
      sentinel.style.clear = 'both';
      // Re-observe the new sentinel
      if (this.lazyLoadObserver) {
        this.lazyLoadObserver.observe(sentinel);
      }
    }
    container.appendChild(sentinel);
  }

  /**
   * Show empty state when no images found
   */
  showEmptyState() {
    const container = document.getElementById('image-grid-container');
    if (container) {
      if (this.searchTerm) {
        container.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #999;">
            <p>No images found matching "${this.escapeHtml(this.searchTerm)}"</p>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #999;">
            <p>No images were found.</p>
          </div>
        `;
      }
    }
  }

  /**
   * Create an image grid item element
   */
  createImageGridItem(image) {
    const cell = document.createElement('div');
    cell.className = 'cell card';

    const browserDiv = document.createElement('div');
    browserDiv.className = 'image-browser';

    const img = document.createElement('img');
    const imageSrc = `${this.config.contextPath}${image.url}`;
    img.src = imageSrc;
    img.dataset.src = imageSrc;
    img.alt = image.filename;
    img.loading = 'lazy';

    browserDiv.appendChild(img);
    browserDiv.onclick = () => this.selectImage(imageSrc);
    
    cell.appendChild(browserDiv);

    const cardSection = document.createElement('div');
    cardSection.className = 'card-section';

    const infoDiv = document.createElement('div');
    
    const filenameSmall = document.createElement('small');
    filenameSmall.textContent = image.filename;
    infoDiv.appendChild(filenameSmall);
    infoDiv.appendChild(document.createElement('br'));

    const dimensionsSmall = document.createElement('small');
    dimensionsSmall.style.color = '#999999';
    dimensionsSmall.textContent = `${image.width}x${image.height}`;
    infoDiv.appendChild(dimensionsSmall);
    infoDiv.appendChild(document.createTextNode(' '));

    const sizeSmall = document.createElement('small');
    sizeSmall.style.color = '#999999';
    sizeSmall.textContent = this.formatFileSize(image.fileLength);
    infoDiv.appendChild(sizeSmall);

    cardSection.appendChild(infoDiv);
    cell.appendChild(cardSection);

    return cell;
  }

  /**
   * Switch between the local library and Unsplash.
   */
  toggleStockPhotoMode() {
    this.stockPhotoMode = !this.stockPhotoMode;
    const searchInput = document.getElementById('image-search');
    const stockPhotoButton = document.getElementById('stock-photo-browse-btn');
    if (searchInput) {
      searchInput.value = this.stockPhotoMode ? this.stockPhotoQuery : this.searchTerm;
      searchInput.placeholder = this.stockPhotoMode ? 'Search Unsplash photos...' : 'Search images by filename...';
      searchInput.focus();
    }
    if (stockPhotoButton) {
      stockPhotoButton.textContent = this.stockPhotoMode ? 'Image Library' : 'Unsplash';
    }
    if (this.stockPhotoMode) {
      this.showStockPhotoStatus('Enter a search term to browse Unsplash photos.');
      this.renderStockPhotos([]);
    } else {
      this.currentPage = 1;
      this.images = [];
      this.hasMore = true;
      this.loadImages();
    }
  }

  /**
   * Search Unsplash for photos.
   */
  async searchStockPhotos(page = 1) {
    if (!this.stockPhotoMode || !this.stockPhotoQuery) {
      return;
    }
    this.loading = true;
    this.showStockPhotoStatus('Searching Unsplash...');
    this.renderStockPhotos([]);
    try {
      const params = new URLSearchParams({
        query: this.stockPhotoQuery,
        page: String(page),
        perPage: '20'
      });
      const response = await fetch(`${this.config.apiBaseUrl}/unsplash?${params}`, {
        method: 'GET',
        credentials: 'same-origin'
      });
      const result = await response.json();
      if (!response.ok || result.error) {
        throw new Error(result.error || 'Unsplash search failed');
      }
      this.stockPhotoPage = result.page || 1;
      this.stockPhotoTotalPages = result.totalPages || 0;
      this.renderStockPhotos(result.photos || []);
      if (!result.photos || result.photos.length === 0) {
        this.showStockPhotoStatus('No photos found. Try a different search term.');
      } else {
        this.showStockPhotoStatus(
          `${Number(result.total || result.photos.length).toLocaleString()} photos found. Select Import to add one to the image library.`
        );
      }
    } catch (error) {
      console.error('Error searching Unsplash:', error);
      this.showStockPhotoStatus(error.message || 'Unsplash search failed.');
    } finally {
      this.loading = false;
    }
  }

  /**
   * Render Unsplash results in the existing browser grid.
   */
  renderStockPhotos(photos) {
    const container = document.getElementById('image-grid-container');
    if (!container) return;
    container.innerHTML = '';

    photos.forEach((photo) => {
      const cell = document.createElement('div');
      cell.className = 'cell card';

      const browserDiv = document.createElement('div');
      browserDiv.className = 'image-browser';
      const image = document.createElement('img');
      image.src = photo.thumbnailUrl || photo.previewUrl;
      image.alt = photo.altDescription || photo.description || 'Unsplash photo';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      browserDiv.appendChild(image);
      cell.appendChild(browserDiv);

      const cardSection = document.createElement('div');
      cardSection.className = 'card-section';
      const attribution = document.createElement('div');
      attribution.className = 'stock-photo-attribution';
      attribution.append('Photo by ');
      if (photo.photographerUrl) {
        const photographerLink = document.createElement('a');
        photographerLink.href = photo.photographerUrl;
        photographerLink.target = '_blank';
        photographerLink.rel = 'noopener noreferrer';
        photographerLink.textContent = photo.photographer || photo.photographerUsername || 'Unsplash contributor';
        attribution.appendChild(photographerLink);
      } else {
        attribution.append(photo.photographer || 'Unsplash contributor');
      }
      attribution.append(' on ');
      if (photo.photoUrl) {
        const photoLink = document.createElement('a');
        photoLink.href = photo.photoUrl;
        photoLink.target = '_blank';
        photoLink.rel = 'noopener noreferrer';
        photoLink.textContent = 'Unsplash';
        attribution.appendChild(photoLink);
      } else {
        attribution.append('Unsplash');
      }
      cardSection.appendChild(attribution);

      const importButton = document.createElement('button');
      importButton.type = 'button';
      importButton.className = 'stock-photo-import';
      importButton.dataset.stockPhotoImport = photo.id;
      importButton.textContent = 'Import';
      cardSection.appendChild(importButton);
      cell.appendChild(cardSection);
      container.appendChild(cell);
    });
  }

  /**
   * Import a selected Unsplash photo and return its library URL.
   */
  async importStockPhoto(photoId, button) {
    const originalText = button ? button.textContent : '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Importing...';
    }
    try {
      const formData = new FormData();
      formData.append('token', this.config.token);
      formData.append('photoId', photoId);
      const response = await fetch(`${this.config.apiBaseUrl}/unsplash`, {
        method: 'POST',
        credentials: 'same-origin',
        body: formData
      });
      const result = await response.json();
      if (!response.ok || !result.success || result.error) {
        throw new Error(result.error || 'Photo import failed');
      }
      if (result.image && result.image.url) {
        this.selectImage(`${this.config.contextPath}${result.image.url}`);
      }
    } catch (error) {
      console.error('Error importing Unsplash photo:', error);
      this.showStockPhotoStatus(error.message || 'Photo import failed.');
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = originalText;
      }
    }
  }

  /**
   * Display status text above Unsplash search results.
   */
  showStockPhotoStatus(message) {
    const grid = document.getElementById('image-grid-container');
    const count = document.getElementById('image-count');
    if (count) {
      count.textContent = message;
    }
    if (grid && !grid.children.length) {
      grid.innerHTML = '';
      const status = document.createElement('div');
      status.className = 'stock-photo-status';
      status.textContent = message;
      grid.appendChild(status);
    }
  }

  /**
   * Select an image and return it to the editor
   */
  selectImage(imageUrl) {
    if (typeof window.mySubmit === 'function') {
      window.mySubmit(imageUrl);
    }
  }

  /**
   * Format file size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 10) / 10 + ' ' + sizes[i];
  }

  /**
   * Debounce function for search input
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};
