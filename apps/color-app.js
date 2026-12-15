(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const STORAGE_KEY = 'poketch_lcd_theme';
  const DEFAULT_THEME_KEY = 'olive';
  const BADGE_DURATION_MS = 750;

  /* ========================================================================
     1. SIX AUTHENTIC MONOCHROME LCD PALETTES
     ======================================================================== */
  const PALETTES = [
    {
      key: 'olive',
      label: 'OLIVE GREEN',
      bg: '#74A868',
      bgEdge: '#629456',
      ink: '#233B1E',
      inkGhost: 'rgba(35, 59, 30, 0.07)',
      border: '#121A10'
    },
    {
      key: 'amber',
      label: 'RETRO AMBER',
      bg: '#D49B35',
      bgEdge: '#BC8424',
      ink: '#382205',
      inkGhost: 'rgba(56, 34, 5, 0.08)',
      border: '#1C1102'
    },
    {
      key: 'ice',
      label: 'ICE BLUE',
      bg: '#72B5C4',
      bgEdge: '#5D9EAE',
      ink: '#0F2E38',
      inkGhost: 'rgba(15, 46, 56, 0.08)',
      border: '#07171C'
    },
    {
      key: 'crimson',
      label: 'CRIMSON RED',
      bg: '#C96565',
      bgEdge: '#B05050',
      ink: '#380D0D',
      inkGhost: 'rgba(56, 13, 13, 0.08)',
      border: '#1C0606'
    },
    {
      key: 'violet',
      label: 'ROYAL VIOLET',
      bg: '#9C80C4',
      bgEdge: '#8669B0',
      ink: '#24133B',
      inkGhost: 'rgba(36, 19, 59, 0.08)',
      border: '#12091E'
    },
    {
      key: 'mono',
      label: 'MONO WHITE',
      bg: '#C9CFC9',
      bgEdge: '#B2B8B2',
      ink: '#1D211D',
      inkGhost: 'rgba(29, 33, 29, 0.07)',
      border: '#0E100E'
    }
  ];

  /* ========================================================================
     2. SCOPED STYLES & CROSS-APP CSS CUSTOM PROPERTY OVERRIDES
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-color-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-color-styles';
    styleEl.textContent = `
      /* Root Theme Custom Properties on .poketch-watch */
      .poketch-watch {
        --poketch-bg: #74A868;
        --poketch-bg-edge: #629456;
        --poketch-ink: #233B1E;
        --poketch-ink-ghost: rgba(35, 59, 30, 0.07);
        --poketch-border: #121A10;
        --lcd-ink: var(--poketch-ink);
        --lcd-ghost: var(--poketch-ink-ghost);
      }

      /* Shared LCD Screen Surface & Border */
      .poketch-watch .poketch-lcd {
        background-color: var(--poketch-bg);
        background-image: radial-gradient(
          circle at 50% 45%,
          var(--poketch-bg) 0%,
          var(--poketch-bg) 58%,
          var(--poketch-bg-edge) 100%
        );
        border-color: var(--poketch-border);
        transition:
          background-color 180ms ease,
          border-color 180ms ease,
          filter 180ms ease;
      }

      /* APP 01: Clock Screen Overrides */
      .poketch-watch .seg {
        background-color: var(--poketch-ink-ghost);
      }

      .poketch-watch .seg.is-on {
        background-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-colon-dot {
        background-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-ground-bar {
        border-top-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-ground-bar::after {
        background-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-mascot {
        color: var(--poketch-ink);
      }

      /* APP 02: Battle History Overrides */
      .poketch-watch #poketch-app-history {
        --ink: var(--poketch-ink);
        --lcd-bg: var(--poketch-bg);
        color: var(--poketch-ink);
      }

      .poketch-watch .poketch-history-header {
        border-bottom-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-history-row {
        border-bottom-color: color-mix(in srgb, var(--poketch-ink) 32%, transparent);
      }

      .poketch-watch .poketch-move-icon {
        color: var(--poketch-ink);
      }

      .poketch-watch .poketch-pill-win {
        background-color: var(--poketch-ink);
        color: var(--poketch-bg);
        border-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-pill-lose {
        color: var(--poketch-ink);
        border-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-pill-draw {
        color: var(--poketch-ink);
      }

      /* APP 03: Counter Overrides */
      .poketch-watch #poketch-app-counter {
        --ink: var(--poketch-ink);
        --lcd-bg: var(--poketch-bg);
        --lcd-ghost: var(--poketch-ink-ghost);
        color: var(--poketch-ink);
      }

      .poketch-watch .poketch-counter-header {
        border-bottom-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-counter-digit .c-seg {
        background-color: var(--poketch-ink-ghost);
      }

      .poketch-watch .poketch-counter-digit .c-seg.is-on {
        background-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-counter-btn {
        border-color: var(--poketch-ink);
      }

      .poketch-watch #poketch-counter-inc {
        background-color: var(--poketch-ink);
        color: var(--poketch-bg);
      }

      .poketch-watch #poketch-counter-reset {
        color: var(--poketch-ink);
      }

      /* Shared Corner Switch Badge */
      .poketch-watch .poketch-app-badge {
        position: absolute;
        right: 5px;
        bottom: 4px;
        z-index: 25;
        padding: 1.5px 4px;
        background-color: var(--poketch-ink);
        color: var(--poketch-bg);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        font-size: 8.5px;
        font-weight: 800;
        letter-spacing: 0.07em;
        line-height: 1;
        border-radius: 2px;
        pointer-events: none;
        opacity: 0;
        transition: opacity 90ms linear;
      }

      .poketch-watch .poketch-app-badge.is-visible {
        opacity: 1;
      }

      /* ====================================================================
         APP 04: POKÉTCH LCD COLOR CHANGER UI (#poketch-app-color)
         ==================================================================== */
      .poketch-watch #poketch-app-color {
        position: relative;
        z-index: 10;
        flex: 1;
        min-height: 0;
        height: 100%;
        width: 100%;
        display: none;
        flex-direction: column;
        justify-content: space-between;
        color: var(--poketch-ink);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        user-select: none;
        overflow: hidden;
      }

      /* Top Header Strip */
      .poketch-watch .poketch-color-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        padding: 4px 7px 3px;
        border-bottom: 1.5px solid var(--poketch-ink);
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.04em;
        line-height: 1.1;
        text-transform: uppercase;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-color-step {
        font-size: 8.5px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }

      /* Active Theme Label & Pixel Icon */
      .poketch-watch .poketch-color-readout {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 4px 6px 2px;
      }

      .poketch-watch .poketch-color-readout.is-shifting {
        animation: poketchToneShift 170ms steps(3, end);
      }

      .poketch-watch .poketch-color-icon {
        width: 14px;
        height: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--poketch-ink);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-color-name {
        font-size: 10.5px;
        font-weight: 900;
        letter-spacing: 0.06em;
        line-height: 1.1;
        text-transform: uppercase;
        white-space: nowrap;
      }

      /* 6-Notch Pokétch Slider Bar & Tactile Step Controls */
      .poketch-watch .poketch-color-slider-wrap {
        display: flex;
        align-items: flex-end;
        gap: 5px;
        padding: 0 7px 8px;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-color-step-btn {
        width: 22px;
        height: 22px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background-color: var(--poketch-ink);
        color: var(--poketch-bg);
        border: 1.5px solid var(--poketch-ink);
        border-radius: 4px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 900;
        line-height: 1;
        cursor: pointer;
        touch-action: manipulation;
        flex-shrink: 0;
        transition: transform 90ms ease, opacity 120ms ease;
      }

      .poketch-watch .poketch-color-step-btn:active,
      .poketch-watch .poketch-color-step-btn.is-pressed {
        transform: translateY(1.5px);
      }

      .poketch-watch .poketch-color-step-btn:focus-visible {
        outline: 2px solid var(--poketch-ink);
        outline-offset: 1px;
      }

      /* Slider Track + Gliding Pixel Triangle Cursor */
      .poketch-watch .poketch-color-track-box {
        position: relative;
        flex: 1;
        min-width: 0;
        padding-top: 10px;
      }

      .poketch-watch .poketch-color-cursor {
        position: absolute;
        top: 0;
        left: 8.3333%;
        width: 10px;
        height: 8px;
        transform: translateX(-50%);
        color: var(--poketch-ink);
        pointer-events: none;
        transition: left 180ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .poketch-watch .poketch-color-track {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        height: 22px;
        border: 1.5px solid var(--poketch-ink);
        border-radius: 3px;
        background-color: transparent;
        overflow: hidden;
      }

      .poketch-watch .poketch-color-notch {
        position: relative;
        height: 100%;
        padding: 0;
        border: none;
        border-right: 1px solid var(--poketch-ink);
        background-color: transparent;
        cursor: pointer;
        touch-action: manipulation;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background-color 140ms ease;
      }

      .poketch-watch .poketch-color-notch:last-child {
        border-right: none;
      }

      .poketch-watch .poketch-color-notch::after {
        content: "";
        width: 3px;
        height: 6px;
        background-color: var(--poketch-ink);
        opacity: 0.45;
      }

      .poketch-watch .poketch-color-notch.is-active {
        background-color: var(--poketch-ink);
      }

      .poketch-watch .poketch-color-notch.is-active::after {
        background-color: var(--poketch-bg);
        opacity: 1;
        height: 8px;
      }

      .poketch-watch .poketch-color-notch:focus-visible {
        outline: 1.5px solid var(--poketch-ink);
        outline-offset: -2px;
      }

      @keyframes poketchToneShift {
        0% {
          opacity: 0.35;
          transform: translateY(-1px);
        }
        100% {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  injectScopedStyles();

  /* ========================================================================
     3. THEME APPLICATION & LOCALSTORAGE PERSISTENCE
     ======================================================================== */
  function readSavedThemeKey() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && PALETTES.some((p) => p.key === saved)) {
        return saved;
      }
    } catch (_) {
      // Ignore storage access errors in restricted contexts
    }
    return DEFAULT_THEME_KEY;
  }

  function saveThemeKey(key) {
    try {
      window.localStorage.setItem(STORAGE_KEY, key);
    } catch (_) {
      // Ignore storage write errors
    }
  }

  let activeThemeIndex = Math.max(
    0,
    PALETTES.findIndex((p) => p.key === readSavedThemeKey())
  );

  function applyPaletteToWatch(palette) {
    watchRoot.style.setProperty('--poketch-bg', palette.bg);
    watchRoot.style.setProperty('--poketch-bg-edge', palette.bgEdge);
    watchRoot.style.setProperty('--poketch-ink', palette.ink);
    watchRoot.style.setProperty('--poketch-ink-ghost', palette.inkGhost);
    watchRoot.style.setProperty('--poketch-border', palette.border);
    watchRoot.dataset.lcdTheme = palette.key;
  }

  // Apply saved theme immediately on load so APP 01 (Clock) reflects it right away
  applyPaletteToWatch(PALETTES[activeThemeIndex]);

  /* ========================================================================
     4. MOUNT COLOR CHANGER VIEW (#poketch-app-color) INSIDE .poketch-lcd
     ======================================================================== */
  const PIXEL_SUNBURST_SVG = `
    <svg viewBox="0 0 14 14" width="14" height="14" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
      <rect x="6" y="0" width="2" height="2" />
      <rect x="6" y="12" width="2" height="2" />
      <rect x="0" y="6" width="2" height="2" />
      <rect x="12" y="6" width="2" height="2" />
      <rect x="2" y="2" width="2" height="2" />
      <rect x="10" y="2" width="2" height="2" />
      <rect x="2" y="10" width="2" height="2" />
      <rect x="10" y="10" width="2" height="2" />
      <rect x="5" y="4" width="4" height="6" />
      <rect x="4" y="5" width="6" height="4" />
    </svg>
  `;

  const PIXEL_CURSOR_SVG = `
    <svg viewBox="0 0 10 8" width="10" height="8" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
      <rect x="0" y="0" width="10" height="2" />
      <rect x="1" y="2" width="8" height="2" />
      <rect x="3" y="4" width="4" height="2" />
      <rect x="4" y="6" width="2" height="2" />
    </svg>
  `;

  const notchesMarkup = PALETTES.map(
    (palette, idx) => `
      <button
        type="button"
        class="poketch-color-notch"
        data-theme-index="${idx}"
        aria-label="Select ${palette.label} LCD Theme (${idx + 1} of ${PALETTES.length})"
      ></button>
    `
  ).join('');

  const colorScreenEl = document.createElement('div');
  colorScreenEl.id = 'poketch-app-color';
  colorScreenEl.setAttribute('role', 'region');
  colorScreenEl.setAttribute('aria-label', 'Pokétch LCD Color Changer');
  colorScreenEl.style.display = 'none';
  colorScreenEl.innerHTML = `
    <div class="poketch-color-header">
      <span>LCD TONE</span>
      <span id="poketch-color-step" class="poketch-color-step">1/6</span>
    </div>
    <div id="poketch-color-readout" class="poketch-color-readout" role="status" aria-live="polite">
      <span class="poketch-color-icon">${PIXEL_SUNBURST_SVG}</span>
      <span id="poketch-color-name" class="poketch-color-name">OLIVE GREEN</span>
      <span class="poketch-color-icon">${PIXEL_SUNBURST_SVG}</span>
    </div>
    <div class="poketch-color-slider-wrap">
      <button
        type="button"
        id="poketch-color-prev"
        class="poketch-color-step-btn"
        aria-label="Previous LCD Color Theme"
      >&lt;</button>
      <div class="poketch-color-track-box">
        <div id="poketch-color-cursor" class="poketch-color-cursor">${PIXEL_CURSOR_SVG}</div>
        <div class="poketch-color-track" role="group" aria-label="LCD Color Notches">
          ${notchesMarkup}
        </div>
      </div>
      <button
        type="button"
        id="poketch-color-next"
        class="poketch-color-step-btn"
        aria-label="Next LCD Color Theme"
      >&gt;</button>
    </div>
  `;
  lcdEl.appendChild(colorScreenEl);

  let appBadgeEl = lcdEl.querySelector('.poketch-app-badge');
  if (!appBadgeEl) {
    appBadgeEl = document.createElement('div');
    appBadgeEl.className = 'poketch-app-badge';
    appBadgeEl.setAttribute('aria-hidden', 'true');
    lcdEl.appendChild(appBadgeEl);
  }

  /* ========================================================================
     5. COLOR CHANGER CONTROLS & TRANSITION FLARE
     ======================================================================== */
  const stepTextEl = colorScreenEl.querySelector('#poketch-color-step');
  const readoutEl = colorScreenEl.querySelector('#poketch-color-readout');
  const themeNameEl = colorScreenEl.querySelector('#poketch-color-name');
  const cursorEl = colorScreenEl.querySelector('#poketch-color-cursor');
  const prevToneBtn = colorScreenEl.querySelector('#poketch-color-prev');
  const nextToneBtn = colorScreenEl.querySelector('#poketch-color-next');
  const notchBtns = Array.from(colorScreenEl.querySelectorAll('.poketch-color-notch'));

  let pingTimeoutId = null;
  let badgeTimeoutId = null;
  let shiftTimeoutId = null;

  function triggerLcdPing() {
    lcdEl.classList.remove('poketch-lcd-ping');
    void lcdEl.offsetWidth;
    lcdEl.classList.add('poketch-lcd-ping');

    if (pingTimeoutId) window.clearTimeout(pingTimeoutId);
    pingTimeoutId = window.setTimeout(() => {
      lcdEl.classList.remove('poketch-lcd-ping');
    }, 180);
  }

  function pressStepFeedback(btnEl) {
    if (!btnEl) return;
    btnEl.classList.remove('is-pressed');
    void btnEl.offsetWidth;
    btnEl.classList.add('is-pressed');
    window.setTimeout(() => {
      btnEl.classList.remove('is-pressed');
    }, 95);
  }

  function selectTheme(index, withFeedback = true) {
    const total = PALETTES.length;
    activeThemeIndex = ((index % total) + total) % total;
    const palette = PALETTES[activeThemeIndex];

    applyPaletteToWatch(palette);
    saveThemeKey(palette.key);

    if (stepTextEl) {
      stepTextEl.textContent = `${activeThemeIndex + 1}/${total}`;
    }
    if (themeNameEl) {
      themeNameEl.textContent = palette.label;
    }
    if (cursorEl) {
      const centerPercent = ((activeThemeIndex + 0.5) / total) * 100;
      cursorEl.style.left = `${centerPercent}%`;
    }

    notchBtns.forEach((btn, idx) => {
      const isSelected = idx === activeThemeIndex;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    if (withFeedback) {
      triggerLcdPing();
      if (readoutEl) {
        readoutEl.classList.remove('is-shifting');
        void readoutEl.offsetWidth;
        readoutEl.classList.add('is-shifting');
        if (shiftTimeoutId) window.clearTimeout(shiftTimeoutId);
        shiftTimeoutId = window.setTimeout(() => {
          readoutEl.classList.remove('is-shifting');
        }, 170);
      }
    }
  }

  if (prevToneBtn) {
    prevToneBtn.addEventListener('click', () => {
      pressStepFeedback(prevToneBtn);
      selectTheme(activeThemeIndex - 1, true);
    });
  }

  if (nextToneBtn) {
    nextToneBtn.addEventListener('click', () => {
      pressStepFeedback(nextToneBtn);
      selectTheme(activeThemeIndex + 1, true);
    });
  }

  notchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetIdx = Number(btn.dataset.themeIndex);
      if (!Number.isNaN(targetIdx)) {
        selectTheme(targetIdx, true);
      }
    });
  });

  // Sync slider UI with saved theme without triggering ping on page load
  selectTheme(activeThemeIndex, false);

  /* ========================================================================
     6. UNIFIED 4-APP POKÉTCH SWITCHER (CLOCK -> HISTORY -> COUNTER -> COLOR)
     ======================================================================== */
  const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
  const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');
  const historyScreenEl = lcdEl.querySelector('#poketch-app-history');
  const counterScreenEl = lcdEl.querySelector('#poketch-app-counter');

  const apps = [
    {
      id: 'clock',
      code: 'APP 01',
      name: 'Digital Clock',
      setVisible(visible) {
        if (clockAreaEl) clockAreaEl.style.display = visible ? '' : 'none';
        if (groundBarEl) groundBarEl.style.display = visible ? '' : 'none';
      }
    },
    {
      id: 'history',
      code: 'APP 02',
      name: 'Battle Log',
      setVisible(visible) {
        if (historyScreenEl) {
          historyScreenEl.style.display = visible ? 'flex' : 'none';
        }
      }
    },
    {
      id: 'counter',
      code: 'APP 03',
      name: 'Counter',
      setVisible(visible) {
        if (counterScreenEl) {
          counterScreenEl.style.display = visible ? 'flex' : 'none';
        }
      }
    },
    {
      id: 'color',
      code: 'APP 04',
      name: 'LCD Color Changer',
      setVisible(visible) {
        colorScreenEl.style.display = visible ? 'flex' : 'none';
      }
    }
  ];

  let activeAppIndex = 0;

  function showSwitchBadge(appCode) {
    triggerLcdPing();
    appBadgeEl.textContent = appCode;
    appBadgeEl.classList.add('is-visible');

    if (badgeTimeoutId) window.clearTimeout(badgeTimeoutId);
    badgeTimeoutId = window.setTimeout(() => {
      appBadgeEl.classList.remove('is-visible');
    }, BADGE_DURATION_MS);
  }

  function activateApp(index, announceBadge = true) {
    const count = apps.length;
    activeAppIndex = ((index % count) + count) % count;

    apps.forEach((app, idx) => {
      app.setVisible(idx === activeAppIndex);
    });

    const currentApp = apps[activeAppIndex];
    watchRoot.dataset.activeApp = currentApp.id;

    if (announceBadge) {
      showSwitchBadge(currentApp.code);
    }
  }

  // Capture-phase listener on .poketch-watch intercepts #poketch-btn-prev / #poketch-btn-next
  // before button-level listeners in earlier scripts can run
  watchRoot.addEventListener(
    'click',
    (event) => {
      const navBtn = event.target.closest('#poketch-btn-prev, #poketch-btn-next');
      if (!navBtn) return;

      event.stopImmediatePropagation();
      event.stopPropagation();

      if (navBtn.id === 'poketch-btn-prev') {
        watchRoot.dataset.lastNav = 'prev';
        activateApp(activeAppIndex - 1, true);
      } else {
        watchRoot.dataset.lastNav = 'next';
        activateApp(activeAppIndex + 1, true);
      }
    },
    true
  );

  // Keep shared registry updated for any future Pokétch mini-apps
  window.PoketchRegistry = {
    apps,
    getActiveIndex: () => activeAppIndex,
    activateApp: (idx, announce = true) => activateApp(idx, announce),
    registerApp: (appConfig) => {
      if (appConfig && typeof appConfig.setVisible === 'function') {
        apps.push(appConfig);
        activateApp(activeAppIndex, false);
      }
    }
  };

  // Scoped Left/Right arrow navigation when Color Changer is the active screen
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (apps[activeAppIndex]?.id !== 'color') return;
    if (colorScreenEl.style.display === 'none') return;

    const targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (targetTag === 'input' || targetTag === 'textarea') return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      pressStepFeedback(prevToneBtn);
      selectTheme(activeThemeIndex - 1, true);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      pressStepFeedback(nextToneBtn);
      selectTheme(activeThemeIndex + 1, true);
    }
  });

  // Start cleanly on APP 01 (Clock) with saved LCD palette active
  activateApp(0, false);
})();