import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import {
  filesByExtension,
  projectRoot,
  read,
  relative,
  resolveLocalReference,
  walk,
} from '../project-utils.mjs';

const allText = () =>
  walk()
    .filter((file) => /\.(?:html|css|js|mjs|json)$/i.test(file))
    .map((file) => [file, read(file)]);

test('removed rankings hub has no route or textual references', () => {
  const removedSlug = ['reitynhy', 'ta', 'statystyka'].join('-');
  const removedTitle = new RegExp(['рейтинги', 'та', 'статистика'].join('\\s+'), 'i');
  assert.equal(fs.existsSync(path.join(projectRoot, removedSlug)), false);
  for (const [file, source] of allText()) {
    assert.equal(new RegExp(removedSlug, 'i').test(source), false, relative(file));
    assert.equal(removedTitle.test(source), false, relative(file));
  }
});

test('special conditions and all legacy pages share the PageSectionHeader contract', () => {
  const special = read(path.join(projectRoot, 'special-conditions/index.html'));
  const chrome = read(path.join(projectRoot, 'js/components/site-chrome.js'));
  const adapter = read(path.join(projectRoot, 'js/modules/system-ui.js'));
  const auditCss = read(path.join(projectRoot, 'css/components/site-shell-behavior.css'));
  const specialCss = read(path.join(projectRoot, 'css/pages/special-conditions.css'));
  assert.match(special, /<page-section-header\b/);
  assert.match(chrome, /customElements\.define\('page-section-header'/);
  assert.match(adapter, /normalizeFirstContentBlocks/);
  assert.match(adapter, /createFallbackFirstBlock/);
  assert.match(auditCss, /\.unified-info-block::before[\s\S]*linear-gradient/);
  assert.doesNotMatch(specialCss, /\.sc-check-panel|\.sc-section-head|\.sc-kicker/);
});

test('news detail pages also use the shared first-block header', () => {
  const adapter = read(path.join(projectRoot, 'js/modules/system-ui.js'));
  const auditCss = read(path.join(projectRoot, 'css/components/site-shell-behavior.css'));
  assert.match(adapter, /normalizeNewsDetailFirstBlock/);
  assert.match(adapter, /news-detail-toolbar/);
  assert.match(adapter, /createPageSectionHeader/);
  assert.match(auditCss, /news-detail-toolbar\.primary-info-block/);
});

test('documents uses semantic shared table, search and sidebar components', () => {
  const registry = read(path.join(projectRoot, 'js/pages/documents-registry.js'));
  assert.match(registry, /document\.createElement\('applicant-sidebar'\)/);
  assert.match(registry, /<table class="docs-table ui-table-standard"/);
  assert.match(registry, /<thead>/);
  assert.match(registry, /<tbody/);
  assert.match(registry, /type="search"/);
  assert.doesNotMatch(registry, /createSideNav/);
});

test('study-program registry uses the same semantic table contract', () => {
  const directory = read(path.join(projectRoot, 'js/pages/study-programs-directory.js'));
  const directoryCss = read(path.join(projectRoot, 'css/components/registry-directory.css'));
  assert.match(directory, /<table class="registry-directory__table ui-table-standard"/);
  assert.match(directory, /<thead><tr><th scope="col"/);
  assert.match(directory, /<tbody class="registry-directory__list">/);
  assert.match(directory, /<tr class="registry-directory__row">/);
  assert.match(directoryCss, /\.registry-directory__table[\s\S]*table-layout: fixed/);
  assert.doesNotMatch(directory, /<tr class="program-row">/);
});

test('all searchable table registries use the unified outer-frame contract', () => {
  const registryCss = read(path.join(projectRoot, 'css/components/registry-blocks.css'));
  const routes = [
    'dni-vidkrytykh-dverei/index.html',
    'documents/index.html',
    'olymp-winners/index.html',
    'rozklad/index.html',
    'rules/index.html',
    'special-conditions/index.html',
    'study-programs/index.html',
    'study-programs/y-2025/index.html',
    'study-programs/y-2026/index.html',
    'vahovi-koefitsiienty/index.html',
  ];

  for (const route of routes) {
    assert.match(read(path.join(projectRoot, route)), /css\/components\/registry-blocks\.css/, route);
  }

  assert.match(registryCss, /\.docs-registry-shell/);
  assert.match(registryCss, /\.od-registry/);
  assert.match(registryCss, /\.schedule-directory/);
  assert.match(registryCss, /\.rules-routes-card/);
  assert.match(registryCss, /\.sc-registry-card/);
  assert.match(registryCss, /\.coeff-directory-shell/);
  assert.match(registryCss, /\.ow-directory/);
  assert.match(registryCss, /\.registry-directory/);
  assert.match(registryCss, /\.registry-directory__table-scroll/);
  assert.match(registryCss, /\.registry-directory__footer/);
  assert.match(registryCss, /border-radius:\s*var\(--registry-block-radius\)/);
  assert.match(registryCss, /overflow:\s*hidden !important/);
});

test('open-days registry and news archive spacing keep their route-level contracts', () => {
  const openDaysCss = read(path.join(projectRoot, 'css/pages/open-days.css'));
  const actionCss = read(path.join(projectRoot, 'css/components/buttons.css'));
  const newsCss = read(path.join(projectRoot, 'css/pages/news.css'));
  const openDays = read(path.join(projectRoot, 'dni-vidkrytykh-dverei/index.html'));
  const news = read(path.join(projectRoot, 'vsi-novyny/index.html'));

  assert.match(openDaysCss, /od-registry > \.od-table[\s\S]*margin:\s*0 !important/);
  assert.match(openDaysCss, /od-registry > \.od-table[\s\S]*border-radius:\s*0 !important/);
  assert.match(openDaysCss, /od-registry \.od-table-head[\s\S]*background:\s*#f5f6f8 !important/);
  assert.match(openDays, /registry-blocks\.css\?v=20260716-3[\s\S]*open-days\.css\?v=20260716-consultation-motion-1/);

  const consultation = openDays.match(/<section[^>]*id="open-days-consultation"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(consultation);
  assert.doesNotMatch(consultation, /<p\b/);
  assert.equal((consultation.match(/site-action-button/g) || []).length, 3);
  assert.match(consultation, /site-action-group--underlined/);
  assert.match(actionCss, /site-action-group--underlined[\s\S]*:hover::after[\s\S]*transform:\s*scaleX\(1\)/);

  assert.match(newsCss, /page-intro-card \+ \.news-modern-registry[\s\S]*margin-top:\s*24px/);
  assert.match(news, /main\.css\?v=20260717-action-motion-1/);
});

test('unified registry framing does not redefine table-cell geometry', () => {
  const registryCss = read(path.join(projectRoot, 'css/components/registry-blocks.css'));
  assert.doesNotMatch(registryCss, /grid-template-columns\s*:/);
  assert.doesNotMatch(registryCss, /table-layout\s*:/);
  assert.doesNotMatch(registryCss, /border-collapse\s*:/);
  assert.doesNotMatch(registryCss, /(?:^|[,>{+~\s])(?:th|td|col)(?=[.#:[>{+~\s,])/m);
});

test('table and search normalization includes accessibility and empty states', () => {
  const adapter = read(path.join(projectRoot, 'js/modules/system-ui.js'));
  const dataCss = read(path.join(projectRoot, 'css/components/data-system.css'));
  assert.match(adapter, /setAttribute\('scope', 'col'\)/);
  assert.match(adapter, /setAttribute\('scope', 'row'\)/);
  assert.match(adapter, /ensureSemanticTableHead/);
  assert.match(adapter, /field\.addEventListener\('search'/);
  assert.match(dataCss, /input:-webkit-autofill/);
  assert.match(dataCss, /\.ui-empty-state/);
  assert.match(dataCss, /overflow-wrap: anywhere/);
});

test('sidebar has one shared implementation and reduced-motion behavior', () => {
  const chrome = read(path.join(projectRoot, 'js/components/site-chrome.js'));
  const adapter = read(path.join(projectRoot, 'js/modules/system-ui.js'));
  const css = read(path.join(projectRoot, 'css/components/site-shell-behavior.css'));
  assert.match(chrome, /data-site-sidebar/);
  assert.match(adapter, /applicant-sidebar-collapsed/);
  assert.match(adapter, /is-sidebar-collapsed/);
  assert.match(css, /\.is-mobile-open/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  for (const file of filesByExtension('.js')) {
    assert.doesNotMatch(read(file), /(?:const|function)\s+createSideNav\b/, relative(file));
  }
});



test('sidebar width transition uses interpolable fixed dimensions', () => {
  const css = read('css/components/site-shell-behavior.css');
  assert.match(css, /grid-template-columns:\s*280px minmax\(0, 1fr\)/);
  assert.match(css, /\.is-sidebar-collapsed[\s\S]*grid-template-columns:\s*132px minmax\(0, 1fr\)/);
  assert.match(css, /:where\(\.faq-side-nav, \.unified-side-nav\)[\s\S]*width:\s*280px !important/);
  assert.match(css, /\.is-collapsed[\s\S]*width:\s*132px !important/);
  assert.match(css, /width 320ms cubic-bezier\(0\.22, 1, 0\.36, 1\)/);
});

test('all HTML routes retain one site shell and one main module', () => {
  const pages = filesByExtension('.html');
  assert.ok(pages.length > 0);
  for (const file of pages) {
    const source = read(file);
    assert.equal((source.match(/<site-header\b/gi) || []).length, 1, relative(file));
    assert.equal((source.match(/<site-footer\b/gi) || []).length, 1, relative(file));
    assert.equal((source.match(/<script\b[^>]*\bsrc=["'][^"']*js\/main\.js(?:\?[^"']*)?["'][^>]*>/gi) || []).length, 1, relative(file));
  }
});


test('FAQ covers the main applicant service pages and contains no obsolete PhD campaign link', () => {
  const faq = read(path.join(projectRoot, 'faq/index.html'));
  const faqScript = read(path.join(projectRoot, 'js/pages/faq.js'));
  assert.equal((faq.match(/data-faq-item=""/g) || []).length, 29);
  assert.match(faq, /data-faq-group="services"/);
  assert.match(faq, /href="\.\.\/documents\/index\.html"/);
  assert.match(faq, /href="\.\.\/special-conditions\/index\.html"/);
  assert.match(faq, /href="\.\.\/vahovi-koefitsiienty\/index\.html"/);
  assert.doesNotMatch(faq, /Aspirantura_2024|vstupna-kampaniya-2022/);
  assert.match(faqScript, /\['general', 'services', 'bachelor', 'master', 'phd'\]/);
});

test('reset controls use idempotent normalization and finite motion', () => {
  const adapter = read(path.join(projectRoot, 'js/modules/system-ui.js'));
  const motion = read(path.join(projectRoot, 'js/modules/filter-motion.js'));
  const dataCss = read(path.join(projectRoot, 'css/components/data-system.css'));
  const uiContractCss = read(path.join(projectRoot, 'css/components/shared-ui-contract.css'));

  assert.match(adapter, /if \(button\.firstElementChild !== icon\) button\.insertBefore\(icon, button\.firstChild\)/);
  assert.match(motion, /const RESET_MOTION_DURATION = 680/);
  assert.match(dataCss, /transform: rotate\(-180deg\)/);
  assert.doesNotMatch(dataCss, /data-reset-hover-spin/);
  assert.doesNotMatch(dataCss, /data-reset[^;{}]*infinite/i);
  assert.match(uiContractCss, /animation: reset-click-turn 620ms/);
  assert.match(uiContractCss, /prefers-reduced-motion: reduce/);
});

test('reset controls are visible only while nearby filter controls differ from defaults', () => {
  const main = read(path.join(projectRoot, 'js/main.js'));
  const visibility = read(path.join(projectRoot, 'js/modules/filter-reset-visibility.js'));
  const uiContractCss = read(path.join(projectRoot, 'css/components/shared-ui-contract.css'));

  assert.match(main, /filter-reset-visibility\.js/);
  assert.match(visibility, /const isControlActive/);
  assert.match(visibility, /option\.defaultSelected/);
  assert.match(visibility, /control\.checked !== control\.defaultChecked/);
  assert.match(visibility, /button\.classList\.toggle\('is-visible', isVisible\)/);
  assert.match(visibility, /button\.hidden = !isVisible/);
  assert.match(uiContractCss, /:not\(\.is-visible\)[\s\S]*display: none !important/);
});


test('every route is free of duplicated inline implementation blocks', () => {
  const pages = filesByExtension('.html');
  let studyProgramRoutes = 0;
  for (const file of pages) {
    const source = read(file);
    assert.doesNotMatch(source, /<style\b/i, relative(file));
    assert.doesNotMatch(source, /<script\b(?![^>]*\bsrc=)/i, relative(file));
    assert.match(source, /css\/components\/shared-ui-contract\.css/, relative(file));
    assert.doesNotMatch(source, /css\/components\/pagination-reset\.css/, relative(file));
    if (/study-programs\//.test(relative(file))) {
      studyProgramRoutes += 1;
      assert.match(source, /js\/modules\/content-boot\.js/);
      assert.match(source, /css\/components\/registry-directory\.css/);
    }
  }
  assert.equal(studyProgramRoutes, 3);
});



test('page action links match the documents interaction contract without outlined buttons', () => {
  const studyCss = read(path.join(projectRoot, 'css/pages/study-programs.css'));
  const meetingsCss = read(path.join(projectRoot, 'css/pages/meetings.css'));
  const newsCss = read(path.join(projectRoot, 'css/pages/news.css'));
  const homeCss = read(path.join(projectRoot, 'css/pages/home.css'));

  assert.match(studyCss, /registry-directory__action[\s\S]*border:\s*0 !important[\s\S]*background:\s*transparent !important/);
  assert.match(studyCss, /registry-directory__action:hover[\s\S]*text-decoration:\s*underline !important[\s\S]*translateX\(2px\)/);
  assert.match(meetingsCss, /meeting-card-link[\s\S]*border-bottom:\s*0 !important/);
  assert.match(meetingsCss, /meeting-card-link:hover[\s\S]*text-decoration:\s*underline !important[\s\S]*translateX\(2px\)/);
  assert.match(newsCss, /news-material-open[\s\S]*border:\s*0 !important[\s\S]*background:\s*transparent !important/);
  assert.match(newsCss, /news-material-open:hover[\s\S]*text-decoration:\s*underline !important[\s\S]*translateX\(2px\)/);
  const routeActionHover = homeCss.match(/hc9-route-actions \.site-action-button:hover,[\s\S]*?\{([\s\S]*?)\}/)?.[1];
  assert.ok(routeActionHover);
  assert.doesNotMatch(routeActionHover, /inset\s+0\s+3px\s+0\s+#b5121b/);
});

test('registry pagination is implemented once and reused by page registries', () => {
  const shared = read(path.join(projectRoot, 'js/modules/registry-pagination.js'));
  assert.match(shared, /export const renderRegistryPagination/);
  for (const file of [
    'js/pages/documents-registry.js',
    'js/pages/meetings-registry.js',
    'js/pages/news-registry.js',
    'js/pages/special-conditions.js',
    'js/pages/study-programs-directory.js',
  ]) {
    assert.match(read(path.join(projectRoot, file)), /renderRegistryPagination/, file);
  }
});

test('shared registry pagination preserves page and jump behavior', async () => {
  const originalDocument = globalThis.document;
  const originalHTMLElement = globalThis.HTMLElement;

  class FakeElement {
    constructor(tagName) {
      this.tagName = String(tagName).toUpperCase();
      this.children = [];
      this.attributes = new Map();
      this.listeners = new Map();
      this.className = '';
      this.textContent = '';
      this.innerHTML = '';
      this.hidden = false;
      this.disabled = false;
      this.value = '';
    }

    append(...children) {
      children.forEach((child) => {
        child.parentElement = this;
        this.children.push(child);
      });
    }

    replaceChildren(...children) {
      this.children = [];
      this.append(...children);
    }

    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    }

    addEventListener(type, listener) {
      const listeners = this.listeners.get(type) || [];
      listeners.push(listener);
      this.listeners.set(type, listeners);
    }

    emit(type, init = {}) {
      const event = {
        key: '',
        preventDefault() {},
        ...init,
      };
      (this.listeners.get(type) || []).forEach((listener) => listener(event));
    }
  }

  globalThis.HTMLElement = FakeElement;
  globalThis.document = { createElement: (tagName) => new FakeElement(tagName) };

  try {
    const moduleUrl = `${pathToFileURL(path.join(projectRoot, 'js/modules/registry-pagination.js')).href}?test=${Date.now()}`;
    const { renderRegistryPagination } = await import(moduleUrl);
    const changes = [];
    const container = new FakeElement('nav');

    renderRegistryPagination({
      container,
      currentPage: 5,
      totalPages: 10,
      onPageChange: (page) => changes.push(page),
    });

    assert.equal(container.hidden, false);
    assert.equal(container.children.length, 1);
    const controls = container.children[0].children;
    controls[0].emit('click');
    controls.at(-1).emit('click');
    const current = controls.find((control) => control.attributes.get('aria-current') === 'page');
    current.emit('click');
    assert.deepEqual(changes, [4, 6, 5]);

    const labelJump = controls.find((control) => control.tagName === 'LABEL');
    const labelInput = labelJump.children[0];
    labelInput.value = '';
    labelInput.emit('change');
    assert.equal(changes.at(-1), 1);
    assert.equal(labelInput.step, undefined);
    assert.equal(labelInput.autocomplete, undefined);

    const meetingChanges = [];
    renderRegistryPagination({
      container,
      currentPage: 5,
      totalPages: 10,
      jumpVariant: 'form',
      classes: { jump: 'news-page-jump-inline' },
      onPageChange: (page) => meetingChanges.push(page),
    });
    const form = container.children[0].children.find((control) => control.tagName === 'FORM');
    const formInput = form.children[0];
    formInput.value = '0';
    form.emit('submit');
    assert.deepEqual(meetingChanges, []);
    assert.equal(formInput.value, '');
    formInput.value = '7';
    form.emit('submit');
    assert.deepEqual(meetingChanges, [7]);
    assert.equal(formInput.step, '1');
    assert.equal(formInput.autocomplete, 'off');

    renderRegistryPagination({
      container,
      currentPage: 1,
      totalPages: 1,
      onPageChange() {},
    });
    assert.equal(container.hidden, true);
    assert.equal(container.children.length, 0);
  } finally {
    globalThis.document = originalDocument;
    globalThis.HTMLElement = originalHTMLElement;
  }
});


test('page-only behavior is implemented in named modules', () => {
  const feedback = read(path.join(projectRoot, 'forma-zvorotnoho-zviazku/index.html'));
  const meetings = read(path.join(projectRoot, 'zasidannia/index.html'));
  const feedbackModule = read(path.join(projectRoot, 'js/pages/feedback-form.js'));
  const meetingsModule = read(path.join(projectRoot, 'js/pages/meetings-registry.js'));

  assert.match(feedback, /js\/pages\/feedback-form\.js/);
  assert.match(feedbackModule, /account-file-name/);
  assert.match(meetings, /js\/pages\/meetings-registry\.js/);
  assert.match(meetingsModule, /const PAGE_SIZE = 9/);
  assert.match(meetingsModule, /data-meeting-pagination/);
});

test('all source CSS and JavaScript modules are reachable from a route entry point', () => {
  const referenced = new Set();
  for (const file of filesByExtension('.html')) {
    const source = read(file);
    for (const match of source.matchAll(/\b(?:href|src)=["']([^"']+\.(?:css|js)(?:\?[^"']*)?)["']/gi)) {
      const target = resolveLocalReference(file, match[1]);
      if (target) referenced.add(target);
    }
  }
  for (const file of filesByExtension('.css')) {
    for (const match of read(file).matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/gi)) {
      const target = resolveLocalReference(file, match[1]);
      if (target) referenced.add(target);
    }
  }
  for (const file of filesByExtension('.js')) {
    for (const match of read(file).matchAll(/\bimport\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/g)) {
      const target = resolveLocalReference(file, match[1]);
      if (target) referenced.add(target);
    }
  }

  for (const file of filesByExtension('.css', '.js')) {
    assert.equal(referenced.has(file), true, `orphan source module: ${relative(file)}`);
  }
});

test('obsolete duplicate stylesheets were removed', () => {
  for (const file of [
    'css/components/olympiad-navigation.css',
    'css/pages/contact-directory.css',
    'css/pages/education-centers.css',
    'pages/special-conditions.css',
  ]) {
    assert.equal(fs.existsSync(path.join(projectRoot, file)), false, file);
  }
});
