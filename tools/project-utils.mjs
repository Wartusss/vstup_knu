import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ignoredDirectories = new Set(['.git', 'artifacts', 'dist', 'node_modules']);
export const externalReferencePattern = /^(?:https?:|mailto:|tel:|javascript:|data:|#|\/\/)/i;

export const walk = (directory = projectRoot) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) return [];
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });

export const relative = (file) => path.relative(projectRoot, file).replaceAll(path.sep, '/');
export const read = (file) => fs.readFileSync(file, 'utf8');
export const filesByExtension = (...extensions) => {
  const allowed = new Set(extensions.map((extension) => extension.toLowerCase()));
  return walk().filter((file) => allowed.has(path.extname(file).toLowerCase()));
};

export const stripReferenceSuffix = (reference) => reference.split('#')[0].split('?')[0];

export const resolveLocalReference = (owner, reference, { ignoreAssets = false } = {}) => {
  const clean = stripReferenceSuffix(reference);
  if (!clean || externalReferencePattern.test(clean)) return null;
  if (ignoreAssets && clean.split('/').includes('assets')) return null;
  if (clean.startsWith('/')) return path.join(projectRoot, clean.replace(/^\/+/, ''));
  return path.resolve(path.dirname(owner), clean);
};

export const routeFromHtml = (file) => {
  const pathname = relative(file);
  if (pathname === 'index.html') return '/';
  return `/${pathname.replace(/index\.html$/, '')}`;
};
