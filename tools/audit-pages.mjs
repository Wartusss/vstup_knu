import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
  filesByExtension,
  projectRoot,
  read,
  relative,
  resolveLocalReference,
  routeFromHtml,
  stripReferenceSuffix,
} from './project-utils.mjs';

const htmlFiles = filesByExtension('.html').sort((left, right) => relative(left).localeCompare(relative(right)));
const errors = [];
const pageReports = [];

const matches = (source, pattern) => [...source.matchAll(pattern)];
const values = (source, pattern) => matches(source, pattern).map((match) => match[1]);
const duplicates = (items) => [...new Set(items.filter((item, index) => items.indexOf(item) !== index))];
const report = (file, message) => errors.push(`${relative(file)}: ${message}`);

for (const file of htmlFiles) {
  const source = read(file);
  const route = routeFromHtml(file);
  const titles = values(source, /<title>([\s\S]*?)<\/title>/gi).map((title) => title.replace(/\s+/g, ' ').trim());
  const descriptions = values(
    source,
    /<meta\b(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["']([^"']*)["'])[^>]*>/gi,
  );
  const bodyClasses = values(source, /<body\b[^>]*\bclass=["']([^"']*)["']/gi);
  const stylesheets = values(
    source,
    /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi,
  );
  const scriptTags = matches(source, /<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>/gi);
  const scripts = scriptTags.map((match) => match[2]);
  const ids = values(source, /\bid=["']([^"']+)["']/gi);
  const classAttributes = values(source, /\bclass=["']([^"']*)["']/gi);
  const duplicateClassAttributes = classAttributes
    .map((attribute) => duplicates(attribute.split(/\s+/).filter(Boolean)))
    .filter((tokens) => tokens.length);

  const routeErrors = [];
  const check = (condition, message) => {
    if (condition) return;
    routeErrors.push(message);
    report(file, message);
  };

  check(titles.length === 1 && Boolean(titles[0]), `expected one non-empty <title>, found ${titles.length}`);
  check(descriptions.length === 1 && Boolean(descriptions[0]), `expected one non-empty meta description, found ${descriptions.length}`);
  check(/<html\b[^>]*\blang=["'][^"']+["']/i.test(source), 'missing html lang attribute');
  check(/<meta\b[^>]*\bname=["']viewport["']/i.test(source), 'missing viewport metadata');
  check((source.match(/<main\b[^>]*\bid=["']content["']/gi) || []).length === 1, 'expected one main#content');
  check((source.match(/<site-header\b/gi) || []).length === 1, 'expected one site header');
  check((source.match(/<site-footer\b/gi) || []).length === 1, 'expected one site footer');
  check((source.match(/<a\b[^>]*\bclass=["'][^"']*\bskip-link\b[^"']*["']/gi) || []).length === 1, 'expected one skip link');
  check(bodyClasses.length === 1 && Boolean(bodyClasses[0].trim()), `expected one non-empty body class attribute, found ${bodyClasses.length}`);
  check((source.match(/<style\b/gi) || []).length === 0, 'inline style block is not allowed');
  check((source.match(/<script\b(?![^>]*\bsrc=)/gi) || []).length === 0, 'inline script block is not allowed');
  check(duplicates(ids).length === 0, `duplicate ids: ${duplicates(ids).join(', ')}`);
  check(duplicateClassAttributes.length === 0, `duplicate class tokens: ${duplicateClassAttributes.flat().join(', ')}`);
  check(duplicates(stylesheets).length === 0, `duplicate stylesheets: ${duplicates(stylesheets).join(', ')}`);
  check(duplicates(scripts).length === 0, `duplicate scripts: ${duplicates(scripts).join(', ')}`);
  check(scripts.filter((script) => /(?:^|\/)js\/main\.js(?:\?|$)/.test(script)).length === 1, 'expected one main.js module');

  for (const reference of [...stylesheets, ...scripts]) {
    const target = resolveLocalReference(file, reference);
    if (!target) continue;
    check(fs.existsSync(target), `missing page dependency: ${reference}`);
  }

  for (const match of scriptTags) {
    const attributes = `${match[1]} ${match[3]}`;
    const reference = match[2];
    const target = resolveLocalReference(file, reference);
    if (!target || !fs.existsSync(target)) continue;
    const moduleSyntax = /^\s*(?:import|export)\s/m.test(read(target));
    if (moduleSyntax) {
      check(/\btype=["']module["']/i.test(attributes), `module script is missing type="module": ${reference}`);
    }
  }

  pageReports.push({
    file: relative(file),
    route,
    title: titles[0] || '',
    description: descriptions[0] || '',
    bodyClass: bodyClasses[0] || '',
    stylesheets: stylesheets.map(stripReferenceSuffix),
    scripts: scripts.map(stripReferenceSuffix),
    idCount: ids.length,
    errorCount: routeErrors.length,
    errors: routeErrors,
  });
}

const routeDuplicates = duplicates(pageReports.map((page) => page.route));
if (routeDuplicates.length) errors.push(`duplicate routes: ${routeDuplicates.join(', ')}`);

const reportDirectory = path.join(projectRoot, 'artifacts');
fs.mkdirSync(reportDirectory, { recursive: true });
const jsonPath = path.join(reportDirectory, 'page-audit.json');
const markdownPath = path.join(reportDirectory, 'page-audit.md');
const generatedAt = new Date().toISOString();

fs.writeFileSync(
  jsonPath,
  `${JSON.stringify({ generatedAt, pageCount: pageReports.length, errorCount: errors.length, pages: pageReports }, null, 2)}\n`,
);

const markdown = [
  '# Page audit',
  '',
  `Generated: ${generatedAt}`,
  `Pages checked: ${pageReports.length}`,
  `Errors: ${errors.length}`,
  '',
  '| Route | Source | CSS | JS | Result |',
  '| --- | --- | ---: | ---: | --- |',
  ...pageReports.map(
    (page) =>
      `| \`${page.route}\` | \`${page.file}\` | ${page.stylesheets.length} | ${page.scripts.length} | ${page.errorCount ? `FAIL (${page.errorCount})` : 'PASS'} |`,
  ),
  '',
];
fs.writeFileSync(markdownPath, `${markdown.join('\n')}\n`);

if (errors.length) {
  console.error(`Page audit failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log(`Page audit passed for ${pageReports.length} routes. Reports: ${relative(jsonPath)}, ${relative(markdownPath)}.`);
}
