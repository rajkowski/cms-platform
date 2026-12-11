/**
 * HoverOverlay - Manages visual rendering of hover outlines and action buttons
 * 
 * Creates and positions hover outline elements and action buttons without
 * affecting page layout. Uses absolute positioning to avoid layout reflow.
 * 
 * Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.4, 4.1, 4.2, 4.4, 4.5, 4.6
 */
class HoverOverlay {

  /**
   * Initialize the hover overlay manager
   */
  constructor(options) {
    const opts = options || {};
    this.outlineElement = null;
    // Track locked element
    this.lockedOutlineElement = null; // Separate outline for locked (selected) element
    this.lockedElement = null;
    this.lockedElementType = null;
    this.lockedOutlinePosition = null;
    
    this.actionButtonElement = null;
    this.parentActionButtonElement = null;
    this.isOutlineVisible = false;
    this.isButtonVisible = false;
    this.errorCount = 0;
    this.maxErrors = 10; // Maximum errors before disabling

    // Context (supports iframe documents)
    this.doc = opts.document || (typeof document !== 'undefined' ? document : null);
    this.win = opts.window || (typeof globalThis !== 'undefined' ? globalThis.window : (typeof window !== 'undefined' ? window : null));

    // Iframe context for proper event handling
    this.iframeElement = opts.iframeElement || null;
    this.iframeDoc = null;
    this.iframeWin = null;
    if (this.iframeElement && this.iframeElement.contentDocument) {
      this.iframeDoc = this.iframeElement.contentDocument;
      this.iframeWin = this.iframeElement.contentWindow;
    }

    // Track current element for dynamic repositioning
    this.currentElement = null;
    this.currentElementType = null;
    this.currentOutlinePosition = null;

    // Click handler for clickable outlines (row/column)
    this._outlineClickHandler = null;

    // MutationObserver for tracking DOM changes
    this._mutationObserver = null;
    this._isObservingMutations = false;

    // Event callbacks (set by PreviewHoverManager)
    this.onActionButtonClick = null;
    this.onActionButtonLeave = null;
    this.onParentActionButtonClick = null;

    // Bind event handlers
    this._onButtonClick = this._onButtonClick.bind(this);
    this._onParentButtonClick = this._onParentButtonClick.bind(this);
    this._onScrollOrResize = this._onScrollOrResize.bind(this);
    this._onMutation = this._onMutation.bind(this);

    // Throttle scroll/resize updates
    this._scrollResizeThrottle = null;
    this._isListeningForScrollResize = false;
    this._mutationThrottle = null;
  }

  /**
   * Set up scroll and resize listeners for dynamic outline adjustment
   * Handles both parent window and iframe contexts
   * @private
   */
  _setupScrollResizeListeners() {
    if (this._isListeningForScrollResize) {
      return;
    }

    // Listen on parent window
    if (this.win) {
      this.win.addEventListener('scroll', this._onScrollOrResize, true);
      this.win.addEventListener('resize', this._onScrollOrResize, true);
    }

    // Also listen on iframe window if present
    if (this.iframeWin && this.iframeWin !== this.win) {
      this.iframeWin.addEventListener('scroll', this._onScrollOrResize, true);
      this.iframeWin.addEventListener('resize', this._onScrollOrResize, true);
    }

    // Listen on iframe document for scroll events
    if (this.iframeDoc && this.iframeDoc !== this.doc) {
      this.iframeDoc.addEventListener('scroll', this._onScrollOrResize, true);
    }

    this._isListeningForScrollResize = true;
  }

  /**
   * Remove scroll and resize listeners
   * @private
   */
  _removeScrollResizeListeners() {
    if (!this._isListeningForScrollResize) {
      return;
    }

    // Remove from parent window
    if (this.win) {
      this.win.removeEventListener('scroll', this._onScrollOrResize, true);
      this.win.removeEventListener('resize', this._onScrollOrResize, true);
    }

    // Remove from iframe window
    if (this.iframeWin && this.iframeWin !== this.win) {
      this.iframeWin.removeEventListener('scroll', this._onScrollOrResize, true);
      this.iframeWin.removeEventListener('resize', this._onScrollOrResize, true);
    }

    // Remove from iframe document
    if (this.iframeDoc && this.iframeDoc !== this.doc) {
      this.iframeDoc.removeEventListener('scroll', this._onScrollOrResize, true);
    }

    this._isListeningForScrollResize = false;
  }

  /**
   * Handle scroll or resize events - update outline position
   * @private
   */
  _onScrollOrResize() {
    // Throttle updates to avoid excessive redraws
    if (this._scrollResizeThrottle) {
      clearTimeout(this._scrollResizeThrottle);
    }

    this._scrollResizeThrottle = setTimeout(() => {
      if (this.currentElement && this.isOutlineVisible) {
        try {
          const newPosition = this.calculateOutlinePosition(this.currentElement);
          if (newPosition && this._isValidPosition(newPosition)) {
            this.currentOutlinePosition = newPosition;
            if (this.outlineElement) {
              this._positionOutline(this.outlineElement, newPosition);
            }

            // Update button position if visible
            if (this.isButtonVisible && this.actionButtonElement) {
              const buttonPos = this.calculateButtonPosition(newPosition, this.currentElementType);
              if (buttonPos && this._isValidPosition(buttonPos)) {
                this._positionButton(this.actionButtonElement, buttonPos);
              }
            }
          }
        } catch (error) {
          console.error('HoverOverlay: Error updating outline on scroll/resize:', error);
        }
      }
    }, 16); // 16ms for 60fps
  }

  /**
   * Set up MutationObserver to detect DOM changes that affect element size/position
   * @private
   */
  _setupMutationObserver() {
    if (this._isObservingMutations || !this.currentElement) {
      return;
    }

    // Check if MutationObserver is available
    const MutationObserverConstructor = (this.win && this.win.MutationObserver) ||
      (this.iframeWin && this.iframeWin.MutationObserver) ||
      (typeof MutationObserver !== 'undefined' ? MutationObserver : null);

    if (!MutationObserverConstructor) {
      console.debug('HoverOverlay: MutationObserver not available');
      return;
    }

    try {
      this._mutationObserver = new MutationObserverConstructor(this._onMutation);

      // Observe the current element and its ancestors for changes
      const observeTarget = this.currentElement.ownerDocument || this.iframeDoc || this.doc;
      if (observeTarget && observeTarget.body) {
        this._mutationObserver.observe(observeTarget.body, {
          attributes: true,
          childList: true,
          subtree: true,
          attributeFilter: ['style', 'class']
        });
        this._isObservingMutations = true;
        console.debug('HoverOverlay: MutationObserver started');
      }
    } catch (error) {
      console.error('HoverOverlay: Error setting up MutationObserver:', error);
    }
  }

  /**
   * Remove MutationObserver
   * @private
   */
  _removeMutationObserver() {
    if (this._mutationObserver) {
      try {
        this._mutationObserver.disconnect();
        this._mutationObserver = null;
        this._isObservingMutations = false;
        console.debug('HoverOverlay: MutationObserver stopped');
      } catch (error) {
        console.error('HoverOverlay: Error removing MutationObserver:', error);
      }
    }
  }

  /**
   * Handle DOM mutations - update outline when element changes
   * @private
   * @param {MutationRecord[]} mutations - Array of mutation records
   */
  _onMutation(mutations) {
    // Throttle mutation updates to avoid excessive processing
    if (this._mutationThrottle) {
      return; // Already scheduled
    }

    this._mutationThrottle = setTimeout(() => {
      this._mutationThrottle = null;

      if (!this.currentElement || !this.isOutlineVisible) {
        return;
      }

      // Check if mutations affect the current element or its ancestors
      let shouldUpdate = false;
      for (const mutation of mutations) {
        const target = mutation.target;

        // Check if the mutation affects our tracked element
        if (target === this.currentElement ||
          this.currentElement.contains(target) ||
          (target.contains && target.contains(this.currentElement))) {
          shouldUpdate = true;
          break;
        }
      }

      if (shouldUpdate) {
        try {
          const newPosition = this.calculateOutlinePosition(this.currentElement);
          if (newPosition && this._isValidPosition(newPosition)) {
            this.currentOutlinePosition = newPosition;
            if (this.outlineElement) {
              this._positionOutline(this.outlineElement, newPosition);
            }

            // Update button position if visible
            if (this.isButtonVisible && this.actionButtonElement && this.currentElementType === 'widget') {
              const buttonPos = this.calculateButtonPosition(newPosition, this.currentElementType);
              if (buttonPos && this._isValidPosition(buttonPos)) {
                this._positionButton(this.actionButtonElement, buttonPos);
              }
            }

            console.debug('HoverOverlay: Outline updated due to DOM mutation');
          }
        } catch (error) {
          console.error('HoverOverlay: Error updating outline on mutation:', error);
        }
      }
    }, 50); // 50ms throttle for mutations (less frequent than scroll)
  }

  /**
   * Show outline around the specified element
   * @param {Element} element - DOM element to outline
   * @param {string} type - Element type ('widget', 'column', 'row')
   */
  showOutline(element, type) {
    if (!element) {
      console.debug('HoverOverlay: No element provided to showOutline');
      return;
    }

    // Check if we've exceeded error threshold
    if (this.errorCount >= this.maxErrors) {
      console.warn('HoverOverlay: Too many errors, outline functionality disabled');
      return;
    }

    // Validate element is still in DOM
    if (!this.doc || !this.doc.contains || !this.doc.contains(element)) {
      console.debug('HoverOverlay: Element is no longer in DOM');
      return;
    }

    try {
      // Store current element for dynamic repositioning
      this.currentElement = element;
      this.currentElementType = type;

      // Calculate outline position
      const position = this.calculateOutlinePosition(element);
      if (!position) {
        console.debug('HoverOverlay: Could not calculate position for element');
        return;
      }

      // Validate position values
      if (!this._isValidPosition(position)) {
        console.warn('HoverOverlay: Invalid position calculated:', position);
        return;
      }

      // Store position for scroll/resize updates
      this.currentOutlinePosition = position;

      // Implement singleton pattern - ensure only one outline exists
      this._ensureSingleOutline();

      // Create or update outline element
      if (!this.outlineElement) {
        this.outlineElement = this._createOutlineElement();
        if (!this.outlineElement) {
          console.error('HoverOverlay: Failed to create outline element');
          return;
        }
      }

      // Position and style the outline
      this._positionOutline(this.outlineElement, position);
      this.applyOutlineStyle(this.outlineElement, type);

      // Set up click handler for row/column outlines (they're clickable anywhere)
      this._setupOutlineClickHandler(type);

      // Add to DOM if not already present
      if (!this.outlineElement.parentNode) {
        const parentBody = this.doc && this.doc.body ? this.doc.body : null;
        const success = this._insertElementIntoDOM(this.outlineElement, parentBody);
        if (!success) {
          console.error('HoverOverlay: Failed to insert outline into DOM');
          return;
        }
      }

      // Set up scroll/resize listeners for dynamic positioning
      this._setupScrollResizeListeners();

      // Set up mutation observer to detect DOM changes
      this._setupMutationObserver();

      this.isOutlineVisible = true;
      console.debug('HoverOverlay: Outline shown successfully');
    } catch (error) {
      console.error('HoverOverlay: Error showing outline:', error);
      this._handleError('Error in showOutline', error);
    }
  }

  /**
   * Show outline using bounding box coordinates (for iframe communication)
   * @param {Object} boundingBox - Bounding box with top, left, width, height
   * @param {string} type - Element type ('widget', 'column', 'row')
   * @param {HTMLElement} iframeElement - The iframe element (for offset calculation)
   */
  showOutlineFromBox(boundingBox, type, iframeElement) {
    if (!boundingBox) {
      console.debug('HoverOverlay: No bounding box provided');
      return;
    }

    if (this.errorCount >= this.maxErrors) {
      console.warn('HoverOverlay: Too many errors, outline functionality disabled');
      return;
    }

    try {
      // Ensure only one outline exists
      this._ensureSingleOutline();

      // Create outline element if needed
      if (!this.outlineElement) {
        this.outlineElement = this._createOutlineElement();
        if (!this.outlineElement) {
          console.error('HoverOverlay: Failed to create outline element');
          return;
        }
      }

      this._positionFixedOutline(this.outlineElement, boundingBox, iframeElement);

      // Apply type-specific styling
      this.applyOutlineStyle(this.outlineElement, type);

      // Set up click handler for row/column outlines (they're clickable anywhere)
      this._setupOutlineClickHandler(type);

      // Add to DOM if not already present
      if (!this.outlineElement.parentNode) {
        const parentBody = this.doc && this.doc.body ? this.doc.body : null;
        const success = this._insertElementIntoDOM(this.outlineElement, parentBody);
        if (!success) {
          console.error('HoverOverlay: Failed to insert outline into DOM');
          return;
        }
      }

      this.isOutlineVisible = true;
      console.debug('HoverOverlay: Outline shown from bounding box');
    } catch (error) {
      console.error('HoverOverlay: Error showing outline from box:', error);
      this._handleError('Error in showOutlineFromBox', error);
    }
  }

  /**
   * Render action button using bounding box coordinates (for iframe communication)
   * Only widgets get action buttons - rows and columns are clicked directly
   * @param {Object} boundingBox - Bounding box with top, left, width, height
   * @param {string} type - Element type ('widget', 'column', 'row')
   * @param {HTMLElement} iframeElement - The iframe element (for offset calculation)
   */
  renderActionButtonFromBox(boundingBox, type, iframeElement, label, moveState, canEditContent = false) {
    // Render buttons for all types to avoid relying on outline click areas
    if (!boundingBox) {
      console.debug('HoverOverlay: Missing bounding box for button');
      return;
    }

    if (this.errorCount >= this.maxErrors) {
      console.warn('HoverOverlay: Too many errors, button functionality disabled');
      return;
    }

    try {
      const viewportBox = this._toViewportBox(boundingBox, iframeElement);

      // Remove existing button
      this.removeActionButton();

      // Create button element
      this.actionButtonElement = this._createActionButtonElement(type, label, moveState, canEditContent);
      if (!this.actionButtonElement) {
        console.error('HoverOverlay: Failed to create action button');
        return;
      }

      // Add to DOM
      const parentBody = this.doc && this.doc.body ? this.doc.body : null;
      const success = this._insertElementIntoDOM(this.actionButtonElement, parentBody);
      if (!success) {
        console.error('HoverOverlay: Failed to insert action button into DOM');
        return;
      }

      const buttonWidth = this.actionButtonElement.offsetWidth || this._getActionButtonWidth(type);
      const buttonPosition = this._calculateFixedButtonPosition(
        viewportBox,
        iframeElement,
        buttonWidth,
        0
      );
      this.actionButtonElement.style.position = 'fixed';
      this.actionButtonElement.style.top = buttonPosition.top + 'px';
      this.actionButtonElement.style.left = buttonPosition.left + 'px';
      this.actionButtonElement.style.display = buttonPosition.visible ? '' : 'none';

      this.isButtonVisible = true;
      console.debug('HoverOverlay: Action button rendered from bounding box');
    } catch (error) {
      console.error('HoverOverlay: Error rendering action button from box:', error);
      this._handleError('Error in renderActionButtonFromBox', error);
    }
  }

  /**
   * Set up action button click callback
   * @param {Function} callback - Callback function to call on button click
   */
  setActionButtonClickCallback(callback) {
    this.onActionButtonClick = callback;
  }

  setParentActionButtonClickCallback(callback) {
    this.onParentActionButtonClick = callback;
  }

  /**
   * Hide the current outline
   */
  hideOutline() {
    // Remove click handler if present
    if (this._outlineClickHandler && this.outlineElement) {
      this.outlineElement.removeEventListener('click', this._outlineClickHandler);
      this._outlineClickHandler = null;
    }

    // Clean up scroll/resize listeners
    this._removeScrollResizeListeners();

    // Clear throttled scroll/resize timer
    if (this._scrollResizeThrottle) {
      clearTimeout(this._scrollResizeThrottle);
      this._scrollResizeThrottle = null;
    }

    // Clean up mutation observer
    this._removeMutationObserver();

    // Clear throttled mutation timer
    if (this._mutationThrottle) {
      clearTimeout(this._mutationThrottle);
      this._mutationThrottle = null;
    }

    // Clear current element reference
    this.currentElement = null;
    this.currentElementType = null;
    this.currentOutlinePosition = null;

    if (this.outlineElement && this.outlineElement.parentNode) {
      try {
        // Verify element is still in DOM before attempting removal
        if (this.doc && this.doc.contains && this.doc.contains(this.outlineElement)) {
          this.outlineElement.parentNode.removeChild(this.outlineElement);
          console.debug('HoverOverlay: Outline hidden successfully');
        } else {
          console.debug('HoverOverlay: Outline element was already removed from DOM');
        }
      } catch (error) {
        console.error('HoverOverlay: Error hiding outline:', error);
        this._handleError('Error in hideOutline', error);

        // Try alternative removal method
        try {
          if (this.outlineElement.remove) {
            this.outlineElement.remove();
          }
        } catch (removeError) {
          console.error('HoverOverlay: Alternative removal method also failed:', removeError);
        }
      }
    }
    this.isOutlineVisible = false;
  }

  /**
   * Render action button for the current outline
   * Only widgets get action buttons - rows and columns are clicked directly
   * @param {Element} element - DOM element the button is associated with
   * @param {string} type - Element type ('widget', 'column', 'row')
   */
  renderActionButton(element, type) {
    // Only render buttons for widgets - rows and columns are clicked directly
    if (type === 'column' || type === 'row') {
      console.debug(`HoverOverlay: Skipping button for ${type} - click outline instead`);
      return;
    }

    if (!element || !this.outlineElement) {
      console.debug('HoverOverlay: Missing element or outline for button rendering');
      return;
    }

    // Check if we've exceeded error threshold
    if (this.errorCount >= this.maxErrors) {
      console.warn('HoverOverlay: Too many errors, button functionality disabled');
      return;
    }

    try {
      // Calculate button position
      const outlinePosition = this.calculateOutlinePosition(element);
      if (!outlinePosition) {
        console.debug('HoverOverlay: Could not calculate outline position for button');
        return;
      }

      const buttonPosition = this.calculateButtonPosition(outlinePosition, type);
      if (!buttonPosition || !this._isValidPosition(buttonPosition)) {
        console.warn('HoverOverlay: Invalid button position calculated:', buttonPosition);
        return;
      }

      // Implement singleton pattern - ensure only one button exists
      this._ensureSingleButton();

      // Create or update button element
      if (!this.actionButtonElement) {
        this.actionButtonElement = this._createActionButtonElement(type);
        if (!this.actionButtonElement) {
          console.error('HoverOverlay: Failed to create action button element');
          return;
        }
      }

      // Position the button
      this._positionButton(this.actionButtonElement, buttonPosition);

      // Add to DOM if not already present
      if (!this.actionButtonElement.parentNode) {
        const parentBody = this.doc && this.doc.body ? this.doc.body : null;
        const success = this._insertElementIntoDOM(this.actionButtonElement, parentBody);
        if (!success) {
          console.error('HoverOverlay: Failed to insert button into DOM');
          return;
        }
      }

      this.isButtonVisible = true;
      console.debug('HoverOverlay: Action button rendered successfully');
    } catch (error) {
      console.error('HoverOverlay: Error rendering action button:', error);
      this._handleError('Error in renderActionButton', error);
    }
  }

  /**
   * Remove the action button
   */
  removeActionButton() {
    if (this.actionButtonElement && this.actionButtonElement.parentNode) {
      try {
        // Verify element is still in DOM before attempting removal
        if (this.doc && this.doc.contains && this.doc.contains(this.actionButtonElement)) {
          this.actionButtonElement.parentNode.removeChild(this.actionButtonElement);
          console.debug('HoverOverlay: Action button removed successfully');
        } else {
          console.debug('HoverOverlay: Action button was already removed from DOM');
        }
      } catch (error) {
        console.error('HoverOverlay: Error removing action button:', error);
        this._handleError('Error in removeActionButton', error);

        // Try alternative removal method
        try {
          if (this.actionButtonElement.remove) {
            this.actionButtonElement.remove();
          }
        } catch (removeError) {
          console.error('HoverOverlay: Alternative button removal method also failed:', removeError);
        }
      }
    }
    this.isButtonVisible = false;
    this.removeParentActionButton();
  }

  renderParentActionButtonFromBox(boundingBox, type, iframeElement, label = null, moveState = null) {
    if (type === 'row' || !boundingBox) {
      this.removeParentActionButton();
      return;
    }

    const viewportBox = this._toViewportBox(boundingBox, iframeElement);

    this.removeParentActionButton();
    this.parentActionButtonElement = document.createElement('div');
    const parentCssType = type === 'widget' ? 'column' : 'row';
    this.parentActionButtonElement.className = `preview-hover-button preview-hover-parent-button preview-hover-button--${parentCssType}`;

    const parents = type === 'widget' ? ['row', 'column'] : ['row'];
    parents.forEach(parentType => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preview-toolbar-button';
      button.dataset.parentType = parentType;
      const label = parentType === 'row' ? 'Section' : 'Column';
      button.setAttribute('aria-label', `Select ${label}`);
      button.title = `Select ${label}`;
      button.innerHTML = `<i class="fas fa-${parentType === 'row' ? 'layer-group' : 'table-columns'}" aria-hidden="true"></i>`;
      button.addEventListener('click', this._onParentButtonClick);
      this.parentActionButtonElement.appendChild(button);
    });

    const typeLabel = label || (type.charAt(0).toUpperCase() + type.slice(1));
    this.parentActionButtonElement.appendChild(this._createMoveControl(type, typeLabel, moveState, true));
    this.parentActionButtonElement.appendChild(this._createAddControl(type, typeLabel, true));
    this.parentActionButtonElement.addEventListener('click', this._onButtonClick);

    const parentBody = this.doc && this.doc.body ? this.doc.body : null;
    this._insertElementIntoDOM(this.parentActionButtonElement, parentBody);
    const buttonWidth = this.parentActionButtonElement.offsetWidth;
    const actionButtonWidth = this.actionButtonElement
      ? this.actionButtonElement.offsetWidth
      : this._getActionButtonWidth(type);
    const buttonPosition = this._calculateFixedButtonPosition(
      viewportBox,
      iframeElement,
      buttonWidth,
      actionButtonWidth + 6
    );
    this.parentActionButtonElement.style.position = 'fixed';
    this.parentActionButtonElement.style.top = buttonPosition.top + 'px';
    this.parentActionButtonElement.style.left = buttonPosition.left + 'px';
    this.parentActionButtonElement.style.display = buttonPosition.visible ? '' : 'none';
  }

  removeParentActionButton() {
    if (this.parentActionButtonElement && this.parentActionButtonElement.parentNode) {
      this.parentActionButtonElement.remove();
    }
    this.parentActionButtonElement = null;
  }

  /**
   * Calculate outline position based on element bounding box
   * @param {Element} element - Target element
   * @returns {Object|null} Position object with top, left, width, height
   */
  calculateOutlinePosition(element) {
    if (!element || typeof element.getBoundingClientRect !== 'function') {
      console.debug('HoverOverlay: Invalid element provided to calculateOutlinePosition');
      return null;
    }

    try {
      const rect = element.getBoundingClientRect();

      // Validate bounding rect
      if (!rect || typeof rect.top !== 'number' || typeof rect.left !== 'number' ||
        typeof rect.width !== 'number' || typeof rect.height !== 'number') {
        console.warn('HoverOverlay: Invalid bounding rect returned:', rect);
        return null;
      }

      // Check for zero or negative dimensions
      if (rect.width <= 0 || rect.height <= 0) {
        console.debug('HoverOverlay: Element has zero or negative dimensions:', rect);
        return null;
      }

      // Get scroll offsets safely
      const scrollX = (this.win && this.win.pageXOffset) || (this.doc && this.doc.documentElement && this.doc.documentElement.scrollLeft) || 0;
      const scrollY = (this.win && this.win.pageYOffset) || (this.doc && this.doc.documentElement && this.doc.documentElement.scrollTop) || 0;

      const position = {
        top: rect.top + scrollY,
        left: rect.left + scrollX,
        width: rect.width,
        height: rect.height
      };

      // Validate final position
      if (!this._isValidPosition(position)) {
        console.warn('HoverOverlay: Calculated invalid position:', position);
        return null;
      }

      return position;
    } catch (error) {
      console.error('HoverOverlay: Error calculating outline position:', error);
      this._handleError('Error in calculateOutlinePosition', error);
      return null;
    }
  }

  /**
   * Calculate button position relative to outline
   * @param {Object} outlinePosition - Outline position object
   * @param {string} type - Element type for consistent positioning
   * @returns {Object} Button position with top, left, placement
   */
  calculateButtonPosition(outlinePosition, type) {
    if (!outlinePosition || !this._isValidPosition(outlinePosition)) {
      console.debug('HoverOverlay: Invalid outline position provided to calculateButtonPosition');
      return null;
    }

    try {
      // Use larger button size and better offset for improved visibility
      const buttonSize = 36;
      const buttonWidth = this._getActionButtonWidth(type);
      const offsetFromEdge = 6; // Offset from outline edge

      // Get viewport dimensions
      const viewportWidth = (this.win && this.win.innerWidth) || (this.doc && this.doc.documentElement && this.doc.documentElement.clientWidth) || 0;
      const viewportHeight = (this.win && this.win.innerHeight) || (this.doc && this.doc.documentElement && this.doc.documentElement.clientHeight) || 0;

      // Calculate available space in each direction
      const spaceLeft = outlinePosition.left;
      const spaceBottom = viewportHeight - (outlinePosition.top + outlinePosition.height);

      // Default position: top-right corner with smart fallback
      let position = {
        top: Math.max(0, outlinePosition.top - offsetFromEdge - (buttonSize / 2)),
        left: Math.max(0, outlinePosition.left + outlinePosition.width - buttonWidth - offsetFromEdge),
        placement: 'top-right'
      };

      // If button would go off the right edge and there's space on left, move it
      if (position.left + buttonWidth > viewportWidth && spaceLeft > buttonWidth + 10) {
        position.left = outlinePosition.left + offsetFromEdge;
        position.placement = 'top-left';
      }

      // If button would go off the top and there's space at bottom, move it
      if (position.top < 0 && spaceBottom > buttonSize + 10) {
        position.top = outlinePosition.top + outlinePosition.height + offsetFromEdge - (buttonSize / 2);
        position.placement = position.placement.replace('top', 'bottom');
      }

      // Clamp to viewport bounds as last resort
      position.top = Math.max(0, Math.min(position.top, viewportHeight - buttonSize));
      position.left = Math.max(0, Math.min(position.left, viewportWidth - buttonWidth));

      return position;
    } catch (error) {
      console.error('HoverOverlay: Error calculating button position:', error);
      this._handleError('Error in calculateButtonPosition', error);
      return null;
    }
  }

  /**
   * Convert iframe-local coordinates to parent-viewport coordinates.
   * @private
   */
  _toViewportBox(boundingBox, iframeElement) {
    const box = {
      top: boundingBox.top,
      left: boundingBox.left,
      width: boundingBox.width,
      height: boundingBox.height
    };

    if (!iframeElement || typeof iframeElement.getBoundingClientRect !== 'function') {
      return box;
    }

    const iframeRect = iframeElement.getBoundingClientRect();
    const iframeWin = iframeElement.contentWindow;
    const contentWidth = iframeRect.width || iframeElement.clientWidth;
    const contentHeight = iframeRect.height || iframeElement.clientHeight;
    const innerWidth = iframeWin && iframeWin.innerWidth ? iframeWin.innerWidth : contentWidth;
    const innerHeight = iframeWin && iframeWin.innerHeight ? iframeWin.innerHeight : contentHeight;
    const scaleX = innerWidth ? contentWidth / innerWidth : 1;
    const scaleY = innerHeight ? contentHeight / innerHeight : 1;
    const borderLeft = (iframeElement.clientLeft || 0) * scaleX;
    const borderTop = (iframeElement.clientTop || 0) * scaleY;

    return {
      top: iframeRect.top + borderTop + box.top * scaleY,
      left: iframeRect.left + borderLeft + box.left * scaleX,
      width: box.width * scaleX,
      height: box.height * scaleY
    };
  }

  /**
   * Keep selection controls anchored to, and visible within, the preview viewport.
   * @private
   */
  _calculateFixedButtonPosition(viewportBox, iframeElement, buttonWidth, additionalLeftOffset) {
    const buttonHeight = 36;
    const viewportWidth = (this.win && this.win.innerWidth) || Number.MAX_SAFE_INTEGER;
    const viewportHeight = (this.win && this.win.innerHeight) || Number.MAX_SAFE_INTEGER;
    const iframeRect = iframeElement && typeof iframeElement.getBoundingClientRect === 'function'
      ? iframeElement.getBoundingClientRect()
      : { top: 0, left: 0, right: viewportWidth, bottom: viewportHeight };
    const visibleTop = Math.max(0, iframeRect.top);
    const visibleLeft = Math.max(0, iframeRect.left);
    const visibleRight = Math.min(viewportWidth, iframeRect.right);
    const visibleBottom = Math.min(viewportHeight, iframeRect.bottom);
    const visible = viewportBox.left + viewportBox.width >= visibleLeft &&
      viewportBox.left <= visibleRight &&
      viewportBox.top + viewportBox.height >= visibleTop &&
      viewportBox.top <= visibleBottom;
    const offset = 6;

    return {
      top: Math.max(visibleTop, Math.min(
        viewportBox.top - offset - (buttonHeight / 2),
        visibleBottom - buttonHeight
      )),
      left: Math.max(visibleLeft, Math.min(
        viewportBox.left + viewportBox.width - buttonWidth - offset - additionalLeftOffset,
        visibleRight - buttonWidth
      )),
      visible
    };
  }

  _getActionButtonWidth(type) {
    return type === 'row' ? 266 : type === 'column' ? 306 : 328;
  }

  /**
   * Position and clip a fixed outline to the visible iframe viewport.
   * @private
   */
  _positionFixedOutline(outline, boundingBox, iframeElement) {
    const position = this._toViewportBox(boundingBox, iframeElement);
    outline.style.position = 'fixed';
    outline.style.top = position.top + 'px';
    outline.style.left = position.left + 'px';
    outline.style.width = position.width + 'px';
    outline.style.height = position.height + 'px';

    const viewportWidth = (this.win && this.win.innerWidth) || Number.MAX_SAFE_INTEGER;
    const viewportHeight = (this.win && this.win.innerHeight) || Number.MAX_SAFE_INTEGER;
    const iframeRect = iframeElement && typeof iframeElement.getBoundingClientRect === 'function'
      ? iframeElement.getBoundingClientRect()
      : { top: 0, left: 0, right: viewportWidth, bottom: viewportHeight };
    const clipLeft = Math.max(0, Math.max(iframeRect.left, 0) - position.left);
    const clipTop = Math.max(0, Math.max(iframeRect.top, 0) - position.top);
    const clipRight = Math.max(0, position.left + position.width - Math.min(iframeRect.right, viewportWidth));
    const clipBottom = Math.max(0, position.top + position.height - Math.min(iframeRect.bottom, viewportHeight));
    const isVisible = position.left + position.width > Math.max(iframeRect.left, 0) &&
      position.left < Math.min(iframeRect.right, viewportWidth) &&
      position.top + position.height > Math.max(iframeRect.top, 0) &&
      position.top < Math.min(iframeRect.bottom, viewportHeight);

    outline.style.display = isVisible ? '' : 'none';
    outline.style.clipPath = `inset(${clipTop}px ${clipRight}px ${clipBottom}px ${clipLeft}px)`;
    return position;
  }

  /**
   * Apply styling to outline element based on element type
   * @param {Element} outlineElement - Outline DOM element
   * @param {string} type - Element type ('widget', 'column', 'row')
   */
  applyOutlineStyle(outlineElement, type) {
    if (!outlineElement) {
      return;
    }

    // Base outline class
    outlineElement.className = 'preview-hover-outline';

    // Add type-specific class for potential customization
    outlineElement.classList.add(`preview-hover-outline--${type}`);
  }

  /**
   * Set up click handler on outline for row/column types
   * Rows and columns are clickable anywhere in their outline
   * Widgets are not clickable (only their cog button is)
   * @private
   * @param {string} type - Element type ('widget', 'column', 'row')
   */
  _setupOutlineClickHandler(type) {
    if (!this.outlineElement) {
      return;
    }

    // Remove any existing click handler
    if (this._outlineClickHandler) {
      this.outlineElement.removeEventListener('click', this._outlineClickHandler);
      this._outlineClickHandler = null;
    }

    // Only rows and columns are clickable (widgets use the cog button)
    if (type === 'column' || type === 'row') {
      this._outlineClickHandler = (event) => {
        // Prevent click from propagating to underlying elements
        event.stopPropagation();
        event.preventDefault();

        // Trigger the action button click callback
        if (this.onActionButtonClick) {
          this.onActionButtonClick(event);
        }

        console.debug(`HoverOverlay: ${type} outline clicked`);
      };

      this.outlineElement.addEventListener('click', this._outlineClickHandler);
    }
  }

  /**
   * Create outline DOM element
   * @private
   * @returns {Element} Outline element
   */
  _createOutlineElement() {
    const outline = document.createElement('div');
    outline.className = 'preview-hover-outline';
    return outline;
  }

  /**
   * Create action button DOM element
   * @private
   * @param {string} type - Element type ('widget', 'column', 'row') for styling
   * @returns {Element} Button element
   */
  _createActionButtonElement(type = 'widget', label = null, moveState = null, canEditContent = false) {
    const button = document.createElement('div');
    button.className = 'preview-hover-button preview-hover-button--toolbar preview-hover-button--labeled';

    // Add type-specific styling class
    button.classList.add(`preview-hover-button--${type}`);

    button.setAttribute('aria-label', `${type === 'row' ? 'Section' : type} toolbar`);

    // Store element type for later reference
    button.dataset.elementType = type;

    const typeLabel = label || (type === 'row' ? 'Section' : type.charAt(0).toUpperCase() + type.slice(1));
    const context = document.createElement('span');
    context.className = 'preview-hover-context';
    const contextIcon = document.createElement('i');
    contextIcon.className = `fas fa-${type === 'row' ? 'layer-group' : type === 'column' ? 'table-columns' : 'file-lines'}`;
    contextIcon.setAttribute('aria-hidden', 'true');
    const contextLabel = document.createElement('span');
    contextLabel.textContent = typeLabel;
    context.append(contextIcon, contextLabel);
    button.appendChild(context);

    if (type === 'row') {
      button.appendChild(this._createMoveControl(type, typeLabel, moveState));
      button.appendChild(this._createAddControl(type, typeLabel));
    }

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'preview-toolbar-button';
    edit.dataset.toolbarAction = 'edit';
    edit.title = `Edit properties`;
    edit.innerHTML = '<i class="fas fa-sliders" aria-hidden="true"></i><span>Properties</span>';
    button.appendChild(edit);

    if (type === 'widget' && canEditContent) {
      const editContent = document.createElement('button');
      editContent.type = 'button';
      editContent.className = 'preview-toolbar-button';
      editContent.dataset.toolbarAction = 'edit-content';
      editContent.title = 'Edit content';
      editContent.setAttribute('aria-label', 'Edit content');
      editContent.innerHTML = '<i class="fas fa-pen-to-square" aria-hidden="true"></i><span>Edit</span>';
      button.appendChild(editContent);
    }

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'preview-toolbar-button preview-toolbar-danger';
    remove.dataset.toolbarAction = 'delete';
    remove.title = `Delete ${typeLabel}`;
    remove.setAttribute('aria-label', `Delete ${typeLabel}`);
    remove.innerHTML = '<i class="fas fa-trash" aria-hidden="true"></i>';
    button.appendChild(remove);

    if (type === 'row' || type === 'widget') {
      const grip = document.createElement('span');
      grip.className = 'preview-toolbar-grip';
      grip.title = `Drag ${typeLabel}`;
      grip.setAttribute('aria-hidden', 'true');
      grip.innerHTML = '<i class="fas fa-grip-vertical" aria-hidden="true"></i>';
      button.appendChild(grip);
    }

    button.addEventListener('click', this._onButtonClick);

    // Add hover handlers to prevent flickering
    button.addEventListener('mouseenter', (e) => {
      e.stopPropagation();
      // Keep button visible when hovering over it
    });

    button.addEventListener('mouseleave', (e) => {
      // Only hide if not moving back to the outlined element
      const relatedTarget = e.relatedTarget;
      if (!relatedTarget || (!relatedTarget.hasAttribute('data-widget') &&
        !relatedTarget.hasAttribute('data-col-id') &&
        !relatedTarget.hasAttribute('data-row-id') &&
        !relatedTarget.closest('[data-widget], [data-col-id], [data-row-id]'))) {
        // Mouse left both button and element area, trigger cleanup
        setTimeout(() => {
          if (this.onActionButtonLeave) {
            this.onActionButtonLeave();
          }
        }, 50); // Small delay to allow for mouse movement
      }
    });

    return button;
  }

  _createMoveControl(type, typeLabel, moveState, iconOnly = false) {
    const move = document.createElement('details');
    move.className = 'preview-toolbar-menu';
    move.innerHTML = `
      <summary class="preview-toolbar-button" aria-label="Move ${typeLabel}" title="Move ${typeLabel}">
        <i class="fas fa-arrows-up-down" aria-hidden="true"></i>
        ${iconOnly ? '' : '<span>Move</span>'}
        <i class="fas fa-caret-down preview-toolbar-caret" aria-hidden="true"></i>
      </summary>
      <div class="preview-toolbar-popover" role="menu">
        <button type="button" class="preview-toolbar-menu-item" data-toolbar-action="move-previous" role="menuitem" ${moveState && moveState.previousDisabled ? 'disabled aria-disabled="true"' : ''}><i class="fas fa-arrow-${type === 'column' ? 'left' : 'up'}" aria-hidden="true"></i><span>Move ${type === 'column' ? 'left' : 'up'}</span></button>
        <button type="button" class="preview-toolbar-menu-item" data-toolbar-action="move-next" role="menuitem" ${moveState && moveState.nextDisabled ? 'disabled aria-disabled="true"' : ''}><i class="fas fa-arrow-${type === 'column' ? 'right' : 'down'}" aria-hidden="true"></i><span>Move ${type === 'column' ? 'right' : 'down'}</span></button>
      </div>
    `;
    this._setupPreviewControlMenu(move);
    return move;
  }

  _createAddControl(type, typeLabel, iconOnly = false) {
    if (type === 'widget') {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'preview-toolbar-button';
      add.dataset.toolbarAction = 'add';
      add.title = `Add widget after ${typeLabel}`;
      add.setAttribute('aria-label', 'Add widget');
      add.innerHTML = `<i class="fas fa-plus" aria-hidden="true"></i>${iconOnly ? '' : '<span>Add</span>'}`;
      return add;
    }

    const add = document.createElement('details');
    add.className = 'preview-toolbar-menu';
    add.innerHTML = `
      <summary class="preview-toolbar-button" aria-label="Add ${type === 'row' ? 'section' : 'column'}" title="Add ${type === 'row' ? 'section' : 'column'}">
        <i class="fas fa-plus" aria-hidden="true"></i>
        ${iconOnly ? '' : '<span>Add</span>'}
        <i class="fas fa-caret-down preview-toolbar-caret" aria-hidden="true"></i>
      </summary>
      <div class="preview-toolbar-popover" role="menu">
        <button type="button" class="preview-toolbar-menu-item" data-toolbar-action="add-before" role="menuitem"><i class="fas fa-arrow-${type === 'column' ? 'left' : 'up'}" aria-hidden="true"></i><span>${type === 'row' ? 'Section' : 'Column'} before</span></button>
        <button type="button" class="preview-toolbar-menu-item" data-toolbar-action="add-after" role="menuitem"><i class="fas fa-arrow-${type === 'column' ? 'right' : 'down'}" aria-hidden="true"></i><span>${type === 'row' ? 'Section' : 'Column'} after</span></button>
      </div>
    `;
    this._setupPreviewControlMenu(add);
    return add;
  }

  _setupPreviewControlMenu(menu) {
    const summary = menu.querySelector(':scope > summary');
    const popover = menu.querySelector(':scope > .preview-toolbar-popover');
    const hasEnabledItem = Array.from(menu.querySelectorAll('.preview-toolbar-menu-item')).some(item => !item.disabled);
    summary.classList.toggle('disabled', !hasEnabledItem);
    summary.setAttribute('aria-disabled', String(!hasEnabledItem));
    summary.addEventListener('click', event => {
      event.stopPropagation();
      if (!hasEnabledItem) {
        event.preventDefault();
      }
    });
    menu.addEventListener('toggle', () => {
      if (!menu.open) {
        return;
      }
      this.doc.querySelectorAll('.preview-toolbar-menu[open]').forEach(openMenu => {
        if (openMenu !== menu) {
          openMenu.removeAttribute('open');
        }
      });
      popover.style.left = '0';
      popover.style.right = 'auto';
      popover.style.top = '0';
      const summaryRect = summary.getBoundingClientRect();
      const popoverRect = popover.getBoundingClientRect();
      const viewportWidth = this.win.innerWidth;
      const viewportHeight = this.win.innerHeight;
      const gutter = 8;
      const offset = 7;
      let left = Math.max(gutter, Math.min(summaryRect.left, viewportWidth - popoverRect.width - gutter));
      let top = summaryRect.bottom + offset;
      if (top + popoverRect.height > viewportHeight - gutter) {
        top = Math.max(gutter, summaryRect.top - popoverRect.height - offset);
      }
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    });
  }

  /**
   * Position outline element
   * @private
   * @param {Element} outline - Outline element
   * @param {Object} position - Position object
   */
  _positionOutline(outline, position) {
    outline.style.position = 'absolute';
    outline.style.top = position.top + 'px';
    outline.style.left = position.left + 'px';
    outline.style.width = position.width + 'px';
    outline.style.height = position.height + 'px';
  }

  /**
   * Position button element
   * @private
   * @param {Element} button - Button element
   * @param {Object} position - Position object
   */
  _positionButton(button, position) {
    button.style.position = 'absolute';
    button.style.top = position.top + 'px';
    button.style.left = position.left + 'px';
  }

  /**
   * Handle button click events
   * @private
   * @param {Event} event - Click event
   */
  _onButtonClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (this.onActionButtonClick) {
      this.onActionButtonClick(event);
    }
  }

  _onParentButtonClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (this.onParentActionButtonClick) {
      this.onParentActionButtonClick(event);
    }
  }

  /**
   * Validate position object has valid numeric values
   * @private
   * @param {Object} position - Position object to validate
   * @returns {boolean} True if position is valid
   */
  _isValidPosition(position) {
    if (!position || typeof position !== 'object') {
      return false;
    }

    const requiredProps = ['top', 'left'];
    for (const prop of requiredProps) {
      if (typeof position[prop] !== 'number' || isNaN(position[prop]) || !isFinite(position[prop])) {
        return false;
      }
    }

    // Check width and height if they exist
    if (position.width !== undefined && (typeof position.width !== 'number' || position.width < 0)) {
      return false;
    }
    if (position.height !== undefined && (typeof position.height !== 'number' || position.height < 0)) {
      return false;
    }

    return true;
  }

  /**
   * Safely insert element into DOM with error handling
   * @private
   * @param {Element} element - Element to insert
   * @param {Element} parent - Parent element to insert into
   * @returns {boolean} True if insertion was successful
   */
  _insertElementIntoDOM(element, parent) {
    if (!element || !parent) {
      console.debug('HoverOverlay: Invalid element or parent for DOM insertion');
      return false;
    }

    try {
      parent.appendChild(element);

      // Verify insertion was successful
      if (element.parentNode === parent) {
        return true;
      } else {
        console.warn('HoverOverlay: Element insertion appeared to succeed but parent check failed');
        return false;
      }
    } catch (error) {
      console.error('HoverOverlay: Failed to insert element into DOM:', error);
      this._handleError('Error in _insertElementIntoDOM', error);
      return false;
    }
  }

  /**
   * Ensure only one outline element exists (singleton pattern)
   * @private
   */
  _ensureSingleOutline() {
    try {
      // Remove any existing outline elements that aren't ours
      const existingOutlines = (this.doc && this.doc.querySelectorAll) ? this.doc.querySelectorAll('.preview-hover-outline') : [];
      for (const outline of existingOutlines) {
        if (outline !== this.outlineElement && outline !== this.lockedOutlineElement) {
          console.debug('HoverOverlay: Removing duplicate outline element');
          outline.remove();
        }
      }
    } catch (error) {
      console.error('HoverOverlay: Error ensuring single outline:', error);
    }
  }

  /**
   * Ensure only one button element exists (singleton pattern)
   * @private
   */
  _ensureSingleButton() {
    try {
      // Remove any existing button elements that aren't ours
      const existingButtons = (this.doc && this.doc.querySelectorAll) ? this.doc.querySelectorAll('.preview-hover-button') : [];
      for (const button of existingButtons) {
        if (button !== this.actionButtonElement) {
          console.debug('HoverOverlay: Removing duplicate button element');
          button.remove();
        }
      }
    } catch (error) {
      console.error('HoverOverlay: Error ensuring single button:', error);
    }
  }

  /**
   * Handle errors and track error count
   * @private
   * @param {string} context - Context where error occurred
   * @param {Error} error - The error object
   */
  _handleError(context, error) {
    this.errorCount++;
    console.error(`HoverOverlay: ${context} (Error #${this.errorCount}):`, error);

    // If too many errors, disable the overlay
    if (this.errorCount >= this.maxErrors) {
      console.error('HoverOverlay: Maximum error threshold reached, disabling overlay');
      this.hideOutline();
      this.removeActionButton();
    }
  }

  /**
   * Reset error count (can be called by parent to re-enable after fixing issues)
   */
  resetErrorCount() {
    this.errorCount = 0;
    console.debug('HoverOverlay: Error count reset');
  }


  /**
   * Show outline for a locked (selected) element
   * @param {Element} element - DOM element to outline
   * @param {string} type - Element type ('widget', 'column', 'row')
   */
  showLockedOutline(element, type) {
    if (!element) {
      console.debug('HoverOverlay: No element provided to showLockedOutline');
      return;
    }

    try {
      // Store locked element
      this.lockedElement = element;
      this.lockedElementType = type;

      // Calculate outline position
      const position = this.calculateOutlinePosition(element);
      if (!position) {
        console.debug('HoverOverlay: Could not calculate position for locked element');
        return;
      }

      // Store position
      this.lockedOutlinePosition = position;

      // Create locked outline element if it doesn't exist
      if (!this.lockedOutlineElement) {
        this.lockedOutlineElement = this._createOutlineElement();
        this.lockedOutlineElement.id = 'preview-hover-outline-locked';
        this.lockedOutlineElement.classList.add('preview-hover-outline--locked');
        this.doc.body.appendChild(this.lockedOutlineElement);
      }

      // Update position
      this._positionOutline(this.lockedOutlineElement, position);
      this.lockedOutlineElement.className = `preview-hover-outline preview-hover-outline--${type} preview-hover-outline--locked`;

      console.debug('HoverOverlay: Locked outline shown for', type);
    } catch (error) {
      console.error('HoverOverlay: Error showing locked outline:', error);
      this._handleError('Error in showLockedOutline', error);
    }
  }

  /**
   * Show locked outline using bounding box coordinates (for iframe communication)
   * @param {Object} boundingBox - Bounding box with top, left, width, height
   * @param {string} type - Element type ('widget', 'column', 'row')
   * @param {HTMLElement} iframeElement - The iframe element (for offset calculation)
   */
  showLockedOutlineFromBox(boundingBox, type, iframeElement) {
    if (!boundingBox) {
      console.debug('HoverOverlay: No bounding box provided to showLockedOutlineFromBox');
      return;
    }

    if (this.errorCount >= this.maxErrors) {
      console.warn('HoverOverlay: Too many errors, locked outline functionality disabled');
      return;
    }

    try {
      // Store locked element metadata
      this.lockedElement = null;
      this.lockedElementType = type;
      this.lockedOutlinePosition = {
        top: boundingBox.top,
        left: boundingBox.left,
        width: boundingBox.width,
        height: boundingBox.height
      };

      // Create locked outline element if it doesn't exist
      if (!this.lockedOutlineElement) {
        this.lockedOutlineElement = this._createOutlineElement();
        this.lockedOutlineElement.id = 'preview-hover-outline-locked';
        this.lockedOutlineElement.classList.add('preview-hover-outline--locked');
        this.doc.body.appendChild(this.lockedOutlineElement);
      }

      // Bounding boxes received here are iframe-local. Convert them on every
      // redraw so scrolling and viewport transitions cannot leave stale offsets.
      this._positionFixedOutline(this.lockedOutlineElement, this.lockedOutlinePosition, iframeElement);
      this.lockedOutlineElement.className = `preview-hover-outline preview-hover-outline--${type} preview-hover-outline--locked`;

      console.debug('HoverOverlay: Locked outline shown from bounding box for', type, this.lockedOutlinePosition);
    } catch (error) {
      console.error('HoverOverlay: Error showing locked outline from box:', error);
      this._handleError('Error in showLockedOutlineFromBox', error);
    }
  }

  /**
   * Hide the locked element outline
   */
  hideLockedOutline() {
    if (this.lockedOutlineElement) {
      try {
        this.lockedOutlineElement.remove();
        console.debug('HoverOverlay: Locked outline hidden');
      } catch (error) {
        console.error('HoverOverlay: Error hiding locked outline:', error);
      }
    }
    this.lockedOutlineElement = null;
    this.lockedElement = null;
    this.lockedElementType = null;
    this.lockedOutlinePosition = null;
  }
}

// Export for module systems or make globally available
if (typeof module !== 'undefined' && module.exports) {
  module.exports = HoverOverlay;
} else if (typeof globalThis !== 'undefined' && globalThis.window) {
  globalThis.HoverOverlay = HoverOverlay;
}