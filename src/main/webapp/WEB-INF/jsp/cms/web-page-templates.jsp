<%--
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
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="webPage" class="com.simisinc.platform.domain.model.cms.WebPage" scope="request"/>
<jsp:useBean id="webPageTemplateList" class="java.util.ArrayList" scope="request"/>
<link rel="stylesheet" type="text/css" href="${ctx}/css/web-page-template-chooser.css" />
<div class="grid-container">
  <form name="templateForm${widgetContext.uniqueId}" method="post">
    <%-- Required by controller --%>
    <input type="hidden" name="widget" value="${widgetContext.uniqueId}" />
    <input type="hidden" name="token" value="${userSession.formToken}" />
    <%-- Form specific --%>
    <input type="hidden" name="webPage" value="${webPage.link}" />
    <input type="hidden" id="templateId" name="templateId" value="-1" />
    <input type="hidden" id="templateUniqueId" name="templateUniqueId" value="-1" />
    <input type="hidden" id="preset" name="preset" value="" />
    <c:if test="${!empty webPage.link && webPage.link ne '/'}">
      <label for="pageTitle"><strong>Page title</strong></label>
      <input type="text" id="pageTitle" name="title" value="<c:out value="${webPage.title}" />" autofocus="autofocus" />
    </c:if>
    <h4>Choose a template for this page</h4>
    <c:if test="${empty webPageTemplateList}">
      <p>No templates were found.</p>
    </c:if>
    <div class="tpl-chooser">
      <div class="tpl-list">
        <input type="search" id="tplSearch" class="tpl-search" placeholder="Search templates..." aria-label="Search templates" />
        <div id="tplCoreList" role="listbox" aria-label="Templates">
          <c:set var="currentCategory" value="---"/>
          <c:forEach items="${webPageTemplateList}" var="template">
            <c:if test="${template.category ne currentCategory}">
              <c:if test="${currentCategory ne '---'}"></div></c:if>
              <div class="tpl-group">
              <h5 class="tpl-category"><c:out value="${fn:toUpperCase(template.category)}" /></h5>
              <c:set var="currentCategory" value="${template.category}"/>
            </c:if>
            <c:set var="tplKey" value="${template.id gt 0 ? 'd' : 'f'}${template.id gt 0 ? template.id : template.uniqueId}" />
            <button type="button" class="tpl-item" role="option" aria-selected="false"
                    data-kind="core" data-key="${tplKey}" data-id="${template.id}" data-unique-id="${template.uniqueId}"
                    data-name="<c:out value="${template.name}"/>" data-category="<c:out value="${template.category}"/>"
                    data-image="<c:if test="${!empty template.imagePath}">${ctx}/images/templates/${url:encodeUri(template.imagePath)}</c:if>"
                    data-preview="<c:out value="${templatePreviewMap[tplKey]}"/>"
                    data-desc="<c:out value="${template.description}"/>">
              <span class="tpl-item-name"><c:out value="${template.name}"/></span>
            </button>
          </c:forEach>
          <c:if test="${currentCategory ne '---'}"></div></c:if>
        </div>
        <c:if test="${!empty visualEditorTemplate}">
          <details class="tpl-presets" id="tplPresets">
            <summary>Design presets for the visual page editor</summary>
            <p class="tpl-hint">Pre-built layouts that open in the visual page editor, ready to customize.</p>
            <div id="tplPresetList" role="listbox" aria-label="Design presets"></div>
          </details>
        </c:if>
        <p id="tplNoResults" class="tpl-hint" style="display:none">No templates match your search.</p>
      </div>
      <div class="tpl-preview-pane" aria-live="polite">
        <div class="tpl-preview-card">
          <h5 id="tplPreviewName">Select a template to preview</h5>
          <p id="tplPreviewMeta" class="tpl-hint"></p>
          <div id="tplPreviewBody" class="tpl-wireframe"><p class="tpl-hint">A representative layout is shown here before you commit.</p></div>
          <p class="tpl-hint">Wireframe preview of the page structure; content is added after the page is created.</p>
          <button type="button" id="tplUse" class="button radius" disabled>Use this template</button>
          <c:choose>
            <c:when test="${!empty returnPage}">
              <a href="${returnPage}" class="button radius secondary">Cancel</a>
            </c:when>
            <c:when test="${!empty webPage.link}">
              <a href="${ctx}${webPage.link}" class="button radius secondary">Cancel</a>
            </c:when>
          </c:choose>
        </div>
      </div>
    </div>
  </form>
</div>
<c:if test="${!empty visualEditorTemplate}">
  <script src="${ctx}/javascript/widgets/editor/pre-designed-templates.js"></script>
</c:if>
<script>
  (function() {
    var form = document.templateForm${widgetContext.uniqueId};
    var selected = null;
    var body = document.getElementById('tplPreviewBody');
    var useBtn = document.getElementById('tplUse');

    function prettyName(n) {
      return String(n).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ');
    }

    function renderWireframe(rows) {
      body.innerHTML = '';
      if (!rows || !rows.length) {
        var p = document.createElement('p');
        p.className = 'tpl-hint';
        p.textContent = 'An empty page, ready for you to build.';
        body.appendChild(p);
        return;
      }
      rows.forEach(function(row) {
        var rowEl = document.createElement('div');
        rowEl.className = 'tpl-wf-row';
        row.forEach(function(col) {
          var colEl = document.createElement('div');
          colEl.className = 'tpl-wf-col';
          colEl.style.flex = col.span + ' 1 0';
          if (!col.widgets.length) {
            colEl.classList.add('empty');
          }
          col.widgets.forEach(function(w) {
            var wEl = document.createElement('div');
            wEl.className = 'tpl-wf-widget';
            wEl.textContent = prettyName(w);
            colEl.appendChild(wEl);
          });
          rowEl.appendChild(colEl);
        });
        body.appendChild(rowEl);
      });
    }

    function select(btn) {
      document.querySelectorAll('.tpl-item').forEach(function(el) {
        el.classList.remove('selected');
        el.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('selected');
      btn.setAttribute('aria-selected', 'true');
      selected = btn;
      document.getElementById('tplPreviewName').textContent = btn.dataset.name;
      document.getElementById('tplPreviewMeta').textContent = btn.dataset.kind === 'preset' ? 'Design preset' : btn.dataset.category;
      var rows = null;
      try { rows = JSON.parse(btn.dataset.preview || '[]'); } catch (e) { rows = []; }
      if ((!rows || !rows.length) && btn.dataset.image && btn.dataset.kind === 'core') {
        body.innerHTML = '';
        var img = document.createElement('img');
        img.src = btn.dataset.image;
        img.alt = btn.dataset.name;
        body.appendChild(img);
      } else {
        renderWireframe(rows);
      }
      useBtn.disabled = false;
    }

    function submitSelected() {
      if (!selected) {
        return;
      }
      document.getElementById('templateId').value = selected.dataset.id;
      document.getElementById('templateUniqueId').value = selected.dataset.uniqueId;
      document.getElementById('preset').value = selected.dataset.kind === 'preset' ? selected.dataset.key : '';
      form.submit();
    }

    document.addEventListener('click', function(e) {
      var btn = e.target.closest('.tpl-item');
      if (btn && form.contains(btn)) {
        select(btn);
      }
    });
    document.addEventListener('dblclick', function(e) {
      var btn = e.target.closest('.tpl-item');
      if (btn && form.contains(btn)) {
        select(btn);
        submitSelected();
      }
    });
    useBtn.addEventListener('click', submitSelected);
    form.addEventListener('submit', function(e) {
      if (!selected) {
        e.preventDefault();
      }
    });

    // Presets from the visual page editor
    var presetList = document.getElementById('tplPresetList');
    var presets = document.getElementById('tplPresets');
    if (presetList && window.preDesignedTemplates && window.preDesignedTemplateLabels) {
      var visualBtn = document.querySelector('.tpl-item[data-key="${visualEditorTemplate.id gt 0 ? 'd' : 'f'}${visualEditorTemplate.id gt 0 ? visualEditorTemplate.id : visualEditorTemplate.uniqueId}"]');
      Object.keys(window.preDesignedTemplateLabels).forEach(function(key) {
        var rowsDef = window.preDesignedTemplates[key];
        if (!rowsDef || !visualBtn) {
          return;
        }
        var rows = rowsDef.map(function(r) {
          var widgets = Array.isArray(r.widgets) ? r.widgets : [];
          return (r.layout || []).map(function(c, i) {
            var m = /small-(\d+)/.exec(c);
            return { span: m ? parseInt(m[1], 10) : 12, widgets: widgets[i] ? [widgets[i].type] : [] };
          });
        });
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tpl-item';
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', 'false');
        b.dataset.kind = 'preset';
        b.dataset.key = key;
        b.dataset.id = visualBtn.dataset.id;
        b.dataset.uniqueId = visualBtn.dataset.uniqueId;
        b.dataset.name = window.preDesignedTemplateLabels[key];
        b.dataset.preview = JSON.stringify(rows);
        var span = document.createElement('span');
        span.className = 'tpl-item-name';
        span.textContent = window.preDesignedTemplateLabels[key];
        b.appendChild(span);
        presetList.appendChild(b);
      });
    }

    // Search filters both lists
    document.getElementById('tplSearch').addEventListener('input', function() {
      var q = this.value.trim().toLowerCase();
      var visible = 0;
      document.querySelectorAll('.tpl-item').forEach(function(el) {
        var show = !q || el.dataset.name.toLowerCase().indexOf(q) >= 0 || (el.dataset.category || '').toLowerCase().indexOf(q) >= 0;
        el.style.display = show ? '' : 'none';
        if (show) { visible++; }
      });
      document.querySelectorAll('.tpl-group').forEach(function(g) {
        var any = Array.prototype.some.call(g.querySelectorAll('.tpl-item'), function(el) { return el.style.display !== 'none'; });
        g.style.display = any ? '' : 'none';
      });
      if (presets && q) { presets.open = true; }
      document.getElementById('tplNoResults').style.display = visible ? 'none' : '';
    });
  })();
</script>
