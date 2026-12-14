/* ==========================================================================
   1. UPWARD STARFIELD CANVAS ENGINE
   ========================================================================== */
class UpwardStarfieldEngine {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.stars = [];
    this.rafId = null;
    this.lastTime = 0;

    // 3 parallax depth layers: back (slow/small), mid, front (fast/larger)
    this.layers = [
      { countRatio: 0.50, speedMin: 14, speedMax: 24, sizeMin: 1.0, sizeMax: 1.4, alphaMin: 0.25, alphaMax: 0.55 },
      { countRatio: 0.33, speedMin: 28, speedMax: 44, sizeMin: 1.4, sizeMax: 1.9, alphaMin: 0.45, alphaMax: 0.78 },
      { countRatio: 0.17, speedMin: 48, speedMax: 72, sizeMin: 1.9, sizeMax: 2.5, alphaMin: 0.65, alphaMax: 0.95 }
    ];

    this.palette = [
      '#FFFFFF', // Crisp white
      '#E2E8F0', // Cool starlight
      '#22D3EE', // Electric cyan tint
      '#C084FC'  // Neon violet tint
    ];

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.populateStars();
  }

  populateStars() {
    const totalStars = Math.max(65, Math.min(130, Math.round((this.width * this.height) / 3600)));
    this.stars = [];

    this.layers.forEach((layer, layerIndex) => {
      const count = Math.round(totalStars * layer.countRatio);
      for (let i = 0; i < count; i++) {
        this.stars.push(this.createStar(layer, layerIndex, true));
      }
    });
  }

  createStar(layer, layerIndex, randomY = false) {
    const colorRoll = Math.random();
    let color = this.palette[0];
    if (colorRoll > 0.84) color = this.palette[2]; // Cyan
    else if (colorRoll > 0.68) color = this.palette[3]; // Violet
    else if (colorRoll > 0.40) color = this.palette[1]; // Starlight

    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + Math.random() * 12,
      radius: (layer.sizeMin + Math.random() * (layer.sizeMax - layer.sizeMin)) * 0.5,
      speed: layer.speedMin + Math.random() * (layer.speedMax - layer.speedMin),
      baseAlpha: layer.alphaMin + Math.random() * (layer.alphaMax - layer.alphaMin),
      twinkleSpeed: 1.4 + Math.random() * 2.6,
      twinklePhase: Math.random() * Math.PI * 2,
      color,
      glow: layerIndex === 2
    };
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.max(0, Math.min((now - this.lastTime) / 1000, 0.05));
      this.lastTime = now;
      this.update(dt, now / 1000);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt, elapsedSec) {
    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      star.y -= star.speed * dt;
      star.currentAlpha =
        star.baseAlpha * (0.72 + 0.28 * Math.sin(elapsedSec * star.twinkleSpeed + star.twinklePhase));

      if (star.y < -6) {
        star.y = this.height + 6;
        star.x = Math.random() * this.width;
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0.08, Math.min(1, star.currentAlpha));
      ctx.fillStyle = star.color;

      if (star.glow) {
        ctx.shadowBlur = 6;
        ctx.shadowColor = star.color;
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, Math.max(0.1, star.radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/* ==========================================================================
   2. CENTER ENERGY SPLASH & WIN/LOSE CLOUD LIGHTNING ENGINE
   ========================================================================== */
class EnergySplashEngine {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.particles = [];
    this.rings = [];
    this.bolts = [];
    this.flashes = [];
    this.rafId = null;
    this.lastTime = 0;

    this.themes = {
      win: {
        primary: '#10B981',
        highlight: '#A7F3D0',
        core: '#FFFFFF'
      },
      lose: {
        primary: '#F43F5E',
        highlight: '#FDA4AF',
        core: '#FFFFFF'
      },
      draw: {
        primary: '#F59E0B',
        highlight: '#FDE68A',
        core: '#FFFBEB'
      }
    };

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Builds a jagged lightning bolt from (x1, y1) to (x2, y2)
   * using perpendicular midpoint displacement and secondary forks.
   */
  generateLightningBolt(x1, y1, x2, y2, displacement, depth = 0) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(5, Math.min(10, Math.round(dist / 14)));
    const perpX = dist > 0 ? -dy / dist : 0;
    const perpY = dist > 0 ? dx / dist : 0;

    const points = [{ x: x1, y: y1 }];
    const branches = [];

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const envelope = Math.sin(t * Math.PI);
      const offset = (Math.random() - 0.5) * 2 * displacement * envelope;
      const px = x1 + dx * t + perpX * offset;
      const py = y1 + dy * t + perpY * offset;
      points.push({ x: px, y: py });

      if (depth === 0 && i > 1 && i < steps - 1 && Math.random() < 0.38) {
        const mainAngle = Math.atan2(dy, dx);
        const forkAngle = mainAngle + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55);
        const forkLen = dist * (0.28 + Math.random() * 0.24);
        const fx = px + Math.cos(forkAngle) * forkLen;
        const fy = py + Math.sin(forkAngle) * forkLen;
        branches.push(this.generateLightningBolt(px, py, fx, fy, displacement * 0.5, 1));
      }
    }

    points.push({ x: x2, y: y2 });
    return { points, branches };
  }

  burst(outcome) {
    if (!this.width || !this.height) {
      this.resize();
    }

    const theme = this.themes[outcome] || this.themes.draw;
    const cx = this.width / 2;
    const cy = this.height / 2;
    const minDim = Math.max(120, Math.min(this.width, this.height));

    // Expanding shockwave rings
    this.rings.push(
      { x: cx, y: cy, radius: 12, maxRadius: minDim * 0.48, life: 0, maxLife: 0.55, color: theme.highlight, lineWidth: 3 },
      { x: cx, y: cy, radius: 10, maxRadius: minDim * 0.36, life: 0, maxLife: 0.42, color: theme.primary, lineWidth: 2 }
    );

    // Radial energy sparks
    const sparkCount = 34;
    for (let i = 0; i < sparkCount; i++) {
      const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.25;
      const speed = 95 + Math.random() * 190;
      const colorRoll = Math.random();
      const color = colorRoll > 0.65 ? theme.core : colorRoll > 0.28 ? theme.highlight : theme.primary;

      this.particles.push({
        x: cx + Math.cos(angle) * 8,
        y: cy + Math.sin(angle) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.8 + Math.random() * 2.6,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.32,
        color,
        streak: Math.random() > 0.35
      });
    }

    // High-voltage lightning effect specifically on Win & Lose cloud
    if (outcome === 'win' || outcome === 'lose') {
      // 1. Bright electric plasma flash behind the cloud
      this.flashes.push({
        x: cx,
        y: cy,
        radius: 120,
        life: 0,
        maxLife: 0.32,
        color: theme.highlight
      });

      // 2. Cloud-perimeter arcs crackling directly around the cloud lobes
      const cloudRx = 82;
      const cloudRy = 42;
      const arcCount = 5;
      for (let i = 0; i < arcCount; i++) {
        const a1 = (Math.PI * 2 * i) / arcCount + (Math.random() - 0.5) * 0.3;
        const a2 = a1 + (Math.PI * 2) / arcCount;
        const x1 = cx + Math.cos(a1) * cloudRx;
        const y1 = cy + Math.sin(a1) * cloudRy;
        const x2 = cx + Math.cos(a2) * cloudRx;
        const y2 = cy + Math.sin(a2) * cloudRy;

        this.bolts.push({
          x1,
          y1,
          x2,
          y2,
          displacement: 15,
          geometry: this.generateLightningBolt(x1, y1, x2, y2, 15, 0),
          life: 0,
          maxLife: 0.44 + Math.random() * 0.14,
          flickerTimer: 0,
          primaryColor: theme.primary,
          highlightColor: theme.highlight,
          coreColor: theme.core,
          thickness: 2.0
        });
      }

      // 3. Forked lightning bolts discharging outward from the cloud edge
      const radialBoltCount = 10;
      for (let i = 0; i < radialBoltCount; i++) {
        const angle = (Math.PI * 2 * i) / radialBoltCount + (Math.random() - 0.5) * 0.32;
        const startX = cx + Math.cos(angle) * (cloudRx * 0.72);
        const startY = cy + Math.sin(angle) * (cloudRy * 0.72);
        const strikeLen = 58 + Math.random() * 54;
        const endX = startX + Math.cos(angle) * strikeLen;
        const endY = startY + Math.sin(angle) * strikeLen;

        this.bolts.push({
          x1: startX,
          y1: startY,
          x2: endX,
          y2: endY,
          displacement: 19,
          geometry: this.generateLightningBolt(startX, startY, endX, endY, 19, 0),
          life: 0,
          maxLife: 0.42 + Math.random() * 0.18,
          flickerTimer: 0,
          primaryColor: theme.primary,
          highlightColor: theme.highlight,
          coreColor: theme.core,
          thickness: 2.3
        });
      }
    }

    this.ensureRunning();
  }

  ensureRunning() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.max(0, Math.min((now - this.lastTime) / 1000, 0.05));
      this.lastTime = now;
      this.update(dt);
      this.render();

      if (this.particles.length || this.rings.length || this.bolts.length || this.flashes.length) {
        this.rafId = requestAnimationFrame(loop);
      } else {
        this.rafId = null;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life += dt;
      if (f.life >= f.maxLife) this.flashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
      } else {
        const ratio = Math.max(0, Math.min(1, r.life / r.maxLife));
        const progress = 1 - Math.pow(1 - ratio, 3);
        r.radius = Math.max(0.1, 10 + (r.maxRadius - 10) * progress);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.93;
        p.vy *= 0.93;
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life += dt;
      b.flickerTimer += dt;
      if (b.life >= b.maxLife) {
        this.bolts.splice(i, 1);
      } else if (b.flickerTimer >= 0.055) {
        b.flickerTimer = 0;
        b.geometry = this.generateLightningBolt(b.x1, b.y1, b.x2, b.y2, b.displacement, 0);
      }
    }
  }

  drawBoltTree(ctx, node, alpha, bolt, isBranch = false) {
    const scale = isBranch ? 0.58 : 1;

    // Outer neon plasma aura
    ctx.save();
    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = bolt.primaryColor;
    ctx.lineWidth = bolt.thickness * 2.5 * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 18;
    ctx.shadowColor = bolt.primaryColor;
    ctx.beginPath();
    node.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    // Mid electric highlight
    ctx.save();
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = bolt.highlightColor;
    ctx.lineWidth = bolt.thickness * 1.25 * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    node.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    // White-hot core
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = bolt.coreColor;
    ctx.lineWidth = Math.max(0.85, bolt.thickness * 0.55 * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    node.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    for (const branch of node.branches) {
      this.drawBoltTree(ctx, branch, alpha * 0.85, bolt, true);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw cloud electric flash
    for (const f of this.flashes) {
      if (f.radius <= 0) continue;
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      grad.addColorStop(0, f.color);
      grad.addColorStop(1, 'rgba(7, 11, 20, 0)');

      ctx.save();
      ctx.globalAlpha = alpha * 0.45;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw shockwave rings
    for (const r of this.rings) {
      if (r.radius <= 0) continue;
      const alpha = Math.max(0, 1 - r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * alpha;
      ctx.shadowBlur = 12;
      ctx.shadowColor = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw forked lightning bolts on Win & Lose cloud
    for (const b of this.bolts) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      this.drawBoltTree(ctx, b.geometry, alpha, b, false);
    }

    // Draw radial sparks
    for (const p of this.particles) {
      if (p.size <= 0) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;

      if (p.streak) {
        ctx.lineWidth = p.size * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/* ==========================================================================
   3. INLINE SVG ICON RENDERER
   ========================================================================== */
const SvgIconRenderer = {
  icons: {
    rock: `
      <svg viewBox="0 0 64 64" class="w-full h-full" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="22,10 43,12 55,26 51,46 34,54 15,49 9,31" fill="currentColor" fill-opacity="0.12" />
        <polyline points="22,10 27,25 43,12" />
        <polyline points="9,31 27,25 36,38 55,26" />
        <polyline points="15,49 36,38 51,46" />
        <line x1="36" y1="38" x2="34" y2="54" />
      </svg>
    `,
    paper: `
      <svg viewBox="0 0 64 64" class="w-full h-full" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M16 9 H39 L50 20 V52 A3 3 0 0 1 47 55 H16 A3 3 0 0 1 13 52 V12 A3 3 0 0 1 16 9 Z" fill="currentColor" fill-opacity="0.12" />
        <polyline points="39,9 39,20 50,20" />
        <line x1="21" y1="29" x2="42" y2="29" />
        <line x1="21" y1="37" x2="42" y2="37" />
        <line x1="21" y1="45" x2="34" y2="45" />
      </svg>
    `,
    scissors: `
      <svg viewBox="0 0 64 64" class="w-full h-full" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="18" cy="46" r="7.5" fill="currentColor" fill-opacity="0.14" />
        <circle cx="46" cy="46" r="7.5" fill="currentColor" fill-opacity="0.14" />
        <line x1="23.5" y1="40.5" x2="47" y2="12" />
        <line x1="40.5" y1="40.5" x2="17" y2="12" />
        <circle cx="32" cy="30" r="2.2" fill="currentColor" />
      </svg>
    `,
    ready: `
      <svg viewBox="0 0 64 64" class="w-full h-full" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="32" cy="32" r="18" stroke-dasharray="6 6" opacity="0.75" />
        <circle cx="32" cy="32" r="5" fill="currentColor" fill-opacity="0.25" />
      </svg>
    `,
    splashCloudDefault: `
      <svg viewBox="0 0 240 130" class="w-full h-full" fill="none" aria-hidden="true">
        <path
          d="M 48 44
             C 44 26, 68 15, 84 26
             C 94 11, 122 10, 134 24
             C 150 11, 178 18, 180 37
             C 202 36, 216 56, 204 74
             C 214 91, 196 111, 175 104
             C 164 119, 136 120, 124 106
             C 110 121, 82 118, 73 103
             C 51 110, 31 92, 42 74
             C 28 59, 35 43, 48 44 Z"
          fill="currentColor"
          fill-opacity="0.24"
          stroke="currentColor"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </svg>
    `,
    splashCloudLightning: `
      <svg viewBox="0 0 240 130" class="w-full h-full overflow-visible" fill="none" aria-hidden="true">
        <!-- Electrified Cloud Base -->
        <path
          d="M 48 44
             C 44 26, 68 15, 84 26
             C 94 11, 122 10, 134 24
             C 150 11, 178 18, 180 37
             C 202 36, 216 56, 204 74
             C 214 91, 196 111, 175 104
             C 164 119, 136 120, 124 106
             C 110 121, 82 118, 73 103
             C 51 110, 31 92, 42 74
             C 28 59, 35 43, 48 44 Z"
          fill="currentColor"
          fill-opacity="0.30"
          stroke="currentColor"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <!-- Jagged Lightning Bolts Striking Off Cloud Perimeter -->
        <g class="cloud-lightning-bolt" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="72,22 62,11 71,8 57,-5" />
          <polyline points="154,19 166,8 158,4 173,-8" />
          <polyline points="203,56 218,50 214,61 232,57" />
          <polyline points="172,104 182,117 172,119 185,132" />
          <polyline points="78,105 66,118 75,121 61,134" />
          <polyline points="38,68 22,63 26,73 9,70" />
        </g>
      </svg>
    `
  },

  getChoiceMarkup(choice) {
    return this.icons[choice] || this.icons.ready;
  },

  getReadyMarkup() {
    return this.icons.ready;
  },

  getSplashCloudMarkup(outcome) {
    if (outcome === 'win' || outcome === 'lose') {
      return this.icons.splashCloudLightning;
    }
    return this.icons.splashCloudDefault;
  }
};

/* ==========================================================================
   4. GAME STATE & INPUT CONTROLLER
   ========================================================================== */
class RockPaperScissorsController {
  constructor(starfieldEngine, splashEngine, audioEngine = null) {
    this.starfield = starfieldEngine;
    this.splash = splashEngine;
    this.audio = audioEngine;

    this.choices = ['rock', 'paper', 'scissors'];
    this.winMap = {
      rock: 'scissors',
      paper: 'rock',
      scissors: 'paper'
    };

    this.state = {
      playerScore: 0,
      computerScore: 0,
      isLocked: false
    };

    // DOM References
    this.playerScoreEl = document.getElementById('player-score');
    this.computerScoreEl = document.getElementById('computer-score');
    this.playerWingEl = document.getElementById('player-wing');
    this.computerWingEl = document.getElementById('computer-wing');
    this.playerChoiceEl = document.getElementById('player-choice-display');
    this.computerChoiceEl = document.getElementById('computer-choice-display');
    this.splashBadgeEl = document.getElementById('splash-badge');
    this.splashCloudEl = document.getElementById('splash-cloud-svg');
    this.splashTextEl = document.getElementById('splash-text');
    this.choiceButtons = Array.from(document.querySelectorAll('.choice-btn'));

    this.anticipationMs = 320;
    this.init();
  }

  init() {
    // Render button icons
    this.choiceButtons.forEach((btn) => {
      const choice = btn.dataset.choice;
      const iconSlot = btn.querySelector('.choice-btn-icon');
      if (iconSlot) {
        iconSlot.innerHTML = SvgIconRenderer.getChoiceMarkup(choice);
      }
      btn.addEventListener('click', () => this.playRound(choice));
    });

    // Render idle ready emblems and default splash cloud container
    this.playerChoiceEl.innerHTML = SvgIconRenderer.getReadyMarkup();
    this.computerChoiceEl.innerHTML = SvgIconRenderer.getReadyMarkup();
    this.playerChoiceEl.classList.add('animate-idle-ready');
    this.computerChoiceEl.classList.add('animate-idle-ready');
    this.splashCloudEl.innerHTML = SvgIconRenderer.getSplashCloudMarkup('draw');

    // Desktop keyboard support: 1/R (Rock), 2/P (Paper), 3/S (Scissors)
    window.addEventListener('keydown', (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === '1' || key === 'r') {
        this.playRound('rock');
      } else if (key === '2' || key === 'p') {
        this.playRound('paper');
      } else if (key === '3' || key === 's') {
        this.playRound('scissors');
      }
    });
  }

  playRound(playerChoice) {
    if (this.state.isLocked || !this.choices.includes(playerChoice)) return;

    this.state.isLocked = true;
    this.setButtonsLocked(true, playerChoice);

    // Trigger anticipation pulse across both wings
    this.playerWingEl.classList.remove('wing-reveal-pulse');
    this.computerWingEl.classList.remove('wing-reveal-pulse');
    this.playerWingEl.classList.add('wing-anticipate');
    this.computerWingEl.classList.add('wing-anticipate');

    // Reset previous center splash badge cleanly during anticipation
    this.splashBadgeEl.classList.remove('animate-splash-in', 'splash-win', 'splash-lose', 'splash-draw');
    this.splashBadgeEl.classList.add('opacity-0', 'scale-50');

    window.setTimeout(() => {
      const computerChoice = this.getRandomChoice();
      const outcome = this.evaluateRound(playerChoice, computerChoice);

      // End anticipation and trigger reveal flash
      this.playerWingEl.classList.remove('wing-anticipate');
      this.computerWingEl.classList.remove('wing-anticipate');
      void this.playerWingEl.offsetWidth;
      this.playerWingEl.classList.add('wing-reveal-pulse');
      this.computerWingEl.classList.add('wing-reveal-pulse');

      // Reveal both chosen move SVGs simultaneously with spring animation
      this.renderRevealMove(this.playerChoiceEl, playerChoice);
      this.renderRevealMove(this.computerChoiceEl, computerChoice);

      // Update score & trigger pop animation
      this.updateScores(outcome);

      // Fire center energy splash canvas & organic badge
      this.triggerCenterSplash(outcome);

      // Unlock input for next round
      this.state.isLocked = false;
      this.setButtonsLocked(false, null);
    }, this.anticipationMs);
  }

  getRandomChoice() {
    const index = Math.floor(Math.random() * this.choices.length);
    return this.choices[index];
  }

  evaluateRound(player, computer) {
    if (player === computer) return 'draw';
    return this.winMap[player] === computer ? 'win' : 'lose';
  }

  renderRevealMove(containerEl, choice) {
    containerEl.classList.remove('animate-idle-ready', 'animate-move-reveal');
    containerEl.innerHTML = SvgIconRenderer.getChoiceMarkup(choice);
    void containerEl.offsetWidth;
    containerEl.classList.add('animate-move-reveal');
  }

  updateScores(outcome) {
    if (outcome === 'win') {
      this.state.playerScore += 1;
      this.playerScoreEl.textContent = String(this.state.playerScore);
      this.triggerScorePop(this.playerScoreEl);
    } else if (outcome === 'lose') {
      this.state.computerScore += 1;
      this.computerScoreEl.textContent = String(this.state.computerScore);
      this.triggerScorePop(this.computerScoreEl);
    }
  }

  triggerScorePop(el) {
    el.classList.remove('animate-score-pop');
    void el.offsetWidth;
    el.classList.add('animate-score-pop');
  }

  triggerCenterSplash(outcome) {
    const labels = {
      win: 'You Win',
      lose: 'You Lose',
      draw: 'Draw'
    };

    const themeClasses = {
      win: 'splash-win',
      lose: 'splash-lose',
      draw: 'splash-draw'
    };

    this.splash.burst(outcome);
    if (this.audio) {
      this.audio.playOutcome(outcome);
    }
    this.splashCloudEl.innerHTML = SvgIconRenderer.getSplashCloudMarkup(outcome);

    this.splashTextEl.textContent = labels[outcome];
    this.splashBadgeEl.classList.remove('opacity-0', 'scale-50', 'splash-win', 'splash-lose', 'splash-draw', 'animate-splash-in');
    this.splashBadgeEl.classList.add(themeClasses[outcome]);
    void this.splashBadgeEl.offsetWidth;
    this.splashBadgeEl.classList.add('animate-splash-in');
  }

  setButtonsLocked(locked, activeChoice) {
    this.choiceButtons.forEach((btn) => {
      btn.disabled = locked;
      btn.classList.toggle('is-active', locked && btn.dataset.choice === activeChoice);
    });
  }
}

/* ==========================================================================
   Bootstrap Application
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const gameShell = document.getElementById('game-shell');
  const starfieldCanvas = document.getElementById('starfield-canvas');
  const arenaEl = document.getElementById('arena');
  const splashCanvas = document.getElementById('splash-canvas');

  const starfieldEngine = new UpwardStarfieldEngine(starfieldCanvas, gameShell);
  starfieldEngine.start();

  const splashEngine = new EnergySplashEngine(splashCanvas, arenaEl);
  const audioEngine = typeof GameAudioEngine !== 'undefined' ? new GameAudioEngine() : null;
  new RockPaperScissorsController(starfieldEngine, splashEngine, audioEngine);
});