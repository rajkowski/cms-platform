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
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="subFolderList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="cardClass" class="java.lang.String" scope="request"/>
<jsp:useBean id="smallCardCount" class="java.lang.String" scope="request"/>
<jsp:useBean id="mediumCardCount" class="java.lang.String" scope="request"/>
<jsp:useBean id="largeCardCount" class="java.lang.String" scope="request"/>
<jsp:useBean id="controlId" class="java.lang.String" scope="request"/>
<style>
  .album-gallery {
    width: 100%;
    min-width: 0;
    padding-right: 0.25rem;
    max-height: min(38rem, calc(100vh - 12rem));
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-color: rgb(0 0 0 / 20%) transparent;
    scrollbar-width: thin;
  }

  .album-gallery-list {
    min-width: 0;
  }

  .album-gallery-card {
    display: grid;
    width: 100%;
    min-height: 4.25rem;
    margin: 0 0 0.5rem;
    overflow: hidden;
    padding: 0.5rem;
    border: 1px solid rgb(0 0 0 / 10%);
    border-radius: 0.5rem;
    grid-template-columns: 3.25rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.75rem;
    background: var(--theme-page-background-color, #fff);
    box-shadow: none;
    color: inherit;
    cursor: pointer;
    text-align: left;
    transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease;
  }

  .album-gallery-card:hover {
    border-color: rgb(0 0 0 / 24%);
    background: var(--theme-surface-background-color, #f3f3f3);
  }

  .album-gallery-card:focus-visible {
    outline: 3px solid var(--theme-primary-color, #0b5cab);
    outline-offset: 3px;
  }

  .album-gallery-card.is-active {
    border-color: var(--theme-primary-color, #0b5cab);
    background: color-mix(in srgb, var(--theme-primary-color, #0b5cab) 8%, transparent);
  }

  .album-gallery-card img {
    width: 3.25rem;
    height: 3.25rem;
    border-radius: 0.375rem;
    object-fit: cover;
  }

  .album-gallery-card-title {
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .album-gallery-card-indicator {
    color: var(--theme-secondary-color, #606060);
    opacity: 0.65;
  }

  .album-gallery-card.is-active .album-gallery-card-indicator {
    color: var(--theme-primary-color, #0b5cab);
    opacity: 1;
  }

  @media screen and (max-width: 39.99875em) {
    .album-gallery {
      max-height: none;
      margin-top: 0.5rem;
      padding-right: 0;
    }
  }
</style>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}" aria-hidden="true"></i> </c:if><c:out value="${title}"/></h4>
</c:if>
<div class="album-gallery" data-album-control="<c:out value="${controlId}"/>">
  <div class="album-gallery-list">
    <c:forEach items="${subFolderList}" var="subFolder" varStatus="status">
      <button type="button"
              class="album-gallery-card<c:if test="${!empty cardClass}"> <c:out value="${cardClass}"/></c:if><c:if test="${status.first}"> is-active</c:if>"
              data-album-id="<c:out value="${subFolder.id}"/>"
              aria-pressed="<c:out value="${status.first ? 'true' : 'false'}"/>"
              aria-label="View album: <c:out value="${subFolder.name}"/>">
        <img src="<c:url value="/assets/view/"/><c:out value="${subFolder.posterFileItem.url}"/>"
             alt=""
             loading="lazy"
             decoding="async">
        <span class="album-gallery-card-title"><c:out value="${subFolder.name}"/></span>
        <i class="fa fa-chevron-right album-gallery-card-indicator" aria-hidden="true"></i>
      </button>
    </c:forEach>
  </div>
</div>
<script>
  (function () {
    var gallery = document.currentScript.previousElementSibling;
    if (!gallery) {
      return;
    }

    gallery.addEventListener('click', function (event) {
      var card = event.target.closest('.album-gallery-card');
      if (!card) {
        return;
      }

      gallery.querySelectorAll('.album-gallery-card').forEach(function (item) {
        var isSelected = item === card;
        item.classList.toggle('is-active', isSelected);
        item.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      });

      document.dispatchEvent(new CustomEvent('album:selected', {
        detail: {
          controlId: gallery.dataset.albumControl,
          subFolderId: card.dataset.albumId
        }
      }));
    });
  }());
</script>
