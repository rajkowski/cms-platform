(function () {
  const form = document.getElementById("workspace-editor-form");
  if (!form) {
    return;
  }

  const controls = Array.from(form.querySelectorAll("[data-property-input]"));
  const savedValues = new Map(controls.map((control) => [control.name, control.dataset.savedValue ?? control.value]));
  const saveButton = document.getElementById("workspace-editor-save");
  const discardButton = document.getElementById("workspace-editor-discard");
  const status = document.getElementById("workspace-editor-dirty-status");

  function isDirty() {
    return controls.some((control) => control.value !== savedValues.get(control.name));
  }

  function notifyChange(control) {
    control.dispatchEvent(new CustomEvent("workspace-editor:value-change", {
      bubbles: true,
      detail: { name: control.name, value: control.value }
    }));
  }

  function suggestedThemeName(name) {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const dateIdentifier = `${now.getFullYear()}-${month}-${day}`;
    const baseName = name.trim().replace(/\s+\d{4}-\d{2}-\d{2}$/, "");
    return `${baseName || "Custom Theme"} ${dateIdentifier}`;
  }

  function updateDirtyState() {
    const dirty = isDirty();
    saveButton.disabled = !dirty;
    discardButton.disabled = !dirty;
    status.textContent = dirty ? "Unsaved changes" : "All changes saved";
    status.classList.toggle("is-unsaved", dirty);
  }

  controls.forEach((control) => {
    control.addEventListener("input", () => {
      notifyChange(control);
      updateDirtyState();
    });
    control.addEventListener("change", () => {
      notifyChange(control);
      updateDirtyState();
    });
  });

  function discard() {
    controls.forEach((control) => {
      control.value = savedValues.get(control.name);
      notifyChange(control);
    });
    updateDirtyState();
  }

  form.addEventListener("submit", (event) => {
    if (event.submitter?.name === "command" && event.submitter.value === "downloadThemeColors") {
      return;
    }
    if (!isDirty()) {
      event.preventDefault();
      return;
    }
    const unchangedControls = controls.filter((control) => control.value === savedValues.get(control.name));
    unchangedControls.forEach((control) => {
      control.disabled = true;
    });
    const themeNameInput = document.getElementById("workspace-editor-theme-snapshot-name");
    if (themeNameInput) {
      const themeName = window.prompt("Name this theme:", suggestedThemeName(themeNameInput.value));
      if (themeName === null) {
        event.preventDefault();
        unchangedControls.forEach((control) => {
          control.disabled = false;
        });
        updateDirtyState();
        return;
      }
      if (!themeName.trim()) {
        window.alert("Enter a name for the theme.");
        event.preventDefault();
        unchangedControls.forEach((control) => {
          control.disabled = false;
        });
        updateDirtyState();
        return;
      }
      themeNameInput.value = themeName.trim();
    }
    saveButton.disabled = true;
    status.textContent = "Saving changes";
  });

  updateDirtyState();

  window.VisualWorkspaceEditorState = {
    discard,
    isDirty,
    updateDirtyState
  };
})();
