(function () {
  const categoryButtons = Array.from(document.querySelectorAll("[data-property-category-select]"));
  const categoryPanels = Array.from(document.querySelectorAll("[data-property-category]"));

  function isSafeImageUrl(value) {
    if (!value) {
      return false;
    }
    const trimmedValue = value.trim();
    if (trimmedValue.startsWith("/") || trimmedValue.startsWith("./") || trimmedValue.startsWith("../")) {
      return true;
    }
    if (/^data:image\/(?:png|gif|jpe?g|webp|bmp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(trimmedValue)) {
      return true;
    }
    try {
      const parsed = new URL(trimmedValue, window.location.origin);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  function selectCategory(category) {
    categoryButtons.forEach((button) => {
      const selected = button.dataset.propertyCategorySelect === category;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    categoryPanels.forEach((panel) => {
      panel.hidden = panel.dataset.propertyCategory !== category;
    });
    const catalog = document.querySelector(".workspace-property-catalog");
    if (catalog) {
      catalog.scrollTop = 0;
    }
  }

  function tabName(category) {
    return category.replace(/^(?:site|theme):\s*/i, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }

  function updateCategoryUrl(category) {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tabName(category));
    window.history.replaceState(window.history.state, "", url);
  }

  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.propertyCategorySelect;
      selectCategory(category);
      updateCategoryUrl(category);
    });
  });
  if (categoryButtons.length > 0) {
    const errorButton = categoryButtons.find((button) => button.dataset.propertyCategoryError === "true");
    const requestedTab = new URL(window.location.href).searchParams.get("tab");
    const requestedButton = categoryButtons.find((button) => tabName(button.dataset.propertyCategorySelect) === requestedTab);
    selectCategory((errorButton || requestedButton || categoryButtons[0]).dataset.propertyCategorySelect);
  }

  document.querySelectorAll("[data-spectrum-color-picker]").forEach((input) => {
    let colorWhenOpened = input.value;
    let colorCommitted = false;

    function normalizeColor(value) {
      if (/^#[0-9a-f]{6}$/i.test(value)) {
        return value;
      }
      if (/^#[0-9a-f]{3}$/i.test(value)) {
        return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
      }
      return null;
    }

    function updateSpectrum() {
      const color = normalizeColor(input.value);
      if (color) {
        $(input).spectrum("set", color);
      }
    }

    function updateInput(color) {
      if (color) {
        input.value = color.toHexString();
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }

    $(input).spectrum({
      color: normalizeColor(input.value),
      flat: false,
      preferredFormat: "hex",
      chooseText: "Choose",
      cancelText: "Cancel",
      showPalette: true,
      palette: [
        ["#000", "#444", "#666", "#999", "#ccc", "#eee", "#f3f3f3", "#fff"],
        ["#f00", "#f90", "#ff0", "#0f0", "#0ff", "#00f", "#90f", "#f0f"],
        ["#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#cfe2f3", "#d9d2e9", "#ead1dc"],
        ["#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a2c4c9", "#9fc5e8", "#b4a7d6", "#d5a6bd"],
        ["#e06666", "#f6b26b", "#ffd966", "#93c47d", "#76a5af", "#6fa8dc", "#8e7cc3", "#c27ba0"],
        ["#c00", "#e69138", "#f1c232", "#6aa84f", "#45818e", "#3d85c6", "#674ea7", "#a64d79"],
        ["#900", "#b45f06", "#bf9000", "#38761d", "#134f5c", "#0b5394", "#351c75", "#741b47"],
        ["#600", "#783f04", "#7f6000", "#274e13", "#0c343d", "#073763", "#20124d", "#4c1130"]
      ],
      showSelectionPalette: true,
      localStorageKey: "visual.workspace.editor",
      showInput: true,
      showInitial: true,
      showAlpha: false,
      allowEmpty: false,
      show: () => {
        colorWhenOpened = input.value;
        colorCommitted = false;
      },
      move: updateInput,
      change: (color) => {
        colorCommitted = true;
        updateInput(color);
      },
      hide: () => {
        if (!colorCommitted) {
          input.value = colorWhenOpened;
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    });

    input.addEventListener("input", updateSpectrum);
    input.addEventListener("workspace-editor:value-change", updateSpectrum);
  });

  document.querySelectorAll("[data-color-picker-for]").forEach((picker) => {
    const input = document.getElementById(picker.dataset.colorPickerFor);
    if (!input) {
      return;
    }
    picker.addEventListener("input", () => {
      input.value = picker.value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    input.addEventListener("input", () => {
      if (/^#[0-9a-f]{6}$/i.test(input.value)) {
        picker.value = input.value;
      }
    });
  });

  document.querySelectorAll("[data-page-browser-input]").forEach((button) => {
    const input = document.getElementById(button.dataset.pageBrowserInput);
    if (!input) {
      return;
    }
    button.addEventListener("click", () => {
      if (!window.pageLinkPickerModal) {
        console.error("Page picker is unavailable.");
        return;
      }
      window.pageLinkPickerModal.show((link) => {
        input.value = link;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }, input.value);
    });
  });

  document.querySelectorAll("[data-boolean-toggle-for]").forEach((toggle) => {
    const input = document.getElementById(toggle.dataset.booleanToggleFor);
    if (!input) {
      return;
    }
    function syncToggle() {
      toggle.checked = input.value === "true";
    }
    toggle.addEventListener("change", () => {
      input.value = toggle.checked ? "true" : "false";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    input.addEventListener("workspace-editor:value-change", syncToggle);
    syncToggle();
  });

  document.querySelectorAll("[data-image-preview-for]").forEach((image) => {
    const input = document.getElementById(image.dataset.imagePreviewFor);
    if (input) {
      input.addEventListener("input", () => {
        if (isSafeImageUrl(input.value)) {
          image.src = input.value.trim();
        } else {
          image.removeAttribute("src");
        }
      });
    }
  });

  const editor = document.getElementById("visual-workspace-editor-wrapper");
  document.querySelectorAll("[data-image-upload-input]").forEach((fileInput) => {
    const input = document.getElementById(fileInput.dataset.imageUploadInput);
    const preview = document.getElementById(fileInput.dataset.imageUploadPreview);
    const status = document.querySelector(`[data-image-upload-status-for="${fileInput.dataset.imageUploadInput}"]`);
    const uploadUrl = editor?.dataset.imageUploadUrl;
    if (!input || !uploadUrl) {
      return;
    }

    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) {
        return;
      }

      const finishUpload = (message) => {
        fileInput.disabled = false;
        fileInput.value = "";
        if (status) {
          status.textContent = message || "";
        }
      };
      const failUpload = () => {
        finishUpload("Upload failed. Use a .jpg or .png image.");
        window.alert("There was an error with the file. Make sure to use a .jpg or .png");
      };

      fileInput.disabled = true;
      if (status) {
        status.textContent = "Uploading...";
      }

      const formData = new FormData();
      formData.append("file", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", uploadUrl);
      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          failUpload();
          return;
        }
        let fileData;
        try {
          fileData = JSON.parse(xhr.responseText);
        } catch (error) {
          failUpload();
          return;
        }
        if (!fileData.location) {
          failUpload();
          return;
        }
        input.value = fileData.location;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        if (preview) {
          preview.src = fileData.location;
        }
        finishUpload("Image uploaded");
      };
      xhr.onerror = failUpload;
      xhr.send(formData);
    });
  });

  let imageBrowserInputId = null;
  let imageBrowserPreviewId = null;
  document.querySelectorAll("[data-image-browser-input]").forEach((button) => {
    button.addEventListener("click", () => {
      imageBrowserInputId = button.dataset.imageBrowserInput;
      imageBrowserPreviewId = button.dataset.imageBrowserPreview;
    });
  });
  $("#imageBrowserReveal").on("open.zf.reveal", () => {
    if (!imageBrowserInputId) {
      return;
    }
    const contextPath = editor?.dataset.contextPath ?? "";
    const reveal = $("#imageBrowserReveal");
    reveal.html("<h3>Loading...</h3>");
    $.ajax({
      url: `${contextPath}/image-browser?inputId=${encodeURIComponent(imageBrowserInputId)}&previewId=${encodeURIComponent(imageBrowserPreviewId)}&view=reveal`,
      cache: false,
      dataType: "html"
    }).done((content) => {
      reveal.html(content);
      reveal.trigger("resizeme.zf.trigger");
    });
  });
})();
