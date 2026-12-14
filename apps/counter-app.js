(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const MAX_COUNT = 10000;
  const BADGE_DURATION_MS = 750;

  /* ========================================================================
     1. SCOPED POKÉTCH COUNTER STYLES INJECTION
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-counter-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-counter-styles';
    styleEl.textContent = `
      .poketch-watch #poketch-app-counter {
        --ink: #233B1E;
        --lcd-bg: #74A868;
        --lcd-ghost: rgba(35, 59, 30, 0.07);
        --counter-seg: clamp(5px, 1.45vw, 7px);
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

      /* Reset Sweep Flash Overlay */
      .poketch-watch #poketch-app-counter::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgba(35, 59, 30, 0.28) 50%,
          transparent 100%
        );
        transform: translateX(-110%);
        pointer-events: none;
        z-index: 20;
      }

      .poketch-watch #poketch-app-counter.is-resetting::after {
        animation: poketchCounterReset 220ms ease-out forwards;
      }

      /* Top Header Strip */
      .poketch-watch .poketch-counter-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        padding: 4px 7px 3px;
        border-bottom: 1.5px solid var(--ink);
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.04em;
        line-height: 1.1;
        text-transform: uppercase;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-counter-range {
        font-size: 8.5px;
        font-weight: 700;
        opacity: 0.85;
        font-variant-numeric: tabular-nums;
      }

      /* 4-Digit 7-Segment Readout */
      .poketch-watch .poketch-counter-display {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: clamp(4px, 1.4vw, 8px);
        padding: 6px 8px 4px;
      }

      .poketch-watch .poketch-counter-digit {
        position: relative;
        height: clamp(52px, 9.4vh, 76px);
        width: clamp(25px, 7.6vw, 36px);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-counter-digit.poketch-counter-digit-pulse {
        animation: poketchCounterDigitPulse 150ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* 7-Segment Geometry Matching Clock LCD Crystals */
      .poketch-watch .poketch-counter-digit .c-seg {
        position: absolute;
        background-color: var(--lcd-ghost);
        transition: background-color 65ms ease;
      }

      .poketch-watch .poketch-counter-digit .c-seg.is-on {
        background-color: var(--ink);
        filter: drop-shadow(0 1px 0 rgba(35, 59, 30, 0.16));
      }

      .poketch-watch .poketch-counter-display.is-milestone .c-seg.is-on {
        animation: poketchMilestoneBlink 300ms steps(2, start);
      }

      .poketch-watch .poketch-counter-digit .c-seg-a {
        top: 0;
        left: 10%;
        width: 80%;
        height: var(--counter-seg);
        clip-path: polygon(0% 0%, 100% 0%, 86% 100%, 14% 100%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-d {
        bottom: 0;
        left: 10%;
        width: 80%;
        height: var(--counter-seg);
        clip-path: polygon(14% 0%, 86% 0%, 100% 100%, 0% 100%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-g {
        top: 50%;
        left: 11%;
        width: 78%;
        height: var(--counter-seg);
        transform: translateY(-50%);
        clip-path: polygon(12% 0%, 88% 0%, 100% 50%, 88% 100%, 12% 100%, 0% 50%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-f {
        top: 3%;
        left: 0;
        width: var(--counter-seg);
        height: 45.5%;
        clip-path: polygon(0% 0%, 100% 13%, 100% 89%, 35% 100%, 0% 93%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-b {
        top: 3%;
        right: 0;
        width: var(--counter-seg);
        height: 45.5%;
        clip-path: polygon(0% 13%, 100% 0%, 100% 93%, 65% 100%, 0% 89%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-e {
        bottom: 3%;
        left: 0;
        width: var(--counter-seg);
        height: 45.5%;
        clip-path: polygon(0% 7%, 35% 0%, 100% 11%, 100% 87%, 0% 100%);
      }

      .poketch-watch .poketch-counter-digit .c-seg-c {
        bottom: 3%;
        right: 0;
        width: var(--counter-seg);
        height: 45.5%;
        clip-path: polygon(0% 11%, 65% 0%, 100% 7%, 100% 100%, 0% 87%);
      }

      /* Two On-Screen Tactile LCD Buttons */
      .poketch-watch .poketch-counter-controls {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 6px;
        padding: 0 7px 7px;
        height: clamp(44px, 7.5vh, 58px);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-counter-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1.5px solid var(--ink);
        border-radius: 5px;
        font-family: inherit;
        cursor: pointer;
        touch-action: manipulation;
        transition: transform 110ms ease, opacity 120ms ease, background-color 90ms ease;
      }

      .poketch-watch .poketch-counter-btn:active,
      .poketch-watch .poketch-counter-btn.is-pressed {
        transform: translateY(1.5px);
      }

      .poketch-watch .poketch-counter-btn:focus-visible {
        outline: 2px solid var(--ink);
        outline-offset: 1px;
      }

      /* + Increment Button */
      .poketch-watch #poketch-counter-inc {
        background-color: var(--ink);
        color: var(--lcd-bg);
        font-size: 24px;
        font-weight: 900;
        line-height: 1;
        box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.25);
      }

      .poketch-watch #poketch-counter-inc:active,
      .poketch-watch #poketch-counter-inc.is-pressed {
        box-shadow: none;
      }

      /* Reset Button */
      .poketch-watch #poketch-counter-reset {
        background-color: transparent;
        color: var(--ink);
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        line-height: 1;
        text-transform: uppercase;
      }

      .poketch-watch #poketch-counter-reset.is-zero {
        opacity: 0.45;
      }

      .poketch-watch #poketch-counter-reset:not(.is-zero):active,
      .poketch-watch #poketch-counter-reset.is-pressed {
        background-color: rgba(35, 59, 30, 0.14);
      }

      /* Fallback Corner App Badge if history-app.js was omitted */
      .poketch-watch .poketch-app-badge {
        position: absolute;
        right: 5px;
        bottom: 4px;
        z-index: 25;
        padding: 1.5px 4px;
        background-color: #233B1E;
        color: #74A868;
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

      @keyframes poketchCounterDigitPulse {
        0% {
          transform: translateY(-1.5px) scale(1.03);
        }
        100% {
          transform: translateY(0) scale(1);
        }
      }

      @keyframes poketchMilestoneBlink {
        0%, 49% {
          opacity: 0.15;
        }
        25%, 75%, 100% {
          opacity: 1;
        }
      }

      @keyframes poketchCounterReset {
        0% {
          transform: translateX(-110%);
        }
        100% {
          transform: translateX(110%);
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  /* ========================================================================
     2. MOUNT COUNTER VIEW INSIDE .poketch-lcd
     ======================================================================== */
  injectScopedStyles();

  const SEGMENT_MAP = {
    0: ['a', 'b', 'c', 'd', 'e', 'f'],
    1: ['b', 'c'],
    2: ['a', 'b', 'g', 'e', 'd'],
    3: ['a', 'b', 'g', 'c', 'd'],
    4: ['f', 'g', 'b', 'c'],
    5: ['a', 'f', 'g', 'c', 'd'],
    6: ['a', 'f', 'g', 'e', 'c', 'd'],
    7: ['a', 'b', 'c'],
    8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    9: ['a', 'b', 'c', 'd', 'f', 'g']
  };
  const ALL_SEGMENTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

  function buildDigitMarkup(index) {
    const segs = ALL_SEGMENTS.map((seg) => `<span class="c-seg c-seg-${seg}"></span>`).join('');
    return `<div class="poketch-counter-digit" data-digit-pos="${index}" aria-hidden="true">${segs}</div>`;
  }

  const counterScreenEl = document.createElement('div');
  counterScreenEl.id = 'poketch-app-counter';
  counterScreenEl.setAttribute('role', 'region');
  counterScreenEl.setAttribute('aria-label', 'Pokétch Counter App');
  counterScreenEl.style.display = 'none';
  counterScreenEl.innerHTML = `
    <div class="poketch-counter-header">
      <span>COUNTER</span>
      <span class="poketch-counter-range">0000-9999</span>
    </div>
    <div class="poketch-counter-display" role="status" aria-live="polite" aria-label="Count: 0000">
      ${[0, 1, 2, 3].map((idx) => buildDigitMarkup(idx)).join('')}
    </div>
    <div class="poketch-counter-controls">
      <button
        type="button"
        id="poketch-counter-inc"
        class="poketch-counter-btn"
        aria-label="Increment Counter (+)"
      >+</button>
      <button
        type="button"
        id="poketch-counter-reset"
        class="poketch-counter-btn is-zero"
        aria-label="Reset Counter to 0000"
      >RESET</button>
    </div>
  `;
  lcdEl.appendChild(counterScreenEl);

  // Reuse existing corner badge from history-app.js or create one if absent
  let appBadgeEl = lcdEl.querySelector('.poketch-app-badge');
  if (!appBadgeEl) {
    appBadgeEl = document.createElement('div');
    appBadgeEl.className = 'poketch-app-badge';
    appBadgeEl.setAttribute('aria-hidden', 'true');
    lcdEl.appendChild(appBadgeEl);
  }

  /* ========================================================================
     3. UNIFIED 3-APP POKÉTCH SWITCHER (CLOCK -> HISTORY -> COUNTER)
     ======================================================================== */
  const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
  const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');
  const historyScreenEl = lcdEl.querySelector('#poketch-app-history');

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
        counterScreenEl.style.display = visible ? 'flex' : 'none';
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

  const prevBtn = watchRoot.querySelector('#poketch-btn-prev');
  const nextBtn = watchRoot.querySelector('#poketch-btn-next');

  // Capture-phase listeners intercept button clicks cleanly across all 3 apps
  if (prevBtn) {
    prevBtn.addEventListener(
      'click',
      (event) => {
        event.stopImmediatePropagation();
        watchRoot.dataset.lastNav = 'prev';
        activateApp(activeAppIndex - 1, true);
      },
      { capture: true }
    );
  }

  if (nextBtn) {
    nextBtn.addEventListener(
      'click',
      (event) => {
        event.stopImmediatePropagation();
        watchRoot.dataset.lastNav = 'next';
        activateApp(activeAppIndex + 1, true);
      },
      { capture: true }
    );
  }

  // Expose shared registry for any future Pokétch mini-apps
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

  // Start cleanly on APP 01 (Clock) with Counter & History hidden
  activateApp(0, false);

  /* ========================================================================
     4. COUNTER STATE, 7-SEGMENT RENDERING & ANIMATIONS
     ======================================================================== */
  const displayEl = counterScreenEl.querySelector('.poketch-counter-display');
  const digitEls = Array.from(counterScreenEl.querySelectorAll('.poketch-counter-digit'));
  const incBtn = counterScreenEl.querySelector('#poketch-counter-inc');
  const resetBtn = counterScreenEl.querySelector('#poketch-counter-reset');

  let count = 0;
  let prevFormatted = '0000';
  let milestoneTimeoutId = null;
  let resetSweepTimeoutId = null;

  function pressButtonFeedback(btnEl) {
    if (!btnEl) return;
    btnEl.classList.remove('is-pressed');
    void btnEl.offsetWidth;
    btnEl.classList.add('is-pressed');
    window.setTimeout(() => {
      btnEl.classList.remove('is-pressed');
    }, 110);
  }

  function renderCount(pulseChangedDigits = false) {
    const formatted = String(count).padStart(4, '0');
    displayEl.setAttribute('aria-label', `Count: ${formatted}`);

    digitEls.forEach((digitEl, idx) => {
      const char = formatted[idx];
      const activeSet = new Set(SEGMENT_MAP[Number(char)] || []);

      ALL_SEGMENTS.forEach((segName) => {
        const segEl = digitEl.querySelector(`.c-seg-${segName}`);
        if (segEl) {
          segEl.classList.toggle('is-on', activeSet.has(segName));
        }
      });

      if (pulseChangedDigits && prevFormatted[idx] !== char) {
        digitEl.classList.remove('poketch-counter-digit-pulse');
        void digitEl.offsetWidth;
        digitEl.classList.add('poketch-counter-digit-pulse');
      }
    });

    if (resetBtn) {
      resetBtn.classList.toggle('is-zero', count === 0);
    }

    prevFormatted = formatted;
  }

  function triggerMilestoneFlare() {
    displayEl.classList.remove('is-milestone');
    void displayEl.offsetWidth;
    displayEl.classList.add('is-milestone');

    if (milestoneTimeoutId) window.clearTimeout(milestoneTimeoutId);
    milestoneTimeoutId = window.setTimeout(() => {
      displayEl.classList.remove('is-milestone');
    }, 300);
  }

  function triggerResetSweep() {
    counterScreenEl.classList.remove('is-resetting');
    void counterScreenEl.offsetWidth;
    counterScreenEl.classList.add('is-resetting');

    if (resetSweepTimeoutId) window.clearTimeout(resetSweepTimeoutId);
    resetSweepTimeoutId = window.setTimeout(() => {
      counterScreenEl.classList.remove('is-resetting');
    }, 220);
  }

  function incrementCount() {
    pressButtonFeedback(incBtn);
    count = (count + 1) % MAX_COUNT;
    renderCount(true);

    if (count > 0 && count % 10 === 0) {
      triggerMilestoneFlare();
    }
  }

  function resetCount() {
    pressButtonFeedback(resetBtn);
    count = 0;
    displayEl.classList.remove('is-milestone');
    renderCount(false);
    triggerResetSweep();
  }

  if (incBtn) {
    incBtn.addEventListener('click', incrementCount);
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetCount);
  }

  // Scoped Keyboard Support (+ or = increments ONLY when Counter app is active)
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (apps[activeAppIndex]?.id !== 'counter') return;
    if (counterScreenEl.style.display === 'none') return;

    const targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (targetTag === 'input' || targetTag === 'textarea') return;

    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      incrementCount();
    }
  });

  // Initial render at 0000
  renderCount(false);
})();