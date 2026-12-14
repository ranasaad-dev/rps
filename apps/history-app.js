(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  const lcdEl = watchRoot ? watchRoot.querySelector('.poketch-lcd') : null;
  if (!watchRoot || !lcdEl) return;

  const MAX_HISTORY = 15;
  const DEBOUNCE_MS = 80;
  const BADGE_DURATION_MS = 750;

  /* ========================================================================
     1. SCOPED POKÉTCH HISTORY STYLES INJECTION
     ======================================================================== */
  function injectScopedStyles() {
    if (document.getElementById('poketch-history-styles')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'poketch-history-styles';
    styleEl.textContent = `
      .poketch-watch #poketch-app-history {
        --ink: #233B1E;
        --lcd-bg: #74A868;
        position: relative;
        z-index: 10;
        flex: 1;
        min-height: 0;
        height: 100%;
        width: 100%;
        display: flex;
        flex-direction: column;
        color: var(--ink);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        user-select: none;
      }

      /* Top Header Strip */
      .poketch-watch .poketch-history-header {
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

      .poketch-watch .poketch-history-title {
        white-space: nowrap;
      }

      .poketch-watch .poketch-history-summary {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }

      /* Scrollable Compact List (Hidden Slim Scrollbar) */
      .poketch-watch .poketch-history-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 3px 6px 4px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }

      .poketch-watch .poketch-history-list::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }

      /* Individual Round Row */
      .poketch-watch .poketch-history-row {
        display: grid;
        grid-template-columns: 2.3em 16px 1fr 16px;
        align-items: center;
        gap: 5px;
        padding: 2.5px 4px;
        border-bottom: 1px dashed rgba(35, 59, 30, 0.32);
        font-size: 10px;
        line-height: 1;
        flex-shrink: 0;
      }

      .poketch-watch .poketch-history-row:last-child {
        border-bottom: none;
      }

      .poketch-watch .poketch-history-row.poketch-row-new {
        animation: poketchRowAppear 220ms steps(4, end) forwards;
      }

      .poketch-watch .poketch-round-num {
        font-weight: 800;
        font-size: 9.5px;
        letter-spacing: 0.02em;
        font-variant-numeric: tabular-nums;
      }

      .poketch-watch .poketch-move-icon {
        width: 16px;
        height: 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ink);
      }

      .poketch-watch .poketch-outcome-slot {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      /* Outcome Pills */
      .poketch-watch .poketch-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 34px;
        padding: 1.5px 4px;
        font-size: 8.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        line-height: 1;
        border-radius: 2px;
        text-transform: uppercase;
      }

      .poketch-watch .poketch-pill-win {
        background-color: var(--ink);
        color: var(--lcd-bg);
        border: 1px solid var(--ink);
      }

      .poketch-watch .poketch-pill-lose {
        background-color: transparent;
        color: var(--ink);
        border: 1px solid var(--ink);
      }

      .poketch-watch .poketch-pill-draw {
        background-color: transparent;
        color: var(--ink);
        border: 1px solid transparent;
      }

      /* Empty State */
      .poketch-watch .poketch-history-empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 8px 6px;
        gap: 4px;
      }

      .poketch-watch .poketch-empty-main {
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
      }

      .poketch-watch .poketch-empty-sub {
        font-size: 8.5px;
        font-weight: 700;
        letter-spacing: 0.05em;
        opacity: 0.85;
      }

      .poketch-watch .poketch-blink-bracket {
        animation: poketchBracketBlink 1s steps(2, start) infinite;
      }

      /* Corner App Switch Indicator Badge */
      .poketch-watch .poketch-app-badge {
        position: absolute;
        right: 5px;
        bottom: 4px;
        z-index: 25;
        padding: 1.5px 4px;
        background-color: var(--ink);
        color: var(--lcd-bg);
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

      @keyframes poketchRowAppear {
        0% {
          opacity: 0;
          transform: translateY(-4px);
          background-color: rgba(35, 59, 30, 0.22);
        }
        60% {
          opacity: 1;
          transform: translateY(0);
          background-color: rgba(35, 59, 30, 0.14);
        }
        100% {
          opacity: 1;
          transform: translateY(0);
          background-color: transparent;
        }
      }

      @keyframes poketchBracketBlink {
        0%, 49% {
          opacity: 1;
        }
        50%, 100% {
          opacity: 0.2;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  /* ========================================================================
     2. CRISP 16x16 MONOCHROME PIXEL-LCD MOVE SVGs
     ======================================================================== */
  const MOVE_ICONS = {
    rock: `
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">
        <polygon points="5,2 11,2 14,6 13,12 9,14 4,13 2,8" fill="currentColor" fill-opacity="0.18" />
        <polyline points="5,2 7,7 11,2" />
        <polyline points="2,8 7,7 10,10 14,6" />
        <line x1="10" y1="10" x2="9" y2="14" />
      </svg>
    `,
    paper: `
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">
        <polygon points="3,2 10,2 13,5 13,14 3,14" fill="currentColor" fill-opacity="0.15" />
        <polyline points="10,2 10,5 13,5" />
        <line x1="5.5" y1="7.5" x2="10.5" y2="7.5" />
        <line x1="5.5" y1="10" x2="10.5" y2="10" />
        <line x1="5.5" y1="12" x2="8.5" y2="12" />
      </svg>
    `,
    scissors: `
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">
        <circle cx="4.5" cy="12" r="2.2" fill="currentColor" fill-opacity="0.18" />
        <circle cx="11.5" cy="12" r="2.2" fill="currentColor" fill-opacity="0.18" />
        <line x1="6" y1="10" x2="12" y2="2.5" />
        <line x1="10" y1="10" x2="4" y2="2.5" />
      </svg>
    `
  };

  /* ========================================================================
     3. MOUNT HISTORY SCREEN & APP BADGE INSIDE .poketch-lcd
     ======================================================================== */
  injectScopedStyles();

  const clockAreaEl = lcdEl.querySelector('.poketch-clock-area');
  const groundBarEl = lcdEl.querySelector('.poketch-ground-bar');

  const historyScreenEl = document.createElement('div');
  historyScreenEl.id = 'poketch-app-history';
  historyScreenEl.setAttribute('role', 'region');
  historyScreenEl.setAttribute('aria-label', 'Pokétch Battle Log');
  historyScreenEl.style.display = 'none';
  historyScreenEl.innerHTML = `
    <div class="poketch-history-header">
      <span class="poketch-history-title">BATTLE LOG</span>
      <span id="poketch-history-summary" class="poketch-history-summary">W:0 L:0 D:0</span>
    </div>
    <div id="poketch-history-list" class="poketch-history-list" role="log" aria-live="polite"></div>
  `;
  lcdEl.appendChild(historyScreenEl);

  const appBadgeEl = document.createElement('div');
  appBadgeEl.className = 'poketch-app-badge';
  appBadgeEl.setAttribute('aria-hidden', 'true');
  lcdEl.appendChild(appBadgeEl);

  const summaryEl = historyScreenEl.querySelector('#poketch-history-summary');
  const listEl = historyScreenEl.querySelector('#poketch-history-list');

  /* ========================================================================
     4. EXTENSIBLE POKÉTCH MULTI-APP SWITCHER
     ======================================================================== */
  const APP_REGISTRY = [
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
        historyScreenEl.style.display = visible ? 'flex' : 'none';
      }
    }
  ];

  let activeAppIndex = 0;
  let badgeTimeoutId = null;
  let pingTimeoutId = null;

  function triggerLcdSwitchFeedback(appCode) {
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
    const count = APP_REGISTRY.length;
    activeAppIndex = ((index % count) + count) % count;

    APP_REGISTRY.forEach((app, idx) => {
      app.setVisible(idx === activeAppIndex);
    });

    const currentApp = APP_REGISTRY[activeAppIndex];
    watchRoot.dataset.activeApp = currentApp.id;

    if (announceBadge) {
      triggerLcdSwitchFeedback(currentApp.code);
    }
  }

  const prevBtn = watchRoot.querySelector('#poketch-btn-prev');
  const nextBtn = watchRoot.querySelector('#poketch-btn-next');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      activateApp(activeAppIndex - 1, true);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      activateApp(activeAppIndex + 1, true);
    });
  }

  // Initialize on App 0 (Clock) without flashing badge on initial page load
  activateApp(0, false);

  /* ========================================================================
     5. HISTORY STATE & POKÉTCH LCD RENDERER
     ======================================================================== */
  const historyEntries = [];
  const tallies = { WIN: 0, LOSE: 0, DRAW: 0 };
  let totalRoundsPlayed = 0;

  function formatRoundNumber(num) {
    return `#${String(num).padStart(2, '0')}`;
  }

  function renderOutcomePill(outcome) {
    if (outcome === 'WIN') {
      return '<span class="poketch-pill poketch-pill-win">WIN</span>';
    }
    if (outcome === 'LOSE') {
      return '<span class="poketch-pill poketch-pill-lose">LOSE</span>';
    }
    return '<span class="poketch-pill poketch-pill-draw">DRAW</span>';
  }

  function renderHistory(animateNewest = false) {
    if (summaryEl) {
      summaryEl.textContent = `W:${tallies.WIN} L:${tallies.LOSE} D:${tallies.DRAW}`;
    }

    if (!listEl) return;

    if (historyEntries.length === 0) {
      listEl.innerHTML = `
        <div class="poketch-history-empty">
          <div class="poketch-empty-main">
            <span class="poketch-blink-bracket">[</span> NO DATA <span class="poketch-blink-bracket">]</span>
          </div>
          <div class="poketch-empty-sub">PLAY A ROUND</div>
        </div>
      `;
      return;
    }

    const shouldAnimateTopRow = animateNewest && activeAppIndex === 1;

    listEl.innerHTML = historyEntries
      .map((entry, idx) => {
        const rowClass = idx === 0 && shouldAnimateTopRow
          ? 'poketch-history-row poketch-row-new'
          : 'poketch-history-row';

        return `
          <div class="${rowClass}" aria-label="Round ${entry.round}: Player ${entry.playerMove}, ${entry.outcome}, Computer ${entry.computerMove}">
            <span class="poketch-round-num">${formatRoundNumber(entry.round)}</span>
            <span class="poketch-move-icon" title="Player: ${entry.playerMove}">${MOVE_ICONS[entry.playerMove] || ''}</span>
            <span class="poketch-outcome-slot">${renderOutcomePill(entry.outcome)}</span>
            <span class="poketch-move-icon" title="Computer: ${entry.computerMove}">${MOVE_ICONS[entry.computerMove] || ''}</span>
          </div>
        `;
      })
      .join('');

    listEl.scrollTop = 0;
  }

  renderHistory(false);

  /* ========================================================================
     6. NON-INVASIVE MOVE TRACKING VIA MUTATIONOBSERVER
     ======================================================================== */
  const playerChoiceEl = document.getElementById('player-choice-display');
  const computerChoiceEl = document.getElementById('computer-choice-display');
  const playerScoreEl = document.getElementById('player-score');
  const computerScoreEl = document.getElementById('computer-score');

  const WIN_RULES = {
    rock: 'scissors',
    paper: 'rock',
    scissors: 'paper'
  };

  function detectMoveFromContainer(containerEl) {
    if (!containerEl) return null;

    const explicitChoice = (containerEl.dataset.choice || '').toLowerCase();
    if (explicitChoice === 'rock' || explicitChoice === 'paper' || explicitChoice === 'scissors') {
      return explicitChoice;
    }

    const svg = containerEl.querySelector('svg');
    if (!svg) return null;

    // Match the distinct SVG primitives rendered by script.js
    if (svg.querySelector('polygon')) return 'rock';
    if (svg.querySelector('path')) return 'paper';
    if (svg.querySelector('line')) return 'scissors';

    return null;
  }

  function computeOutcome(playerMove, computerMove) {
    if (playerMove === computerMove) return 'DRAW';
    return WIN_RULES[playerMove] === computerMove ? 'WIN' : 'LOSE';
  }

  function recordResolvedRound() {
    const playerMove = detectMoveFromContainer(playerChoiceEl);
    const computerMove = detectMoveFromContainer(computerChoiceEl);
    if (!playerMove || !computerMove) return;

    const outcome = computeOutcome(playerMove, computerMove);
    totalRoundsPlayed += 1;
    tallies[outcome] += 1;

    historyEntries.unshift({
      round: totalRoundsPlayed,
      playerMove,
      computerMove,
      outcome
    });

    if (historyEntries.length > MAX_HISTORY) {
      historyEntries.length = MAX_HISTORY;
    }

    renderHistory(true);
  }

  let debounceTimerId = null;

  const arenaObserver = new MutationObserver((mutations) => {
    const hasResolvedMoveChange = mutations.some(
      (m) =>
        m.type === 'childList' &&
        (m.target === playerChoiceEl || m.target === computerChoiceEl)
    );

    if (!hasResolvedMoveChange) return;

    if (debounceTimerId) {
      window.clearTimeout(debounceTimerId);
    }

    debounceTimerId = window.setTimeout(() => {
      debounceTimerId = null;
      recordResolvedRound();
    }, DEBOUNCE_MS);
  });

  const observedTargets = [playerChoiceEl, computerChoiceEl, playerScoreEl, computerScoreEl].filter(Boolean);
  observedTargets.forEach((targetEl) => {
    arenaObserver.observe(targetEl, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-choice']
    });
  });
})();