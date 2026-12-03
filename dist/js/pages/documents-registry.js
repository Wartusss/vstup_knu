import {
  cleanText as clean,
  createElement as make,
  escapeHtml,
  lowerText as lower,
  onReady as ready,
} from '../modules/page-utils.js';
import { renderRegistryPagination } from '../modules/registry-pagination.js';

(() => {
  'use strict';

  const safeAttr = escapeHtml;
  const basePath = () => '../';

  const classify = (title, href) => {
    const source = lower(`${title} ${href}`);
    if (source.includes('правил') || source.includes('rules')) return 'Правила прийому';
    if (source.includes('вартіст') || source.includes('контракт') || source.includes('prices'))
      return 'Вартість навчання';
    if (source.includes('вагов') || source.includes('коефіці')) return 'Вагові коефіцієнти';
    if (
      source.includes('олімп') ||
      source.includes('вступн') ||
      source.includes('випробув') ||
      source.includes('іспит') ||
      source.includes('екзам')
    )
      return 'Вступні випробування';
    if (
      source.includes('полож') ||
      source.includes('наказ') ||
      source.includes('заява') ||
      source.includes('протокол') ||
      source.includes('зразок') ||
      source.includes('форма')
    )
      return 'Службові матеріали';
    return 'Описи освітніх програм';
  };

  const topicOf = (title) => {
    const source = lower(title);
    const map = [
      [
        'Філологія та переклад',
        [
          'мова',
          'література',
          'переклад',
          'філолог',
          'лінгвіст',
          'англій',
          'німець',
          'француз',
          'іспан',
          'китай',
          'турець',
          'япон',
          'араб',
        ],
      ],
      [
        'Право та публічне управління',
        ['право', 'юрид', 'публіч', 'врядування', 'політик', 'міжнародн'],
      ],
      [
        'Економіка та бізнес',
        ['економ', 'менедж', 'маркет', 'фінанс', 'облік', 'бізнес', 'підприємниц'],
      ],
      [
        'IT та інженерія',
        ['комп', 'інформац', 'кібер', 'програм', 'систем', 'технолог', 'інженер'],
      ],
      [
        'Природничі науки',
        ['географ', 'біолог', 'хім', 'фізик', 'математ', 'еколог', 'геолог', 'природнич'],
      ],
      [
        'Соціальні та гуманітарні науки',
        ['істор', 'філософ', 'психолог', 'соціолог', 'культур', 'журналіст', 'релігі'],
      ],
      [
        'Мистецтво та культура',
        ['мистец', 'кіно', 'телемист', 'муз', 'театр', 'дизайн', 'аудіовізуаль'],
      ],
    ];
    const found = map.find(([, keys]) => keys.some((key) => source.includes(key)));
    return found ? found[0] : 'Інші напрями';
  };

  const parseSmall = (smallText, fallbackIndex) => {
    const parts = clean(smallText).split('·').map(clean);
    const index = parts[0] || String(fallbackIndex).padStart(3, '0');
    const size = parts[1] || 'PDF';
    return { index, size };
  };

  const collectDocuments = () => {
    const items = Array.from(document.querySelectorAll('.documents-page [data-doc-item]'));
    return items.map((item, idx) => {
      const title = clean(item.querySelector('h3')?.textContent || `Документ ${idx + 1}`);
      const href = item.querySelector('a[href]')?.getAttribute('href') || '#';
      const { index, size } = parseSmall(item.querySelector('small')?.textContent, idx + 1);
      const format = /\.pdf($|[?#])/i.test(href)
        ? 'PDF'
        : clean(item.querySelector('p')?.textContent || 'Документ');
      const category = classify(title, href);
      const topic = topicOf(title);
      return {
        id: `doc-${idx + 1}`,
        index,
        title,
        href,
        size,
        format,
        category,
        topic,
        order: idx,
        searchText: lower(`${index} ${title} ${href} ${size} ${format} ${category} ${topic}`),
      };
    });
  };

  const unique = (array) => Array.from(new Set(array.filter(Boolean)));
  const countBy = (docs, predicate) => docs.filter(predicate).length;

  const clearAllFilters = (state) => {
    state.category = '';
    state.topic = '';
    state.query = '';
    state.sort = 'default';
    state.page = 1;
  };

  const createTop = (docs) => {
    const top = make('section', 'page-hero site-page-hero docs-top');
    top.id = 'top';
    top.innerHTML = `
      <div class="container faq-standard-shell site-hero-shell">
      <nav class="docs-breadcrumb breadcrumb" aria-label="Хлібні крихти">
        <a href="${basePath()}index.html">Головна</a><span aria-hidden="true">/</span><span>Вступнику</span><span aria-hidden="true">/</span><strong>Документи</strong>
      </nav>
      <div class="docs-pagehead">
        <div class="docs-title-block">
          <span class="docs-kicker">Документи вступної кампанії 2026</span>
          <h1 id="modern-documents-title">Документи</h1>
          <p>Єдиний реєстр матеріалів для вступника: правила, додатки, вартість навчання, вагові коефіцієнти та описи освітніх програм.</p>
        </div>
      </div>
      </div>
    `;
    return top;
  };

  const createFilters = (docs, state, render) => {
    const panel = make('section', 'docs-filterbar');
    const topics = unique(docs.map((doc) => doc.topic)).sort((a, b) => a.localeCompare(b, 'uk'));
    const categories = [
      { label: 'Усі категорії', value: '', count: docs.length },
      {
        label: 'Правила прийому',
        value: 'Правила прийому',
        count: countBy(docs, (doc) => doc.category === 'Правила прийому'),
      },
      {
        label: 'Вартість навчання',
        value: 'Вартість навчання',
        count: countBy(docs, (doc) => doc.category === 'Вартість навчання'),
      },
      {
        label: 'Вагові коефіцієнти',
        value: 'Вагові коефіцієнти',
        count: countBy(docs, (doc) => doc.category === 'Вагові коефіцієнти'),
      },
      {
        label: 'Описи освітніх програм',
        value: 'Описи освітніх програм',
        count: countBy(docs, (doc) => doc.category === 'Описи освітніх програм'),
      },
      {
        label: 'Вступні випробування',
        value: 'Вступні випробування',
        count: countBy(docs, (doc) => doc.category === 'Вступні випробування'),
      },
      {
        label: 'Службові матеріали',
        value: 'Службові матеріали',
        count: countBy(docs, (doc) => doc.category === 'Службові матеріали'),
      },
    ].filter((item) => item.count > 0 || item.value === '');

    const queryId = 'catalog-documents-search';
    panel.className = 'catalog-filter-panel';
    panel.innerHTML = `
      <div class="docs-filter-heading">
        <h2>Пошук документів</h2>
      </div>
      <div class="catalog-filter-grid catalog-filter-grid--documents">
        <label class="catalog-field catalog-search-field" for="${queryId}">
          <span class="catalog-field__label">Пошук</span>
          <input id="${queryId}" type="search" placeholder="Назва, код, тема документа" autocomplete="off">
          <i class="catalog-search-field__icon fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Категорія</span>
          <select aria-label="Категорія документа">
            ${categories.map((item) => `<option value="${safeAttr(item.value)}">${escapeHtml(item.label)}</option>`).join('')}
          </select>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Тема</span>
          <select aria-label="Тема документа">
            <option value="">Усі теми</option>
            ${topics.map((topic) => `<option value="${safeAttr(topic)}">${escapeHtml(topic)}</option>`).join('')}
          </select>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Сортування</span>
          <select aria-label="Сортування документів">
            <option value="default">За порядком: зростання</option>
            <option value="order-desc">За порядком: спадання</option>
            <option value="title">За назвою: А–Я</option>
            <option value="title-desc">За назвою: Я–А</option>
            <option value="category">За типом</option>
            <option value="size">За розміром</option>
          </select>
        </label>
        <button type="button" class="catalog-reset" data-registry-reset><i class="fa-solid fa-rotate-right" aria-hidden="true"></i><span>Скинути фільтри</span></button>
      </div>
    `;
    const searchInput = panel.querySelector('input[type="search"]');
    const updateQuery = (event) => {
      state.query = lower(event.currentTarget.value);
      state.page = 1;
      render();
    };
    searchInput.addEventListener('input', updateQuery);
    searchInput.addEventListener('search', updateQuery);
    panel
      .querySelector('select[aria-label="Категорія документа"]')
      .addEventListener('change', (event) => {
        state.category = event.currentTarget.value;
        state.page = 1;
        render();
      });
    panel
      .querySelector('select[aria-label="Тема документа"]')
      .addEventListener('change', (event) => {
        state.topic = event.currentTarget.value;
        state.page = 1;
        render();
      });
    panel
      .querySelector('select[aria-label="Сортування документів"]')
      .addEventListener('change', (event) => {
        state.sort = event.currentTarget.value;
        state.page = 1;
        render();
      });
    panel.querySelector('.catalog-reset').addEventListener('click', () => {
      clearAllFilters(state);
      render();
    });
    panel.sync = () => {
      const search = panel.querySelector('input[type="search"]');
      const category = panel.querySelector('select[aria-label="Категорія документа"]');
      const topic = panel.querySelector('select[aria-label="Тема документа"]');
      const sort = panel.querySelector('select[aria-label="Сортування документів"]');
      if (search && search.value !== state.query) search.value = state.query;
      if (category && category.value !== state.category) category.value = state.category;
      if (topic && topic.value !== state.topic) topic.value = state.topic;
      if (sort && sort.value !== state.sort) sort.value = state.sort;
      [category, topic, sort].forEach((select) =>
        select?.dispatchEvent(new Event('custom-select-sync')),
      );
    };
    return panel;
  };

  const sizeValue = (doc) => {
    const text = lower(doc.size).replace(',', '.');
    const number = parseFloat(text) || 0;
    if (text.includes('мб')) return number * 1024;
    return number;
  };

  const sortDocs = (docs, sort) =>
    [...docs].sort((a, b) => {
      if (sort === 'order-desc') return b.order - a.order;
      if (sort === 'title') return a.title.localeCompare(b.title, 'uk') || a.order - b.order;
      if (sort === 'title-desc') return b.title.localeCompare(a.title, 'uk') || a.order - b.order;
      if (sort === 'category')
        return a.category.localeCompare(b.category, 'uk') || a.title.localeCompare(b.title, 'uk');
      if (sort === 'size') return sizeValue(b) - sizeValue(a) || a.order - b.order;
      return a.order - b.order;
    });

  const matches = (doc, state) => {
    if (state.category && doc.category !== state.category) return false;
    if (state.topic && doc.topic !== state.topic) return false;
    if (state.query && !doc.searchText.includes(state.query)) return false;
    return true;
  };

  const categoryTone = (category) => {
    const tones = {
      'Правила прийому': 'is-teal',
      'Вартість навчання': 'is-blue',
      'Вагові коефіцієнти': 'is-violet',
      'Вступні випробування': 'is-amber',
      'Службові матеріали': 'is-rose',
      'Описи освітніх програм': 'is-slate',
    };
    return tones[category] || 'is-slate';
  };

  const categoryIcon = (category) => {
    const icons = {
      'Правила прийому': 'fa-solid fa-scale-balanced',
      'Вартість навчання': 'fa-regular fa-credit-card',
      'Вагові коефіцієнти': 'fa-solid fa-percent',
      'Вступні випробування': 'fa-solid fa-pen-to-square',
      'Службові матеріали': 'fa-solid fa-briefcase',
      'Описи освітніх програм': 'fa-regular fa-clipboard',
    };
    return icons[category] || 'fa-regular fa-file-lines';
  };


  const rowTemplate = (doc) => `
    <tr class="doc-row">
      <td class="doc-code"><strong>${escapeHtml(doc.index)}</strong></td>
      <td class="doc-main">
        <h3 class="doc-title">${escapeHtml(doc.title)}</h3>
        <span>${escapeHtml(doc.topic)}</span>
      </td>
      <td class="doc-category"><span class="doc-category-badge ${categoryTone(doc.category)}"><i class="${categoryIcon(doc.category)}" aria-hidden="true"></i><span class="doc-category-label">${escapeHtml(doc.category)}</span></span></td>
      <td class="doc-action"><a class="doc-open" href="${safeAttr(doc.href)}" target="_blank" rel="noopener"><span>Відкрити</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></td>
    </tr>
  `;

  const createResults = (docs, state, renderAll) => {
    const section = make('section', 'docs-results');
    section.innerHTML = `
      <div class="docs-results-head">
        <strong class="docs-result-count" aria-live="polite"></strong>
      </div>
      <div class="docs-table-surface ui-table-surface">
        <table class="docs-table ui-table-standard">
          <caption class="visually-hidden">Перелік документів вступної кампанії</caption>
          <colgroup><col class="docs-col-code"><col class="docs-col-title"><col class="docs-col-category"><col class="docs-col-action"></colgroup>
          <thead><tr><th scope="col">№</th><th scope="col">Документ</th><th scope="col">Тип</th><th scope="col"><span class="visually-hidden">Дія</span></th></tr></thead>
          <tbody class="docs-list"></tbody>
        </table>
      </div>
      <div class="docs-loading" role="status" hidden>Завантаження документів…</div>
      <div class="docs-empty" role="status" hidden><strong>Документи не знайдено</strong><span>Змініть запит, тип документа або тему.</span></div>
      <div class="docs-footer"><nav class="news-source-pagination docs-pagination" aria-label="Навігація сторінками"></nav></div>
    `;
    const render = (keepScroll = false) => {
      section.setAttribute('aria-busy', 'true');
      const filtered = sortDocs(
        docs.filter((doc) => matches(doc, state)),
        state.sort,
      );
      const totalPages = Math.max(1, Math.ceil(filtered.length / state.perPage));
      state.page = Math.min(state.page, totalPages);
      const start = (state.page - 1) * state.perPage;
      const shown = filtered.slice(start, start + state.perPage);
      section.querySelector('.docs-result-count').textContent = filtered.length
        ? `Показано ${start + 1}–${start + shown.length} з ${filtered.length} документів`
        : '0 документів';
      section.querySelector('.docs-list').innerHTML = shown.map(rowTemplate).join('');
      section.querySelector('.docs-empty').hidden = filtered.length !== 0;
      section.querySelector('.docs-table-surface').hidden = filtered.length === 0;

      renderRegistryPagination({
        container: section.querySelector('.docs-pagination'),
        currentPage: state.page,
        totalPages,
        onPageChange: (page) => {
          state.page = page;
          renderAll(true);
        },
      });
      section.setAttribute('aria-busy', 'false');
      if (keepScroll) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    section.render = render;
    return section;
  };

  const init = () => {
    if (
      !document.body.classList.contains('documents-page') ||
      document.body.classList.contains('documents-modernized')
    )
      return;
    const docs = collectDocuments();
    const main = document.querySelector('main#content') || document.querySelector('main');
    if (!main || !docs.length) return;

    const state = {
      category: '',
      topic: '',
      query: '',
      sort: 'default',
      page: 1,
      perPage: 24,
    };
    let renderAll = () => {};

    const layout = make('div', 'container content-layout faq-standard-layout inner site-layout');
    const content = make('div', 'docs-main site-content-column');
    const top = createTop(docs);
    const filters = createFilters(docs, state, () => renderAll());
    const results = createResults(docs, state, () => renderAll());

    renderAll = (keepScroll = false) => {
      filters.sync();
      results.render(keepScroll);
    };

    const intro = make(
      'section',
      'documents-directory-intro unified-info-block site-info-block primary-info-block',
    );
    const introHeader = document.createElement('page-section-header');
    introHeader.setAttribute('title', 'Знайдіть потрібний документ');
    introHeader.setAttribute('eyebrow', 'Матеріали вступної кампанії');
    introHeader.setAttribute('icon', 'fa-regular fa-file-lines');
    introHeader.setAttribute('heading-id', 'documents-directory-title');
    intro.append(introHeader);
    const introDescription = make('div', 'site-info-description');
    introDescription.innerHTML =
      '<p>Скористайтеся пошуком і фільтрами, щоб знайти правила, додатки, вартість навчання, вагові коефіцієнти та інші матеріали для вступника.</p>';
    intro.append(introDescription);

    const registryShell = make('section', 'docs-registry-shell');
    registryShell.append(filters, results);
    content.append(intro, registryShell);
    layout.append(document.createElement('applicant-sidebar'), content);
    const mainSection = make('section', 'faq-main-section site-page-main');
    mainSection.id = 'main';
    mainSection.append(layout);

    document.body.classList.add('documents-modernized', 'documents-registry-v2');
    main.replaceChildren(top, mainSection);
    renderAll();
  };

  ready(init);
})();
