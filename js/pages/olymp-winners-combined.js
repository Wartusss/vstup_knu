import { cleanText as clean, lowerText as lower, onReady as ready } from '../modules/page-utils.js';

(() => {
  'use strict';
  const plural = (count, one, few, many) => {
    const n = Math.abs(Number(count)) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  };
  const ensureIndicator = (wrap, selector, name) => {
    if (!wrap) return null;
    let indicator = wrap.querySelector(`[data-oly-indicator="${name}"]`);
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = `olyw-tab-indicator olyw-${name}-indicator`;
      indicator.setAttribute('data-oly-indicator', name);
      indicator.setAttribute('aria-hidden', 'true');
      wrap.appendChild(indicator);
    }
    const update = () => {
      const active = wrap.querySelector(`${selector}.is-active`);
      if (!active) return;
      const wr = wrap.getBoundingClientRect();
      const ar = active.getBoundingClientRect();
      indicator.style.setProperty('--x', `${ar.left - wr.left}px`);
      indicator.style.setProperty('--w', `${ar.width}px`);
      indicator.style.opacity = '1';
    };
    requestAnimationFrame(update);
    window.addEventListener('resize', update, { passive: true });
    return update;
  };
  const setActiveSubject = (panel, subject) => {
    panel.querySelectorAll('.oly2-tab').forEach((tab) => {
      const active = (tab.getAttribute('data-filter-subject') || '') === subject;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  };
  const setupAccordion = (panel) => {
    panel.querySelectorAll('.oly2-winner-head').forEach((head) => {
      const section = head.closest('.oly2-winner-subject');
      const body = section?.querySelector('.oly2-table-wrap');
      if (!section || !body) return;
      const setOpen = (open) => {
        section.classList.toggle('is-open', open);
        body.hidden = !open;
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      setOpen(false);
      const toggle = () => setOpen(!section.classList.contains('is-open'));
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggle();
        }
      });
    });
  };
  const setupPanel = (panel) => {
    const search = panel.querySelector('[data-oly-search]');
    const select = panel.querySelector('[data-oly-select]');
    const sort = panel.querySelector('[data-oly-sort]');
    const reset = panel.querySelector('[data-oly-reset]');
    const expandButtons = Array.from(panel.querySelectorAll('[data-oly-expand]'));
    const summary = panel.querySelector('[data-oly-summary]');
    const empty = panel.querySelector('[data-oly-empty]');
    const sections = Array.from(panel.querySelectorAll('[data-oly-subject]'));
    const total = sections.reduce(
      (sum, section) => sum + section.querySelectorAll('[data-oly-row]').length,
      0,
    );
    const state = { subject: '', query: '', sort: 'default' };
    const setSectionOpen = (section, open) => {
      const head = section?.querySelector('.oly2-winner-head');
      const body = section?.querySelector('.oly2-table-wrap');
      if (!section || !head || !body) return;
      section.classList.toggle('is-open', open);
      body.hidden = !open;
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    const updateTabIndicator = ensureIndicator(
      panel.querySelector('.olyw-subject-tabs'),
      '.oly2-tab',
      'subject',
    );
    const updateTabCounts = () => {
      panel.querySelectorAll('.oly2-tab').forEach((tab) => {
        const subject = tab.getAttribute('data-filter-subject') || '';
        const count = subject
          ? sections
              .find((section) => section.getAttribute('data-subject') === subject)
              ?.querySelectorAll('[data-oly-row]').length || 0
          : total;
        const badge = tab.querySelector('b');
        if (badge) badge.textContent = count;
      });
    };
    const applySort = () => {
      sections.forEach((section) => {
        const tbody = section.querySelector('tbody');
        if (!tbody) return;
        const rows = Array.from(tbody.querySelectorAll('[data-oly-row]'));
        if (state.sort === 'default') {
          rows.sort(
            (a, b) =>
              Number(a.querySelector('.oly2-row-no')?.textContent || 0) -
              Number(b.querySelector('.oly2-row-no')?.textContent || 0),
          );
        } else {
          const idx = state.sort === 'school' ? 2 : 1;
          rows.sort((a, b) =>
            clean((a.children[idx] || a.children[1] || a).textContent).localeCompare(
              clean((b.children[idx] || b.children[1] || b).textContent),
              'uk',
            ),
          );
        }
        rows.forEach((row) => tbody.appendChild(row));
      });
    };
    const render = () => {
      applySort();
      let shown = 0;
      sections.forEach((section) => {
        const subject = section.getAttribute('data-subject') || '';
        const rows = Array.from(section.querySelectorAll('[data-oly-row]'));
        let subjectShown = 0;
        rows.forEach((row) => {
          const text = row.getAttribute('data-search') || lower(`${subject} ${row.textContent}`);
          const visible =
            (!state.subject || subject === state.subject) &&
            (!state.query || text.includes(state.query));
          row.hidden = !visible;
          if (visible) subjectShown += 1;
        });
        section.hidden = subjectShown === 0;
        if (state.query && subjectShown > 0) setSectionOpen(section, true);
        const count = section.querySelector('[data-subject-count]');
        if (count)
          count.textContent = `${subjectShown} ${plural(subjectShown, 'переможець', 'переможці', 'переможців')}`;
        shown += subjectShown;
      });
      if (summary)
        summary.textContent = `Показано ${shown} з ${total} ${plural(total, 'переможця', 'переможців', 'переможців')}`;
      if (empty) empty.hidden = shown !== 0;
      if (select) select.value = state.subject;
      if (sort) sort.value = state.sort;
      setActiveSubject(panel, state.subject);
      requestAnimationFrame(() => updateTabIndicator?.());
    };
    panel.querySelectorAll('.oly2-tab').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.subject = tab.getAttribute('data-filter-subject') || '';
        render();
      }),
    );
    search?.addEventListener('input', (event) => {
      state.query = lower(event.currentTarget.value);
      render();
    });
    select?.addEventListener('change', (event) => {
      state.subject = event.currentTarget.value;
      render();
    });
    sort?.addEventListener('change', (event) => {
      state.sort = event.currentTarget.value || 'default';
      render();
    });
    expandButtons.forEach((button) =>
      button.addEventListener('click', () => {
        const mode = button.getAttribute('data-oly-expand');
        sections
          .filter((section) => !section.hidden)
          .forEach((section) => setSectionOpen(section, mode === 'all'));
      }),
    );
    reset?.addEventListener('click', () => {
      state.subject = '';
      state.query = '';
      state.sort = 'default';
      if (search) search.value = '';
      if (select) select.value = '';
      if (sort) sort.value = 'default';
      render();
    });
    updateTabCounts();
    setupAccordion(panel);
    render();
  };
  const setupCombined = () => {
    const root = document.querySelector('[data-oly-winners-combined]');
    if (!root) return;
    const buttons = Array.from(root.querySelectorAll('[data-oly-stage-toggle]'));
    const panels = Array.from(root.querySelectorAll('[data-oly-stage-panel]'));
    const stageSelects = Array.from(root.querySelectorAll('[data-oly-stage-select]'));
    const updateStageIndicator = ensureIndicator(
      root.querySelector('.olyw-stage-switch'),
      '[data-oly-stage-toggle]',
      'stage',
    );
    const activate = (stage, updateHash = true) => {
      buttons.forEach((button) => {
        const active = button.getAttribute('data-oly-stage-toggle') === stage;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      panels.forEach((panel) => {
        const active = panel.getAttribute('data-oly-stage-panel') === stage;
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      });
      stageSelects.forEach((select) => {
        select.value = stage;
      });
      requestAnimationFrame(() => updateStageIndicator?.());
      if (updateHash) history.replaceState(null, '', stage === 'first' ? '#first-tour' : '#final');
    };
    buttons.forEach((button) =>
      button.addEventListener('click', () =>
        activate(button.getAttribute('data-oly-stage-toggle') || 'final'),
      ),
    );
    stageSelects.forEach((select) =>
      select.addEventListener('change', (event) => activate(event.currentTarget.value || 'final')),
    );
    panels.forEach(setupPanel);
    const start =
      location.hash === '#first-tour' || root.getAttribute('data-default-stage') === 'first'
        ? 'first'
        : 'final';
    activate(start, false);
  };
  ready(setupCombined);
})();
