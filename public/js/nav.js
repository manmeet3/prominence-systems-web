// Responsive site navigation synchronization (no hard-coded breakpoint).
// Measures whether the inline row fits; switches header to `is-wide` and
// manages the native `popover` attribute cleanly.
const header = document.querySelector('.site-header');
const inner = header?.querySelector('.header-inner');
const menu = header?.querySelector('#site-menu');

if (header && inner && menu) {
  let lastCollapsedWidth = 0;

  const updateNavLayout = (force = false) => {
    const isCurrentlyWide = header.classList.contains('is-wide');
    const currentWidth = header.getBoundingClientRect().width;

    // Avoid thrashing by only re-measuring while collapsed when header grows
    if (!force && !isCurrentlyWide && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen = !isCurrentlyWide && menu.matches(':popover-open');

    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menu.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;

    if (fits) {
      lastCollapsedWidth = 0;
    } else {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch {
          // Ignore if popover state already matches
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => updateNavLayout(false));
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener('resize', () => updateNavLayout(false), { passive: true });
  }

  // Initial synchronous check + font-load check
  updateNavLayout(true);
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => updateNavLayout(true));
  }
}
