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
package com.zeroio.platform.presentation.widgets.editor;

import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import com.simisinc.platform.WidgetBase;
import com.simisinc.platform.domain.model.cms.FormDefinition;
import com.simisinc.platform.domain.model.cms.FormField;
import com.simisinc.platform.infrastructure.persistence.cms.FormDataRepository;
import com.simisinc.platform.infrastructure.persistence.cms.FormDefinitionRepository;
import com.simisinc.platform.infrastructure.persistence.cms.FormFieldRepository;
import com.zeroio.platform.application.cms.FormTemplate;
import com.zeroio.platform.application.cms.SaveFormDefinitionCommand;
import com.zeroio.platform.application.cms.SaveFormFieldCommand;
import com.zeroio.platform.infrastructure.permission.Permission;

class VisualFormsEditorWidgetTest extends WidgetBase {

  @Test
  void unauthorizedPostCannotModifyForms() {
    addQueryParameter(widgetContext, "action", "deleteForm");
    addQueryParameter(widgetContext, "formId", "42");
    try (MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class)) {
      new VisualFormsEditorWidget().post(widgetContext);
      forms.verifyNoInteractions();
    }
  }

  @Test
  void contentManagerCanOpenEditor() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "returnPage", "/tenant-home");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<FormDataRepository> formData = mockStatic(FormDataRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      formData.when(FormDataRepository::countByFormUniqueId).thenReturn(java.util.Map.of("contact-us", 3L));
      new VisualFormsEditorWidget().execute(widgetContext);
      Assertions.assertEquals("/cms/visual-forms-editor.jsp", widgetContext.getJsp());
      Assertions.assertEquals("/tenant-home", widgetContext.getRequest().getAttribute("returnPage"));
      Assertions.assertEquals(3L, ((java.util.Map<?, ?>) widgetContext.getRequest().getAttribute("formRecordCounts"))
          .get("contact-us"));
      forms.verify(FormDefinitionRepository::findAll);
      formData.verify(FormDataRepository::countByFormUniqueId);
    }
  }

  @Test
  void communityManagerCanOpenEditor() {
    setRoles(widgetContext, COMMUNITY_MANAGER);
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<FormDataRepository> formData = mockStatic(FormDataRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      new VisualFormsEditorWidget().execute(widgetContext);
      Assertions.assertEquals("/cms/visual-forms-editor.jsp", widgetContext.getJsp());
    }
  }

  @Test
  void externalReturnPageIsRejected() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "returnPage", "https://example.com/");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<FormDataRepository> formData = mockStatic(FormDataRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      new VisualFormsEditorWidget().execute(widgetContext);
      Assertions.assertNull(widgetContext.getRequest().getAttribute("returnPage"));
    }
  }

  @Test
  void contentManagerCanOpenAFormFromTemplate() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "new", "true");
    addQueryParameter(widgetContext, "template", "support-ticket");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<FormDataRepository> formData = mockStatic(FormDataRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      new VisualFormsEditorWidget().execute(widgetContext);
      FormDefinition values = (FormDefinition) widgetContext.getRequest().getAttribute("formValues");
      FormTemplate template = (FormTemplate) widgetContext.getRequest().getAttribute("selectedFormTemplate");
      java.util.List<?> fields = (java.util.List<?>) widgetContext.getRequest().getAttribute("fields");
      Assertions.assertEquals("Support Request", values.getName());
      Assertions.assertEquals("support-ticket", template.getUniqueId());
      Assertions.assertTrue(fields.stream().map(FormField.class::cast)
          .allMatch(field -> !field.getName().contains("attachment") && field.getId() < 0));
      Assertions.assertTrue(fields.stream().map(FormField.class::cast)
          .anyMatch(field -> "issue-details".equals(field.getName())));
      Assertions.assertEquals(12, ((java.util.List<?>) widgetContext.getRequest().getAttribute("formTemplates")).size());
    }
  }

  @Test
  void contentManagerCanCreateForm() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "saveForm");
    addQueryParameter(widgetContext, "name", "Contact Us");
    addQueryParameter(widgetContext, "uniqueId", "contact-team");
    addQueryParameter(widgetContext, "enabled", "true");
    FormDefinition saved = new FormDefinition();
    saved.setId(42L);
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<SaveFormDefinitionCommand> save = mockStatic(SaveFormDefinitionCommand.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      save.when(() -> SaveFormDefinitionCommand.saveFormDefinition(org.mockito.ArgumentMatchers.any())).thenReturn(saved);
      new VisualFormsEditorWidget().post(widgetContext);
      Assertions.assertEquals("/admin/visual-forms-editor?formId=42", widgetContext.getRedirect());
      save.verify(() -> SaveFormDefinitionCommand
          .saveFormDefinition(org.mockito.ArgumentMatchers.argThat(form -> "Contact Us".equals(form.getName())
              && "contact-team".equals(form.getUniqueId()) && form.getEnabled())));
    }
  }

  @Test
  void invalidFieldRetainsFormAndOptions() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "saveField");
    addQueryParameter(widgetContext, "formId", "42");
    addQueryParameter(widgetContext, "label", "Choice");
    addQueryParameter(widgetContext, "fieldName", "Invalid_Name");
    addQueryParameter(widgetContext, "options", "a=Alpha");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      new VisualFormsEditorWidget().post(widgetContext);
      Assertions.assertEquals("/admin/visual-forms-editor?formId=42", widgetContext.getRedirect());
      Assertions.assertNotNull(widgetContext.getRequestObject());
      Assertions.assertEquals("a=Alpha", widgetContext.getSharedRequestValue("formFieldOptions"));
      Assertions.assertNotNull(widgetContext.getErrorMessage());
    }
  }

  @Test
  void contentManagerCanCreateSelectField() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "saveField");
    addQueryParameter(widgetContext, "formId", "42");
    addQueryParameter(widgetContext, "label", "Reason");
    addQueryParameter(widgetContext, "type", "select");
    addQueryParameter(widgetContext, "options", "help=Help\nother=Other");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<SaveFormFieldCommand> save = mockStatic(SaveFormFieldCommand.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      save.when(() -> SaveFormFieldCommand.saveField(org.mockito.ArgumentMatchers.any()))
          .thenAnswer(invocation -> invocation.getArgument(0));
      new VisualFormsEditorWidget().post(widgetContext);
      Assertions.assertEquals("/admin/visual-forms-editor?formId=42", widgetContext.getRedirect());
      save.verify(() -> SaveFormFieldCommand.saveField(org.mockito.ArgumentMatchers
          .argThat(field -> field.getFormDefinitionId() == 42 && "Help".equals(field.getListOfOptions().get("help")))));
    }
  }

  @Test
  void contentManagerCanReorderFields() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "reorderFields");
    addQueryParameter(widgetContext, "formId", "42");
    addQueryParameter(widgetContext, "fieldOrder", "8, 7");
    FormField first = new FormField();
    first.setId(7L);
    first.setFormDefinitionId(42L);
    FormField second = new FormField();
    second.setId(8L);
    second.setFormDefinitionId(42L);
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormFieldRepository> fields = mockStatic(FormFieldRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      fields.when(() -> FormFieldRepository.findAllByFormDefinitionId(42)).thenReturn(java.util.List.of(first, second));
      fields.when(() -> FormFieldRepository.reorderFields(org.mockito.ArgumentMatchers.eq(42L), org.mockito.ArgumentMatchers.any()))
          .thenReturn(true);
      new VisualFormsEditorWidget().post(widgetContext);
      fields.verify(() -> FormFieldRepository.reorderFields(org.mockito.ArgumentMatchers.eq(42L),
          org.mockito.ArgumentMatchers.argThat(ids -> ids.equals(java.util.List.of(8L, 7L)))));
      Assertions.assertEquals("/admin/visual-forms-editor?formId=42", widgetContext.getRedirect());
      Assertions.assertNull(widgetContext.getErrorMessage());
    }
  }

  @Test
  void savingFormPersistsTheFieldDraft() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "saveForm");
    addQueryParameter(widgetContext, "formId", "42");
    addQueryParameter(widgetContext, "name", "Contact Us");
    addQueryParameter(widgetContext, "fieldsPresent", "true");
    widgetContext.getParameterMap().put("fieldId", new String[] { "7", "-1" });
    widgetContext.getParameterMap().put("fieldLabel", new String[] { "Email", "Message" });
    widgetContext.getParameterMap().put("fieldName", new String[] { "email-address", "message" });
    widgetContext.getParameterMap().put("fieldType", new String[] { "email", "textarea" });
    widgetContext.getParameterMap().put("fieldPlaceholder", new String[] { "you@example.com", "" });
    widgetContext.getParameterMap().put("fieldDefaultValue", new String[] { "", "" });
    widgetContext.getParameterMap().put("fieldRequired", new String[] { "true", "false" });
    widgetContext.getParameterMap().put("fieldOptions", new String[] { "", "" });
    FormDefinition saved = new FormDefinition();
    saved.setId(42L);
    FormField retained = new FormField();
    retained.setId(7L);
    retained.setFormDefinitionId(42L);
    FormField removed = new FormField();
    removed.setId(8L);
    removed.setFormDefinitionId(42L);
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class);
        MockedStatic<SaveFormDefinitionCommand> saveForm = mockStatic(SaveFormDefinitionCommand.class);
        MockedStatic<SaveFormFieldCommand> saveField = mockStatic(SaveFormFieldCommand.class);
        MockedStatic<FormFieldRepository> fields = mockStatic(FormFieldRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      forms.when(() -> FormDefinitionRepository.findById(42)).thenReturn(saved);
      saveForm.when(() -> SaveFormDefinitionCommand.saveFormDefinition(org.mockito.ArgumentMatchers.any())).thenReturn(saved);
      fields.when(() -> FormFieldRepository.findAllByFormDefinitionId(42)).thenReturn(java.util.List.of(retained, removed));
      fields.when(() -> FormFieldRepository.remove(removed)).thenReturn(true);
      fields.when(() -> FormFieldRepository.reorderFields(org.mockito.ArgumentMatchers.eq(42L), org.mockito.ArgumentMatchers.any()))
          .thenReturn(true);
      saveField.when(() -> SaveFormFieldCommand.saveField(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation -> {
        FormField field = invocation.getArgument(0);
        if (field.getId() == -1) {
          field.setId(9L);
        }
        return field;
      });
      new VisualFormsEditorWidget().post(widgetContext);
      saveField.verify(() -> SaveFormFieldCommand.saveField(org.mockito.ArgumentMatchers
          .argThat(field -> field.getId() == 7 && field.isRequired() && "email-address".equals(field.getName()))));
      saveField.verify(() -> SaveFormFieldCommand.saveField(org.mockito.ArgumentMatchers
          .argThat(field -> field.getId() == 9 && "textarea".equals(field.getType()))));
      fields.verify(() -> FormFieldRepository.remove(removed));
      fields.verify(() -> FormFieldRepository.reorderFields(org.mockito.ArgumentMatchers.eq(42L),
          org.mockito.ArgumentMatchers.argThat(ids -> ids.equals(java.util.List.of(7L, 9L)))));
      Assertions.assertEquals("/admin/visual-forms-editor?formId=42", widgetContext.getRedirect());
      Assertions.assertNull(widgetContext.getErrorMessage());
    }
  }

  @Test
  void incompleteFieldOrderIsRejected() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "action", "reorderFields");
    addQueryParameter(widgetContext, "formId", "42");
    addQueryParameter(widgetContext, "fieldOrder", "7");
    FormField first = new FormField();
    first.setId(7L);
    FormField second = new FormField();
    second.setId(8L);
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<FormFieldRepository> fields = mockStatic(FormFieldRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-forms-editor.access", widgetContext.getUserSession())).thenReturn(true);
      fields.when(() -> FormFieldRepository.findAllByFormDefinitionId(42)).thenReturn(java.util.List.of(first, second));
      new VisualFormsEditorWidget().post(widgetContext);
      fields.verify(() -> FormFieldRepository.reorderFields(org.mockito.ArgumentMatchers.anyLong(),
          org.mockito.ArgumentMatchers.any()), org.mockito.Mockito.never());
      Assertions.assertNotNull(widgetContext.getErrorMessage());
    }
  }

  @Test
  void renamingFormPreservesIdentifier() throws Exception {
    FormDefinition existing = new FormDefinition();
    existing.setId(42L);
    existing.setName("Contact Us");
    existing.setUniqueId("contact-us");
    FormDefinition update = new FormDefinition();
    update.setId(42L);
    update.setName("Contact Our Team");
    update.setModifiedBy(1);
    try (MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class)) {
      forms.when(() -> FormDefinitionRepository.findById(42)).thenReturn(existing);
      forms.when(() -> FormDefinitionRepository.save(org.mockito.ArgumentMatchers.any()))
          .thenAnswer(invocation -> invocation.getArgument(0));
      Assertions.assertEquals("contact-us", SaveFormDefinitionCommand.saveFormDefinition(update).getUniqueId());
    }
  }

  @Test
  void editingFormAllowsAChangedIdentifier() throws Exception {
    FormDefinition existing = new FormDefinition();
    existing.setId(42L);
    existing.setName("Contact Us");
    existing.setUniqueId("contact-us");
    FormDefinition update = new FormDefinition();
    update.setId(42L);
    update.setName("Contact Our Team");
    update.setUniqueId("contact-team");
    update.setModifiedBy(1);
    try (MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class)) {
      forms.when(() -> FormDefinitionRepository.findById(42)).thenReturn(existing);
      forms.when(() -> FormDefinitionRepository.findByUniqueId("contact-team")).thenReturn(null);
      forms.when(() -> FormDefinitionRepository.save(org.mockito.ArgumentMatchers.any()))
          .thenAnswer(invocation -> invocation.getArgument(0));
      Assertions.assertEquals("contact-team", SaveFormDefinitionCommand.saveFormDefinition(update).getUniqueId());
    }
  }

  @Test
  void editingFormRejectsAnIdentifierUsedByAnotherForm() throws Exception {
    FormDefinition existing = new FormDefinition();
    existing.setId(42L);
    existing.setUniqueId("contact-us");
    FormDefinition duplicate = new FormDefinition();
    duplicate.setId(43L);
    duplicate.setUniqueId("contact-team");
    FormDefinition update = new FormDefinition();
    update.setId(42L);
    update.setName("Contact Our Team");
    update.setUniqueId("contact-team");
    update.setModifiedBy(1);
    try (MockedStatic<FormDefinitionRepository> forms = mockStatic(FormDefinitionRepository.class)) {
      forms.when(() -> FormDefinitionRepository.findById(42)).thenReturn(existing);
      forms.when(() -> FormDefinitionRepository.findByUniqueId("contact-team")).thenReturn(duplicate);
      Assertions.assertThrows(com.simisinc.platform.application.DataException.class,
          () -> SaveFormDefinitionCommand.saveFormDefinition(update));
    }
  }
}