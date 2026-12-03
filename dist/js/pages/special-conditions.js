import { lowerText as normalize } from '../modules/page-utils.js';
import { renderRegistryPagination } from '../modules/registry-pagination.js';

(() => {
  'use strict';

  const root = document.querySelector('.special-conditions-page');
  if (!root) return;

  const tableBody = root.querySelector('[data-sc-table-body]');
  const rows = Array.from(root.querySelectorAll('[data-sc-row]'));
  const detailRows = Array.from(root.querySelectorAll('[data-sc-details]'));
  const searchInput = root.querySelector('[data-sc-search]');
  const filterForm = root.querySelector('[data-sc-filters]');
  const filters = Array.from(root.querySelectorAll('[data-sc-filter]'));
  const sortControl = root.querySelector('[data-sc-sort]');
  const countNode = root.querySelector('[data-sc-count]');
  const rangeNode = root.querySelector('[data-sc-range]');
  const emptyNode = root.querySelector('[data-sc-empty]');
  const paginationNode = root.querySelector('[data-sc-pagination]');

  if (!rows.length) return;

  const PAGE_SIZE = 10;
  let currentPage = 1;
  let matchedRows = [];

  rows.forEach((row, index) => {
    row.dataset.originalIndex = String(index);
    const codeText = row.querySelector('.sc-code')?.textContent || '';
    const codeNumber = Number.parseInt(codeText.replace(/\D/g, ''), 10);
    row.dataset.codeNumber = Number.isFinite(codeNumber) ? String(codeNumber) : String(index);
  });

  const getFilterValue = (name) => {
    const control = filters.find((item) => item.getAttribute('data-sc-filter') === name);
    if (!control) return name === 'budget' ? false : 'all';
    return control.type === 'checkbox' ? control.checked : control.value;
  };

  const closeDetails = (row) => {
    const key = row?.getAttribute('data-sc-row');
    if (!key) return;
    const details = root.querySelector(`[data-sc-details="${CSS.escape(key)}"]`);
    const button = root.querySelector(`[data-sc-toggle="${CSS.escape(key)}"]`);
    if (details) details.hidden = true;
    if (button) button.setAttribute('aria-expanded', 'false');
  };

  const rowMatches = (row) => {
    const query = normalize(searchInput ? searchInput.value : '');
    const type = getFilterValue('type');
    const level = getFilterValue('level');
    const form = getFilterValue('form');
    const interview = getFilterValue('interview');
    const quota = getFilterValue('quota');
    const budget = getFilterValue('budget');

    const haystack = normalize(row.getAttribute('data-search') || row.textContent || '');
    const types = normalize(row.dataset.type);
    const levels = normalize(row.dataset.level);
    const forms = normalize(row.dataset.form);

    return (
      (!query || haystack.includes(query)) &&
      (type === 'all' || types.includes(type)) &&
      (level === 'all' || levels.includes(level)) &&
      (form === 'all' || forms.includes(form)) &&
      (interview === 'all' || row.dataset.interview === interview) &&
      (quota === 'all' || row.dataset.quota === quota) &&
      (budget === 'all' || row.dataset.budget === budget)
    );
  };

  const getScore = (row, mode) => {
    if (mode === 'code') return Number(row.dataset.codeNumber || row.dataset.originalIndex || 0);
    if (mode === 'quota') return row.dataset.quota === 'yes' ? 0 : 1;
    if (mode === 'interview') return row.dataset.interview === 'yes' ? 0 : 1;
    if (mode === 'budget') return row.dataset.budget === 'yes' ? 0 : 1;
    return Number(row.dataset.originalIndex || 0);
  };

  const getSortedRows = () => {
    const mode = sortControl?.value || 'catalog';
    return [...rows].sort((a, b) => {
      const primary = getScore(a, mode) - getScore(b, mode);
      if (primary !== 0) return primary;
      return Number(a.dataset.originalIndex || 0) - Number(b.dataset.originalIndex || 0);
    });
  };

  const syncTableOrder = (orderedRows) => {
    if (!tableBody) return;
    orderedRows.forEach((row) => {
      const key = row.getAttribute('data-sc-row') || '';
      const details = root.querySelector(`[data-sc-details="${CSS.escape(key)}"]`);
      tableBody.append(row);
      if (details) tableBody.append(details);
    });
  };

  const renderPagination = (totalMatched) => {
    if (!paginationNode) return;
    const totalPages = Math.max(1, Math.ceil(totalMatched / PAGE_SIZE));
    paginationNode.classList.add('news-source-pagination');
    renderRegistryPagination({
      container: paginationNode,
      currentPage,
      totalPages,
      pageAriaLabel: false,
      onPageChange: (page) => {
        currentPage = page;
        applyFilters();
        root.querySelector('#sc-registry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
  };

  const applyFilters = () => {
    const sorted = getSortedRows();
    syncTableOrder(sorted);
    matchedRows = sorted.filter(rowMatches);

    const totalPages = Math.max(1, Math.ceil(matchedRows.length / PAGE_SIZE));
    currentPage = Math.min(Math.max(currentPage, 1), totalPages);
    const start = (currentPage - 1) * PAGE_SIZE;
    const visibleSet = new Set(matchedRows.slice(start, start + PAGE_SIZE));

    rows.forEach((row) => {
      const details = root.querySelector(
        `[data-sc-details="${CSS.escape(row.getAttribute('data-sc-row') || '')}"]`,
      );
      const shouldShow = visibleSet.has(row);
      row.hidden = !shouldShow;
      if (details && !shouldShow) details.hidden = true;
      if (!shouldShow) closeDetails(row);
    });

    if (countNode) countNode.textContent = String(matchedRows.length);
    if (rangeNode) {
      const startHuman = matchedRows.length ? start + 1 : 0;
      const endHuman = Math.min(start + PAGE_SIZE, matchedRows.length);
      rangeNode.textContent = `${startHuman}-${endHuman}`;
    }
    if (emptyNode) emptyNode.hidden = matchedRows.length !== 0;
    renderPagination(matchedRows.length);
  };

  const resetPageAndApply = () => {
    currentPage = 1;
    applyFilters();
  };

  searchInput?.addEventListener('input', resetPageAndApply);
  filters.forEach((control) => {
    control.addEventListener('change', resetPageAndApply);
  });

  sortControl?.addEventListener('change', resetPageAndApply);

  filterForm?.addEventListener('reset', () => {
    window.setTimeout(resetPageAndApply, 0);
  });

  root.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-sc-toggle]');
    if (!toggle) return;
    const key = toggle.getAttribute('data-sc-toggle');
    const details = root.querySelector(`[data-sc-details="${CSS.escape(key)}"]`);
    if (!details) return;
    const willOpen = details.hidden;
    detailRows.forEach((item) => {
      if (item !== details) item.hidden = true;
    });
    root.querySelectorAll('[data-sc-toggle][aria-expanded="true"]').forEach((button) => {
      if (button !== toggle) button.setAttribute('aria-expanded', 'false');
    });
    details.hidden = !willOpen;
    toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });

  if (tableBody) {
    rows.forEach((row) => {
      const key = row.getAttribute('data-sc-row');
      const details = root.querySelector(`[data-sc-details="${CSS.escape(key || '')}"]`);
      if (details && details.previousElementSibling !== row) row.after(details);
    });
  }

  applyFilters();
})();
