(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const COLS = 16;
  const ROWS = 10;
  const TOTAL_CELLS = COLS * ROWS; // 160 pixels
  const STORAGE_KEY = 'poketch_sketch_data';
  const BADGE_DURATION_MS = 750;

  /* ========================================================================
     1. SCOPED POKÉTCH SKETCHPAD STYLES INJECTION
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-sketch-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-sketch-styles';
    styleEl.textContent = `
      .poketch-watch #poketch-app-sketch {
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
        color: var(--ink);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        user-select: none;
        overflow: hidden;
      }

      /* Compact Top Toolbar Strip */
      .poketch-watch .poketch-sketch-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        padding: 3px 6px;
        border-bottom: 1.5px solid var(--ink);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-sketch-brand {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.04em;
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .poketch-watch .poketch-sketch-pencil {
        width: 10px;
        height: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ink);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-sketch-actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-sketch-btn {
        padding: 2px 5px;
        border: 1px solid var(--ink);
        border-radius: 2px;
        background-color: transparent;
        color: var(--ink);
        font-family: inherit;
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 0.05em;
        line-height: 1;
        text-transform: uppercase;
        cursor: pointer;
        touch-action: manipulation;
        transition:
          background-color 90ms ease,
          color 90ms ease,
          transform 80ms ease;
      }

      .poketch-watch .poketch-sketch-btn:active {
        transform: translateY(1px);
      }

      .poketch-watch .poketch-sketch-btn:focus-visible {
        outline: 1.5px solid var(--ink);
        outline-offset: 1px;
      }

      /* DRAW Mode Active (Solid Filled Ink + Inverted LCD Text) */
      .poketch-watch #poketch-sketch-draw[aria-pressed="true"] {
        background-color: var(--ink);
        color: var(--bg);
      }

      /* ERASE Mode Active (Outlined Transparent Background) */
      .poketch-watch #poketch-sketch-draw[aria-pressed="false"] {
        background-color: transparent;
        color: var(--ink);
      }

      .poketch-watch #poketch-sketch-clear:active {
        background-color: var(--ink);
        color: var(--bg);
      }

      /* 16x10 Interactive LCD Pixel Grid */
      .poketch-watch #poketch-sketch-grid {
        position: relative;
        flex: 1;
        min-height: 0;
        width: 100%;
        display: grid;
        grid-template-columns: repeat(16, 1fr);
        grid-template-rows: repeat(10, 1fr);
        padding: 3px;
        gap: 1px;
        touch-action: none;
        cursor: crosshair;
        overflow: hidden;
      }

      /* Top-to-Bottom LCD Clear Wipe Overlay */
      .poketch-watch #poketch-sketch-grid::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        top: -100%;
        height: 100%;
        background: linear-gradient(
          180deg,
          transparent 0%,
          var(--ink) 88%,
          transparent 100%
        );
        opacity: 0.34;
        pointer-events: none;
        z-index: 15;
      }

      .poketch-watch #poketch-sketch-grid.is-wiping::after {
        animation: poketchSketchWipe 220ms ease-out forwards;
      }

      /* Individual LCD Dot Cell */
      .poketch-watch .poketch-sketch-cell {
        width: 100%;
        height: 100%;
        background-color: transparent;
        border: 1px solid var(--ghost);
        box-sizing: border-box;
      }

      .poketch-watch .poketch-sketch-cell.is-lit {
        background-color: var(--ink);
        border-color: var(--ink);
      }

      .poketch-watch .poketch-sketch-cell.is-pop {
        animation: poketchPixelPop 90ms steps(2, end);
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

      @keyframes poketchPixelPop {
        0% {
          opacity: 0.45;
          transform: scale(0.76);
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes poketchSketchWipe {
        0% {
          top: -100%;
        }
        100% {
          top: 100%;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  injectScopedStyles();

  /* ========================================================================
     2. MOUNT SKETCHPAD VIEW (#poketch-app-sketch) INSIDE .poketch-lcd
     ======================================================================== */
  const PIXEL_PENCIL_SVG = `
    <svg viewBox="0 0 10 10" width="10" height="10" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
      <rect x="7" y="0" width="2" height="2" />
      <rect x="6" y="1" width="2" height="2" />
      <rect x="5" y="2" width="2" height="2" />
      <rect x="4" y="3" width="2" height="2" />
      <rect x="3" y="4" width="2" height="2" />
      <rect x="2" y="5" width="2" height="2" />
      <rect x="1" y="6" width="2" height="2" />
      <rect x="0" y="8" width="2" height="2" />
    </svg>
  `;

  const sketchScreenEl = document.createElement('div');
  sketchScreenEl.id = 'poketch-app-sketch';
  sketchScreenEl.setAttribute('role', 'region');
  sketchScreenEl.setAttribute('aria-label', 'Pokétch Dot Artist Sketchpad');
  sketchScreenEl.style.display = 'none';
  sketchScreenEl.innerHTML = `
    <div class="poketch-sketch-header">
      <div class="poketch-sketch-brand">
        <span class="poketch-sketch-pencil">${PIXEL_PENCIL_SVG}</span>
        <span>SKETCH</span>
      </div>
      <div class="poketch-sketch-actions">
        <button
          type="button"
          id="poketch-sketch-draw"
          class="poketch-sketch-btn"
          aria-pressed="true"
          title="Toggle Draw / Erase Mode"
        >DRAW</button>
        <button
          type="button"
          id="poketch-sketch-clear"
          class="poketch-sketch-btn"
          aria-label="Clear Sketchpad Grid"
        >CLEAR</button>
      </div>
    </div>
    <div
      id="poketch-sketch-grid"
      role="grid"
      aria-label="16 by 10 Pixel Sketchpad Canvas"
    ></div>
  `;
  lcdEl.appendChild(sketchScreenEl);

  let appBadgeEl = lcdEl.querySelector('.poketch-app-badge');
  if (!appBadgeEl) {
    appBadgeEl = document.createElement('div');
    appBadgeEl.className = 'poketch-app-badge';
    appBadgeEl.setAttribute('aria-hidden', 'true');
    lcdEl.appendChild(appBadgeEl);
  }

  /* ========================================================================
     3. BUILD 16x10 PIXEL MATRIX & LOCALSTORAGE PERSISTENCE
     ======================================================================== */
  const gridEl = sketchScreenEl.querySelector('#poketch-sketch-grid');
  const drawBtn = sketchScreenEl.querySelector('#poketch-sketch-draw');
  const clearBtn = sketchScreenEl.querySelector('#poketch-sketch-clear');

  const pixelState = new Uint8Array(TOTAL_CELLS);
  const cellEls = [];

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const cell = document.createElement('div');
    cell.className = 'poketch-sketch-cell';
    cell.dataset.cellIndex = String(i);
    cell.setAttribute('role', 'gridcell');
    cellEls.push(cell);
    fragment.appendChild(cell);
  }
  gridEl.appendChild(fragment);

  function loadSketchData() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (typeof raw === 'string' && raw.length === TOTAL_CELLS) {
        for (let i = 0; i < TOTAL_CELLS; i++) {
          const lit = raw[i] === '1';
          pixelState[i] = lit ? 1 : 0;
          cellEls[i].classList.toggle('is-lit', lit);
        }
      }
    } catch (_) {
      // Ignore storage access errors in restricted contexts
    }
  }

  function saveSketchData() {
    try {
      let serialized = '';
      for (let i = 0; i < TOTAL_CELLS; i++) {
        serialized += pixelState[i] ? '1' : '0';
      }
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch (_) {
      // Ignore storage write errors
    }
  }

  function clearSketchStorage() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // Ignore storage removal errors
    }
  }

  loadSketchData();

  /* ========================================================================
     4. CLICK & TOUCH-DRAG DOODLING MECHANICS
     ======================================================================== */
  let isDrawMode = true;
  let isDrawing = false;
  let activePointerId = null;
  let startCellIndex = -1;
  let startCellWasLit = false;
  let didDragAcrossCells = false;
  let lastPaintedIndex = -1;
  let wipeTimeoutId = null;

  function setCellLit(index, lit, animatePop = false) {
    if (index < 0 || index >= TOTAL_CELLS) return;
    const nextVal = lit ? 1 : 0;
    if (pixelState[index] === nextVal) return;

    pixelState[index] = nextVal;
    const cellEl = cellEls[index];
    cellEl.classList.toggle('is-lit', lit);

    if (lit && animatePop) {
      cellEl.classList.remove('is-pop');
      void cellEl.offsetWidth;
      cellEl.classList.add('is-pop');
    } else {
      cellEl.classList.remove('is-pop');
    }
  }

  // Bresenham line interpolation so rapid finger/mouse drags leave zero gaps
  function paintLineBetweenCells(fromIdx, toIdx, lit) {
    if (fromIdx < 0 || fromIdx === toIdx) {
      setCellLit(toIdx, lit, lit);
      return;
    }

    let x0 = fromIdx % COLS;
    let y0 = Math.floor(fromIdx / COLS);
    const x1 = toIdx % COLS;
    const y1 = Math.floor(toIdx / COLS);

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      setCellLit(y0 * COLS + x0, lit, lit);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  function resolveCellIndexFromPoint(clientX, clientY) {
    const hitEl = document.elementFromPoint(clientX, clientY);
    if (!hitEl) return -1;
    const cellEl = hitEl.closest('.poketch-sketch-cell');
    if (!cellEl || !gridEl.contains(cellEl)) return -1;
    const idx = Number(cellEl.dataset.cellIndex);
    return Number.isNaN(idx) ? -1 : idx;
  }

  gridEl.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const idx = resolveCellIndexFromPoint(event.clientX, event.clientY);
    if (idx < 0) return;

    event.preventDefault();
    isDrawing = true;
    activePointerId = event.pointerId;
    startCellIndex = idx;
    startCellWasLit = pixelState[idx] === 1;
    didDragAcrossCells = false;
    lastPaintedIndex = idx;

    if (isDrawMode) {
      setCellLit(idx, true, true);
    } else {
      setCellLit(idx, false, false);
    }
  });

  window.addEventListener('pointermove', (event) => {
    if (!isDrawing || event.pointerId !== activePointerId) return;

    const idx = resolveCellIndexFromPoint(event.clientX, event.clientY);
    if (idx < 0 || idx === lastPaintedIndex) return;

    if (idx !== startCellIndex) {
      didDragAcrossCells = true;
    }

    paintLineBetweenCells(lastPaintedIndex, idx, isDrawMode);
    lastPaintedIndex = idx;
  });

  function finishStroke(event) {
    if (!isDrawing) return;
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;

    // Single-tap on an already-lit pixel in DRAW mode toggles it off for quick corrections
    if (!didDragAcrossCells && isDrawMode && startCellWasLit && startCellIndex >= 0) {
      setCellLit(startCellIndex, false, false);
    }

    isDrawing = false;
    activePointerId = null;
    startCellIndex = -1;
    startCellWasLit = false;
    didDragAcrossCells = false;
    lastPaintedIndex = -1;

    saveSketchData();
  }

  window.addEventListener('pointerup', finishStroke);
  window.addEventListener('pointercancel', finishStroke);

  if (drawBtn) {
    drawBtn.addEventListener('click', () => {
      isDrawMode = !isDrawMode;
      drawBtn.setAttribute('aria-pressed', String(isDrawMode));
      drawBtn.setAttribute(
        'aria-label',
        isDrawMode ? 'Draw Mode Active (Click to Switch to Erase)' : 'Erase Mode Active (Click to Switch to Draw)'
      );
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      for (let i = 0; i < TOTAL_CELLS; i++) {
        pixelState[i] = 0;
        cellEls[i].classList.remove('is-lit', 'is-pop');
      }
      clearSketchStorage();

      gridEl.classList.remove('is-wiping');
      void gridEl.offsetWidth;
      gridEl.classList.add('is-wiping');

      if (wipeTimeoutId) window.clearTimeout(wipeTimeoutId);
      wipeTimeoutId = window.setTimeout(() => {
        gridEl.classList.remove('is-wiping');
      }, 220);
    });
  }

  /* ========================================================================
     5. UNIFIED 5-APP POKÉTCH SWITCHER (CLOCK -> HISTORY -> COUNTER -> COLOR -> SKETCH)
     ======================================================================== */
  const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
  const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');
  const historyScreenEl = lcdEl.querySelector('#poketch-app-history');
  const counterScreenEl = lcdEl.querySelector('#poketch-app-counter');
  const colorScreenEl = lcdEl.querySelector('#poketch-app-color');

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
        if (colorScreenEl) {
          colorScreenEl.style.display = visible ? 'flex' : 'none';
        }
      }
    },
    {
      id: 'sketch',
      code: 'APP 05',
      name: 'Dot Artist Sketchpad',
      setVisible(visible) {
        sketchScreenEl.style.display = visible ? 'flex' : 'none';
      }
    }
  ];

  let activeAppIndex = 0;
  let pingTimeoutId = null;
  let badgeTimeoutId = null;

  function triggerSwitchFeedback(appCode) {
    lcdEl.classList.remove('poketch-lcd-ping');
    void lcdEl.offsetWidth;
    lcdEl.classList.add('poketch-lcd-ping');

    if (pingTimeoutId) window.clearTimeout(pingTimeoutId);
    pingTimeoutId = window.setTimeout(() => {
      lcdEl.classList.remove('poketch-lcd-ping');
    }, 180);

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
      triggerSwitchFeedback(currentApp.code);
    }
  }

  // Document-level capture listener fires before watchRoot / button listeners in earlier scripts
  document.addEventListener(
    'click',
    (event) => {
      const navBtn = event.target.closest('#poketch-btn-prev, #poketch-btn-next');
      if (!navBtn || !watchRoot.contains(navBtn)) return;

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

  // Sync shared registry across all 5 Pokétch mini-apps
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

  // Start cleanly on APP 01 (Clock) with all other mini-apps hidden
  activateApp(0, false);
})();