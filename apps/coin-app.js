(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const BADGE_DURATION_MS = 750;
  const FLIP_DURATION_MS = 680;

  /* ========================================================================
     1. SCOPED POKÉTCH COIN TOSS STYLES INJECTION
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-coin-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-coin-styles';
    styleEl.textContent = `
      .poketch-watch #poketch-app-coin {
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

      /* Top Header Strip */
      .poketch-watch .poketch-coin-header {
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

      .poketch-watch .poketch-coin-brand {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
      }

      .poketch-watch .poketch-coin-tally {
        font-size: 8.5px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* Interactive Coin Toss Stage */
      .poketch-watch .poketch-coin-stage {
        position: relative;
        flex: 1;
        min-height: 0;
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 4px 6px 2px;
        background: transparent;
        border: none;
        color: var(--ink);
        cursor: pointer;
        touch-action: manipulation;
      }

      .poketch-watch .poketch-coin-stage:focus-visible {
        outline: 1.5px solid var(--ink);
        outline-offset: -2px;
      }

      /* Coin Vertical Arc & Horizontal 2D Spin Wrapper */
      .poketch-watch .poketch-coin-mover {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translateY(0);
      }

      .poketch-watch .poketch-coin-mover.is-flipping {
        animation: poketchCoinArc ${FLIP_DURATION_MS}ms cubic-bezier(0.28, 0.84, 0.42, 1) forwards;
      }

      .poketch-watch .poketch-coin-mover.is-landing {
        animation: poketchCoinLand 180ms ease-out forwards;
      }

      .poketch-watch .poketch-coin-disc {
        width: clamp(46px, 8.2vh, 62px);
        height: clamp(46px, 8.2vh, 62px);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ink);
        transform: scaleX(1);
      }

      .poketch-watch .poketch-coin-disc.is-spinning {
        animation: poketchCoinSpin ${FLIP_DURATION_MS}ms linear forwards;
      }

      /* Ground Shadow Beneath Coin */
      .poketch-watch .poketch-coin-shadow {
        width: 34px;
        height: 4px;
        margin-top: 3px;
        border-radius: 9999px;
        background-color: var(--ink);
        opacity: 0.35;
        transform: scaleX(1);
      }

      .poketch-watch .poketch-coin-shadow.is-flipping {
        animation: poketchCoinShadow ${FLIP_DURATION_MS}ms ease-in-out forwards;
      }

      /* Bottom Result & Prompt Strip */
      .poketch-watch .poketch-coin-footer {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 22px;
        padding: 2px 6px 4px;
        border-top: 1.5px solid var(--ink);
        flex-shrink: 0;
      }

      .poketch-watch .poketch-coin-prompt {
        font-size: 8.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        line-height: 1;
        text-transform: uppercase;
      }

      .poketch-watch .poketch-coin-blink {
        animation: poketchCoinBlink 1s steps(2, start) infinite;
      }

      .poketch-watch .poketch-coin-result-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 7px;
        background-color: var(--ink);
        color: var(--bg);
        border: 1px solid var(--ink);
        border-radius: 2px;
        font-size: 8.5px;
        font-weight: 900;
        letter-spacing: 0.07em;
        line-height: 1;
        text-transform: uppercase;
        animation: poketchResultSnap 160ms steps(3, end);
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

      @keyframes poketchCoinArc {
        0% {
          transform: translateY(0);
        }
        42% {
          transform: translateY(-20px);
        }
        85% {
          transform: translateY(1px);
        }
        100% {
          transform: translateY(0);
        }
      }

      @keyframes poketchCoinSpin {
        0% {
          transform: scaleX(1);
        }
        16.6% {
          transform: scaleX(0.08);
        }
        33.3% {
          transform: scaleX(1);
        }
        50% {
          transform: scaleX(0.08);
        }
        66.6% {
          transform: scaleX(1);
        }
        83.3% {
          transform: scaleX(0.08);
        }
        100% {
          transform: scaleX(1);
        }
      }

      @keyframes poketchCoinShadow {
        0%, 100% {
          transform: scaleX(1);
          opacity: 0.35;
        }
        42% {
          transform: scaleX(0.42);
          opacity: 0.14;
        }
      }

      @keyframes poketchCoinLand {
        0% {
          transform: translateY(2px) scaleY(0.9);
        }
        55% {
          transform: translateY(-2px) scaleY(1.03);
        }
        100% {
          transform: translateY(0) scaleY(1);
        }
      }

      @keyframes poketchResultSnap {
        0% {
          opacity: 0.25;
          transform: scale(0.92);
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes poketchCoinBlink {
        0%, 49% {
          opacity: 1;
        }
        50%, 100% {
          opacity: 0.25;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  injectScopedStyles();

  /* ========================================================================
     2. CRISP MONOCHROME PIXEL COIN SVGs (ROCK EMBLEM vs. CROWN)
     ======================================================================== */
  const MINI_COIN_GLYPH = `
    <svg viewBox="0 0 10 10" width="10" height="10" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
      <rect x="3" y="0" width="4" height="1" />
      <rect x="1" y="1" width="2" height="1" />
      <rect x="7" y="1" width="2" height="1" />
      <rect x="0" y="3" width="1" height="4" />
      <rect x="9" y="3" width="1" height="4" />
      <rect x="4" y="2" width="2" height="6" />
      <rect x="1" y="8" width="2" height="1" />
      <rect x="7" y="8" width="2" height="1" />
      <rect x="3" y="9" width="4" height="1" />
    </svg>
  `;

  // Shared 24x24 pixel coin rim frame
  const COIN_RIM_PIXELS = `
    <!-- Outer Pixel Circle Rim -->
    <rect x="8" y="1" width="8" height="2" />
    <rect x="5" y="2" width="3" height="2" />
    <rect x="16" y="2" width="3" height="2" />
    <rect x="3" y="4" width="2" height="2" />
    <rect x="19" y="4" width="2" height="2" />
    <rect x="2" y="6" width="2" height="3" />
    <rect x="20" y="6" width="2" height="3" />
    <rect x="1" y="9" width="2" height="6" />
    <rect x="21" y="9" width="2" height="6" />
    <rect x="2" y="15" width="2" height="3" />
    <rect x="20" y="15" width="2" height="3" />
    <rect x="3" y="18" width="2" height="2" />
    <rect x="19" y="18" width="2" height="2" />
    <rect x="5" y="20" width="3" height="2" />
    <rect x="16" y="20" width="3" height="2" />
    <rect x="8" y="21" width="8" height="2" />
    <!-- Inner Pixel Ring Accent -->
    <rect x="9" y="4" width="6" height="1" opacity="0.45" />
    <rect x="9" y="19" width="6" height="1" opacity="0.45" />
  `;

  const COIN_FACES = {
    rock: {
      label: 'ROCK EMBLEM',
      svg: `
        <svg viewBox="0 0 24 24" class="w-full h-full" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          ${COIN_RIM_PIXELS}
          <!-- Faceted Pixel Rock Emblem -->
          <rect x="9" y="7" width="6" height="2" />
          <rect x="7" y="9" width="10" height="2" />
          <rect x="6" y="11" width="12" height="3" />
          <rect x="7" y="14" width="10" height="2" />
          <rect x="9" y="16" width="6" height="1" />
          <!-- Facet Highlight Cutouts -->
          <rect x="9" y="9" width="2" height="2" fill="var(--bg, #74A868)" />
          <rect x="11" y="11" width="2" height="2" fill="var(--bg, #74A868)" />
        </svg>
      `
    },
    crown: {
      label: 'CROWN',
      svg: `
        <svg viewBox="0 0 24 24" class="w-full h-full" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">
          ${COIN_RIM_PIXELS}
          <!-- Classic 3-Point Pixel Crown -->
          <rect x="6" y="8" width="2" height="2" />
          <rect x="11" y="7" width="2" height="3" />
          <rect x="16" y="8" width="2" height="2" />
          <rect x="6" y="10" width="12" height="4" />
          <rect x="7" y="14" width="10" height="2" />
          <!-- Crown Jewel Notches -->
          <rect x="9" y="10" width="1" height="1" fill="var(--bg, #74A868)" />
          <rect x="14" y="10" width="1" height="1" fill="var(--bg, #74A868)" />
          <rect x="9" y="12" width="2" height="1" fill="var(--bg, #74A868)" />
          <rect x="13" y="12" width="2" height="1" fill="var(--bg, #74A868)" />
        </svg>
      `
    }
  };

  /* ========================================================================
     3. MOUNT COIN TOSS VIEW (#poketch-app-coin) INSIDE .poketch-lcd
     ======================================================================== */
  const coinScreenEl = document.createElement('div');
  coinScreenEl.id = 'poketch-app-coin';
  coinScreenEl.setAttribute('role', 'region');
  coinScreenEl.setAttribute('aria-label', 'Pokétch Coin Toss Decision Maker');
  coinScreenEl.style.display = 'none';
  coinScreenEl.innerHTML = `
    <div class="poketch-coin-header">
      <div class="poketch-coin-brand">
        ${MINI_COIN_GLYPH}
        <span>COIN TOSS</span>
      </div>
      <span id="poketch-coin-tally" class="poketch-coin-tally">R:0 C:0</span>
    </div>

    <button
      type="button"
      id="poketch-coin-stage"
      class="poketch-coin-stage"
      aria-label="Flip Coin (Tap LCD or Press Space)"
    >
      <div id="poketch-coin-mover" class="poketch-coin-mover">
        <div id="poketch-coin-disc" class="poketch-coin-disc">
          ${COIN_FACES.rock.svg}
        </div>
      </div>
      <div id="poketch-coin-shadow" class="poketch-coin-shadow" aria-hidden="true"></div>
    </button>

    <div id="poketch-coin-footer" class="poketch-coin-footer" role="status" aria-live="polite">
      <span class="poketch-coin-prompt">
        <span class="poketch-coin-blink">&#9656;</span> TAP TO FLIP <span class="poketch-coin-blink">&#9666;</span>
      </span>
    </div>
  `;
  lcdEl.appendChild(coinScreenEl);

  let appBadgeEl = lcdEl.querySelector('.poketch-app-badge');
  if (!appBadgeEl) {
    appBadgeEl = document.createElement('div');
    appBadgeEl.className = 'poketch-app-badge';
    appBadgeEl.setAttribute('aria-hidden', 'true');
    lcdEl.appendChild(appBadgeEl);
  }

  /* ========================================================================
     4. COIN TOSS INTERACTION & 2D SPIN MECHANICS
     ======================================================================== */
  const stageBtn = coinScreenEl.querySelector('#poketch-coin-stage');
  const moverEl = coinScreenEl.querySelector('#poketch-coin-mover');
  const discEl = coinScreenEl.querySelector('#poketch-coin-disc');
  const shadowEl = coinScreenEl.querySelector('#poketch-coin-shadow');
  const footerEl = coinScreenEl.querySelector('#poketch-coin-footer');
  const tallyEl = coinScreenEl.querySelector('#poketch-coin-tally');

  let isFlipping = false;
  let currentFace = 'rock';
  let rockCount = 0;
  let crownCount = 0;
  let spinStepTimers = [];
  let finishTimerId = null;
  let landAnimTimerId = null;

  function renderCoinFace(faceKey) {
    currentFace = faceKey;
    if (discEl) {
      discEl.innerHTML = COIN_FACES[faceKey].svg;
    }
  }

  function updateTallyReadout() {
    if (tallyEl) {
      tallyEl.textContent = `R:${rockCount} C:${crownCount}`;
    }
  }

  function clearFlipTimers() {
    spinStepTimers.forEach((id) => window.clearTimeout(id));
    spinStepTimers = [];
    if (finishTimerId) {
      window.clearTimeout(finishTimerId);
      finishTimerId = null;
    }
    if (landAnimTimerId) {
      window.clearTimeout(landAnimTimerId);
      landAnimTimerId = null;
    }
  }

  function triggerLcdPing() {
    lcdEl.classList.remove('poketch-lcd-ping');
    void lcdEl.offsetWidth;
    lcdEl.classList.add('poketch-lcd-ping');
  }

  function flipCoin() {
    if (isFlipping) return;
    isFlipping = true;
    clearFlipTimers();

    const targetFace = Math.random() < 0.5 ? 'rock' : 'crown';

    if (footerEl) {
      footerEl.innerHTML = `<span class="poketch-coin-prompt">FLIPPING...</span>`;
    }

    moverEl.classList.remove('is-flipping', 'is-landing');
    discEl.classList.remove('is-spinning');
    shadowEl.classList.remove('is-flipping');
    void moverEl.offsetWidth;

    moverEl.classList.add('is-flipping');
    discEl.classList.add('is-spinning');
    shadowEl.classList.add('is-flipping');

    // Swap coin faces precisely at each edge-on crossover (~16.6%, 50%, 83.3% of spin)
    const swapFractions = [0.166, 0.5, 0.833];
    swapFractions.forEach((fraction, stepIdx) => {
      const timerId = window.setTimeout(() => {
        if (stepIdx === swapFractions.length - 1) {
          renderCoinFace(targetFace);
        } else {
          renderCoinFace(currentFace === 'rock' ? 'crown' : 'rock');
        }
      }, Math.round(FLIP_DURATION_MS * fraction));
      spinStepTimers.push(timerId);
    });

    finishTimerId = window.setTimeout(() => {
      moverEl.classList.remove('is-flipping');
      discEl.classList.remove('is-spinning');
      shadowEl.classList.remove('is-flipping');

      renderCoinFace(targetFace);

      if (targetFace === 'rock') {
        rockCount += 1;
      } else {
        crownCount += 1;
      }
      updateTallyReadout();

      if (footerEl) {
        footerEl.innerHTML = `<span class="poketch-coin-result-pill">${COIN_FACES[targetFace].label}</span>`;
      }

      void moverEl.offsetWidth;
      moverEl.classList.add('is-landing');
      triggerLcdPing();

      landAnimTimerId = window.setTimeout(() => {
        moverEl.classList.remove('is-landing');
      }, 180);

      isFlipping = false;
      finishTimerId = null;
    }, FLIP_DURATION_MS);
  }

  if (stageBtn) {
    stageBtn.addEventListener('click', flipCoin);
  }

  /* ========================================================================
     5. UNIFIED 6-APP POKÉTCH SWITCHER (CLOCK -> HISTORY -> COUNTER -> COLOR -> SKETCH -> COIN)
     ======================================================================== */
  const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
  const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');
  const historyScreenEl = lcdEl.querySelector('#poketch-app-history');
  const counterScreenEl = lcdEl.querySelector('#poketch-app-counter');
  const colorScreenEl = lcdEl.querySelector('#poketch-app-color');
  const sketchScreenEl = lcdEl.querySelector('#poketch-app-sketch');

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
        if (sketchScreenEl) {
          sketchScreenEl.style.display = visible ? 'flex' : 'none';
        }
      }
    },
    {
      id: 'coin',
      code: 'APP 06',
      name: 'Coin Toss',
      setVisible(visible) {
        coinScreenEl.style.display = visible ? 'flex' : 'none';
      }
    }
  ];

  let activeAppIndex = 0;
  let pingTimeoutId = null;
  let badgeTimeoutId = null;

  function showSwitchFeedback(appCode) {
    triggerLcdPing();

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
      showSwitchFeedback(currentApp.code);
    }
  }

  // Window-level capture listener intercepts #poketch-btn-prev / #poketch-btn-next
  // before document/watchRoot/button listeners in earlier scripts
  window.addEventListener(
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

  // Scoped Keyboard Support (Space or Enter flips coin ONLY when Coin Toss app is active)
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (apps[activeAppIndex]?.id !== 'coin') return;
    if (coinScreenEl.style.display === 'none') return;

    const targetTag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (targetTag === 'input' || targetTag === 'textarea' || targetTag === 'button') return;

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      flipCoin();
    }
  });

  // Expose updated 6-app registry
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