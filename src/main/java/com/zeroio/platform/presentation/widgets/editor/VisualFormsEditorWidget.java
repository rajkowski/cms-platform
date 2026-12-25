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

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.cms.UrlCommand;
import com.simisinc.platform.domain.model.cms.FormDefinition;
import com.simisinc.platform.domain.model.cms.FormField;
import com.simisinc.platform.infrastructure.persistence.cms.FormDataRepository;
import com.simisinc.platform.infrastructure.persistence.cms.FormDefinitionRepository;
import com.simisinc.platform.infrastructure.persistence.cms.FormFieldRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.cms.FormTemplate;
import com.zeroio.platform.application.cms.LoadFormTemplatesCommand;
import com.zeroio.platform.application.cms.SaveFormDefinitionCommand;
import com.zeroio.platform.application.cms.SaveFormFieldCommand;
import com.zeroio.platform.infrastructure.permission.Permission;

public class VisualFormsEditorWidget extends GenericWidget {

  static final long serialVersionUID = 1L;
  private static final String PATH = "/admin/visual-forms-editor";

  private boolean allowed(WidgetContext context) {
    return (context.hasRole("admin") || context.hasRole("content-manager") || context.hasRole("community-manager"))
        && Permission.check("cms.visual-forms-editor.access", context.getUserSession());
  }

  public WidgetContext execute(WidgetContext context) {
    if (!allowed(context)) {
      return context;
    }
    String returnPage = UrlCommand.getValidReturnPage(context.getParameter("returnPage"));
    context.getRequest().setAttribute("returnPage", returnPage);
    context.getRequest().setAttribute("forms", FormDefinitionRepository.findAll());
    context.getRequest().setAttribute("formRecordCounts", FormDataRepository.countByFormUniqueId());
    context.getRequest().setAttribute("formTemplates", LoadFormTemplatesCommand.loadAll());
    long formId = context.getParameterAsLong("formId");
    FormDefinition form = FormDefinitionRepository.findById(formId);
    Object requestObject = context.getRequestObject();
    if (requestObject instanceof FormDefinition) {
      context.getRequest().setAttribute("formValues", requestObject);
    }
    if (form != null) {
      context.getRequest().setAttribute("form", form);
      context.getRequest().setAttribute("fields", FormFieldRepository.findAllByFormDefinitionId(formId));
      FormField field = requestObject instanceof FormField ? (FormField) requestObject
          : FormFieldRepository.findById(context.getParameterAsLong("fieldId"));
      if (field != null && field.getFormDefinitionId() == formId) {
        context.getRequest().setAttribute("field", field);
        if (requestObject instanceof FormField) {
          context.getRequest().setAttribute("fieldOptions", context.getSharedRequestValue("formFieldOptions"));
        } else if (field.getListOfOptions() != null) {
          StringBuilder options = new StringBuilder();
          field.getListOfOptions().forEach((key, value) -> {
            if (options.length() > 0) {
              options.append('\n');
            }
            options.append(key).append('=').append(value);
          });
          context.getRequest().setAttribute("fieldOptions", options.toString());
        }
      }
    } else if ("true".equals(context.getParameter("new"))) {
      FormTemplate template = LoadFormTemplatesCommand.load(context.getParameter("template"));
      if (template != null) {
        context.getRequest().setAttribute("formValues", template.getForm());
        context.getRequest().setAttribute("fields", template.getFields());
        context.getRequest().setAttribute("selectedFormTemplate", template);
      }
    }
    context.setJsp("/cms/visual-forms-editor.jsp");
    return context;
  }

  public WidgetContext post(WidgetContext context) {
    if (!allowed(context)) {
      return context;
    }
    long formId = context.getParameterAsLong("formId");
    String action = context.getParameter("action");
    try {
      if ("saveForm".equals(action)) {
        FormDefinition form = new FormDefinition();
        form.setId(formId);
        form.setName(context.getParameter("name"));
        form.setUniqueId(context.getParameter("uniqueId"));
        form.setTitle(context.getParameter("title"));
        form.setSubtitle(context.getParameter("subtitle"));
        form.setButtonName(context.getParameter("buttonName"));
        form.setSuccessTitle(context.getParameter("successTitle"));
        form.setSuccessMessage(context.getParameter("successMessage"));
        form.setEmailTo(context.getParameter("emailTo"));
        form.setUseCaptcha("true".equals(context.getParameter("useCaptcha")));
        form.setCheckForSpam("true".equals(context.getParameter("checkForSpam")));
        form.setEnabled("true".equals(context.getParameter("enabled")));
        form.setCreatedBy(context.getUserId());
        form.setModifiedBy(context.getUserId());
        context.setRequestObject(form);
        FormDefinition existing = FormDefinitionRepository.findById(formId);
        if (existing != null) {
          form.setShowPrivacyNotice(existing.getShowPrivacyNotice());
          form.setSendConfirmationToSubmitter(existing.getSendConfirmationToSubmitter());
          form.setConfirmationSubject(existing.getConfirmationSubject());
          form.setConfirmationMessage(existing.getConfirmationMessage());
        }
        FormDefinition saved = SaveFormDefinitionCommand.saveFormDefinition(form);
        if (saved == null) {
          throw new DataException("The form could not be saved");
        }
        formId = saved.getId();
        if ("true".equals(context.getParameter("fieldsPresent"))) {
          saveFields(context, formId);
        }
      } else if ("saveField".equals(action)) {
        FormField field = new FormField();
        field.setId(context.getParameterAsLong("fieldId"));
        field.setFormDefinitionId(formId);
        field.setLabel(context.getParameter("label"));
        field.setName(context.getParameter("fieldName"));
        field.setType(context.getParameter("type"));
        field.setPlaceholder(context.getParameter("placeholder"));
        field.setDefaultValue(context.getParameter("defaultValue"));
        field.setRequired("true".equals(context.getParameter("required")));
        context.setRequestObject(field);
        context.addSharedRequestValue("formFieldOptions", StringUtils.defaultString(context.getParameter("options")));
        if (StringUtils.isNotBlank(field.getName()) && !field.getName().matches("[a-z0-9-]+")) {
          throw new DataException("Field names may contain only lowercase letters, numbers, and hyphens");
        }
        Map<String, String> options = new LinkedHashMap<>();
        String optionText = context.getParameter("options");
        if (StringUtils.isNotBlank(optionText)) {
          for (String line : optionText.split("\\r?\\n")) {
            String option = line.trim();
            if (StringUtils.isBlank(option)) {
              continue;
            }
            int separator = option.indexOf('=');
            String key = separator < 0 ? option : option.substring(0, separator).trim();
            String value = separator < 0 ? option : option.substring(separator + 1).trim();
            if (StringUtils.isBlank(key) || StringUtils.isBlank(value) || option.contains(",")) {
              throw new DataException("Options must have a value and cannot contain commas");
            }
            if (options.put(key, value) != null) {
              throw new DataException("Option values must be unique");
            }
          }
        }
        if ("select".equals(field.getType()) && options.isEmpty()) {
          throw new DataException("A select field needs at least one option");
        }
        field.setListOfOptions("select".equals(field.getType()) ? options : null);
        if (SaveFormFieldCommand.saveField(field) == null) {
          throw new DataException("The field could not be saved");
        }
      } else if ("deleteField".equals(action)) {
        FormField field = FormFieldRepository.findById(context.getParameterAsLong("fieldId"));
        if (field == null || field.getFormDefinitionId() != formId || !FormFieldRepository.remove(field)) {
          throw new DataException("The field could not be deleted");
        }
      } else if ("reorderFields".equals(action)) {
        List<Long> fieldIds;
        try {
          fieldIds = Stream.of(StringUtils.defaultString(context.getParameter("fieldOrder")).split(","))
              .filter(StringUtils::isNotBlank)
              .map(String::trim)
              .map(Long::parseLong)
              .collect(Collectors.toList());
        } catch (NumberFormatException exception) {
          throw new DataException("The field order is invalid");
        }
        List<Long> existingFieldIds = FormFieldRepository.findAllByFormDefinitionId(formId).stream()
            .map(FormField::getId)
            .collect(Collectors.toList());
        if (fieldIds.size() != existingFieldIds.size()
            || fieldIds.stream().distinct().count() != fieldIds.size()
            || !fieldIds.containsAll(existingFieldIds)
            || !FormFieldRepository.reorderFields(formId, fieldIds)) {
          throw new DataException("The field order could not be saved");
        }
      } else if ("deleteForm".equals(action)) {
        FormDefinition form = FormDefinitionRepository.findById(formId);
        if (form == null || !FormDefinitionRepository.remove(form)) {
          throw new DataException("The form could not be deleted");
        }
        formId = -1;
      } else {
        throw new DataException("Unknown action");
      }
      context.setRequestObject(null);
      context.setSuccessMessage("Changes saved");
      context.setRedirect(PATH + (formId > -1 ? "?formId=" + formId : ""));
    } catch (DataException exception) {
      context.setErrorMessage(exception.getMessage());
      context.setRedirect(PATH + (formId > -1 ? "?formId=" + formId : "?new=true"));
    }
    return context;
  }

  private static void saveFields(WidgetContext context, long formId) throws DataException {
    Map<String, String[]> parameters = context.getParameterMap();
    String[] fieldIds = parameters.get("fieldId");
    String[] labels = parameters.get("fieldLabel");
    String[] names = parameters.get("fieldName");
    String[] types = parameters.get("fieldType");
    String[] placeholders = parameters.get("fieldPlaceholder");
    String[] defaultValues = parameters.get("fieldDefaultValue");
    String[] requiredValues = parameters.get("fieldRequired");
    String[] optionsValues = parameters.get("fieldOptions");
    int fieldCount = fieldIds == null ? 0 : fieldIds.length;
    if (fieldCount > 0 && (labels == null || names == null || types == null || placeholders == null
        || defaultValues == null || requiredValues == null || optionsValues == null
        || labels.length != fieldCount || names.length != fieldCount || types.length != fieldCount
        || placeholders.length != fieldCount || defaultValues.length != fieldCount
        || requiredValues.length != fieldCount || optionsValues.length != fieldCount)) {
      throw new DataException("The field data is incomplete");
    }

    Set<Long> retainedFieldIds = new HashSet<>();
    List<Long> orderedFieldIds = new ArrayList<>();
    for (int index = 0; index < fieldCount; ++index) {
      FormField field = new FormField();
      long fieldRecordId = parseFieldId(fieldIds[index]);
      field.setId(fieldRecordId);
      field.setFormDefinitionId(formId);
      field.setLabel(labels[index]);
      field.setName(names[index]);
      field.setType(types[index]);
      field.setPlaceholder(placeholders[index]);
      field.setDefaultValue(defaultValues[index]);
      field.setRequired("true".equals(requiredValues[index]));
      Map<String, String> options = parseOptions(optionsValues[index]);
      if ("select".equals(field.getType()) && options.isEmpty()) {
        throw new DataException("A select field needs at least one option");
      }
      field.setListOfOptions("select".equals(field.getType()) ? options : null);
      if (StringUtils.isNotBlank(field.getName()) && !field.getName().matches("[a-z0-9-]+")) {
        throw new DataException("Field names may contain only lowercase letters, numbers, and hyphens");
      }
      FormField savedField = SaveFormFieldCommand.saveField(field);
      if (savedField == null) {
        throw new DataException("The field could not be saved");
      }
      retainedFieldIds.add(savedField.getId());
      orderedFieldIds.add(savedField.getId());
    }

    for (FormField existingField : FormFieldRepository.findAllByFormDefinitionId(formId)) {
      if (!retainedFieldIds.contains(existingField.getId()) && !FormFieldRepository.remove(existingField)) {
        throw new DataException("The field could not be deleted");
      }
    }
    if (!orderedFieldIds.isEmpty() && !FormFieldRepository.reorderFields(formId, orderedFieldIds)) {
      throw new DataException("The field order could not be saved");
    }
  }

  private static long parseFieldId(String value) throws DataException {
    try {
      return Long.parseLong(value);
    } catch (NumberFormatException exception) {
      throw new DataException("The field identifier is invalid");
    }
  }

  private static Map<String, String> parseOptions(String optionText) throws DataException {
    Map<String, String> options = new LinkedHashMap<>();
    if (StringUtils.isNotBlank(optionText)) {
      for (String line : optionText.split("\\r?\\n")) {
        String option = line.trim();
        if (StringUtils.isBlank(option)) {
          continue;
        }
        int separator = option.indexOf('=');
        String key = separator < 0 ? option : option.substring(0, separator).trim();
        String value = separator < 0 ? option : option.substring(separator + 1).trim();
        if (StringUtils.isBlank(key) || StringUtils.isBlank(value) || option.contains(",")) {
          throw new DataException("Options must have a value and cannot contain commas");
        }
        if (options.put(key, value) != null) {
          throw new DataException("Option values must be unique");
        }
      }
    }
    return options;
  }
}