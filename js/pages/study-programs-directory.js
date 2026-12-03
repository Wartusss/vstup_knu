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

  const basePath = () =>
    /\/study-programs\/y-\d+\//.test(window.location.pathname) ? '../../' : '../';
  const catalogYear = () =>
    clean(window.location.pathname.match(/\/study-programs\/y-(\d{4})\//)?.[1] || '2026');
  const linkAttrs = (href) =>
    /^(https?:|mailto:|tel:)/i.test(href || '') || /\.pdf($|[?#])/i.test(href || '')
      ? 'target="_blank" rel="noopener"'
      : '';

  const textFromLink = (link) => {
    if (!link) return '';
    const clone = link.cloneNode(true);
    clone.querySelectorAll('i, svg').forEach((node) => node.remove());
    return clean(clone.textContent);
  };

  const directTitle = (cell) => {
    if (!cell) return '';
    const explicit = cell.querySelector('.study-program-title');
    if (explicit) {
      const clone = explicit.cloneNode(true);
      clone.querySelectorAll('.study-program-title-mark, i, svg').forEach((node) => node.remove());
      const title = clean(clone.textContent);
      if (title) return title;
    }

    const textNodes = [];
    cell.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const textValue = clean(node.textContent || '');
        if (textValue) textNodes.push(textValue);
      }
    });
    if (textNodes.length) return textNodes.join(' ');

    const clone = cell.cloneNode(true);
    clone
      .querySelectorAll(
        'sub, ul, .program-variant-list, .program-status-row, .program-status-badge, .study-program-document-actions, .study-program-chipbar, .study-program-title-mark, .u-hidden, br, i, svg',
      )
      .forEach((node) => node.remove());
    return clean(clone.textContent);
  };

  const variantText = (row, cell) => {
    const list = Array.from(cell?.querySelectorAll('.program-variant-list li') || [])
      .map((item) => clean(item.textContent))
      .filter(Boolean);
    if (list.length) return list.join(' · ');
    return clean(
      row.getAttribute('data-variant-source') || cell?.querySelector('sub')?.textContent || '',
    );
  };

  const degreeOf = (row, group) => {
    const groupDegree = clean(group?.getAttribute('data-program-degree') || '');
    const local = clean(
      row.closest('.accordion-item-body-content')?.querySelector('h3')?.textContent || '',
    );
    const source = `${groupDegree} ${local} ${row.id || ''}`.toLocaleLowerCase('uk-UA');
    if (source.includes('магістр')) return 'Магістр';
    if (
      source.includes('аспірант') ||
      source.includes('доктор філософії') ||
      source.includes('phd')
    )
      return 'Доктор філософії / PhD';
    if (source.includes('доктор наук')) return 'Доктор наук';
    if (source.includes('бакалавр')) return 'Бакалавр';
    return groupDegree || local || 'Рівень уточнюється';
  };

  const formsOf = (variant) => {
    const value = lower(variant);
    const forms = [];
    if (value.includes('денна')) forms.push('Денна');
    if (value.includes('заочна')) forms.push('Заочна');
    if (value.includes('дистанційна') || value.includes('дистанц')) forms.push('Дистанційна');
    if (value.includes('вечірня')) forms.push('Вечірня');
    if (value.includes('дуальна')) forms.push('Дуальна');
    return forms.length ? Array.from(new Set(forms)) : ['Форма уточнюється'];
  };

  const durationOf = (variant) => {
    const match = clean(variant).match(/Термін\s+навчання\s*-\s*([^\.]+)/i);
    return clean(match?.[1] || '');
  };

  const fundingOf = (variant) => {
    const value = lower(variant);
    const nonBudget = value.includes('небюджетн');
    const budget = /(^|[^а-яіїєґ])бюджетн/iu.test(value);
    if (budget && nonBudget) return 'Бюджет / контракт';
    if (budget) return 'Бюджетна';
    if (nonBudget) return 'Небюджетна';
    return '';
  };

  const directionOf = (program) => {
    const source = lower(`${program.title} ${program.groupTitle} ${program.faculty}`);
    const map = [
      [
        'Право та публічне управління',
        ['право', 'юрид', 'публічн', 'врядування', 'національна безпека'],
      ],
      [
        'IT та комп’ютерні науки',
        ['комп', 'кібер', 'інформац', 'програм', 'систем', 'технолог', 'data', 'штучн'],
      ],
      ['Міжнародні відносини', ['міжнарод', 'дипломат', 'країнознав', 'переклад']],
      [
        'Економіка та бізнес',
        ['економ', 'менедж', 'маркет', 'фінанс', 'облік', 'підприємниц', 'бізнес'],
      ],
      ['Медицина та біологія', ['медицин', 'біолог', 'біохім', 'здоров', 'біотех', 'лаборатор']],
      ['Психологія та соціальні науки', ['психолог', 'соціолог', 'соціальн', 'політолог']],
      ['Природничі науки', ['хім', 'географ', 'геолог', 'еколог', 'математ', 'статистик', 'фізик']],
      [
        'Гуманітарні науки',
        ['філолог', 'істор', 'археолог', 'філософ', 'культур', 'літератур', 'мова'],
      ],
      ['Мистецтво та культура', ['мистец', 'дизайн', 'муз', 'театр', 'культур']],
    ];
    const found = map.find(([, keys]) => keys.some((key) => source.includes(key)));
    return found ? found[0] : 'Інші напрями';
  };

  const collectPrograms = () => {
    const groups = Array.from(
      document.querySelectorAll('.study-programs-page .accordion > .accordion-item'),
    );
    const items = [];

    groups.forEach((group, groupIndex) => {
      const groupTitle = clean(
        group.getAttribute('data-program-title') ||
          group.querySelector('.study-program-group-title')?.textContent ||
          'Освітня програма',
      );
      const code = clean(
        group.getAttribute('data-program-code') ||
          group.querySelector('.tag-cloud')?.textContent ||
          '',
      );

      group.querySelectorAll('tr.study-program').forEach((row, rowIndex) => {
        const mainCell = row.querySelector('td:first-child');
        const contactCell = row.querySelector('td:nth-child(2)');
        const facultyLink = Array.from(contactCell?.querySelectorAll('a[href]') || []).find(
          (link) =>
            !/^tel:/i.test(link.getAttribute('href') || '') &&
            !link.classList.contains('phone-link'),
        );
        const phoneLink = contactCell?.querySelector('a[href^="tel:"], .phone-link');
        const documentLink = mainCell?.querySelector('.study-program-document-link[href]');
        const variant = variantText(row, mainCell);
        const title = directTitle(mainCell) || groupTitle;
        const degree = degreeOf(row, group);
        const forms = formsOf(variant);
        const href =
          documentLink?.getAttribute('href') ||
          facultyLink?.getAttribute('href') ||
          (row.id ? `#${row.id}` : '#');
        const statusBadge = mainCell?.querySelector('.program-status-badge');
        const accredited =
          Boolean(statusBadge) || /акредитовано/i.test(mainCell?.textContent || row.id || '');
        const statusLabel = clean(
          statusBadge?.textContent || (accredited ? 'Акредитована' : 'Уточнюється'),
        );
        const faculty = clean(
          textFromLink(facultyLink) ||
            contactCell?.textContent ||
            'Навчальний підрозділ уточнюється',
        ).replace(/^Підрозділ\s*/i, '');
        const phone = clean(phoneLink?.textContent || '');

        const program = {
          id: row.id || `program-${groupIndex}-${rowIndex}`,
          title,
          groupTitle,
          code,
          degree,
          faculty,
          phone,
          href,
          variant,
          forms,
          formLabel: forms.join(', '),
          duration: durationOf(variant),
          funding: fundingOf(variant),
          accredited,
          statusLabel,
          hasDocument: Boolean(documentLink),
          index: items.length,
        };
        program.direction = directionOf(program);
        program.searchText = lower(
          `${program.title} ${program.groupTitle} ${program.code} ${program.degree} ${program.faculty} ${program.variant} ${program.direction}`,
        );
        items.push(program);
      });
    });

    return items;
  };

  const unique = (array) => Array.from(new Set(array.filter(Boolean)));
  const countBy = (programs, predicate) => programs.filter(predicate).length;
  const optionCount = (programs, key, value) =>
    countBy(programs, (program) => {
      if (key === 'forms') return program.forms.includes(value);
      if (key === 'accredited') return value === 'yes' ? program.accredited : !program.accredited;
      return program[key] === value;
    });

  const degreeOptions = (programs) => {
    const known = ['Бакалавр', 'Магістр', 'Доктор філософії / PhD', 'Доктор наук'];
    const primary = known
      .map((value) => [value, optionCount(programs, 'degree', value)])
      .filter(([, count]) => count > 0);
    const other = unique(programs.map((program) => program.degree))
      .filter((degree) => !known.includes(degree))
      .map((degree) => [degree, optionCount(programs, 'degree', degree)]);
    return [...primary, ...other];
  };

  const sortPrograms = (programs, sort) =>
    [...programs].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, 'uk') || a.index - b.index;
      if (sort === 'faculty')
        return a.faculty.localeCompare(b.faculty, 'uk') || a.title.localeCompare(b.title, 'uk');
      if (sort === 'code')
        return a.code.localeCompare(b.code, 'uk') || a.title.localeCompare(b.title, 'uk');
      if (sort === 'level')
        return a.degree.localeCompare(b.degree, 'uk') || a.title.localeCompare(b.title, 'uk');
      return a.index - b.index;
    });

  const clearAllFilters = (state) => {
    state.query = '';
    state.degrees.clear();
    state.forms.clear();
    state.faculty = '';
    state.accreditation.clear();
    state.page = 1;
  };

  const activeFilterItems = (state) => {
    const items = [];
    if (state.query) items.push({ type: 'query', label: `Пошук: ${state.query}` });
    state.degrees.forEach((value) => items.push({ type: 'degree', value, label: value }));
    state.forms.forEach((value) => items.push({ type: 'form', value, label: value }));
    if (state.faculty) items.push({ type: 'faculty', label: state.faculty });
    state.accreditation.forEach((value) =>
      items.push({
        type: 'accreditation',
        value,
        label: value === 'yes' ? 'Акредитована' : 'Без позначки акредитації',
      }),
    );
    return items;
  };

  const removeActiveFilter = (state, item) => {
    if (item.type === 'query') state.query = '';
    if (item.type === 'degree') state.degrees.delete(item.value);
    if (item.type === 'form') state.forms.delete(item.value);
    if (item.type === 'faculty') state.faculty = '';
    if (item.type === 'accreditation') state.accreditation.delete(item.value);
    state.page = 1;
  };

  const createTop = (programs) => {
    const top = make('section', 'page-hero site-page-hero admissions-top');
    top.id = 'top';
    top.innerHTML = `
      <div class="container faq-standard-shell site-hero-shell">
      <nav class="admissions-breadcrumb breadcrumb" aria-label="Хлібні крихти">
        <a href="${basePath()}index.html">Головна</a><span aria-hidden="true">/</span><span>Вступнику</span><span aria-hidden="true">/</span><strong>Освітні програми</strong>
      </nav>
      <div class="admissions-pagehead admissions-pagehead-service">
        <div class="admissions-title-block">
          <span class="admissions-kicker">Каталог вступника ${escapeHtml(catalogYear())}</span>
          <h1 id="modern-study-title">Освітні програми</h1>
          <p>Єдиний реєстр освітніх програм університету. Пошук працює за назвою програми, кодом спеціальності та підрозділом.</p>
        </div>
      </div>
      </div>
    `;
    return top;
  };


  const createFilters = (programs, state, notify) => {
    const panel = make(
      'section',
      'admissions-filterbar admissions-filterbar-compact admissions-filterbar-docstyle',
    );
    panel.setAttribute('aria-label', 'Фільтри освітніх програм');

    const formOptions = ['Денна', 'Заочна', 'Дистанційна', 'Вечірня', 'Дуальна']
      .map((value) => [value, optionCount(programs, 'forms', value)])
      .filter(([, count]) => count > 0);
    const accreditationOptions = [
      ['yes', 'Акредитована', optionCount(programs, 'accredited', 'yes')],
      ['no', 'Без позначки акредитації', optionCount(programs, 'accredited', 'no')],
    ].filter(([, , count]) => count > 0);
    const facultyOptions = unique(programs.map((program) => program.faculty)).sort((a, b) =>
      a.localeCompare(b, 'uk'),
    );

    const levelOptions = degreeOptions(programs);
    const queryId = 'catalog-program-search';
    panel.className = 'catalog-filter-panel';
    panel.innerHTML = `
      <div class="catalog-filter-grid">
        <label class="catalog-field catalog-search-field" for="${queryId}">
          <span class="catalog-field__label">Пошук у каталозі</span>
          <input id="${queryId}" type="search" autocomplete="off" placeholder="Назва програми, код, підрозділ" value="${safeAttr(state.query)}">
          <i class="catalog-search-field__icon fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Рівень освіти</span>
          <select aria-label="Рівень освіти" data-filter-select="degrees">
            <option value="">Усі програми</option>
            ${levelOptions.map(([value, count]) => `<option value="${safeAttr(value)}" ${state.degrees.has(value) ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('')}
          </select>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Форма здобуття</span>
          <select aria-label="Форма здобуття" data-filter-select="forms">
            <option value="">Усі форми</option>
            ${formOptions.map(([value, count]) => `<option value="${safeAttr(value)}" ${state.forms.has(value) ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('')}
          </select>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Акредитація</span>
          <select aria-label="Акредитація" data-filter-select="accreditation">
            <option value="">Усі статуси</option>
            ${accreditationOptions.map(([value, label, count]) => `<option value="${safeAttr(value)}" ${state.accreditation.has(value) ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}
          </select>
        </label>
        <label class="catalog-field catalog-select-field">
          <span class="catalog-field__label">Підрозділ</span>
          <select aria-label="Підрозділ" data-filter-select="faculty">
            <option value="">Усі підрозділи</option>
            ${facultyOptions.map((faculty) => `<option value="${safeAttr(faculty)}" ${state.faculty === faculty ? 'selected' : ''}>${escapeHtml(faculty)}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="catalog-reset" data-registry-reset><span>Скинути фільтри</span><i class="fa-solid fa-rotate-right" aria-hidden="true"></i></button>
      </div>
    `;

    panel.querySelector('input[type="search"]').addEventListener('input', (event) => {
      state.query = clean(event.currentTarget.value).toLocaleLowerCase('uk-UA');
      state.page = 1;
      notify();
    });

    panel
      .querySelector('select[data-filter-select="degrees"]')
      .addEventListener('change', (event) => {
        state.degrees.clear();
        if (event.currentTarget.value) state.degrees.add(event.currentTarget.value);
        state.page = 1;
        notify();
      });

    panel
      .querySelector('select[data-filter-select="forms"]')
      .addEventListener('change', (event) => {
        state.forms.clear();
        if (event.currentTarget.value) state.forms.add(event.currentTarget.value);
        state.page = 1;
        notify();
      });

    panel
      .querySelector('select[data-filter-select="accreditation"]')
      .addEventListener('change', (event) => {
        state.accreditation.clear();
        if (event.currentTarget.value) state.accreditation.add(event.currentTarget.value);
        state.page = 1;
        notify();
      });

    panel
      .querySelector('select[data-filter-select="faculty"]')
      .addEventListener('change', (event) => {
        state.faculty = event.currentTarget.value;
        state.page = 1;
        notify();
      });

    panel.querySelector('.catalog-reset').addEventListener('click', () => {
      clearAllFilters(state);
      notify();
    });

    panel.sync = () => {
      const search = panel.querySelector('input[type="search"]');
      const degreeSelect = panel.querySelector('select[data-filter-select="degrees"]');
      const formSelect = panel.querySelector('select[data-filter-select="forms"]');
      const accreditationSelect = panel.querySelector('select[data-filter-select="accreditation"]');
      const facultySelect = panel.querySelector('select[data-filter-select="faculty"]');
      const degreeValue = Array.from(state.degrees)[0] || '';
      const formValue = Array.from(state.forms)[0] || '';
      const accreditationValue = Array.from(state.accreditation)[0] || '';
      if (search && search.value !== state.query) search.value = state.query;
      if (degreeSelect && degreeSelect.value !== degreeValue) degreeSelect.value = degreeValue;
      if (formSelect && formSelect.value !== formValue) formSelect.value = formValue;
      if (accreditationSelect && accreditationSelect.value !== accreditationValue)
        accreditationSelect.value = accreditationValue;
      if (facultySelect && facultySelect.value !== state.faculty)
        facultySelect.value = state.faculty;
    };

    return panel;
  };

  const matches = (program, state) => {
    if (state.query && !program.searchText.includes(state.query)) return false;
    if (state.degrees.size && !state.degrees.has(program.degree)) return false;
    if (state.forms.size && !program.forms.some((form) => state.forms.has(form))) return false;
    if (state.faculty && program.faculty !== state.faculty) return false;
    if (state.accreditation.size) {
      const status = program.accredited ? 'yes' : 'no';
      if (!state.accreditation.has(status)) return false;
    }
    return true;
  };


  const rowTemplate = (program) => {
    const href = program.href || '#';
    const details = [program.formLabel, program.duration].filter(Boolean).join(' · ');
    const meta = [program.direction, program.funding].filter(Boolean).join(' · ');
    const specialtyCode = clean(program.code || '—');
    const status = program.accredited
      ? '<span class="registry-directory__status-dot is-positive"></span>Акредитована'
      : '<span class="registry-directory__status-dot"></span>Уточнюється';
    const secondaryStatus =
      program.statusLabel &&
      !program.accredited &&
      !['статус уточнюється', 'уточнюється'].includes(clean(program.statusLabel).toLowerCase())
        ? `<small>${escapeHtml(program.statusLabel)}</small>`
        : '';
    return `
      <tr class="registry-directory__row">
        <td class="registry-directory__code"><strong>${escapeHtml(specialtyCode)}</strong></td>
        <td class="registry-directory__program">
          <h3 class="registry-directory__title">${escapeHtml(program.title)}</h3>
          ${meta ? `<span class="registry-directory__meta">${escapeHtml(meta)}</span>` : ''}
        </td>
        <td class="registry-directory__organization">${escapeHtml(program.faculty)}</td>
        <td class="registry-directory__category"><strong>${escapeHtml(program.degree)}</strong><small>${escapeHtml(details || 'Умови уточнюються')}</small></td>
        <td class="registry-directory__status"><span class="registry-directory__status-label">${status}</span>${secondaryStatus}</td>
        <td class="registry-directory__action-cell"><a class="registry-directory__action" href="${safeAttr(href)}" ${linkAttrs(href)}><span>Детальніше</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></td>
      </tr>
    `;
  };

  const createResults = (programs, state, notify) => {
    const section = make('section', 'registry-directory__results');
    section.setAttribute('aria-live', 'polite');
    section.innerHTML = `
      <div class="registry-directory__toolbar">
        <strong class="registry-directory__count"></strong>
        <div class="registry-directory__sort">
          <label>Сортувати:<select aria-label="Сортування"><option value="default">За порядком у каталозі</option><option value="title">За назвою (А-Я)</option><option value="faculty">За підрозділом</option><option value="code">За кодом</option><option value="level">За рівнем освіти</option></select></label>
        </div>
      </div>
      <div class="registry-directory__active-filters" aria-live="polite"></div>
      <div class="registry-directory__table-scroll">
        <table class="registry-directory__table ui-table-standard">
          <caption class="visually-hidden">Перелік освітніх програм</caption>
          <colgroup><col class="registry-directory__col-code"><col class="registry-directory__col-program"><col class="registry-directory__col-organization"><col class="registry-directory__col-category"><col class="registry-directory__col-status"><col class="registry-directory__col-action"></colgroup>
          <thead><tr><th scope="col">Спец.</th><th scope="col">Програма</th><th scope="col">Підрозділ</th><th scope="col">Рівень</th><th scope="col">Статус</th><th scope="col">Дія</th></tr></thead>
          <tbody class="registry-directory__list"></tbody>
        </table>
      </div>
      <div class="registry-directory__empty" role="status" hidden><strong>За цими фільтрами програм не знайдено</strong><span>Змініть пошуковий запит, рівень освіти або форму здобуття.</span></div>
      <div class="registry-directory__footer"><nav class="news-source-pagination pagination" aria-label="Навігація сторінками"></nav></div>
    `;

    const renderActive = () => {
      const holder = section.querySelector('.registry-directory__active-filters');
      const items = activeFilterItems(state);
      holder.innerHTML = '';
      holder.hidden = items.length === 0;
      if (!items.length) return;
      const label = make('span', 'registry-directory__active-label', 'Застосовано:');
      holder.append(label);
      items.forEach((item) => {
        const button = make('button', 'registry-directory__filter-chip');
        button.type = 'button';
        button.innerHTML = `${escapeHtml(item.label)} <i class="fa-solid fa-xmark" aria-hidden="true"></i>`;
        button.addEventListener('click', () => {
          removeActiveFilter(state, item);
          notify();
        });
        holder.append(button);
      });
      const clear = make('button', 'registry-directory__clear-filters', 'Очистити все');
      clear.type = 'button';
      clear.addEventListener('click', () => {
        clearAllFilters(state);
        notify();
      });
      holder.append(clear);
    };

    const render = () => {
      const filtered = sortPrograms(
        programs.filter((program) => matches(program, state)),
        state.sort,
      );
      const pageCount = Math.max(1, Math.ceil(filtered.length / state.perPage));
      state.page = Math.min(state.page, pageCount);
      const start = (state.page - 1) * state.perPage;
      const shown = filtered.slice(start, start + state.perPage);
      const list = section.querySelector('.registry-directory__list');
      const table = section.querySelector('.registry-directory__table');
      const empty = section.querySelector('.registry-directory__empty');
      const count = section.querySelector('.registry-directory__count');
      const pagination = section.querySelector('.pagination');

      section.setAttribute('aria-busy', 'true');
      renderActive();
      count.textContent = filtered.length
        ? `Показано ${start + 1}–${start + shown.length} з ${filtered.length} програм`
        : '0 програм';
      list.innerHTML = shown.map((program) => rowTemplate(program)).join('');

      empty.hidden = filtered.length !== 0;
      table.hidden = filtered.length === 0;
      renderRegistryPagination({
        container: pagination,
        currentPage: state.page,
        totalPages: pageCount,
        onPageChange: (page) => {
          state.page = page;
          render();
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
      });
      section.setAttribute('aria-busy', 'false');
    };

    section.querySelector('select[aria-label="Сортування"]').addEventListener('change', (event) => {
      state.sort = event.currentTarget.value;
      state.page = 1;
      render();
    });

    section.render = render;
    return section;
  };

  const revealStudyPrograms = () =>
    document.documentElement.classList.remove('content-booting');

  const init = () => {
    if (
      !document.body.classList.contains('study-programs-page') ||
      document.body.classList.contains('study-programs-modernized')
    ) {
      revealStudyPrograms();
      return;
    }

    const programs = collectPrograms();
    const main = document.querySelector('main#content') || document.querySelector('main');
    if (!programs.length || !main) {
      revealStudyPrograms();
      return;
    }

    const state = {
      query: '',
      degrees: new Set(),
      forms: new Set(),
      faculty: '',
      accreditation: new Set(),
      sort: 'default',
      page: 1,
      perPage: 10,
    };

    let syncAll = () => {};
    const results = createResults(programs, state, () => syncAll());
    const filters = createFilters(programs, state, () => syncAll());

    syncAll = () => {
      filters.sync();
      results.render();
    };

    const mainSection = make('section', 'faq-main-section site-page-main');
    mainSection.id = 'main';
    const layout = make('div', 'container content-layout faq-standard-layout inner site-layout');
    const mainColumn = make('div', 'admissions-main site-content-column registry-directory-layout');
    const intro = make(
      'section',
      'study-program-directory-intro unified-info-block site-info-block primary-info-block',
    );
    const introHeader = document.createElement('page-section-header');
    introHeader.setAttribute('title', 'Оберіть освітню програму');
    introHeader.setAttribute('eyebrow', `Каталог вступника ${catalogYear()}`);
    introHeader.setAttribute('icon', 'fa-solid fa-graduation-cap');
    introHeader.setAttribute('heading-id', 'study-program-directory-title');
    intro.append(introHeader);
    const introDescription = make('div', 'site-info-description');
    introDescription.innerHTML =
      '<p>Скористайтеся пошуком і фільтрами, щоб знайти програму за назвою, кодом спеціальності, рівнем освіти, формою здобуття або навчальним підрозділом.</p>';
    intro.append(introDescription);

    const controls = make('section', 'admissions-catalog-controls faq-standard-controls registry-directory__controls');
    controls.setAttribute('aria-label', 'Панель навігації та фільтрів каталогу');
    controls.append(filters);
    const registryShell = make('section', 'registry-directory');
    registryShell.append(controls, results);
    mainColumn.append(intro, registryShell);
    layout.append(document.createElement('applicant-sidebar'), mainColumn);
    mainSection.append(layout);

    document.body.classList.add('study-programs-modernized');
    main.classList.add('study-admissions-catalog');
    main.replaceChildren(createTop(programs), mainSection);
    syncAll();
    requestAnimationFrame(revealStudyPrograms);
  };

  ready(init);
})();
