/**
 * Apps Menu Controller
 * Manages the click-to-toggle behavior for the apps menu in visual editors
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Licensed under the Apache License, Version 2.0
 */

function setupAppsMenu() {
  const appsMenu = document.querySelector('#editor-toolbar .apps-menu');
  if (!appsMenu) {
    return;
  }

  const appsBtn = appsMenu.querySelector('#apps-btn');
  const dropdown = appsMenu.querySelector('.apps-dropdown');
  if (!appsBtn || !dropdown) {
    return;
  }

  let isOpen = false;

  function closeMenu() {
    if (!isOpen) {
      return;
    }
    isOpen = false;
    appsMenu.classList.remove('open');
    document.removeEventListener('click', handleOutsideClick);
  }

  function handleOutsideClick(event) {
    if (!appsMenu.contains(event.target)) {
      closeMenu();
    }
  }

  appsBtn.addEventListener('click', function(event) {
    event.preventDefault();
    event.stopPropagation();
    isOpen = !isOpen;
    appsMenu.classList.toggle('open', isOpen);
    if (isOpen) {
      document.addEventListener('click', handleOutsideClick);
    } else {
      document.removeEventListener('click', handleOutsideClick);
    }
  });

  dropdown.addEventListener('click', function(event) {
    if (event.target.closest('a')) {
      closeMenu();
    }
  });
}

/**
 * Setup Editor App Switcher
 * Manages the click-to-toggle behavior for the editor app switcher in titlebar-left
 */
function setupEditorAppSwitcher() {
  const appSwitcher = document.querySelector('.editor-app-switcher');
  if (!appSwitcher) {
    return;
  }

  const switcherBtn = appSwitcher.querySelector('.editor-app-switcher-btn');
  const dropdown = appSwitcher.querySelector('.editor-app-switcher-dropdown');
  if (!switcherBtn || !dropdown) {
    return;
  }

  let isOpen = false;

  function closeMenu() {
    if (!isOpen) {
      return;
    }
    isOpen = false;
    appSwitcher.classList.remove('open');
    switcherBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', handleOutsideClick);
  }

  function handleOutsideClick(event) {
    if (!appSwitcher.contains(event.target)) {
      closeMenu();
    }
  }

  switcherBtn.addEventListener('click', function(event) {
    event.preventDefault();
    event.stopPropagation();
    isOpen = !isOpen;
    appSwitcher.classList.toggle('open', isOpen);
    switcherBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      document.addEventListener('click', handleOutsideClick);
    } else {
      document.removeEventListener('click', handleOutsideClick);
    }
  });

  dropdown.addEventListener('click', function(event) {
    if (event.target.closest('a')) {
      closeMenu();
    }
  });
}

function setupEditorWorkspaceSwitcher() {
  document.querySelectorAll('.editor-site-switcher').forEach(function(switcher) {
    const switcherBtn = switcher.querySelector('.editor-workspace-switcher-btn');
    const dropdown = switcher.querySelector('.editor-workspace-switcher-dropdown');
    if (!switcherBtn || !dropdown || switcherBtn.dataset.initialized === 'true') {
      return;
    }

    switcherBtn.dataset.initialized = 'true';

    function closeMenu() {
      switcher.classList.remove('open');
      switcherBtn.setAttribute('aria-expanded', 'false');
    }

    switcherBtn.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();
      const isOpen = !switcher.classList.contains('open');
      switcher.classList.toggle('open', isOpen);
      switcherBtn.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', function(event) {
      if (!switcher.contains(event.target)) {
        closeMenu();
      }
    });

    dropdown.addEventListener('click', function(event) {
      if (event.target.closest('a')) {
        closeMenu();
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupEditorWorkspaceSwitcher);
} else {
  setupEditorWorkspaceSwitcher();
}
