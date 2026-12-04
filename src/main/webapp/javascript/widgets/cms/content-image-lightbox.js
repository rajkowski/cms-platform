/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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

// Adds a click-to-enlarge lightbox with previous/next navigation to images
// rendered inside any ".platform-content" widget output, site-wide.
(function () {
  'use strict';

  if (window.__platformContentLightboxInitialized) {
    return;
  }
  window.__platformContentLightboxInitialized = true;

  var IMAGE_SELECTOR = '.platform-content img:not(.no-lightbox)';
  var EXCLUDED_ANCESTOR_SELECTOR = '.swiper-slide, .platform-content-editor';
  var LINK_SELECTOR = 'a[href]';

  var overlay, imageEl, captionEl, prevBtn, nextBtn, closeBtn;
  var zoomInBtn, zoomOutBtn, zoomResetBtn;
  var currentImages = [];
  var currentIndex = -1;
  var currentZoom = 1;
  var MIN_ZOOM = 1;
  var MAX_ZOOM = 3;
  var ZOOM_STEP = 0.25;
  var panOffsetX = 0;
  var panOffsetY = 0;
  var isDragging = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var dragOffsetX = 0;
  var dragOffsetY = 0;

  function isLinkedImage(img) {
    return !!img.closest(LINK_SELECTOR);
  }

  function buildOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'platform-content-lightbox-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var figure = document.createElement('div');
    figure.className = 'platform-content-lightbox-figure';

    imageEl = document.createElement('img');
    imageEl.addEventListener('mousedown', onImageMouseDown);
    figure.appendChild(imageEl);

    captionEl = document.createElement('div');
    captionEl.className = 'platform-content-lightbox-caption';
    figure.appendChild(captionEl);

    var controlsContainer = document.createElement('div');
    controlsContainer.className = 'platform-content-lightbox-controls';

    zoomOutBtn = document.createElement('button');
    zoomOutBtn.type = 'button';
    zoomOutBtn.className = 'platform-content-lightbox-zoom-out';
    zoomOutBtn.innerHTML = '<svg viewBox="0 0 24 24" class="zoom-icon"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2"/><line x1="14" y1="14" x2="20" y2="20" stroke="currentColor" stroke-width="2"/><line x1="6" y1="9" x2="12" y2="9" stroke="currentColor" stroke-width="2"/></svg>';
    zoomOutBtn.setAttribute('aria-label', 'Zoom out');
    zoomOutBtn.setAttribute('title', 'Zoom Out');
    zoomOutBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      zoomOut();
    });
    controlsContainer.appendChild(zoomOutBtn);

    zoomInBtn = document.createElement('button');
    zoomInBtn.type = 'button';
    zoomInBtn.className = 'platform-content-lightbox-zoom-in';
    zoomInBtn.innerHTML = '<svg viewBox="0 0 24 24" class="zoom-icon"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2"/><line x1="14" y1="14" x2="20" y2="20" stroke="currentColor" stroke-width="2"/><line x1="6" y1="9" x2="12" y2="9" stroke="currentColor" stroke-width="2"/><line x1="9" y1="6" x2="9" y2="12" stroke="currentColor" stroke-width="2"/></svg>';
    zoomInBtn.setAttribute('aria-label', 'Zoom in');
    zoomInBtn.setAttribute('title', 'Zoom In');
    zoomInBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      zoomIn();
    });
    controlsContainer.appendChild(zoomInBtn);

    zoomResetBtn = document.createElement('button');
    zoomResetBtn.type = 'button';
    zoomResetBtn.className = 'platform-content-lightbox-zoom-reset';
    zoomResetBtn.innerHTML = '<svg viewBox="0 0 24 24" class="zoom-icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.95 11a8 8 0 1 0 -.5 4"/><path d="M20 4v5h-5"/></svg>';
    zoomResetBtn.setAttribute('aria-label', 'Reset zoom');
    zoomResetBtn.setAttribute('title', 'Reset zoom');
    zoomResetBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      resetZoom();
    });
    controlsContainer.appendChild(zoomResetBtn);

    figure.appendChild(controlsContainer);

    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'platform-content-lightbox-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', closeLightbox);

    prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'platform-content-lightbox-prev';
    prevBtn.innerHTML = '&#8249;';
    prevBtn.setAttribute('aria-label', 'Previous image');
    prevBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      showImage(currentIndex - 1);
    });

    nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'platform-content-lightbox-next';
    nextBtn.innerHTML = '&#8250;';
    nextBtn.setAttribute('aria-label', 'Next image');
    nextBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      showImage(currentIndex + 1);
    });

    overlay.appendChild(figure);
    overlay.appendChild(closeBtn);
    overlay.appendChild(prevBtn);
    overlay.appendChild(nextBtn);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) {
        closeLightbox();
      }
    });

    document.body.appendChild(overlay);
  }

  function showImage(index) {
    if (currentImages.length === 0 || index < 0 || index >= currentImages.length) {
      return;
    }
    currentIndex = index;
    currentZoom = 1;
    panOffsetX = 0;
    panOffsetY = 0;
    var img = currentImages[currentIndex];
    imageEl.src = img.currentSrc || img.src;
    imageEl.alt = img.alt || '';
    applyZoom();
    captionEl.textContent = img.getAttribute('title') || img.alt || '';
    prevBtn.style.display = currentIndex > 0 ? '' : 'none';
    nextBtn.style.display = currentIndex < currentImages.length - 1 ? '' : 'none';
    updateZoomButtons();
  }

  function openLightbox(clickedImg, groupImages) {
    if (!overlay) {
      buildOverlay();
    }
    currentImages = groupImages;
    showImage(currentImages.indexOf(clickedImg));
    overlay.classList.add('is-open');
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousemove', onImageMouseMove);
    document.addEventListener('mouseup', onImageMouseUp);
  }

  function closeLightbox() {
    if (!overlay) {
      return;
    }
    overlay.classList.remove('is-open');
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('mousemove', onImageMouseMove);
    document.removeEventListener('mouseup', onImageMouseUp);
    isDragging = false;
  }

  function zoomIn() {
    if (currentZoom < MAX_ZOOM) {
      currentZoom = Math.min(currentZoom + ZOOM_STEP, MAX_ZOOM);
      applyZoom();
      updateZoomButtons();
    }
  }

  function zoomOut() {
    if (currentZoom > MIN_ZOOM) {
      currentZoom = Math.max(currentZoom - ZOOM_STEP, MIN_ZOOM);
      applyZoom();
      updateZoomButtons();
    }
  }

  function resetZoom() {
    currentZoom = MIN_ZOOM;
    panOffsetX = 0;
    panOffsetY = 0;
    applyZoom();
    updateZoomButtons();
  }

  function applyZoom() {
    if (imageEl) {
      imageEl.style.transform = 'scale(' + currentZoom + ') translate(' + (panOffsetX / currentZoom) + 'px, ' + (panOffsetY / currentZoom) + 'px)';
      imageEl.style.cursor = currentZoom > 1 ? 'grab' : 'default';
    }
  }

  function updateZoomButtons() {
    if (zoomInBtn) {
      zoomInBtn.disabled = currentZoom >= MAX_ZOOM;
    }
    if (zoomOutBtn) {
      zoomOutBtn.disabled = currentZoom <= MIN_ZOOM;
    }
    if (zoomResetBtn) {
      zoomResetBtn.disabled = false;
    }
  }

  function getMaxPanOffset() {
    if (!imageEl) return 0;
    var scaledWidth = imageEl.offsetWidth * currentZoom;
    var scaledHeight = imageEl.offsetHeight * currentZoom;
    var maxX = (scaledWidth - imageEl.offsetWidth) / 2;
    var maxY = (scaledHeight - imageEl.offsetHeight) / 2;
    return { maxX: maxX, maxY: maxY };
  }

  function clampPanOffset() {
    var max = getMaxPanOffset();
    panOffsetX = Math.max(-max.maxX, Math.min(max.maxX, panOffsetX));
    panOffsetY = Math.max(-max.maxY, Math.min(max.maxY, panOffsetY));
  }

  function onImageMouseDown(event) {
    if (currentZoom <= 1) {
      return;
    }
    isDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOffsetX = panOffsetX;
    dragOffsetY = panOffsetY;
    imageEl.style.cursor = 'grabbing';
    imageEl.classList.add('no-transition');
    event.preventDefault();
  }

  function onImageMouseMove(event) {
    if (!isDragging) {
      return;
    }
    var deltaX = event.clientX - dragStartX;
    var deltaY = event.clientY - dragStartY;
    panOffsetX = dragOffsetX + deltaX * currentZoom;
    panOffsetY = dragOffsetY + deltaY * currentZoom;
    clampPanOffset();
    applyZoom();
  }

  function onImageMouseUp() {
    if (!isDragging) {
      return;
    }
    isDragging = false;
    imageEl.classList.remove('no-transition');
    imageEl.style.cursor = currentZoom > 1 ? 'grab' : 'default';
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      showImage(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      showImage(currentIndex + 1);
    } else if (event.key === '+' || event.key === '=') {
      zoomIn();
    } else if (event.key === '-' || event.key === '_') {
      zoomOut();
    } else if (event.key === '0') {
      resetZoom();
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target.matches || !target.matches(IMAGE_SELECTOR)) {
      return;
    }
    if (target.closest(EXCLUDED_ANCESTOR_SELECTOR) || isLinkedImage(target)) {
      return;
    }
    var container = target.closest('.platform-content') || document;
    var groupImages = Array.prototype.slice.call(container.querySelectorAll(IMAGE_SELECTOR)).filter(function (img) {
      return !img.closest(EXCLUDED_ANCESTOR_SELECTOR) && !isLinkedImage(img);
    });
    event.preventDefault();
    openLightbox(target, groupImages);
  });
})();
