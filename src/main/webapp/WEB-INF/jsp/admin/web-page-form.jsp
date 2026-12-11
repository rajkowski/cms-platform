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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="webPage" class="com.simisinc.platform.domain.model.cms.WebPage" scope="request"/>
<style>
  .web-page-form {
    max-width: 75rem;
    margin-right: auto;
    margin-left: auto;
    margin-top: 1rem;
  }

  .web-page-form > .grid-x {
    align-items: flex-start;
  }

  .web-page-form-section {
    margin-bottom: 1.25rem;
    padding: 1.25rem;
    border: 1px solid color-mix(in srgb, var(--theme-body-text-color) 18%, transparent);
    border-radius: .5rem;
    background-color: var(--theme-surface-background-color);
    color: var(--theme-surface-text-color);
    box-shadow: 0 .125rem .5rem color-mix(in srgb, CanvasText 8%, transparent);
  }

  .web-page-form-section h5 {
    margin: 0 0 1rem;
    font-weight: 600;
    color: inherit;
  }

  .web-page-form-help {
    display: block;
    margin: -.25rem 0 .75rem;
    color: color-mix(in srgb, var(--theme-body-text-color) 65%, transparent);
    font-size: .875rem;
    line-height: 1.4;
  }

  .web-page-form label {
    color: var(--theme-surface-text-color);
    font-weight: 600;
  }

  .web-page-form label.button {
    color: var(--theme-secondary-text-color);
  }

  .web-page-form label > small {
    display: block;
    margin: .25rem 0 .5rem;
    color: color-mix(in srgb, var(--theme-surface-text-color) 65%, transparent);
    font-weight: 400;
  }

  .web-page-form input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]),
  .web-page-form textarea,
  .web-page-form select,
  .web-page-form .tag-input-container {
    border-color: color-mix(in srgb, var(--theme-body-text-color) 30%, transparent);
    background-color: var(--theme-surface-background-color);
    color: var(--theme-surface-text-color);
  }

  .web-page-form input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):focus,
  .web-page-form textarea:focus,
  .web-page-form select:focus,
  .web-page-form .tag-input-container:focus-within {
    border-color: var(--theme-primary-background-color);
    background-color: var(--theme-surface-background-color);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--theme-primary-background-color) 25%, transparent);
  }

  .web-page-form input::placeholder,
  .web-page-form textarea::placeholder {
    color: color-mix(in srgb, var(--theme-surface-text-color) 50%, transparent);
    opacity: 1;
  }

  .web-page-form select[multiple] {
    min-height: 12rem;
  }

  .web-page-toggle-row {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    margin-bottom: .5rem;
  }

  .web-page-toggle {
    flex: 1 1 12rem;
  }

  .web-page-toggle-label {
    display: block;
    margin-bottom: .35rem;
    color: var(--theme-surface-text-color);
    font-size: 1rem;
    font-weight: 600;
  }

  .web-page-toggle .switch {
    margin-bottom: .5rem;
  }

  .web-page-form .switch-paddle {
    color: var(--theme-secondary-text-color);
  }

  .web-page-image-picker {
    display: grid;
    grid-template-columns: 9.5rem minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
  }

  .web-page-image-preview {
    display: flex;
    width: 9.5rem;
    min-height: 6rem;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--theme-body-text-color) 20%, transparent);
    border-radius: .375rem;
    background: var(--theme-neutral-background-color);
  }

  .web-page-image-preview img {
    display: block;
    max-width: 100%;
    max-height: 9rem;
  }

  .web-page-image-preview [hidden] {
    display: none;
  }

  .web-page-image-actions {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }

  .web-page-image-actions .button {
    margin: 0;
  }

  .web-page-form-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    justify-content: space-between;
    align-items: center;
    margin-top: .5rem;
    padding-top: 1.25rem;
    border-top: 1px solid color-mix(in srgb, var(--theme-body-text-color) 18%, transparent);
  }

  .web-page-form-action-group {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
    align-items: center;
  }

  .web-page-form-action-group .button {
    margin: 0;
  }

  .web-page-form .tag-chip .remove-tag {
    border: 0;
    padding: 0;
  }

  @media screen and (max-width: 39.99875em) {
    .web-page-form-section {
      padding: 1rem;
    }

    .web-page-image-picker {
      grid-template-columns: 1fr;
    }

    .web-page-form-actions,
    .web-page-form-action-group {
      width: 100%;
    }

    .web-page-form-action-group .button {
      flex: 1 1 auto;
    }
  }
</style>
<%-- Handle image uploads --%>
<script>
    function updateImagePreview(value) {
        var imagePreview = document.getElementById("imageUrlPreview");
        var imagePlaceholder = document.getElementById("imageUrlPreviewPlaceholder");
        var imageUrl = value.trim();

        if (imageUrl) {
            imagePreview.src = imageUrl;
            imagePreview.alt = "Social sharing image preview";
            imagePreview.hidden = false;
            imagePlaceholder.hidden = true;
        } else {
            imagePreview.removeAttribute("src");
            imagePreview.alt = "";
            imagePreview.hidden = true;
            imagePlaceholder.hidden = false;
        }
    }

    function SavePhoto(e) {
        var file = e.files[0];
        if (!file) {
            return;
        }
        var formData = new FormData();
        formData.append("file", file);
        var xhr = new XMLHttpRequest();
        xhr.onreadystatechange = function() {
            if (this.readyState === 4) {
                if (this.status === 200) {
                    var fileData = JSON.parse(this.responseText);
                    document.getElementById("imageUrl").value = fileData.location;
                    updateImagePreview(fileData.location);
                } else {
                    document.getElementById("imageFile").value = "";
                    alert('There was an error with the file. Make sure to use a .jpg or .png');
                }
            }
        };
        xhr.open("POST", '${ctx}/image-upload?widget=imageUpload1&token=${userSession.formToken}');
        xhr.send(formData);
    }
    <c:if test="${userSession.hasRole('admin') || userSession.hasRole('content-manager')}">
      function archivePage() {
          // Update modal content for archive action
          document.getElementById('archiveModalTitle').textContent = 'Archive Page';
          document.getElementById('archiveModalMessage').textContent = 'Are you sure you want to ARCHIVE this page?';
          document.getElementById('archiveConfirmBtn').textContent = 'Archive';
          document.getElementById('archiveConfirmBtn').className = 'button warning';
          
          // Store action URL for confirm button
          document.getElementById('archiveConfirmBtn').setAttribute('data-action-url', 
              '${widgetContext.uri}?action=archivePage&widget=${widgetContext.uniqueId}&token=${userSession.formToken}&webPageId=${webPage.id}');
          
          // Open modal
          $('#archiveConfirmModal').foundation('open');
      }
      
      function unarchivePage() {
          // Update modal content for unarchive action
          document.getElementById('archiveModalTitle').textContent = 'Unarchive Page';
          document.getElementById('archiveModalMessage').textContent = 'Are you sure you want to UNARCHIVE this page?';
          document.getElementById('archiveConfirmBtn').textContent = 'Unarchive';
          document.getElementById('archiveConfirmBtn').className = 'button success';
          
          // Store action URL for confirm button
          document.getElementById('archiveConfirmBtn').setAttribute('data-action-url', 
              '${widgetContext.uri}?action=unarchivePage&widget=${widgetContext.uniqueId}&token=${userSession.formToken}&webPageId=${webPage.id}');
          
          // Open modal
          $('#archiveConfirmModal').foundation('open');
      }
      
      function confirmArchive() {
          var actionUrl = document.getElementById('archiveConfirmBtn').getAttribute('data-action-url');
          window.location.href = actionUrl;
      }
    </c:if>
    <c:if test="${userSession.hasRole('admin')}">
      function deletePage() {
          if (!confirm("Are you sure you want to DELETE this page?")) {
              return;
          }
          window.location.href = '${widgetContext.uri}?action=deletePage&widget=${widgetContext.uniqueId}&token=${userSession.formToken}&webPageId=${webPage.id}';
      }
    </c:if>
</script>
<form method="post" class="web-page-form">
  <%-- Required by controller --%>
  <input type="hidden" name="widget" value="${widgetContext.uniqueId}" />
  <input type="hidden" name="token" value="${userSession.formToken}" />
  <%-- Form specific --%>
  <input type="hidden" name="returnPage" value="<c:out value="${returnPage}"/>" />
  <input type="hidden" name="id" value="${webPage.id}" />
  <%-- Title and Message block --%>
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}" /></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>
  <%-- Form Content --%>
  <div class="grid-x grid-padding-x">
    <div class="small-12 medium-7 cell">
      <section class="web-page-form-section" aria-labelledby="page-details-heading">
        <h5 id="page-details-heading">Page details</h5>
        <label for="web-page-link">Link <span class="required">*</span></label>
        <input type="text" id="web-page-link" placeholder="/example" name="link" value="<c:out value="${webPage.link}"/>" autocomplete="off" required>

        <label for="web-page-redirect">Redirect to another page</label>
        <input type="text" id="web-page-redirect" placeholder="/other/page" name="redirectUrl" value="<c:out value="${webPage.redirectUrl}"/>" autocomplete="off">
        <span class="web-page-form-help">Optional. Visitors will be sent to this URL instead of this page.</span>

        <label for="web-page-title">Title <span class="required">*</span></label>
        <input type="text" id="web-page-title" placeholder="Give this page a title..." name="title" value="<c:out value="${webPage.title}"/>">

        <label for="web-page-description">Description</label>
        <textarea id="web-page-description" rows="3" placeholder="Describe this page..." name="description"><c:out value="${webPage.description}"/></textarea>

        <label for="web-page-keywords">Keywords</label>
        <input type="text" id="web-page-keywords" placeholder="Comma-separated keywords..." name="keywords" value="<c:out value="${webPage.keywords}"/>">

        <label for="tag-input">Tags</label>
        <span class="web-page-form-help" id="tag-input-help">Type a tag and press Tab or Enter, or select a suggestion.</span>
        <div id="tag-input-container" class="tag-input-container">
          <div id="tag-chips" aria-live="polite"></div>
          <input type="text" id="tag-input" placeholder="Add tags..." autocomplete="off" aria-describedby="tag-input-help" aria-controls="tag-dropdown" aria-expanded="false"/>
          <div id="tag-dropdown" class="tag-dropdown" role="listbox" hidden></div>
        </div>
        <input type="hidden" id="tags-hidden" name="tagsValue" value="<c:out value='${tagsValue}'/>" />
      </section>

      <section class="web-page-form-section" aria-labelledby="social-image-heading">
        <h5 id="social-image-heading">Social sharing image</h5>
        <div class="web-page-image-picker">
          <div class="web-page-image-preview">
            <img id="imageUrlPreview" src="<c:out value="${webPage.imageUrl}"/>" alt="<c:if test="${!empty webPage.imageUrl}">Current social sharing image</c:if>"<c:if test="${empty webPage.imageUrl}"> hidden</c:if>>
            <span id="imageUrlPreviewPlaceholder" aria-hidden="true"<c:if test="${!empty webPage.imageUrl}"> hidden</c:if>>No image selected</span>
          </div>
          <div>
            <label for="imageUrl">Local image URL</label>
            <input type="text" id="imageUrl" name="imageUrl" placeholder="/images/social.jpg" value="<c:out value="${webPage.imageUrl}"/>">
            <div class="web-page-image-actions">
              <label for="imageFile" class="button small secondary radius"><i class="fa fa-upload" aria-hidden="true"></i> Upload image</label>
              <button type="button" class="button small primary radius" data-open="imageBrowserReveal"><i class="fa fa-folder-open" aria-hidden="true"></i> Browse images</button>
            </div>
            <input type="file" id="imageFile" class="show-for-sr" accept="image/jpeg,image/png,image/gif,image/webp" onchange="SavePhoto(this)">
          </div>
        </div>
      </section>
    </div>

    <div class="small-12 medium-5 cell">
      <section class="web-page-form-section" aria-labelledby="publishing-heading">
        <h5 id="publishing-heading">Publishing &amp; visibility</h5>
        <div class="web-page-toggle-row">
          <div class="web-page-toggle">
            <span class="web-page-toggle-label" id="publish-label">Publish page</span>
            <div class="switch large">
              <input class="switch-input" id="publish-yes-no" type="checkbox" name="publish" value="true" aria-labelledby="publish-label"<c:if test="${!webPage.draft}"> checked</c:if>>
              <label class="switch-paddle" for="publish-yes-no">
                <span class="switch-active" aria-hidden="true">Yes</span>
                <span class="switch-inactive" aria-hidden="true">No</span>
              </label>
            </div>
          </div>
          <div class="web-page-toggle">
            <span class="web-page-toggle-label" id="searchable-label">Include in search</span>
            <div class="switch large">
              <input class="switch-input" id="searchable-yes-no" type="checkbox" name="searchable" value="true" aria-labelledby="searchable-label"<c:if test="${webPage.searchable}"> checked</c:if>>
              <label class="switch-paddle" for="searchable-yes-no">
                <span class="switch-active" aria-hidden="true">Yes</span>
                <span class="switch-inactive" aria-hidden="true">No</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section class="web-page-form-section" aria-labelledby="sitemap-heading">
        <h5 id="sitemap-heading">Sitemap</h5>
        <div class="web-page-toggle">
          <span class="web-page-toggle-label" id="sitemap-label">Include in sitemap.xml</span>
          <div class="switch large">
            <input class="switch-input" id="sitemap-yes-no" type="checkbox" name="showInSitemap" value="true" aria-labelledby="sitemap-label"<c:if test="${webPage.showInSitemap}"> checked</c:if>>
            <label class="switch-paddle" for="sitemap-yes-no">
              <span class="switch-active" aria-hidden="true">Yes</span>
              <span class="switch-inactive" aria-hidden="true">No</span>
            </label>
          </div>
        </div>
        <div class="grid-x grid-margin-x">
          <div class="small-12 medium-6 cell">
            <label for="sitemap-priority">Priority (0.0-1.0)</label>
            <input type="number" id="sitemap-priority" name="sitemapPriority" min="0" max="1" step="0.1" value="<fmt:formatNumber value="${webPage.sitemapPriority}" />">
          </div>
          <div class="small-12 medium-6 cell">
            <label for="sitemap-change-frequency">Change frequency</label>
            <select id="sitemap-change-frequency" name="sitemapChangeFrequency">
              <option value=""></option>
              <c:forEach items="${sitemapChangeFrequencyMap}" var="option">
                <option value="<c:out value="${option.key}" />"<c:if test="${webPage.sitemapChangeFrequency eq option.key}"> selected</c:if>><c:out value="${option.value}" /></option>
              </c:forEach>
            </select>
          </div>
        </div>
      </section>

      <c:if test="${!'/'.equals(webPage.link)}">
        <section class="web-page-form-section" aria-labelledby="access-heading">
          <h5 id="access-heading">Access</h5>
          <span class="web-page-form-help">Use Ctrl or Command to select multiple roles or groups.</span>
          <div class="grid-x grid-margin-x">
            <div class="small-12 medium-6 cell">
              <label for="page-roles">Roles</label>
              <select id="page-roles" name="roles" multiple size="8">
                <option value=""<c:if test="${empty webPage.roles}"> selected</c:if>>All Roles</option>
                <c:set var="guestSelected" value="false" />
                <c:set var="usersSelected" value="false" />
                <c:forEach items="${webPage.roles}" var="r">
                  <c:if test="${r eq 'guest'}"><c:set var="guestSelected" value="true" /></c:if>
                  <c:if test="${r eq 'users'}"><c:set var="usersSelected" value="true" /></c:if>
                </c:forEach>
                <option value="guest"<c:if test="${guestSelected}"> selected</c:if>>Logged Out Users</option>
                <option value="users"<c:if test="${usersSelected}"> selected</c:if>>Logged In Users</option>
                <c:forEach items="${roleList}" var="role">
                  <c:set var="roleSelected" value="false" />
                  <c:forEach items="${webPage.roles}" var="r"><c:if test="${r eq role.code}"><c:set var="roleSelected" value="true" /></c:if></c:forEach>
                  <option value="<c:out value="${role.code}" />"<c:if test="${roleSelected}"> selected</c:if>><c:out value="${role.title}" /></option>
                </c:forEach>
              </select>
            </div>
            <div class="small-12 medium-6 cell">
              <label for="page-groups">Groups</label>
              <select id="page-groups" name="groups" multiple size="8">
                <c:forEach items="${groupList}" var="group">
                  <c:set var="groupSelected" value="false" />
                  <c:forEach items="${webPage.groups}" var="g"><c:if test="${g eq group.uniqueId}"><c:set var="groupSelected" value="true" /></c:if></c:forEach>
                  <option value="<c:out value="${group.uniqueId}" />"<c:if test="${groupSelected}"> selected</c:if>><c:out value="${group.name}" /></option>
                </c:forEach>
              </select>
            </div>
          </div>
        </section>
      </c:if>
    </div>
  </div>

  <div class="web-page-form-actions">
    <div class="web-page-form-action-group">
      <button type="submit" class="button radius success"><i class="fa fa-save" aria-hidden="true"></i> Save</button>
      <c:choose>
        <c:when test="${!empty returnPage}">
          <a href="${returnPage}" class="button radius secondary">Cancel</a>
        </c:when>
        <c:when test="${!empty webPage.link}">
          <a href="${ctx}<c:out value="${webPage.link}"/>" class="button radius secondary">Cancel</a>
        </c:when>
      </c:choose>
    </div>
    <div class="web-page-form-action-group">
      <c:if test="${userSession.hasRole('admin') || userSession.hasRole('content-manager')}">
        <c:choose>
          <c:when test="${webPage.enabled}">
            <button type="button" class="button radius warning" onclick="archivePage()"><i class="fa fa-archive" aria-hidden="true"></i> Archive page</button>
          </c:when>
          <c:otherwise>
            <button type="button" class="button radius warning" onclick="unarchivePage()"><i class="fa fa-undo" aria-hidden="true"></i> Unarchive page</button>
          </c:otherwise>
        </c:choose>
      </c:if>
      <c:if test="${userSession.hasRole('admin')}">
        <button type="button" class="button radius alert" onclick="deletePage()"><i class="fa fa-trash-o" aria-hidden="true"></i> Delete page</button>
      </c:if>
    </div>
  </div>
</form>

<%-- Archive Confirmation Modal --%>
<div class="reveal small" id="archiveConfirmModal" data-reveal>
  <h3 id="archiveModalTitle">Archive Page</h3>
  <p id="archiveModalMessage">Are you sure you want to ARCHIVE this page?</p>
  <div class="text-right">
    <button type="button" class="button secondary" data-close>Cancel</button>
    <button type="button" id="archiveConfirmBtn" class="button warning" onclick="confirmArchive()">Archive</button>
  </div>
  <button class="close-button" data-close aria-label="Close modal" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div class="reveal large" id="imageBrowserReveal" data-reveal data-animation-in="slide-in-down fast">
  <h3>Loading...</h3>
</div>
<script>
    (function() {
        const imageUrlInput = document.getElementById('imageUrl');
        const tagInput = document.getElementById('tag-input');
        const tagChips = document.getElementById('tag-chips');
        const tagsHidden = document.getElementById('tags-hidden');
        const dropdown = document.getElementById('tag-dropdown');

        let tags = [];
        let allTags = []; // from API
        let filteredTags = [];
        let activeIndex = -1;

        imageUrlInput.addEventListener('input', function() {
            updateImagePreview(this.value);
        });

        updateImagePreview(imageUrlInput.value);

        // ===== Load existing tags =====
        try {
            const value = tagsHidden.value.trim();
            if (value && value !== '[]') {
                tags = JSON.parse(value);
            }
        } catch (e) {
            tags = [];
        }

        // ===== Fetch tags from API =====
        fetch('${ctx}/json/tags')
            .then(res => {
                if (!res.ok) {
                    throw new Error('Unable to load tag suggestions');
                }
                return res.json();
            })
            .then(data => {
                allTags = Array.isArray(data) ? data : (data.data || []);
            })
            .catch(() => {
                allTags = [];
            });

        function renderTags() {
            tagChips.innerHTML = '';

            tags.forEach((tag, index) => {
                const chip = document.createElement('div');
                chip.className = 'tag-chip';

                const span = document.createElement('span');
                span.textContent = tag;

                const remove = document.createElement('button');
                remove.type = 'button';
                remove.className = 'remove-tag';
                remove.innerHTML = '&times;';
                remove.setAttribute('aria-label', 'Remove ' + tag);
                remove.dataset.index = index;

                chip.appendChild(span);
                chip.appendChild(remove);
                tagChips.appendChild(chip);
            });

            tagsHidden.value = JSON.stringify(tags);
        }

        function addTag(value) {
            const t = value.trim().toLowerCase();
            if (t && !tags.includes(t)) {
                tags.push(t);
                renderTags();
            }
            tagInput.value = '';
            hideDropdown();
        }

        function removeTag(index) {
            tags.splice(index, 1);
            renderTags();
        }

        function showDropdown(list) {
            dropdown.innerHTML = '';
            if (!list.length) {
                dropdown.hidden = true;
                tagInput.setAttribute('aria-expanded', 'false');
                return;
            }

            list.forEach((tag, i) => {
                const div = document.createElement('div');
                div.className = 'tag-option';
                div.textContent = tag;
                div.setAttribute('role', 'option');

                // Mark already selected
                if (tags.includes(tag.toLowerCase())) {
                    div.style.fontWeight = 'bold';
                }

                div.addEventListener('click', () => {
                    addTag(tag);
                });

                dropdown.appendChild(div);
            });

            dropdown.hidden = false;
            tagInput.setAttribute('aria-expanded', 'true');
        }

        function hideDropdown() {
            dropdown.hidden = true;
            tagInput.setAttribute('aria-expanded', 'false');
            activeIndex = -1;
        }

        function filterTags(query) {
            const q = query.toLowerCase();
            filteredTags = allTags.filter(t => t.toLowerCase().includes(q));
            showDropdown(filteredTags);
        }

        // ===== Events =====

        tagInput.addEventListener('input', function() {
            filterTags(this.value);
        });

        tagInput.addEventListener('focus', function() {
            filterTags(this.value);
        });

        tagInput.addEventListener('keydown', function(e) {

            const items = dropdown.querySelectorAll('.tag-option');

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
            }
            else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
            }
            else if (e.key === 'Enter') {
                e.preventDefault();

                if (activeIndex >= 0 && items[activeIndex]) {
                    addTag(items[activeIndex].textContent);
                } else {
                    addTag(tagInput.value); // new tag
                }
            }
            else if (e.key === 'Tab') {
                // IMPORTANT: Allow tab default for navigation but still add tag
                addTag(tagInput.value);
            }
            else if (e.key === 'Backspace' && tagInput.value === '' && tags.length) {
                tags.pop();
                renderTags();
            }
            else if (e.key === 'Escape') {
                hideDropdown();
            }

            // Highlight active item
            items.forEach((el, i) => {
                el.classList.toggle('active', i === activeIndex);
            });
        });

        document.addEventListener('click', function(e) {
            if (!e.target.closest('#tag-input-container')) {
                hideDropdown();
            }
        });

        tagChips.addEventListener('click', function(e) {
            if (e.target.classList.contains('remove-tag')) {
                removeTag(parseInt(e.target.dataset.index));
            }
        });

        renderTags();

    })();
    $('#imageBrowserReveal').on('open.zf.reveal', function () {
        $('#imageBrowserReveal').html("<h3>Loading...</h3>");
        $.ajax({
            url: '${ctx}/image-browser?inputId=imageUrl&view=reveal',
            cache: false,
            dataType: 'html'
        }).done(function (content) {
            setTimeout(function () {
                $('#imageBrowserReveal').html(content);
                $('#imageBrowserReveal').trigger('resizeme.zf.trigger');
            }, 1000);
        });
    })
</script>
