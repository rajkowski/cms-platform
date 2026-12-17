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
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="collection" class="com.simisinc.platform.domain.model.items.Collection" scope="request"/>
<jsp:useBean id="categoryList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="buttonName" class="java.lang.String" scope="request"/>
<jsp:useBean id="searchName" class="java.lang.String" scope="request"/>
<jsp:useBean id="searchLocation" class="java.lang.String" scope="request"/>
<jsp:useBean id="categoryId" class="java.lang.String" scope="request"/>
<jsp:useBean id="useSearch" class="java.lang.String" scope="request"/>
<jsp:useBean id="useAutoComplete" class="java.lang.String" scope="request"/>
<jsp:useBean id="useLocation" class="java.lang.String" scope="request"/>
<jsp:useBean id="showCategories" class="java.lang.String" scope="request"/>
<jsp:useBean id="showTags" class="java.lang.String" scope="request"/>
<form method="post" autocomplete="off">
  <%-- Required by controller --%>
  <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
  <input type="hidden" name="token" value="${userSession.formToken}"/>
  <%-- Form values --%>
  <c:if test="${showCategories ne 'true' && !empty categoryId}">
    <input type="hidden" name="categoryId${widgetContext.uniqueId}" value="${categoryId}">
  </c:if>
  <%-- Title and Message block --%>
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>
  <%-- Form Content --%>
  <c:if test="${showItemFilter eq 'true' && userSession.loggedIn}">
    <label>Show
      <select name="selectedItemFilter">
        <option value="all">All items</option>
        <option value="modified"<c:if test="${itemFilter eq 'modified'}"> selected</c:if>>Modified by me</option>
        <c:if test="${canFilterPending}">
          <option value="pending"<c:if test="${itemFilter eq 'pending'}"> selected</c:if>>Waiting for approval / hidden</option>
        </c:if>
      </select>
    </label>
  </c:if>
  <c:if test="${useSearch eq 'true'}">
    <label>Keyword
      <input type="text" placeholder="Search by keyword..." id="name" name="name" value="<c:if test="${!empty searchName}"><c:out value="${searchName}" /></c:if>" autocomplete="off">
    </label>
  </c:if>
  <c:if test="${useLocation eq 'true'}">
  <label>Location
    <input type="text" placeholder="Search near city, state" id="location" name="location" value="<c:if test="${!empty searchLocation}"><c:out value="${searchLocation}" /></c:if>" autocomplete="off">
  </label>
  </c:if>
  <c:if test="${showTags eq 'true'}">
    <label>Tags
      <small>Type a tag and press Enter, or select from suggestions</small>
      <div id="tag-input-container" class="tag-input-container">
        <div id="tag-chips"></div>
        <input type="text" id="tag-input" placeholder="Add tags..." autocomplete="off"/>          
        <!-- Dropdown -->
        <div id="tag-dropdown" class="tag-dropdown" style="display:none;"></div>
      </div>
      <input type="hidden" id="tags-hidden" name="tags" value="<c:out value='${tagsValue}'/>" />
    </label>
  </c:if>
  <c:if test="${showCategories eq 'true' && !empty categoryList}">
    <label>Category
      <select name="categoryId${widgetContext.uniqueId}">
        <option value="-1">All</option>
        <c:forEach items="${categoryList}" var="category">
          <option value="${category.id}"<c:if test="${category.id eq categoryId}"> selected</c:if>><c:out value="${category.name}" /></option>
        </c:forEach>
      </select>
    </label>
  </c:if>
  <div class="button-container">
    <input type="submit" class="button radius primary expanded" value="<c:out value="${buttonName}" />"/>
  </div>
</form>
<c:if test="${useLocation eq 'true' or useAutoComplete eq 'true' or showLabels eq 'true'}">
<script>
  <c:if test="${useLocation eq 'true'}">
  var xhr${widgetContext.uniqueId}location;
  new autoComplete({
    selector: 'input[name="location"]',
    source: function(term, response){
      try { xhr${widgetContext.uniqueId}location.abort(); } catch(e){}
      xhr${widgetContext.uniqueId}location = $.getJSON('${ctx}/json/lookupLocation', { q: term }, function(data) {
        response(data);
      });
    }
  });
  </c:if>

  <c:if test="${useAutoComplete eq 'true'}">
  var xhr${widgetContext.uniqueId}name;
  new autoComplete({
    selector: 'input[name="name"]',
    source: function (term, response) {
      try { xhr${widgetContext.uniqueId}name.abort(); } catch (e) {}
      xhr${widgetContext.uniqueId}name = $.getJSON('${ctx}/json/lookupItem?cid=${collection.id}', {q: term}, function (data) {
        response(data);
      });
    },
    renderItem: function (item, search) {
      search = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      var re = new RegExp("(" + search.split(' ').join('|') + ")", "gi");
      return '<div class="autocomplete-suggestion" data-itemName="' + item[0] + '" data-uniqueId="' + item[1] + '" data-city="' + item[2] + '" data-val="' + search + '">' + item[0].replace(re, "<b>$1</b>") + (item[2] ? ' (' + item[2] + ')' : '') + '</div>';
    },
    onSelect: function (e, term, item) {
      document.getElementById("name").value = item.getAttribute("data-itemName");
      var locationEl = document.getElementById("location");
      if (locationEl) {
        locationEl.value = item.getAttribute("data-city");
      }
    }
  });
  </c:if>
  <c:if test="${showTags eq 'true'}">
    (function() {
        const tagInput = document.getElementById('tag-input');
        const tagChips = document.getElementById('tag-chips');
        const tagsHidden = document.getElementById('tags-hidden');
        const dropdown = document.getElementById('tag-dropdown');

        let tags = [];
        let allTags = []; // from API
        let filteredTags = [];
        let activeIndex = -1;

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
        fetch('/json/tags')
            .then(res => res.json())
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

                const remove = document.createElement('span');
                remove.className = 'remove-tag';
                remove.innerHTML = '&times;';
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
                dropdown.style.display = 'none';
                return;
            }

            list.forEach((tag, i) => {
                const div = document.createElement('div');
                div.className = 'tag-option';
                div.textContent = tag;

                // Mark already selected
                if (tags.includes(tag.toLowerCase())) {
                    div.style.fontWeight = 'bold';
                }

                div.addEventListener('click', () => {
                    addTag(tag);
                });

                dropdown.appendChild(div);
            });

            dropdown.style.display = 'block';
        }

        function hideDropdown() {
            dropdown.style.display = 'none';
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
  </c:if>
</script>
</c:if>