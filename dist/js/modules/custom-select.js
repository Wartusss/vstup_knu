const ENHANCED = 'data-custom-select-enhanced';
const FILTER_SELECT_SELECTOR = [
  '.ui-filter-panel select:not([multiple]):not([size])',
  '.ui-inline-sort select:not([multiple]):not([size])',
  '.catalog-select-field select:not([multiple]):not([size])',
  '.faq-select-field select:not([multiple]):not([size])',
  '.rz-select-wrap select:not([multiple]):not([size])',
  '.coefficient-field select:not([multiple]):not([size])',
  '.coeff-directory-control select:not([multiple]):not([size])',
  '.program-sort-field select:not([multiple]):not([size])',
  '.meeting-select select:not([multiple]):not([size])',
  'select[data-registry-filter]:not([multiple]):not([size])',
  'select[data-registry-sort]:not([multiple]):not([size])',
  'select[data-faq-category]:not([multiple]):not([size])',
  'select[data-faq-topic]:not([multiple]):not([size])',
  'select[data-faq-sort]:not([multiple]):not([size])',
  'select[data-oly-select]:not([multiple]):not([size])',
  'select[data-oly-sort]:not([multiple]):not([size])',
  'select[data-schedule-category]:not([multiple]):not([size])',
  'select[data-schedule-sort]:not([multiple]):not([size])',
  'select[data-route-group]:not([multiple]):not([size])',
  'select[data-route-sort]:not([multiple]):not([size])',
  'select[data-sc-filter]:not([multiple]):not([size])',
  'select[data-sc-sort]:not([multiple]):not([size])',
  'select[data-coefficient-level]:not([multiple]):not([size])',
  'select[data-coefficient-program]:not([multiple]):not([size])',
  'select[data-coeff-level]:not([multiple]):not([size])',
  'select[data-coeff-unit]:not([multiple]):not([size])',
  'select[data-coeff-exam]:not([multiple]):not([size])',
  'select[data-coeff-sort]:not([multiple]):not([size])',
  'select[data-program-sort]:not([multiple]):not([size])',
  'select.program-sort-select:not([multiple]):not([size])'
].join(', ');

let openInstance = null;

const VIEWPORT_GAP = 12;
const MENU_GAP = 8;

function positionList(instance) {
  if (!instance?.open || instance.list.hidden) return;

  const rect = instance.trigger.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const width = Math.min(Math.max(rect.width, 260), viewportWidth - VIEWPORT_GAP * 2);
  const left = Math.min(Math.max(rect.left, VIEWPORT_GAP), viewportWidth - width - VIEWPORT_GAP);
  const below = viewportHeight - rect.bottom - VIEWPORT_GAP - MENU_GAP;
  const above = rect.top - VIEWPORT_GAP - MENU_GAP;
  const openAbove = below < 190 && above > below;
  const available = Math.max(120, openAbove ? above : below);
  const maxHeight = Math.min(320, available);

  instance.list.style.width = `${width}px`;
  instance.list.style.maxWidth = `${width}px`;
  instance.list.style.maxHeight = `${maxHeight}px`;
  instance.list.style.left = `${left}px`;
  instance.list.style.top = openAbove
    ? `${Math.max(VIEWPORT_GAP, rect.top - MENU_GAP - maxHeight)}px`
    : `${Math.min(viewportHeight - VIEWPORT_GAP, rect.bottom + MENU_GAP)}px`;
  instance.list.classList.toggle('opens-above', openAbove);
}


function optionLabel(option) {
  return option.textContent.trim();
}

function close(instance, { returnFocus = false } = {}) {
  if (!instance || !instance.open) return;
  instance.open = false;
  instance.root.classList.remove('is-open');
  instance.trigger.setAttribute('aria-expanded', 'false');
  instance.list.hidden = true;
  instance.list.classList.remove('is-open', 'opens-above');
  instance.list.removeAttribute('style');
  if (returnFocus) instance.trigger.focus({ preventScroll: true });
  if (openInstance === instance) openInstance = null;
}

function setActive(instance, index, { scroll = true } = {}) {
  const items = [...instance.list.querySelectorAll('[role="option"]')];
  if (!items.length) return;

  const clamped = Math.max(0, Math.min(index, items.length - 1));
  items.forEach((item, itemIndex) => item.classList.toggle('is-active', itemIndex === clamped));
  instance.activeIndex = clamped;
  instance.trigger.setAttribute('aria-activedescendant', items[clamped].id);

  if (scroll) items[clamped].scrollIntoView({ block: 'nearest' });
}

function open(instance) {
  if (instance.select.disabled || instance.open) return;
  if (openInstance && openInstance !== instance) close(openInstance);

  instance.open = true;
  instance.root.classList.add('is-open');
  instance.trigger.setAttribute('aria-expanded', 'true');
  instance.list.hidden = false;
  instance.list.classList.add('is-open');
  openInstance = instance;
  positionList(instance);

  const selectedIndex = Math.max(0, instance.select.selectedIndex);
  setActive(instance, selectedIndex, { scroll: false });
  requestAnimationFrame(() => {
    positionList(instance);
    const active = instance.list.querySelector('.is-active');
    active?.scrollIntoView({ block: 'nearest' });
  });
}

function choose(instance, index) {
  const option = instance.select.options[index];
  if (!option || option.disabled) return;

  instance.select.selectedIndex = index;
  sync(instance);
  instance.select.dispatchEvent(new Event('input', { bubbles: true }));
  instance.select.dispatchEvent(new Event('change', { bubbles: true }));
  close(instance, { returnFocus: true });
}

function buildOptions(instance) {
  instance.list.replaceChildren();

  [...instance.select.options].forEach((option, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'ui-custom-select__option';
    item.id = `${instance.id}-option-${index}`;
    item.setAttribute('role', 'option');
    item.dataset.index = String(index);
    item.disabled = option.disabled;
    item.textContent = optionLabel(option);

    item.addEventListener('pointermove', () => setActive(instance, index, { scroll: false }));
    item.addEventListener('click', () => choose(instance, index));
    instance.list.append(item);
  });
}

function sync(instance) {
  const { select, trigger, root } = instance;
  const selected = select.options[select.selectedIndex] || select.options[0];
  trigger.querySelector('.ui-custom-select__value').textContent = selected ? optionLabel(selected) : '';
  trigger.disabled = select.disabled;
  root.classList.toggle('is-disabled', select.disabled);

  [...instance.list.querySelectorAll('[role="option"]')].forEach((item, index) => {
    const isSelected = index === select.selectedIndex;
    item.classList.toggle('is-selected', isSelected);
    item.setAttribute('aria-selected', String(isSelected));
  });
}

function enhance(select, serial) {
  if (select.hasAttribute(ENHANCED)) return;
  select.setAttribute(ENHANCED, 'true');

  const id = `ui-custom-select-${serial}`;
  const root = document.createElement('div');
  root.className = 'ui-custom-select';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'ui-custom-select__trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', `${id}-listbox`);
  trigger.innerHTML = '<span class="ui-custom-select__value"></span><span class="ui-custom-select__chevron" aria-hidden="true"></span>';

  const list = document.createElement('div');
  list.className = 'ui-custom-select__list';
  list.id = `${id}-listbox`;
  list.setAttribute('role', 'listbox');
  list.hidden = true;

  select.parentNode.insertBefore(root, select);
  root.append(select, trigger);
  document.body.append(list);
  list.classList.add('ui-custom-select__list--portal');
  select.classList.add('ui-custom-select__native');
  select.tabIndex = -1;

  const instance = { id, root, select, trigger, list, open: false, activeIndex: 0, typeahead: '', typeaheadTimer: 0 };
  root._customSelect = instance;

  buildOptions(instance);
  sync(instance);

  trigger.addEventListener('click', () => (instance.open ? close(instance) : open(instance)));
  trigger.addEventListener('keydown', (event) => {
    const count = select.options.length;
    if (!count) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!instance.open) open(instance);
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      let next = instance.activeIndex;
      do {
        next = (next + delta + count) % count;
      } while (select.options[next]?.disabled && next !== instance.activeIndex);
      setActive(instance, next);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!instance.open) open(instance);
      setActive(instance, event.key === 'Home' ? 0 : count - 1);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!instance.open) open(instance);
      else choose(instance, instance.activeIndex);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      close(instance);
      return;
    }

    if (event.key === 'Tab') {
      close(instance);
      return;
    }

    if (event.key.length === 1 && /\S/.test(event.key)) {
      window.clearTimeout(instance.typeaheadTimer);
      instance.typeahead += event.key.toLocaleLowerCase('uk');
      instance.typeaheadTimer = window.setTimeout(() => (instance.typeahead = ''), 600);
      const match = [...select.options].findIndex((option) => optionLabel(option).toLocaleLowerCase('uk').startsWith(instance.typeahead));
      if (match >= 0) {
        if (!instance.open) open(instance);
        setActive(instance, match);
      }
    }
  });

  select.addEventListener('change', () => sync(instance));
  select.addEventListener('custom-select-sync', () => sync(instance));

  const observer = new MutationObserver(() => {
    buildOptions(instance);
    sync(instance);
  });
  observer.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
}

function init(root = document) {
  root.querySelectorAll(FILTER_SELECT_SELECTOR).forEach((select, index) => enhance(select, `${Date.now()}-${index}`));
}

document.addEventListener('pointerdown', (event) => {
  if (openInstance && !openInstance.root.contains(event.target) && !openInstance.list.contains(event.target)) close(openInstance);
});

window.addEventListener('resize', () => positionList(openInstance), { passive: true });
window.addEventListener('scroll', () => positionList(openInstance), { passive: true, capture: true });

function bootstrapCustomSelects() {
  init();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches?.(FILTER_SELECT_SELECTOR)) {
          enhance(node, `${Date.now()}-${Math.random().toString(36).slice(2)}`);
        }
        init(node);
      });
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

                                                                            
                                                                           
  requestAnimationFrame(() => init());
  window.setTimeout(() => init(), 120);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapCustomSelects, { once: true });
} else {
  bootstrapCustomSelects();
}
