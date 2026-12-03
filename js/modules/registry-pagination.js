import { createElement, paginationItems } from './page-utils.js';

const DEFAULT_CLASSES = Object.freeze({
  wrap: 'news-source-pages',
  button: 'news-source-page',
  side: 'is-side',
  current: 'is-current',
  jump: 'ui-pagination-jump',
});

const clampPage = (value, totalPages) =>
  Math.min(totalPages, Math.max(1, Number(value) || 0));

const createSideButton = ({ direction, currentPage, totalPages, classes, iconClass }) => {
  const isPrevious = direction === 'previous';
  const button = createElement('button', `${classes.button} ${classes.side}`);
  button.type = 'button';
  button.disabled = isPrevious ? currentPage === 1 : currentPage === totalPages;
  button.innerHTML = isPrevious
    ? `<i class="${iconClass} fa-chevron-left" aria-hidden="true"></i> Попередня`
    : `Наступна <i class="${iconClass} fa-chevron-right" aria-hidden="true"></i>`;
  return button;
};

const createJumpControl = ({
  totalPages,
  requestPage,
  classes,
  variant,
  placeholder,
  title,
  ariaLabel,
}) => {
  const holder = createElement(variant === 'form' ? 'form' : 'label', classes.jump);
  if (variant === 'form') holder.setAttribute('aria-label', 'Перехід до сторінки');
  else holder.title = title;

  const input = document.createElement('input');
  input.type = 'number';
  input.min = '1';
  input.max = String(totalPages);
  input.inputMode = 'numeric';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', ariaLabel);
  if (variant === 'form') {
    input.step = '1';
    input.autocomplete = 'off';
    input.title = title;
  }

  const submit = () => {
    const rawPage = Number(input.value);
    if (variant === 'form') {
      if (!Number.isInteger(rawPage) || rawPage < 1 || rawPage > totalPages) {
        input.value = '';
        return;
      }
      requestPage(rawPage);
      return;
    }
    requestPage(clampPage(rawPage, totalPages));
  };

  if (variant === 'form') {
    holder.addEventListener('submit', (event) => {
      event.preventDefault();
      submit();
    });
  } else {
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submit();
    });
  }
  input.addEventListener('change', submit);
  holder.append(input);
  return holder;
};

export const renderRegistryPagination = ({
  container,
  currentPage,
  totalPages,
  onPageChange,
  classes: classOverrides = {},
  iconClass = 'fa-solid',
  pageAriaLabel = true,
  jumpVariant = 'label',
  jumpPlaceholder = '…',
  jumpTitle = 'Перейти до сторінки',
  jumpAriaLabel = 'Перейти до сторінки',
}) => {
  if (!(container instanceof HTMLElement)) return;

  const pageCount = Math.max(1, Number(totalPages) || 1);
  const activePage = clampPage(currentPage, pageCount) || 1;
  const classes = { ...DEFAULT_CLASSES, ...classOverrides };
  container.replaceChildren();
  container.hidden = pageCount <= 1;
  if (pageCount <= 1) return;

  const requestPage = (page) => {
    const target = clampPage(page, pageCount);
    if (!target) return;
    onPageChange(target);
  };

  const wrap = createElement('div', classes.wrap);
  const previous = createSideButton({
    direction: 'previous',
    currentPage: activePage,
    totalPages: pageCount,
    classes,
    iconClass,
  });
  previous.addEventListener('click', () => requestPage(activePage - 1));
  wrap.append(previous);

  paginationItems(activePage, pageCount).forEach((page) => {
    if (page === 'ellipsis') {
      wrap.append(
        createJumpControl({
          totalPages: pageCount,
          requestPage,
          classes,
          variant: jumpVariant,
          placeholder: jumpPlaceholder,
          title: jumpTitle,
          ariaLabel: jumpAriaLabel,
        }),
      );
      return;
    }

    const button = createElement(
      'button',
      `${classes.button}${page === activePage ? ` ${classes.current}` : ''}`,
      String(page),
    );
    button.type = 'button';
    if (pageAriaLabel) button.setAttribute('aria-label', `Сторінка ${page}`);
    if (page === activePage) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => requestPage(page));
    wrap.append(button);
  });

  const next = createSideButton({
    direction: 'next',
    currentPage: activePage,
    totalPages: pageCount,
    classes,
    iconClass,
  });
  next.addEventListener('click', () => requestPage(activePage + 1));
  wrap.append(next);
  container.append(wrap);
};
