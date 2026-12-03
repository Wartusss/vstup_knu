export const FILTER_RESET_SELECTOR = [
  '.ui-reset',
  '.catalog-reset',
  '.meeting-reset',
  '.news-reset',
  '.sc-reset',
  '.sc-reset-btn',
  '.coeff-directory-reset',
  '.filter-reset',
  '.commission-reset',
  '.faq-reset',
  '.docs-reset',
  '.oly2-reset',
  '[data-registry-reset]',
  '[data-faq-reset]',
  '[data-doc-reset]',
  '[data-reset]',
  "[class*='reset-filter']",
].join(',');

export const FILTER_CONTROL_SELECTOR = [
  'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
  'select',
  'textarea',
].join(',');
