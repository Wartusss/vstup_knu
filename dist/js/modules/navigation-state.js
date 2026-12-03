import { normalizePath } from './path-utils.js';

(() => {
  'use strict';

  const linkInfo = (link) => {
    const href = link.getAttribute('href') || '';
    if (!href || href === '#') return null;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return null;
    try {
      return new URL(href, window.location.href);
    } catch {
      return null;
    }
  };

  const currentPath = () => normalizePath(window.location.pathname);

  const isSamePageAnchor = (link) => {
    const url = linkInfo(link);
    if (!url || url.origin !== window.location.origin) return false;
    return normalizePath(url.pathname) === currentPath() && Boolean(url.hash);
  };

  const isCurrentPageLink = (link) => {
    const url = linkInfo(link);
    if (!url || url.origin !== window.location.origin) return false;
    const linkPath = normalizePath(url.pathname);
    if (linkPath !== currentPath()) return false;

    if (url.hash) return false;

    return true;
  };

  const setCurrentStates = () => {
    document.querySelectorAll('#hdr .hdr-nav a, .page-hero a, .faq-side-nav a').forEach((link) => {
      const current = isCurrentPageLink(link);
      link.classList.toggle('is-current', current);
      if (current)
        link.setAttribute(
          'aria-current',
          link.closest('#hdr') || link.closest('.faq-side-nav') ? 'page' : 'location',
        );
      else if (
        link.getAttribute('aria-current') === 'page' ||
        link.getAttribute('aria-current') === 'location'
      )
        link.removeAttribute('aria-current');
    });

    document.querySelectorAll('.page-hero a[href]').forEach((link) => {
      if (!isSamePageAnchor(link)) return;
      link.classList.remove('is-current');
      if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
    });
  };

  const initInteractionStates = () => {
    setCurrentStates();
    window.addEventListener('hashchange', setCurrentStates);
    window.addEventListener('popstate', setCurrentStates);

    document.querySelectorAll('a[href], button').forEach((item) => {
      item.addEventListener(
        'pointerdown',
        () => {
          item.dataset.interactionActive = 'true';
        },
        { passive: true },
      );
      ['pointerup', 'pointercancel', 'mouseleave', 'blur'].forEach((eventName) => {
        item.addEventListener(
          eventName,
          () => {
            delete item.dataset.interactionActive;
          },
          { passive: true },
        );
      });
    });

    document.querySelectorAll('.page-hero a[href]').forEach((link) => {
      link.addEventListener('click', () => {
        if (isSamePageAnchor(link)) {
          link.classList.remove('is-current');
          if (link.getAttribute('aria-current') === 'location')
            link.removeAttribute('aria-current');
          return;
        }
        setCurrentStates();
      });
    });
  };

  document.addEventListener('DOMContentLoaded', initInteractionStates);
})();
