/*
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
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const editorScript = fs.readFileSync(path.resolve(
  __dirname,
  "../../main/webapp/javascript/visual-forms-editor.js"
), "utf8");

function renderEditor() {
  document.body.innerHTML = `
    <ul id="forms-field-list"></ul>
    <button class="js-add-field" type="button">Add Field</button>
    <div id="form-field-modal">
      <span id="form-field-modal-title"></span>
      <span class="js-field-apply-label"></span>
      <form id="field-editor">
        <input name="fieldId" value="-1">
        <input name="label">
        <input name="fieldName">
        <input name="placeholder">
        <select name="type">
          <option value="text">Text</option>
          <option value="select">Select</option>
        </select>
        <input name="defaultValue">
        <input name="required" type="checkbox">
        <div class="forms-options-editor">
          <div class="forms-options-list js-options-list"></div>
          <button type="button" class="js-add-option">Add Option</button>
          <details>
            <textarea class="js-options-bulk-input"></textarea>
            <button type="button" class="js-add-many-options">Add Options</button>
          </details>
          <textarea hidden name="options"></textarea>
        </div>
      </form>
    </div>`;
}

beforeEach(() => {
  renderEditor();
  window.jQuery = jest.fn(() => ({ foundation: jest.fn() }));
  vm.runInNewContext(editorScript, {
    document,
    window,
    Event,
    HTMLElement
  });
  window.setupVisualFormsEditor();
});

afterEach(() => {
  document.body.innerHTML = "";
  delete window.setupVisualFormsEditor;
  delete window.jQuery;
});

test("adds, edits, and bulk imports field options", () => {
  document.querySelector(".js-add-field").click();
  const editor = document.getElementById("field-editor");
  editor.elements.type.value = "select";
  editor.elements.type.dispatchEvent(new Event("change"));

  document.querySelector(".js-add-option").click();
  const firstRow = document.querySelector(".js-option-row");
  const columns = Array.from(firstRow.querySelectorAll("label"), label => label.firstChild.textContent);
  expect(columns).toEqual(["Label", "Option Reference Value"]);
  const firstLabel = firstRow.querySelector("[data-option-label]");
  firstLabel.value = "Small Size 1";
  firstLabel.dispatchEvent(new Event("input"));
  expect(firstRow.querySelector("[data-option-value]").value).toBe("smallSize1");

  const bulkInput = document.querySelector(".js-options-bulk-input");
  bulkInput.value = "medium=Medium\nlarge";
  document.querySelector(".js-add-many-options").click();

  expect(document.querySelectorAll(".js-option-row")).toHaveLength(3);
  expect(editor.elements.options.value).toBe("smallSize1=Small Size 1\nmedium=Medium\nlarge=large");

  document.querySelectorAll(".js-remove-option")[1].click();
  expect(editor.elements.options.value).toBe("smallSize1=Small Size 1\nlarge=large");
});

test("loads existing options into editable value and label rows", () => {
  const card = document.createElement("li");
  card.className = "forms-field-card";
  card.dataset.fieldId = "12";
  card.innerHTML = `
    <input name="fieldId" value="12">
    <input name="fieldLabel" value="Size">
    <input name="fieldName" value="size">
    <input name="fieldType" value="select">
    <input name="fieldPlaceholder" value="">
    <input name="fieldDefaultValue" value="">
    <input name="fieldRequired" value="false">
    <textarea name="fieldOptions">s=Small\nl=Large</textarea>
    <button class="js-edit-field" type="button">Edit</button>`;
  document.getElementById("forms-field-list").appendChild(card);

  card.querySelector(".js-edit-field").click();

  const values = Array.from(document.querySelectorAll("[data-option-value]"), input => input.value);
  const labels = Array.from(document.querySelectorAll("[data-option-label]"), input => input.value);
  expect(values).toEqual(["s", "l"]);
  expect(labels).toEqual(["Small", "Large"]);
  expect(document.querySelector(".forms-options-editor")).toHaveClass("is-visible");
});

test("shows a truncated option label preview for select fields", () => {
  document.querySelector(".js-add-field").click();
  const editor = document.getElementById("field-editor");
  editor.elements.label.value = "Size";
  editor.elements.fieldName.value = "size";
  editor.elements.type.value = "select";
  editor.elements.type.dispatchEvent(new Event("change"));
  const bulkInput = document.querySelector(".js-options-bulk-input");
  bulkInput.value = "xs=Extra Small\ns=Small\nm=Medium\nl=Large";
  document.querySelector(".js-add-many-options").click();
  editor.dispatchEvent(new Event("submit"));

  const preview = document.querySelector(".forms-field-card .forms-field-options");
  expect(preview.textContent).toBe(" · Extra Small, Small, Medium…");
  expect(preview.title).toBe("Extra Small, Small, Medium, Large");
});

test("allows reference names to retain a hyphen while typing", () => {
  document.body.insertAdjacentHTML("beforeend", `
    <input id="form-name">
    <button class="js-edit-form-name">Edit</button>
    <input id="form-unique-id">`);
  window.setupVisualFormsEditor();

  const input = document.getElementById("form-unique-id");
  input.value = "some-";
  input.dispatchEvent(new Event("input"));
  expect(input.value).toBe("some-");

  input.value = "some-value";
  input.dispatchEvent(new Event("input"));
  expect(input.value).toBe("some-value");
});
