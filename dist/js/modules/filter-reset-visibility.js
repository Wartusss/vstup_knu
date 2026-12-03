import { FILTER_CONTROL_SELECTOR, FILTER_RESET_SELECTOR } from './filter-controls.js';

let syncFrame = 0;

const normalizeValue = (value) => String(value ?? '').trim();

const selectedValues = (select, useDefaults = false) =>
  Array.from(select.options)
    .filter((option) => (useDefaults ? option.defaultSelected : option.selected))
    .map((option) => option.value);

const isControlActive = (control) => {
  if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) {
    return false;
  }
  if (control.disabled) return false;

  if (control instanceof HTMLSelectElement) {
    if (control.multiple) {
      const current = selectedValues(control).sort();
      const defaults = selectedValues(control, true).sort();
      return current.length !== defaults.length || current.some((value, index) => value !== defaults[index]);
    }

    const defaultOption =
      Array.from(control.options).find((option) => option.defaultSelected) || control.options[0];
    return control.value !== (defaultOption?.value ?? '');
  }

  if (control instanceof HTMLInputElement) {
    const type = control.type.toLowerCase();
    if (type === 'checkbox' || type === 'radio') return control.checked !== control.defaultChecked;
    if (type === 'file') return Boolean(control.files?.length);
  }

  return normalizeValue(control.value) !== normalizeValue(control.defaultValue);
};

const controlsForButton = (button) => {
  let scope = button.parentElement;

  while (scope && scope !== document.body) {
    const controls = Array.from(scope.querySelectorAll(FILTER_CONTROL_SELECTOR));
    if (controls.length) return controls;
    scope = scope.parentElement;
  }

  return [];
};

const syncButton = (button) => {
  if (!(button instanceof HTMLButtonElement || button instanceof HTMLAnchorElement)) return;
  const isVisible = controlsForButton(button).some(isControlActive);
  button.classList.toggle('is-visible', isVisible);
  button.hidden = !isVisible;
};

const syncAllButtons = () => {
  syncFrame = 0;
  document.querySelectorAll(FILTER_RESET_SELECTOR).forEach(syncButton);
};

const scheduleSync = () => {
  if (syncFrame) return;
  syncFrame = window.requestAnimationFrame(syncAllButtons);
};

const initialize = () => {
  syncAllButtons();

  const observer = new MutationObserver((records) => {
    if (records.some((record) => record.addedNodes.length || record.removedNodes.length)) {
      scheduleSync();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  document.addEventListener('input', scheduleSync);
  document.addEventListener('change', scheduleSync);
  document.addEventListener('search', scheduleSync);
  document.addEventListener('reset', scheduleSync);
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      target.closest(FILTER_RESET_SELECTOR) ||
      target.closest('[data-registry-tab], [data-oly-stage-toggle], [data-oly-stage-select], [data-filter-subject], [data-faq-quick]')
    ) {
      scheduleSync();
    }
  });
  window.addEventListener('pageshow', scheduleSync);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
  initialize();
}
