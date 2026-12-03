import { cleanText as clean } from './page-utils.js';

(() => {
  'use strict';

  const PAGINATION_SELECTOR = [
    '.news-source-pagination',
    '.ui-pagination',
    '.pagination',
    '.docs-pagination',
    '.documents-pagination',
    '.sc-pagination',
    '.meeting-source-pagination',
    '.generated-pagination-controls',
  ].join(',');

  const sideDirection = (button, index, sideButtons) => {
    const text = clean(button.textContent).toLocaleLowerCase('uk-UA');
    if (/поперед|prev/.test(text) || button.querySelector('.fa-chevron-left, .fa-arrow-left')) {
      return 'prev';
    }
    if (/наступ|next/.test(text) || button.querySelector('.fa-chevron-right, .fa-arrow-right')) {
      return 'next';
    }
    return index === 0 && sideButtons.length > 1 ? 'prev' : 'next';
  };

  const forceTransparentSurface = (node) => {
    if (!(node instanceof HTMLElement)) return;
    ['background', 'background-color', 'background-image', 'border', 'box-shadow', 'filter', 'outline', 'text-shadow'].forEach((property) => {
      node.style.setProperty(property, property === 'background-image' ? 'none' : property === 'border' || property === 'box-shadow' || property === 'filter' || property === 'outline' || property === 'text-shadow' ? 'none' : 'transparent', 'important');
    });
    node.style.setProperty('-webkit-tap-highlight-color', 'transparent', 'important');
  };

  const decorateSideButton = (button, direction) => {
    const className = direction === 'prev' ? 'pagination-prev' : 'pagination-next';
    button.classList.add(className);
    button.classList.remove(direction === 'prev' ? 'pagination-next' : 'pagination-prev');
    forceTransparentSurface(button);

    if (button.querySelector(':scope > .pagination-arrow')) return;

    const label = direction === 'prev' ? 'Попередня' : 'Наступна';
    const icon = direction === 'prev' ? 'fa-chevron-left' : 'fa-chevron-right';
    button.replaceChildren();

    const arrow = document.createElement('span');
    arrow.className = 'pagination-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    const iconNode = document.createElement('i');
    iconNode.className = `fa-solid ${icon}`;
    arrow.append(iconNode);

    const text = document.createElement('span');
    text.className = 'pagination-label';
    text.textContent = label;
    forceTransparentSurface(text);

    if (direction === 'prev') button.append(arrow, text);
    else button.append(text, arrow);

    if (!button.getAttribute('aria-label')) button.setAttribute('aria-label', label);
  };

  const normalizeEllipsis = (root) => {
    root
      .querySelectorAll(
        '.ui-pagination-jump, .news-page-jump-inline, .pagination-jump-inline, .docs-pagination-jump-inline',
      )
      .forEach((node) => {
        node.classList.add('pagination-jump');
        const input = node.matches('input') ? node : node.querySelector('input');
        if (!input) return;
        input.type = 'number';
        input.min = input.min || '1';
        input.inputMode = 'numeric';
        input.placeholder = '...';
        input.setAttribute(
          'aria-label',
          input.getAttribute('aria-label') || 'Перейти до сторінки',
        );
      });

    root
      .querySelectorAll(
        '.ui-pagination-ellipsis, .generated-pagination-ellipsis, .news-source-ellipsis, .documents-page-ellipsis',
      )
      .forEach((node) => {
        node.classList.add('pagination-ellipsis');
        node.setAttribute('aria-hidden', 'true');
        node.textContent = '...';
      });
  };

  const decoratePagination = (pagination) => {
    if (!(pagination instanceof Element)) return;
    pagination.classList.add('visual-pagination');

    const pagesWrap =
      pagination.querySelector(':scope > .news-source-pages') ||
      pagination.querySelector('.news-source-pages') ||
      pagination;
    pagesWrap.classList.add('visual-pagination-pages');

    normalizeEllipsis(pagesWrap);

    const buttons = Array.from(pagesWrap.querySelectorAll('button, a'));
    const sideButtons = buttons.filter((button) => {
      const text = clean(button.textContent);
      return (
        button.classList.contains('is-side') ||
        button.classList.contains('pagination-prev') ||
        button.classList.contains('pagination-next') ||
        /поперед|наступ|prev|next/i.test(text)
      );
    });

    sideButtons.forEach((button, index) => {
      button.classList.add('is-side');
      decorateSideButton(button, sideDirection(button, index, sideButtons));
    });

    buttons
      .filter((button) => !sideButtons.includes(button))
      .forEach((button) => {
        const text = clean(button.textContent);
        if (/^\d+$/.test(text)) {
          button.classList.add('pagination-number');
          if (button.matches('.is-current, .active, .current, [aria-current="page"]')) {
            button.classList.add('is-current');
          }
        }
      });
  };

  const scan = (root = document) => {
    if (root instanceof Element && root.matches(PAGINATION_SELECTOR)) decoratePagination(root);
    root.querySelectorAll?.(PAGINATION_SELECTOR).forEach(decoratePagination);
  };

  const init = () => {
    scan(document);
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) scan(node);
        });
        if (record.target instanceof Element) {
          const pagination = record.target.closest(PAGINATION_SELECTOR);
          if (pagination) decoratePagination(pagination);
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
