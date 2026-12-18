// Pointer-tracking liquid glass sheen on interactive cards and callouts.
// Opt-in only on fine pointers when reduced motion is not preferred.

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

if (!prefersReduced.matches && hasFinePointer.matches) {
  const surfaces = document.querySelectorAll('.card, .tier-card, .callout');
  for (const el of surfaces) {
    el.addEventListener(
      'pointermove',
      (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
        el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
      },
      { passive: true }
    );
  }
}
