(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const BADGE_DURATION_MS = 750;

  /* ========================================================================
     1. SCOPED ANDROID-STYLE APP PICKER STYLES INJECTION
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-picker-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-picker-styles';
    styleEl.textContent = `
      .poketch-watch #poketch-app-picker {
        --ink: var(--poketch-ink, #233B1E);
        --bg: var(--poketch-bg, #74A868);
        --ghost: var(--poketch-ink-ghost, rgba(35, 59, 30, 0.08));
        position: relative;
        z-index: 10;
        flex: 1;
        min-height: 0;
        height: 100%;
        width: 100%;
        display: none;
        flex-direction: column;
        justify-content: space-between;
        color: var(--ink);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        user-select: none;
        overflow: hidden;
      }

      /* Top Android Drawer Header Strip */
      .poketch-watch .poketch-picker-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        padding: 3.5px 7px 3px;
        border-bottom: 1.5px solid var(--ink);
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.05em;
        line-height: 1.1;
        text-transform: uppercase;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-picker-brand {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
      }

      .poketch-watch .poketch-picker-count {
        font-size: 8px;
        font-weight: 800;
        opacity: 0.85;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* 3x2 Android Home-Screen App Icon Grid */
      .poketch-watch .poketch-picker-grid {
        flex: 1;
        min-height: 0;
        width: 100%;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        grid-template-rows: repeat(2, 1fr);
        gap: 3px 4px;
        padding: 4px 6px 5px;
      }

      /* Individual App Launcher Tile */
      .poketch-watch .poketch-app-tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        padding: 1px;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 5px;
        color: var(--ink);
        font-family: inherit;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 90ms ease, background-color 90ms ease, border-color 90ms ease;
      }

      .poketch-watch .poketch-app-tile:hover {
        background-color: var(--ghost);
        border-color: var(--ink);
      }

      .poketch-watch .poketch-app-tile:active,
      .poketch-watch .poketch-app-tile.is-launching {
        transform: scale(0.91);
      }

      .poketch-watch .poketch-app-tile:focus-visible {
        outline: 1.5px solid var(--ink);
        outline-offset: -1px;
      }

      /* Android Monochrome Squircle APK Icon */
      .poketch-watch .poketch-apk-icon {
        position: relative;
        width: clamp(22px, 4.1vh, 28px);
        height: clamp(22px, 4.1vh, 28px);
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: var(--ink);
        color: var(--bg);
        border: 1.5px solid var(--ink);
        border-radius: 7px;
        box-shadow: inset 0 -1.5px 0 rgba(0, 0, 0, 0.22);
        transition: background-color 90ms ease, color 90ms ease;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-app-tile:active .poketch-apk-icon,
      .poketch-watch .poketch-app-tile.is-launching .poketch-apk-icon {
        background-color: var(--bg);
        color: var(--ink);
      }

      /* App Title Below Squircle Icon */
      .poketch-watch .poketch-apk-label {
        font-size: 7.5px;
        font-weight: 900;
        letter-spacing: 0.03em;
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* Fallback Corner App Badge */
      .poketch-watch .poketch-app-badge {
        position: absolute;
        right: 5px;
        bottom: 4px;
        z-index: 25;
        padding: 1.5px 4px;
        background-color: var(--poketch-ink, #233B1E);
        color: var(--poketch-bg, #74A868);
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
    `;
    document.head.appendChild(styleEl);
  }

  injectScopedStyles();

  /* ========================================================================
     2. INSTALLED WATCH APPS METADATA & CRISP PIXEL APK ICONS
     ======================================================================== */
  const DRAWER_GLYPH_SVG = `
    <svg viewBox="0 0 9 9" width="9" height="9" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
      <rect x="0" y="0" width="2" height="2" />
      <rect x="3.5" y="0" width="2" height="2" />
      <rect x="7" y="0" width="2" height="2" />
      <rect x="0" y="3.5" width="2" height="2" />
      <rect x="3.5" y="3.5" width="2" height="2" />
      <rect x="7" y="3.5" width="2" height="2" />
      <rect x="0" y="7" width="2" height="2" />
      <rect x="3.5" y="7" width="2" height="2" />
      <rect x="7" y="7" width="2" height="2" />
    </svg>
  `;

  const LAUNCHER_APPS = [
    {
      id: 'clock',
      targetIndex: 0,
      code: 'APP 01',
      label: 'CLOCK',
      fullName: 'Digital Clock',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="5" y="1" width="6" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="11" y="3" width="2" height="2" />
          <rect x="2" y="5" width="2" height="6" />
          <rect x="12" y="5" width="2" height="6" />
          <rect x="3" y="11" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="5" y="13" width="6" height="2" />
          <rect x="7" y="4" width="2" height="5" />
          <rect x="7" y="7" width="4" height="2" />
        </svg>
      `
    },
    {
      id: 'history',
      targetIndex: 1,
      code: 'APP 02',
      label: 'LOG',
      fullName: 'Battle History',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="3" y="2" width="10" height="2" />
          <rect x="2" y="3" width="2" height="10" />
          <rect x="12" y="3" width="2" height="10" />
          <rect x="3" y="12" width="10" height="2" />
          <rect x="5" y="5" width="2" height="2" />
          <rect x="8" y="5" width="3" height="2" />
          <rect x="5" y="9" width="2" height="2" />
          <rect x="8" y="9" width="3" height="2" />
        </svg>
      `
    },
    {
      id: 'counter',
      targetIndex: 2,
      code: 'APP 03',
      label: 'COUNT',
      fullName: 'Tally Counter',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="4" y="3" width="2" height="10" />
          <rect x="2" y="5" width="2" height="2" />
          <rect x="8" y="7" width="6" height="2" />
          <rect x="10" y="5" width="2" height="6" />
        </svg>
      `
    },
    {
      id: 'color',
      targetIndex: 3,
      code: 'APP 04',
      label: 'TONE',
      fullName: 'LCD Color Changer',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="7" y="1" width="2" height="2" />
          <rect x="7" y="13" width="2" height="2" />
          <rect x="1" y="7" width="2" height="2" />
          <rect x="13" y="7" width="2" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="11" y="3" width="2" height="2" />
          <rect x="3" y="11" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="5" y="5" width="6" height="6" />
        </svg>
      `
    },
    {
      id: 'sketch',
      targetIndex: 4,
      code: 'APP 05',
      label: 'SKETCH',
      fullName: 'Dot Artist Sketchpad',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="11" y="2" width="3" height="3" />
          <rect x="9" y="4" width="3" height="3" />
          <rect x="7" y="6" width="3" height="3" />
          <rect x="5" y="8" width="3" height="3" />
          <rect x="3" y="10" width="3" height="3" />
          <rect x="2" y="12" width="2" height="2" />
        </svg>
      `
    },
    {
      id: 'coin',
      targetIndex: 5,
      code: 'APP 06',
      label: 'COIN',
      fullName: 'Coin Toss',
      iconSvg: `
        <svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          <rect x="5" y="1" width="6" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="11" y="3" width="2" height="2" />
          <rect x="2" y="5" width="2" height="6" />
          <rect x="12" y="5" width="2" height="6" />
          <rect x="3" y="11" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="5" y="13" width="6" height="2" />
          <rect x="7" y="4" width="2" height="8" />
        </svg>
      `
    }
  ];

  /* ========================================================================
     3. MOUNT APP PICKER VIEW (#poketch-app-picker) INSIDE .poketch-lcd
     ======================================================================== */
  const tilesMarkup = LAUNCHER_APPS.map(
    (app) => `
      <button
        type="button"
        class="poketch-app-tile"
        data-target-index="${app.targetIndex}"
        data-app-id="${app.id}"
        aria-label="Open ${app.fullName} (${app.code})"
        title="${app.fullName}"
      >
        <span class="poketch-apk-icon">${app.iconSvg}</span>
        <span class="poketch-apk-label">${app.label}</span>
      </button>
    `
  ).join('');

  const pickerScreenEl = document.createElement('div');
  pickerScreenEl.id = 'poketch-app-picker';
  pickerScreenEl.setAttribute('role', 'region');
  pickerScreenEl.setAttribute('aria-label', 'Pokétch App Launcher');
  pickerScreenEl.style.display = 'none';
  pickerScreenEl.innerHTML = `
    <div class="poketch-picker-header">
      <div class="poketch-picker-brand">
        ${DRAWER_GLYPH_SVG}
        <span>APPS</span>
      </div>
      <span class="poketch-picker-count">6 APK</span>
    </div>
    <div class="poketch-picker-grid" role="group" aria-label="Installed Pokétch Applications">
      ${tilesMarkup}
    </div>
  `;
  lcdEl.appendChild(pickerScreenEl);

  let appBadgeEl = lcdEl.querySelector('.poketch-app-badge');
  if (!appBadgeEl) {
    appBadgeEl = document.createElement('div');
    appBadgeEl.className = 'poketch-app-badge';
    appBadgeEl.setAttribute('aria-hidden', 'true');
    lcdEl.appendChild(appBadgeEl);
  }

  /* ========================================================================
     4. REGISTER APP 07 WITH POKÉTCH SWITCHER (WITH STANDALONE FALLBACK)
     ======================================================================== */
  const pickerAppConfig = {
    id: 'picker',
    code: 'APP 07',
    name: 'App Launcher',
    setVisible(visible) {
      pickerScreenEl.style.display = visible ? 'flex' : 'none';
    }
  };

  let launchAppByIndex = null;

  if (window.PoketchRegistry && typeof window.PoketchRegistry.registerApp === 'function') {
    window.PoketchRegistry.registerApp(pickerAppConfig);
    launchAppByIndex = (targetIdx) => {
      window.PoketchRegistry.activateApp(targetIdx, true);
    };
  } else {
    // Standalone fallback switcher if earlier scripts were omitted
    const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
    const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');
    const historyScreenEl = lcdEl.querySelector('#poketch-app-history');
    const counterScreenEl = lcdEl.querySelector('#poketch-app-counter');
    const colorScreenEl = lcdEl.querySelector('#poketch-app-color');
    const sketchScreenEl = lcdEl.querySelector('#poketch-app-sketch');
    const coinScreenEl = lcdEl.querySelector('#poketch-app-coin');

    const fallbackApps = [
      {
        id: 'clock',
        code: 'APP 01',
        setVisible(v) {
          if (clockAreaEl) clockAreaEl.style.display = v ? '' : 'none';
          if (groundBarEl) groundBarEl.style.display = v ? '' : 'none';
        }
      },
      {
        id: 'history',
        code: 'APP 02',
        setVisible(v) {
          if (historyScreenEl) historyScreenEl.style.display = v ? 'flex' : 'none';
        }
      },
      {
        id: 'counter',
        code: 'APP 03',
        setVisible(v) {
          if (counterScreenEl) counterScreenEl.style.display = v ? 'flex' : 'none';
        }
      },
      {
        id: 'color',
        code: 'APP 04',
        setVisible(v) {
          if (colorScreenEl) colorScreenEl.style.display = v ? 'flex' : 'none';
        }
      },
      {
        id: 'sketch',
        code: 'APP 05',
        setVisible(v) {
          if (sketchScreenEl) sketchScreenEl.style.display = v ? 'flex' : 'none';
        }
      },
      {
        id: 'coin',
        code: 'APP 06',
        setVisible(v) {
          if (coinScreenEl) coinScreenEl.style.display = v ? 'flex' : 'none';
        }
      },
      pickerAppConfig
    ];

    let activeIdx = 0;
    let badgeTimer = null;

    const activateFallback = (idx, announce = true) => {
      const len = fallbackApps.length;
      activeIdx = ((idx % len) + len) % len;
      fallbackApps.forEach((app, i) => app.setVisible(i === activeIdx));
      watchRoot.dataset.activeApp = fallbackApps[activeIdx].id;

      if (announce) {
        lcdEl.classList.remove('poketch-lcd-ping');
        void lcdEl.offsetWidth;
        lcdEl.classList.add('poketch-lcd-ping');

        appBadgeEl.textContent = fallbackApps[activeIdx].code;
        appBadgeEl.classList.add('is-visible');
        if (badgeTimer) window.clearTimeout(badgeTimer);
        badgeTimer = window.setTimeout(() => {
          appBadgeEl.classList.remove('is-visible');
        }, BADGE_DURATION_MS);
      }
    };

    window.addEventListener(
      'click',
      (event) => {
        const navBtn = event.target.closest('#poketch-btn-prev, #poketch-btn-next');
        if (!navBtn || !watchRoot.contains(navBtn)) return;
        event.stopImmediatePropagation();
        event.stopPropagation();
        activateFallback(navBtn.id === 'poketch-btn-prev' ? activeIdx - 1 : activeIdx + 1, true);
      },
      true
    );

    launchAppByIndex = (targetIdx) => activateFallback(targetIdx, true);
    activateFallback(0, false);
  }

  /* ========================================================================
     5. ANDROID APK TILE TAP & SCOPED KEYBOARD LAUNCH HANDLERS
     ======================================================================== */
  const appTiles = Array.from(pickerScreenEl.querySelectorAll('.poketch-app-tile'));

  function openTileApp(tileEl) {
    if (!tileEl || typeof launchAppByIndex !== 'function') return;
    const targetIdx = Number(tileEl.dataset.targetIndex);
    if (Number.isNaN(targetIdx)) return;

    tileEl.classList.remove('is-launching');
    void tileEl.offsetWidth;
    tileEl.classList.add('is-launching');

    window.setTimeout(() => {
      tileEl.classList.remove('is-launching');
      launchAppByIndex(targetIdx);
    }, 85);
  }

  appTiles.forEach((tileEl) => {
    tileEl.addEventListener('click', () => {
      openTileApp(tileEl);
    });
  });

  // Scoped Keyboard Shortcuts (1-6 launches the corresponding APK icon ONLY when Picker is visible)
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (pickerScreenEl.style.display === 'none') return;

      const targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      if (targetTag === 'input' || targetTag === 'textarea') return;

      const digit = Number(event.key);
      if (digit >= 1 && digit <= LAUNCHER_APPS.length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openTileApp(appTiles[digit - 1]);
      }
    },
    true
  );
})();