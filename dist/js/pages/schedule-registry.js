import { lowerText as normalize } from '../modules/page-utils.js';

const root = document.querySelector('[data-schedule-directory]');

if (root) {
  const searchInput = root.querySelector('[data-schedule-search]');
  const categorySelect = root.querySelector('[data-schedule-category]');
  const sortSelect = root.querySelector('[data-schedule-sort]');
  const resetButton = root.querySelector('[data-schedule-reset]');
  const list = root.querySelector('[data-schedule-list]');
  const summary = root.querySelector('[data-schedule-summary]');
  const emptyState = root.querySelector('[data-schedule-empty]');
  const tableSurface = root.querySelector('.schedule-registry-surface');
  const items = Array.from(root.querySelectorAll('[data-schedule-item]'));

  const subjectWord = (count) => {
    const n = Math.abs(count) % 100;
    const last = n % 10;
    if (n > 10 && n < 20) return 'предметів';
    if (last === 1) return 'предмет';
    if (last >= 2 && last <= 4) return 'предмети';
    return 'предметів';
  };

  const sortItems = () => {
    if (!list) return;

    const mode = sortSelect?.value ?? 'default';
    const ordered = items.slice().sort((left, right) => {
      if (mode === 'subject') {
        return (left.dataset.subject ?? '').localeCompare(right.dataset.subject ?? '', 'uk-UA');
      }

      if (mode === 'final') {
        return (
          (left.dataset.final ?? '').localeCompare(right.dataset.final ?? '') ||
          (left.dataset.subject ?? '').localeCompare(right.dataset.subject ?? '', 'uk-UA')
        );
      }

      return Number(left.dataset.index ?? 0) - Number(right.dataset.index ?? 0);
    });

    ordered.forEach((item) => list.append(item));
  };

  const render = () => {
    sortItems();

    const query = normalize(searchInput?.value);
    const category = categorySelect?.value ?? 'all';
    let visibleCount = 0;

    items.forEach((item) => {
      const matchesQuery = !query || normalize(item.textContent).includes(query);
      const matchesCategory = category === 'all' || item.dataset.category === category;
      const isVisible = matchesQuery && matchesCategory;

      item.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (summary) {
      summary.innerHTML = `Показано <strong>${visibleCount}</strong> з <strong>${items.length}</strong> ${subjectWord(items.length)}`;
    }

    if (tableSurface) tableSurface.hidden = visibleCount === 0;
    if (emptyState) emptyState.hidden = visibleCount !== 0;
  };

  const reset = () => {
    if (searchInput) searchInput.value = '';
    if (categorySelect) {
      categorySelect.value = 'all';
      categorySelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (sortSelect) {
      sortSelect.value = 'default';
      sortSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    render();
    searchInput?.focus({ preventScroll: true });
  };

  const renderFromSearch = () => render();
  searchInput?.addEventListener('input', renderFromSearch);
  searchInput?.addEventListener('search', renderFromSearch);
  categorySelect?.addEventListener('change', render);
  sortSelect?.addEventListener('change', render);
  resetButton?.addEventListener('click', reset);

  render();
}
