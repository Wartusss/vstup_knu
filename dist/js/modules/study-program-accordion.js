(() => {
  'use strict';

  const headerFor = (item) => item.querySelector('.accordion-item-header');
  const bodyFor = (item) => item.querySelector('.accordion-item-body');

  const clearAccordionAnimation = (body) => {
    body.removeEventListener('transitionend', body._studyAccordionEnd);
    body._studyAccordionEnd = null;
  };

  const setBodyDisplay = (body, value) => {
    body.style.setProperty('display', value, 'important');
  };

  const finishOpen = (item, body) => {
    item.classList.remove('is-opening');
    body.style.removeProperty('height');
    body.style.removeProperty('opacity');
    body.style.removeProperty('transform');
    body.style.removeProperty('pointer-events');
    setBodyDisplay(body, 'block');
    clearAccordionAnimation(body);
  };

  const finishClose = (item, body) => {
    item.classList.remove('is-open', 'active', 'is-closing');
    body.hidden = true;
    setBodyDisplay(body, 'none');
    body.style.removeProperty('height');
    body.style.removeProperty('opacity');
    body.style.removeProperty('transform');
    body.style.removeProperty('pointer-events');
    clearAccordionAnimation(body);
  };

  const setOpen = (item, open, instant = false) => {
    const header = headerFor(item);
    const body = bodyFor(item);
    if (header) header.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!body) {
      item.classList.toggle('is-open', open);
      item.classList.toggle('active', open);
      return;
    }

    clearAccordionAnimation(body);
    item.classList.remove('is-opening', 'is-closing');

    if (open) {
      body.hidden = false;
      setBodyDisplay(body, 'block');
      item.classList.add('is-open', 'active', 'is-opening');

      if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finishOpen(item, body);
        return;
      }

      body.style.setProperty('height', '0px');
      body.style.setProperty('opacity', '0');
      body.style.setProperty('transform', 'translateY(-6px)');
      body.style.setProperty('pointer-events', 'none');
      body.offsetHeight;

      requestAnimationFrame(() => {
        body.style.setProperty('height', `${body.scrollHeight}px`);
        body.style.setProperty('opacity', '1');
        body.style.setProperty('transform', 'translateY(0)');
        body.style.setProperty('pointer-events', 'auto');
      });

      body._studyAccordionEnd = (event) => {
        if (event.target !== body || event.propertyName !== 'height') return;
        finishOpen(item, body);
      };
      body.addEventListener('transitionend', body._studyAccordionEnd);
      return;
    }

    if (!item.classList.contains('is-open') && body.hidden) return;

    body.hidden = false;
    setBodyDisplay(body, 'block');
    item.classList.add('is-closing');

    if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose(item, body);
      return;
    }

    body.style.setProperty('height', `${body.scrollHeight}px`);
    body.style.setProperty('opacity', '1');
    body.style.setProperty('transform', 'translateY(0)');
    body.style.setProperty('pointer-events', 'none');
    body.offsetHeight;

    requestAnimationFrame(() => {
      body.style.setProperty('height', '0px');
      body.style.setProperty('opacity', '0');
      body.style.setProperty('transform', 'translateY(-6px)');
    });

    body._studyAccordionEnd = (event) => {
      if (event.target !== body || event.propertyName !== 'height') return;
      finishClose(item, body);
    };
    body.addEventListener('transitionend', body._studyAccordionEnd);
  };

  const initStudyProgramAccordions = () => {
    const root = document.querySelector('.study-programs-page .accordion');
    if (!root) return;

    const items = Array.from(root.querySelectorAll(':scope > .accordion-item'));
    if (!items.length) return;

    items.forEach((item, index) => {
      const header = headerFor(item);
      const body = bodyFor(item);
      if (!header || !body) return;

      const id = body.id || `study-program-group-${index + 1}`;
      body.id = id;
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-controls', id);

      const startsOpen = item.classList.contains('is-open') || item.classList.contains('active');
      setOpen(item, startsOpen, true);

      const toggle = () => setOpen(item, !item.classList.contains('is-open'));
      header.addEventListener('click', toggle);
      header.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        toggle();
      });
    });

    document
      .querySelectorAll('.study-programs-page .program-search-panel input.for-accordion')
      .forEach((input) => {
        input.addEventListener('input', () => {
          const query = (input.value || '').trim();
          items.forEach((item) => {
            if (item.hidden) return;
            if (query.length > 0) setOpen(item, true, true);
          });
        });
      });
  };

  document.addEventListener('DOMContentLoaded', initStudyProgramAccordions);
})();
