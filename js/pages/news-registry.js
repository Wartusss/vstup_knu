import { cleanText as normalizeText, escapeHtml, lowerText as normalizeSearchText } from '../modules/page-utils.js';
import { renderRegistryPagination } from '../modules/registry-pagination.js';

(() => {
  'use strict';

  const PAGE_SIZE = 24;
  const TOPIC_ORDER = [
    'НМТ',
    'Магістратура',
    'Дні відкритих дверей',
    'Консультації',
    'Оголошення',
    'Олімпіади',
    'Інше',
  ];
  const TYPE_ORDER = ['Новина', 'Подія', 'Оголошення'];
  const DATE_FORMATTER = new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const mount = document.querySelector('[data-news-registry-app]');
  if (!mount) return;

  const state = {
    query: '',
    type: '',
    topic: '',
    year: '',
    page: 1,
  };

  const elements = {};

  const resolveUrl = (value) => {
    const raw = normalizeText(value);
    if (!raw) return '';
    if (/^(?:https?:|mailto:|tel:|data:|#|\.\.?\/)/i.test(raw)) return raw;
    const prefix = normalizeText(mount.dataset.rootPrefix);
    return `${prefix}${raw.replace(/^\/+/, '')}`;
  };

  const parseDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const sortByPreferredOrder = (values, preferredOrder) => [
    ...preferredOrder.filter((value) => values.includes(value)),
    ...values.filter((value) => !preferredOrder.includes(value)).sort((a, b) => a.localeCompare(b, 'uk')),
  ];

  const uniqueValues = (items, key) =>
    [...new Set(items.map((item) => item[key]).filter(Boolean))];

  const normalizeRecord = (record, index) => {
    const title = normalizeText(record.title) || `Матеріал ${index + 1}`;
    const summary = normalizeText(record.summary);
    const iso = normalizeText(record.iso);
    const date = parseDate(iso);
    const topic = normalizeText(record.topic) || 'Інше';
    const type = normalizeText(record.type) || 'Новина';
    const year = normalizeText(record.year) || (date ? String(date.getFullYear()) : '');
    const href = resolveUrl(record.href);

    return {
      id: `news-${index + 1}`,
      title,
      summary,
      iso,
      year,
      topic,
      type,
      href,
      image: resolveUrl(record.image),
      imageAlt: normalizeText(record.imageAlt) || title,
      shortDate: date ? DATE_FORMATTER.format(date) : normalizeText(record.dateText) || 'Дата',
      timestamp: date?.getTime() ?? 0,
      order: Number.isFinite(Number(record.order)) ? Number(record.order) : index,
      searchText: normalizeSearchText(
        `${title} ${summary} ${record.dateText ?? ''} ${year} ${topic} ${type} ${href}`,
      ),
    };
  };

  const normalizeDataset = (records) =>
    (Array.isArray(records) ? records : [])
      .map(normalizeRecord)
      .filter((item) => item.title && item.href && item.href !== '#')
      .sort((a, b) => b.timestamp - a.timestamp || a.order - b.order);

  const topicSlug = (topic) => {
    const value = normalizeSearchText(topic);
    if (value.includes('нмт')) return 'nmt';
    if (value.includes('магістр')) return 'magistratura';
    if (value.includes('двер')) return 'open-days';
    if (value.includes('консульта')) return 'consultation';
    if (value.includes('оголош')) return 'announcement';
    if (value.includes('олімп')) return 'olympiad';
    return 'other';
  };

  const typeIcon = (type) =>
    normalizeSearchText(type).includes('оголош')
      ? 'fa-regular fa-bell'
      : 'fa-solid fa-ellipsis';

  const matchesFilters = (item) => {
    if (state.type && item.type !== state.type) return false;
    if (state.topic && item.topic !== state.topic) return false;
    if (state.year && item.year !== state.year) return false;
    if (!state.query) return true;

    const terms = normalizeSearchText(state.query).split(' ').filter(Boolean);
    return terms.every((term) => item.searchText.includes(term));
  };

  const optionMarkup = (values) =>
    values
      .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
      .join('');

  const createControlsMarkup = (items) => {
    const types = sortByPreferredOrder(uniqueValues(items, 'type'), TYPE_ORDER);
    const topics = sortByPreferredOrder(uniqueValues(items, 'topic'), TOPIC_ORDER);
    const years = uniqueValues(items, 'year').sort((a, b) => Number(b) - Number(a));

    return `
      <section class="news-registry-controls">
        <div class="catalog-filter-panel news-filter-panel" role="search" aria-label="Пошук і фільтри новин">
          <div class="docs-filter-heading">
            <h2>Пошук новин</h2>
          </div>
          <div class="catalog-filter-grid catalog-filter-grid--news">
            <label class="catalog-field catalog-search-field news-search" for="news-registry-search">
              <span class="catalog-field__label">Пошук</span>
              <input id="news-registry-search" type="search" placeholder="Назва, тема або ключові слова" autocomplete="off" enterkeyhint="search">
              <i class="catalog-search-field__icon fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            </label>
            <label class="catalog-field catalog-select-field news-select">
              <span class="catalog-field__label">Тип матеріалу</span>
              <select aria-label="Тип матеріалу">
                <option value="">Усі матеріали</option>
                ${optionMarkup(types)}
              </select>
            </label>
            <label class="catalog-field catalog-select-field news-select">
              <span class="catalog-field__label">Тема/розділ</span>
              <select aria-label="Тема або розділ">
                <option value="">Усі теми</option>
                ${optionMarkup(topics)}
              </select>
            </label>
            <label class="catalog-field catalog-select-field news-select">
              <span class="catalog-field__label">Рік публікації</span>
              <select aria-label="Рік публікації">
                <option value="">Усі роки</option>
                ${optionMarkup(years)}
              </select>
            </label>
            <button class="catalog-reset news-reset" type="button">
              <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
              <span>Скинути фільтри</span>
            </button>
          </div>
        </div>
      </section>
    `;
  };

  const cardMarkup = (item) => `
    <article class="news-material-card" data-news-card="${escapeHtml(item.id)}">
      <a class="news-material-image" href="${escapeHtml(item.href)}" aria-label="${escapeHtml(item.title)}">
        ${
          item.image
            ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.imageAlt)}" loading="lazy" decoding="async">`
            : '<div class="news-image-placeholder"><i class="fa-regular fa-newspaper ui-icon" aria-hidden="true"></i></div>'
        }
      </a>
      <div class="news-material-content">
        <span class="news-material-badge" data-topic="${topicSlug(item.topic)}">${escapeHtml(item.topic)}</span>
        <h3><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a></h3>
        ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ''}
        <div class="news-material-meta">
          <span>
            <i class="fa-regular fa-calendar ui-icon" aria-hidden="true"></i><b>${escapeHtml(item.shortDate)}</b>
            <i class="${typeIcon(item.type)} ui-icon" aria-hidden="true"></i><b>${escapeHtml(item.type)}</b>
          </span>
        </div>
        <a class="news-material-open" href="${escapeHtml(item.href)}">Відкрити <i class="fa-solid fa-arrow-right ui-icon" aria-hidden="true"></i></a>
      </div>
    </article>
  `;

  const createResultsMarkup = () => `
    <section class="news-registry-results">
      <div class="news-results-head ui-results-bar">
        <div>
          <span>Матеріали</span>
          <strong class="news-result-count ui-results-summary"></strong>
        </div>
      </div>
      <div class="news-card-grid"></div>
      <div class="news-empty" hidden><strong>Матеріали не знайдено</strong><span>Спробуйте змінити тему, рік або пошуковий запит.</span></div>
      <nav class="news-source-pagination ui-pagination" aria-label="Навігація матеріалами"></nav>
    </section>
  `;

  const syncControl = (element, value) => {
    if (element.value === value) return;
    element.value = value;
    element.dispatchEvent(new Event('custom-select-sync'));
  };

  const render = (items, scrollToResults = false) => {
    const filtered = items.filter(matchesFilters);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const start = (state.page - 1) * PAGE_SIZE;
    const visible = filtered.slice(start, start + PAGE_SIZE);
    const end = start + visible.length;

    elements.count.textContent = filtered.length
      ? `Показано ${start + 1}–${end} з ${filtered.length} матеріалів`
      : 'Показано 0 матеріалів';
    elements.grid.innerHTML = visible.map(cardMarkup).join('');
    elements.empty.hidden = filtered.length > 0;
    renderRegistryPagination({
      container: elements.pagination,
      currentPage: state.page,
      totalPages,
      iconClass: 'fa-solid ui-icon',
      onPageChange: (page) => {
        state.page = page;
        render(items, true);
      },
    });

    syncControl(elements.type, state.type);
    syncControl(elements.topic, state.topic);
    syncControl(elements.year, state.year);
    if (elements.query.value !== state.query) elements.query.value = state.query;
    elements.reset.classList.toggle(
      'is-visible',
      Boolean(state.query || state.type || state.topic || state.year),
    );

    if (scrollToResults) {
      elements.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const updateFilter = (key, value, items) => {
    state[key] = value;
    state.page = 1;
    render(items);
  };

  const bindEvents = (items) => {
    elements.query.addEventListener('input', (event) => updateFilter('query', event.currentTarget.value, items));
    elements.query.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !elements.query.value) return;
      elements.query.value = '';
      updateFilter('query', '', items);
    });
    elements.type.addEventListener('change', (event) => updateFilter('type', event.currentTarget.value, items));
    elements.topic.addEventListener('change', (event) => updateFilter('topic', event.currentTarget.value, items));
    elements.year.addEventListener('change', (event) => updateFilter('year', event.currentTarget.value, items));

    elements.reset.addEventListener('click', () => {
      Object.assign(state, { query: '', type: '', topic: '', year: '', page: 1 });
      render(items);
    });


    elements.grid.addEventListener(
      'error',
      (event) => {
        const image = event.target.closest('.news-material-image img');
        if (!image) return;
        const link = image.closest('.news-material-image');
        link.classList.add('is-fallback');
        link.innerHTML = '<div class="news-image-placeholder"><i class="fa-regular fa-newspaper ui-icon" aria-hidden="true"></i></div>';
      },
      true,
    );
  };

  const renderFailure = () => {
    mount.innerHTML = '<section class="news-empty"><strong>Архів новин недоступний</strong><span>Не вдалося завантажити каталог матеріалів.</span></section>';
  };

  const initialize = async () => {
    try {
      const response = await fetch(mount.dataset.newsJson, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const items = normalizeDataset(await response.json());
      if (!items.length) throw new Error('Empty news dataset');

      mount.innerHTML = `${createControlsMarkup(items)}${createResultsMarkup()}`;
      Object.assign(elements, {
        query: mount.querySelector('input[type="search"]'),
        type: mount.querySelector('select[aria-label="Тип матеріалу"]'),
        topic: mount.querySelector('select[aria-label="Тема або розділ"]'),
        year: mount.querySelector('select[aria-label="Рік публікації"]'),
        reset: mount.querySelector('.news-reset'),
        results: mount.querySelector('.news-registry-results'),
        count: mount.querySelector('.news-result-count'),
        grid: mount.querySelector('.news-card-grid'),
        empty: mount.querySelector('.news-empty'),
        pagination: mount.querySelector('.news-source-pagination'),
      });

      bindEvents(items);
      render(items);
    } catch (error) {
      console.error('News registry initialization failed:', error);
      renderFailure();
    }
  };

  initialize();
})();
