<%--
  ~ Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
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
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="property" uri="/WEB-INF/tlds/property-tags.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<g:compress><link rel="stylesheet" href="${ctx}/css/visual-content-editor.css" /></g:compress>
<g:compress><link rel="stylesheet" href="${ctx}/css/visual-forms-editor.css" /></g:compress>
<div class="forms-editor">
  <div id="editor-toolbar">
    <div class="titlebar-left">
      <a href="${ctx}/"><img src="${ctx}/images/favicon.png" alt="Home" /></a>
      <c:set var="editorName" value="Forms" />
      <c:set var="activeApp" value="forms" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>
    <div class="toolbar-section left"><a class="button success no-gap radius" href="${ctx}/admin/visual-forms-editor?new=true"><i class="${font:far()} fa-plus"></i> New Form</a></div>
    <div class="titlebar-right"><%@include file="editor-site-exit.jspf" %></div>
  </div>
  <%@include file="../page_messages.jspf" %>
  <div class="forms-editor-layout">
    <aside class="forms-sidebar" aria-label="Forms">
      <h2>Forms</h2>
      <c:if test="${empty forms}"><p>No forms yet.</p></c:if>
      <ul>
        <c:forEach items="${forms}" var="item">
          <c:set var="recordCount" value="${formRecordCounts[item.uniqueId]}"/>
          <li><a class="${item.id == form.id ? 'selected' : ''}" href="${ctx}/admin/visual-forms-editor?formId=${item.id}"><span class="forms-sidebar-name"><c:out value="${item.name}"/></span><span class="forms-sidebar-labels"><c:if test="${recordCount gt 0}"><span class="forms-record-count" aria-label="${recordCount} related records"><c:out value="${recordCount}"/></span></c:if><c:if test="${!item.enabled}"><span class="forms-disabled-label">Disabled</span></c:if></span></a></li>
        </c:forEach>
      </ul>
    </aside>
    <main class="forms-main">
      <c:choose>
        <c:when test="${empty form and param['new'] ne 'true'}">
          <div class="forms-empty"><h1>Forms</h1><p>Select a form or create a new one.</p><a class="button primary" href="${ctx}/admin/visual-forms-editor?new=true">Create Form</a></div>
        </c:when>
        <c:otherwise>
          <c:if test="${empty formValues}"><c:set var="formValues" value="${form}"/></c:if>
          <div class="forms-heading"><div><h1><c:choose><c:when test="${empty form}">New Form</c:when><c:otherwise><c:out value="${form.name}"/></c:otherwise></c:choose></h1><c:if test="${not empty form}"><span>Form ID: <code><c:out value="${form.uniqueId}"/></code></span></c:if></div></div>
          <form method="post" class="forms-properties" id="forms-settings">
            <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/><input type="hidden" name="token" value="${userSession.formToken}"/>
            <input type="hidden" name="action" value="saveForm"/><input type="hidden" name="formId" value="${empty form ? -1 : form.id}"/>
            <input type="hidden" name="fieldsPresent" value="true"/>
            <label class="forms-reference-label">Form Reference Name
              <input name="name" value="<c:out value='${formValues.name}'/>" required maxlength="255" placeholder="Contact us form"/>
            </label>
            <div class="forms-canvas">
              <div class="forms-canvas-section forms-canvas-heading">
                <label class="forms-preview-title">
                  <span>Title</span>
                  <input name="title" value="<c:out value='${formValues.title}'/>" maxlength="255" placeholder="How can we help?"/>
                </label>
                <label class="forms-preview-subtitle">
                  <span>Subtitle</span>
                  <input name="subtitle" value="<c:out value='${formValues.subtitle}'/>" placeholder="Tell us a little more and we will be in touch."/>
                </label>
              </div>

              <div class="forms-canvas-section forms-field-canvas">
                <div class="forms-section-heading">
                  <div><h2>Fields</h2><p>Drag fields to arrange them in the order people will see them.</p></div>
                  <button type="button" class="button success small no-gap radius js-add-field"><i class="${font:far()} fa-plus"></i> Add Field</button>
                </div>
                <c:choose>
                  <c:when test="${empty fields}">
                    <div class="forms-field-placeholder"><i class="${font:far()} fa-table-list" aria-hidden="true"></i><strong>No fields yet</strong><span>Use Add Field to create the first field.</span></div>
                  </c:when>
                </c:choose>
                    <ul class="forms-field-list ${empty fields ? 'is-empty' : ''}" id="forms-field-list" aria-label="Form fields">
                      <c:forEach items="${fields}" var="item">
                        <li class="forms-field-card" data-field-id="${item.id}">
                          <input type="hidden" name="fieldId" value="${item.id}"/>
                          <input type="hidden" name="fieldLabel" value="<c:out value='${item.label}'/>"/>
                          <input type="hidden" name="fieldName" value="<c:out value='${item.name}'/>"/>
                          <input type="hidden" name="fieldType" value="<c:out value='${item.type}'/>"/>
                          <input type="hidden" name="fieldPlaceholder" value="<c:out value='${item.placeholder}'/>"/>
                          <input type="hidden" name="fieldDefaultValue" value="<c:out value='${item.defaultValue}'/>"/>
                          <input type="hidden" name="fieldRequired" value="${item.required ? 'true' : 'false'}"/>
                          <textarea hidden name="fieldOptions"><c:forEach items="${item.listOfOptions}" var="option" varStatus="status"><c:out value="${option.key}"/>=<c:out value="${option.value}"/><c:if test="${!status.last}">&#10;</c:if></c:forEach></textarea>
                          <button type="button" class="forms-drag-handle" draggable="true" title="Drag to reorder" aria-label="Drag <c:out value='${item.label}'/> to reorder"><i class="${font:far()} fa-grip-vertical"></i></button>
                          <div class="forms-field-summary">
                            <span class="forms-field-label"><c:out value="${item.label}"/><c:if test="${item.required}"> <sup aria-label="required">*</sup></c:if></span>
                            <span class="forms-field-meta"><code><c:out value="${item.name}"/></code> &middot; <c:out value="${item.type}"/></span>
                          </div>
                          <div class="forms-field-actions">
                            <button type="button" class="button hollow tiny js-edit-field" title="Edit field" aria-label="Edit <c:out value='${item.label}'/>"><i class="${font:far()} fa-pen"></i></button>
                            <button type="button" class="button hollow alert tiny js-delete-field" data-field-id="${item.id}" title="Delete field" aria-label="Delete <c:out value='${item.label}'/>"><i class="${font:far()} fa-trash"></i></button>
                          </div>
                        </li>
                      </c:forEach>
                    </ul>
                <div class="forms-submit-preview">
                  <label><span>Submit Button</span><input name="buttonName" value="<c:out value='${formValues.buttonName}'/>" placeholder="Submit" maxlength="100"/></label>
                </div>
              </div>

              <div class="forms-canvas-section forms-after-submit">
                <div class="forms-section-heading"><div><span class="forms-section-kicker">After submitting</span><h2>Confirmation</h2></div></div>
                <div class="forms-grid forms-confirmation-grid">
                  <label>Success Title <input name="successTitle" value="<c:out value='${formValues.successTitle}'/>" placeholder="Thank you!"/></label>
                  <label>Success Message <textarea name="successMessage" rows="3" placeholder="We received your message and will respond soon."><c:out value="${formValues.successMessage}"/></textarea></label>
                  <label class="wide">Email submissions to <span class="forms-optional">(optional)</span><input type="email" name="emailTo" value="<c:out value='${formValues.emailTo}'/>" placeholder="name@example.com"/></label>
                </div>
              </div>
            </div>
            <div class="forms-toggles" aria-label="Form options">
              <label><input type="checkbox" name="enabled" value="true" ${empty formValues or formValues.enabled ? 'checked' : ''}/> Enabled</label>
              <label><input type="checkbox" name="useCaptcha" value="true" ${formValues.useCaptcha ? 'checked' : ''}/> Require CAPTCHA</label>
              <label><input type="checkbox" name="checkForSpam" value="true" ${empty formValues or formValues.checkForSpam ? 'checked' : ''}/> Check for spam</label>
            </div>
          </form>
          <div class="forms-action-bar">
            <c:if test="${not empty form}"><form method="post" class="forms-delete" onsubmit="return confirm('Delete this form and all its fields?')"><input type="hidden" name="widget" value="${widgetContext.uniqueId}"/><input type="hidden" name="token" value="${userSession.formToken}"/><input type="hidden" name="action" value="deleteForm"/><input type="hidden" name="formId" value="${form.id}"/><button class="button hollow alert radius"><i class="${font:far()} fa-trash"></i> Delete Form</button></form></c:if>
            <button type="submit" form="forms-settings" class="button primary radius"><i class="${font:far()} fa-floppy-disk"></i> Save Form</button>
          </div>
            <div id="form-field-modal" class="reveal large forms-field-modal" data-reveal data-close-on-click="false" data-animation-in="slide-in-down fast" role="dialog" aria-modal="true" aria-labelledby="form-field-modal-title">
              <button class="close-button" data-close aria-label="Close field editor" type="button"><span aria-hidden="true">&times;</span></button>
              <form id="field-editor" class="forms-field-editor">
                <input type="hidden" name="fieldId" value="-1"/>
                <div class="forms-modal-heading"><span class="forms-section-kicker">Form field</span><h2 id="form-field-modal-title">Add Field</h2><p>Define how this field is shown and how its value is submitted. It will be saved with the form.</p></div>
                <div class="forms-grid forms-field-editor-grid">
                  <label>Label <input name="label" value="<c:out value='${field.label}'/>" maxlength="255" required placeholder="Email address"/></label>
                  <label>Field Reference Name <input name="fieldName" value="<c:out value='${field.name}'/>" maxlength="255" placeholder="Generated from label"/></label>
                  <label>Placeholder <input name="placeholder" value="<c:out value='${field.placeholder}'/>" maxlength="255"/></label>
                  <label>Type <select name="type"><option value="text" ${empty field.type or field.type == 'text' ? 'selected' : ''}>Text</option><option value="email" ${field.type == 'email' ? 'selected' : ''}>Email</option><option value="textarea" ${field.type == 'textarea' ? 'selected' : ''}>Paragraph</option><option value="select" ${field.type == 'select' ? 'selected' : ''}>Select</option><option value="checkbox" ${field.type == 'checkbox' ? 'selected' : ''}>Checkbox</option><option value="date" ${field.type == 'date' ? 'selected' : ''}>Date</option></select></label>
                  <label class="wide">Default Value <input name="defaultValue" value="<c:out value='${field.defaultValue}'/>" maxlength="255"/></label>
                  <label class="wide">Options <span class="forms-label-help">For select fields: one per line, as <code>value=label</code> or a single value.</span><textarea name="options" rows="4"><c:out value="${fieldOptions}"/></textarea></label>
                </div>
                <label class="forms-required-option"><input type="checkbox" name="required" value="true" ${field.required ? 'checked' : ''}/> Require this field</label>
                <div class="forms-modal-actions"><button type="button" class="button secondary" data-close>Cancel</button><button class="button primary radius"><i class="${font:far()} fa-check"></i> <span class="js-field-apply-label">Add Field</span></button></div>
              </form>
            </div>
        </c:otherwise>
      </c:choose>
    </main>
  </div>
</div>
<g:compress><script src="${ctx}/javascript/apps-menu-controller.js"></script></g:compress>
<g:compress><script src="${ctx}/javascript/visual-forms-editor.js"></script></g:compress>
<script>
  setupEditorAppSwitcher();
  setupVisualFormsEditor();
</script>
