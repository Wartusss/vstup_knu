(() => {
  const normalize = (value) =>
    String(value || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  const getSortValue = (item, mode) => {
    if (mode === 'date-asc') return item.dataset.sortDate || '9999-12-31';
    return normalize(item.dataset.title || item.textContent || '');
  };

  const initRegistry = (root) => {
    const list = root.querySelector('[data-registry-list]');
    if (!list) return;
    const search = root.querySelector('[data-registry-search]');
    const filters = Array.from(root.querySelectorAll('[data-registry-filter]'));
    const sort = root.querySelector('[data-registry-sort]');
    const reset = root.querySelector('[data-registry-reset]');
    const tabs = Array.from(root.querySelectorAll('[data-registry-tab]'));
    const count = root.querySelector('[data-registry-count]');
    const empty = root.querySelector('[data-registry-empty]');
    const items = Array.from(list.querySelectorAll('[data-registry-item]'));

    const render = () => {
      const query = normalize(search?.value || '');
      let visible = 0;
      items.forEach((item) => {
        const matchesQuery = !query || normalize(item.textContent).includes(query);
        const matchesFilters =
          filters.every((filter) => {
            const key = filter.dataset.registryFilter;
            const value = filter.value;
            return !value || item.dataset[key] === value;
          }) &&
          tabs.every((tab) => {
            if (!tab.classList.contains('is-active')) return true;
            const key = tab.dataset.registryTab;
            const value = tab.dataset.value;
            return !value || item.dataset[key] === value;
          });
        const shouldShow = matchesQuery && matchesFilters;
        item.hidden = !shouldShow;
        if (shouldShow) visible += 1;
      });
      const mode = sort?.value || 'title-asc';
      const sorted = [...items].sort((a, b) =>
        getSortValue(a, mode).localeCompare(getSortValue(b, mode), 'uk'),
      );
      sorted.forEach((item) => list.appendChild(item));
      if (count) {
        const isOpenDays = root.dataset.registryPage === 'open-days';
        if (isOpenDays)
          count.textContent =
            visible === items.length
              ? `Показано 1-${items.length} з ${items.length} подій`
              : `Показано ${visible} з ${items.length} подій`;
        else
          count.textContent =
            visible === items.length
              ? `Показано всі ${items.length}`
              : `Показано ${visible} з ${items.length}`;
      }
      if (empty) empty.hidden = visible !== 0;
    };
    search?.addEventListener('input', render);
    filters.forEach((filter) => filter.addEventListener('change', render));
    tabs.forEach((tab) =>
      tab.addEventListener('click', () => {
        const group = tab.dataset.registryTab;
        tabs
          .filter((candidate) => candidate.dataset.registryTab === group)
          .forEach((candidate) => {
            const active = candidate === tab;
            candidate.classList.toggle('is-active', active);
            candidate.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
        const pairedFilter = filters.find((filter) => filter.dataset.registryFilter === group);
        if (pairedFilter) pairedFilter.value = tab.dataset.value || '';
        render();
      }),
    );
    sort?.addEventListener('change', render);
    reset?.addEventListener('click', () => {
      if (search) search.value = '';
      filters.forEach((filter) => {
        filter.value = '';
      });
      const groups = new Set(tabs.map((tab) => tab.dataset.registryTab));
      groups.forEach((group) => {
        const groupTabs = tabs.filter((tab) => tab.dataset.registryTab === group);
        groupTabs.forEach((tab, index) => {
          const active = index === 0;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
      if (sort) sort.selectedIndex = 0;
      render();
      search?.focus();
    });
    render();
  };
  document.addEventListener('DOMContentLoaded', () =>
    document.querySelectorAll('[data-registry-page]').forEach(initRegistry),
  );
})();
