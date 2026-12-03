(() => {
  const normalize = (value) => value.toLowerCase().trim();

  const updateEmptyState = (emptyState, query, visibleCount) => {
    if (!emptyState) return;
    emptyState.hidden = !(query.length > 0 && visibleCount === 0);
  };

  const initGeneratedSearch = () => {
    document.querySelectorAll('[data-filter-list]').forEach((list) => {
      const input = document.querySelector(`[data-filter-input="${list.dataset.filterList}"]`);
      const emptyState = document.querySelector(`[data-filter-empty="${list.dataset.filterList}"]`);
      if (!input) return;

      const items = Array.from(list.querySelectorAll('[data-filter-item]'));
      const directorySection = list.closest('[data-directory-root], .commission-clean-list-section');
      const visibleCounter = directorySection?.querySelector('[data-directory-visible]');
      const totalCounter = directorySection?.querySelector('[data-directory-total]');
      const updateDirectoryCount = (visibleCount) => {
        if (visibleCounter) visibleCounter.textContent = String(visibleCount);
        if (totalCounter) totalCounter.textContent = String(items.length);
      };
      updateDirectoryCount(items.length);

      input.addEventListener('input', () => {
        const query = normalize(input.value);
        let visibleCount = 0;
        items.forEach((item) => {
          const haystack = normalize(item.textContent || '');
          const matches = query.length === 0 || haystack.includes(query);
          item.hidden = !matches;
          if (matches) visibleCount += 1;
        });
        list.querySelectorAll('.meeting-year-section').forEach((section) => {
          const sectionItems = Array.from(section.querySelectorAll('[data-filter-item]'));
          if (!sectionItems.length) return;
          const hasVisibleItem = sectionItems.some((item) => !item.hidden);
          section.hidden = query.length > 0 && !hasVisibleItem;
        });
        updateDirectoryCount(visibleCount);
        updateEmptyState(emptyState, query, visibleCount);
      });
    });
  };

  const getLegacyEmptyState = (input, accordion) => {
    let emptyState =
      input.parentElement?.querySelector('.filter-empty') ||
      accordion.parentElement?.querySelector('.filter-empty');
    if (emptyState) return emptyState;

    emptyState = document.createElement('p');
    emptyState.className = 'filter-empty-state filter-empty';
    emptyState.hidden = true;
    emptyState.textContent = 'Нічого не знайдено. Спробуйте змінити запит.';
    accordion.insertAdjacentElement('afterend', emptyState);
    return emptyState;
  };

  const initLegacyAccordionSearch = () => {
    document.querySelectorAll('.for-accordion').forEach((input) => {
      const scope = input.closest('.article-content') || document;
      const accordion =
        input.parentElement?.querySelector('.accordion') || scope.querySelector('.accordion');
      if (!accordion) return;
      const emptyState = getLegacyEmptyState(input, accordion);

      if (!input.getAttribute('aria-label')) {
        input.setAttribute('aria-label', input.getAttribute('placeholder') || 'Пошук');
      }

      input.addEventListener('input', () => {
        const query = normalize(input.value);
        let visibleCount = 0;
        accordion
          .querySelectorAll('.accordion-item, .inner-accordion-item, .su-spoiler')
          .forEach((item) => {
            const haystack = normalize(item.textContent || '');
            const matches = query.length === 0 || haystack.includes(query);
            item.hidden = !matches;
            if (matches) visibleCount += 1;
          });
        if (input.closest('.program-search-panel')) {
          updateProgramSortCount(input.closest('.program-search-panel'), programItems(accordion));
        }
        updateEmptyState(emptyState, query, visibleCount);
      });
    });
  };

  const programItems = (accordion) =>
    Array.from(accordion.children).filter((item) => item.classList?.contains('accordion-item'));

  const programSortValue = (item, mode) => {
    if (mode === 'title') return item.dataset.programTitle || item.textContent || '';
    if (mode === 'degree') return item.dataset.programDegree || item.textContent || '';
    return item.dataset.programCode || item.textContent || '';
  };

  const updateProgramSortCount = (panel, items) => {
    const counter = panel?.querySelector('.program-sort-count');
    if (!counter) return;
    const visible = items.filter((item) => !item.hidden).length;
    counter.textContent = `${visible} з ${items.length} груп освітніх програм`;
  };

  const sortProgramAccordion = (select) => {
    const scope = select.closest('.article-content') || document;
    const accordion = scope.querySelector('.accordion');
    if (!accordion) return;
    const mode = select.value || 'code';
    const items = programItems(accordion);
    items
      .sort((a, b) => {
        const primary = programSortValue(a, mode).localeCompare(programSortValue(b, mode), 'uk', {
          numeric: true,
          sensitivity: 'base',
        });
        if (primary !== 0) return primary;
        return Number(a.dataset.programIndex || 0) - Number(b.dataset.programIndex || 0);
      })
      .forEach((item) => accordion.appendChild(item));
    updateProgramSortCount(select.closest('.program-search-panel'), items);
  };

  const initProgramSorting = () => {
    document.querySelectorAll('[data-program-sort]').forEach((select) => {
      sortProgramAccordion(select);
      select.addEventListener('change', () => sortProgramAccordion(select));
    });
  };

  const initProgramReferenceQuery = () => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get('program');
    if (!query) return;

    document.querySelectorAll('.program-search-panel input.for-accordion').forEach((input) => {
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const scope = input.closest('.article-content') || document;
      const accordion =
        input.parentElement?.querySelector('.accordion') || scope.querySelector('.accordion');
      if (!accordion) return;
      const firstVisible = programItems(accordion).find((item) => !item.hidden);
      if (!firstVisible) return;
      firstVisible.classList.add('is-reference-target');
      firstVisible.scrollIntoView({ block: 'start' });
    });
  };

  const formatCoefficientScore = (value) => {
    if (!Number.isFinite(value)) return '—';
    return value.toLocaleString('uk-UA', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    });
  };

  const formatWeightedResult = (value) => {
    if (!Number.isFinite(value)) return '0';
    const bounded = Math.min(200, Math.max(0, value));
    return bounded.toLocaleString('uk-UA', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    });
  };

  const initCoefficientCalculator = () => {
    const root = document.querySelector('[data-coefficient-calculator]');
    if (!root) return;
    const dataNode = document.getElementById('coefficient-data');
    const levelSelect = root.querySelector('[data-coefficient-level]');
    const programSelect = root.querySelector('[data-coefficient-program]');
    const fields = root.querySelector('[data-coefficient-fields]');
    const result = root.querySelector('[data-coefficient-result]');
    if (
      (!dataNode && !root.dataset.coefficientSource) ||
      !levelSelect ||
      !programSelect ||
      !fields ||
      !result
    )
      return;

    let data = {};
    const loadCoefficientData = () => {
      const source = root.dataset.coefficientSource || '';
      const parseInlineData = () => {
        if (!dataNode) return {};
        try {
          return JSON.parse(dataNode.textContent || '{}');
        } catch {
          return {};
        }
      };
      if (!source) return Promise.resolve(parseInlineData());
      return fetch(source)
        .then((response) => (response.ok ? response.json() : parseInlineData()))
        .catch(parseInlineData);
    };

    const programsForLevel = () =>
      Array.isArray(data[levelSelect.value]) ? data[levelSelect.value] : [];
    const selectedProgram = () => programsForLevel()[Number(programSelect.value || 0)] || null;
    const percentage = (value) => value.toLocaleString('uk-UA', { maximumFractionDigits: 1 });
    const examIcon = (label = '') => {
      const normalized = label.toLowerCase();
      if (normalized.includes('математ')) return 'fa-square-root-variable';
      if (normalized.includes('істор')) return 'fa-landmark';
      if (normalized.includes('мов') || normalized.includes('інозем')) return 'fa-language';
      if (normalized.includes('біолог')) return 'fa-leaf';
      if (normalized.includes('фізик')) return 'fa-atom';
      if (normalized.includes('хімі')) return 'fa-flask';
      if (normalized.includes('географ')) return 'fa-globe';
      if (normalized.includes('фахов')) return 'fa-graduation-cap';
      return 'fa-clipboard-check';
    };

    const renderPrograms = () => {
      programSelect.replaceChildren();
      const programs = programsForLevel();
      programs.forEach((program, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = [program.title, program.details].filter(Boolean).join(' — ');
        programSelect.appendChild(option);
      });
      programSelect.disabled = programs.length === 0;
    };

    const renderMeter = (score, rows, warnings) => {
      const safeScore = Number.isFinite(score) ? score : 0;
      const meterValue = Math.max(0, Math.min(100, safeScore / 2));
      const activeRows = rows
        .filter((row) => row.value > 0 && row.coefficient > 0)
        .sort((a, b) => b.share - a.share);

      result.replaceChildren();

      const header = document.createElement('div');
      header.className = 'coefficient-result-header';
      const heading = document.createElement('div');
      heading.className = 'coefficient-result-heading';
      const headingIcon = document.createElement('span');
      headingIcon.className = 'coefficient-result-icon';
      const headingIconInner = document.createElement('i');
      headingIconInner.className = 'fa-solid fa-arrow-trend-up';
      headingIconInner.setAttribute('aria-hidden', 'true');
      headingIcon.appendChild(headingIconInner);
      const label = document.createElement('span');
      label.className = 'result-label';
      label.textContent = 'Орієнтовний зважений бал';
      heading.append(headingIcon, label);
      header.append(heading);

      const scoreRow = document.createElement('div');
      scoreRow.className = 'coefficient-result-score';
      const scoreMain = document.createElement('div');
      scoreMain.className = 'coefficient-result-score-main';
      const value = document.createElement('strong');
      value.className = 'result-value';
      value.textContent = formatWeightedResult(Number.isFinite(score) ? score : 0);
      const max = document.createElement('span');
      max.className = 'result-max';
      max.textContent = 'із 200';
      scoreMain.append(value, max);
      scoreRow.append(scoreMain);

      const meter = document.createElement('div');
      meter.className = 'coefficient-meter';
      const meterMeta = document.createElement('div');
      meterMeta.className = 'coefficient-meter-meta';
      const meterLabelWrap = document.createElement('div');
      meterLabelWrap.className = 'coefficient-meter-label-wrap';
      const meterTitle = document.createElement('span');
      meterTitle.className = 'coefficient-meter-title';
      meterTitle.textContent = 'Від максимуму';
      const meterNote = document.createElement('small');
      meterNote.className = 'coefficient-meter-note';
      meterNote.textContent = 'Поточний результат відносно максимуму у 200 балів.';
      meterLabelWrap.append(meterTitle, meterNote);
      const meterValueText = document.createElement('strong');
      meterValueText.className = 'coefficient-meter-percent';
      meterValueText.textContent = `${percentage(meterValue)}%`;
      meterMeta.append(meterLabelWrap, meterValueText);
      const meterTrack = document.createElement('div');
      meterTrack.className = 'coefficient-meter-track';
      meterTrack.style.setProperty('--meter-fill', `${meterValue}%`);
      meterTrack.setAttribute('role', 'progressbar');
      meterTrack.setAttribute('aria-label', 'Поточний результат відносно максимуму');
      meterTrack.setAttribute('aria-valuemin', '0');
      meterTrack.setAttribute('aria-valuemax', '100');
      meterTrack.setAttribute('aria-valuenow', String(Math.round(meterValue * 10) / 10));
      const meterFill = document.createElement('span');
      meterFill.className = 'coefficient-meter-fill';
      meterTrack.appendChild(meterFill);
      meter.append(meterMeta, meterTrack);

      const breakdown = document.createElement('div');
      breakdown.className = 'coefficient-result-breakdown';
      const breakdownTitle = document.createElement('h3');
      breakdownTitle.textContent = 'Розподіл впливу предметів';
      breakdown.appendChild(breakdownTitle);

      const appendBreakdownRow = (nameText, shareValue) => {
        const item = document.createElement('div');
        item.className = 'coefficient-result-row';
        const rowTop = document.createElement('div');
        rowTop.className = 'coefficient-result-row-top';
        const name = document.createElement('span');
        name.textContent = nameText;
        const share = document.createElement('strong');
        share.textContent = `${percentage(shareValue)}%`;
        rowTop.append(name, share);
        const bar = document.createElement('div');
        bar.className = 'coefficient-result-row-bar';
        const fill = document.createElement('span');
        fill.style.width = `${Math.max(0, Math.min(100, shareValue))}%`;
        bar.appendChild(fill);
        item.append(rowTop, bar);
        breakdown.appendChild(item);
      };

      if (!activeRows.length) {
        const empty = document.createElement('div');
        empty.className = 'coefficient-result-empty';
        const emptyIcon = document.createElement('i');
        emptyIcon.className = 'fa-solid fa-chart-simple';
        emptyIcon.setAttribute('aria-hidden', 'true');
        const emptyText = document.createElement('span');
        emptyText.textContent = 'Введіть бали, щоб побачити внесок кожного предмета.';
        empty.append(emptyIcon, emptyText);
        breakdown.appendChild(empty);
      } else {
        activeRows.forEach((row) => appendBreakdownRow(row.label, row.share));
      }

      result.append(header, scoreRow, meter, breakdown);
      result
        .querySelectorAll(
          '.coefficient-result-info, [class*="result-info"], .fa-circle-info, .fa-info-circle, .fa-info',
        )
        .forEach((node) => node.remove());
      if (warnings.length) {
        const warning = document.createElement('div');
        warning.className = 'coefficient-threshold-alert';

        const warningIcon = document.createElement('span');
        warningIcon.className = 'coefficient-threshold-alert-icon';
        const warningIconInner = document.createElement('i');
        warningIconInner.className = 'fa-solid fa-triangle-exclamation';
        warningIconInner.setAttribute('aria-hidden', 'true');
        warningIcon.appendChild(warningIconInner);

        const warningContent = document.createElement('div');
        warningContent.className = 'coefficient-threshold-alert-content';
        const warningLabel = document.createElement('span');
        warningLabel.className = 'coefficient-threshold-alert-label';
        warningLabel.textContent = 'Мінімальний поріг не пройдено';
        const warningSubjects = document.createElement('strong');
        warningSubjects.className = 'coefficient-threshold-alert-subjects';
        warningSubjects.textContent = warnings.join(', ');
        warningContent.append(warningLabel, warningSubjects);

        warning.append(warningIcon, warningContent);
        result.appendChild(warning);
      }
    };

    const calculate = () => {
      const program = selectedProgram();
      if (!program) {
        result.innerHTML = '<span class="result-label">Дані не завантажені</span>';
        return;
      }
      let weighted = 0;
      let totalCoefficient = 0;
      const warnings = [];
      const rows = [];

      fields.querySelectorAll('input[data-coefficient-score]').forEach((input) => {
        const value = Number(input.value);
        const coefficient = Number(input.dataset.coefficient || 0);
        const minimum = Number(input.dataset.minimum || 0);
        const label = input.dataset.exam || '';
        const validValue = Number.isFinite(value) && value > 0 ? value : 0;
        if (validValue > 0 && Number.isFinite(coefficient) && coefficient > 0) {
          weighted += validValue * coefficient;
          totalCoefficient += coefficient;
          if (minimum > 0 && validValue < minimum) warnings.push(label);
        }
        const impact =
          validValue > 0 && coefficient > 0
            ? Math.max(0, Math.min(100, (validValue / 200) * coefficient * 100))
            : 0;
        rows.push({
          label,
          value: validValue,
          coefficient,
          share: 0,
          impact,
        });
      });

      rows.forEach((row) => {
        row.share =
          totalCoefficient > 0 && row.value > 0
            ? ((row.value * row.coefficient) / weighted) * 100
            : 0;
      });

      fields.querySelectorAll('.coefficient-score-field').forEach((row) => {
        const input = row.querySelector('input[data-coefficient-score]');
        const impactValueNode = row.querySelector('.coefficient-impact-value');
        const bars = row.querySelectorAll('.coefficient-impact-bar span');
        const match = rows.find((item) => item.label === (input?.dataset.exam || ''));
        const impactValue = match?.impact || 0;
        if (impactValueNode) impactValueNode.textContent = `${percentage(impactValue)}%`;

        bars.forEach((bar, index) => {
          const segmentSize = 100 / bars.length;
          const segmentStart = index * segmentSize;
          const segmentFill = Math.max(
            0,
            Math.min(100, ((impactValue - segmentStart) / segmentSize) * 100),
          );
          bar.style.setProperty('--dot-fill', `${segmentFill}%`);
          bar.classList.toggle('is-filled', segmentFill >= 99.5);
          bar.classList.toggle('is-partial', segmentFill > 0 && segmentFill < 99.5);
        });
      });

      const score = totalCoefficient > 0 ? weighted / totalCoefficient : Number.NaN;
      renderMeter(score, rows, warnings);
    };

    const renderFields = () => {
      fields.replaceChildren();
      const program = selectedProgram();
      if (!program || !Array.isArray(program.weights)) {
        calculate();
        return;
      }
      const head = document.createElement('div');
      head.className = 'coefficient-table-head';
      ['Предмет', 'Коефіцієнт<br>НМТ', 'Мінімум', 'Ваш<br>бал', 'Вплив'].forEach((text) => {
        const cell = document.createElement('span');
        cell.innerHTML = text;
        head.appendChild(cell);
      });
      fields.appendChild(head);
      program.weights.forEach((weight, index) => {
        const item = document.createElement('div');
        item.className = 'coefficient-score-field';
        const id = `coefficient-score-${index}`;

        const label = document.createElement('label');
        label.className = 'coefficient-exam-name coefficient-exam-inline';
        label.setAttribute('for', id);
        const icon = document.createElement('i');
        icon.className = `fa-solid ${examIcon(weight.exam || '')}`;
        icon.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span');
        name.textContent = weight.exam || 'Вступне випробування';
        label.append(icon, name);

                                                                                
        label.style.setProperty('display', 'flex', 'important');
        label.style.setProperty('flex-direction', 'row', 'important');
        label.style.setProperty('flex-wrap', 'nowrap', 'important');
        label.style.setProperty('align-items', 'center', 'important');
        label.style.setProperty('justify-content', 'flex-start', 'important');
        label.style.setProperty('gap', '8px', 'important');
        label.style.setProperty('white-space', 'nowrap', 'important');
        icon.style.setProperty('position', 'static', 'important');
        icon.style.setProperty('flex', '0 0 20px', 'important');
        icon.style.setProperty('width', '20px', 'important');
        icon.style.setProperty('height', '20px', 'important');
        name.style.setProperty('display', 'inline-block', 'important');
        name.style.setProperty('white-space', 'nowrap', 'important');
        name.style.setProperty('overflow', 'hidden', 'important');
        name.style.setProperty('text-overflow', 'ellipsis', 'important');

        const coefficient = document.createElement('small');
        coefficient.textContent = formatCoefficientScore(Number(weight.coefficient || 0));

        const minimum = document.createElement('span');
        minimum.className = 'coefficient-minimum';
        minimum.textContent = weight.min_score ? String(weight.min_score) : '—';

        const inputWrap = document.createElement('div');
        inputWrap.className = 'coefficient-input-wrap';
        const input = document.createElement('input');
        input.id = id;
        input.className = 'coefficient-score-input';
        input.type = 'number';
        input.min = '0';
        input.max = '200';
        input.step = '0.001';
        input.inputMode = 'decimal';
        input.placeholder = '0';
        input.setAttribute('aria-label', `Бал: ${weight.exam || 'вступне випробування'}`);
        input.dataset.coefficientScore = '';
        input.dataset.coefficient = String(weight.coefficient || 0);
        input.dataset.minimum = String(weight.min_score || '');
        input.dataset.exam = weight.exam || '';
        input.addEventListener('input', () => {
          const numeric = Number(input.value);
          if (Number.isFinite(numeric) && numeric > 200) input.value = '200';
          if (Number.isFinite(numeric) && numeric < 0) input.value = '0';
          calculate();
        });
        inputWrap.append(input);

        const impact = document.createElement('div');
        impact.className = 'coefficient-impact';
        impact.title = 'Вплив за введеним балом: бал × коефіцієнт відносно 200 балів.';
        impact.setAttribute('aria-label', impact.title);
        const impactBar = document.createElement('div');
        impactBar.className = 'coefficient-impact-bar';
        for (let i = 0; i < 8; i += 1) impactBar.appendChild(document.createElement('span'));
        const impactValue = document.createElement('strong');
        impactValue.className = 'coefficient-impact-value';
        impactValue.textContent = '0%';
        impact.append(impactBar, impactValue);

        item.append(label, coefficient, minimum, inputWrap, impact);
        fields.appendChild(item);
      });
      calculate();
    };

    levelSelect.addEventListener('change', () => {
      renderPrograms();
      renderFields();
    });
    programSelect.addEventListener('change', renderFields);
    loadCoefficientData().then((loaded) => {
      data = loaded || {};
      renderPrograms();
      renderFields();
    });
  };

  const stripFilterCounts = () => {
    const clean = (text) => (text || '').replace(/\s*\(\d+\)/g, '').trim();
    document.querySelectorAll('select option').forEach((option) => {
      const next = clean(option.textContent);
      if (next && next !== option.textContent) option.textContent = next;
    });
  };

  const initFilterCountCleaner = () => {
    stripFilterCounts();
    const observer = new MutationObserver(() => stripFilterCounts());
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  };

  const wrapTables = () => {
    document.querySelectorAll('.article-content table').forEach((table) => {
      if (table.parentElement?.classList.contains('table-wrap')) return;
      const wrapper = document.createElement('div');
      wrapper.className = 'table-wrap';
      table.parentNode?.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    initGeneratedSearch();
    initLegacyAccordionSearch();
    initProgramSorting();
    initProgramReferenceQuery();
    initCoefficientCalculator();
    wrapTables();
    initFilterCountCleaner();
  });
})();
