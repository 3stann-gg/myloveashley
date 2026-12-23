// Photo-booth strip: up to three pictures in a Christmas frame, drawn on a
// canvas so it can be saved as one image. Five frame designs to choose from.
// Everything happens on the device.

const W = 1200; // strip width in pixels (height follows the number of photos)
const MAT_X = 90;
const MAT_PAD = 20;
const PHOTO_W = W - MAT_X * 2 - MAT_PAD * 2; // 980
const PHOTO_H = Math.round((PHOTO_W * 3) / 4); // 735, the booth takes 4:3 pictures
const MAT_W = W - MAT_X * 2;
const MAT_H = PHOTO_H + MAT_PAD * 2;
const GAP = 46;
const TOP = 330; // title area
const BOTTOM = 400; // message, date and decorations
const TAU = Math.PI * 2;

// ─── Small drawing helpers ──────────────────────────────────────────────

const HOLLY_L = new Path2D("M0 0 C 14 -10 30 -8 40 2 C 34 4 30 10 32 16 C 24 12 16 14 12 20 C 10 12 4 8 -2 8 C 2 6 2 2 0 0 Z");
const HOLLY_R = new Path2D("M0 0 C -14 -10 -30 -8 -40 2 C -34 4 -30 10 -32 16 C -24 12 -16 14 -12 20 C -10 12 -4 8 2 8 C -2 6 -2 2 0 0 Z");
const STAR = new Path2D("M0 -26 L7.6 -8.2 27 -8 11.6 4.4 16.8 23.6 0 12.4 -16.8 23.6 -11.6 4.4 -27 -8 -7.6 -8.2 Z");
const HEART = new Path2D("M0 9 C -14 -1 -20 -9 -14 -16 C -9 -21 -2 -19 0 -13 C 2 -19 9 -21 14 -16 C 20 -9 14 -1 0 9 Z");

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function rand(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function rounded(g, x, y, w, h, r) {
  g.beginPath();
  roundedPath(g, x, y, w, h, r);
}
function roundedPath(g, x, y, w, h, r) {
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function holly(g, x, y, s, flip = false) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -s : s, s);
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowBlur = 6;
  g.shadowOffsetY = 2;
  g.fillStyle = "#2f6b3f";
  g.fill(HOLLY_L);
  g.fillStyle = "#265a35";
  g.fill(HOLLY_R);
  g.shadowColor = "transparent";
  for (const [bx, by, c] of [[-5, -3, "#c8243a"], [6, -4, "#b01d32"], [0, 5, "#d22e44"]]) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(bx, by, 6, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.7)";
    g.beginPath();
    g.arc(bx - 2, by - 2, 1.8, 0, TAU);
    g.fill();
  }
  g.restore();
}

function star(g, x, y, s, light = "#fff1b8", dark = "#d7a843", glow = "rgba(255, 210, 120, .8)") {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const grad = g.createLinearGradient(0, -26, 0, 24);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  g.fillStyle = grad;
  g.shadowColor = glow;
  g.shadowBlur = 18;
  g.fill(STAR);
  g.restore();
}

function heart(g, x, y, s, fill, stroke) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = fill;
  g.shadowColor = "rgba(0,0,0,.25)";
  g.shadowBlur = 6;
  g.shadowOffsetY = 2;
  g.fill(HEART);
  if (stroke) {
    g.shadowColor = "transparent";
    g.setLineDash([3, 3]);
    g.strokeStyle = stroke;
    g.lineWidth = 1.2;
    g.save();
    g.scale(0.8, 0.8);
    g.stroke(HEART);
    g.restore();
    g.setLineDash([]);
  }
  g.restore();
}

function snowflake(g, x, y, r, color = "#fff", lw = 4) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.lineCap = "round";
  g.shadowColor = "rgba(170, 200, 255, .6)";
  g.shadowBlur = 8;
  for (let i = 0; i < 6; i++) {
    g.rotate(TAU / 6);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.55);
    g.lineTo(-r * 0.22, -r * 0.78);
    g.moveTo(0, -r * 0.55);
    g.lineTo(r * 0.22, -r * 0.78);
    g.stroke();
  }
  g.restore();
}

function dots(g, h, { count = 150, color = "255,255,255", min = 0.18, max = 0.63, r0 = 1.2, r1 = 4.4, seed = 11, y0 = 0 } = {}) {
  const r = rand(seed);
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${color},${(min + r() * (max - min)).toFixed(2)})`;
    g.beginPath();
    g.arc(r() * W, y0 + r() * (h - y0), r0 + r() * (r1 - r0), 0, TAU);
    g.fill();
  }
}

/** A soft string of warm bulbs across the top. */
function fairyLights(g, y) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push([60 + t * (W - 120), y + Math.sin(t * Math.PI * 3) * 14 + Math.sin(t * Math.PI) * 26]);
  }
  g.strokeStyle = "rgba(40, 20, 12, .8)";
  g.lineWidth = 3;
  g.beginPath();
  pts.forEach(([x, py], i) => (i ? g.lineTo(x, py) : g.moveTo(x, py)));
  g.stroke();
  for (let i = 2; i < 40; i += 4) {
    const [x, py] = pts[i];
    const glow = g.createRadialGradient(x, py + 12, 0, x, py + 12, 34);
    glow.addColorStop(0, "rgba(255, 214, 140, .75)");
    glow.addColorStop(1, "rgba(255, 214, 140, 0)");
    g.fillStyle = glow;
    g.fillRect(x - 34, py - 22, 68, 68);
    g.fillStyle = "#3b2a1c";
    g.fillRect(x - 5, py - 2, 10, 8);
    const bulb = g.createRadialGradient(x - 3, py + 10, 1, x, py + 13, 11);
    bulb.addColorStop(0, "#fffbe6");
    bulb.addColorStop(0.6, "#ffc86b");
    bulb.addColorStop(1, "#f0a33a");
    g.fillStyle = bulb;
    g.beginPath();
    g.ellipse(x, py + 14, 8, 11, 0, 0, TAU);
    g.fill();
  }
}

function goldBorder(g, H, a = "rgba(233, 196, 106, .95)", b = "rgba(233, 196, 106, .45)") {
  g.strokeStyle = a;
  g.lineWidth = 5;
  rounded(g, 28, 28, W - 56, H - 56, 40);
  g.stroke();
  g.strokeStyle = b;
  g.lineWidth = 2;
  rounded(g, 44, 44, W - 88, H - 88, 30);
  g.stroke();
}

function bauble(g, x, y, r, base, hi) {
  const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  grad.addColorStop(0, hi);
  grad.addColorStop(1, base);
  g.fillStyle = grad;
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowBlur = 8;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = "#d7a843";
  g.fillRect(x - r * 0.3, y - r - 6, r * 0.6, 8);
  g.fillStyle = "rgba(255,255,255,.55)";
  g.beginPath();
  g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.12, -0.6, 0, TAU);
  g.fill();
}

/** A pine swag across the strip, with baubles and a bow in the middle. */
function garland(g, y0, sag, seed = 5, withBow = true) {
  const r = rand(seed);
  const greens = ["#1f5a37", "#2d7047", "#174a2c", "#3c8556", "#255f3b"];
  const at = (t) => [70 + t * (W - 140), y0 + Math.sin(Math.PI * t) * sag];
  g.lineCap = "round";
  g.lineWidth = 4;
  for (let i = 0; i <= 260; i++) {
    const [x, y] = at(i / 260);
    for (let k = 0; k < 6; k++) {
      const a = r() * TAU;
      const len = 14 + r() * 16;
      g.strokeStyle = greens[(r() * greens.length) | 0];
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.7);
      g.stroke();
    }
  }
  const colors = [["#a3182c", "#ff7a8a"], ["#c9a24a", "#fff1b8"], ["#a3182c", "#ff7a8a"], ["#c9a24a", "#fff1b8"]];
  [0.08, 0.2, 0.8, 0.92].forEach((t, i) => {
    const [x, y] = at(t);
    const drop = 16 + (i % 2) * 10;
    g.strokeStyle = "rgba(215, 168, 67, .9)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + drop);
    g.stroke();
    bauble(g, x, y + drop + 16, 16, colors[i][0], colors[i][1]);
  });
  if (withBow) {
    const [x, y] = at(0.5);
    g.fillStyle = "#b01d32";
    g.shadowColor = "rgba(0,0,0,.35)";
    g.shadowBlur = 8;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(x + s * 34, y - 4, 34, 20, s * 0.35, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(x, y + 6);
      g.lineTo(x + s * 26, y + 44);
      g.lineTo(x + s * 12, y + 40);
      g.lineTo(x + s * 4, y + 12);
      g.fill();
    }
    g.fillStyle = "#d22e44";
    g.beginPath();
    g.arc(x, y, 14, 0, TAU);
    g.fill();
    g.shadowColor = "transparent";
  }
}

function peppermint(g, x, y, rad) {
  g.save();
  g.translate(x, y);
  g.shadowColor = "rgba(120, 30, 40, .3)";
  g.shadowBlur = 10;
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(0, 0, rad, 0, TAU);
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = "#d22e44";
  for (let i = 0; i < 8; i += 2) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, rad * 0.92, (i * TAU) / 8 + 0.15, ((i + 1) * TAU) / 8 + 0.15);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(0, 0, rad * 0.22, 0, TAU);
  g.fill();
  g.strokeStyle = "rgba(180, 40, 60, .35)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, rad, 0, TAU);
  g.stroke();
  g.restore();
}

function tape(g, x, y, w, h, angle, color) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = color;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = "rgba(255,255,255,.28)";
  for (let i = -w / 2 + 8; i < w / 2; i += 18) g.fillRect(i, -h / 2, 6, h);
  g.restore();
}

/** Draws `img` to fill w×h without stretching (centre crop). */
function cover(g, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

function fitText(g, s, x, y, max) {
  const w = g.measureText(s).width;
  if (w <= max) return g.fillText(s, x, y);
  g.save();
  g.translate(x, y);
  g.scale(max / w, max / w);
  g.fillText(s, 0, 0);
  g.restore();
}

const goldText = (g) => {
  const t = g.createLinearGradient(0, 160, 0, 290);
  t.addColorStop(0, "#fff3c4");
  t.addColorStop(1, "#e2b35a");
  return t;
};

// ─── The five designs ───────────────────────────────────────────────────

const THEMES = [
  {
    id: "velvet",
    name: "Velvet",
    swatch: "radial-gradient(circle at 35% 30%, #c0304a, #6a0f22 70%)",
    background(g, H) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#7d1427");
      bg.addColorStop(0.5, "#5c0e1d");
      bg.addColorStop(1, "#430a15");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const warm = g.createRadialGradient(W / 2, 200, 20, W / 2, 200, 620);
      warm.addColorStop(0, "rgba(255, 170, 120, .28)");
      warm.addColorStop(1, "rgba(255, 170, 120, 0)");
      g.fillStyle = warm;
      g.fillRect(0, 0, W, 800);
      dots(g, H);
    },
    header: (g) => fairyLights(g, 62),
    title: { fill: goldText, shadow: "rgba(0,0,0,.35)" },
    mat: { color: "#fbf5e6", line: "rgba(201, 162, 74, .75)", radius: 10 },
    corners(g, n) {
      holly(g, MAT_X + 6, TOP + 6, 1.7);
      holly(g, W - MAT_X - 6, TOP + (n - 1) * (MAT_H + GAP) + MAT_H - 6, 1.7, true);
    },
    footer: { color: "#fbefd2", date: "#e9c46a", shadow: "rgba(0,0,0,.3)" },
    bottom(g, fy) {
      holly(g, 150, fy + 300, 2.2);
      holly(g, W - 150, fy + 300, 2.2, true);
      star(g, W / 2, fy + 300, 1.3);
    },
    border: (g, H) => goldBorder(g, H),
  },
  {
    id: "snowy",
    name: "Snowy Night",
    swatch: "radial-gradient(circle at 35% 30%, #4a6fae, #0f1d3a 72%)",
    background(g, H) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0d1a36");
      bg.addColorStop(0.55, "#1a2f5a");
      bg.addColorStop(1, "#22406f");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const moon = g.createRadialGradient(W / 2, 190, 10, W / 2, 190, 560);
      moon.addColorStop(0, "rgba(190, 215, 255, .30)");
      moon.addColorStop(1, "rgba(190, 215, 255, 0)");
      g.fillStyle = moon;
      g.fillRect(0, 0, W, 760);
      dots(g, 330, { count: 70, color: "255,244,214", r0: 0.8, r1: 2.6, seed: 3 });
      dots(g, H, { count: 220, seed: 17 });
    },
    header(g) {
      const r = rand(8);
      for (let i = 0; i < 9; i++) {
        const x = 110 + i * ((W - 220) / 8);
        const y = 84 + Math.sin(i * 1.7) * 14;
        g.strokeStyle = "rgba(220, 235, 255, .5)";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, 44);
        g.lineTo(x, y - 16);
        g.stroke();
        snowflake(g, x, y, 14 + r() * 8, "#f2f7ff", 3);
      }
    },
    title: {
      fill(g) {
        const t = g.createLinearGradient(0, 160, 0, 290);
        t.addColorStop(0, "#ffffff");
        t.addColorStop(1, "#b9d0f2");
        return t;
      },
      shadow: "rgba(120, 170, 255, .6)",
    },
    mat: { color: "#f6faff", line: "rgba(140, 170, 215, .8)", radius: 12 },
    corners(g, n) {
      snowflake(g, MAT_X + 10, TOP + 10, 40, "#ffffff", 5);
      snowflake(g, W - MAT_X - 10, TOP + (n - 1) * (MAT_H + GAP) + MAT_H - 10, 40, "#ffffff", 5);
    },
    footer: { color: "#eef4ff", date: "#a9c4ec", shadow: "rgba(0,0,0,.35)" },
    bottom(g, fy, H) {
      const base = H - 44;
      const hill = g.createLinearGradient(0, fy + 270, 0, base);
      hill.addColorStop(0, "#ffffff");
      hill.addColorStop(1, "#cfe0f7");
      g.fillStyle = hill;
      g.beginPath();
      g.moveTo(44, base);
      g.bezierCurveTo(260, fy + 270, 520, fy + 330, W / 2, fy + 300);
      g.bezierCurveTo(760, fy + 270, 980, fy + 320, W - 44, fy + 290);
      g.lineTo(W - 44, base);
      g.closePath();
      g.fill();
      for (const [x, s] of [[150, 1], [230, 0.7], [960, 0.85], [1050, 1.05]]) {
        const y = fy + 318 - s * 20;
        g.fillStyle = "#17305a";
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo(x, y - 70 * s + k * 22 * s);
          g.lineTo(x - (26 + k * 8) * s, y - 26 * s + k * 22 * s);
          g.lineTo(x + (26 + k * 8) * s, y - 26 * s + k * 22 * s);
          g.closePath();
          g.fill();
        }
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.arc(x, y - 66 * s, 7 * s, 0, TAU);
        g.fill();
      }
      star(g, W / 2, fy + 262, 1.1, "#ffffff", "#c9dcf7", "rgba(170, 200, 255, .9)");
    },
    border: (g, H) => goldBorder(g, H, "rgba(225, 236, 252, .95)", "rgba(225, 236, 252, .45)"),
  },
  {
    id: "candy",
    name: "Candy Cane",
    swatch: "repeating-linear-gradient(45deg, #d22e44 0 6px, #fff8ef 6px 12px)",
    background(g, H) {
      g.fillStyle = "#fff8ef";
      g.fillRect(0, 0, W, H);
      const r = rand(21);
      const cols = ["210,46,68", "47,107,63", "215,168,67"];
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `rgba(${cols[i % 3]},${(0.18 + r() * 0.25).toFixed(2)})`;
        g.beginPath();
        g.arc(r() * W, r() * H, 2 + r() * 4, 0, TAU);
        g.fill();
      }
    },
    header(g) {
      peppermint(g, 122, 116, 46);
      peppermint(g, W - 122, 116, 46);
    },
    title: { fill: () => "#c8243a", shadow: "rgba(200, 36, 58, .18)" },
    mat: { color: "#ffffff", line: "rgba(210, 46, 68, .55)", radius: 8, shadow: "rgba(120, 30, 40, .28)" },
    corners(g, n) {
      peppermint(g, MAT_X + 8, TOP + 8, 30);
      peppermint(g, W - MAT_X - 8, TOP + (n - 1) * (MAT_H + GAP) + MAT_H - 8, 30);
    },
    footer: { color: "#2f6b3f", date: "#c8243a", shadow: "rgba(0,0,0,0)" },
    bottom(g, fy) {
      peppermint(g, W / 2 - 110, fy + 300, 30);
      holly(g, W / 2, fy + 300, 1.8);
      peppermint(g, W / 2 + 110, fy + 300, 30);
    },
    border(g, H) {
      const p = document.createElement("canvas");
      p.width = 40;
      p.height = 40;
      const q = p.getContext("2d");
      q.fillStyle = "#ffffff";
      q.fillRect(0, 0, 40, 40);
      q.fillStyle = "#d22e44";
      for (const o of [-40, 0, 40]) {
        q.beginPath();
        q.moveTo(o, 40);
        q.lineTo(o + 20, 40);
        q.lineTo(o + 60, 0);
        q.lineTo(o + 40, 0);
        q.closePath();
        q.fill();
      }
      g.save();
      g.fillStyle = g.createPattern(p, "repeat");
      g.beginPath();
      roundedPath(g, 22, 22, W - 44, H - 44, 42);
      roundedPath(g, 56, 56, W - 112, H - 112, 26);
      g.fill("evenodd");
      g.strokeStyle = "rgba(160, 20, 40, .5)";
      g.lineWidth = 2;
      rounded(g, 56, 56, W - 112, H - 112, 26);
      g.stroke();
      g.restore();
    },
  },
  {
    id: "pine",
    name: "Pine & Gold",
    swatch: "radial-gradient(circle at 35% 30%, #3a7a55, #12301f 72%)",
    background(g, H) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#1f4a34");
      bg.addColorStop(0.5, "#163826");
      bg.addColorStop(1, "#0f2a1b");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const warm = g.createRadialGradient(W / 2, 240, 20, W / 2, 240, 600);
      warm.addColorStop(0, "rgba(255, 210, 120, .18)");
      warm.addColorStop(1, "rgba(255, 210, 120, 0)");
      g.fillStyle = warm;
      g.fillRect(0, 0, W, 800);
      dots(g, H, { count: 130, color: "240,205,120", min: 0.15, max: 0.55, r0: 1, r1: 3.2, seed: 29 });
    },
    header: (g) => garland(g, 70, 40, 5, true),
    title: { fill: goldText, shadow: "rgba(0,0,0,.4)" },
    mat: { color: "#fbf5e6", line: "rgba(201, 162, 74, .85)", radius: 10 },
    corners(g, n) {
      star(g, MAT_X + 8, TOP + 8, 1.05);
      star(g, W - MAT_X - 8, TOP + (n - 1) * (MAT_H + GAP) + MAT_H - 8, 1.05);
    },
    footer: { color: "#fbefd2", date: "#e9c46a", shadow: "rgba(0,0,0,.35)" },
    bottom(g, fy) {
      bauble(g, W / 2 - 120, fy + 300, 20, "#a3182c", "#ff7a8a");
      star(g, W / 2, fy + 296, 1.3);
      bauble(g, W / 2 + 120, fy + 300, 20, "#a3182c", "#ff7a8a");
    },
    border: (g, H) => goldBorder(g, H),
  },
  {
    id: "kraft",
    name: "Kraft Paper",
    swatch: "radial-gradient(circle at 35% 30%, #dcb98c, #a77a4b 75%)",
    background(g, H) {
      g.fillStyle = "#c39a6b";
      g.fillRect(0, 0, W, H);
      const r = rand(41);
      for (let i = 0; i < 4200; i++) {
        g.fillStyle = r() < 0.5 ? `rgba(90,58,28,${(r() * 0.18).toFixed(2)})` : `rgba(255,236,200,${(r() * 0.16).toFixed(2)})`;
        g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5);
      }
      const v = g.createRadialGradient(W / 2, H / 2, W * 0.4, W / 2, H / 2, H * 0.62);
      v.addColorStop(0, "rgba(60,35,15,0)");
      v.addColorStop(1, "rgba(60,35,15,.28)");
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
    },
    header(g) {
      const at = (t) => [70 + t * (W - 140), 66 + Math.sin(Math.PI * t) * 40];
      g.strokeStyle = "#6b4a2b";
      g.lineWidth = 4;
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const [x, y] = at(i / 40);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
      const fills = ["#fffaf0", "#c8243a", "#fffaf0", "#2f6b3f", "#fffaf0", "#c8243a", "#fffaf0"];
      fills.forEach((c, i) => {
        const [x, y] = at((i + 1) / (fills.length + 1));
        heart(g, x, y + 22, 1.5, c, c === "#fffaf0" ? "#c8243a" : "#fffaf0");
      });
    },
    title: { fill: () => "#fffaf0", shadow: "rgba(70, 40, 15, .55)" },
    mat: { color: "#ffffff", line: "rgba(0,0,0,0)", radius: 4, shadow: "rgba(60, 35, 15, .45)", tilt: [-0.018, 0.014, -0.01] },
    afterPhoto(g, x, y, w, h, i) {
      const c = i % 2 ? "rgba(47, 107, 63, .62)" : "rgba(200, 36, 58, .58)";
      tape(g, x + 34, y + 10, 170, 46, -0.62, c);
      tape(g, x + w - 34, y + 10, 170, 46, 0.62, c);
    },
    corners() {},
    footer: { color: "#fffaf0", date: "#4a2c17", shadow: "rgba(60, 35, 15, .5)" },
    bottom(g, fy) {
      snowflake(g, 170, fy + 300, 30, "#fffaf0", 4);
      heart(g, W / 2 - 60, fy + 304, 1.6, "#c8243a", "#fffaf0");
      heart(g, W / 2, fy + 296, 2, "#fffaf0", "#c8243a");
      heart(g, W / 2 + 60, fy + 304, 1.6, "#2f6b3f", "#fffaf0");
      snowflake(g, W - 170, fy + 300, 30, "#fffaf0", 4);
    },
    border(g, H) {
      g.save();
      g.strokeStyle = "rgba(255, 250, 240, .95)";
      g.lineWidth = 9;
      g.lineCap = "round";
      g.setLineDash([26, 16]);
      rounded(g, 40, 40, W - 80, H - 80, 34);
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = "rgba(255, 250, 240, .5)";
      g.lineWidth = 2;
      rounded(g, 24, 24, W - 48, H - 48, 44);
      g.stroke();
      g.restore();
    },
  },
];

export const FRAMES = THEMES.map(({ id, name, swatch }) => ({ id, name, swatch }));
const byId = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

/**
 * @param {string[]} photos data URLs (1 to 3)
 * @param {{title: string, footer: string, date: string}} text
 * @param {string} frame one of FRAMES[].id
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function composeStrip(photos, text, frame = "velvet") {
  const th = byId(frame);
  const imgs = await Promise.all(photos.slice(0, 3).map(loadImage));
  await Promise.all([
    document.fonts.load('400 150px "Great Vibes"'),
    document.fonts.load('700 90px "Caveat"'),
    document.fonts.load('italic 400 44px "Lora"'),
  ]).catch(() => {});

  const n = imgs.length;
  const H = TOP + n * MAT_H + (n - 1) * GAP + BOTTOM;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");

  th.background(g, H);
  th.header(g);

  // Title.
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = '400 150px "Great Vibes", "Segoe UI Symbol", cursive';
  g.fillStyle = th.title.fill(g);
  g.shadowColor = th.title.shadow;
  g.shadowBlur = 16;
  g.shadowOffsetY = 4;
  fitText(g, text.title, W / 2, 272, W - 220);
  g.shadowColor = "transparent";
  g.shadowOffsetY = 0;

  // Photos on mats.
  const m = th.mat;
  imgs.forEach((img, i) => {
    const y = TOP + i * (MAT_H + GAP);
    g.save();
    const tilt = m.tilt ? m.tilt[i % m.tilt.length] : 0;
    if (tilt) {
      g.translate(MAT_X + MAT_W / 2, y + MAT_H / 2);
      g.rotate(tilt);
      g.translate(-(MAT_X + MAT_W / 2), -(y + MAT_H / 2));
    }
    g.save();
    g.shadowColor = m.shadow || "rgba(0,0,0,.45)";
    g.shadowBlur = 26;
    g.shadowOffsetY = 10;
    g.fillStyle = m.color;
    rounded(g, MAT_X, y, MAT_W, MAT_H, m.radius);
    g.fill();
    g.restore();
    cover(g, img, MAT_X + MAT_PAD, y + MAT_PAD, PHOTO_W, PHOTO_H);
    g.strokeStyle = m.line;
    g.lineWidth = 2;
    g.strokeRect(MAT_X + MAT_PAD - 1, y + MAT_PAD - 1, PHOTO_W + 2, PHOTO_H + 2);
    if (th.afterPhoto) th.afterPhoto(g, MAT_X, y, MAT_W, MAT_H, i, n);
    g.restore();
  });
  th.corners(g, n);

  // Message and date.
  const fy = TOP + n * MAT_H + (n - 1) * GAP;
  g.textAlign = "center";
  g.fillStyle = th.footer.color;
  g.font = '700 92px "Caveat", "Segoe UI Symbol", cursive';
  g.shadowColor = th.footer.shadow;
  g.shadowBlur = 10;
  fitText(g, text.footer, W / 2, fy + 140, W - 200);
  g.shadowColor = "transparent";
  if (text.date) {
    g.fillStyle = th.footer.date;
    g.font = 'italic 400 44px "Lora", Georgia, serif';
    g.fillText(text.date, W / 2, fy + 214);
  }
  th.bottom(g, fy, H);
  th.border(g, H);
  return c;
}

export const toBlob = (canvas, type = "image/jpeg", q = 0.92) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, q));
