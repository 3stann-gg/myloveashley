// Decorative snow. The canvas sits behind all scene content, controls and text.
//
// Flakes are drawn from a few pre-rendered soft sprites (one drawImage each,
// no per-frame gradients or paths) in three depth layers: far flakes are tiny,
// dim and slow; near flakes are big, soft, faster and sway more.

const LAYERS = [
  { share: 0.5, r: [0.6, 1.3], speed: [10, 18], sway: [4, 10], alpha: [0.3, 0.55], drift: 0.4 },
  { share: 0.36, r: [1.3, 2.4], speed: [20, 32], sway: [8, 18], alpha: [0.5, 0.85], drift: 0.7 },
  { share: 0.14, r: [3, 5.5], speed: [34, 52], sway: [14, 26], alpha: [0.22, 0.42], drift: 1 },
];

const rand = ([a, b]) => a + Math.random() * (b - a);

/** A soft round flake: bright core, feathered edge. Cached by blur amount. */
function sprite(soft) {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(soft ? 0.25 : 0.45, "rgba(255,255,255,.95)");
  grad.addColorStop(soft ? 0.6 : 0.7, "rgba(240,246,255,.45)");
  grad.addColorStop(1, "rgba(240,246,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export class Snow {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.reduced = reduced;
    this.flakes = [];
    this.rushFlakes = [];
    this.running = false;
    this.last = 0;
    this.sharp = sprite(false);
    this.soft = sprite(true);
    this._frame = this._frame.bind(this);
    this.resize();
    window.addEventListener("resize", () => this.resize());
    document.addEventListener("visibilitychange", () => (document.hidden ? this.stop() : this.start()));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.min(120, Math.round((w * h) / 8000));
    if (this.flakes.length > target) this.flakes.length = target;
    while (this.flakes.length < target) this.flakes.push(this._flake(true, this.flakes.length / target));
    if (this.reduced) this._drawStatic();
  }

  _flake(anywhere, u = Math.random(), f = {}) {
    let acc = 0;
    let layer = 0;
    for (let i = 0; i < LAYERS.length; i++) {
      acc += LAYERS[i].share;
      if (u <= acc) {
        layer = i;
        break;
      }
      layer = i;
    }
    const L = LAYERS[layer];
    f.layer = layer;
    f.r = rand(L.r);
    f.x = Math.random() * this.w;
    f.y = anywhere ? Math.random() * this.h : -f.r * 3 - Math.random() * 20;
    f.vy = rand(L.speed);
    f.phase = Math.random() * Math.PI * 2;
    f.freq = 0.35 + Math.random() * 0.5;
    f.sway = rand(L.sway);
    f.a = rand(L.alpha);
    f.drift = L.drift;
    return f;
  }

  start() {
    if (this.reduced) return this._drawStatic();
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  /** Big soft flakes that fly past the edges, as if the camera moves forward. */
  rush(duration = 1400) {
    if (this.reduced) return;
    const now = performance.now();
    for (let i = 0; i < 18; i++) {
      this.rushFlakes.push({
        ang: Math.random() * Math.PI * 2,
        d: 10 + Math.random() * 60,
        speed: 0.6 + Math.random() * 0.8,
        r: 4 + Math.random() * 9,
        born: now + Math.random() * duration * 0.5,
        life: duration * (0.6 + Math.random() * 0.4),
      });
    }
  }

  _draw(f, x, y, alpha) {
    const img = f.layer === 2 ? this.soft : this.sharp;
    const d = f.r * (f.layer === 2 ? 3.2 : 2.6);
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(img, x - d / 2, y - d / 2, d, d);
  }

  _drawStatic() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    for (const f of this.flakes) this._draw(f, f.x, f.y, f.a * 0.8);
    this.ctx.globalAlpha = 1;
  }

  _frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    const t = now / 1000;
    // A slow, shared breeze so the layers drift together (parallax).
    const breeze = Math.sin(t * 0.13) * 10 + Math.sin(t * 0.31) * 4;
    for (const f of this.flakes) {
      f.y += f.vy * dt;
      f.x += breeze * f.drift * dt;
      if (f.x < -20) f.x += this.w + 40;
      else if (f.x > this.w + 20) f.x -= this.w + 40;
      const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
      if (f.y > this.h + 12) this._flake(false, Math.random(), f);
      this._draw(f, x, f.y, f.a);
    }
    if (this.rushFlakes.length) {
      const cx = this.w / 2;
      const cy = this.h * 0.45;
      const maxD = Math.hypot(this.w, this.h) * 0.75;
      this.rushFlakes = this.rushFlakes.filter((f) => now < f.born + f.life);
      for (const f of this.rushFlakes) {
        if (now < f.born) continue;
        const p = (now - f.born) / f.life;
        const e = p * p;
        const d = f.d + e * maxD * f.speed * 1.4;
        const r = f.r * (0.4 + e * 2.2) * 2.4;
        c.globalAlpha = Math.min(1, (1 - p) * 1.6) * 0.85;
        c.drawImage(this.soft, cx + Math.cos(f.ang) * d - r / 2, cy + Math.sin(f.ang) * d - r / 2, r, r);
      }
    }
    c.globalAlpha = 1;
    requestAnimationFrame(this._frame);
  }
}

/**
 * Snow inside the glass globe (SVG circles, clipped by the glass). Some
 * flakes fall behind the bear and the little tree, the rest in front.
 */
export class GlobeSnow {
  constructor(group, { back = null, cx = 160, cy = 170, r = 130, reduced = false } = {}) {
    this.g = group;
    this.cx = cx;
    this.cy = cy;
    this.r = r;
    this.reduced = reduced;
    this.swirl = 0;
    this.running = false;
    const NS = "http://www.w3.org/2000/svg";
    this.flakes = Array.from({ length: 54 }, (_, i) => {
      const behind = back && i % 3 === 0;
      const el = document.createElementNS(NS, "circle");
      el.setAttribute("fill", behind ? "#dfe8f7" : "#fff");
      (behind ? back : group).appendChild(el);
      const f = { el, x: 0, y: 0, vx: 0, vy: 0, r: behind ? 0.6 + Math.random() * 0.9 : 0.8 + Math.random() * 1.8, depth: behind ? 0.6 : 1 };
      this._place(f, true);
      el.setAttribute("r", f.r.toFixed(2));
      el.setAttribute("opacity", (behind ? 0.4 + Math.random() * 0.3 : 0.6 + Math.random() * 0.4).toFixed(2));
      return f;
    });
    this._frame = this._frame.bind(this);
    this._render();
  }

  _place(f, anywhere) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * this.r;
    f.x = this.cx + Math.cos(a) * d;
    f.y = anywhere ? this.cy + Math.sin(a) * d : this.cy - this.r + Math.random() * 20;
    f.vx = 0;
    f.vy = (6 + Math.random() * 8) * f.depth;
    f.phase = Math.random() * Math.PI * 2;
  }

  start() {
    if (this.running || this.reduced) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  /** Shake the globe: the snow swirls, then settles. */
  shake(strength = 1) {
    if (this.reduced) return;
    this.swirl = Math.min(2.2, this.swirl + strength);
    for (const f of this.flakes) {
      f.vx += (Math.random() - 0.5) * 70 * strength * f.depth;
      f.vy -= (30 + Math.random() * 60) * strength * f.depth;
    }
    this.start();
  }

  _frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.swirl *= Math.pow(0.45, dt);
    const ground = this.cy + this.r * 0.62;
    const t = now / 1000;
    for (const f of this.flakes) {
      // Swirl: tangential push around the centre while shaken.
      const dx = f.x - this.cx;
      const dy = f.y - this.cy;
      const dist = Math.hypot(dx, dy) || 1;
      f.vx += (-dy / dist) * this.swirl * 90 * dt * f.depth;
      f.vy += (dx / dist) * this.swirl * 90 * dt * f.depth;
      f.vy += 22 * dt * f.depth; // gravity
      f.vx *= Math.pow(0.35, dt);
      f.vy *= Math.pow(0.55, dt);
      f.vy = Math.max(f.vy, -160);
      // A gentle flutter while settling.
      f.x += (f.vx + Math.sin(t * 1.3 + f.phase) * 3) * dt;
      f.y += (f.vy + 5 * f.depth) * dt;
      if (Math.hypot(f.x - this.cx, f.y - this.cy) > this.r || f.y > ground + Math.random() * 30) {
        this._place(f, false);
      }
    }
    this._render();
    requestAnimationFrame(this._frame);
  }

  _render() {
    for (const f of this.flakes) {
      f.el.setAttribute("cx", f.x.toFixed(1));
      f.el.setAttribute("cy", f.y.toFixed(1));
    }
  }
}
