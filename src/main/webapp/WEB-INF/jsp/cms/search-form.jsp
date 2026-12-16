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
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<%@ taglib prefix="text" uri="/WEB-INF/tlds/text-functions.tld" %>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="placeholder" class="java.lang.String" scope="request"/>
<jsp:useBean id="linkText" class="java.lang.String" scope="request"/>
<jsp:useBean id="expand" class="java.lang.String" scope="request"/>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}" /></h4>
</c:if>
<c:if test="${expand eq 'true'}">
<style>
    #form${widgetContext.uniqueId} {
        position: relative;
    }
    #form${widgetContext.uniqueId} input[type=search] {
        display: none;
        position: absolute;
        top: 75px;
        left: 50%;
        -webkit-transform: translateX(-50%);
        -ms-transform: translateX(-50%);
        transform: translateX(-50%);
        height: 45px;
        max-width: 500px;
        width: 100%;
        font-size: large;
        border-radius: 12px;
        padding: 2px 12px 2px 10px;
        z-index:10000;
    }
    #form${widgetContext.uniqueId} input[type=search].isExpanded {
        display: unset;
    }
    #form${widgetContext.uniqueId} .input-group .search-history-menu {
        top: 120px;
        left: 50%;
        -webkit-transform: translateX(-50%);
        -ms-transform: translateX(-50%);
        transform: translateX(-50%);
        max-width: 500px;
    }
    #form${widgetContext.uniqueId} .button.search {
        height: 24px;
        margin: 5px 0 0 0;
        background-color: transparent;
        padding: 2px;
        border: none;
    }
</style>
</c:if>
<style>
    #form${widgetContext.uniqueId} .input-group {
        position: relative;
    }
    #form${widgetContext.uniqueId} .search-history-menu {
        position: absolute;
        top: 100%;
        left: 0;
        width: 100%;
        max-height: 320px;
        overflow-y: auto;
        margin: 0;
        padding: 4px 0;
        background: var(--theme-surface-background-color);
        border: 1px solid color-mix(in srgb, var(--theme-body-text-color) 30%, transparent);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
        list-style: none;
        z-index: 10001;
    }
    #form${widgetContext.uniqueId} .search-history-menu button {
        display: block;
        width: 100%;
        padding: 8px 12px;
        background: transparent;
        border: 0;
        color: var(--theme-surface-text-color);
        text-align: left;
        cursor: pointer;
    }
    #form${widgetContext.uniqueId} .search-history-menu button:hover,
    #form${widgetContext.uniqueId} .search-history-menu button:focus {
        background: var(--theme-neutral-background-color);
        outline: none;
    }
</style>
<form id="form${widgetContext.uniqueId}" method="get" action="${ctx}/search" style="padding-bottom: 20px;">
  <div class="input-group no-gap">
    <input id="input${widgetContext.uniqueId}" class="input-group-field" type="search"<c:if test="${expand ne 'true'}"> placeholder="<c:out value="${placeholder}" />"</c:if> name="query" value="<c:out value='${param.query}'/>" autocomplete="off" aria-autocomplete="list"<c:if test="${!empty searchHistoryList}"> aria-controls="searchHistory${widgetContext.uniqueId}" aria-expanded="false"</c:if>>
    <c:if test="${!empty searchHistoryList}">
      <ul id="searchHistory${widgetContext.uniqueId}" class="search-history-menu" role="listbox" aria-label="Previous searches" hidden>
        <c:forEach items="${searchHistoryList}" var="previousSearch">
          <li role="presentation">
            <button type="button" role="option" data-search-query="<c:out value="${previousSearch}" />"><c:out value="${previousSearch}" /></button>
          </li>
        </c:forEach>
      </ul>
    </c:if>
    <%-- Preserve filter parameters from URL if they exist --%>
    <c:if test="${!empty param.ofType}">
      <input type="hidden" name="ofType" value="<c:out value='${param.ofType}'/>">
    </c:if>
    <c:if test="${!empty param.label}">
      <input type="hidden" name="label" value="<c:out value='${param.label}'/>">
    </c:if>
    <c:if test="${!empty param.excludeLabel}">
      <input type="hidden" name="excludeLabel" value="<c:out value='${param.excludeLabel}'/>">
    </c:if>
    <c:if test="${!empty param.contributorFilter}">
      <input type="hidden" name="contributorFilter" value="<c:out value='${param.contributorFilter}'/>">
    </c:if>
    <c:if test="${!empty param.dateFilterType}">
      <input type="hidden" name="dateFilterType" value="<c:out value='${param.dateFilterType}'/>">
    </c:if>
    <c:if test="${!empty param.modifiedAfter}">
      <input type="hidden" name="modifiedAfter" value="<c:out value='${param.modifiedAfter}'/>">
    </c:if>
    <c:if test="${!empty param.modifiedBefore}">
      <input type="hidden" name="modifiedBefore" value="<c:out value='${param.modifiedBefore}'/>">
    </c:if>
    <div class="input-group-button">
      <button id="button${widgetContext.uniqueId}" type="submit" class="button search"><i id="icon${widgetContext.uniqueId}" class="fa fa-search"></i><c:out value="${linkText}" /></button>
    </div>
  </div>
</form>
<script>
  (function() {
    const form = document.getElementById('form${widgetContext.uniqueId}');
    const input = document.getElementById('input${widgetContext.uniqueId}');
    const menu = document.getElementById('searchHistory${widgetContext.uniqueId}');
    if (!form || !input || !menu) {
      return;
    }

    const options = menu.querySelectorAll('button[data-search-query]');
    function showHistory() {
      menu.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function hideHistory() {
      menu.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    }

    input.addEventListener('focus', showHistory);
    input.addEventListener('click', showHistory);
    input.addEventListener('keydown', function(event) {
      if (event.key === 'ArrowDown' && options.length) {
        showHistory();
        options[0].focus();
        event.preventDefault();
      } else if (event.key === 'Escape') {
        hideHistory();
      }
    });
    options.forEach(function(option, index) {
      option.addEventListener('click', function() {
        input.value = option.dataset.searchQuery;
        hideHistory();
        form.querySelector('button[type="submit"]').click();
      });
      option.addEventListener('keydown', function(event) {
        if (event.key === 'ArrowDown' && index + 1 < options.length) {
          options[index + 1].focus();
          event.preventDefault();
        } else if (event.key === 'ArrowUp' && index > 0) {
          options[index - 1].focus();
          event.preventDefault();
        } else if (event.key === 'Escape') {
          hideHistory();
          input.focus();
        }
      });
    });
    document.addEventListener('click', function(event) {
      if (!form.contains(event.target)) {
        hideHistory();
      }
    });
  })();
</script>
<c:if test="${expand eq 'true'}">
<script>
    $(document).ready(function () {
        let form = $('#form${widgetContext.uniqueId}');
        let button = $('#button${widgetContext.uniqueId}');
        let input = $('#input${widgetContext.uniqueId}');
        let icon = $('#icon${widgetContext.uniqueId}');
        function showSearchForm${widgetContext.uniqueId}() {
            input.addClass('isExpanded');
            input.attr("placeholder", "${js:escape(placeholder)}");
            input.focus();
        }
        function hideSearchForm${widgetContext.uniqueId}() {
            input.removeClass('isExpanded');
            input.attr("placeholder", "");
        }
        button.click(function (event) {
            if (!input.hasClass('isExpanded')) {
                showSearchForm${widgetContext.uniqueId}();
                event.preventDefault(); // Prevent form submission when expanding
            } else {
                hideSearchForm${widgetContext.uniqueId}();
            }
        });
        input.focusout(function () {
            setTimeout(function () {
                if (!form[0].contains(document.activeElement)) {
                    hideSearchForm${widgetContext.uniqueId}();
                }
            }, 150);
        });
        form.submit(function(e){
            if (!input.val()) {
                e.preventDefault(e);
            }
        });
    });
</script>
</c:if>