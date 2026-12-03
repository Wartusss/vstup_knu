import { cleanText as clean, lowerText as lower, onReady as ready } from '../modules/page-utils.js';
import { renderRegistryPagination } from '../modules/registry-pagination.js';

(() => {
  const PAGE_SIZE = 9;
  const plural = (count) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'матеріал';
    if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return 'матеріали';
    return 'матеріалів';
  };

  ready(() => {
    const list = document.querySelector('[data-meeting-list]');
    if (!list) return;
    const cards = Array.from(list.querySelectorAll('.meeting-card[data-filter-item]'));
    const search = document.querySelector('#meeting-search-input');
    const topicSelect = document.querySelector('#meeting-topic-select');
    const yearSelect = document.querySelector('#meeting-year-select');
    const reset = document.querySelector('#meeting-reset');
    const empty = document.querySelector('[data-meeting-empty]');
    const pager = document.querySelector('[data-meeting-pagination]');
    const summary = document.querySelector('[data-meeting-pagination-summary]');
    const state = { page: 1, year: '', topic: '', query: '' };

    cards.forEach((card, index) => {
      card.dataset.meetingIndex = String(index);
      const topic = clean(card.dataset.meetingTopic || 'Інше');
      card.dataset.meetingSearch = lower(
        `${card.textContent || ''} ${topic} ${card.dataset.year || ''} ${card.dataset.meetingNumber || ''}`,
      );
    });

    const filteredCards = () =>
      cards.filter((card) => {
        if (state.year && card.dataset.year !== state.year) return false;
        if (state.topic && card.dataset.meetingTopic !== state.topic) return false;
        if (state.query && !(card.dataset.meetingSearch || '').includes(state.query))
          return false;
        return true;
      });

    const syncControls = () => {
      if (topicSelect) topicSelect.value = state.topic;
      if (yearSelect) yearSelect.value = state.year;
      if (search && !state.query) search.value = '';
      if (reset)
        reset.classList.toggle(
          'is-visible',
          Boolean(state.topic || state.year || state.query),
        );
    };

    const render = (scrollToList = false) => {
      const filtered = filteredCards();
      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      state.page = Math.min(Math.max(1, state.page), totalPages);
      const start = (state.page - 1) * PAGE_SIZE;
      const visible = new Set(filtered.slice(start, start + PAGE_SIZE));
      cards.forEach((card) => {
        card.hidden = !visible.has(card);
      });

      list.querySelectorAll('.meeting-year-section').forEach((section) => {
        const hasVisible = Array.from(section.querySelectorAll('.meeting-card')).some(
          (card) => !card.hidden,
        );
        section.hidden = !hasVisible;
      });

      if (empty) empty.hidden = filtered.length !== 0;
      const end = Math.min(start + PAGE_SIZE, filtered.length);
      const summaryText = filtered.length
        ? `Показано ${start + 1}-${end} з ${filtered.length} ${plural(filtered.length)}`
        : 'Показано 0 матеріалів';
      if (summary) summary.textContent = summaryText;

      if (pager) {
        renderRegistryPagination({
          container: pager,
          currentPage: state.page,
          totalPages,
          pageAriaLabel: false,
          jumpVariant: 'form',
          jumpPlaceholder: '...',
          jumpTitle: 'Введіть номер сторінки',
          jumpAriaLabel: 'Номер сторінки',
          classes: { jump: 'news-page-jump-inline' },
          onPageChange: (page) => {
            state.page = page;
            render(true);
          },
        });
      }

      syncControls();
      if (scrollToList) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    if (search) {
      search.addEventListener('input', (event) => {
        state.query = lower(event.currentTarget.value);
        state.page = 1;
        render();
      });
    }

    if (topicSelect) {
      topicSelect.addEventListener('change', (event) => {
        state.topic = event.currentTarget.value;
        state.page = 1;
        render();
      });
    }

    if (yearSelect) {
      yearSelect.addEventListener('change', (event) => {
        state.year = event.currentTarget.value;
        state.page = 1;
        render();
      });
    }

    if (reset) {
      reset.addEventListener('click', () => {
        state.topic = '';
        state.year = '';
        state.query = '';
        state.page = 1;
        if (search) search.value = '';
        if (topicSelect) topicSelect.value = '';
        if (yearSelect) yearSelect.value = '';
        render(true);
      });
    }

    render();
  });
})();
