/**
 * Image Viewer Manager for Visual Image Editor
 * Handles displaying and editing images in the center pane
 * 
 * @author matt rajkowski
 * @created 1/21/26 9:50 PM
 */

class ImageViewerManager {
  constructor(editor) {
    this.editor = editor;
    this.currentImage = null;
    this.canvas = null;
    this.ctx = null;
    this.savedOriginalImageData = null; // Original from file, never modified
    this.originalImageData = null; // Working original, updated after crop
    this.currentImageElement = null;
    this.savedOriginalImageElement = null;
    this.transformations = {
      rotation: 0,
      flipHorizontal: false,
      flipVertical: false,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      levels: {
        inputBlack: 0,
        inputWhite: 255,
        gamma: 1.0,
        outputBlack: 0,
        outputWhite: 255
      },
      cropData: null
    };
    this.selectionRect = null;
    this.isDragging = false;
    this.dragStart = null;
    this.dragOrigin = null;
    this.dragMode = null;
    this.resizeHandle = null;
    this.HANDLE_SIZE = 12;
    this.cropMode = false;
    this.cropSession = null;
    this.cropBaseRotation = 0;
    this.cropAspectRatio = null;
    this.cropOverlay = 'thirds';
    this.zoomLevel = 1;  // Track current zoom level
    this.imageScaleX = 1;  // Scale for fitting image in container
    this.imageScaleY = 1;
    this.canvasContainer = null;  // Reference to canvas container for zoom
    this.focalPointMode = false;
    this.focalPointX = 50;
    this.focalPointY = 50;
    this.hasCustomFocalPoint = false;
  }

  /**
   * Initialize the image viewer
   */
  init() {
    console.log('Initializing Image Viewer Manager...');
    this.moveOperationPanels();
    this.canvas = document.getElementById('image-canvas');
    this.canvasContainer = document.getElementById('image-canvas-container');
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d');
    }
    this.setupEventListeners();
  }

  moveOperationPanels() {
    const propertiesPanel = document.getElementById('image-properties-panel');
    if (!propertiesPanel) {
      return;
    }

    ['adjustments-panel', 'crop-panel', 'scale-down-panel'].forEach(id => {
      const panel = document.getElementById(id);
      if (panel) {
        propertiesPanel.appendChild(panel);
      }
    });
  }

  openOperationPanel(panelId, buttonId) {
    const propertiesPanel = document.getElementById('image-properties-panel');
    const defaultPanel = document.getElementById('properties-panel-default');
    if (!propertiesPanel || !defaultPanel) {
      return;
    }

    ['adjustments-panel', 'crop-panel', 'scale-down-panel'].forEach(id => {
      const panel = document.getElementById(id);
      if (panel) {
        panel.style.display = id === panelId ? 'block' : 'none';
      }
    });
    defaultPanel.style.display = 'none';
    propertiesPanel.classList.add('operation-active');

    ['adjustments-btn', 'crop-selection-btn', 'scale-down-btn'].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        const isActive = id === buttonId;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      }
    });
    requestAnimationFrame(() => this.updateCanvasScale());
  }

  closeOperationPanel(panelId) {
    const panel = document.getElementById(panelId);
    if (panel) {
      panel.style.display = 'none';
    }
    const defaultPanel = document.getElementById('properties-panel-default');
    if (defaultPanel) {
      defaultPanel.style.display = 'flex';
    }
    const propertiesPanel = document.getElementById('image-properties-panel');
    if (propertiesPanel) {
      propertiesPanel.classList.remove('operation-active');
    }

    ['adjustments-btn', 'crop-selection-btn', 'scale-down-btn'].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        button.classList.remove('active');
        button.setAttribute('aria-pressed', 'false');
      }
    });
    requestAnimationFrame(() => this.updateCanvasScale());
  }

  /**
   * Setup event listeners for image tools
   */
  setupEventListeners() {
    // Rotation buttons
    const rotateLeftBtn = document.getElementById('rotate-left-btn');
    if (rotateLeftBtn) {
      rotateLeftBtn.addEventListener('click', () => this.rotateImage(-90));
    }

    const rotateRightBtn = document.getElementById('rotate-right-btn');
    if (rotateRightBtn) {
      rotateRightBtn.addEventListener('click', () => this.rotateImage(90));
    }

    // Flip buttons
    const flipHorizontalBtn = document.getElementById('flip-horizontal-btn');
    if (flipHorizontalBtn) {
      flipHorizontalBtn.addEventListener('click', () => this.flipImage('horizontal'));
    }

    const flipVerticalBtn = document.getElementById('flip-vertical-btn');
    if (flipVerticalBtn) {
      flipVerticalBtn.addEventListener('click', () => this.flipImage('vertical'));
    }

    // Scale down button
    const scaleDownBtn = document.getElementById('scale-down-btn');
    if (scaleDownBtn) {
      scaleDownBtn.addEventListener('click', () => this.showScaleDownDialog());
    }

    // Adjustments button
    const adjustmentsBtn = document.getElementById('adjustments-btn');
    if (adjustmentsBtn) {
      adjustmentsBtn.addEventListener('click', () => this.toggleAdjustments());
    }

    // Reset button
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetChanges());
    }

    // Selection controls
    const cropSelectionBtn = document.getElementById('crop-selection-btn');
    if (cropSelectionBtn) {
      cropSelectionBtn.addEventListener('click', () => this.toggleCropMode());
    }

    const focalPointBtn = document.getElementById('focal-point-btn');
    if (focalPointBtn) {
      focalPointBtn.addEventListener('click', () => this.toggleFocalPointMode());
    }

    const copySelectionBtn = document.getElementById('copy-selection-btn');
    if (copySelectionBtn) {
      copySelectionBtn.addEventListener('click', () => this.copySelection());
    }

    // Adjustment sliders
    ['brightness', 'contrast', 'saturation'].forEach(adjustment => {
      const slider = document.getElementById(`${adjustment}-slider`);
      const valueSpan = document.getElementById(`${adjustment}-value`);

      if (slider && valueSpan) {
        slider.addEventListener('input', (e) => {
          const value = Number.parseInt(e.target.value, 10);
          valueSpan.textContent = value;
          this.transformations[adjustment] = value;
          this.applyTransformations();
        });
      }
    });

    // Levels sliders
    const inputBlackSlider = document.getElementById('input-black-slider');
    const inputBlackValue = document.getElementById('input-black-value');
    if (inputBlackSlider && inputBlackValue) {
      inputBlackSlider.addEventListener('input', (e) => {
        const value = Number.parseInt(e.target.value, 10);
        inputBlackValue.textContent = value;
        this.transformations.levels.inputBlack = value;
        this.applyTransformations();
      });
    }

    const inputWhiteSlider = document.getElementById('input-white-slider');
    const inputWhiteValue = document.getElementById('input-white-value');
    if (inputWhiteSlider && inputWhiteValue) {
      inputWhiteSlider.addEventListener('input', (e) => {
        const value = Number.parseInt(e.target.value, 10);
        inputWhiteValue.textContent = value;
        this.transformations.levels.inputWhite = value;
        this.applyTransformations();
      });
    }

    const gammaSlider = document.getElementById('gamma-slider');
    const gammaValue = document.getElementById('gamma-value');
    if (gammaSlider && gammaValue) {
      gammaSlider.addEventListener('input', (e) => {
        const value = Number.parseInt(e.target.value, 10) / 100;
        gammaValue.textContent = value.toFixed(2);
        this.transformations.levels.gamma = value;
        this.applyTransformations();
      });
    }

    const outputBlackSlider = document.getElementById('output-black-slider');
    const outputBlackValue = document.getElementById('output-black-value');
    if (outputBlackSlider && outputBlackValue) {
      outputBlackSlider.addEventListener('input', (e) => {
        const value = Number.parseInt(e.target.value, 10);
        outputBlackValue.textContent = value;
        this.transformations.levels.outputBlack = value;
        this.applyTransformations();
      });
    }

    const outputWhiteSlider = document.getElementById('output-white-slider');
    const outputWhiteValue = document.getElementById('output-white-value');
    if (outputWhiteSlider && outputWhiteValue) {
      outputWhiteSlider.addEventListener('input', (e) => {
        const value = Number.parseInt(e.target.value, 10);
        outputWhiteValue.textContent = value;
        this.transformations.levels.outputWhite = value;
        this.applyTransformations();
      });
    }

    // Create thumbnail button
    const createThumbnailBtn = document.getElementById('create-thumbnail-btn');
    if (createThumbnailBtn) {
      createThumbnailBtn.addEventListener('click', () => this.createThumbnail());
    }

    // Zoom buttons
    const zoomInBtn = document.getElementById('zoom-in-btn');
    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', () => this.zoomIn());
    }

    const zoomOutBtn = document.getElementById('zoom-out-btn');
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', () => this.zoomOut());
    }

    const zoomFitBtn = document.getElementById('zoom-fit-btn');
    if (zoomFitBtn) {
      zoomFitBtn.addEventListener('click', () => this.zoomToFit());
    }

    const zoomActualBtn = document.getElementById('zoom-actual-btn');
    if (zoomActualBtn) {
      zoomActualBtn.addEventListener('click', () => this.zoomActualSize());
    }

    // Scale down modal controls
    const scalePercentageSlider = document.getElementById('scale-percentage');
    if (scalePercentageSlider) {
      scalePercentageSlider.addEventListener('input', (e) => {
        document.getElementById('scale-percentage-display').textContent = `${e.target.value}%`;
        this.updateScaleDownPreview();
      });
    }

    document.querySelectorAll('[data-scale-percentage]').forEach(button => {
      button.addEventListener('click', () => {
        const percentage = Number.parseInt(button.dataset.scalePercentage, 10);
        if (scalePercentageSlider) {
          scalePercentageSlider.value = percentage;
          scalePercentageSlider.dispatchEvent(new Event('input'));
        }
      });
    });

    const applyScaleBtn = document.getElementById('apply-scale-btn');
    if (applyScaleBtn) {
      applyScaleBtn.addEventListener('click', () => this.applyScaleDown());
    }

    const cancelScaleBtn = document.getElementById('cancel-scale-btn');
    if (cancelScaleBtn) {
      cancelScaleBtn.addEventListener('click', () => this.closeOperationPanel('scale-down-panel'));
    }

    // Apply adjustments button
    const applyAdjustmentsBtn = document.getElementById('apply-adjustments-btn');
    if (applyAdjustmentsBtn) {
      applyAdjustmentsBtn.addEventListener('click', () => this.applyAdjustments());
    }

    const cancelAdjustmentsBtn = document.getElementById('cancel-adjustments-btn');
    if (cancelAdjustmentsBtn) {
      cancelAdjustmentsBtn.addEventListener('click', () => this.cancelAdjustments());
    }

    const cropAspectRatio = document.getElementById('crop-aspect-ratio');
    if (cropAspectRatio) {
      cropAspectRatio.addEventListener('change', (e) => this.setCropAspectRatio(e.target.value));
    }

    ['crop-width-input', 'crop-height-input'].forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('change', () => this.updateSelectionFromDimensions(id));
      }
    });

    const autoCropBtn = document.getElementById('auto-crop-btn');
    if (autoCropBtn) {
      autoCropBtn.addEventListener('click', () => this.autoCrop());
    }

    const straightenSlider = document.getElementById('crop-straighten-slider');
    if (straightenSlider) {
      straightenSlider.addEventListener('input', (e) => this.setStraightenAngle(e.target.value));
    }

    const cropOverlaySelect = document.getElementById('crop-overlay-select');
    if (cropOverlaySelect) {
      cropOverlaySelect.addEventListener('change', (e) => {
        this.cropOverlay = e.target.value;
        this.redrawCropPreview();
      });
    }

    const resetCropBtn = document.getElementById('reset-crop-btn');
    if (resetCropBtn) {
      resetCropBtn.addEventListener('click', () => this.resetCrop());
    }

    const cancelCropBtn = document.getElementById('cancel-crop-btn');
    if (cancelCropBtn) {
      cancelCropBtn.addEventListener('click', () => this.cancelCrop());
    }

    const applyCropBtn = document.getElementById('apply-crop-btn');
    if (applyCropBtn) {
      applyCropBtn.addEventListener('click', () => this.applyCrop());
    }

    // Canvas mouse events for cropping
    if (this.canvas) {
      this.canvas.addEventListener('mousedown', (e) => this.onCanvasMouseDown(e));
      this.canvas.addEventListener('mousemove', (e) => this.onCanvasMouseMove(e));
      this.canvas.addEventListener('mouseup', (e) => this.onCanvasMouseUp(e));

      // Listen for mouse up on document to catch releases outside canvas
      document.addEventListener('mouseup', (e) => this.onCanvasMouseUp(e));
    }

    // Drag and drop for image upload
    const imageViewerContent = document.getElementById('image-viewer-content');
    if (imageViewerContent) {
      // Prevent default drag behaviors
      ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        imageViewerContent.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
      });

      // Add visual feedback for drag over
      imageViewerContent.addEventListener('dragenter', (e) => {
        imageViewerContent.classList.add('drag-over');
      });

      imageViewerContent.addEventListener('dragleave', (e) => {
        // Only remove if leaving the container (not a child element)
        if (e.target === imageViewerContent) {
          imageViewerContent.classList.remove('drag-over');
        }
      });

      imageViewerContent.addEventListener('drop', (e) => {
        imageViewerContent.classList.remove('drag-over');
        this.handleImageDrop(e);
      });
    }
  }

  /**
   * Load and display an image
   */
  async loadImage(imageId, cacheBust = false) {
    console.log('Loading image in viewer:', imageId);

    this.showLoadingState();

    try {
      const response = await fetch(`${this.editor.config.apiBaseUrl}/imageContent?imageId=${imageId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const imageData = await response.json();

      if (imageData.error) {
        throw new Error(imageData.error);
      }

      this.currentImage = imageData;
      await this.displayImage(imageData, cacheBust);
      this.editor.clearModified();
      this.enableTools();

    } catch (error) {
      console.error('Error loading image:', error);
      this.showErrorState('Failed to load image. Please try again.');
    }
  }

  /**
   * Display a specific image version in the viewer
   */
  async loadVersion(imageData, version) {
    if (!imageData || !version || !version.url) {
      throw new Error('Invalid image version');
    }

    console.log('Loading image version in viewer:', version.id);
    this.showLoadingState();

    try {
      this.currentImage = imageData;
      await this.displayImage({
        ...imageData,
        filename: `${imageData.filename} (Version ${version.versionNumber})`,
        url: version.url,
        fileLength: version.fileLength,
        hasFocalPoint: !!version.hasFocalPoint,
        focalPointX: version.focalPointX,
        focalPointY: version.focalPointY,
        focalPointPosition: version.focalPointPosition
      });
      this.editor.clearModified();
      this.enableTools();
    } catch (error) {
      console.error('Error loading image version:', error);
      this.showErrorState('Failed to load image version. Please try again.');
      throw error;
    }
  }

  /**
   * Display the image on the canvas
   */
  async displayImage(imageData, cacheBust = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        if (this.cropMode) {
          this.cropMode = false;
          this.cropSession = null;
          this.selectionRect = null;
          this.closeCropPanel();
        }

        // Store the original image element
        this.currentImageElement = img;
        this.savedOriginalImageElement = img;

        // Update title
        const titleElement = document.getElementById('image-viewer-title');
        if (titleElement) {
          titleElement.textContent = imageData.filename;
          titleElement.title = imageData.filename;
        }
        const fileSizeElement = document.getElementById('image-viewer-file-size');
        if (fileSizeElement) {
          fileSizeElement.textContent = imageData.fileLength > 0 ? this.formatFileSize(imageData.fileLength) : '';
        }

        // Show canvas container
        const noImageDiv = document.querySelector('#image-viewer-content .no-image-selected');
        const canvasContainer = document.getElementById('image-canvas-container');

        if (noImageDiv) noImageDiv.style.display = 'none';
        if (canvasContainer) {
          canvasContainer.style.display = 'flex';
          canvasContainer.style.alignItems = 'center';
          canvasContainer.style.justifyContent = 'center';
        }

        // Set canvas size to match image
        this.canvas.width = img.width;
        this.canvas.height = img.height;
        this.setFocalPoint(
          this.toFocalValue(imageData.focalPointX, 50),
          this.toFocalValue(imageData.focalPointY, 50),
          !!imageData.hasFocalPoint
        );

        // Draw image
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(img, 0, 0);

        // Store original image data for reset functionality
        const originalData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        this.originalImageData = originalData;
        // Keep a separate copy of the saved original that never changes
        this.savedOriginalImageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);

        // Reset transformations
        this.resetTransformations();

        // Apply zoom to fit for newly loaded images
        this.zoomToFit();

        resolve();
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      const imageUrl = `${this.editor.config.contextPath}${imageData.url}`;
      img.src = cacheBust
        ? `${imageUrl}${imageUrl.includes('?') ? '&' : '?'}t=${Date.now()}`
        : imageUrl;
    });
  }

  /**
   * Reset transformations to default values
   */
  resetTransformations() {
    this.transformations = {
      rotation: 0,
      flipHorizontal: false,
      flipVertical: false,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      levels: {
        inputBlack: 0,
        inputWhite: 255,
        gamma: 1.0,
        outputBlack: 0,
        outputWhite: 255
      },
      cropData: null
    };

    // Reset slider values
    ['brightness', 'contrast', 'saturation'].forEach(adjustment => {
      const slider = document.getElementById(`${adjustment}-slider`);
      const valueSpan = document.getElementById(`${adjustment}-value`);

      if (slider) slider.value = 0;
      if (valueSpan) valueSpan.textContent = '0';
    });

    // Reset level sliders
    const inputBlackSlider = document.getElementById('input-black-slider');
    const inputBlackValue = document.getElementById('input-black-value');
    if (inputBlackSlider) inputBlackSlider.value = 0;
    if (inputBlackValue) inputBlackValue.textContent = '0';

    const inputWhiteSlider = document.getElementById('input-white-slider');
    const inputWhiteValue = document.getElementById('input-white-value');
    if (inputWhiteSlider) inputWhiteSlider.value = 255;
    if (inputWhiteValue) inputWhiteValue.textContent = '255';

    const gammaSlider = document.getElementById('gamma-slider');
    const gammaValue = document.getElementById('gamma-value');
    if (gammaSlider) gammaSlider.value = 100;
    if (gammaValue) gammaValue.textContent = '1.00';

    const outputBlackSlider = document.getElementById('output-black-slider');
    const outputBlackValue = document.getElementById('output-black-value');
    if (outputBlackSlider) outputBlackSlider.value = 0;
    if (outputBlackValue) outputBlackValue.textContent = '0';

    const outputWhiteSlider = document.getElementById('output-white-slider');
    const outputWhiteValue = document.getElementById('output-white-value');
    if (outputWhiteSlider) outputWhiteSlider.value = 255;
    if (outputWhiteValue) outputWhiteValue.textContent = '255';

    // Reset scale down slider
    const scalePercentageSlider = document.getElementById('scale-percentage');
    const scalePercentageDisplay = document.getElementById('scale-percentage-display');
    const scaleResultDimensions = document.getElementById('scale-result-dimensions');
    if (scalePercentageSlider) scalePercentageSlider.value = 50;
    if (scalePercentageDisplay) scalePercentageDisplay.textContent = '50';
    if (scaleResultDimensions) scaleResultDimensions.textContent = '-';
  }

  /**
   * Rotate the image
   */
  rotateImage(degrees) {
    this.transformations.rotation = this.normalizeRotation(this.transformations.rotation + degrees);
    if (this.cropMode) {
      this.cropBaseRotation = this.transformations.rotation;
      const straightenSlider = document.getElementById('crop-straighten-slider');
      const straightenValue = document.getElementById('crop-straighten-value');
      const angleValue = document.getElementById('crop-angle-value');
      if (straightenSlider) straightenSlider.value = '0';
      if (straightenValue) straightenValue.textContent = '0.0°';
      if (angleValue) angleValue.textContent = `${Math.round(this.transformations.rotation)}°`;
    }
    this.applyTransformations();
    if (this.cropMode) {
      this.autoCrop();
    } else {
      this.editor.markAsModified();
    }
  }

  /**
   * Flip the image
   */
  flipImage(direction) {
    if (direction === 'horizontal') {
      this.transformations.flipHorizontal = !this.transformations.flipHorizontal;
    } else if (direction === 'vertical') {
      this.transformations.flipVertical = !this.transformations.flipVertical;
    }
    this.applyTransformations();
    if (this.cropMode) {
      this.autoCrop();
    } else {
      this.editor.markAsModified();
    }
  }

  /**
   * Apply all transformations to the canvas
   */
  applyTransformations() {
    if (!this.originalImageData || !this.currentImageElement) return;

    const img = this.currentImageElement;
    const rotation = this.transformations.rotation;

    const radians = (rotation * Math.PI) / 180;
    const canvasWidth = Math.max(1, Math.round(Math.abs(img.width * Math.cos(radians)) + Math.abs(img.height * Math.sin(radians))));
    const canvasHeight = Math.max(1, Math.round(Math.abs(img.width * Math.sin(radians)) + Math.abs(img.height * Math.cos(radians))));

    this.canvas.width = canvasWidth;
    this.canvas.height = canvasHeight;

    // Save context state
    this.ctx.save();

    // Move to center for transformations
    this.ctx.translate(canvasWidth / 2, canvasHeight / 2);

    // Apply rotation
    this.ctx.rotate(radians);

    // Apply flips
    const scaleX = this.transformations.flipHorizontal ? -1 : 1;
    const scaleY = this.transformations.flipVertical ? -1 : 1;
    this.ctx.scale(scaleX, scaleY);

    // Draw the image centered
    this.ctx.drawImage(img, -img.width / 2, -img.height / 2);

    // Restore context state
    this.ctx.restore();

    // Apply color adjustments
    if (this.transformations.brightness !== 0 ||
      this.transformations.contrast !== 0 ||
      this.transformations.saturation !== 0 ||
      this.hasLevelsAdjustments()) {
      this.applyColorAdjustments();
    }

    // Update histogram when adjustments panel is visible
    const adjustmentsPanel = document.getElementById('adjustments-panel');
    if (adjustmentsPanel && adjustmentsPanel.style.display === 'block') {
      this.updateHistogram();
    }

    if (this.cropMode && this.selectionRect) {
      this.constrainSelectionToCanvas();
      this.drawSelectionRectangle();
      this.updateCropDimensionInputs();
    }

    this.updateCanvasScale();
  }

  /**
   * Check if levels adjustments are active
   */
  hasLevelsAdjustments() {
    const levels = this.transformations.levels;
    return levels.inputBlack !== 0 || 
           levels.inputWhite !== 255 || 
           levels.gamma !== 1.0 || 
           levels.outputBlack !== 0 || 
           levels.outputWhite !== 255;
  }

  /**
   * Apply color adjustments (brightness, contrast, saturation, levels)
   */
  applyColorAdjustments() {
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const data = imageData.data;

    const brightness = this.transformations.brightness / 100;
    const contrast = (this.transformations.contrast + 100) / 100;
    const saturation = (this.transformations.saturation + 100) / 100;

    // Levels parameters
    const levels = this.transformations.levels;
    const inputRange = levels.inputWhite - levels.inputBlack;
    const outputRange = levels.outputWhite - levels.outputBlack;

    for (let i = 0; i < data.length; i += 4) {
      // Apply brightness
      let r = data[i] + brightness * 255;
      let g = data[i + 1] + brightness * 255;
      let b = data[i + 2] + brightness * 255;

      // Apply contrast
      r = ((r / 255 - 0.5) * contrast + 0.5) * 255;
      g = ((g / 255 - 0.5) * contrast + 0.5) * 255;
      b = ((b / 255 - 0.5) * contrast + 0.5) * 255;

      // Apply levels
      if (inputRange > 0) {
        // Clamp to input range and normalize
        r = Math.max(0, Math.min(255, r));
        g = Math.max(0, Math.min(255, g));
        b = Math.max(0, Math.min(255, b));

        // Apply input levels
        r = Math.max(0, (r - levels.inputBlack) / inputRange);
        g = Math.max(0, (g - levels.inputBlack) / inputRange);
        b = Math.max(0, (b - levels.inputBlack) / inputRange);

        // Apply gamma
        if (levels.gamma !== 1.0) {
          r = Math.pow(r, 1 / levels.gamma);
          g = Math.pow(g, 1 / levels.gamma);
          b = Math.pow(b, 1 / levels.gamma);
        }

        // Apply output levels
        r = levels.outputBlack + r * outputRange;
        g = levels.outputBlack + g * outputRange;
        b = levels.outputBlack + b * outputRange;
      }

      // Apply saturation
      const gray = 0.2989 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * saturation;
      g = gray + (g - gray) * saturation;
      b = gray + (b - gray) * saturation;

      // Clamp values
      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Show selection controls - enable toolbar buttons
   */
  showSelectionControls() {
    const cropBtn = document.getElementById('crop-selection-btn');
    const copyBtn = document.getElementById('copy-selection-btn');

    if (cropBtn) cropBtn.disabled = false;
    if (copyBtn) copyBtn.disabled = false;
  }

  /**
   * Hide selection controls - disable toolbar buttons
   */
  hideSelectionControls() {
    const copyBtn = document.getElementById('copy-selection-btn');

    if (copyBtn) copyBtn.disabled = true;
  }

  /**
   * Convert mouse event coordinates to canvas coordinates
   * Allows coordinates outside canvas bounds for edge snapping
   */
  getCanvasCoordinates(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  /**
   * Canvas mouse down - start selection or resize
   */
  onCanvasMouseDown(e) {
    if (!this.currentImage) return;

    const { x, y } = this.getCanvasCoordinates(e);
    if (this.focalPointMode) {
      this.editor.imageProperties.setFocalPoint(
        Math.max(0, Math.min(100, (x / this.canvas.width) * 100)),
        Math.max(0, Math.min(100, (y / this.canvas.height) * 100))
      );
      return;
    }

    if (!this.cropMode) return;

    // Check if clicking on a resize handle
    if (this.selectionRect) {
      const handle = this.getHandleAtPoint(x, y);
      if (handle) {
        this.resizeHandle = handle;
        this.isDragging = true;
        this.dragMode = 'resize';
        this.dragOrigin = { ...this.selectionRect };
        return;
      }

      // Check if clicking inside selection to move it
      if (this.isPointInSelection(x, y)) {
        this.isDragging = true;
        this.dragStart = { x, y };
        this.dragOrigin = { ...this.selectionRect };
        this.dragMode = 'move';
        this.canvas.style.cursor = 'move';
        return;
      }
    }

    this.isDragging = true;
    this.dragMode = 'create';
    const pointX = Math.max(0, Math.min(x, this.canvas.width));
    const pointY = Math.max(0, Math.min(y, this.canvas.height));
    this.dragStart = { x: pointX, y: pointY };
    this.selectionRect = {
      x: pointX,
      y: pointY,
      width: 0,
      height: 0
    };
    this.canvas.style.cursor = 'crosshair';
    e.preventDefault();
  }

  /**
   * Canvas mouse move - update selection or resize
   */
  onCanvasMouseMove(e) {
    if (!this.currentImage) return;

    let { x, y } = this.getCanvasCoordinates(e);
    if (this.focalPointMode) {
      this.canvas.style.cursor = 'crosshair';
      return;
    }

    if (!this.cropMode) {
      this.canvas.style.cursor = 'default';
      return;
    }

    if (this.isDragging) {
      // Snap to edges when dragging near or past bounds
      const snapX = Math.max(0, Math.min(x, this.canvas.width));
      const snapY = Math.max(0, Math.min(y, this.canvas.height));

      if (this.dragMode === 'resize') {
        // Resize selection with edge snapping
        this.resizeSelection(snapX, snapY);
      } else if (this.dragMode === 'move' && this.selectionRect && this.dragStart && this.dragOrigin) {
        // Move selection
        const dx = snapX - this.dragStart.x;
        const dy = snapY - this.dragStart.y;
        const newX = this.dragOrigin.x + dx;
        const newY = this.dragOrigin.y + dy;

        // Constrain to canvas boundaries
        this.selectionRect.x = Math.max(0, Math.min(newX, this.canvas.width - this.dragOrigin.width));
        this.selectionRect.y = Math.max(0, Math.min(newY, this.canvas.height - this.dragOrigin.height));
      } else {
        const minX = Math.min(this.dragStart.x, snapX);
        const minY = Math.min(this.dragStart.y, snapY);
        const maxX = Math.max(this.dragStart.x, snapX);
        const maxY = Math.max(this.dragStart.y, snapY);

        this.selectionRect = {
          x: Math.max(0, minX),
          y: Math.max(0, minY),
          width: Math.min(maxX, this.canvas.width) - Math.max(0, minX),
          height: Math.min(maxY, this.canvas.height) - Math.max(0, minY)
        };
        this.applyCropAspectToSelection();
      }

      // Redraw with selection rectangle
      this.redrawCropPreview();
    } else if (this.selectionRect) {
      // Update cursor based on handle position
      const handle = this.getHandleAtPoint(x, y);
      if (handle) {
        this.canvas.style.cursor = this.getResizeCursor(handle);
      } else if (this.isPointInSelection(x, y)) {
        this.canvas.style.cursor = 'move';
      } else {
        this.canvas.style.cursor = 'crosshair';
      }
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  /**
   * Canvas mouse up - finalize selection
   * Can be released outside canvas bounds
   */
  onCanvasMouseUp() {
    if (!this.isDragging) return;

    this.isDragging = false;
    this.resizeHandle = null;
    this.dragMode = null;
    this.dragOrigin = null;

    const minimumSize = this.getHandleSize() * 2;
    if (this.selectionRect && this.selectionRect.width >= minimumSize && this.selectionRect.height >= minimumSize) {
      this.showSelectionControls();
      this.canvas.style.cursor = 'crosshair';
      this.updateCropDimensionInputs();
    } else {
      this.autoCrop();
    }
  }

  /**
   * Check if point is inside selection
   */
  isPointInSelection(x, y) {
    if (!this.selectionRect) return false;
    return x >= this.selectionRect.x &&
      x <= this.selectionRect.x + this.selectionRect.width &&
      y >= this.selectionRect.y &&
      y <= this.selectionRect.y + this.selectionRect.height;
  }

  /**
   * Get which handle (if any) is at the given point
   */
  getHandleAtPoint(x, y) {
    if (!this.selectionRect) return null;

    const handles = this.getDisplayHandlePositions();
    const halfSize = this.getHandleSize() / 2;

    for (const [name, pos] of Object.entries(handles)) {
      let hitDetected = false;

      hitDetected = x >= pos.x - halfSize && x <= pos.x + halfSize &&
        y >= pos.y - halfSize && y <= pos.y + halfSize;

      if (hitDetected) {
        return name;
      }
    }
    return null;
  }

  /**
   * Get positions of all resize handles
   */
  getHandlePositions() {
    const r = this.selectionRect;
    return {
      'nw': { x: r.x, y: r.y },
      'ne': { x: r.x + r.width, y: r.y },
      'sw': { x: r.x, y: r.y + r.height },
      'se': { x: r.x + r.width, y: r.y + r.height },
      'n': { x: r.x + r.width / 2, y: r.y },
      's': { x: r.x + r.width / 2, y: r.y + r.height },
      'w': { x: r.x, y: r.y + r.height / 2 },
      'e': { x: r.x + r.width, y: r.y + r.height / 2 }
    };
  }

  getDisplayHandlePositions() {
    const handles = this.getHandlePositions();
    const offset = this.getHandleSize() / 2;
    return Object.fromEntries(Object.entries(handles).map(([name, position]) => [
      name,
      {
        x: Math.max(offset, Math.min(position.x, this.canvas.width - offset)),
        y: Math.max(offset, Math.min(position.y, this.canvas.height - offset))
      }
    ]));
  }

  /**
   * Get appropriate cursor for resize handle
   */
  getResizeCursor(handle) {
    const cursors = {
      'nw': 'nw-resize', 'ne': 'ne-resize',
      'sw': 'sw-resize', 'se': 'se-resize',
      'n': 'row-resize', 's': 'row-resize',
      'w': 'col-resize', 'e': 'col-resize'
    };
    return cursors[handle] || 'default';
  }

  /**
   * Resize selection based on handle
   */
  resizeSelection(x, y) {
    if (!this.selectionRect || !this.resizeHandle) return;

    const r = this.selectionRect;
    const handle = this.resizeHandle;

    // Constrain coordinates to canvas
    x = Math.max(0, Math.min(x, this.canvas.width));
    y = Math.max(0, Math.min(y, this.canvas.height));

    // Update rectangle based on which handle is being dragged
    if (handle.includes('n')) {
      const bottom = r.y + r.height;
      r.y = Math.min(y, bottom - 10);
      r.height = Math.max(10, bottom - r.y);
    }
    if (handle.includes('s')) {
      r.height = Math.max(10, y - r.y);
    }
    if (handle.includes('w')) {
      const right = r.x + r.width;
      r.x = Math.min(x, right - 10);
      r.width = Math.max(10, right - r.x);
    }
    if (handle.includes('e')) {
      r.width = Math.max(10, x - r.x);
    }

    if (this.cropAspectRatio) {
      const fixedRatio = this.cropAspectRatio;
      if (handle === 'n' || handle === 's') {
        r.width = r.height * fixedRatio;
        r.x = Math.min(r.x, this.canvas.width - r.width);
      } else if (handle === 'w' || handle === 'e') {
        r.height = r.width / fixedRatio;
        r.y = Math.min(r.y, this.canvas.height - r.height);
      } else if (r.width / r.height > fixedRatio) {
        r.height = r.width / fixedRatio;
      } else {
        r.width = r.height * fixedRatio;
      }
    }

    this.constrainSelectionToCanvas();
  }

  /**
   * Draw selection rectangle overlay
   */
  drawSelectionRectangle() {
    if (!this.selectionRect) return;

    this.ctx.save();

    const r = this.selectionRect;
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    this.ctx.fillRect(0, 0, this.canvas.width, r.y);
    this.ctx.fillRect(0, r.y, r.x, r.height);
    this.ctx.fillRect(r.x + r.width, r.y, this.canvas.width - r.x - r.width, r.height);
    this.ctx.fillRect(0, r.y + r.height, this.canvas.width, this.canvas.height - r.y - r.height);

    // Draw selection rectangle
    this.ctx.strokeStyle = '#4a9eff';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([]);
    this.ctx.strokeRect(
      this.selectionRect.x,
      this.selectionRect.y,
      this.selectionRect.width,
      this.selectionRect.height
    );

    // Draw handles with white border for better visibility
    const handles = this.getDisplayHandlePositions();

    const handleSize = this.getHandleSize();
    Object.values(handles).forEach(pos => {
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(
        pos.x - handleSize / 2 - 1,
        pos.y - handleSize / 2 - 1,
        handleSize + 2,
        handleSize + 2
      );

      this.ctx.fillStyle = '#4a9eff';
      this.ctx.fillRect(
        pos.x - handleSize / 2,
        pos.y - handleSize / 2,
        handleSize,
        handleSize
      );
    });

    if (this.cropOverlay !== 'none') {
      const divisions = this.cropOverlay === 'grid' ? 6 : 3;
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      this.ctx.lineWidth = Math.max(1, this.canvas.width / this.canvas.getBoundingClientRect().width);
      for (let index = 1; index < divisions; index++) {
        const x = r.x + (r.width * index / divisions);
        const y = r.y + (r.height * index / divisions);
        this.ctx.beginPath();
        this.ctx.moveTo(x, r.y);
        this.ctx.lineTo(x, r.y + r.height);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.moveTo(r.x, y);
        this.ctx.lineTo(r.x + r.width, y);
        this.ctx.stroke();
      }
    }

    this.ctx.restore();
  }

  toggleCropMode() {
    if (this.cropMode) {
      this.cancelCrop();
      return;
    }

    this.toggleFocalPointMode(false);

    this.cropMode = true;
    this.cropSession = {
      transformations: this.cloneTransformations(),
      modified: this.editor.modified
    };
    this.cropBaseRotation = this.transformations.rotation;
    this.cropAspectRatio = null;
    this.cropOverlay = 'thirds';
    this.openOperationPanel('crop-panel', 'crop-selection-btn');
    const saveButton = document.getElementById('save-image-btn');
    if (saveButton) saveButton.disabled = true;
    this.setCropControlValues();
    this.autoCrop();
    this.canvas.style.cursor = 'crosshair';
  }

  setStraightenAngle(value) {
    if (!this.cropMode) return;
    const straightenValue = Number.parseFloat(value) || 0;
    this.transformations.rotation = this.normalizeRotation(this.cropBaseRotation + straightenValue);
    const straightenDisplay = document.getElementById('crop-straighten-value');
    const angleValue = document.getElementById('crop-angle-value');
    if (straightenDisplay) straightenDisplay.textContent = `${straightenValue.toFixed(1)}°`;
    if (angleValue) angleValue.textContent = `${this.transformations.rotation.toFixed(1)}°`;
    this.applyTransformations();
    this.autoCrop();
  }

  setCropAspectRatio(value) {
    this.cropAspectRatio = value === 'custom' || !Number.isFinite(Number.parseFloat(value))
      ? null
      : Number.parseFloat(value);
    if (value === 'original') {
      this.cropAspectRatio = this.currentImageElement.width / this.currentImageElement.height;
    }
    this.autoCrop();
  }

  updateSelectionFromDimensions(changedId) {
    if (!this.selectionRect) return;
    const widthInput = document.getElementById('crop-width-input');
    const heightInput = document.getElementById('crop-height-input');
    const requestedWidth = Math.max(1, Number.parseInt(widthInput?.value, 10) || this.selectionRect.width);
    const requestedHeight = Math.max(1, Number.parseInt(heightInput?.value, 10) || this.selectionRect.height);
    const centerX = this.selectionRect.x + this.selectionRect.width / 2;
    const centerY = this.selectionRect.y + this.selectionRect.height / 2;

    let width = Math.min(requestedWidth, this.canvas.width);
    let height = Math.min(requestedHeight, this.canvas.height);
    if (this.cropAspectRatio) {
      if (changedId === 'crop-width-input') {
        height = width / this.cropAspectRatio;
      } else {
        width = height * this.cropAspectRatio;
      }
      const scale = Math.min(1, this.canvas.width / width, this.canvas.height / height);
      width *= scale;
      height *= scale;
    }

    this.selectionRect = {
      x: Math.max(0, Math.min(centerX - width / 2, this.canvas.width - width)),
      y: Math.max(0, Math.min(centerY - height / 2, this.canvas.height - height)),
      width,
      height
    };
    this.redrawCropPreview();
  }

  autoCrop() {
    if (!this.cropMode || !this.canvas.width || !this.canvas.height) return;
    let width = this.canvas.width;
    let height = this.canvas.height;

    if (this.cropAspectRatio) {
      if (width / height > this.cropAspectRatio) {
        width = height * this.cropAspectRatio;
      } else {
        height = width / this.cropAspectRatio;
      }
    }

    this.selectionRect = {
      x: (this.canvas.width - width) / 2,
      y: (this.canvas.height - height) / 2,
      width,
      height
    };
    this.redrawCropPreview();
    this.showSelectionControls();
  }

  resetCrop() {
    if (!this.cropSession) return;
    this.transformations = {
      ...this.cropSession.transformations,
      levels: { ...this.cropSession.transformations.levels }
    };
    this.cropBaseRotation = this.transformations.rotation;
    this.cropAspectRatio = null;
    this.cropOverlay = 'thirds';
    this.setCropControlValues();
    this.applyTransformations();
    this.autoCrop();
  }

  cancelCrop() {
    if (!this.cropMode) return;
    const wasModified = this.cropSession?.modified || false;
    if (this.cropSession) {
      this.transformations = this.cropSession.transformations;
    }
    this.cropMode = false;
    this.cropSession = null;
    this.selectionRect = null;
    this.closeCropPanel();
    this.applyTransformations();
    if (!wasModified) {
      this.editor.clearModified();
    }
  }

  async applyCrop() {
    if (!this.cropMode || !this.selectionRect) return;
    const cropX = Math.max(0, Math.floor(this.selectionRect.x));
    const cropY = Math.max(0, Math.floor(this.selectionRect.y));
    const cropRect = {
      x: cropX,
      y: cropY,
      width: Math.max(1, Math.min(Math.round(this.selectionRect.width), this.canvas.width - cropX)),
      height: Math.max(1, Math.min(Math.round(this.selectionRect.height), this.canvas.height - cropY))
    };
    this.cropMode = false;
    this.selectionRect = null;
    this.applyTransformations();
    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = cropRect.width;
    croppedCanvas.height = cropRect.height;
    croppedCanvas.getContext('2d').drawImage(
      this.canvas,
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      0,
      0,
      cropRect.width,
      cropRect.height
    );

    try {
      const croppedImage = await this.loadCanvasImage(croppedCanvas);
      this.currentImageElement = croppedImage;
      this.canvas.width = cropRect.width;
      this.canvas.height = cropRect.height;
      this.ctx.drawImage(croppedImage, 0, 0);
      this.originalImageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
      this.resetTransformations();
      this.cropSession = null;
      this.closeCropPanel();
      this.zoomToFit();
      this.editor.markAsModified();
    } catch (error) {
      console.error('Failed to apply crop:', error);
      this.cropMode = true;
      this.selectionRect = cropRect;
      this.editor.showToast('Failed to apply crop. Please try again.', 'error');
      this.redrawCropPreview();
    }
  }

  loadCanvasImage(canvas) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Unable to apply crop'));
      image.src = canvas.toDataURL('image/png');
    });
  }

  closeCropPanel() {
    this.closeOperationPanel('crop-panel');
    this.hideSelectionControls();
    this.canvas.style.cursor = 'default';
    this.editor.updateSaveButton();
    requestAnimationFrame(() => this.updateCanvasScale());
  }

  redrawCropPreview(includeSelection = true) {
    if (!this.cropMode) return;
    if (!includeSelection) {
      const selectionRect = this.selectionRect;
      this.selectionRect = null;
      this.applyTransformations();
      this.selectionRect = selectionRect;
      return;
    }
    this.applyTransformations();
  }

  setCropControlValues() {
    const aspectSelect = document.getElementById('crop-aspect-ratio');
    const straightenSlider = document.getElementById('crop-straighten-slider');
    const straightenValue = document.getElementById('crop-straighten-value');
    const angleValue = document.getElementById('crop-angle-value');
    const overlaySelect = document.getElementById('crop-overlay-select');
    if (aspectSelect) aspectSelect.value = 'custom';
    if (straightenSlider) straightenSlider.value = '0';
    if (straightenValue) straightenValue.textContent = '0.0°';
    if (angleValue) angleValue.textContent = `${Math.round(this.transformations.rotation)}°`;
    if (overlaySelect) overlaySelect.value = this.cropOverlay;
  }

  updateCropDimensionInputs() {
    if (!this.selectionRect) return;
    const widthInput = document.getElementById('crop-width-input');
    const heightInput = document.getElementById('crop-height-input');
    if (widthInput) widthInput.value = Math.round(this.selectionRect.width);
    if (heightInput) heightInput.value = Math.round(this.selectionRect.height);
  }

  applyCropAspectToSelection() {
    if (!this.selectionRect || !this.cropAspectRatio) return;
    const r = this.selectionRect;
    if (r.width / r.height > this.cropAspectRatio) {
      r.width = r.height * this.cropAspectRatio;
    } else {
      r.height = r.width / this.cropAspectRatio;
    }
    this.constrainSelectionToCanvas();
  }

  constrainSelectionToCanvas() {
    if (!this.selectionRect) return;
    const r = this.selectionRect;
    const scale = Math.min(1, this.canvas.width / r.width, this.canvas.height / r.height);
    r.width *= scale;
    r.height *= scale;
    r.x = Math.max(0, Math.min(r.x, this.canvas.width - r.width));
    r.y = Math.max(0, Math.min(r.y, this.canvas.height - r.height));
  }

  getHandleSize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return this.HANDLE_SIZE;
    return this.HANDLE_SIZE * (this.canvas.width / rect.width);
  }

  normalizeRotation(degrees) {
    const normalized = degrees % 360;
    return normalized < 0 ? normalized + 360 : normalized;
  }

  cloneTransformations() {
    return {
      ...this.transformations,
      levels: { ...this.transformations.levels }
    };
  }

  /**
   * Copy selection to clipboard
   */
  async copySelection() {
    if (!this.selectionRect || this.selectionRect.width === 0 || this.selectionRect.height === 0) {
      alert('Please select an area to copy');
      return;
    }

    try {
      // Create a temporary canvas with just the selected area
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = this.selectionRect.width;
      tempCanvas.height = this.selectionRect.height;
      const tempCtx = tempCanvas.getContext('2d');

      // Copy selected area to temp canvas
      const imageData = this.ctx.getImageData(
        this.selectionRect.x,
        this.selectionRect.y,
        this.selectionRect.width,
        this.selectionRect.height
      );
      tempCtx.putImageData(imageData, 0, 0);

      // Convert to blob and copy to clipboard
      tempCanvas.toBlob(async (blob) => {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
          ]);
          alert('Selection copied to clipboard!');
        } catch (err) {
          console.error('Failed to copy to clipboard:', err);
          alert('Failed to copy to clipboard. Your browser may not support this feature.');
        }
      });
    } catch (err) {
      console.error('Failed to copy selection:', err);
      alert('Failed to copy selection');
    }
  }

  /**
   * Clear the current selection
   */
  clearSelection() {
    this.selectionRect = null;
    this.isDragging = false;
    this.dragStart = null;
    this.resizeHandle = null;

    // Hide selection controls
    this.hideSelectionControls();

    // Reset cursor
    this.canvas.style.cursor = 'crosshair';

    // Redraw without selection rectangle
    this.applyTransformations();
  }

  /**
   * Toggle adjustments panel
   */
  toggleAdjustments() {
    const panel = document.getElementById('adjustments-panel');
    if (panel) {
      const isVisible = panel.style.display !== 'none';
      if (!isVisible && this.cropMode) {
        this.cancelCrop();
      }
      if (isVisible) {
        this.closeOperationPanel('adjustments-panel');
      } else {
        this.openOperationPanel('adjustments-panel', 'adjustments-btn');
        this.updateHistogram();
      }
      requestAnimationFrame(() => this.updateCanvasScale());
    }
  }

  /**
   * Update the histogram display
   */
  updateHistogram() {
    const histogramCanvas = document.getElementById('histogram-canvas');
    if (!histogramCanvas || !this.canvas) return;

    const ctx = histogramCanvas.getContext('2d');
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const data = imageData.data;

    // Calculate histogram
    const histogram = {
      r: new Array(256).fill(0),
      g: new Array(256).fill(0),
      b: new Array(256).fill(0),
      luminosity: new Array(256).fill(0)
    };

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = Math.round(0.2989 * r + 0.587 * g + 0.114 * b);

      histogram.r[r]++;
      histogram.g[g]++;
      histogram.b[b]++;
      histogram.luminosity[lum]++;
    }

    // Find max value for scaling
    const maxValue = Math.max(
      ...histogram.r,
      ...histogram.g,
      ...histogram.b,
      ...histogram.luminosity
    );

    // Clear canvas
    const width = histogramCanvas.width;
    const height = histogramCanvas.height;
    ctx.clearRect(0, 0, width, height);

    // Draw background
    const isDark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = isDark ? '#2a2a2a' : '#f8f8f8';
    ctx.fillRect(0, 0, width, height);

    // Draw histogram
    const barWidth = width / 256;

    // Draw luminosity histogram (white/gray)
    ctx.fillStyle = isDark ? 'rgba(180, 180, 180, 0.7)' : 'rgba(100, 100, 100, 0.6)';
    for (let i = 0; i < 256; i++) {
      const barHeight = (histogram.luminosity[i] / maxValue) * height;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
    }

    // Draw RGB histograms (transparent overlay)
    // Red
    ctx.fillStyle = 'rgba(255, 60, 60, 0.3)';
    for (let i = 0; i < 256; i++) {
      const barHeight = (histogram.r[i] / maxValue) * height;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
    }

    // Green
    ctx.fillStyle = 'rgba(60, 255, 60, 0.3)';
    for (let i = 0; i < 256; i++) {
      const barHeight = (histogram.g[i] / maxValue) * height;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
    }

    // Blue
    ctx.fillStyle = 'rgba(60, 60, 255, 0.3)';
    for (let i = 0; i < 256; i++) {
      const barHeight = (histogram.b[i] / maxValue) * height;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
    }

    // Draw border
    ctx.strokeStyle = isDark ? '#555' : '#ccc';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, width, height);
  }

  /**
   * Apply adjustments and close panel
   */
  applyAdjustments() {
    this.toggleAdjustments();
    this.editor.markAsModified();
  }

  /**
   * Cancel adjustments and reset
   */
  cancelAdjustments() {
    // Reset adjustment values
    this.transformations.brightness = 0;
    this.transformations.contrast = 0;
    this.transformations.saturation = 0;
    this.transformations.levels = {
      inputBlack: 0,
      inputWhite: 255,
      gamma: 1.0,
      outputBlack: 0,
      outputWhite: 255
    };

    // Reset sliders
    ['brightness', 'contrast', 'saturation'].forEach(adjustment => {
      const slider = document.getElementById(`${adjustment}-slider`);
      const valueSpan = document.getElementById(`${adjustment}-value`);

      if (slider) slider.value = 0;
      if (valueSpan) valueSpan.textContent = '0';
    });

    // Reset level sliders
    const inputBlackSlider = document.getElementById('input-black-slider');
    const inputBlackValue = document.getElementById('input-black-value');
    if (inputBlackSlider) inputBlackSlider.value = 0;
    if (inputBlackValue) inputBlackValue.textContent = '0';

    const inputWhiteSlider = document.getElementById('input-white-slider');
    const inputWhiteValue = document.getElementById('input-white-value');
    if (inputWhiteSlider) inputWhiteSlider.value = 255;
    if (inputWhiteValue) inputWhiteValue.textContent = '255';

    const gammaSlider = document.getElementById('gamma-slider');
    const gammaValue = document.getElementById('gamma-value');
    if (gammaSlider) gammaSlider.value = 100;
    if (gammaValue) gammaValue.textContent = '1.00';

    const outputBlackSlider = document.getElementById('output-black-slider');
    const outputBlackValue = document.getElementById('output-black-value');
    if (outputBlackSlider) outputBlackSlider.value = 0;
    if (outputBlackValue) outputBlackValue.textContent = '0';

    const outputWhiteSlider = document.getElementById('output-white-slider');
    const outputWhiteValue = document.getElementById('output-white-value');
    if (outputWhiteSlider) outputWhiteSlider.value = 255;
    if (outputWhiteValue) outputWhiteValue.textContent = '255';

    this.applyTransformations();
    this.toggleAdjustments();
  }

  /**
   * Reset all changes to the original saved file
   */
  resetChanges() {
    if (!this.savedOriginalImageData) return;

    if (confirm('Are you sure you want to reset all changes to the original saved file?')) {
      if (this.cropMode) {
        this.cancelCrop();
      }

      // Restore from the saved original (never modified)
      this.currentImageElement = this.savedOriginalImageElement;
      this.canvas.width = this.savedOriginalImageData.width;
      this.canvas.height = this.savedOriginalImageData.height;
      this.ctx.putImageData(this.savedOriginalImageData, 0, 0);

      // Update working original to match saved original
      this.originalImageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);

      // Reset transformations
      this.resetTransformations();

      // Clear any selection
      this.clearSelection();

      this.editor.clearModified();
    }
  }

  /**
   * Show loading state
   */
  showLoadingState() {
    const noImageDiv = document.querySelector('#image-viewer-content .no-image-selected');
    if (noImageDiv) {
      noImageDiv.innerHTML = `
        <i class="fas fa-spinner fa-spin fa-5x"></i>
        <p>Loading image...</p>
      `;
      noImageDiv.style.display = 'flex';
    }

    const canvasContainer = document.getElementById('image-canvas-container');
    if (canvasContainer) {
      canvasContainer.style.display = 'none';
    }
  }

  /**
   * Show error state
   */
  showErrorState(message) {
    const noImageDiv = document.querySelector('#image-viewer-content .no-image-selected');
    if (noImageDiv) {
      noImageDiv.innerHTML = `
        <i class="fas fa-exclamation-triangle fa-5x"></i>
        <p>${message}</p>
      `;
      noImageDiv.style.display = 'flex';
    }

    const canvasContainer = document.getElementById('image-canvas-container');
    if (canvasContainer) {
      canvasContainer.style.display = 'none';
    }

    this.disableTools();
  }

  /**
   * Clear the viewer
   */
  clear() {
    this.currentImage = null;
    this.currentImageElement = null;
    this.savedOriginalImageElement = null;
    this.savedOriginalImageData = null;
    this.originalImageData = null;
    this.resetTransformations();

    const titleElement = document.getElementById('image-viewer-title');
    if (titleElement) {
      titleElement.textContent = 'Select an Image';
      titleElement.removeAttribute('title');
    }
    const fileSizeElement = document.getElementById('image-viewer-file-size');
    if (fileSizeElement) {
      fileSizeElement.textContent = '';
    }

    const noImageDiv = document.querySelector('#image-viewer-content .no-image-selected');
    if (noImageDiv) {
      noImageDiv.innerHTML = `
        <i class="fas fa-image fa-5x"></i>
        <p>Select an image from the library to begin editing</p>
      `;
      noImageDiv.style.display = 'flex';
    }

    const canvasContainer = document.getElementById('image-canvas-container');
    if (canvasContainer) {
      canvasContainer.style.display = 'none';
    }

    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    this.disableTools();
  }

  /**
   * Get the current canvas as a data URL
   */
  getImageDataURL() {
    if (!this.canvas) return null;
    return this.canvas.toDataURL('image/png');
  }

  /**
   * Get the current canvas as a blob
   */
  async getImageBlob() {
    if (!this.canvas) return null;

    const mimeType = this.getImageMimeType();
    return new Promise((resolve) => {
      this.canvas.toBlob((blob) => {
        resolve(blob);
      }, mimeType, 0.92);
    });
  }

  getImageMimeType() {
    const fileType = (this.currentImage?.fileType || '').toLowerCase();
    const filename = (this.currentImage?.filename || '').toLowerCase();

    if (fileType.includes('jpeg') || fileType.includes('jpg') || /\.(jpe?g)$/.test(filename)) {
      return 'image/jpeg';
    }
    if (fileType.includes('webp') || filename.endsWith('.webp')) {
      return 'image/webp';
    }
    return 'image/png';
  }

  /**
   * Check if any transformations have been applied
   */
  hasTransformations() {
    return this.transformations.rotation !== 0 ||
      this.transformations.flipHorizontal ||
      this.transformations.flipVertical ||
      this.transformations.brightness !== 0 ||
      this.transformations.contrast !== 0 ||
      this.transformations.saturation !== 0 ||
      this.transformations.cropData !== null;
  }

  /**
   * Enable image editing tools
   */
  enableTools() {
    const toolButtons = document.querySelectorAll('#image-tools .tool-btn');
    toolButtons.forEach(btn => {
      btn.disabled = btn.id === 'save-image-btn' ? !this.editor.modified : false;
    });
    this.editor.updateSaveButton();
  }

  toFocalValue(value, fallback) {
    const number = Number.parseFloat(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.max(0, Math.min(100, number));
  }

  setFocalPoint(x, y, custom = true) {
    this.focalPointX = this.toFocalValue(x, 50);
    this.focalPointY = this.toFocalValue(y, 50);
    this.hasCustomFocalPoint = custom;
    const marker = document.getElementById('focal-point-marker');
    if (marker) {
      marker.style.left = `${this.focalPointX}%`;
      marker.style.top = `${this.focalPointY}%`;
      marker.dataset.custom = custom ? 'true' : 'false';
    }
  }

  toggleFocalPointMode(force) {
    this.focalPointMode = typeof force === 'boolean' ? force : !this.focalPointMode;
    this.clearSelection();
    this.canvas.style.cursor = this.focalPointMode ? 'crosshair' : 'default';
    const focalPointBtn = document.getElementById('focal-point-btn');
    if (focalPointBtn) {
      focalPointBtn.classList.toggle('active', this.focalPointMode);
      focalPointBtn.setAttribute('aria-pressed', this.focalPointMode ? 'true' : 'false');
    }
    if (this.focalPointMode && !this.hasCustomFocalPoint) {
      this.editor.imageProperties.setFocalPoint(this.focalPointX, this.focalPointY);
    }
  }

  /**
   * Create a thumbnail for the current image
   */
  async createThumbnail() {
    if (!this.currentImage || !this.currentImage.id) {
      console.error('No image loaded to create thumbnail');
      return;
    }

    // Confirm action
    if (!confirm('Create a thumbnail (240x240 max) for this image? This will replace any existing thumbnail and will be used when displaying the image in previews.')) {
      return;
    }

    console.log('Creating thumbnail for image:', this.currentImage.id);

    try {
      // Show loading state
      const btn = document.getElementById('create-thumbnail-btn');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-regular fa-spinner fa-spin"></i> Creating...';
      }

      const response = await fetch(`${this.editor.config.apiBaseUrl}/imageThumbnail`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          'token': this.editor.config.token,
          'imageId': this.currentImage.id
        }),
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to create thumbnail');
      }

      // Show success message
      if (result.thumbnail) {
        const thumbInfo = `${result.thumbnail.width}x${result.thumbnail.height}, ${this.formatFileSize(result.thumbnail.fileLength)}`;
        this.editor.showToast(`Thumbnail created successfully! Dimensions: ${thumbInfo}`, 'success');

        // Reload the image to update thumbnail info
        this.currentImage.hasThumbnail = true;
        this.currentImage.thumbnailUrl = result.thumbnail.url;
        this.currentImage.thumbnailWidth = result.thumbnail.width;
        this.currentImage.thumbnailHeight = result.thumbnail.height;

        // Refresh the library to show thumbnail
        if (this.editor.imageLibrary) {
          this.editor.imageLibrary.loadImages(false, true);
        }
      } else {
        this.editor.showToast('Thumbnail created successfully!', 'success');
      }

    } catch (error) {
      console.error('Error creating thumbnail:', error);
      alert('Failed to create thumbnail: ' + error.message);
    } finally {
      // Restore button state
      const btn = document.getElementById('create-thumbnail-btn');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-regular fa-image"></i> Thumbnail';
      }
    }
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Disable image editing tools
   */
  disableTools() {
    const toolButtons = document.querySelectorAll('#image-tools .tool-btn');
    toolButtons.forEach(btn => {
      btn.disabled = true;
    });
  }

  /**
   * Get current image data
   */
  getCurrentImage() {
    return this.currentImage;
  }

  /**
   * Zoom in on the image
   */
  zoomIn() {
    this.zoomLevel = Math.min(this.zoomLevel + 0.1, 3);
    this.updateCanvasScale();
  }

  /**
   * Zoom out from the image
   */
  zoomOut() {
    this.zoomLevel = Math.max(this.zoomLevel - 0.1, 0.1);
    this.updateCanvasScale();
  }

  /**
   * Zoom to fit the image in the container
   */
  zoomToFit() {
    this.zoomLevel = 1;
    this.updateCanvasScale();
  }

  /**
   * Zoom to actual size (1:1 pixels)
   */
  zoomActualSize() {
    this.zoomLevel = 1;
    // Remove any scaling constraints
    if (this.canvas) {
      this.canvas.style.maxWidth = 'none';
      this.canvas.style.maxHeight = 'none';
      this.canvas.style.width = this.canvas.width + 'px';
      this.canvas.style.height = this.canvas.height + 'px';
    }
    if (this.canvasContainer) {
      this.canvasContainer.style.alignItems = 'flex-start';
      this.canvasContainer.style.justifyContent = 'center';
    }
  }

  /**
   * Update canvas scale based on zoom level
   */
  updateCanvasScale() {
    if (!this.canvas || !this.canvasContainer || !this.canvas.width || !this.canvas.height) return;

    console.log("Updating canvas scale, zoom level:", this.zoomLevel);

    // Ensure container is centered for equal padding on all sides
    if (this.zoomLevel <= 1) {
      this.canvasContainer.style.alignItems = 'center';
    } else {
      this.canvasContainer.style.alignItems = 'flex-start';
    }
    this.canvasContainer.style.justifyContent = 'center';

    const containerWidth = this.canvasContainer.clientWidth - 20; // Account for padding
    const containerHeight = this.canvasContainer.clientHeight - 20;

    // Calculate scale to fit in container
    const maxScaleX = containerWidth / this.canvas.width;
    const maxScaleY = containerHeight / this.canvas.height;
    const maxScale = Math.min(maxScaleX, maxScaleY, 1); // Don't exceed container

    // Apply zoom level
    const finalScale = maxScale * this.zoomLevel;

    this.canvas.style.maxWidth = 'none';
    this.canvas.style.maxHeight = 'none';
    this.canvas.style.width = (this.canvas.width * finalScale) + 'px';
    this.canvas.style.height = (this.canvas.height * finalScale) + 'px';
  }

  /**
   * Show the scale down dialog
   */
  showScaleDownDialog() {
    const panel = document.getElementById('scale-down-panel');
    if (panel && panel.style.display !== 'none') {
      this.closeOperationPanel('scale-down-panel');
      return;
    }

    if (!this.currentImage) {
      alert('No image loaded');
      return;
    }

    if (this.cropMode) {
      this.cancelCrop();
    }
    this.openOperationPanel('scale-down-panel', 'scale-down-btn');

    // Reset slider
    const slider = document.getElementById('scale-percentage');
    if (slider) {
      slider.value = 50;
      document.getElementById('scale-percentage-display').textContent = '50%';
    }

    // Update preview
    this.updateScaleDownPreview();
  }

  /**
   * Update the scale down preview with current dimensions
   */
  updateScaleDownPreview() {
    const percentage = parseInt(document.getElementById('scale-percentage').value, 10);
    
    // Get original dimensions
    const originalWidth = this.currentImageElement.width;
    const originalHeight = this.currentImageElement.height;

    // Calculate new dimensions
    const newWidth = Math.round(originalWidth * percentage / 100);
    const newHeight = Math.round(originalHeight * percentage / 100);

    const originalElement = document.getElementById('scale-original-dimensions');
    if (originalElement) {
      originalElement.textContent = `${originalWidth} × ${originalHeight}`;
    }

    // Update preview text
    const previewElement = document.getElementById('scale-result-dimensions');
    if (previewElement) {
      previewElement.textContent = `${newWidth} × ${newHeight}`;
    }

    document.querySelectorAll('[data-scale-percentage]').forEach(button => {
      button.classList.toggle('active', Number.parseInt(button.dataset.scalePercentage, 10) === percentage);
    });
  }

  /**
   * Apply the scale down transformation
   */
  async applyScaleDown() {
    if (!this.currentImage || !this.currentImage.id) {
      console.error('No image loaded to scale');
      return;
    }

    const percentage = parseInt(document.getElementById('scale-percentage').value, 10);

    // Validate percentage
    if (percentage >= 100) {
      alert('Scale percentage must be less than 100%');
      return;
    }

    if (percentage < 10) {
      alert('Scale percentage must be at least 10%');
      return;
    }

    if (!confirm('Scale this image now? This will create a new version immediately.')) {
      return;
    }

    console.log('Scaling down image to ' + percentage + '%');

    try {
      // Show loading state
      const applyBtn = document.getElementById('apply-scale-btn');
      if (applyBtn) {
        applyBtn.disabled = true;
        applyBtn.innerHTML = '<i class="fa-regular fa-spinner fa-spin"></i> Scaling...';
      }

      const response = await fetch(`${this.editor.config.apiBaseUrl}/imageScaleDown`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          'token': this.editor.config.token,
          'imageId': this.currentImage.id,
          'scalePercentage': percentage
        }),
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to scale image');
      }

      // Show success message
      this.editor.showToast(`Image scaled down successfully to ${percentage}%!`, 'success');

      this.closeOperationPanel('scale-down-panel');

      // Reload the image to show scaled version
      await this.loadImage(this.currentImage.id);
      
      // Refresh the image versions list
      await this.editor.imageProperties.loadVersions();

    } catch (error) {
      console.error('Error scaling image:', error);
      alert('Failed to scale image: ' + error.message);
    } finally {
      // Restore button state
      const applyBtn = document.getElementById('apply-scale-btn');
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.innerHTML = 'Scale Image';
      }
    }
  }

  /**
   * Handle image drop event
   */
  async handleImageDrop(event) {
    const files = event.dataTransfer.files;
    
    if (!files || files.length === 0) {
      console.log('No files dropped');
      return;
    }

    // Filter for image files only
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
      alert('Please drop only image files.');
      return;
    }

    console.log(`Dropped ${imageFiles.length} image file(s)`);

    // Upload the images using the editor's upload mechanism
    try {
      await this.editor.uploadDroppedImages(imageFiles);
    } catch (error) {
      console.error('Error handling dropped images:', error);
      alert('Failed to upload images. Please try again.');
    }
  }
}
