import { cleanText as clean, lowerText as lower, onReady as ready } from '../modules/page-utils.js';

(() => {
  'use strict';

  ready(() => {
    const input = document.querySelector('[data-route-search]');
    const groupSelect = document.querySelector('[data-route-group]');
    const sortSelect = document.querySelector('[data-route-sort]');
    const list = document.querySelector('[data-route-list]');
    const empty = document.querySelector('[data-route-empty]');
    const rows = Array.from(document.querySelectorAll('[data-route-item]'));

    if (!rows.length || !list) return;

    const sortRows = () => {
      const mode = sortSelect?.value || 'default';
      const ordered = rows.slice().sort((a, b) => {
        if (mode === 'title') {
          return clean(a.dataset.title).localeCompare(clean(b.dataset.title), 'uk-UA');
        }
        if (mode === 'date') {
          return (
            clean(a.dataset.date).localeCompare(clean(b.dataset.date)) ||
            Number(a.dataset.index || 0) - Number(b.dataset.index || 0)
          );
        }
        return Number(a.dataset.index || 0) - Number(b.dataset.index || 0);
      });
      ordered.forEach((row) => list.appendChild(row));
    };

    const apply = () => {
      sortRows();
      const query = lower(input?.value || '');
      const group = clean(groupSelect?.value || 'all');
      let shown = 0;

      rows.forEach((row) => {
        const haystack = lower(`${row.dataset.search || ''} ${row.textContent || ''}`);
        const matchesQuery = !query || haystack.includes(query);
        const matchesGroup = group === 'all' || row.dataset.group === group;
        const visible = matchesQuery && matchesGroup;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      if (empty) empty.hidden = shown !== 0;
    };

    [input, groupSelect, sortSelect].forEach((control) => {
      control?.addEventListener('input', apply);
      control?.addEventListener('change', apply);
    });

    apply();
  });
})();
