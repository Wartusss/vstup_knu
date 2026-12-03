(function () {
  const root = document.querySelector('[data-coefficient-directory]');
  if (!root) return;

  const source = root.getAttribute('data-source') || '../data/coefficient-data.json';
  const programsSource = root.getAttribute('data-programs-source') || '../data/home-programs.json';
  const rulesPdf =
    root.getAttribute('data-rules-pdf') || '../assets/document/649f1149daef_rules.pdf';
  const state = { items: [], filtered: [] };

  const $ = (selector, parent = root) => parent.querySelector(selector);
  const list = $('[data-coeff-list]');
  const search = $('[data-coeff-search]');
  const levelFilter = $('[data-coeff-level]');
  const unitFilter = $('[data-coeff-unit]');
  const examFilter = $('[data-coeff-exam]');
  const sortFilter = $('[data-coeff-sort]');
  const reset = $('[data-coeff-reset]');
  const count = $('[data-coeff-count]');
  const shownStat = $('[data-coeff-stat-shown]');
  const unitsStat = $('[data-coeff-stat-units]');
  const bachelorStat = $('[data-coeff-stat-bachelor]');
  const masterStat = $('[data-coeff-stat-master]');

  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[’ʼ`]/g, "'")
      .replace(/[^a-zа-яіїєґ0-9]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function ukPlural(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  function formatCoefficient(value) {
    if (value === '' || value == null || Number.isNaN(Number(value))) return '—';
    return Number(value).toFixed(2).replace('.', ',');
  }

  function shortExamName(name) {
    return String(name || '')
      .replace('Єдиний вступний іспит (тест загальної навчальної компетентності)', 'ЄВІ: ТЗНК')
      .replace('Єдиний вступний іспит (іноземна мова)', 'ЄВІ: іноземна мова')
      .replace(
        'Єдине фахове вступне випробування (один з предметних тестів на вибір вступника)',
        'ЄФВВ',
      )
      .replace(
        'Єдине фахове вступне випробування (предметний тест з педагогіки та психології)',
        'ЄФВВ: педагогіка та психологія',
      )
      .replace(
        'Єдине фахове вступне випробування (предметний тест з психології та соціології)',
        'ЄФВВ: психологія та соціологія',
      )
      .replace('Фаховий іспит в Університеті', 'Фаховий іспит')
      .replace('Творчий конкурс в Університеті', 'Творчий конкурс');
  }

  function getSpeciality(details) {
    const parts = String(details || '')
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean);
    return parts[0] || 'Інші освітні програми';
  }

  function getProgramCode(details) {
    const raw = String(details || '');
    const match = raw.match(/[A-ZА-ЯІЇЄҐ]?\d+(?:\.\d+)?/i);
    return match ? match[0].toUpperCase() : '';
  }

  function cleanText(value) {
    return String(value || '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:])/g, '$1')
      .replace(/([,(])\s+/g, '$1')
      .replace(/\s+([)])/g, '$1')
      .trim();
  }

  function startsWithLowercase(value) {
    const first = cleanText(value).charAt(0);
    return Boolean(
      first && first === first.toLocaleLowerCase('uk') && first !== first.toLocaleUpperCase('uk'),
    );
  }

  function startsWithCode(value) {
    return /^[A-ZА-ЯІЇЄҐ]{0,3}\d/i.test(cleanText(value));
  }

  function normalizeSlashParts(parts) {
    const merged = [];
    parts
      .map(cleanText)
      .filter(Boolean)
      .forEach((part) => {
        if (merged.length && startsWithLowercase(part)) {
          merged[merged.length - 1] = cleanText(`${merged[merged.length - 1]} ${part}`);
        } else {
          merged.push(part);
        }
      });
    return merged;
  }

  function normalizeProgramText(title, details) {
    let cleanTitle = cleanText(title);
    let parts = String(details || '')
      .split('/')
      .map(cleanText)
      .filter(Boolean);
    const titleContinuation = [];
    while (parts.length && !startsWithCode(parts[0])) {
      titleContinuation.push(parts.shift());
    }
    if (titleContinuation.length) {
      cleanTitle = cleanText(`${cleanTitle} ${titleContinuation.join(' ')}`);
    }
    parts = normalizeSlashParts(parts);
    return {
      title: cleanTitle || 'Освітня програма',
      details: parts.join(' / '),
    };
  }

  function createHomeMatcher(programs) {
    const prepared = programs.map((program) => ({
      program,
      title: normalize(program.title),
      group: normalize(program.group),
      code: normalize(program.code),
      degree: normalize(program.degree),
    }));
    return function match(item) {
      const title = normalize(item.title);
      const details = normalize(item.details);
      const level = normalize(item.level);
      let matches = prepared.filter(
        (entry) =>
          entry.title &&
          (entry.title === title || entry.title.includes(title) || title.includes(entry.title)),
      );
      if (matches.length > 1) {
        const levelMatches = matches.filter(
          (entry) => !entry.degree || entry.degree === level || entry.degree.includes(level),
        );
        if (levelMatches.length) matches = levelMatches;
      }
      if (!matches.length) {
        const detailCodes = new Set(
          (details.match(/[a-zа-яіїєґ]?\d+(?:\.\d+)?/gi) || []).map(normalize),
        );
        matches = prepared.filter((entry) => {
          const text = `${entry.code} ${entry.group}`;
          const homeCodes = new Set(
            (text.match(/[a-zа-яіїєґ]?\d+(?:\.\d+)?/gi) || []).map(normalize),
          );
          const hasCode = Array.from(detailCodes).some((code) => homeCodes.has(code));
          const hasTitleToken = title
            .split(' ')
            .some((token) => token.length > 3 && entry.title.includes(token));
          const levelOk = !entry.degree || entry.degree === level || entry.degree.includes(level);
          return hasCode && hasTitleToken && levelOk;
        });
      }
      return matches[0] ? matches[0].program : null;
    };
  }

  function enrichItems(coefficientData, homePrograms) {
    const matchHome = createHomeMatcher(homePrograms || []);
    const items = [];
    let order = 0;
    Object.keys(coefficientData || {}).forEach((key) => {
      (coefficientData[key] || []).forEach((entry) => {
        const home = matchHome(entry) || {};
        const weights = (entry.weights || []).map((weight) => ({
          exam: weight.exam || '',
          shortExam: shortExamName(weight.exam || ''),
          minScore: weight.min_score || '',
          coefficient:
            typeof weight.coefficient === 'number'
              ? weight.coefficient
              : Number(weight.coefficient || 0),
        }));
        const max = weights.reduce(
          (acc, weight) => (weight.coefficient > acc.coefficient ? weight : acc),
          weights[0] || { exam: '', shortExam: '', coefficient: 0 },
        );
        const top = weights
          .slice()
          .sort((a, b) => b.coefficient - a.coefficient)
          .slice(0, 3);
        const level = entry.level || (key === 'master' ? 'Магістр' : 'Бакалавр');
        items.push({
          id: `coeff-${order}`,
          order: order++,
          level,
          levelKey: normalize(level).includes('магі') ? 'master' : 'bachelor',
          title: normalizeProgramText(entry.title, entry.details).title,
          details: normalizeProgramText(entry.title, entry.details).details,
          rawTitle: entry.title || '',
          rawDetails: entry.details || '',
          speciality: getSpeciality(normalizeProgramText(entry.title, entry.details).details),
          code: getProgramCode(entry.details),
          page: entry.page || (normalize(level).includes('магі') ? 188 : 61),
          weights,
          max,
          top,
          faculty: home.faculty || 'Підрозділ не визначено в довіднику програм',
          group:
            home.group || getSpeciality(normalizeProgramText(entry.title, entry.details).details),
          url: home.url || '',
          haystack: normalize(
            [
              normalizeProgramText(entry.title, entry.details).title,
              normalizeProgramText(entry.title, entry.details).details,
              entry.title,
              entry.details,
              entry.level,
              home.faculty,
              home.group,
              home.code,
              weights.map((w) => `${w.exam} ${w.shortExam}`).join(' '),
            ].join(' '),
          ),
        });
      });
    });
    return items;
  }

  function fillSelect(select, values, allLabel) {
    if (!select) return;
    const current = select.value || 'all';
    select.innerHTML =
      `<option value="all">${escapeHtml(allLabel)}</option>` +
      values
        .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
        .join('');
    select.value = Array.from(select.options).some((option) => option.value === current)
      ? current
      : 'all';
  }

  function topLine(item) {
    if (!item.top.length)
      return 'Коефіцієнти для цієї програми потрібно уточнити у відповідному додатку до Правил прийому.';
    return item.top
      .map(
        (weight) =>
          `<strong>${escapeHtml(weight.shortExam)} ${formatCoefficient(weight.coefficient)}</strong>`,
      )
      .join(', ');
  }

  function renderProgram(item) {
    const components = item.weights
      .map(
        (weight) => `
      <div class="coeff-component">
        <span>${escapeHtml(weight.shortExam)}</span>
        <strong>${formatCoefficient(weight.coefficient)}</strong>
      </div>`,
      )
      .join('');
    const pdfUrl = `${rulesPdf}#page=${encodeURIComponent(item.page)}`;
    const programUrl = item.url
      ? `<a href="${escapeHtml(item.url)}"><i class="fa-solid fa-list-check" aria-hidden="true"></i>Освітня програма</a>`
      : '';
    return `
      <details class="coeff-program" data-id="${escapeHtml(item.id)}">
        <summary class="coeff-program-summary">
          <span class="coeff-program-toggle-mark" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>
          <span class="coeff-program-main">
            <span class="coeff-program-title">${escapeHtml(item.title)}</span>
            <span class="coeff-program-subtitle">${escapeHtml(item.details)}</span>
            <span class="coeff-program-tags">
              ${item.code ? `<span class="coeff-tag">${escapeHtml(item.code)}</span>` : ''}
              <span class="coeff-tag">${escapeHtml(item.level)}</span>
              <span class="coeff-tag">${item.weights.length} ${ukPlural(item.weights.length, 'складова', 'складові', 'складових')}</span>
            </span>
            <small class="coeff-program-hint">Клік по всьому рядку відкриває коефіцієнти</small>
          </span>
          <span class="coeff-program-insight"><span>Найбільші ваги:</span> ${topLine(item)}</span>
          <span class="coeff-max-card"><span>Максимальний вплив</span><strong>${escapeHtml(item.max.shortExam || '—')} ${formatCoefficient(item.max.coefficient)}</strong></span>
        </summary>
        <div class="coeff-program-body">
          <div class="coeff-components">${components}</div>
          <div class="coeff-program-actions">
            <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener"><i class="fa-regular fa-file-lines" aria-hidden="true"></i>Відкрити додаток, с. ${escapeHtml(item.page)}</a>
            ${programUrl}
          </div>
        </div>
      </details>`;
  }

  function groupBy(items, getter) {
    const map = new Map();
    items.forEach((item) => {
      const key = getter(item) || 'Інше';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return map;
  }

  function render() {
    const items = state.filtered;
    if (!items.length) {
      list.innerHTML =
        '<div class="coeff-directory-empty">Нічого не знайдено. Змініть запит, оберіть інший фільтр або скиньте параметри пошуку.</div>';
      return;
    }
    const query = normalize(search ? search.value : '');
    const levelValue = levelFilter ? levelFilter.value : 'all';
    const unitValue = unitFilter ? unitFilter.value : 'all';
    const examValue = examFilter ? examFilter.value : 'all';
    const expandHierarchy = Boolean(
      query || levelValue !== 'all' || unitValue !== 'all' || examValue !== 'all',
    );
    const groupOpen = expandHierarchy ? ' open' : '';
    const byFaculty = groupBy(items, (item) => item.faculty);
    const html = Array.from(byFaculty.entries())
      .map(([faculty, facultyItems]) => {
        const byLevel = groupBy(facultyItems, (item) => item.level);
        const levelsHtml = Array.from(byLevel.entries())
          .map(([level, levelItems]) => {
            const bySpeciality = groupBy(levelItems, (item) => item.speciality);
            const specialityHtml = Array.from(bySpeciality.entries())
              .map(
                ([speciality, specialityItems]) => `
          <details class="coeff-speciality"${groupOpen}>
            <summary class="coeff-speciality-summary">
              <span class="coeff-speciality-title"><span class="coeff-speciality-dot"></span>${escapeHtml(speciality)}</span>
              <span class="coeff-speciality-meta"><span class="coeff-badge">${specialityItems.length} ${ukPlural(specialityItems.length, 'програма', 'програми', 'програм')}</span><i class="fa-solid fa-chevron-down coeff-chevron" aria-hidden="true"></i></span>
            </summary>
            <div class="coeff-program-list">${specialityItems.map(renderProgram).join('')}</div>
          </details>`,
              )
              .join('');
            const levelKey =
              levelItems[0] && levelItems[0].levelKey === 'master' ? 'master' : 'bachelor';
            const levelIcon = levelKey === 'master' ? 'fa-user-graduate' : 'fa-graduation-cap';
            return `
          <details class="coeff-level"${groupOpen}>
            <summary class="coeff-level-summary">
              <span class="coeff-level-name"><span class="coeff-level-icon coeff-level-icon--${levelKey}" aria-hidden="true"><i class="fa-solid ${levelIcon}"></i></span><span class="coeff-level-label">${escapeHtml(level)}</span></span>
              <span class="coeff-level-meta"><span class="coeff-badge">${levelItems.length} ${ukPlural(levelItems.length, 'програма', 'програми', 'програм')}</span><i class="fa-solid fa-chevron-down coeff-chevron" aria-hidden="true"></i></span>
            </summary>
            ${specialityHtml}
          </details>`;
          })
          .join('');
        const specialityCount = new Set(facultyItems.map((item) => item.speciality)).size;
        return `
        <details class="coeff-unit"${groupOpen}>
          <summary class="coeff-unit-summary">
            <span class="coeff-unit-title">
              <span><strong>${escapeHtml(faculty)}</strong><span>${specialityCount} ${ukPlural(specialityCount, 'група спеціальностей', 'групи спеціальностей', 'груп спеціальностей')}</span></span>
            </span>
            <span class="coeff-unit-meta"><span class="coeff-badge">${facultyItems.length} ${ukPlural(facultyItems.length, 'програма', 'програми', 'програм')}</span><i class="fa-solid fa-chevron-down coeff-chevron" aria-hidden="true"></i></span>
          </summary>
          ${levelsHtml}
        </details>`;
      })
      .join('');
    list.innerHTML = html;
  }

  function applyFilters() {
    const query = normalize(search ? search.value : '');
    const levelValue = levelFilter ? levelFilter.value : 'all';
    const unitValue = unitFilter ? unitFilter.value : 'all';
    const examValue = examFilter ? examFilter.value : 'all';
    let filtered = state.items.filter((item) => {
      const matchesQuery = !query || item.haystack.includes(query);
      const matchesLevel = levelValue === 'all' || item.levelKey === levelValue;
      const matchesUnit = unitValue === 'all' || item.faculty === unitValue;
      const matchesExam =
        examValue === 'all' ||
        item.weights.some((weight) => weight.shortExam === examValue || weight.exam === examValue);
      return matchesQuery && matchesLevel && matchesUnit && matchesExam;
    });
    const sortValue = sortFilter ? sortFilter.value : 'catalog';
    filtered = filtered.slice().sort((a, b) => {
      if (sortValue === 'title') return a.title.localeCompare(b.title, 'uk') || a.order - b.order;
      if (sortValue === 'coefficient')
        return b.max.coefficient - a.max.coefficient || a.title.localeCompare(b.title, 'uk');
      if (sortValue === 'faculty')
        return (
          a.faculty.localeCompare(b.faculty, 'uk') ||
          a.level.localeCompare(b.level, 'uk') ||
          a.speciality.localeCompare(b.speciality, 'uk') ||
          a.order - b.order
        );
      return a.order - b.order;
    });
    state.filtered = filtered;
    updateCounts();
    render();
  }

  function updateCounts() {
    const total = state.items.length;
    const shown = state.filtered.length;
    const units = new Set(state.filtered.map((item) => item.faculty)).size;
    const bachelor = state.filtered.filter((item) => item.levelKey === 'bachelor').length;
    const master = state.filtered.filter((item) => item.levelKey === 'master').length;
    if (count)
      count.textContent = `Показано ${shown} з ${total} ${ukPlural(total, 'програми', 'програм', 'програм')}`;
    if (shownStat) shownStat.textContent = shown;
    if (unitsStat) unitsStat.textContent = units;
    if (bachelorStat) bachelorStat.textContent = bachelor;
    if (masterStat) masterStat.textContent = master;
  }

  function initFilters() {
    const units = Array.from(new Set(state.items.map((item) => item.faculty))).sort((a, b) =>
      a.localeCompare(b, 'uk'),
    );
    const exams = Array.from(
      new Set(state.items.flatMap((item) => item.weights.map((weight) => weight.shortExam))),
    )
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'uk'));
    fillSelect(unitFilter, units, 'Усі підрозділи');
    fillSelect(examFilter, exams, 'Усі складові');
    [search, levelFilter, unitFilter, examFilter, sortFilter].forEach((element) => {
      if (!element) return;
      element.addEventListener(element.tagName === 'INPUT' ? 'input' : 'change', applyFilters);
    });
    if (reset) {
      reset.addEventListener('click', () => {
        if (search) search.value = '';
        if (levelFilter) levelFilter.value = 'all';
        if (unitFilter) unitFilter.value = 'all';
        if (examFilter) examFilter.value = 'all';
        if (sortFilter) sortFilter.value = 'faculty';
        applyFilters();
      });
    }
  }

  async function boot() {
    try {
      list.innerHTML =
        '<div class="coeff-directory-loading">Завантажуємо повний довідник коефіцієнтів…</div>';
      const [coefficientResponse, programsResponse] = await Promise.all([
        fetch(source),
        fetch(programsSource),
      ]);
      if (!coefficientResponse.ok) throw new Error('Не вдалося завантажити coefficient-data.json');
      const coefficientData = await coefficientResponse.json();
      const homePrograms = programsResponse.ok ? await programsResponse.json() : [];
      state.items = enrichItems(coefficientData, Array.isArray(homePrograms) ? homePrograms : []);
      state.filtered = state.items.slice();
      initFilters();
      applyFilters();
    } catch (error) {
      list.innerHTML = `<div class="coeff-directory-error">Не вдалося завантажити довідник. Перевірте наявність файлів <strong>data/coefficient-data.json</strong> і <strong>data/home-programs.json</strong>.</div>`;
      console.error(error);
    }
  }

  boot();
})();
