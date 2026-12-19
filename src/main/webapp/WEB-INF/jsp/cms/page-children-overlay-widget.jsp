<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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
  ~
  ~ Page Children Overlay - body include (HTML + JS)
  ~ Included by main.jsp before </body> for logged-in users when site.pageChildren.overlay.enabled is true
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%-- Page navigation trigger button --%>
<button id="global-children-pages-trigger" class="children-pages-trigger hide-for-print" type="button" aria-expanded="false" aria-controls="global-child-pages-panel" aria-label="Open child pages">
  <span class="children-pages-trigger-icon" aria-hidden="true"><i class="fa fa-sitemap"></i></span>
</button>

<%-- Page navigation panel, mounted inside .web-content --%>
<div id="global-child-pages-panel" class="children-pages-panel hide-for-print" role="complementary" aria-label="Child Pages" aria-hidden="true" hidden>
  <div class="children-pages-panel-header">
    <div>
      <p class="children-pages-eyebrow">Site index</p>
      <h3 class="children-pages-title">Explore pages</h3>
    </div>
    <button class="children-pages-close" type="button" aria-label="Close page navigation">
      <i class="fa fa-times" aria-hidden="true"></i>
    </button>
  </div>
  <div class="children-pages-location">
    <button id="global-child-pages-up" class="children-pages-up" type="button" aria-label="Go up one level">
      <i class="fa fa-arrow-up" aria-hidden="true"></i>
      <span>Up</span>
    </button>
    <div class="children-pages-location-copy">
      <span class="children-pages-location-label">Viewing</span>
      <strong id="global-child-pages-context-title"></strong>
    </div>
  </div>
  <nav id="global-child-pages-breadcrumb" class="children-pages-breadcrumb" aria-label="Page hierarchy"></nav>
  <div class="children-pages-search">
    <i class="fa fa-search" aria-hidden="true"></i>
    <label class="show-for-sr" for="global-child-pages-filter">Filter loaded pages</label>
    <input id="global-child-pages-filter" type="search" placeholder="Filter pages..." autocomplete="off">
  </div>
  <ul id="global-child-pages-list" class="overlay-page-tree" role="tree" aria-label="Pages in this area"></ul>
</div>

<%-- Overlay JavaScript --%>
<script>
  $(document).ready(function() {
    (function() {
      var trigger = document.getElementById('global-children-pages-trigger');
      var panel = document.getElementById('global-child-pages-panel');
      var webContent = document.querySelector('.web-content');
      var closeButton = panel ? panel.querySelector('.children-pages-close') : null;
      var listElement = document.getElementById('global-child-pages-list');
      var upButton = document.getElementById('global-child-pages-up');
      var contextTitle = document.getElementById('global-child-pages-context-title');
      var breadcrumb = document.getElementById('global-child-pages-breadcrumb');
      var filterInput = document.getElementById('global-child-pages-filter');
      var pageId = Number('${masterWebPage.id}');
      var isLoaded = false;
      var loadingPromise = null;
      var contextPageId = pageId;
      var currentPayload = null;
      var breadcrumbContextKey = null;
      var childCache = {};
      var fullHierarchy = [];
      var restoreStateKey = 'cms-page-navigation-restore';
      var scrollToTopKey = 'cms-page-navigation-scroll-top';
      var restoringClass = 'children-pages-panel-restoring';
      var panelAnimationFrame = 0;
      var panelAnimationTimer = 0;
      var headerOffsetAnimationFrame = 0;
      var header = document.querySelector('[data-header-modern]') || document.getElementById('platform-menu');

      if (!trigger || !panel || !webContent || !closeButton || !listElement || !upButton || !contextTitle || !breadcrumb || !filterInput || !pageId || pageId < 1) {
        document.documentElement.classList.remove(restoringClass);
        if (trigger) {
          trigger.style.display = 'none';
        }
        return;
      }

      webContent.insertBefore(panel, webContent.firstChild);

      function updateStickyHeaderOffset() {
        window.cancelAnimationFrame(headerOffsetAnimationFrame);
        headerOffsetAnimationFrame = window.requestAnimationFrame(function() {
          var isWideMode = window.matchMedia('(min-width: 1000px)').matches;
          var isStickyHeader = header && header.dataset.headerSticky !== 'false';
          var isHeaderHidden = header && header.style.transform === 'translateY(-100%)';
          var headerHeight = isWideMode && isStickyHeader && !isHeaderHidden ? header.getBoundingClientRect().height : 0;
          panel.style.setProperty('--children-pages-panel-top', headerHeight + 'px');
        });
      }

      function finishClosingPanel() {
        if (trigger.getAttribute('aria-expanded') === 'true') {
          return;
        }
        panel.hidden = true;
        webContent.classList.remove('child-pages-panel-open');
        trigger.classList.remove('is-panel-open');
      }

      function setOpenState(isOpen, moveFocus, animate) {
        var wasOpen = trigger.getAttribute('aria-expanded') === 'true';
        window.clearTimeout(panelAnimationTimer);
        window.cancelAnimationFrame(panelAnimationFrame);
        trigger.setAttribute('aria-expanded', String(isOpen));
        panel.setAttribute('aria-hidden', String(!isOpen));
        panel.inert = !isOpen;
        if (isOpen) {
          panel.hidden = false;
          trigger.classList.add('is-panel-open');
          webContent.classList.add('child-pages-panel-open');
          if (animate) {
            panel.getBoundingClientRect();
            panelAnimationFrame = window.requestAnimationFrame(function() {
              panel.classList.add('is-open');
              document.documentElement.classList.remove(restoringClass);
            });
          } else {
            panel.classList.add('is-open');
            document.documentElement.classList.remove(restoringClass);
          }
          if (moveFocus !== false) {
            closeButton.focus({ preventScroll: true });
          }
        } else if (wasOpen) {
          panel.classList.remove('is-open');
          trigger.focus({ preventScroll: true });
          if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            finishClosingPanel();
          } else {
            panelAnimationTimer = window.setTimeout(finishClosingPanel, 400);
          }
        } else {
          finishClosingPanel();
        }
      }

      panel.addEventListener('transitionend', function(event) {
        if (event.target === panel && event.propertyName === 'flex-basis' && trigger.getAttribute('aria-expanded') === 'false') {
          window.clearTimeout(panelAnimationTimer);
          finishClosingPanel();
        }
      });

      function shouldRestoreOpenState() {
        try {
          var destination = sessionStorage.getItem(restoreStateKey);
          sessionStorage.removeItem(restoreStateKey);
          var shouldRestore = destination === window.location.pathname + window.location.search;
          if (!shouldRestore) {
            sessionStorage.removeItem(scrollToTopKey);
            document.documentElement.classList.remove(restoringClass);
          }
          return shouldRestore;
        } catch (error) {
          try {
            sessionStorage.removeItem(scrollToTopKey);
          } catch (storageError) {
          }
          document.documentElement.classList.remove(restoringClass);
          if (window.console && console.warn) {
            console.warn('Unable to restore page navigation state.', error);
          }
          return false;
        }
      }

      function preserveOpenStateForNavigation(destination) {
        var link = document.createElement('a');
        link.href = destination;
        if (link.origin !== window.location.origin) {
          return;
        }
        try {
          sessionStorage.setItem(restoreStateKey, link.pathname + link.search);
          sessionStorage.setItem(scrollToTopKey, 'true');
        } catch (error) {
          if (window.console && console.warn) {
            console.warn('Unable to persist page navigation state.', error);
          }
        }
      }

      function resetScrollAfterPanelNavigation() {
        var shouldScrollToTop = false;
        try {
          shouldScrollToTop = sessionStorage.getItem(scrollToTopKey) === 'true';
          sessionStorage.removeItem(scrollToTopKey);
        } catch (error) {
          if (window.console && console.warn) {
            console.warn('Unable to restore page navigation scroll state.', error);
          }
        }
        if (!shouldScrollToTop) {
          return;
        }
        window.addEventListener('pageshow', function() {
          window.scrollTo(0, 0);
          window.requestAnimationFrame(function() {
            window.scrollTo(0, 0);
          });
        }, { once: true });
      }

      function createLoadingItem(message) {
        var listItem = document.createElement('li');
        listItem.className = 'overlay-tree-message';
        listItem.textContent = message || 'Loading...';
        return listItem;
      }

      function renderMessage(message) {
        listElement.innerHTML = '';
        listElement.appendChild(createLoadingItem(message));
      }

      function createTreeItem(node, children, isExpanded) {
        var listItem = document.createElement('li');
        listItem.className = 'overlay-tree-item';
        listItem.setAttribute('role', 'treeitem');
        listItem.dataset.pageId = String(node.id);
        if (node.id === pageId) {
          listItem.classList.add('overlay-tree-item-current');
        }

        var content = document.createElement('div');
        content.className = 'overlay-tree-content';

        var toggle = document.createElement('button');
        toggle.className = 'overlay-tree-toggle';
        toggle.type = 'button';
        if (node.hasChildren || (children && children.length > 0)) {
          toggle.setAttribute('aria-label', (isExpanded ? 'Collapse ' : 'Expand ') + (node.title || 'page'));
          toggle.setAttribute('aria-expanded', String(!!isExpanded));
          toggle.innerHTML = '<i class="fa fa-angle-right" aria-hidden="true"></i>';
          listItem.setAttribute('aria-expanded', String(!!isExpanded));
        } else {
          toggle.disabled = true;
          toggle.setAttribute('aria-hidden', 'true');
          toggle.innerHTML = '<span aria-hidden="true"></span>';
        }

        var link = document.createElement('a');
        link.className = 'overlay-tree-link';
        link.textContent = node.title || (node.link === '/' ? 'Home' : 'Untitled');
        link.href = node.link || '#';
        if (node.id === pageId) {
          link.setAttribute('aria-current', 'page');
          <%-- var badge = document.createElement('span');
          badge.className = 'overlay-tree-current-badge';
          badge.textContent = 'Current page';
          link.appendChild(badge); --%>
        }

        content.appendChild(toggle);
        content.appendChild(link);
        listItem.appendChild(content);

        if (children) {
          var childList = document.createElement('ul');
          childList.className = 'overlay-tree-children';
          childList.setAttribute('role', 'group');
          for (var c = 0; c < children.length; c++) {
            var child = children[c];
            childList.appendChild(createTreeItem(child, child.children || null, child.isExpanded === true));
          }
          if (!isExpanded) {
            childList.hidden = true;
          }
          listItem.appendChild(childList);
        }

        toggle.addEventListener('click', function() {
          toggleTreeItem(listItem, node);
        });
        return listItem;
      }

      function toggleTreeItem(listItem, node) {
        var childList = listItem.querySelector(':scope > .overlay-tree-children');
        var toggle = listItem.querySelector(':scope > .overlay-tree-content > .overlay-tree-toggle');
        if (childList) {
          var willExpand = childList.hidden;
          childList.hidden = !willExpand;
          toggle.setAttribute('aria-expanded', String(willExpand));
          toggle.setAttribute('aria-label', (willExpand ? 'Collapse ' : 'Expand ') + (node.title || 'page'));
          listItem.setAttribute('aria-expanded', String(willExpand));
          applyFilter();
          return;
        }

        toggle.disabled = true;
        toggle.setAttribute('aria-busy', 'true');
        loadDirectChildren(node.id)
          .then(function(children) {
            var nestedList = document.createElement('ul');
            nestedList.className = 'overlay-tree-children';
            nestedList.setAttribute('role', 'group');
            if (children.length === 0) {
              nestedList.appendChild(createLoadingItem('No child pages'));
            } else {
              for (var i = 0; i < children.length; i++) {
                nestedList.appendChild(createTreeItem(children[i], null, false));
              }
            }
            listItem.appendChild(nestedList);
            listItem.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-label', 'Collapse ' + (node.title || 'page'));
            toggle.removeAttribute('aria-busy');
            toggle.disabled = false;
            applyFilter();
          })
          .catch(function() {
            toggle.removeAttribute('aria-busy');
            toggle.disabled = false;
            showInlineError(listItem, 'Could not load these pages. Try again.');
          });
      }

      function showInlineError(listItem, message) {
        var existing = listItem.querySelector(':scope > .overlay-tree-error');
        if (existing) {
          existing.remove();
        }
        var error = document.createElement('div');
        error.className = 'overlay-tree-error';
        error.setAttribute('role', 'alert');
        error.textContent = message;
        listItem.appendChild(error);
      }

      function renderBreadcrumb(parents) {
        var contextKey = JSON.stringify((parents || []).map(function(page) {
          return [page.id, page.title, page.link];
        }));
        if (contextKey === breadcrumbContextKey) {
          return;
        }
        breadcrumbContextKey = contextKey;
        breadcrumb.innerHTML = '';
        if (!parents || parents.length === 0) {
          breadcrumb.hidden = true;
          return;
        }
        breadcrumb.hidden = false;
        for (var i = 0; i < parents.length; i++) {
          var page = parents[i];
          var crumb = document.createElement('button');
          crumb.type = 'button';
          crumb.className = 'children-pages-breadcrumb-link';
          crumb.textContent = page.title || 'Untitled';
          crumb.dataset.pageId = String(page.id);
          crumb.addEventListener('click', function() {
            loadContext(Number(this.dataset.pageId));
          });
          breadcrumb.appendChild(crumb);
          if (i < parents.length - 1) {
            var separator = document.createElement('i');
            separator.className = 'fa fa-angle-right';
            separator.setAttribute('aria-hidden', 'true');
            breadcrumb.appendChild(separator);
          }
        }
      }

      function renderChildren(payload) {
        listElement.innerHTML = '';
        filterInput.value = '';
        if (Array.isArray(payload) || !payload || typeof payload !== 'object') {
          renderMessage('No child pages available');
          return;
        }

        currentPayload = payload;
        var parents = Array.isArray(payload.parents) ? payload.parents : [];
        var viewedPage = payload.currentPage;
        var children = Array.isArray(payload.children) ? payload.children : [];
        childCache[contextPageId] = children;

        if (!viewedPage) {
          renderMessage('This page is not available in the hierarchy.');
          return;
        }

        var viewedNode = Object.assign({ hasChildren: children.length > 0 }, viewedPage);
        listElement.appendChild(createTreeItem(viewedNode, children, true));
        contextTitle.textContent = viewedPage.title || 'Untitled';
        renderBreadcrumb(parents);
        upButton.disabled = parents.length === 0;
        upButton.setAttribute('aria-label', parents.length > 0 ? 'Go up to ' + (parents[parents.length - 1].title || 'parent page') : 'Already at the top level');
        if (parents.length > 0) {
          upButton.dataset.pageId = String(parents[parents.length - 1].id);
          upButton.dataset.pageLink = parents[parents.length - 1].link || '';
        } else {
          delete upButton.dataset.pageId;
          delete upButton.dataset.pageLink;
        }
        isLoaded = true;
        applyFilter();
      }

      function buildHierarchy(nodes) {
        var roots = [];
        var stack = [];
        for (var i = 0; i < nodes.length; i++) {
          var node = Object.assign({}, nodes[i], { children: [] });
          var level = Math.max(Number(node.level || 1), 1);
          stack.length = level;
          if (level === 1) {
            roots.push(node);
          } else if (stack[level - 1]) {
            stack[level - 1].children.push(node);
          }
          stack[level] = node;
        }
        return roots;
      }

      function renderFullHierarchy(context) {
        var contextAlreadyRendered = currentPayload === context;
        var parents = Array.isArray(context.parents) ? context.parents : [];
        var viewedPage = context.currentPage;
        if (!viewedPage) {
          renderMessage('This page is not available in the hierarchy.');
          return;
        }

        var expandedIds = {};
        for (var p = 0; p < parents.length; p++) {
          expandedIds[parents[p].id] = true;
        }
        expandedIds[viewedPage.id] = true;

        var roots = buildHierarchy(fullHierarchy);
        function markExpanded(nodes) {
          for (var i = 0; i < nodes.length; i++) {
            nodes[i].isExpanded = expandedIds[nodes[i].id] === true;
            markExpanded(nodes[i].children);
          }
        }
        markExpanded(roots);

        listElement.innerHTML = '';
        for (var r = 0; r < roots.length; r++) {
          listElement.appendChild(createTreeItem(roots[r], roots[r].children, roots[r].isExpanded));
        }
        currentPayload = context;
        if (!contextAlreadyRendered) {
          contextTitle.textContent = viewedPage.title || 'Untitled';
          renderBreadcrumb(parents);
          upButton.disabled = parents.length === 0;
          upButton.setAttribute('aria-label', parents.length > 0 ? 'Go up to ' + (parents[parents.length - 1].title || 'parent page') : 'Already at the top level');
          if (parents.length > 0) {
            upButton.dataset.pageId = String(parents[parents.length - 1].id);
            upButton.dataset.pageLink = parents[parents.length - 1].link || '';
          } else {
            delete upButton.dataset.pageId;
            delete upButton.dataset.pageLink;
          }
        }
        isLoaded = true;
        applyFilter();

        var currentItem = listElement.querySelector('[data-page-id="' + viewedPage.id + '"]');
        if (currentItem) {
          setTimeout(function() {
            var listRect = listElement.getBoundingClientRect();
            var itemRect = currentItem.getBoundingClientRect();
            listElement.scrollTop += itemRect.top - listRect.top - ((listElement.clientHeight - itemRect.height) / 2);
          }, 0);
        }
      }

      function applyFilter() {
        var query = filterInput.value.trim().toLowerCase();
        var items = listElement.querySelectorAll('.overlay-tree-item');
        for (var i = items.length - 1; i >= 0; i--) {
          var item = items[i];
          var ownLink = item.querySelector(':scope > .overlay-tree-content > .overlay-tree-link');
          var ownText = ownLink ? ownLink.childNodes[0].nodeValue.toLowerCase() : '';
          var descendantMatches = item.querySelector('.overlay-tree-item:not([hidden])');
          item.hidden = !!query && ownText.indexOf(query) === -1 && !descendantMatches;
          if (!item.hidden && query) {
            var group = item.querySelector(':scope > .overlay-tree-children');
            if (group) {
              group.hidden = false;
            }
          }
        }
        if (!query) {
          for (var j = 0; j < items.length; j++) {
            var toggle = items[j].querySelector(':scope > .overlay-tree-content > .overlay-tree-toggle');
            var group = items[j].querySelector(':scope > .overlay-tree-children');
            if (toggle && group) {
              group.hidden = toggle.getAttribute('aria-expanded') !== 'true';
            }
          }
        }
      }

      function loadDirectChildren(parentPageId) {
        if (Object.prototype.hasOwnProperty.call(childCache, parentPageId)) {
          return Promise.resolve(childCache[parentPageId]);
        }
        return requestPageChildren(parentPageId)
          .then(function(data) {
            var children = Array.isArray(data) ? data : (data.children || []);
            childCache[parentPageId] = children;
            return children;
          });
      }

      function requestPageChildren(parentPageId, fullHierarchy) {
        var query = parentPageId > 0 ? 'parentId=' + encodeURIComponent(String(parentPageId)) : 'parentId=0';
        query += '&includeParents=true';
        if (fullHierarchy) {
          query += '&fullHierarchy=true';
        } else {
          query += '&directChildrenOnly=true';
        }
        return fetch('${ctx}/json/pages/children?' + query, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        })
          .then(function(response) {
            if (!response.ok) {
              throw new Error('Request failed');
            }
            return response.json();
          })
          .then(function(data) {
            if (!data || data.status !== 'ok' || data.data == null) {
              throw new Error('Invalid response');
            }
            return data.data;
          });
      }

      function loadContext(parentPageId) {
        contextPageId = parentPageId;
        renderMessage('Loading pages...');
        return requestPageChildren(contextPageId)
          .then(function(data) {
            if (fullHierarchy.length > 0) {
              renderFullHierarchy(data);
            } else {
              renderChildren(data);
            }
          })
          .catch(function() {
            renderMessage('Unable to load pages. Please try again.');
          });
      }

      function initialLoad() {
        if (isLoaded && currentPayload) {
          return Promise.resolve();
        }
        if (loadingPromise) {
          return loadingPromise;
        }
        renderMessage('Loading pages...');
        var contextRequest = requestPageChildren(pageId, false)
          .then(function(data) {
            renderChildren(data);
            return data;
          });
        var hierarchyRequest = requestPageChildren(-1, true)
          .then(function(data) {
            fullHierarchy = Array.isArray(data.children) ? data.children : [];
            return data;
          });
        loadingPromise = Promise.all([contextRequest, hierarchyRequest])
          .then(function(results) {
            renderFullHierarchy(results[0]);
          })
          .catch(function() {
            if (!isLoaded || !currentPayload) {
              renderMessage('Unable to load pages. Please try again.');
            }
          })
          .then(function() {
            loadingPromise = null;
          });
        return loadingPromise;
      }

      setOpenState(false);

      trigger.addEventListener('click', function() {
        var isOpen = trigger.getAttribute('aria-expanded') === 'true';
        if (isOpen) {
          setOpenState(false, true, true);
          return;
        }
        setOpenState(true, true, true);
        initialLoad();
      });

      closeButton.addEventListener('click', function() { setOpenState(false, true, true); });
      panel.addEventListener('click', function(event) {
        var link = event.target.closest ? event.target.closest('a[href]') : null;
        if (link && panel.contains(link) && !link.hasAttribute('download') && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !event.button && (!link.target || link.target === '_self')) {
          preserveOpenStateForNavigation(link.href);
        }
      });
      upButton.addEventListener('click', function() {
        if (upButton.dataset.pageLink) {
          preserveOpenStateForNavigation(upButton.dataset.pageLink);
          window.location.href = upButton.dataset.pageLink;
        }
      });
      filterInput.addEventListener('input', applyFilter);
      window.addEventListener('scroll', updateStickyHeaderOffset, { passive: true });
      window.addEventListener('resize', updateStickyHeaderOffset);
      if (header && typeof ResizeObserver !== 'undefined') {
        var headerObserver = new ResizeObserver(updateStickyHeaderOffset);
        headerObserver.observe(header);
      }
      updateStickyHeaderOffset();
      document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && panel.classList.contains('is-open')) {
          setOpenState(false, true, true);
        }
      });

      if (shouldRestoreOpenState()) {
        resetScrollAfterPanelNavigation();
        setOpenState(true, false, false);
        initialLoad();
      }
    })();
  });
</script>
