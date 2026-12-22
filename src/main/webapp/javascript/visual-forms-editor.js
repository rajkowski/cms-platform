/*
 * Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */

(function (window, document) {
  'use strict';

  var draftNumber = 0;

  function generateReferenceName(value, preserveTrailingHyphen) {
    var referenceName = value.toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-/, '');
    return preserveTrailingHyphen ? referenceName : referenceName.replace(/-$/, '');
  }

  function generateOptionReferenceValue(value) {
    var words = value.toLowerCase().trim().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    return words.map(function (word, index) {
      return index === 0 ? word : word.charAt(0).toUpperCase() + word.substring(1);
    }).join('');
  }

  function parseOptions(text) {
    return text.split(/\r?\n/).map(function (line) {
      var option = line.trim();
      var separator = option.indexOf('=');
      return {
        value: (separator < 0 ? option : option.substring(0, separator)).trim(),
        label: (separator < 0 ? option : option.substring(separator + 1)).trim()
      };
    }).filter(function (option) {
      return option.value || option.label;
    });
  }

  function formatOptionLabels(text) {
    var labels = parseOptions(text).map(function (option) {
      return option.label || option.value;
    });
    return {
      full: labels.join(', '),
      truncated: labels.slice(0, 3).join(', ') + (labels.length > 3 ? '\u2026' : '')
    };
  }

  function syncOptions(editor) {
    var lines = [];
    editor.querySelectorAll('.js-option-row').forEach(function (row) {
      var value = row.querySelector('[data-option-value]').value.trim();
      var label = row.querySelector('[data-option-label]').value.trim();
      if (value || label) {
        lines.push(value + '=' + (label || value));
      }
    });
    editor.elements.options.value = lines.join('\n');
  }

  function createOptionRow(editor, option, focus) {
    var list = editor.querySelector('.js-options-list');
    var empty = list.querySelector('.forms-options-empty');
    if (empty) {
      empty.remove();
    }
    var row = document.createElement('div');
    row.className = 'forms-option-row js-option-row';
    var labelLabel = document.createElement('label');
    labelLabel.textContent = 'Label';
    var labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.dataset.optionLabel = 'true';
    labelInput.placeholder = 'Visible label';
    labelInput.value = option ? option.label : '';
    labelInput.required = true;
    labelLabel.appendChild(labelInput);
    var valueLabel = document.createElement('label');
    valueLabel.textContent = 'Option Reference Value';
    var valueInput = document.createElement('input');
    valueInput.type = 'text';
    valueInput.dataset.optionValue = 'true';
    valueInput.placeholder = 'option-reference-value';
    valueInput.value = option ? option.value : '';
    valueInput.required = true;
    valueLabel.appendChild(valueInput);
    var removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'button hollow alert tiny js-remove-option';
    removeButton.title = 'Remove option';
    removeButton.setAttribute('aria-label', 'Remove option');
    removeButton.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';
    row.appendChild(labelLabel);
    row.appendChild(valueLabel);
    row.appendChild(removeButton);
    list.appendChild(row);
    labelInput.addEventListener('input', function () {
      if (valueInput.dataset.edited !== 'true') {
        valueInput.value = generateOptionReferenceValue(labelInput.value);
      }
      syncOptions(editor);
    });
    valueInput.addEventListener('input', function () {
      valueInput.dataset.edited = 'true';
      syncOptions(editor);
    });
    if (option && option.label !== option.value) {
      valueInput.dataset.edited = 'true';
    }
    if (focus) {
      labelInput.focus();
    }
    syncOptions(editor);
  }

  function renderOptions(editor, text) {
    var list = editor.querySelector('.js-options-list');
    list.replaceChildren();
    var options = parseOptions(text);
    if (!options.length) {
      var empty = document.createElement('p');
      empty.className = 'forms-options-empty';
      empty.textContent = 'No options yet.';
      list.appendChild(empty);
    } else {
      options.forEach(function (option) {
        createOptionRow(editor, option, false);
      });
    }
    editor.querySelector('.js-options-bulk-input').value = '';
    updateOptionsVisibility(editor);
  }

  function updateOptionsVisibility(editor) {
    var container = editor.querySelector('.forms-options-editor');
    var visible = editor.elements.type.value === 'select';
    container.classList.toggle('is-visible', visible);
    container.querySelectorAll('.js-options-list input').forEach(function (input) {
      input.disabled = !visible;
    });
  }

  function openFieldEditor(card) {
    var modal = document.getElementById('form-field-modal');
    var editor = document.getElementById('field-editor');
    if (!modal || !editor || !window.jQuery) {
      return;
    }
    if (card) {
      editor.elements.fieldId.value = card.querySelector('[name="fieldId"]').value;
      editor.elements.label.value = card.querySelector('[name="fieldLabel"]').value;
      editor.elements.fieldName.value = card.querySelector('[name="fieldName"]').value;
      editor.elements.placeholder.value = card.querySelector('[name="fieldPlaceholder"]').value;
      editor.elements.type.value = card.querySelector('[name="fieldType"]').value;
      editor.elements.defaultValue.value = card.querySelector('[name="fieldDefaultValue"]').value;
      editor.elements.options.value = card.querySelector('[name="fieldOptions"]').value;
      editor.elements.required.checked = card.querySelector('[name="fieldRequired"]').value === 'true';
      editor.dataset.editingId = card.dataset.fieldId;
      editor.dataset.generateFieldName = 'false';
      modal.querySelector('#form-field-modal-title').textContent = 'Edit Field';
      modal.querySelector('.js-field-apply-label').textContent = 'Apply Changes';
    } else {
      editor.reset();
      editor.elements.fieldId.value = '-1';
      editor.elements.type.value = 'text';
      delete editor.dataset.editingId;
      editor.dataset.generateFieldName = 'true';
      modal.querySelector('#form-field-modal-title').textContent = 'Add Field';
      modal.querySelector('.js-field-apply-label').textContent = 'Add Field';
    }
    renderOptions(editor, editor.elements.options.value);
    window.jQuery(modal).foundation('open');
    editor.elements.label.focus();
  }

  function setValue(card, name, value) {
    card.querySelector('[name="' + name + '"]').value = value;
  }

  function renderFieldOptionSummary(card) {
    var type = card.querySelector('[name="fieldType"]').value;
    var optionsElement = card.querySelector('.forms-field-options');
    var options = formatOptionLabels(card.querySelector('[name="fieldOptions"]').value);
    optionsElement.textContent = type === 'select' && options.truncated ? ' · ' + options.truncated : '';
    optionsElement.title = options.full;
  }

  function renderFieldSummary(card) {
    var label = card.querySelector('[name="fieldLabel"]').value;
    var name = card.querySelector('[name="fieldName"]').value || 'Generated from label';
    var placeholder = card.querySelector('[name="fieldPlaceholder"]').value;
    var type = card.querySelector('[name="fieldType"]').value;
    var required = card.querySelector('[name="fieldRequired"]').value === 'true';
    var labelElement = card.querySelector('.forms-field-label');
    labelElement.textContent = label + (required ? ' *' : '');
    if (placeholder) {
      var placeholderElement = document.createElement('span');
      placeholderElement.className = 'forms-field-placeholder-value';
      placeholderElement.textContent = ' · ' + placeholder;
      labelElement.appendChild(placeholderElement);
    }
    card.querySelector('.forms-field-meta code').textContent = name;
    card.querySelector('.forms-field-type').textContent = ' · ' + type;
    renderFieldOptionSummary(card);
    card.querySelector('.js-edit-field').setAttribute('aria-label', 'Edit ' + label);
    card.querySelector('.js-delete-field').setAttribute('aria-label', 'Delete ' + label);
  }

  function createFieldCard(editor) {
    var card = document.createElement('li');
    card.className = 'forms-field-card';
    card.dataset.fieldId = 'draft-' + (++draftNumber);
    card.innerHTML =
      '<input type="hidden" name="fieldId" value="-1">' +
      '<input type="hidden" name="fieldLabel">' +
      '<input type="hidden" name="fieldName">' +
      '<input type="hidden" name="fieldType">' +
      '<input type="hidden" name="fieldPlaceholder">' +
      '<input type="hidden" name="fieldDefaultValue">' +
      '<input type="hidden" name="fieldRequired">' +
      '<textarea hidden name="fieldOptions"></textarea>' +
      '<button type="button" class="forms-drag-handle" draggable="true" title="Drag to reorder"><i class="fas fa-grip-vertical"></i></button>' +
      '<div class="forms-field-summary"><span class="forms-field-label"></span><span class="forms-field-meta"><code></code><span class="forms-field-type"></span><span class="forms-field-options"></span></span></div>' +
      '<div class="forms-field-actions"><button type="button" class="button hollow tiny js-edit-field" title="Edit field"><i class="fas fa-pen"></i></button><button type="button" class="button hollow alert tiny js-delete-field" title="Delete field"><i class="fas fa-trash"></i></button></div>';
    applyEditor(card, editor);
    return card;
  }

  function applyEditor(card, editor) {
    setValue(card, 'fieldId', editor.elements.fieldId.value);
    setValue(card, 'fieldLabel', editor.elements.label.value);
    setValue(card, 'fieldName', editor.elements.fieldName.value);
    setValue(card, 'fieldType', editor.elements.type.value);
    setValue(card, 'fieldPlaceholder', editor.elements.placeholder.value);
    setValue(card, 'fieldDefaultValue', editor.elements.defaultValue.value);
    setValue(card, 'fieldRequired', editor.elements.required.checked ? 'true' : 'false');
    setValue(card, 'fieldOptions', editor.elements.options.value);
    renderFieldSummary(card);
  }

  function setupFieldOrder(list) {
    if (!list) {
      return;
    }
    var draggedField = null;
    list.addEventListener('dragstart', function (event) {
      var handle = event.target.closest('.forms-drag-handle');
      if (!handle) {
        event.preventDefault();
        return;
      }
      draggedField = handle.closest('.forms-field-card');
      draggedField.classList.add('forms-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedField.dataset.fieldId);
    });
    list.addEventListener('dragover', function (event) {
      if (!draggedField) {
        return;
      }
      event.preventDefault();
      var target = event.target.closest('.forms-field-card');
      if (!target || target === draggedField) {
        return;
      }
      var bounds = target.getBoundingClientRect();
      list.insertBefore(draggedField, event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling);
      list.querySelectorAll('.forms-drag-over').forEach(function (field) {
        field.classList.remove('forms-drag-over');
      });
      target.classList.add('forms-drag-over');
    });
    list.addEventListener('dragend', function () {
      if (!draggedField) {
        return;
      }
      draggedField.classList.remove('forms-dragging');
      list.querySelectorAll('.forms-drag-over').forEach(function (field) {
        field.classList.remove('forms-drag-over');
      });
      draggedField = null;
    });
  }

  function setupActions(list) {
    var editor = document.getElementById('field-editor');
    editor.elements.label.addEventListener('input', function () {
      if (editor.dataset.generateFieldName === 'true') {
        editor.elements.fieldName.value = generateReferenceName(editor.elements.label.value);
      }
    });
    editor.elements.fieldName.addEventListener('input', function () {
      editor.dataset.generateFieldName = 'false';
      editor.elements.fieldName.value = generateReferenceName(editor.elements.fieldName.value, true);
    });
    editor.elements.type.addEventListener('change', function () {
      updateOptionsVisibility(editor);
    });
    editor.querySelector('.js-add-option').addEventListener('click', function () {
      createOptionRow(editor, null, true);
    });
    editor.querySelector('.js-add-many-options').addEventListener('click', function () {
      var input = editor.querySelector('.js-options-bulk-input');
      var options = parseOptions(input.value);
      options.forEach(function (option) {
        createOptionRow(editor, option, false);
      });
      if (options.length) {
        input.value = '';
        editor.querySelector('.forms-options-list').lastElementChild.querySelector('[data-option-label]').focus();
      }
    });
    editor.querySelector('.js-options-list').addEventListener('click', function (event) {
      var button = event.target.closest('.js-remove-option');
      if (!button) {
        return;
      }
      button.closest('.js-option-row').remove();
      syncOptions(editor);
      if (!editor.querySelector('.js-option-row')) {
        var empty = document.createElement('p');
        empty.className = 'forms-options-empty';
        empty.textContent = 'No options yet.';
        editor.querySelector('.js-options-list').appendChild(empty);
      }
    });
    editor.addEventListener('submit', function (event) {
      event.preventDefault();
      editor.elements.fieldName.value = generateReferenceName(editor.elements.fieldName.value);
      syncOptions(editor);
      if (!editor.reportValidity()) {
        return;
      }
      var card = null;
      if (editor.dataset.editingId) {
        card = list.querySelector('.forms-field-card[data-field-id="' + editor.dataset.editingId + '"]');
      }
      if (card) {
        applyEditor(card, editor);
      } else {
        list.appendChild(createFieldCard(editor));
        list.classList.remove('is-empty');
        var placeholder = list.previousElementSibling;
        if (placeholder && placeholder.classList.contains('forms-field-placeholder')) {
          placeholder.remove();
        }
      }
      window.jQuery(document.getElementById('form-field-modal')).foundation('close');
    });

    document.addEventListener('click', function (event) {
      var addButton = event.target.closest('.js-add-field');
      if (addButton) {
        event.preventDefault();
        openFieldEditor();
        return;
      }
      var editButton = event.target.closest('.js-edit-field');
      if (editButton) {
        openFieldEditor(editButton.closest('.forms-field-card'));
        return;
      }
      var deleteButton = event.target.closest('.js-delete-field');
      if (deleteButton && window.confirm('Delete this field? It will be removed when you save the form.')) {
        deleteButton.closest('.forms-field-card').remove();
      }
    });
  }

  function setupFormNameEditor() {
    var input = document.getElementById('form-name');
    var editButton = document.querySelector('.js-edit-form-name');
    var uniqueIdInput = document.getElementById('form-unique-id');
    if (!input || !editButton) {
      return;
    }
    editButton.addEventListener('click', function () {
      input.focus();
      input.select();
    });
    input.addEventListener('click', function () {
      input.focus();
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      }
    });
    if (uniqueIdInput) {
      uniqueIdInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          uniqueIdInput.blur();
        }
      });
      input.addEventListener('input', function () {
        if (uniqueIdInput.dataset.edited !== 'true' && !uniqueIdInput.dataset.existing) {
          uniqueIdInput.value = generateReferenceName(input.value);
        }
      });
      uniqueIdInput.addEventListener('input', function () {
        uniqueIdInput.dataset.edited = 'true';
        uniqueIdInput.value = generateReferenceName(uniqueIdInput.value, true);
      });
      uniqueIdInput.dataset.existing = uniqueIdInput.value ? 'true' : '';
    }
    if (!input.value) {
      input.focus();
    }
  }

  window.setupVisualFormsEditor = function () {
    var list = document.getElementById('forms-field-list');
    if (list) {
      list.querySelectorAll('.forms-field-card').forEach(function (card) {
        renderFieldOptionSummary(card);
      });
    }
    setupFieldOrder(list);
    setupActions(list);
    setupFormNameEditor();
  };
})(window, document);
