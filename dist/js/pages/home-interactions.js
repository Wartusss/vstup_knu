const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let revealObserver = null;

function observeRevealItems(root = document) {
  const items = [...root.querySelectorAll('[data-reveal]:not(.is-visible)')];
  if (!items.length) return;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px' },
    );
  }

  items.forEach((item) => revealObserver.observe(item));
}

function initTimelineTabs() {
  const tabs = [...document.querySelectorAll('.timeline-tabs [role="tab"]')];
  if (!tabs.length) return;

  const activateTab = (selectedTab) => {
    tabs.forEach((tab) => {
      const active = tab === selectedTab;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (panel) {
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
        if (active) observeRevealItems(panel);
      }
    });
  };

  tabs.forEach((tab, index) => {
    tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      tabs[nextIndex].focus();
      activateTab(tabs[nextIndex]);
    });
  });
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createNewsLink(item, className = '') {
  const link = createElement('a', className);
  link.href = item.href;
  link.textContent = item.title;
  return link;
}

function createMoreLink(item) {
  const link = createElement('a', 'news-more');
  link.href = item.href;
  link.append('Детальніше ');
  const icon = createElement('i', 'fa-solid fa-arrow-right');
  icon.setAttribute('aria-hidden', 'true');
  link.append(icon);
  return link;
}

function createTime(item) {
  const time = createElement('time', '', item.dateText || '');
  if (item.iso) time.dateTime = item.iso;
  return time;
}

function createFeatureNews(item) {
  const article = createElement('article', 'news-feature-card');
  article.dataset.reveal = '';

  if (item.image) {
    const image = createElement('img');
    image.src = item.image;
    image.alt = item.imageAlt && item.imageAlt !== 'Новини' ? item.imageAlt : item.title;
    image.loading = 'lazy';
    image.decoding = 'async';
    article.append(image);
  }

  article.append(createTime(item));
  article.append(createElement('span', 'news-card-label', item.topic || item.type || 'Актуально'));
  const title = createElement('h3');
  title.append(createNewsLink(item));
  article.append(title, createMoreLink(item));
  return article;
}

function createHorizontalNews(item) {
  const article = createElement('article', 'news-horizontal-card');
  article.dataset.reveal = '';

  const copy = createElement('div', 'news-horizontal-copy');
  copy.append(createTime(item));
  const title = createElement('h3');
  title.append(createNewsLink(item));
  copy.append(title, createMoreLink(item));
  article.append(copy);

  if (item.image) {
    const image = createElement('img');
    image.src = item.image;
    image.alt = item.imageAlt && item.imageAlt !== 'Новини' ? item.imageAlt : item.title;
    image.loading = 'lazy';
    image.decoding = 'async';
    article.append(image);
  }

  return article;
}

function createStoryNews(item) {
  const article = createElement('article', 'news-story-card');
  article.dataset.reveal = '';

  const meta = createElement('div', 'news-story-meta');
  const icon = createElement(
    'i',
    item.type === 'Подія' ? 'fa-regular fa-calendar' : 'fa-regular fa-newspaper',
  );
  icon.setAttribute('aria-hidden', 'true');
  meta.append(icon, createTime(item));

  const label = createElement('span', 'news-card-label', item.topic || item.type || 'Актуально');
  const title = createElement('h3');
  title.append(createNewsLink(item));
  const summary = createElement(
    'p',
    '',
    item.summary || 'Перегляньте повний матеріал на сторінці новин Приймальної комісії.',
  );
  article.append(meta, label, title, summary, createMoreLink(item));
  return article;
}

async function initHomeNewsFeed() {
  const feed = document.querySelector('[data-news-source]');
  if (!feed) return;

  const source = feed.dataset.newsSource;
  try {
    const response = await fetch(source, {
      credentials: 'same-origin',
      cache: 'no-cache',
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const payload = await response.json();
    const items = (Array.isArray(payload) ? payload : payload.items || [])
      .filter((item) => item && item.title && item.href)
      .sort((a, b) => new Date(b.iso || 0) - new Date(a.iso || 0))
      .slice(0, 4);

    if (!items.length) throw new Error('Порожній реєстр новин');

    const fragment = document.createDocumentFragment();
    fragment.append(createFeatureNews(items[0]));

    const stack = createElement('div', 'news-stack');
    items.slice(1, 3).forEach((item) => stack.append(createHorizontalNews(item)));
    fragment.append(stack);

    if (items[3]) fragment.append(createStoryNews(items[3]));

    feed.replaceChildren(fragment);
    feed.setAttribute('aria-busy', 'false');
    observeRevealItems(feed);
  } catch (error) {
    const fallback = createElement('p', 'home-news-fallback');
    fallback.append('Не вдалося завантажити стрічку. Перейдіть до ');
    const link = createElement('a', '', 'сторінки новин та оголошень');
    link.href = 'vsi-novyny/index.html';
    fallback.append(link, '.');
    feed.replaceChildren(fallback);
    feed.setAttribute('aria-busy', 'false');
    console.warn('Home news feed:', error);
  }
}

function initHeroPointerMotion() {
  const hero = document.querySelector('.admission-hero');
  if (!hero || reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;

  let frame = 0;
  hero.addEventListener('pointermove', (event) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      hero.style.setProperty('--hero-pointer-x', `${x * -8}px`);
      hero.style.setProperty('--hero-pointer-y', `${y * -5}px`);
    });
  });

  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--hero-pointer-x');
    hero.style.removeProperty('--hero-pointer-y');
  });
}

function initHeroRouteSequence() {
  const routeIndex = document.querySelector('.hero-route-index');
  if (!routeIndex) return;

  const routes = [...routeIndex.querySelectorAll('[data-hero-route]')];
  if (routes.length < 2) return;

  const duration = 4400;
  let activeIndex = 0;
  let timer = 0;
  let paused = false;

  const activate = (index, restartTimer = true) => {
    activeIndex = (index + routes.length) % routes.length;
    routeIndex.dataset.activeStep = String(activeIndex);

    routes.forEach((route, routePosition) => {
      const isActive = routePosition === activeIndex;
      route.classList.toggle('is-active', isActive);
      route.setAttribute('aria-current', isActive ? 'true' : 'false');

      if (isActive && restartTimer && !reduceMotion) {
        route.style.setProperty('--hero-route-reset', '0');
        route.classList.remove('is-active');
        void route.offsetWidth;
        route.classList.add('is-active');
      }
    });
  };

  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
  };

  const start = () => {
    if (reduceMotion || paused || timer) return;
    timer = window.setInterval(() => activate(activeIndex + 1), duration);
  };

  routes.forEach((route, index) => {
    route.addEventListener('pointerenter', () => {
      paused = true;
      stop();
      activate(index);
    });

    route.addEventListener('focus', () => {
      paused = true;
      stop();
      activate(index);
    });
  });

  routeIndex.addEventListener('pointerleave', () => {
    paused = false;
    start();
  });

  routeIndex.addEventListener('focusout', (event) => {
    if (routeIndex.contains(event.relatedTarget)) return;
    paused = false;
    start();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  activate(0, false);
  start();
}

function initHeroCampaignStatus() {
  const status = document.querySelector('.hero-campaign-status');
  if (!status) return;

  const lead = status.querySelector('[data-campaign-status-lead]');
  const tail = status.querySelector('[data-campaign-status-tail]');
  if (!lead || !tail) return;

  const parseLocalDate = (value) => {
    if (!value) return null;
    const parts = value.split('-').map((part) => Number(part));
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };

  const pluralizeDays = (days) => {
    const mod10 = days % 10;
    const mod100 = days % 100;
    if (mod10 === 1 && mod100 !== 11) return 'день';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дні';
    return 'днів';
  };

  const formatCountdown = (value) => `${value} ${pluralizeDays(value)}`;
  const setStatus = (leadText, tailText, state = 'active') => {
    lead.textContent = leadText;
    tail.innerHTML = tailText;
    status.classList.remove('is-upcoming', 'is-active', 'is-ended', 'is-info');
    status.classList.add(`is-${state}`);
  };

  const cabinetsStart = parseLocalDate(status.dataset.cabinetsStart || '');
  const applicationsStart = parseLocalDate(status.dataset.applicationsStart || '');
  const applicationsEnd = parseLocalDate(status.dataset.applicationsEnd || '');
  const recommendationsDate = parseLocalDate(status.dataset.recommendationsDate || '');
  const enrollmentDate = parseLocalDate(status.dataset.enrollmentDate || '');

  if (!applicationsStart || !applicationsEnd || !recommendationsDate || !enrollmentDate) return;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayMs = 24 * 60 * 60 * 1000;
  const daysUntil = (targetDate) =>
    Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / dayMs));

  if (cabinetsStart && today < cabinetsStart) {
    const daysLeft = daysUntil(cabinetsStart);
    setStatus(
      'Реєстрація кабінетів стартує незабаром',
      `— до початку реєстрації <b data-campaign-status-count>${formatCountdown(daysLeft)}</b>`,
      'upcoming',
    );
    return;
  }

  if (today < applicationsStart) {
    const daysLeft = daysUntil(applicationsStart);
    setStatus(
      'Подання заяв стартує незабаром',
      `— до початку прийому заяв <b data-campaign-status-count>${formatCountdown(daysLeft)}</b>`,
      'upcoming',
    );
    return;
  }

  if (today < applicationsEnd) {
    const daysLeft = daysUntil(applicationsEnd);
    setStatus(
      'Прийом заяв триває',
      `— до завершення подання документів <b data-campaign-status-count>${formatCountdown(daysLeft)}</b>`,
      'active',
    );
    return;
  }

  if (today < recommendationsDate) {
    const daysLeft = daysUntil(recommendationsDate);
    setStatus(
      'Очікуйте рекомендації',
      `— до оприлюднення рекомендацій <b data-campaign-status-count>${formatCountdown(daysLeft)}</b>`,
      'info',
    );
    return;
  }

  if (today < enrollmentDate) {
    const daysLeft = daysUntil(enrollmentDate);
    setStatus(
      'Триває виконання рекомендацій',
      `— до зарахування <b data-campaign-status-count>${formatCountdown(daysLeft)}</b>`,
      'active',
    );
    return;
  }

  setStatus('Зарахування завершено', '— цей етап вступної кампанії закрито', 'ended');
}

function initContactAddressCopy() {
  const button = document.querySelector('[data-copy-address]');
  if (!button) return;

  const status = document.querySelector('.contact-copy-status');
  const label = button.querySelector('span');
  const originalLabel = label ? label.textContent : 'Копіювати адресу';
  let resetTimer = 0;

  const markCopied = () => {
    window.clearTimeout(resetTimer);
    button.classList.add('is-copied');
    if (label) label.textContent = 'Скопійовано';
    if (status) status.textContent = 'Адресу Приймальної комісії скопійовано.';
    resetTimer = window.setTimeout(() => {
      button.classList.remove('is-copied');
      if (label) label.textContent = originalLabel;
    }, 2400);
  };

  button.addEventListener('click', async () => {
    const address = button.dataset.copyAddress || '';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(address);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = address;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.append(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      markCopied();
    } catch (error) {
      if (status) status.textContent = 'Не вдалося скопіювати адресу. Виділіть її вручну.';
      console.warn('Copy address:', error);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  observeRevealItems();
  initTimelineTabs();
  initHomeNewsFeed();
  initHeroPointerMotion();
  initHeroRouteSequence();
  initHeroCampaignStatus();
  initContactAddressCopy();
});
