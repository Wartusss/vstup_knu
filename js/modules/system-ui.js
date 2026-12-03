import { createPageSectionHeader } from '../components/site-chrome.js';
import { cleanText } from './page-utils.js';

   
                                           
  
                                                                           
                                                                              
                                              
   
(() => {
  'use strict';

  const PAGINATION_SELECTOR = [
    '.pagination',
    '.docs-pagination',
    '.documents-pagination',
    '.program-pagination',
    '.sc-pagination',
    '.meeting-source-pagination',
    '.news-source-pagination',
    '.generated-pagination-controls',
    '[class*="pagination"] nav',
  ].join(',');

  const FILTER_PANEL_SELECTORS = [
    '.catalog-filter-panel',
    '.faq-filterbar',
    '.docs-filterbar',
    '.document-search-tools',
    '.meeting-filter-panel',
    '.program-search-panel',
    '.site-search-form',
    '.sc-filter-panel',
    '.coeff-directory-toolbar',
    '.admissions-filterbar',
    '.filterbar-grid',
    '.od-filter-card',
    '.news-filter-panel',
    '.oly2-filter-row',
    '.rz-registry-tools',
    '.commission-control-panel',
    '.directory-inline-search',
  ].join(',');


  const panelTitle = (panel) => {
    if (panel.matches('.catalog-filter-panel')) {
      if (document.body.classList.contains('documents-page')) return 'Пошук документів';
      if (document.body.classList.contains('study-programs-page')) return 'Пошук освітніх програм';
    }
    if (panel.matches('.document-search-tools')) return 'Пошук документів';
    if (panel.matches('.faq-filterbar')) return 'Пошук відповідей';
    if (panel.matches('.meeting-filter-panel')) return 'Пошук матеріалів';
    if (panel.matches('.program-search-panel, .admissions-filterbar'))
      return 'Пошук освітніх програм';
    if (panel.matches('.site-search-form')) return 'Пошук на сайті';
    if (panel.matches('.sc-filter-panel')) return 'Пошук категорій';
    if (panel.matches('.coeff-directory-toolbar')) return 'Пошук коефіцієнтів';
    if (panel.matches('.od-filter-card')) return 'Пошук подій';
    if (panel.matches('.news-filter-panel')) return 'Пошук новин';
    if (panel.matches('.oly2-filter-row')) return 'Пошук переможців';
    if (panel.matches('.commission-control-panel, .directory-inline-search'))
      return 'Пошук контактів';
    if (panel.matches('.rz-registry-tools')) {
      if (document.body.classList.contains('rules-page')) return 'Пошук траєкторій вступу';
      if (document.body.classList.contains('route-olymp-winners-page')) return 'Пошук переможців';
      return 'Пошук у каталозі';
    }

    const explicitLabel = Array.from(panel.querySelectorAll('label, [class*="label"]')).find(
      (node) => /пошук/i.test(cleanText(node.textContent)),
    );
    return cleanText(explicitLabel?.textContent).replace(/[:：].*$/, '') || 'Пошук і фільтри';
  };

  const ensurePanelHeading = (panel) => {
    if (panel.querySelector(':scope > .ui-filter-heading')) return;
    const existing = Array.from(panel.children).find(
      (child) => child.matches('h2, h3') || child.querySelector(':scope > h2, :scope > h3'),
    );
    if (existing) {
      existing.classList.add('ui-filter-heading');
      return;
    }
    const heading = document.createElement('div');
    heading.className = 'ui-filter-heading';
    const title = document.createElement('h2');
    title.textContent = panelTitle(panel);
    heading.append(title);
    panel.prepend(heading);
  };

  const ensureSearchIcon = (holder) => {
    if (!holder || holder.querySelector('.fa-magnifying-glass')) return;
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-magnifying-glass ui-search-icon';
    icon.setAttribute('aria-hidden', 'true');
    holder.append(icon);
  };

  const labelCaption = (label, field) => {
    if (!label) return null;
    const direct = Array.from(label.children).find(
      (child) => child !== field && !child.contains(field) && cleanText(child.textContent),
    );
    if (direct) return direct;
    return Array.from(label.querySelectorAll('span, b, strong')).find(
      (child) => !child.contains(field) && cleanText(child.textContent),
    );
  };

  const normalizeReset = (button) => {
    if (!(button instanceof HTMLElement)) return;

    button.classList.add('ui-reset');
    let icon = button.querySelector('.fa-rotate-right, .fa-arrows-rotate');

    if (!icon) {
      icon = document.createElement('i');
      icon.className = 'fa-solid fa-rotate-right';
      icon.setAttribute('aria-hidden', 'true');
      button.prepend(icon);
      return;
    }

                                                                                   
                                                                                  
                                                                              
    if (button.firstElementChild !== icon) button.insertBefore(icon, button.firstChild);
  };

  const normalizeFilters = (root = document) => {
    root.querySelectorAll?.(FILTER_PANEL_SELECTORS).forEach((panel) => {
      if (panel.closest('.site-header')) return;
      panel.classList.add('ui-filter-panel');
      ensurePanelHeading(panel);

      const nestedGrid = panel.querySelector(
        ':scope > .catalog-filter-grid, :scope > .news-filter-grid, :scope > .sc-filter-row, :scope > .filterbar-grid',
      );
      if (nestedGrid) nestedGrid.classList.add('ui-filter-grid');
      else panel.classList.add('ui-filter-panel--direct');

      panel.querySelectorAll('input:not([type="hidden"]), select').forEach((field) => {
        if (field.closest('.ui-pagination-jump')) return;
        const associatedLabel = field.id
          ? panel.querySelector(`label[for="${CSS.escape(field.id)}"]`)
          : null;
        let label = field.closest('label') || associatedLabel;
        let directFieldWrapper = null;

        if (label && panel.contains(label)) {
          if (!label.contains(field) && field.parentElement === panel) {
            directFieldWrapper = document.createElement('div');
            directFieldWrapper.className = 'ui-field';
            label.before(directFieldWrapper);
            directFieldWrapper.append(label, field);
          } else {
            label.classList.add('ui-field');
          }

          const caption = labelCaption(label, field) || label;
          if (caption) caption.classList.add('ui-field-label');
        }

        field.classList.add('ui-input');
        if (!field.getAttribute('aria-label') && !field.getAttribute('aria-labelledby')) {
          const hasAccessibleLabel = Boolean(
            field.closest('label') ||
              (field.id && panel.querySelector(`label[for="${CSS.escape(field.id)}"]`)),
          );
          if (!hasAccessibleLabel) {
            field.setAttribute(
              'aria-label',
              field.matches('input[type="search"]') ? panelTitle(panel) : 'Параметр фільтра',
            );
          }
        }
        if (field.matches('select')) field.classList.add('ui-select');
        if (field.matches('input[type="search"]')) {
          field.classList.add('ui-search-input');
          if (field.dataset.uiSearchReady !== 'true') {
            field.addEventListener('search', () => {
              field.dispatchEvent(new Event('input', { bubbles: true }));
            });
            field.dataset.uiSearchReady = 'true';
          }
          const holder =
            directFieldWrapper ||
            (field.parentElement && field.parentElement !== panel ? field.parentElement : label);
          if (holder) {
            holder.classList.add('ui-control', 'ui-search-control');
            ensureSearchIcon(holder);
          }
        } else {
          const holder =
            directFieldWrapper ||
            (field.parentElement && field.parentElement !== label ? field.parentElement : label);
          if (holder) holder.classList.add('ui-control');
        }
      });

      panel
        .querySelectorAll(
          [
            '[data-registry-reset]',
            '[data-faq-reset]',
            '[data-doc-reset]',
            '[data-reset]',
            '.faq-reset',
            '.docs-reset',
            '.catalog-reset',
            '.filter-reset',
            '.meeting-reset',
            '.commission-reset',
            '.news-reset',
            '.sc-reset',
            '.sc-reset-btn',
            '.coeff-directory-reset',
            '.oly2-reset',
            '.active-filter-clear',
            '[class*="reset-filter"]',
          ].join(','),
        )
        .forEach(normalizeReset);

      const controls = new Set();
      panel.querySelectorAll('input:not([type="hidden"]), select').forEach((field) => {
        controls.add(field.closest('label, .ui-control, .field, .form-field') || field);
      });
      const controlCount = Math.max(1, controls.size || 1);
      panel.style.setProperty('--ui-filter-cols', String(Math.min(5, controlCount)));
      panel.classList.toggle('ui-filter-panel--single', controlCount === 1);
      panel.classList.toggle('ui-filter-panel--search', panel.matches('.site-search-form'));
    });

    root
      .querySelectorAll?.(
        [
          '[data-registry-reset]',
          '[data-faq-reset]',
          '[data-doc-reset]',
          '[data-reset]',
          '.faq-reset',
          '.docs-reset',
          '.catalog-reset',
          '.filter-reset',
          '.meeting-reset',
          '.commission-reset',
          '.news-reset',
          '.sc-reset',
          '.sc-reset-btn',
          '.coeff-directory-reset',
          '.oly2-reset',
        ].join(','),
      )
      .forEach(normalizeReset);
  };

  const wrapTable = (table) => {
    const surface = table.closest(
      '.ui-table-surface, .ui-table-shell, .registry-table-panel, .table-wrap, .oly2-table-wrap, .sc-table-card, .payment-cost-table-section, .su-table',
    );
    if (surface) {
      surface.classList.add('ui-table-surface');
      return surface;
    }

    const shell = document.createElement('div');
    shell.className = 'ui-table-shell ui-table-surface';
    table.before(shell);
    shell.append(table);
    return shell;
  };

  const groupRegistryPair = (head, body) => {
    if (!head || !body || head.parentElement !== body.parentElement) return null;
    const current = head.closest('.ui-registry-surface');
    if (current && current.contains(body)) return current;

    const surface = document.createElement('div');
    surface.className = 'ui-registry-surface';
    head.before(surface);
    surface.append(head, body);
    return surface;
  };

  const replaceTableCell = (cell, tagName, scope) => {
    const replacement = document.createElement(tagName);
    Array.from(cell.attributes).forEach((attribute) =>
      replacement.setAttribute(attribute.name, attribute.value),
    );
    if (scope) replacement.setAttribute('scope', scope);
    replacement.innerHTML = cell.innerHTML;
    cell.replaceWith(replacement);
    return replacement;
  };

  const ensureSemanticTableHead = (table) => {
    if (table.tHead) {
      table.tHead.querySelectorAll('td').forEach((cell) =>
        replaceTableCell(cell, 'th', 'col'),
      );
      return;
    }

    const body = table.tBodies[0];
    const firstRow = body?.rows[0];
    if (!firstRow) return;
    const cells = Array.from(firstRow.cells);
    const headingRow =
      cells.length > 0 &&
      cells.every(
        (cell) =>
          cleanText(cell.textContent).length <= 120 &&
          Boolean(cell.querySelector('strong, b')) &&
          !cell.querySelector('ul, ol, table'),
      );
    const head = table.createTHead();
    const row = head.insertRow();

    if (headingRow) {
      cells.forEach((cell) => {
        const heading = document.createElement('th');
        Array.from(cell.attributes).forEach((attribute) =>
          heading.setAttribute(attribute.name, attribute.value),
        );
        heading.setAttribute('scope', 'col');
        heading.innerHTML = cell.innerHTML;
        row.append(heading);
      });
      firstRow.remove();
      return;
    }

    head.classList.add('ui-generated-table-head');
    const columnCount = Math.max(
      1,
      cells.reduce((total, cell) => total + Math.max(1, cell.colSpan || 1), 0),
    );
    const labels =
      columnCount === 2
        ? ['Назва', 'Інформація']
        : columnCount === 3
          ? ['Назва', 'Інформація', 'Деталі']
          : Array.from({ length: columnCount }, (_, index) => `Колонка ${index + 1}`);
    labels.forEach((label) => {
      const heading = document.createElement('th');
      heading.scope = 'col';
      heading.innerHTML = `<span class="visually-hidden">${label}</span>`;
      row.append(heading);
    });
  };

  const normalizeTables = (root = document) => {
    root.querySelectorAll?.('table').forEach((table) => {
      if (table.closest('.site-header, .site-footer')) return;
      ensureSemanticTableHead(table);
      table.classList.add('ui-table-standard');
      table.querySelectorAll('thead th').forEach((cell) => {
        if (!cell.hasAttribute('scope')) cell.setAttribute('scope', 'col');
      });
      table.querySelectorAll('tbody th').forEach((cell) => {
        if (!cell.hasAttribute('scope')) cell.setAttribute('scope', 'row');
      });
      if (!table.querySelector('caption') && !table.getAttribute('aria-label')) {
        const pageTitle = cleanText(document.querySelector('main#content h1')?.textContent);
        table.setAttribute(
          'aria-label',
          pageTitle ? `${pageTitle}: таблиця даних` : 'Таблиця даних',
        );
      }
      const surface = wrapTable(table);
      if (surface) {
        surface.setAttribute('role', 'region');
        surface.setAttribute('tabindex', '0');
        if (!surface.getAttribute('aria-label')) {
          surface.setAttribute(
            'aria-label',
            table.getAttribute('aria-label') || 'Прокручувана таблиця',
          );
        }
      }
    });

    root
      .querySelectorAll?.(
        '.registry-table-panel, .od-table, .sc-table-card, .payment-cost-table-section, .oly2-table-wrap',
      )
      .forEach((panel) => panel.classList.add('ui-table-surface'));

    root
      .querySelectorAll?.(
        '.registry-table-head, .docs-table-head, .od-table-head, .rz-table-head, .commission-directory-table-head, .coefficient-table-head',
      )
      .forEach((head) => head.classList.add('ui-registry-head'));

    root
      .querySelectorAll?.(
        '.program-row, .doc-row, .od-event-row, .rz-subject-row, .commission-directory-card, .coefficient-table-row',
      )
      .forEach((row) => {
        if (!row.matches('tr')) row.classList.add('ui-registry-row');
      });

    root.querySelectorAll?.('.docs-table-head').forEach((head) => {
      groupRegistryPair(head, head.nextElementSibling?.matches('.docs-list') ? head.nextElementSibling : null);
    });
    root.querySelectorAll?.('.rz-table-head').forEach((head) => {
      groupRegistryPair(
        head,
        head.nextElementSibling?.matches('.rz-subject-list') ? head.nextElementSibling : null,
      );
    });
    root.querySelectorAll?.('.commission-directory-table-head').forEach((head) => {
      groupRegistryPair(
        head,
        head.nextElementSibling?.matches('.commission-clean-contact-grid')
          ? head.nextElementSibling
          : null,
      );
    });

    root
      .querySelectorAll?.(
        '.doc-code, .program-specialty, .rz-row-index, .sc-code, .meeting-card-number',
      )
      .forEach((cell) => cell.classList.add('ui-row-index'));

    root
      .querySelectorAll?.(
        '.doc-open, .program-more, .od-action a, .rz-file-action, .directory-row-action, .payment-cost-action a, .sc-row-action',
      )
      .forEach((action) => action.classList.add('ui-row-action'));

    root
      .querySelectorAll?.(
        '.doc-category, .program-level, .od-format, .sc-type-chip, .sc-level-badge, .payment-level-badge',
      )
      .forEach((badge) => badge.classList.add('ui-type-cell'));
  };

  const normalizeResults = (root = document) => {
    root
      .querySelectorAll?.(
        '.docs-results-head, .registry-intro, .od-table-toolbar, .sc-table-toolbar, .directory-toolbar, .news-results-head, .meeting-results-head, .documents-pagination-bar',
      )
      .forEach((bar) => bar.classList.add('ui-results-bar'));

    root
      .querySelectorAll?.(
        '.docs-result-count, .result-count, [data-registry-count], .sc-table-summary, .directory-results-summary, .news-result-count, .documents-pagination-summary, .site-search-status',
      )
      .forEach((summary) => summary.classList.add('ui-results-summary'));

    root
      .querySelectorAll?.('.result-controls label, .od-table-toolbar label, .sc-toolbar-sort label')
      .forEach((sort) => sort.classList.add('ui-inline-sort'));
  };

  const pageJump = (pagination) => {
    const label = document.createElement('label');
    label.className = 'ui-pagination-jump';
    label.title = 'Перейти до сторінки';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.inputMode = 'numeric';
    input.placeholder = '…';
    input.setAttribute('aria-label', 'Перейти до сторінки');
    const numericPages = Array.from(pagination.querySelectorAll('button, a'))
      .map((item) => Number(cleanText(item.textContent)))
      .filter(Number.isFinite);
    if (numericPages.length) input.max = String(Math.max(...numericPages));
    const submit = () => {
      const target = Number(input.value);
      if (!Number.isInteger(target) || target < 1) return;
      const direct = Array.from(pagination.querySelectorAll('button, a')).find(
        (item) => cleanText(item.textContent) === String(target),
      );
      if (direct) direct.click();
    };
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submit();
    });
    input.addEventListener('change', submit);
    label.append(input);
    return label;
  };

  const normalizePagination = (root = document) => {
    root.querySelectorAll?.(PAGINATION_SELECTOR).forEach((pagination) => {
      const isControlsOnly = pagination.classList.contains('generated-pagination-controls');
      const pagerRoot = isControlsOnly
        ? pagination.closest('.generated-pagination') || pagination.parentElement
        : pagination;
      const controls = isControlsOnly ? pagination : null;

      if (pagerRoot) pagerRoot.classList.add('ui-pagination', 'news-source-pagination');

      let pagesWrap = controls || pagination.querySelector(':scope > .news-source-pages');
      if (!pagesWrap) {
        const directContainer = Array.from(pagination.children).find(
          (child) =>
            child.matches(
              '.news-source-pages, .pagination-pages, .pagination-controls, .documents-pages, .program-pages',
            ) || child.querySelector(':scope > button, :scope > a, :scope > label'),
        );
        if (directContainer && !directContainer.matches('button, a, label')) {
          pagesWrap = directContainer;
        } else {
          const movable = Array.from(pagination.children).filter((child) =>
            child.matches(
              'button, a, label, .documents-page-button, .sc-page-btn, .news-source-page, .ui-pagination-jump',
            ),
          );
          if (movable.length) {
            pagesWrap = document.createElement('div');
            pagination.insertBefore(pagesWrap, movable[0]);
            movable.forEach((child) => pagesWrap.append(child));
          }
        }
      }
      if (pagesWrap) pagesWrap.classList.add('news-source-pages');

      const scope = pagesWrap || pagination;
      scope
        .querySelectorAll(
          '.pagination-jump-inline, .docs-pagination-jump-inline, .news-page-jump-inline, .ui-pagination-jump',
        )
        .forEach((jump) => {
          jump.classList.add('ui-pagination-jump');
          const input = jump.matches('input') ? jump : jump.querySelector('input');
          if (input) {
            input.type = 'number';
            input.min = input.min || '1';
            input.inputMode = 'numeric';
            input.placeholder = input.placeholder || '…';
            input.setAttribute(
              'aria-label',
              input.getAttribute('aria-label') || 'Перейти до сторінки',
            );
          }
        });

      scope
        .querySelectorAll(
          '.ui-pagination-ellipsis, .generated-pagination-ellipsis, .news-source-ellipsis, .documents-page-ellipsis',
        )
        .forEach((ellipsis) => {
          ellipsis.replaceWith(pageJump(scope));
        });

      scope.querySelectorAll('button, a').forEach((item) => {
        const text = cleanText(item.textContent);
        if (!text || /^[□�▪•·]+$/u.test(text)) {
          item.remove();
          return;
        }

        item.classList.add('news-source-page');
        if (item.matches('.is-active, .active, .current, [aria-current="page"]')) {
          item.classList.add('is-current');
        }
        if (/поперед|наступ|prev|next/i.test(text) || item.classList.contains('is-side')) {
          item.classList.add('is-side');
        }
        if (/^\d+$/.test(text) && !item.getAttribute('aria-label')) {
          item.setAttribute('aria-label', `Сторінка ${text}`);
        }
      });

      Array.from(scope.childNodes).forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE) return;
        if (/^[\s□�▪•·]*$/u.test(node.textContent || '')) node.remove();
      });
    });
  };

  const normalizeIcons = (root = document) => {
    root.querySelectorAll?.('i[class*="fa-"] , .fas, .far, .fab').forEach((icon) => {
      icon.classList.add('ui-icon');
      icon.removeAttribute('style');
    });
  };

  const normalizeImages = (root = document) => {
    root.querySelectorAll?.('img').forEach((image) => {
      if (image.dataset.uiImageReady === 'true') return;
      image.dataset.uiImageReady = 'true';

      const markMissing = () => {
        image.classList.add('ui-image-missing-source');
        const holder =
          image.closest(
            'figure, picture, a, .news-material-image, .news-card-image, .card-image, .media, .brand-crest',
          ) || image.parentElement;
        if (holder) holder.classList.add('ui-image-missing');
        image.setAttribute('aria-hidden', 'true');
      };

      image.addEventListener('error', markMissing, { once: true });
      if (image.complete && image.naturalWidth === 0) markMissing();
    });
  };

  const setupSideNavigation = (root = document) => {
    root
      .querySelectorAll?.('.faq-side-nav, .unified-side-nav, .side-nav, .sidebar-nav')
      .forEach((nav, index) => {
        if (nav.dataset.uiSidebarReady === 'true') return;
        const toggleButton = nav.querySelector('.faq-side-title, .side-nav-title');
        const panel = nav.querySelector('.sidebar-panel') || nav.querySelector('.faq-side-list, ul');
        const list = nav.querySelector('.faq-side-list, ul');
        if (!(toggleButton instanceof HTMLButtonElement) || !panel || !list) return;

        const listId = list.id || `side-navigation-list-${index + 1}`;
        list.id = listId;
        toggleButton.setAttribute('aria-controls', listId);
        const layout = nav.closest(
          '.content-layout, .faq-standard-layout, .site-layout, #main .inner',
        );
        const media = window.matchMedia('(max-width: 820px)');
        const storageKey = 'applicant-sidebar-collapsed';
        let collapsed = false;

        try {
          collapsed = window.localStorage.getItem(storageKey) === 'true';
        } catch {
          collapsed = false;
        }

        list.querySelectorAll('a').forEach((link) => {
          const label = cleanText(link.textContent);
          if (label && !link.getAttribute('title')) link.setAttribute('title', label);
        });

        const render = () => {
          const expanded = !collapsed;
          const compactWidth = '72px';
          const desktopWidth = '280px';
          const mobile = media.matches;
          const openWidth = mobile ? '100%' : desktopWidth;
          const targetWidth = collapsed ? compactWidth : openWidth;

          nav.classList.toggle('is-collapsed', collapsed);
          layout?.classList.toggle('is-sidebar-collapsed', collapsed);

                                                                           
                                                                            
                                                                            
          ['width', 'inline-size', 'min-width', 'min-inline-size', 'max-width', 'max-inline-size']
            .forEach((property) => nav.style.setProperty(property, targetWidth, 'important'));
          nav.style.setProperty('flex-basis', targetWidth, 'important');
          nav.style.setProperty('justify-self', 'start', 'important');

          if (layout && !mobile) {
            layout.style.setProperty(
              'grid-template-columns',
              `${targetWidth} minmax(0, 1fr)`,
              'important',
            );
          } else if (layout) {
            layout.style.setProperty('grid-template-columns', 'minmax(0, 1fr)', 'important');
          }

          toggleButton.setAttribute('aria-expanded', String(expanded));
          toggleButton.setAttribute(
            'aria-label',
            `${collapsed ? 'Розгорнути' : 'Згорнути'} бічну навігацію`,
          );
          panel.setAttribute('aria-hidden', 'false');
        };

        const toggle = () => {
          collapsed = !collapsed;
          try {
            window.localStorage.setItem(storageKey, String(collapsed));
          } catch {
                                                                         
          }
          render();
        };

        toggleButton.addEventListener('click', toggle);
        media.addEventListener?.('change', render);

        render();
        nav.dataset.uiSidebarReady = 'true';
      });
  };


  const FIRST_BLOCK_EXCLUSIONS = [
    '.ui-filter-panel',
    '.catalog-filter-panel',
    '.faq-filterbar',
    '.docs-filterbar',
    '.document-search-tools',
    '.meeting-filter-panel',
    '.program-search-panel',
    '.site-search-form',
    '.sc-filter-panel',
    '.coeff-directory-toolbar',
    '.od-filter-card',
    '.news-filter-panel',
    '.docs-registry-shell',
  ].join(',');

  const firstBlockHeading = (block) => {
    const headings = Array.from(block.querySelectorAll('h2, h3'));
    return headings.find((heading) => {
      if (heading.closest(FIRST_BLOCK_EXCLUSIONS)) return false;
      const nestedSection = heading.closest('section, article');
      return nestedSection === block || !nestedSection || !block.contains(nestedSection);
    });
  };

  const findFirstContentBlock = (column) => {
    const explicit = column.querySelector(
      ':scope > .primary-info-block, :scope > * > .primary-info-block',
    );
    if (explicit) return explicit;

    const candidates = Array.from(
      column.querySelectorAll(':scope > section, :scope > article, :scope > div'),
    );
    for (const candidate of candidates) {
      if (candidate.matches(FIRST_BLOCK_EXCLUSIONS)) continue;
      const directSection = Array.from(candidate.children).find(
        (child) =>
          child.matches('section, article') &&
          !child.matches(FIRST_BLOCK_EXCLUSIONS) &&
          firstBlockHeading(child),
      );
      if (directSection) return directSection;
      if (firstBlockHeading(candidate)) return candidate;
    }
    return null;
  };

  const fallbackSectionIcon = () => {
    const body = document.body;
    if (body.classList.contains('meetings-page')) return 'fa-solid fa-calendar-check';
    if (body.classList.contains('statistics-page')) return 'fa-solid fa-chart-column';
    if (body.classList.contains('news-page')) return 'fa-solid fa-newspaper';
    return 'fa-solid fa-circle-info';
  };

  const createFallbackFirstBlock = (column) => {
    const pageHeading = document.querySelector('main#content .site-page-hero h1, main#content .page-hero h1');
    const title = cleanText(pageHeading?.textContent);
    if (!title) return null;
    const eyebrow = cleanText(
      document.querySelector('main#content .site-page-hero .page-kicker, main#content .page-hero .page-kicker')
        ?.textContent,
    );
    const block = document.createElement('section');
    block.className = 'page-intro-card unified-info-block site-info-block primary-info-block';
    block.append(
      createPageSectionHeader({
        title,
        eyebrow: eyebrow || 'Огляд',
        icon: fallbackSectionIcon(),
        headingId: `${pageHeading?.id || 'page'}-content-overview`,
      }),
    );
    column.prepend(block);
    return block;
  };

  const findInfoHeader = (block, heading) =>
    heading.closest(
      [
        '.page-section-header',
        '.unified-info-head',
        '.site-info-head',
        '.rz-section-head',
        '.sc-section-head',
        '.od-section-head',
        '.route-section-head',
        '.commission-section-head',
        '.faq-results-head',
        '.meeting-section-head',
        '.coefficient-intro-head',
        'header',
      ].join(','),
    );

  const normalizeNewsDetailFirstBlock = (column) => {
    const block = column.querySelector(':scope > .news-detail-toolbar');
    if (!block) return createFallbackFirstBlock(column);
    if (block.querySelector(':scope > .page-section-header')) return block;

    const copy = block.querySelector(':scope > .news-detail-toolbar-copy');
    const eyebrow = cleanText(copy?.querySelector('.news-detail-toolbar-kicker')?.textContent) || 'Матеріал';
    const title =
      cleanText(copy?.querySelector('strong')?.textContent) ||
      cleanText(document.querySelector('main#content .site-page-hero h1, main#content .page-hero h1')?.textContent) ||
      'Офіційна інформація';
    const header = createPageSectionHeader({
      title,
      eyebrow,
      icon: 'fa-regular fa-newspaper',
      headingId: 'news-material-overview',
    });
    copy?.remove();
    block.prepend(header);
    return block;
  };

  const normalizeFirstContentBlocks = (root = document) => {
    root.querySelectorAll?.('main#content .site-content-column').forEach((column) => {
      if (column.matches('.auth-card') || column.dataset.pageIntroReady === 'true') return;
      const block = column.matches('.news-detail-card')
        ? normalizeNewsDetailFirstBlock(column)
        : findFirstContentBlock(column) || createFallbackFirstBlock(column);
      if (!block) return;
      const heading = firstBlockHeading(block);
      if (!heading) return;

      let header = findInfoHeader(block, heading);
      if (!header || header === block) {
        const iconNode = Array.from(block.querySelectorAll(':scope > i, :scope > span > i')).find(
          (node) => node.className.includes('fa-'),
        );
        const eyebrowNode = Array.from(
          block.querySelectorAll(
            ':scope > [class*="kicker"], :scope > [class*="eyebrow"], :scope > div > [class*="kicker"], :scope > div > [class*="eyebrow"]',
          ),
        ).find((node) => cleanText(node.textContent));
        const generated = createPageSectionHeader({
          title: cleanText(heading.textContent),
          eyebrow: cleanText(eyebrowNode?.textContent) || 'Огляд',
          icon: iconNode?.className || 'fa-solid fa-circle-info',
          headingId: heading.id || '',
          level: heading.tagName.toLowerCase(),
        });
        heading.remove();
        eyebrowNode?.remove();
        const iconWrapper = iconNode?.closest('span');
        if (iconWrapper && block.contains(iconWrapper)) iconWrapper.remove();
        else iconNode?.remove();
        block.prepend(generated);
        header = generated;
      }

      block.classList.add(
        'page-intro-card',
        'unified-info-block',
        'site-info-block',
        'primary-info-block',
      );
      header.classList.add('page-section-header', 'unified-info-head', 'site-info-head');

      const icon = header.querySelector('.unified-info-icon, [class*="icon"]');
      if (icon) icon.classList.add('unified-info-icon');
      const eyebrow = Array.from(
        header.querySelectorAll('[class*="kicker"], [class*="eyebrow"]'),
      ).find((node) => cleanText(node.textContent));
      if (eyebrow) eyebrow.classList.add('page-section-eyebrow', 'rz-kicker');

      column.querySelectorAll('.primary-info-block').forEach((candidate) => {
        if (candidate === block) return;
        candidate.classList.remove('primary-info-block');
        candidate.classList.add('secondary-info-block');
      });

      column.dataset.pageIntroReady = 'true';
    });
  };

  const normalizeBreadcrumbs = (root = document) => {
    root
      .querySelectorAll?.('main#content .site-page-hero, main#content .page-hero')
      .forEach((hero) => {
        const candidates = Array.from(
          hero.querySelectorAll(
            '[class*="breadcrumb"], [aria-label*="Хліб"], [aria-label*="крихт"]',
          ),
        ).filter((node) => node.matches('nav, [role="navigation"], .site-breadcrumb'));
        if (!candidates.length) return;
        const canonical =
          candidates.find((node) => node.classList.contains('site-breadcrumb')) || candidates[0];
        canonical.classList.add('site-breadcrumb');
        candidates.forEach((node) => {
          if (node !== canonical) node.remove();
        });
      });
  };

  const normalize = (root = document) => {
    normalizeBreadcrumbs(root);
    normalizeFirstContentBlocks(root);
    normalizeFilters(root);
    normalizeTables(root);
    normalizeResults(root);
    normalizePagination(root);
    normalizeIcons(root);
    normalizeImages(root);
    setupSideNavigation(root);
  };

  const start = () => {
    normalize(document);

    let scheduled = false;
    const observer = new MutationObserver((records) => {
      if (scheduled) return;
      if (!records.some((record) => record.addedNodes.length)) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        normalize(document);
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
