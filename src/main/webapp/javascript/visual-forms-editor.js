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
      modal.querySelector('#form-field-modal-title').textContent = 'Edit Field';
      modal.querySelector('.js-field-apply-label').textContent = 'Apply Changes';
    } else {
      editor.reset();
      editor.elements.fieldId.value = '-1';
      editor.elements.type.value = 'text';
      delete editor.dataset.editingId;
      modal.querySelector('#form-field-modal-title').textContent = 'Add Field';
      modal.querySelector('.js-field-apply-label').textContent = 'Add Field';
    }
    window.jQuery(modal).foundation('open');
  }

  function setValue(card, name, value) {
    card.querySelector('[name="' + name + '"]').value = value;
  }

  function renderFieldSummary(card) {
    var label = card.querySelector('[name="fieldLabel"]').value;
    var name = card.querySelector('[name="fieldName"]').value || 'Generated from label';
    var type = card.querySelector('[name="fieldType"]').value;
    var required = card.querySelector('[name="fieldRequired"]').value === 'true';
    card.querySelector('.forms-field-label').textContent = label + (required ? ' *' : '');
    card.querySelector('.forms-field-meta code').textContent = name;
    card.querySelector('.forms-field-meta').lastChild.textContent = ' · ' + type;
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
      '<button type="button" class="forms-drag-handle" draggable="true" title="Drag to reorder"><i class="far fa-grip-vertical"></i></button>' +
      '<div class="forms-field-summary"><span class="forms-field-label"></span><span class="forms-field-meta"><code></code><span></span></span></div>' +
      '<div class="forms-field-actions"><button type="button" class="button hollow tiny js-edit-field" title="Edit field"><i class="far fa-pen"></i></button><button type="button" class="button hollow alert tiny js-delete-field" title="Delete field"><i class="far fa-trash"></i></button></div>';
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
    editor.addEventListener('submit', function (event) {
      event.preventDefault();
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

  window.setupVisualFormsEditor = function () {
    var list = document.getElementById('forms-field-list');
    setupFieldOrder(list);
    setupActions(list);
  };
})(window, document);
