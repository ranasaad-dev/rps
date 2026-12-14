(() => {
  'use strict';

  const watchRoot = document.querySelector('.poketch-watch');
  if (!watchRoot) return;

  /* ========================================================================
     1. 7-SEGMENT DIGIT MAP & LIVE 24-HOUR CLOCK
     ======================================================================== */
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

  const lcdEl = watchRoot.querySelector('.poketch-lcd');
  const digitSlots = [
    watchRoot.querySelector('#poketch-h1'),
    watchRoot.querySelector('#poketch-h2'),
    watchRoot.querySelector('#poketch-m1'),
    watchRoot.querySelector('#poketch-m2')
  ];

  // Ensure all 7 segment nodes exist inside each digit container
  digitSlots.forEach((slot) => {
    if (!slot) return;
    if (slot.querySelectorAll('.seg').length !== 7) {
      slot.innerHTML = ALL_SEGMENTS.map((seg) => `<span class="seg seg-${seg}"></span>`).join('');
    }
  });

  let previousDigits = ['', '', '', ''];
  let previousMinute = null;

  function renderDigit(slotEl, digitChar, shouldSettle) {
    if (!slotEl) return;
    const numericVal = Number(digitChar);
    const activeSet = new Set(SEGMENT_MAP[numericVal] || []);

    ALL_SEGMENTS.forEach((segName) => {
      const segEl = slotEl.querySelector(`.seg-${segName}`);
      if (segEl) {
        segEl.classList.toggle('is-on', activeSet.has(segName));
      }
    });

    if (shouldSettle) {
      slotEl.classList.remove('poketch-digit-settle');
      void slotEl.offsetWidth;
      slotEl.classList.add('poketch-digit-settle');
    }
  }

  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentDigits = [hours[0], hours[1], minutes[0], minutes[1]];
    const minuteRolledOver = previousMinute !== null && previousMinute !== minutes;

    currentDigits.forEach((digit, index) => {
      const changed = previousDigits[index] !== digit;
      renderDigit(digitSlots[index], digit, minuteRolledOver && changed);
    });

    previousDigits = currentDigits;
    previousMinute = minutes;
  }

  // Initialize immediately so there is no 00:00 flash on load
  updateClock();
  window.setInterval(updateClock, 1000);

  /* ========================================================================
     2. PLACEHOLDER NEXT / PREVIOUS APP BUTTON HOOKS
     ======================================================================== */
  const prevBtn = watchRoot.querySelector('#poketch-btn-prev');
  const nextBtn = watchRoot.querySelector('#poketch-btn-next');
  let pingTimeoutId = null;

  function triggerLcdPing() {
    if (!lcdEl) return;
    lcdEl.classList.remove('poketch-lcd-ping');
    void lcdEl.offsetWidth;
    lcdEl.classList.add('poketch-lcd-ping');

    if (pingTimeoutId) {
      window.clearTimeout(pingTimeoutId);
    }
    pingTimeoutId = window.setTimeout(() => {
      lcdEl.classList.remove('poketch-lcd-ping');
    }, 180);
  }

  function handleWatchNavigation(direction) {
    triggerLcdPing();
    // Stub hook for switching future Pokétch watch apps ('prev' | 'next')
    watchRoot.dataset.lastNav = direction;
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => handleWatchNavigation('prev'));
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => handleWatchNavigation('next'));
  }
})();