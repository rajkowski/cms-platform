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
      <%@include file="editor-workspace-switcher.jspf" %>
      <c:set var="editorName" value="Forms" />
      <c:set var="activeApp" value="forms" />
      <%@include file="editor-app-switcher.jspf" %>
    </div>
    <div class="toolbar-section left">
      <a class="button success no-gap radius" href="${ctx}/admin/visual-forms-editor?new=true"><i class="${font:fas()} fa-plus"></i> New Form</a>
      <button type="button" class="button hollow success no-gap radius" data-open="form-template-modal"><i class="${font:fas()} fa-wand-magic-sparkles"></i> New from Template</button>
    </div>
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
          <div class="forms-empty"><h1>Forms</h1><p>Select a form or create a new one.</p><a class="button primary" href="${ctx}/admin/visual-forms-editor?new=true">Create Form</a> <button type="button" class="button hollow primary" data-open="form-template-modal">New from Template</button></div>
        </c:when>
        <c:otherwise>
          <c:if test="${empty formValues}"><c:set var="formValues" value="${form}"/></c:if>
          <c:if test="${not empty selectedFormTemplate}">
            <div class="forms-template-notice"><i class="${font:fas()} fa-wand-magic-sparkles" aria-hidden="true"></i><span>Starting from <strong><c:out value="${selectedFormTemplate.name}"/></strong>. Customize any fields before saving.</span></div>
          </c:if>
          <form method="post" id="forms-settings">
            <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/><input type="hidden" name="token" value="${userSession.formToken}"/>
            <input type="hidden" name="action" value="saveForm"/><input type="hidden" name="formId" value="${empty form ? -1 : form.id}"/>
            <input type="hidden" name="fieldsPresent" value="true"/>
            <div class="forms-heading"><div>
              <div class="forms-name-control">
                <h1><label for="form-name">
                  <span class="forms-name-accessible-label">Form Reference Name</span>
                  <input id="form-name" name="name" value="<c:out value='${formValues.name}'/>" required maxlength="255" placeholder="Form Reference Name" ${empty form ? 'autofocus' : ''}/>
                </label></h1>
                <button type="button" class="forms-name-edit js-edit-form-name" title="Edit reference name" aria-label="Edit reference name"><i class="${font:fas()} fa-pen"></i></button>
              </div>
              <label class="forms-id-control" for="form-unique-id">
                <span>Form ID:</span>
                <input id="form-unique-id" name="uniqueId" value="<c:out value='${formValues.uniqueId}'/>" maxlength="255" pattern="[a-z0-9-]+" placeholder="form-id" title="Use only lowercase letters, numbers, and dashes"/>
              </label>
            </div></div>
            <div class="forms-properties">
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
                  <button type="button" class="button success small no-gap radius js-add-field"><i class="${font:fas()} fa-plus"></i> Add Field</button>
                </div>
                <c:choose>
                  <c:when test="${empty fields}">
                    <div class="forms-field-placeholder"><i class="${font:fas()} fa-table-list" aria-hidden="true"></i><strong>No fields yet</strong><span>Use Add Field to create the first field.</span></div>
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
                          <button type="button" class="forms-drag-handle" draggable="true" title="Drag to reorder" aria-label="Drag <c:out value='${item.label}'/> to reorder"><i class="${font:fas()} fa-grip-vertical"></i></button>
                          <div class="forms-field-summary">
                            <span class="forms-field-label"><c:out value="${item.label}"/><c:if test="${item.required}"> <sup aria-label="required">*</sup></c:if><c:if test="${not empty item.placeholder}"><span class="forms-field-placeholder-value"> &middot; <c:out value="${item.placeholder}"/></span></c:if></span>
                            <span class="forms-field-meta"><code><c:out value="${item.name}"/></code><span class="forms-field-type"> &middot; <c:out value="${item.type}"/></span><span class="forms-field-options"><c:if test="${item.type == 'select' and not empty item.listOfOptions}"> &middot; <c:forEach items="${item.listOfOptions}" var="option" varStatus="status" begin="0" end="2"><c:out value="${option.value}"/><c:if test="${!status.last and status.index lt 2}">, </c:if></c:forEach><c:if test="${item.listOfOptions.size() gt 3}">&hellip;</c:if></c:if></span></span>
                          </div>
                          <div class="forms-field-actions">
                            <button type="button" class="button hollow tiny js-edit-field" title="Edit field" aria-label="Edit <c:out value='${item.label}'/>"><i class="${font:fas()} fa-pen"></i></button>
                            <button type="button" class="button hollow alert tiny js-delete-field" data-field-id="${item.id}" title="Delete field" aria-label="Delete <c:out value='${item.label}'/>"><i class="${font:fas()} fa-trash"></i></button>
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
            </div>
          </form>
          <div class="forms-action-bar">
            <button type="submit" form="forms-settings" class="button primary radius"><i class="${font:fas()} fa-floppy-disk"></i> Save Form</button>
            <c:if test="${not empty form}"><form method="post" class="forms-delete" onsubmit="return confirm('Delete this form and all its fields?')"><input type="hidden" name="widget" value="${widgetContext.uniqueId}"/><input type="hidden" name="token" value="${userSession.formToken}"/><input type="hidden" name="action" value="deleteForm"/><input type="hidden" name="formId" value="${form.id}"/><button class="button hollow alert radius"><i class="${font:fas()} fa-trash"></i> Delete Form</button></form></c:if>
          </div>
            <div id="form-field-modal" class="reveal large forms-field-modal" data-reveal data-close-on-click="false" data-animation-in="slide-in-down fast" role="dialog" aria-modal="true" aria-labelledby="form-field-modal-title">
              <button class="close-button" data-close aria-label="Close field editor" type="button"><span aria-hidden="true">&times;</span></button>
              <form id="field-editor" class="forms-field-editor">
                <input type="hidden" name="fieldId" value="-1"/>
                <div class="forms-modal-heading"><span class="forms-section-kicker">Form field</span><h2 id="form-field-modal-title">Add Field</h2><p>Define how this field is shown and how its value is submitted. It will be saved with the form.</p></div>
                <div class="forms-grid forms-field-editor-grid">
                  <label>Label <input name="label" value="<c:out value='${field.label}'/>" maxlength="255" required placeholder="Email address"/></label>
                  <label>Field Reference Name <input name="fieldName" value="<c:out value='${field.name}'/>" maxlength="255" required pattern="[a-z0-9-]+" placeholder="generated-from-label" title="Use only lowercase letters, numbers, and dashes"/></label>
                  <label>Placeholder <input name="placeholder" value="<c:out value='${field.placeholder}'/>" maxlength="255"/></label>
                  <label>Type <select name="type"><option value="text" ${empty field.type or field.type == 'text' ? 'selected' : ''}>Text</option><option value="email" ${field.type == 'email' ? 'selected' : ''}>Email</option><option value="textarea" ${field.type == 'textarea' ? 'selected' : ''}>Paragraph</option><option value="select" ${field.type == 'select' ? 'selected' : ''}>Select from a list</option><option value="checkbox" ${field.type == 'checkbox' ? 'selected' : ''}>Checkbox</option><option value="date" ${field.type == 'date' ? 'selected' : ''}>Date</option></select></label>
                  <label class="wide">Default Value <input name="defaultValue" value="<c:out value='${field.defaultValue}'/>" maxlength="255"/></label>
                  <div class="wide forms-options-editor">
                    <div class="forms-options-heading"><div><strong>Options</strong><span class="forms-label-help">The label is shown; the option reference value is submitted.</span></div></div>
                    <div class="forms-options-list js-options-list" aria-live="polite"></div>
                    <button type="button" class="button hollow small no-gap radius js-add-option"><i class="${font:fas()} fa-plus"></i> Add Option</button>
                    <details class="forms-options-bulk">
                      <summary>Add many options</summary>
                      <p>Paste one option per line. Use <code>option-reference-value=label</code>, or enter one value to use it for both.</p>
                      <textarea class="js-options-bulk-input" rows="5" placeholder="small=Small&#10;medium=Medium&#10;large=Large"></textarea>
                      <button type="button" class="button secondary small radius js-add-many-options">Add Options</button>
                    </details>
                    <textarea hidden name="options"><c:out value="${fieldOptions}"/></textarea>
                  </div>
                </div>
                <label class="forms-required-option"><input type="checkbox" name="required" value="true" ${field.required ? 'checked' : ''}/> Require this field</label>
                <div class="forms-modal-actions"><button type="button" class="button secondary" data-close>Cancel</button><button class="button primary radius"><i class="${font:fas()} fa-check"></i> <span class="js-field-apply-label">Add Field</span></button></div>
              </form>
            </div>
        </c:otherwise>
      </c:choose>
    </main>
  </div>
  <div id="form-template-modal" class="reveal large forms-template-modal" data-reveal data-animation-in="slide-in-down fast" role="dialog" aria-modal="true" aria-labelledby="form-template-modal-title">
    <button class="close-button" data-close aria-label="Close template chooser" type="button"><span aria-hidden="true">&times;</span></button>
    <div class="forms-modal-heading">
      <span class="forms-section-kicker">Start with a template</span>
      <h2 id="form-template-modal-title">Choose a Form Template</h2>
      <p>Templates include editable form details and fields. Select one to open a new draft.</p>
    </div>
    <div class="forms-template-list">
      <c:forEach items="${formTemplates}" var="template">
        <c:url var="templateUrl" value="/admin/visual-forms-editor">
          <c:param name="new" value="true"/>
          <c:param name="template" value="${template.uniqueId}"/>
        </c:url>
        <a class="forms-template-card" href="<c:out value='${templateUrl}'/>">
          <span class="forms-template-category"><c:out value="${template.category}"/></span>
          <strong><c:out value="${template.name}"/></strong>
          <span class="forms-template-description"><c:out value="${template.description}"/></span>
          <span class="forms-template-fields"><c:out value="${template.fields.size()}"/> fields <i class="${font:fas()} fa-arrow-right" aria-hidden="true"></i></span>
        </a>
      </c:forEach>
    </div>
  </div>
</div>
<g:compress><script src="${ctx}/javascript/apps-menu-controller.js"></script></g:compress>
<g:compress><script src="${ctx}/javascript/visual-forms-editor.js"></script></g:compress>
<script>
  setupEditorAppSwitcher();
  setupVisualFormsEditor();
</script>
