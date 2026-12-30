<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~ Copyright 2022 SimIS Inc.
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  ~ You may obtain a copy of the License at
  ~
  ~     http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing, software
  ~ distributed under the License is distributed on an "AS IS" BASIS,
  ~ WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  ~ See the License for the specific language governing permissions and
  ~ limitations under the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="subFolder" class="com.simisinc.platform.domain.model.cms.SubFolder" scope="request"/>
<jsp:useBean id="fileList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="controlId" class="java.lang.String" scope="request"/>
<jsp:useBean id="showCaption" class="java.lang.String" scope="request"/>
<jsp:useBean id="isSticky" class="java.lang.String" scope="request"/>
<jsp:useBean id="marginTop" class="java.lang.String" scope="request"/>
<style>
  .photo-gallery {
    min-width: 0;
  }

  .photo-gallery-header {
    display: flex;
    min-height: 3rem;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .photo-gallery-header h3 {
    margin: 0;
  }

  .photo-gallery-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 0.75rem;
  }

  .photo-gallery-view-switcher,
  .photo-gallery-playback,
  .photo-gallery-aspect-switcher {
    display: inline-flex;
    padding: 0.2rem;
    border: 1px solid rgb(0 0 0 / 12%);
    border-radius: 0.5rem;
    background: var(--theme-surface-background-color, #f3f3f3);
  }

  .photo-gallery-view-switcher button,
  .photo-gallery-playback button,
  .photo-gallery-aspect-switcher button {
    width: 2.25rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--theme-secondary-color, #606060);
    cursor: pointer;
  }

  .photo-gallery-view-switcher button:hover,
  .photo-gallery-playback button:hover:not(:disabled),
  .photo-gallery-aspect-switcher button:hover:not(:disabled) {
    color: var(--theme-primary-color, #0b5cab);
  }

  .photo-gallery-view-switcher button:focus-visible,
  .photo-gallery-playback button:focus-visible,
  .photo-gallery-aspect-switcher button:focus-visible {
    outline: 2px solid var(--theme-primary-color, #0b5cab);
    outline-offset: 1px;
  }

  .photo-gallery-view-switcher button.is-active,
  .photo-gallery-playback button.is-active,
  .photo-gallery-aspect-switcher button.is-active {
    background: var(--theme-page-background-color, #fff);
    box-shadow: 0 1px 4px rgb(0 0 0 / 18%);
    color: var(--theme-primary-color, #0b5cab);
  }

  .photo-gallery-playback button:disabled,
  .photo-gallery-aspect-switcher button:disabled {
    cursor: default;
    opacity: 0.4;
  }

  .photo-gallery-status {
    color: var(--theme-secondary-color, #606060);
    font-size: 0.875rem;
  }

  .photo-gallery-swiper {
    --swiper-navigation-color: var(--theme-primary-color, #0b5cab);
    --swiper-pagination-color: var(--theme-primary-color, #0b5cab);
    padding-bottom: 2rem;
  }

  .photo-gallery-swiper .swiper {
    overflow: hidden;
    border-radius: 0.625rem;
    background: #111;
    box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 14%);
  }

  .photo-gallery-slide {
    display: flex;
    min-height: 30rem;
    margin: 0;
    align-items: center;
    justify-content: center;
    background: #111;
  }

  .photo-gallery-slide img {
    display: block;
    width: 100%;
    height: 30rem;
    object-fit: contain;
  }

  .photo-gallery-slide figcaption {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 2.5rem 1rem 1rem;
    background: linear-gradient(transparent, rgb(0 0 0 / 75%));
    color: #fff;
    text-align: center;
  }

  .photo-gallery-swiper .swiper-pagination {
    bottom: 0.25rem;
  }

  .photo-gallery-grid {
    display: none;
    height: 30rem;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.75rem;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-rows: max-content;
    align-content: start;
    gap: 0.75rem;
    border-radius: 0.625rem;
    background: #111;
    box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 14%);
  }

  .photo-gallery-grid-item {
    position: relative;
    break-inside: avoid;
    min-width: 0;
    width: 100%;
    aspect-ratio: 4 / 3;
    margin: 0;
    overflow: hidden;
    padding: 0;
    border: 0;
    border-radius: 0.375rem;
    background: #111;
    color: #fff;
    cursor: pointer;
  }

  .photo-gallery-grid-item img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    transition: transform 200ms ease;
  }

  .photo-gallery-grid-item:hover img {
    transform: scale(1.025);
  }

  .photo-gallery-grid-item:focus-visible {
    z-index: 1;
    outline: 3px solid var(--theme-primary-color, #0b5cab);
    outline-offset: -3px;
  }

  .photo-gallery-grid-item span {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 1.5rem 0.5rem 0.4rem;
    overflow: hidden;
    background: linear-gradient(transparent, rgb(0 0 0 / 75%));
    font-size: 0.8rem;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .photo-gallery.is-gallery-view .photo-gallery-swiper {
    display: none;
  }

  .photo-gallery.is-gallery-view .photo-gallery-grid {
    display: grid;
  }

  .photo-gallery.is-square-view .photo-gallery-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .photo-gallery.is-square-view .photo-gallery-grid-item {
    margin: 0;
    aspect-ratio: 1;
  }

  .photo-gallery.is-square-view .photo-gallery-grid-item img {
    object-fit: cover;
  }

  @media screen and (max-width: 63.99875em) {
    .photo-gallery-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .photo-gallery.is-square-view .photo-gallery-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media screen and (max-width: 39.99875em) {
    .photo-gallery-header {
      align-items: flex-start;
    }

    .photo-gallery-header h3 {
      max-width: 60%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .photo-gallery-toolbar {
      max-width: 100%;
      gap: 0.4rem;
    }

    .photo-gallery-slide,
    .photo-gallery-slide img {
      height: 22rem;
      min-height: 22rem;
    }

    .photo-gallery-grid {
      height: 22rem;
      padding: 0.5rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
    }

    .photo-gallery.is-square-view .photo-gallery-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}" aria-hidden="true"></i> </c:if><c:out value="${title}"/></h4>
</c:if>
<section class="photo-gallery"
         data-photo-control="<c:out value="${controlId}"/>"
         aria-label="Photo gallery"
         <c:if test="${isSticky eq 'true'}">data-sticky-container</c:if>>
  <div<c:if test="${isSticky eq 'true'}"> class="sticky" data-sticky data-anchor="sticky-gallery" data-margin-top="<c:out value="${marginTop}"/>"</c:if>>
    <header class="photo-gallery-header">
      <h3><c:out value="${subFolder.name}"/></h3>
      <div class="photo-gallery-toolbar">
        <span class="photo-gallery-status" aria-live="polite"></span>
        <div class="photo-gallery-playback" role="group" aria-label="Slideshow playback">
          <button type="button" class="is-active" data-photo-playback="play" title="Play slideshow" aria-label="Play slideshow">
            <i class="fa fa-play" aria-hidden="true"></i>
          </button>
          <button type="button" data-photo-playback="pause" title="Pause slideshow" aria-label="Pause slideshow">
            <i class="fa fa-pause" aria-hidden="true"></i>
          </button>
        </div>
        <div class="photo-gallery-view-switcher" role="group" aria-label="Photo layout">
          <button type="button" class="is-active" data-photo-view="single" aria-pressed="true" title="Show one photo" aria-label="Show one photo">
            <i class="fa fa-image" aria-hidden="true"></i>
          </button>
          <button type="button" data-photo-view="gallery" aria-pressed="false" title="Show multiple photos" aria-label="Show multiple photos">
            <i class="fa fa-th-large" aria-hidden="true"></i>
          </button>
        </div>
        <div class="photo-gallery-aspect-switcher" role="group" aria-label="Thumbnail shape">
          <button type="button" class="is-active" data-photo-aspect="natural" aria-pressed="true" title="Show full photo aspect ratio" aria-label="Show full photo aspect ratio" disabled>
            <i class="fa fa-expand" aria-hidden="true"></i>
          </button>
          <button type="button" data-photo-aspect="square" aria-pressed="false" title="Show square thumbnails" aria-label="Show square thumbnails" disabled>
            <i class="fa fa-square" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </header>
    <div class="photo-gallery-swiper swiper-outer-container content-slider-modern">
      <div id="photo-gallery-swiper-<c:out value="${widgetContext.uniqueId}"/>" class="swiper">
        <div class="swiper-wrapper">
          <c:forEach items="${fileList}" var="file">
            <figure class="swiper-slide photo-gallery-slide">
              <img src="<c:url value="/assets/view/"/><c:out value="${file.url}"/>"
                   alt="<c:choose><c:when test="${!empty file.title}"><c:out value="${file.title}"/></c:when><c:otherwise>Photo from <c:out value="${subFolder.name}"/></c:otherwise></c:choose>"
                   loading="lazy"
                   decoding="async">
              <c:if test="${showCaption eq 'true' && !empty file.title}">
                <figcaption><c:out value="${file.title}"/></figcaption>
              </c:if>
            </figure>
          </c:forEach>
        </div>
      </div>
      <button type="button" class="swiper-button-prev" aria-label="Previous photo"></button>
      <button type="button" class="swiper-button-next" aria-label="Next photo"></button>
      <div class="swiper-pagination" aria-label="Photo navigation"></div>
    </div>
    <div class="photo-gallery-grid" aria-label="All photos in album">
      <c:forEach items="${fileList}" var="file" varStatus="status">
        <button type="button" class="photo-gallery-grid-item" data-photo-index="<c:out value="${status.index}"/>" aria-label="View photo: <c:choose><c:when test="${!empty file.title}"><c:out value="${file.title}"/></c:when><c:otherwise><c:out value="${status.count}"/></c:otherwise></c:choose>">
          <img src="<c:url value="/assets/view/"/><c:out value="${file.url}"/>"
               alt="<c:choose><c:when test="${!empty file.title}"><c:out value="${file.title}"/></c:when><c:otherwise>Photo <c:out value="${status.count}"/> from <c:out value="${subFolder.name}"/></c:otherwise></c:choose>"
               loading="lazy"
               decoding="async">
          <c:if test="${showCaption eq 'true' && !empty file.title}">
            <span><c:out value="${file.title}"/></span>
          </c:if>
        </button>
      </c:forEach>
    </div>
  </div>
</section>
<script>
  (function () {
    var gallery = document.currentScript.previousElementSibling;
    if (!gallery) {
      return;
    }

    var swiperElement = gallery.querySelector('.swiper');
    var photoGrid = gallery.querySelector('.photo-gallery-grid');
    var heading = gallery.querySelector('.photo-gallery-header h3');
    var status = gallery.querySelector('.photo-gallery-status');
    var playbackPaused = false;
    var showCaption = <c:out value="${showCaption eq 'true' ? 'true' : 'false'}"/>;
    var swiper = new Swiper(swiperElement, {
      speed: 400,
      watchOverflow: true,
      slidesPerView: 1,
      spaceBetween: 0,
      autoplay: {
        delay: 5000,
        disableOnInteraction: true,
        stopOnLastSlide: true
      },
      pagination: {
        el: gallery.querySelector('.swiper-pagination'),
        clickable: true,
        type: 'fraction'
      },
      navigation: {
        nextEl: gallery.querySelector('.swiper-button-next'),
        prevEl: gallery.querySelector('.swiper-button-prev')
      },
      keyboard: {
        enabled: true,
        onlyInViewport: true
      }
    });

    function updatePlaybackControls() {
      var isGalleryView = gallery.classList.contains('is-gallery-view');
      gallery.querySelector('[data-photo-playback="play"]').disabled = isGalleryView;
      gallery.querySelector('[data-photo-playback="pause"]').disabled = isGalleryView;
      gallery.querySelector('[data-photo-playback="play"]').classList.toggle('is-active', !isGalleryView && !playbackPaused);
      gallery.querySelector('[data-photo-playback="pause"]').classList.toggle('is-active', !isGalleryView && playbackPaused);
      gallery.querySelectorAll('[data-photo-aspect]').forEach(function (button) {
        button.disabled = !isGalleryView;
      });
    }

    function setPhotoView(view, photoIndex) {
      var isGalleryView = view === 'gallery';
      var targetIndex = photoIndex == null ? swiper.activeIndex : photoIndex;
      gallery.classList.toggle('is-gallery-view', isGalleryView);
      gallery.querySelectorAll('[data-photo-view]').forEach(function (button) {
        var isActive = button.dataset.photoView === view;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      swiper.update();
      swiper.slideTo(Math.min(targetIndex, swiper.slides.length - 1), 0, false);
      if (swiper.autoplay) {
        if (isGalleryView) {
          swiper.autoplay.stop();
        } else if (!playbackPaused) {
          swiper.autoplay.start();
        }
      }
      updatePlaybackControls();
    }

    gallery.querySelector('.photo-gallery-view-switcher').addEventListener('click', function (event) {
      var button = event.target.closest('[data-photo-view]');
      if (button) {
        setPhotoView(button.dataset.photoView);
      }
    });

    updatePlaybackControls();

    gallery.querySelector('.photo-gallery-playback').addEventListener('click', function (event) {
      var button = event.target.closest('[data-photo-playback]');
      if (!button || button.disabled) {
        return;
      }
      playbackPaused = button.dataset.photoPlayback === 'pause';
      if (playbackPaused) {
        swiper.autoplay.stop();
      } else {
        swiper.autoplay.start();
      }
      updatePlaybackControls();
    });

    gallery.querySelector('.photo-gallery-aspect-switcher').addEventListener('click', function (event) {
      var button = event.target.closest('[data-photo-aspect]');
      if (!button || button.disabled) {
        return;
      }
      var isSquareView = button.dataset.photoAspect === 'square';
      gallery.classList.toggle('is-square-view', isSquareView);
      gallery.querySelectorAll('[data-photo-aspect]').forEach(function (aspectButton) {
        var isActive = aspectButton === button;
        aspectButton.classList.toggle('is-active', isActive);
        aspectButton.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    });

    photoGrid.addEventListener('click', function (event) {
      var item = event.target.closest('.photo-gallery-grid-item');
      if (item) {
        setPhotoView('single', Number(item.dataset.photoIndex));
      }
    });

    function createSlide(photo, albumTitle) {
      var slide = document.createElement('figure');
      slide.className = 'swiper-slide photo-gallery-slide';

      var image = document.createElement('img');
      image.src = photo.url;
      image.alt = photo.title || 'Photo from ' + albumTitle;
      image.loading = 'lazy';
      image.decoding = 'async';
      slide.appendChild(image);

      if (showCaption && photo.title) {
        var caption = document.createElement('figcaption');
        caption.textContent = photo.title;
        slide.appendChild(caption);
      }
      return slide;
    }

    function createGridItem(photo, albumTitle, index) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'photo-gallery-grid-item';
      item.dataset.photoIndex = index;
      item.setAttribute('aria-label', 'View photo: ' + (photo.title || index + 1));

      var image = document.createElement('img');
      image.src = photo.url;
      image.alt = photo.title || 'Photo ' + (index + 1) + ' from ' + albumTitle;
      image.loading = 'lazy';
      image.decoding = 'async';
      item.appendChild(image);

      if (showCaption && photo.title) {
        var caption = document.createElement('span');
        caption.textContent = photo.title;
        item.appendChild(caption);
      }
      return item;
    }

    document.addEventListener('album:selected', function (event) {
      if (!event.detail || String(event.detail.controlId) !== String(gallery.dataset.photoControl)) {
        return;
      }

      status.textContent = 'Loading album...';
      fetch('${js:escape(pageContext.request.contextPath)}/json/photoList?' + new URLSearchParams({
        subFolderId: event.detail.subFolderId
      }), {
        headers: {
          'Accept': 'application/json'
        }
      })
        .then(function (response) {
          if (!response.ok) {
            throw new Error('Album request failed');
          }
          return response.json();
        })
        .then(function (data) {
          if (!Array.isArray(data.photoList) || data.photoList.length === 0) {
            throw new Error('Album is empty');
          }

          heading.textContent = data.title;
          swiper.removeAllSlides();
          photoGrid.replaceChildren();
          data.photoList.forEach(function (photo, index) {
            swiper.appendSlide(createSlide(photo, data.title));
            photoGrid.appendChild(createGridItem(photo, data.title, index));
          });
          swiper.update();
          swiper.slideTo(0, 0, false);
          photoGrid.scrollTop = 0;
          updatePlaybackControls();
          status.textContent = '';
        })
        .catch(function () {
          status.textContent = 'The album could not be loaded.';
        });
    });
  }());
</script>
