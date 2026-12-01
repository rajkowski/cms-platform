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

const stateScript = fs.readFileSync(path.resolve(
  __dirname,
  "../../main/webapp/javascript/widgets/editor/visual-workspace-editor-state.js"
), "utf8");

function renderEditor(name) {
  document.body.innerHTML = `
    <form id="workspace-editor-form">
      <input data-property-input name="theme.body.backgroundColor"
             value="#000000" data-saved-value="#ffffff">
      <input id="workspace-editor-theme-snapshot-name" value="${name}">
      <button id="workspace-editor-save" type="submit">Save</button>
      <button id="workspace-editor-discard" type="button">Discard</button>
      <span id="workspace-editor-dirty-status"></span>
    </form>`;
}

function submitEditor() {
  const form = document.getElementById("workspace-editor-form");
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

beforeEach(() => {
  class FixedDate {
    getFullYear() {
      return 2026;
    }

    getMonth() {
      return 11;
    }

    getDate() {
      return 1;
    }
  }

  window.prompt = jest.fn((message, suggestedName) => suggestedName);
  window.alert = jest.fn();
  vm.runInNewContext(stateScript, {
    document,
    window,
    Date: FixedDate,
    Event,
    CustomEvent,
    Map,
    Array,
    String
  });
});

afterEach(() => {
  document.body.innerHTML = "";
});

test("suggests the current date when saving a theme", () => {
  renderEditor("Cobalt");
  vm.runInNewContext(stateScript, {
    document,
    window,
    Date: class {
      getFullYear() {
        return 2026;
      }

      getMonth() {
        return 11;
      }

      getDate() {
        return 1;
      }
    },
    Event,
    CustomEvent,
    Map,
    Array,
    String
  });

  submitEditor();

  expect(window.prompt).toHaveBeenCalledWith("Name this theme:", "Cobalt 2026-12-01");
  expect(document.getElementById("workspace-editor-theme-snapshot-name").value)
    .toBe("Cobalt 2026-12-01");
});

test("replaces an existing trailing date identifier", () => {
  renderEditor("Cobalt 2026-11-30");
  vm.runInNewContext(stateScript, {
    document,
    window,
    Date: class {
      getFullYear() {
        return 2026;
      }

      getMonth() {
        return 11;
      }

      getDate() {
        return 1;
      }
    },
    Event,
    CustomEvent,
    Map,
    Array,
    String
  });

  submitEditor();

  expect(window.prompt).toHaveBeenCalledWith("Name this theme:", "Cobalt 2026-12-01");
});
