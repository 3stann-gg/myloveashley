// Drawing engines for everything that falls or twinkles: snow, stars, shooting
// stars and fireworks on the big canvas (Sky), and the snow inside the globe
// (GlobeSnow).
//
// They never touch the page, so they can run in a worker (see snow-worker.js),
// away from the main thread: the snow stays smooth while the page is busy, and
// the page's own animations don't have to wait for the snow. Browsers without
// that fall back to running the same code on the page (see snow-host.js).
//
// Everything is drawn from a few small pre-rendered sprites: one drawImage per
// flake, no gradients or paths per frame.

const LAYERS = [
  { share: 0.5, r: [0.6, 1.3], speed: [10, 18], sway: [4, 10], alpha: [0.3, 0.55], drift: 0.4 },
  { share: 0.36, r: [1.3, 2.4], speed: [20, 32], sway: [8, 18], alpha: [0.5, 0.85], drift: 0.7 },
  { share: 0.14, r: [3, 5.5], speed: [34, 52], sway: [14, 26], alpha: [0.22, 0.42], drift: 1 },
];
// How far down the screen the stars reach, per scene. No entry: no stars.
const STARRY = { tree: 0.5, wish: 0.6 };
const SPARKS = ["255,214,130", "255,150,165", "255,246,224", "160,210,255"];
const LITE_FRAME = 27; // ms: about 30 frames a second on slow phones

const TAU = Math.PI * 2;
const rand = ([a, b]) => a + Math.random() * (b - a);

function makeCanvas(size) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(size, size);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

/** A soft round dot: bright core, feathered edge. */
function dot(stops, size = 48) {
  const c = makeCanvas(size);
  const g = c.getContext("2d");
  const m = size / 2;
  const grad = g.createRadialGradient(m, m, 0, m, m, m);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}
/** A four-pointed twinkle with a small glow. */
function twinkle(rgb, size = 48) {
  const c = dot([[0, `rgba(${rgb},.75)`], [0.25, `rgba(${rgb},.22)`], [0.6, `rgba(${rgb},0)`]], size);
  const g = c.getContext("2d");
  const m = size / 2;
  g.fillStyle = `rgb(${rgb})`;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? m * 0.13 : m * 0.95;
    g.lineTo(m + Math.cos((i * TAU) / 8) * r, m + Math.sin((i * TAU) / 8) * r);
  }
  g.fill();
  return c;
}
const flakeSprite = (soft) =>
  dot([
    [0, "rgba(255,255,255,1)"],
    [soft ? 0.25 : 0.45, "rgba(255,255,255,.95)"],
    [soft ? 0.6 : 0.7, "rgba(240,246,255,.45)"],
    [1, "rgba(240,246,255,0)"],
  ]);

/** Shared loop: start, stop, and half the frame rate on slow phones. */
class Engine {
  constructor(canvas, { reduced = false, lite = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.reduced = reduced;
    this.lite = lite;
    this.running = false;
    this.w = this.h = 0;
    this._tick = (now) => {
      if (!this.running) return;
      requestAnimationFrame(this._tick);
      if (this.lite && now - this.last < LITE_FRAME) return;
      const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
      this.last = now;
      if (this.w) this.draw(now, dt);
    };
  }
  start() {
    if (this.reduced) return this.still();
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._tick);
  }
  stop() {
    this.running = false;
  }
  setLite(on) {
    this.lite = on;
  }
  still() {
    if (this.w) this.draw(performance.now(), 0);
  }
  _resize(w, h, dpr) {
    this.w = w;
    this.h = h;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.scale = dpr;
  }
}

/** The big canvas behind every scene. */
export class Sky extends Engine {
  constructor(canvas, opts) {
    super(canvas, opts);
    this.sharp = flakeSprite(false);
    this.soft = flakeSprite(true);
    this.star = twinkle("255,250,232");
    this.sparks = SPARKS.map((c) => dot([[0, "rgba(255,255,255,1)"], [0.2, `rgba(${c},1)`], [0.5, `rgba(${c},.35)`], [1, `rgba(${c},0)`]], 32));
    this.flakes = [];
    this.stars = [];
    this.rushFlakes = [];
    this.shells = [];
    this.starAlpha = 0;
    this.starReach = 0;
    this.name = "";
    this.nextShooting = 0;
  }

  size(w, h, dpr) {
    this.dpr = dpr;
    this._resize(w, h, Math.min(dpr, this.lite ? 1 : 1.5));
    this._fill();
    if (this.reduced) this.still();
  }

  setLite(on) {
    super.setLite(on);
    if (this.w) this.size(this.w, this.h, this.dpr);
  }

  _fill() {
    const target = Math.min(this.lite ? 60 : 120, Math.round((this.w * this.h) / (this.lite ? 11000 : 8000)));
    if (this.flakes.length > target) this.flakes.length = target;
    while (this.flakes.length < target) this.flakes.push(this._flake(true, this.flakes.length / target));
    const stars = this.lite ? 34 : 64;
    this.stars = Array.from({ length: stars }, (_, i) => ({
      x: 0.02 + (((i + 1) * 0.618034) % 1) * 0.96,
      y: 0.02 + (((i + 1) * 0.7548777) % 1) ** 1.25 * 0.98,
      r: i % 9 === 0 ? 5.5 : 1.6 + (i % 4) * 0.55,
      big: i % 9 === 0,
      phase: i * 1.7,
      freq: 0.6 + (i % 5) * 0.28,
    }));
  }

  _flake(anywhere, u = Math.random(), f = {}) {
    let acc = 0;
    let layer = LAYERS.length - 1;
    for (let i = 0; i < LAYERS.length; i++) {
      acc += LAYERS[i].share;
      if (u <= acc) {
        layer = i;
        break;
      }
    }
    const L = LAYERS[layer];
    f.layer = layer;
    f.r = rand(L.r);
    f.x = Math.random() * this.w;
    f.y = anywhere ? Math.random() * this.h : -f.r * 3 - Math.random() * 20;
    f.vy = rand(L.speed);
    f.phase = Math.random() * TAU;
    f.freq = 0.35 + Math.random() * 0.5;
    f.sway = rand(L.sway);
    f.a = rand(L.alpha);
    f.drift = L.drift;
    return f;
  }

  /** Tells the sky where we are, so stars come out only over the night scenes. */
  scene(name) {
    this.name = name;
    if (STARRY[name]) this.starReach = STARRY[name];
    this.nextShooting = performance.now() + 3500 + Math.random() * 3000;
    if (this.reduced) this.still();
  }

  /** Big soft flakes that fly past the edges, as if the camera moves forward. */
  rush(duration = 1400) {
    if (this.reduced) return;
    const now = performance.now();
    for (let i = 0; i < (this.lite ? 10 : 18); i++) {
      this.rushFlakes.push({
        ang: Math.random() * TAU,
        d: 10 + Math.random() * 60,
        speed: 0.6 + Math.random() * 0.8,
        r: 4 + Math.random() * 9,
        born: now + Math.random() * duration * 0.5,
        life: duration * (0.6 + Math.random() * 0.4),
      });
    }
  }

  /** A firework: rises, then opens as a round burst or a heart. x and y are 0..1 of the screen. */
  firework(x, y, { shape = "round", color = 0, size = 1, delay = 0 } = {}) {
    if (this.reduced || this.shells.length > 6) return;
    const heart = shape === "heart";
    const n = Math.round((heart ? 44 : 38) * (this.lite ? 0.6 : 1));
    const R = Math.min(this.w, this.h) * 0.2 * size;
    const sparks = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU;
      if (heart) {
        const px = 16 * Math.sin(t) ** 3;
        const py = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        return { vx: (px / 16) * R, vy: (py / 16) * R, c: color, s: 1 };
      }
      const k = (i % 3 === 0 ? 0.55 : 1) * (0.85 + Math.random() * 0.2);
      return { vx: Math.cos(t) * R * k, vy: Math.sin(t) * R * k, c: i % 3 === 0 ? 2 : color, s: 0.8 + Math.random() * 0.4 };
    });
    this.shells.push({ x: x * this.w, y: y * this.h, born: performance.now() + delay, rise: 620, life: heart ? 2100 : 1700, sparks });
  }

  draw(now, dt) {
    const c = this.ctx;
    const t = now / 1000;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    this._stars(c, now, t, dt);
    if (this.shells.length) this._fireworks(c, now);
    // A slow, shared breeze so the layers drift together (parallax).
    const breeze = Math.sin(t * 0.13) * 10 + Math.sin(t * 0.31) * 4;
    for (const f of this.flakes) {
      f.y += f.vy * dt;
      f.x += breeze * f.drift * dt;
      if (f.x < -20) f.x += this.w + 40;
      else if (f.x > this.w + 20) f.x -= this.w + 40;
      if (f.y > this.h + 12) this._flake(false, Math.random(), f);
      const near = f.layer === 2;
      const d = f.r * (near ? 3.2 : 2.6);
      c.globalAlpha = f.a;
      c.drawImage(near ? this.soft : this.sharp, f.x + Math.sin(t * f.freq + f.phase) * f.sway - d / 2, f.y - d / 2, d, d);
    }
    if (this.rushFlakes.length) this._rush(c, now);
    c.globalAlpha = 1;
  }

  _stars(c, now, t, dt) {
    const want = STARRY[this.name] ? 1 : 0;
    this.starAlpha = this.reduced ? want : this.starAlpha + (want - this.starAlpha) * Math.min(1, dt * 2.2);
    if (this.starAlpha < 0.02) return;
    const reach = this.h * this.starReach;
    for (const s of this.stars) {
      const tw = this.reduced ? 0.75 : 0.5 + 0.5 * Math.sin(t * s.freq * 2 + s.phase);
      c.globalAlpha = this.starAlpha * (1 - s.y * 0.75) * (s.big ? 0.25 + tw * 0.75 : 0.35 + tw * 0.5);
      const d = s.r * (s.big ? 1.5 + tw * 0.9 : 1.6);
      c.drawImage(s.big ? this.star : this.sharp, s.x * this.w - d / 2, s.y * reach - d / 2, d, d);
    }
    if (this.reduced) return;
    // Now and then, a shooting star.
    if (!this.shooting && now > this.nextShooting) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.shooting = { x: this.w * (dir > 0 ? 0.05 + Math.random() * 0.3 : 0.65 + Math.random() * 0.3), y: this.h * (0.05 + Math.random() * 0.14), dir, born: now };
    }
    const s = this.shooting;
    if (!s) return;
    const p = (now - s.born) / 950;
    if (p >= 1) {
      this.shooting = null;
      this.nextShooting = now + 7000 + Math.random() * 8000;
      return;
    }
    const go = Math.min(this.w, 520) * 0.62 * (1 - (1 - p) ** 2);
    const hx = s.x + s.dir * go;
    const hy = s.y + go * 0.42;
    const tail = 90 * Math.sin(p * Math.PI);
    const g = c.createLinearGradient(hx, hy, hx - s.dir * tail, hy - tail * 0.42);
    g.addColorStop(0, "rgba(255,250,230,.95)");
    g.addColorStop(1, "rgba(255,230,170,0)");
    c.globalAlpha = this.starAlpha * Math.sin(p * Math.PI);
    c.strokeStyle = g;
    c.lineWidth = 1.8;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(hx - s.dir * tail, hy - tail * 0.42);
    c.stroke();
    c.drawImage(this.star, hx - 9, hy - 9, 18, 18);
  }

  _fireworks(c, now) {
    c.globalCompositeOperation = "lighter";
    this.shells = this.shells.filter((s) => now < s.born + s.rise + s.life);
    for (const s of this.shells) {
      const a = now - s.born;
      if (a < 0) continue;
      if (a < s.rise) {
        const p = 1 - (1 - a / s.rise) ** 2;
        const y = this.h * 0.75 + (s.y - this.h * 0.75) * p;
        for (let k = 0; k < 4; k++) {
          c.globalAlpha = (1 - k * 0.24) * 0.8;
          c.drawImage(this.sparks[0], s.x - 4, y + k * 7 - 4, 8, 8);
        }
        continue;
      }
      const p = (a - s.rise) / s.life;
      const fade = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55;
      const fall = p * p * this.h * 0.05;
      for (const q of s.sparks) {
        for (let k = 0; k < 2; k++) {
          const e = 1 - (1 - Math.max(0, p - k * 0.035)) ** 4;
          const d = (k ? 6 : 10) * q.s * (1 - p * 0.45);
          c.globalAlpha = fade * (k ? 0.45 : 1) * (p > 0.5 ? 0.6 + 0.4 * Math.sin(now / 40 + q.vx) : 1);
          c.drawImage(this.sparks[q.c], s.x + q.vx * e - d / 2, s.y + q.vy * e + fall - d / 2, d, d);
        }
      }
    }
    c.globalCompositeOperation = "source-over";
  }

  _rush(c, now) {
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
}

/** Snow (and a little gold glitter) inside the glass. Works in a 270-unit square: the glass and its rim. */
const GLASS = 270;
export class GlobeSnow extends Engine {
  constructor(canvas, opts) {
    super(canvas, opts);
    this.sprite = flakeSprite(false);
    this.gold = twinkle("255,214,120");
    this.r = 129;
    this.swirl = 0;
    this.flakes = [];
    this._fill();
  }

  _fill() {
    const n = this.lite ? 46 : 78;
    this.flakes = Array.from({ length: n }, (_, i) => {
      const gold = i % 4 === 3;
      const far = i % 3 === 0;
      const f = { gold, depth: far ? 0.6 : 1, r: gold ? 2.6 + Math.random() * 2.6 : far ? 0.7 + Math.random() * 0.8 : 0.9 + Math.random() * 1.7 };
      f.a = far ? 0.4 + Math.random() * 0.25 : 0.65 + Math.random() * 0.35;
      this._place(f, true);
      return f;
    });
  }

  size(w, dpr) {
    this.dpr = dpr;
    this._resize(w, w, Math.min(dpr, this.lite ? 1.25 : 2));
    if (!this.running) this.still();
  }

  setLite(on) {
    super.setLite(on);
    this._fill();
    if (this.w) this.size(this.w, this.dpr);
  }

  _place(f, anywhere) {
    const a = Math.random() * TAU;
    const d = Math.sqrt(Math.random()) * this.r;
    f.x = Math.cos(a) * d;
    f.y = anywhere ? Math.sin(a) * d : -this.r + Math.random() * 20;
    f.vx = 0;
    f.vy = (6 + Math.random() * 8) * f.depth;
    f.phase = Math.random() * TAU;
  }

  /** Shake the globe: the snow swirls, then settles. */
  shake(strength = 1) {
    if (this.reduced) return;
    this.swirl = Math.min(2.2, this.swirl + strength);
    for (const f of this.flakes) {
      f.vx += (Math.random() - 0.5) * 70 * strength * f.depth;
      f.vy -= (30 + Math.random() * 60) * strength * f.depth;
    }
  }

  draw(now, dt) {
    const c = this.ctx;
    const t = now / 1000;
    this.swirl *= Math.pow(0.45, dt);
    const ground = this.r * 0.62;
    const dragX = Math.pow(0.35, dt);
    const dragY = Math.pow(0.55, dt);
    const k = (this.w * this.scale) / GLASS;
    c.setTransform(k, 0, 0, k, (GLASS / 2) * k, (GLASS / 2) * k);
    c.clearRect(-GLASS / 2, -GLASS / 2, GLASS, GLASS);
    for (const f of this.flakes) {
      if (dt) {
        // Swirl: a push around the centre while shaken, then gravity and a gentle flutter.
        const dist = Math.hypot(f.x, f.y) || 1;
        f.vx += (-f.y / dist) * this.swirl * 90 * dt * f.depth;
        f.vy += ((f.x / dist) * this.swirl * 90 + 22) * dt * f.depth;
        f.vx *= dragX;
        f.vy = Math.max(f.vy * dragY, -160);
        f.x += (f.vx + Math.sin(t * 1.3 + f.phase) * 3) * dt;
        f.y += (f.vy + 5 * f.depth) * dt;
        if (Math.hypot(f.x, f.y) > this.r || f.y > ground + f.phase * 5) this._place(f, false);
      }
      const d = f.r * 2.6;
      // The glitter is barely there until the globe is shaken.
      c.globalAlpha = f.gold ? Math.min(1, 0.28 + this.swirl * 0.8) * (0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + f.phase))) : f.a;
      c.drawImage(f.gold ? this.gold : this.sprite, f.x - d / 2, f.y - d / 2, d, d);
    }
    c.globalAlpha = 1;
  }
}
