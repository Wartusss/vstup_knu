(function () {
  function getDecodedHash() {
    try {
      return decodeURIComponent(window.location.hash || '').replace(/^#/, '');
    } catch (error) {
      return (window.location.hash || '').replace(/^#/, '');
    }
  }

  function ensureVisible(target) {
    var current = target;
    while (current && current !== document.body) {
      if (current.hidden) current.hidden = false;
      if (current.classList && current.classList.contains('accordion-item')) {
        current.classList.add('is-open', 'active');
        current.classList.remove('is-closing');
        var header = current.querySelector('.accordion-item-header');
        var body = current.querySelector('.accordion-item-body');
        if (header) header.setAttribute('aria-expanded', 'true');
        if (body) {
          body.hidden = false;
          body.style.setProperty('display', 'block', 'important');
          body.style.removeProperty('height');
          body.style.removeProperty('opacity');
          body.style.removeProperty('transform');
          body.style.removeProperty('pointer-events');
        }
      }
      current = current.parentElement;
    }
  }

  function openProgramFromHash() {
    if (!document.body.classList.contains('study-programs-page')) return;
    var hash = getDecodedHash();
    if (!hash) return;

    var target = document.getElementById(hash);
    if (!target) return;

    ensureVisible(target);

    document
      .querySelectorAll('.is-anchor-target, tr.study-program.is-target')
      .forEach(function (node) {
        node.classList.remove('is-anchor-target', 'is-target');
      });
    target.classList.add('is-anchor-target');
    if (target.classList.contains('study-program')) target.classList.add('is-target');

    var scrollTarget = target.classList.contains('study-program')
      ? target
      : target.closest('.accordion-item') || target;
    var scrollNow = function () {
      ensureVisible(target);
      scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    setTimeout(scrollNow, 80);
    setTimeout(scrollNow, 350);
    setTimeout(scrollNow, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', openProgramFromHash);
  } else {
    openProgramFromHash();
  }
  window.addEventListener('load', openProgramFromHash);
  window.addEventListener('hashchange', openProgramFromHash);
})();
