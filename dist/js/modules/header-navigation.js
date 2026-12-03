import { normalizePath } from './path-utils.js';

(() => {
  'use strict';

  const MOBILE_BREAKPOINT = '(max-width: 1320px)';
  const HOVER_CLOSE_DELAY = 170;

  const initHeaderNavigation = () => {
    const header = document.querySelector('[data-site-header]');
    if (!header) return;

    const nav = header.querySelector('#primary-navigation');
    const menuToggle = header.querySelector('[data-menu-toggle]');
    const scrim = header.querySelector('[data-header-scrim]');
    const dropdowns = Array.from(header.querySelectorAll('.dd'));
    const mobileQuery = window.matchMedia(MOBILE_BREAKPOINT);
    const closeTimers = new WeakMap();
    let pointerInteraction = false;

                                                                              
                                                                            
    nav
      ?.querySelectorAll(':scope > ul > li > a, :scope > ul > li > .nav-dropdown-toggle')
      .forEach((control) => {
        if (control.querySelector(':scope > .nav-motion-line')) return;
        const line = document.createElement('span');
        line.className = 'nav-motion-line';
        line.setAttribute('aria-hidden', 'true');
        control.append(line);
      });

    document.addEventListener(
      'pointerdown',
      () => {
        pointerInteraction = true;
      },
      { capture: true, passive: true },
    );

    const endPointerInteraction = () => {
      window.setTimeout(() => {
        pointerInteraction = false;
      }, 0);
    };
    document.addEventListener('pointerup', endPointerInteraction, {
      capture: true,
      passive: true,
    });
    document.addEventListener('pointercancel', endPointerInteraction, {
      capture: true,
      passive: true,
    });

                                                                            
                                                                            
                                   
    if (scrim && scrim.parentElement === header) {
      const headerHost = header.closest('site-header');
      (headerHost || header).before(scrim);
    }

    const clearCloseTimer = (dropdown) => {
      const timer = closeTimers.get(dropdown);
      if (timer) window.clearTimeout(timer);
      closeTimers.delete(dropdown);
    };

    const setDropdown = (dropdown, open) => {
      const toggle = dropdown?.querySelector('.nav-dropdown-toggle');
      if (!dropdown || !toggle) return;

      clearCloseTimer(dropdown);
      const shouldOpen = Boolean(open);
      dropdown.classList.toggle('is-open', shouldOpen);
      toggle.setAttribute('aria-expanded', String(shouldOpen));
    };

    const closeDropdowns = (except = null) => {
      dropdowns.forEach((dropdown) => {
        if (dropdown !== except) setDropdown(dropdown, false);
      });
    };

    const scheduleDropdownClose = (dropdown) => {
      clearCloseTimer(dropdown);
      if (mobileQuery.matches) return;

      const timer = window.setTimeout(() => {
        if (!dropdown.matches(':hover') && !dropdown.contains(document.activeElement)) {
          setDropdown(dropdown, false);
        }
      }, HOVER_CLOSE_DELAY);

      closeTimers.set(dropdown, timer);
    };

    const setMenu = (open, { restoreFocus = false } = {}) => {
      if (!menuToggle || !nav) return;

      const shouldOpen = Boolean(open) && mobileQuery.matches;
      header.classList.toggle('is-menu-open', shouldOpen);
      document.body.classList.toggle('header-menu-open', shouldOpen);
      menuToggle.setAttribute('aria-expanded', String(shouldOpen));
      menuToggle.setAttribute('aria-label', shouldOpen ? 'Закрити меню' : 'Відкрити меню');

      if (mobileQuery.matches) {
        nav.setAttribute('aria-hidden', String(!shouldOpen));
        if ('inert' in nav) nav.inert = !shouldOpen;
      } else {
        nav.removeAttribute('aria-hidden');
        if ('inert' in nav) nav.inert = false;
      }

      if (!shouldOpen) {
        closeDropdowns();
        if (restoreFocus) menuToggle.focus({ preventScroll: true });
      }
    };

    const updateSectionState = () => {
      if (!nav) return;

      const path = normalizePath(window.location.pathname);
      const topLinks = Array.from(nav.querySelectorAll(':scope > ul > li > a[href]'));
      const admissions = nav.querySelector('[data-nav-section="admissions"]');

      topLinks.forEach((link) => {
        if (link.dataset.sectionCurrent === 'true') {
          link.classList.remove('is-current');
          link.removeAttribute('aria-current');
          delete link.dataset.sectionCurrent;
        }
      });

      const sectionRules = [
        { prefixes: ['/study-programs'], hrefPart: 'study-programs/' },
        { prefixes: ['/rules'], hrefPart: 'rules/' },
        { prefixes: ['/vsi-novyny'], hrefPart: 'vsi-novyny/' },
      ];

      let hasGlobalSection = false;
      sectionRules.forEach(({ prefixes, hrefPart }) => {
        if (!prefixes.some((prefix) => path.startsWith(prefix))) return;
        const link = topLinks.find((candidate) =>
          (candidate.getAttribute('href') || '').includes(hrefPart),
        );
        if (!link) return;

        hasGlobalSection = true;
        link.classList.add('is-current');
        link.setAttribute('aria-current', 'location');
        link.dataset.sectionCurrent = 'true';
      });

      if (admissions) {
        const currentChild = admissions.querySelector(
          '.dd-menu a.is-current, .dd-menu a[aria-current="page"], .dd-menu a[aria-current="location"]',
        );

        const admissionsPrefixes = [
          '/',
          '/special-conditions',
          '/vstup-za-vaucherom',
          '/kontakty-dlia-otrymannia-konsultatsii',
          '/faq',
          '/dni-vidkrytykh-dverei',
          '/orhanizatsiia-roboty-osvitnikh-tsentriv-krym-ukraina-ta-donbas-ukraina',
          '/vahovi-koefitsiienty',
          '/vartist-navchannia-za-kontraktom',
          '/statistics-bachelor',
          '/statistics-master',
          '/rozklad',
          '/polozhennia-pro-olimpiadu-knu',
          '/olymp-winners',
        ];

        const admissionsSection = admissionsPrefixes.some((prefix) =>
          prefix === '/' ? path === '/' : path.startsWith(prefix),
        );

        admissions.classList.toggle(
          'is-current',
          Boolean(currentChild) || (!hasGlobalSection && admissionsSection),
        );
      }
    };

    const updateMode = () => {
      dropdowns.forEach(clearCloseTimer);
      setMenu(false);

      if (!mobileQuery.matches && nav) {
        nav.removeAttribute('aria-hidden');
        if ('inert' in nav) nav.inert = false;
      }
    };

    menuToggle?.addEventListener('click', () => {
      setMenu(!header.classList.contains('is-menu-open'));
    });

    scrim?.addEventListener('click', () => setMenu(false, { restoreFocus: true }));

    dropdowns.forEach((dropdown) => {
      dropdown.addEventListener('pointerenter', () => {
        if (mobileQuery.matches) return;
        clearCloseTimer(dropdown);
        closeDropdowns(dropdown);
        setDropdown(dropdown, true);
      });

      dropdown.addEventListener('pointerleave', () => {
        scheduleDropdownClose(dropdown);
      });

      dropdown.addEventListener('focusin', () => {
        clearCloseTimer(dropdown);
        if (pointerInteraction) return;
        closeDropdowns(dropdown);
        setDropdown(dropdown, true);
      });

      dropdown.addEventListener('focusout', () => {
        window.setTimeout(() => {
          if (!dropdown.contains(document.activeElement)) scheduleDropdownClose(dropdown);
        }, 0);
      });
    });

    nav?.addEventListener('click', (event) => {
      const toggle = event.target.closest('.nav-dropdown-toggle');
      if (toggle) {
        event.preventDefault();
        const dropdown = toggle.closest('.dd');
        if (!dropdown) return;

        const nextState = mobileQuery.matches ? !dropdown.classList.contains('is-open') : true;
        closeDropdowns(dropdown);
        setDropdown(dropdown, nextState);
        return;
      }

      const link = event.target.closest('a[href]');
      if (!link) return;
      if (mobileQuery.matches) setMenu(false);
    });

    document.addEventListener('pointerdown', (event) => {
      if (!header.contains(event.target)) {
        closeDropdowns();
        if (header.classList.contains('is-menu-open')) setMenu(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;

      const menuWasOpen = header.classList.contains('is-menu-open');
      closeDropdowns();
      if (menuWasOpen) setMenu(false, { restoreFocus: true });
    });

    const updateScrollState = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
    };

    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('hashchange', () => queueMicrotask(updateSectionState));
    window.addEventListener('popstate', () => queueMicrotask(updateSectionState));
    updateScrollState();

    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', updateMode);
    } else {
      mobileQuery.addListener(updateMode);
    }

    queueMicrotask(updateSectionState);
    updateMode();
  };

  document.addEventListener('DOMContentLoaded', initHeaderNavigation);
})();
