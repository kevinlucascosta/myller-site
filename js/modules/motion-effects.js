const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initMotionEffects() {
  if (!finePointer.matches) return;

  const rootStyles = window.getComputedStyle(document.documentElement);
  const tiltRange = Number.parseFloat(rootStyles.getPropertyValue('--motion-tilt-range')) || 1.6;
  const magneticRange =
    Number.parseFloat(rootStyles.getPropertyValue('--motion-magnetic-range')) || 4;

  const orbit = document.createElement('span');
  orbit.className = 'cursor-orbit';
  orbit.setAttribute('aria-hidden', 'true');
  document.body.append(orbit);

  let frame = 0;
  let latestEvent = null;
  let activeCard = null;
  let activeControl = null;

  function clearMotion(element) {
    if (!element) return;
    [
      '--spotlight-x',
      '--spotlight-y',
      '--tilt-x',
      '--tilt-y',
      '--magnetic-x',
      '--magnetic-y',
    ].forEach((property) => element.style.removeProperty(property));
  }

  function reset() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    latestEvent = null;
    clearMotion(activeCard);
    clearMotion(activeControl);
    activeCard = null;
    activeControl = null;
    document.body.classList.remove('has-cursor-orbit');
  }

  function updatePointer(event) {
    if (reduceMotion.matches || (event.pointerType !== 'mouse' && event.pointerType !== 'pen'))
      return;
    latestEvent = event;
    if (frame) return;

    frame = window.requestAnimationFrame(() => {
      frame = 0;
      const pointer = latestEvent;
      if (!pointer || reduceMotion.matches) return;

      orbit.style.setProperty('--cursor-x', `${pointer.clientX}px`);
      orbit.style.setProperty('--cursor-y', `${pointer.clientY}px`);
      document.body.classList.add('has-cursor-orbit');

      const target = pointer.target instanceof window.Element ? pointer.target : null;
      const card = target?.closest('.card');
      if (card !== activeCard) {
        clearMotion(activeCard);
        activeCard = card;
      }
      if (activeCard) {
        const bounds = activeCard.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (pointer.clientX - bounds.left) / bounds.width));
        const y = Math.max(0, Math.min(1, (pointer.clientY - bounds.top) / bounds.height));
        activeCard.style.setProperty('--spotlight-x', `${(x * bounds.width).toFixed(1)}px`);
        activeCard.style.setProperty('--spotlight-y', `${(y * bounds.height).toFixed(1)}px`);
        activeCard.style.setProperty('--tilt-x', `${((x - 0.5) * 2 * tiltRange).toFixed(2)}deg`);
        activeCard.style.setProperty('--tilt-y', `${((0.5 - y) * 2 * tiltRange).toFixed(2)}deg`);
      }

      const control = target?.closest('.btn, .icon-btn, .float-btn, .pill');
      if (control !== activeControl) {
        clearMotion(activeControl);
        activeControl = control;
      }
      if (activeControl) {
        const bounds = activeControl.getBoundingClientRect();
        const x = (pointer.clientX - bounds.left - bounds.width / 2) / bounds.width;
        const y = (pointer.clientY - bounds.top - bounds.height / 2) / bounds.height;
        activeControl.style.setProperty('--magnetic-x', `${(x * magneticRange).toFixed(1)}px`);
        activeControl.style.setProperty('--magnetic-y', `${(y * magneticRange).toFixed(1)}px`);
      }
    });
  }

  document.addEventListener('pointermove', updatePointer, { passive: true });
  document.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  reduceMotion.addEventListener?.('change', () => {
    if (reduceMotion.matches) reset();
  });
}
