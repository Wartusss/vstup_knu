export const onReady = (callback) => {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', callback, { once: true });
  } else {
    callback();
  }
};

export const cleanText = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim();

export const lowerText = (value) => cleanText(value).toLocaleLowerCase('uk-UA');

export const createElement = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export const escapeHtml = (value) =>
  cleanText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export const paginationItems = (current, total) => {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [1, 2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) {
    [total - 3, total - 2, total - 1, total].forEach((page) => pages.add(page));
  }
  return Array.from(pages)
    .filter((page) => page >= 1 && page <= total)
    .sort((left, right) => left - right)
    .reduce((items, page, index, array) => {
      if (index > 0 && page - array[index - 1] > 1) items.push('ellipsis');
      items.push(page);
      return items;
    }, []);
};
