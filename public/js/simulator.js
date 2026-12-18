// Interactive 4-Boundary Containment Simulator (WAI-ARIA tabs + sequential pulse replay)
// Respects prefers-reduced-motion and supports hidden="until-found" beforematch sync.

const sim = document.querySelector('[data-simulator]');

if (sim) {
  const tabs = [...sim.querySelectorAll('[role="tab"]')];
  const panels = [...sim.querySelectorAll('[role="tabpanel"]')];
  const replayBtn = sim.querySelector('[data-sim-replay]');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pulseTimers = [];

  const clearTimers = () => {
    for (const t of pulseTimers) clearTimeout(t);
    pulseTimers = [];
  };

  const animatePanel = (panel) => {
    clearTimers();
    if (!panel || prefersReduced.matches) return;
    const nodes = [...panel.querySelectorAll('[data-sim-node]')];
    nodes.forEach((n) => n.classList.remove('is-pulsing'));

    nodes.forEach((node, idx) => {
      const timer = setTimeout(() => {
        node.classList.remove('is-pulsing');
        // Force reflow so replay reliably restarts the keyframe
        void node.offsetWidth;
        node.classList.add('is-pulsing');
      }, idx * 140);
      pulseTimers.push(timer);
    });
  };

  const selectTab = (targetTab, { focus = false, animate = true } = {}) => {
    const targetId = targetTab.dataset.simTab;
    let activePanel = null;

    for (const tab of tabs) {
      const selected = tab === targetTab;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
    }

    for (const panel of panels) {
      const match = panel.dataset.simPanel === targetId;
      if (match) {
        panel.removeAttribute('hidden');
        panel.tabIndex = 0;
        activePanel = panel;
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.removeAttribute('tabindex');
      }
    }

    if (focus) {
      targetTab.focus();
    }

    if (typeof targetTab.scrollIntoView === 'function') {
      targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    if (animate && activePanel) {
      animatePanel(activePanel);
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab, { focus: false, animate: true }));

    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        selectTab(tabs[nextIdx], { focus: true, animate: true });
      }
    });
  });

  // Sync tab selection if browser find-in-page reveals a hidden="until-found" panel
  panels.forEach((panel) => {
    panel.addEventListener('beforematch', () => {
      const tab = tabs.find((t) => t.dataset.simTab === panel.dataset.simPanel);
      if (tab) selectTab(tab, { focus: false, animate: false });
    });
  });

  replayBtn?.addEventListener('click', () => {
    const activeTab = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    const activePanel = panels.find((p) => p.dataset.simPanel === activeTab?.dataset.simTab);
    if (activePanel) animatePanel(activePanel);
  });
}
