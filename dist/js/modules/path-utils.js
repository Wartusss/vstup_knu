export const normalizePath = (pathname) => {
  const value = String(pathname || '')
    .replace(/\\/g, '/')
    .replace(/\/+$/, '');
  if (!value || value === '.') return '/';
  return value.replace(/\/index\.html$/i, '') || '/';
};
