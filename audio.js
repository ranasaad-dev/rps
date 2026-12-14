/* ==========================================================================
   GAME AUDIO & CALM FABLE BGM CONTROLLER
   ========================================================================== */
class GameAudioEngine {
  constructor() {
    this.isMuted = false;
    this.bgmStarted = false;
    this.targetBgmVolume = 0.26;
    this.sfxVolume = 0.68;

    this.bgm = this.createAudioWithFallback('bgm.wav', { loop: true, volume: 0 });
    this.sfx = {
      win: this.createAudioWithFallback('win.wav', { volume: this.sfxVolume }),
      lose: this.createAudioWithFallback('lose.wav', { volume: this.sfxVolume }),
      draw: this.createAudioWithFallback('draw.wav', { volume: this.sfxVolume })
    };

    this.toggleBtn = document.getElementById('audio-toggle-btn');
    this.init();
  }

  createAudioWithFallback(filename, options = {}) {
    const audio = new Audio(`./${filename}`);
    audio.preload = 'auto';
    audio.loop = Boolean(options.loop);
    audio.volume = typeof options.volume === 'number' ? options.volume : 1;

    // Automatically fall back to ./audio/<filename> if placed inside an audio/ folder
    let triedSubfolder = false;
    audio.addEventListener('error', () => {
      if (!triedSubfolder) {
        triedSubfolder = true;
        audio.src = `./audio/${filename}`;
      }
    });

    return audio;
  }

  init() {
    this.renderToggleIcon();

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.toggleMute();
      });
    }

    // Unlock and gently start calm BGM on first user gesture
    const unlockHandler = () => {
      this.startBgm();
      window.removeEventListener('pointerdown', unlockHandler);
      window.removeEventListener('keydown', unlockHandler);
    };

    window.addEventListener('pointerdown', unlockHandler, { passive: true });
    window.addEventListener('keydown', unlockHandler);

    // Keyboard shortcut: M to mute/unmute
    window.addEventListener('keydown', (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === 'm') {
        this.toggleMute();
      }
    });
  }

  startBgm() {
    if (this.bgmStarted) return;
    this.bgmStarted = true;
    this.bgm.muted = this.isMuted;

    this.bgm
      .play()
      .then(() => {
        this.fadeBgmTo(this.isMuted ? 0 : this.targetBgmVolume, 900);
      })
      .catch(() => {
        this.bgmStarted = false;
      });
  }

  fadeBgmTo(targetVol, durationMs) {
    const startVol = this.bgm.volume;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      this.bgm.volume = startVol + (targetVol - startVol) * progress;
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }

  playOutcome(outcome) {
    this.startBgm();
    if (this.isMuted) return;

    const clip = this.sfx[outcome];
    if (!clip) return;

    try {
      clip.currentTime = 0;
      clip.volume = this.sfxVolume;
      clip.play().catch(() => {});
    } catch (_) {
      // Ignore playback interruption errors
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    this.bgm.muted = this.isMuted;
    Object.values(this.sfx).forEach((clip) => {
      clip.muted = this.isMuted;
    });

    if (!this.isMuted) {
      if (!this.bgmStarted) {
        this.startBgm();
      } else {
        this.bgm.volume = this.targetBgmVolume;
      }
    }

    this.renderToggleIcon();
  }

  renderToggleIcon() {
    if (!this.toggleBtn) return;
    this.toggleBtn.setAttribute('aria-pressed', String(this.isMuted));

    if (this.isMuted) {
      this.toggleBtn.innerHTML = `
        <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      `;
    } else {
      this.toggleBtn.innerHTML = `
        <svg viewBox="0 0 24 24" class="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      `;
    }
  }
}