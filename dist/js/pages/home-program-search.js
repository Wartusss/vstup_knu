document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.knu-program-search');
  const input = document.getElementById('home-program-search');
  const results = document.getElementById('home-search-results');
  const clearButton = form?.querySelector('.knu-search-clear');

  if (!form || !input || !results) return;

  const source = form.dataset.programsSource || 'data/home-programs.json';
  const MAX_RESULTS = 8;
  let items = [];
  let currentMatches = [];
  let activeIndex = -1;

  const normalize = (value) =>
    String(value || '')
      .toLocaleLowerCase('uk-UA')
      .normalize('NFKD')
      .replace(/[’'`ʼ]/g, '')
      .replace(/[^a-zа-яіїєґ0-9]+/giu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const escapeHtml = (value) =>
    String(value || '').replace(
      /[&<>"']/g,
      (character) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#039;',
        })[character],
    );

  const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function highlight(value, query) {
    const text = String(value || '');
    const tokens = String(query || '')
      .trim()
      .split(/\s+/)
      .filter((token) => token.length > 1);
    if (!tokens.length) return escapeHtml(text);

    const pattern = tokens.map(escapeRegExp).join('|');
    if (!pattern) return escapeHtml(text);

    return text
      .split(new RegExp(`(${pattern})`, 'giu'))
      .map((part, index) => (index % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
      .join('');
  }

  function prepareItems(programs) {
    return (Array.isArray(programs) ? programs : []).map((item, index) => ({
      ...item,
      index,
      search: {
        title: normalize(item.title),
        code: normalize(item.code),
        group: normalize(item.group),
        degree: normalize(item.degree),
        faculty: normalize(item.faculty),
        variant: normalize(item.variant),
      },
    }));
  }

  function scoreItem(item, query) {
    const q = normalize(query);
    if (q.length < 2) return -1;

    const tokens = q.split(' ').filter(Boolean);
    const searchable = Object.values(item.search).join(' ');
    if (!tokens.every((token) => searchable.includes(token))) return -1;

    let score = 0;
    if (item.search.code === q) score += 260;
    if (item.search.title === q) score += 220;
    if (item.search.title.startsWith(q)) score += 150;
    else if (item.search.title.includes(q)) score += 105;
    if (item.search.group.startsWith(q)) score += 90;
    else if (item.search.group.includes(q)) score += 65;
    if (item.search.faculty.startsWith(q)) score += 75;
    else if (item.search.faculty.includes(q)) score += 55;
    if (item.search.degree === q) score += 45;

    tokens.forEach((token) => {
      if (item.search.title.startsWith(token)) score += 34;
      else if (item.search.title.includes(token)) score += 24;
      if (item.search.code.startsWith(token)) score += 30;
      if (item.search.group.includes(token)) score += 14;
      if (item.search.faculty.includes(token)) score += 10;
      if (item.search.degree.includes(token)) score += 7;
      if (item.search.variant.includes(token)) score += 3;
    });

    score -= item.index / 100000;
    return score;
  }

  function findMatches(query) {
    return items
      .map((item) => ({ item, score: scoreItem(item, query) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS)
      .map(({ item }) => item);
  }

  function normalizeInternalUrl(url) {
    const value = String(url || '').trim();
    if (!value) return '/study-programs/';
    if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
    return value
      .replace(/^\.\//, '/')
      .replace(/^(?:\.\.\/)+/, '/')
      .replace(/^study-programs\/index\.html(#.*)?$/i, '/study-programs/$1')
      .replace(/^\/study-programs\/index\.html(#.*)?$/i, '/study-programs/$1')
      .replace(/\/index\.html(#.*)?$/i, '/$1')
      .replace(/^index\.html(#.*)?$/i, '/$1');
  }

  function setExpanded(expanded) {
    results.classList.toggle('is-visible', expanded);
    input.setAttribute('aria-expanded', String(expanded));
    if (!expanded) {
      activeIndex = -1;
      input.removeAttribute('aria-activedescendant');
    }
  }

  function updateClearButton() {
    if (!clearButton) return;
    clearButton.hidden = !input.value;
  }

  function updateActiveResult(index) {
    const options = [...results.querySelectorAll('.knu-search-result')];
    if (!options.length) return;

    activeIndex = Math.max(0, Math.min(index, options.length - 1));
    options.forEach((option, optionIndex) => {
      const isActive = optionIndex === activeIndex;
      option.classList.toggle('is-active', isActive);
      option.setAttribute('aria-selected', String(isActive));
    });

    const activeOption = options[activeIndex];
    input.setAttribute('aria-activedescendant', activeOption.id);
    activeOption.scrollIntoView({ block: 'nearest' });
  }

  function render(query) {
    const normalizedQuery = normalize(query);
    activeIndex = -1;
    input.removeAttribute('aria-activedescendant');

    if (normalizedQuery.length < 2) {
      currentMatches = [];
      results.innerHTML = '';
      setExpanded(false);
      return currentMatches;
    }

    currentMatches = findMatches(query);

    if (!currentMatches.length) {
      results.innerHTML = `
        <div class="knu-search-empty">
          <span class="knu-search-empty-icon" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>
          <span><strong>Програму не знайдено</strong><small>Перевірте написання або спробуйте коротший запит.</small></span>
          <a class="knu-search-catalog-link is-primary" href="/study-programs/">Перейти до каталогу <i aria-hidden="true" class="fa-solid fa-arrow-right"></i></a>
        </div>`;
      setExpanded(true);
      return currentMatches;
    }

    const countLabel =
      currentMatches.length === 1
        ? '1 результат'
        : currentMatches.length < 5
          ? `${currentMatches.length} результати`
          : `${currentMatches.length} результатів`;
    results.innerHTML = `
      <div class="knu-search-results-head">
        <span><strong>Освітні програми</strong><small>${countLabel}</small></span>
        <a class="knu-search-catalog-link" href="/study-programs/">Весь каталог <i aria-hidden="true" class="fa-solid fa-arrow-right"></i></a>
      </div>
      <div class="knu-search-results-list">
        <div class="knu-search-table-body">
          ${currentMatches
            .map(
              (item, index) => `
            <a aria-selected="false" class="knu-search-result" href="${escapeHtml(normalizeInternalUrl(item.url))}" id="home-search-option-${index}" role="option">
              <span class="knu-search-result-code">${escapeHtml(item.code || 'ОП')}</span>
              <span class="knu-search-result-main">
                <strong>${highlight(item.title, query)}</strong>
                <small><span>${escapeHtml(item.degree || 'Освітня програма')}</span>${item.group ? `<span>${highlight(item.group, query)}</span>` : ''}</small>
              </span>
              <span class="knu-search-result-faculty">${highlight(item.faculty || 'Каталог освітніх програм', query)}</span>
              <span class="knu-search-result-action"><span>Відкрити</span><i aria-hidden="true" class="fa-solid fa-arrow-right knu-search-result-arrow"></i></span>
            </a>`,
            )
            .join('')}
        </div>
      </div>`;

    results.querySelectorAll('.knu-search-result').forEach((option, index) => {
      option.addEventListener('mouseenter', () => updateActiveResult(index));
    });

    setExpanded(true);
    return currentMatches;
  }

  input.addEventListener('input', () => {
    updateClearButton();
    render(input.value);
  });

  input.addEventListener('focus', () => render(input.value));

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setExpanded(false);
      input.select();
      return;
    }

    if (!currentMatches.length || !results.classList.contains('is-visible')) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateActiveResult(activeIndex < 0 ? 0 : activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateActiveResult(activeIndex < 0 ? currentMatches.length - 1 : activeIndex - 1);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      window.location.href = normalizeInternalUrl(currentMatches[activeIndex].url);
    }
  });

  clearButton?.addEventListener('click', () => {
    input.value = '';
    updateClearButton();
    render('');
    input.focus();
  });

  form.addEventListener('submit', (event) => {
    const query = input.value.trim();
    const matches = render(query);

    if (query.length < 2) {
      event.preventDefault();
      window.location.href = '/study-programs/';
      return;
    }

    if (matches.length) {
      event.preventDefault();
      window.location.href = normalizeInternalUrl(matches[0].url);
    }
  });

  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) setExpanded(false);
  });

  fetch(source)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((programs) => {
      items = prepareItems(programs);
      updateClearButton();
      if (input.value.trim()) render(input.value);
    })
    .catch(() => {
      items = [];
      updateClearButton();
    });
});
