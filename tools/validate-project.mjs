import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
  filesByExtension,
  projectRoot,
  read,
  relative,
  resolveLocalReference,
  walk,
} from './project-utils.mjs';

const textExtensions = new Set(['.html', '.css', '.js']);
const errors = [];
const stats = { html: 0, css: 0, js: 0, references: 0 };
const files = walk();
const localFiles = new Set(files.map((file) => path.normalize(file)));

const report = (file, message) => errors.push(`${relative(file)}: ${message}`);
const referenceExists = (owner, reference, options) => {
  const target = resolveLocalReference(owner, reference, options);
  if (!target) return true;
  stats.references += 1;
  return localFiles.has(path.normalize(target)) || fs.existsSync(target);
};

for (const file of files) {
  const extension = path.extname(file).toLowerCase();
  if (!textExtensions.has(extension)) continue;
  const source = read(file);

  if (extension === '.html') {
    stats.html += 1;

    const ids = [...source.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
    const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    if (duplicateIds.length) report(file, `duplicate id values: ${duplicateIds.join(', ')}`);

    const headerCount = (source.match(/<site-header\b/gi) || []).length;
    const footerCount = (source.match(/<site-footer\b/gi) || []).length;
    if (headerCount !== 1) report(file, `expected one <site-header>, found ${headerCount}`);
    if (footerCount !== 1) report(file, `expected one <site-footer>, found ${footerCount}`);

    const mainScriptCount = (
      source.match(/<script\b[^>]*\bsrc=["'][^"']*js\/main\.js(?:\?[^"']*)?["'][^>]*>/gi) || []
    ).length;
    if (mainScriptCount !== 1) report(file, `expected one main.js script, found ${mainScriptCount}`);

    for (const match of source.matchAll(/<[^>]+\b(?:href|src)=["']([^"']+)["'][^>]*>/gi)) {
      if (/\bdata-unbundled-route(?:=["'][^"']*["'])?/i.test(match[0])) continue;
      if (!referenceExists(file, match[1], { ignoreAssets: true })) {
        report(file, `missing local reference: ${match[1]}`);
      }
    }

    for (const match of source.matchAll(/\b(data-[\w-]+)=["']([^"']+)["']/gi)) {
      const [, attribute, value] = match;
      if (!/^(?:\.{1,2}\/|\/)/.test(value.trim())) continue;
      if (!referenceExists(file, value.trim(), { ignoreAssets: true })) {
        report(file, `missing local data dependency (${attribute}): ${value}`);
      }
    }
  }

  if (extension === '.css') {
    stats.css += 1;
    for (const match of source.matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/gi)) {
      if (!referenceExists(file, match[1])) report(file, `missing CSS import: ${match[1]}`);
    }

    for (const match of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      const value = match[1].trim();
      if (!value || value.endsWith('.css')) continue;
      if (!referenceExists(file, value, { ignoreAssets: true })) {
        report(file, `missing CSS asset: ${value}`);
      }
    }
  }

  if (extension === '.js') {
    stats.js += 1;
    for (const match of source.matchAll(/\bimport\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/g)) {
      if (!referenceExists(file, match[1])) report(file, `missing JavaScript import: ${match[1]}`);
    }

    for (const match of source.matchAll(/\bfetch\(\s*["']([^"']+)["']/g)) {
      if (!referenceExists(file, match[1])) report(file, `missing static fetch dependency: ${match[1]}`);
    }
  }

  if (/\b(?:class|className)=["'][^"']*-v\d+/i.test(source)) {
    report(file, 'contains a numbered implementation class');
  }

  if (/(?:final-corrections|requested-fixes|redesign-v|refined-v|complete-v|fix-v)\d*/i.test(source)) {
    report(file, 'contains an obsolete implementation/version reference');
  }
}

for (const file of filesByExtension('.css', '.js')) {
  if (/-(?:v|version)\d+\.(?:css|js)$/i.test(path.basename(file))) {
    report(file, 'numbered CSS/JS filename is not allowed');
  }
}

if (errors.length) {
  console.error(`Validation failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log(
    `Validation passed: ${stats.html} HTML, ${stats.css} CSS, ${stats.js} JS files; ${stats.references} local references checked.`,
  );
}
