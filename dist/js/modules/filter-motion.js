import { FILTER_RESET_SELECTOR } from './filter-controls.js';

const RESET_MOTION_DURATION = 680;

const playResetMotion = (button) => {
  if (!(button instanceof HTMLElement)) return;
  button.classList.remove('is-resetting');
  void button.offsetWidth;
  button.classList.add('is-resetting');
  window.setTimeout(() => button.classList.remove('is-resetting'), RESET_MOTION_DURATION);
};

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest(FILTER_RESET_SELECTOR);
  if (!button) return;
  playResetMotion(button);
});
