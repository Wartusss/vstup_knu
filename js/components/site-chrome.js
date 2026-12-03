const MAIN_SCRIPT_SELECTOR =
  'script[src*="/js/main.js"], script[src="js/main.js"], script[src^="../js/main.js"], script[src^="../../js/main.js"], script[src^="../../../js/main.js"]';

const getSiteRoot = () => {
  const script = document.querySelector(MAIN_SCRIPT_SELECTOR);
  if (script?.src) return new URL('../', script.src);
  return new URL('./', document.baseURI);
};

const SITE_ROOT = getSiteRoot();
const siteUrl = (path = '') => new URL(path.replace(/^\/+/, ''), SITE_ROOT).href;

const getRoute = () => {
  const rootPath = SITE_ROOT.pathname.replace(/\/+$/, '/');
  const currentPath = window.location.pathname;
  const relative = currentPath.startsWith(rootPath)
    ? currentPath.slice(rootPath.length)
    : currentPath.replace(/^\/+/, '');
  return relative.replace(/index\.html$/i, '').replace(/\/+$/, '');
};

const routeKey = () => {
  const route = getRoute();
  if (!route) return 'home';
  if (route.startsWith('rules')) return 'rules';
  if (route.startsWith('study-programs')) return 'programs';
  if (route.startsWith('vahovi-koefitsiienty')) return 'coefficients';
  if (route.startsWith('vartist-navchannia-za-kontraktom')) return 'payment';
  if (route.startsWith('special-conditions')) return 'conditions';
  if (route.startsWith('documents')) return 'documents';
  if (route.startsWith('dni-vidkrytykh-dverei')) return 'open-days';
  if (route.startsWith('kontakty-dlia-otrymannia-konsultatsii')) return 'consultations';
  if (route.startsWith('kontakty-i-roztashuvannia-vidbirkovykh-komisii')) return 'commissions';
  if (route.startsWith('orhanizatsiia-roboty-osvitnikh-tsentriv')) return 'centers';
  if (route.startsWith('litsei-shkola-eksterniv')) return 'lyceum';
  if (
    route.startsWith('rozklad') ||
    route.startsWith('polozhennia-pro-olimpiadu-knu') ||
    route.startsWith('olymp-winners')
  )
    return 'olympiads';
  if (route.startsWith('vsi-novyny')) return 'news';
  if (route.startsWith('faq')) return 'faq';
  if (route.startsWith('zasidannia')) return 'meetings';
  if (route.startsWith('forma-zvorotnoho-zviazku')) return 'feedback';
  return '';
};

const headerTemplate = () => `
<header class="site-header" data-site-header id="hdr">
  <div class="site-header-frame">
    <div class="site-header-shell container inner">
      <a aria-label="На головну сторінку" class="logo-wrap site-brand" href="${siteUrl('index.html')}">
        <span aria-hidden="true" class="brand-crest">
          <img alt="" class="knu-logo-img" decoding="async" height="66" src="${siteUrl('assets/logo.png')}" width="66">
        </span>
        <span class="logo-text-block">
          <span class="logo-txt-main">Київський національний<br>університет імені Тараса Шевченка</span>
          <span class="logo-txt-sub"><span>1834</span><span aria-hidden="true" class="brand-sub-separator"></span><span>Приймальна комісія</span></span>
        </span>
      </a>
      <div class="site-header-core">
        <nav aria-label="Головна навігація" class="hdr-nav" id="primary-navigation">
          <ul>
            <li class="dd" data-nav-section="admissions">
              <button aria-controls="admissions-navigation-menu" aria-expanded="false" class="nav-dropdown-toggle" type="button">Вступнику <i aria-hidden="true" class="fa-solid fa-chevron-down"></i></button>
              <div class="dd-menu" id="admissions-navigation-menu">
                <a href="${siteUrl('index.html#route-bachelor')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-solid fa-graduation-cap"></i></span><span class="dd-menu-copy"><strong>Бакалаврат</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('index.html#route-master')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-solid fa-user-graduate"></i></span><span class="dd-menu-copy"><strong>Магістратура</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('index.html#etapy')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-regular fa-calendar-days"></i></span><span class="dd-menu-copy"><strong>Етапи вступу</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('special-conditions/index.html')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-regular fa-star"></i></span><span class="dd-menu-copy"><strong>Спеціальні умови</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('vstup-za-vaucherom/index.html')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-solid fa-ticket"></i></span><span class="dd-menu-copy"><strong>Вступ за ваучером</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('kontakty-dlia-otrymannia-konsultatsii/index.html')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-regular fa-comments"></i></span><span class="dd-menu-copy"><strong>Консультації</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
                <a href="${siteUrl('faq/index.html')}"><span aria-hidden="true" class="dd-menu-icon"><i class="fa-regular fa-circle-question"></i></span><span class="dd-menu-copy"><strong>Поширені запитання</strong></span><i aria-hidden="true" class="fa-solid fa-chevron-right dd-menu-arrow"></i></a>
              </div>
            </li>
            <li><a href="${siteUrl('study-programs/index.html')}">Освітні програми</a></li>
            <li><a href="${siteUrl('rules/index.html')}">Правила прийому</a></li>
            <li><a href="${siteUrl('vsi-novyny/index.html')}">Новини</a></li>
          </ul>
        </nav>
        <div class="hdr-actions">
          <a aria-label="Пошук на сайті" class="hdr-icon" href="${siteUrl('search/index.html')}" title="Пошук"><i aria-hidden="true" class="fa-solid fa-magnifying-glass"></i></a>
          <a class="btn-cab" href="${siteUrl('vkhid/index.html')}"><i aria-hidden="true" class="fa-regular fa-user"></i><span>Особистий кабінет</span></a>
          <button aria-controls="primary-navigation" aria-expanded="false" aria-label="Відкрити меню" class="header-menu-toggle" data-menu-toggle type="button"><span aria-hidden="true" class="menu-toggle-lines"></span></button>
        </div>
      </div>
    </div>
  </div>
  <button aria-label="Закрити меню" class="header-scrim" data-header-scrim tabindex="-1" type="button"></button>
</header>`;

const SIDEBAR_ITEMS = [
  ['home', 'index.html', 'fa-solid fa-house', 'Головна'],
  ['rules', 'rules/index.html', 'fa-regular fa-file-lines', 'Правила прийому'],
  ['programs', 'study-programs/index.html', 'fa-solid fa-list-ul', 'Освітні програми'],
  ['coefficients', 'vahovi-koefitsiienty/index.html', 'fa-solid fa-percent', 'Вагові коефіцієнти'],
  [
    'payment',
    'vartist-navchannia-za-kontraktom/index.html',
    'fa-solid fa-credit-card',
    'Вартість контракту',
  ],
  ['conditions', 'special-conditions/index.html', 'fa-solid fa-star', 'Пільги та квоти'],
  ['documents', 'documents/index.html', 'fa-regular fa-folder-open', 'Документи'],
  [
    'open-days',
    'dni-vidkrytykh-dverei/index.html',
    'fa-solid fa-door-open',
    'Дні відкритих дверей',
  ],
  [
    'consultations',
    'kontakty-dlia-otrymannia-konsultatsii/index.html',
    'fa-solid fa-headset',
    'Консультації',
  ],
  [
    'commissions',
    'kontakty-i-roztashuvannia-vidbirkovykh-komisii/index.html',
    'fa-solid fa-location-dot',
    'Відбіркові комісії',
  ],
  [
    'centers',
    'orhanizatsiia-roboty-osvitnikh-tsentriv-krym-ukraina-ta-donbas-ukraina/index.html',
    'fa-solid fa-building-columns',
    'Освітні центри',
  ],
  ['lyceum', 'litsei-shkola-eksterniv/index.html', 'fa-solid fa-school', 'Ліцей «Школа Екстернів»'],
  ['olympiads', 'rozklad/index.html', 'fa-solid fa-medal', 'Олімпіади'],
  ['news', 'vsi-novyny/index.html', 'fa-solid fa-newspaper', 'Новини'],
  ['faq', 'faq/index.html', 'fa-solid fa-circle-question', 'FAQ'],
  ['meetings', 'zasidannia/index.html', 'fa-solid fa-calendar-check', 'Засідання'],
  ['feedback', 'forma-zvorotnoho-zviazku/index.html', 'fa-solid fa-envelope', 'Форма звернення'],
];

const sidebarTemplate = () => {
  const active = routeKey();
  const items = SIDEBAR_ITEMS.map(([key, path, icon, label]) => {
    const current = key === active;
    return `<li><a${current ? ' aria-current="page" class="is-active"' : ''} href="${siteUrl(path)}"><i aria-hidden="true" class="${icon}"></i><span>${label}</span></a></li>`;
  }).join('');

  return `<aside aria-label="Навігація для вступника" class="faq-side-nav unified-side-nav site-sidebar" data-site-sidebar><button aria-controls="applicant-navigation-list" aria-expanded="true" class="faq-side-title" type="button"><i aria-hidden="true" class="fa-solid fa-sitemap"></i><span class="sidebar-title-text">Навігація</span><span aria-hidden="true" class="sidebar-toggle-icon"><i class="fa-solid fa-chevron-left"></i></span></button><div class="sidebar-panel"><ul class="faq-side-list" id="applicant-navigation-list">${items}</ul></div></aside>`;
};

const footerTemplate = () => `
<footer id="footer">
  <div class="container">
    <div class="ft-grid unified-footer-grid">
      <div class="ft-col ft-brand-col">
        <a aria-label="На головну" class="ft-logo" href="${siteUrl('index.html')}">
          <span aria-hidden="true" class="ft-logo-ico"><img alt="" class="knu-logo-img" decoding="async" height="62" src="${siteUrl('assets/logo.png')}" width="62"></span>
          <span class="ft-logo-txt">Київський національний<br>університет імені Тараса Шевченка<small>1834 · UTILITAS, HONOR ET GLORIA</small></span>
        </a>
        <p class="ft-ci"><i class="fa-solid fa-location-dot"></i><span>01601, м. Київ, вул. Володимирська, 60</span></p>
        <p class="ft-ci"><i class="fa-solid fa-phone"></i><span><a href="tel:+380442393133">+380 (44) 239-31-33</a></span></p>
      </div>
      <div class="ft-col"><h4>Корисні посилання</h4><ul><li><a href="${siteUrl('rozklad/index.html')}">Олімпіади</a></li><li><a href="${siteUrl('vartist-navchannia-za-kontraktom/index.html')}">Оплата навчання</a></li><li><a href="${siteUrl('documents/index.html')}">Документи</a></li></ul></div>
      <div class="ft-col"><h4>Ресурси</h4><ul><li><a href="${siteUrl('study-programs/index.html')}">Освітні програми</a></li><li><a href="${siteUrl('faq/index.html')}">FAQ</a></li><li><a href="${siteUrl('vsi-novyny/index.html')}">Новини</a></li></ul></div>
      <div class="ft-col ft-social-col"><h4>Соцмережі</h4><div aria-label="Соціальні мережі" class="ft-socials"><a aria-label="Facebook" href="https://www.facebook.com/kyiv.university" rel="noopener" target="_blank"><i class="fa-brands fa-facebook-f"></i></a><a aria-label="Instagram" href="https://www.instagram.com/knu_uni/" rel="noopener" target="_blank"><i class="fa-brands fa-instagram"></i></a><a aria-label="Telegram" href="https://t.me/knu_ua" rel="noopener" target="_blank"><i class="fa-brands fa-telegram"></i></a></div></div>
    </div>
    <div class="ft-bottom"><div>© 2026 Київський національний університет імені Тараса Шевченка. Усі права захищені.</div></div>
  </div>
</footer>`;

const replaceHost = (host, markup) => {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  const element = template.content.firstElementChild;
  if (element) host.replaceWith(element);
};


const createPageSectionHeader = ({ title, eyebrow = '', icon = '', headingId = '', level = 'h2' }) => {
  const header = document.createElement('div');
  header.className = 'page-section-header unified-info-head site-info-head';

  if (icon) {
    const iconWrap = document.createElement('span');
    iconWrap.className = 'unified-info-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    const iconNode = document.createElement('i');
    iconNode.className = icon;
    iconWrap.append(iconNode);
    header.append(iconWrap);
  }

  if (eyebrow) {
    const eyebrowNode = document.createElement('span');
    eyebrowNode.className = 'page-section-eyebrow rz-kicker';
    eyebrowNode.textContent = eyebrow;
    header.append(eyebrowNode);
  }

  const safeLevel = /^h[2-4]$/.test(level) ? level : 'h2';
  const heading = document.createElement(safeLevel);
  if (headingId) heading.id = headingId;
  heading.textContent = title;
  header.append(heading);
  return header;
};

class PageSectionHeader extends HTMLElement {
  connectedCallback() {
    const title = this.getAttribute('title') || this.textContent.trim();
    if (!title) {
      this.remove();
      return;
    }

    const header = createPageSectionHeader({
      title,
      eyebrow: this.getAttribute('eyebrow') || this.getAttribute('category') || '',
      icon: this.getAttribute('icon') || '',
      headingId: this.getAttribute('heading-id') || '',
      level: this.getAttribute('level') || 'h2',
    });
    this.replaceWith(header);
  }
}

class SiteHeader extends HTMLElement {
  connectedCallback() {
    replaceHost(this, headerTemplate());
  }
}

class ApplicantSidebar extends HTMLElement {
  connectedCallback() {
    replaceHost(this, sidebarTemplate());
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    replaceHost(this, footerTemplate());
  }
}

if (!customElements.get('page-section-header'))
  customElements.define('page-section-header', PageSectionHeader);
if (!customElements.get('site-header')) customElements.define('site-header', SiteHeader);
if (!customElements.get('applicant-sidebar'))
  customElements.define('applicant-sidebar', ApplicantSidebar);
if (!customElements.get('site-footer')) customElements.define('site-footer', SiteFooter);

export { SITE_ROOT, siteUrl, getRoute, routeKey, createPageSectionHeader };
