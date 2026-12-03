import { cleanText as clean, lowerText as lower, onReady as ready } from '../modules/page-utils.js';

(() => {
  'use strict';

  const questionWord = (count) => {
    const last = count % 10;
    const lastTwo = count % 100;
    if (last === 1 && lastTwo !== 11) return 'питання';
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'питання';
    return 'питань';
  };

  ready(() => {
    const root =
      document.querySelector('.faq-main') ||
      document.querySelector('[data-faq-list]')?.closest('main') ||
      document;
    if (!root) return;

    const list = root.querySelector('[data-faq-list]');
    const rows = Array.from(root.querySelectorAll('[data-faq-item]'));
    const groups = Array.from(root.querySelectorAll('[data-faq-group]'));
    const groupRows = new Map(
      groups.map((group) => [
        group.dataset.faqGroup || '',
        group.querySelector('.faq-group-rows') || group,
      ]),
    );
    const search = root.querySelector('[data-faq-search]');
    const category = root.querySelector('[data-faq-category]');
    const topic = root.querySelector('[data-faq-topic]');
    const sort = root.querySelector('[data-faq-sort]');
    const reset = root.querySelector('[data-faq-reset]');
    const summary = root.querySelector('[data-faq-summary]');
    const empty = root.querySelector('[data-faq-empty]');
    const quickLinks = Array.from(root.querySelectorAll('[data-faq-quick]'));
    const total = rows.length;

    const state = {
      query: '',
      category: '',
      topic: '',
      sort: 'default',
    };

    const syncControls = () => {
      if (category && category.value !== state.category) category.value = state.category;
      if (topic && topic.value !== state.topic) topic.value = state.topic;
      if (sort && sort.value !== state.sort) sort.value = state.sort;
      quickLinks.forEach((link) => {
        const active = (link.getAttribute('data-faq-quick') || '') === state.category;
        link.classList.toggle('is-active', Boolean(active));
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    const sortRows = (items) => {
      const mode = state.sort;
      items.sort((a, b) => {
        if (mode === 'title') {
          return lower(a.dataset.title).localeCompare(lower(b.dataset.title), 'uk-UA');
        }
        if (mode === 'category') {
          const byCategory = lower(a.dataset.category).localeCompare(
            lower(b.dataset.category),
            'uk-UA',
          );
          if (byCategory !== 0) return byCategory;
          return Number(a.dataset.order || 0) - Number(b.dataset.order || 0);
        }
        return Number(a.dataset.order || 0) - Number(b.dataset.order || 0);
      });

      const orderedCategories = ['general', 'services', 'bachelor', 'master', 'phd'];
      orderedCategories.forEach((cat) => {
        const container = groupRows.get(cat);
        if (!container) return;
        items
          .filter((row) => (row.dataset.category || '') === cat)
          .forEach((row) => container.appendChild(row));
      });
    };

    const matches = (row) => {
      const rowCategory = row.dataset.category || '';
      const rowTopic = row.dataset.topic || '';
      const haystack = lower(`${row.dataset.search || ''} ${row.textContent || ''}`);
      if (state.category && rowCategory !== state.category) return false;
      if (state.topic && rowTopic !== state.topic) return false;
      if (state.query && !haystack.includes(state.query)) return false;
      return true;
    };

    const render = () => {
      syncControls();
      sortRows(rows);
      let visible = 0;
      const visibleByCategory = new Map();

      rows.forEach((row) => {
        const show = matches(row);
        row.hidden = !show;
        if (!show) row.removeAttribute('open');
        if (show) {
          visible += 1;
          const cat = row.dataset.category || '';
          visibleByCategory.set(cat, (visibleByCategory.get(cat) || 0) + 1);
        }
      });

      groups.forEach((group) => {
        const cat = group.dataset.faqGroup || '';
        group.hidden = (visibleByCategory.get(cat) || 0) === 0;
      });

      if (summary) {
        summary.textContent =
          visible > 0
            ? `Показано ${visible} з ${total} ${questionWord(total)}`
            : `Показано 0 з ${total} ${questionWord(total)}`;
      }

      if (empty) empty.hidden = visible !== 0;
    };

    const setCategory = (value, shouldScroll = false) => {
      state.category = value || '';
      render();
      if (shouldScroll) {
        const target = root.querySelector('#faq-results');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    quickLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        setCategory(link.getAttribute('data-faq-quick') || '', true);
      });
    });

    if (search) {
      search.addEventListener('input', (event) => {
        state.query = lower(event.currentTarget.value);
        render();
      });
    }

    if (category) {
      category.addEventListener('change', (event) => {
        setCategory(event.currentTarget.value || '', false);
      });
    }

    if (topic) {
      topic.addEventListener('change', (event) => {
        state.topic = event.currentTarget.value || '';
        render();
      });
    }

    if (sort) {
      sort.addEventListener('change', (event) => {
        state.sort = event.currentTarget.value || 'default';
        render();
      });
    }

    if (reset) {
      reset.addEventListener('click', () => {
        state.query = '';
        state.category = '';
        state.topic = '';
        state.sort = 'default';
        if (search) search.value = '';
        render();
        if (search) search.focus({ preventScroll: true });
      });
    }

    rows.forEach((row) => {
      row.addEventListener('toggle', () => {
        if (!row.open || !history.replaceState) return;
        history.replaceState(null, '', `#${row.id}`);
      });
    });

    render();

    if (window.location.hash) {
      const target = root.querySelector(window.location.hash);
      if (target && target.matches('[data-faq-item]')) {
        target.hidden = false;
        const targetGroup = target.closest('[data-faq-group]');
        if (targetGroup) targetGroup.hidden = false;
        target.setAttribute('open', '');
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
      }
    }
  });
})();
