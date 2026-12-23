import * as Art from "./art.js";
import { Music } from "./audio.js";
import { createSnow } from "./snow-host.js";
import { composeStrip, toBlob, FRAMES } from "./strip.js";

// ─── Data & helpers ─────────────────────────────────────────────────────

const DATA = window.XMAS_DATA || { content: {}, photos: [], memories: [] };
const T = DATA.content;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const motionMQ = matchMedia("(prefers-reduced-motion: reduce)");
const reduced = () => motionMQ.matches;
const text = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), T) ?? "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CANCEL = Symbol("cancel");

const app = $("#app");

// ─── Slow phones ────────────────────────────────────────────────────────
// "Lite" keeps the whole story but drops the costly extras: fewer flakes at a
// lower resolution, no blur or drifting lights, fewer twinkles. It is on from the
// start for phones that say they're small, and switches on by itself when the
// frames turn out slow. (?lite=1 or ?lite=0 in the address forces it, to compare.)
const forcedLite = new URLSearchParams(location.search).get("lite");
const P = {
  lite: forcedLite
    ? forcedLite === "1"
    : (navigator.deviceMemory || 8) <= 2 ||
      ((navigator.deviceMemory || 8) <= 4 && (navigator.hardwareConcurrency || 8) <= 4) ||
      !!navigator.connection?.saveData,
  probing: false,
};
const root = document.documentElement;
root.classList.toggle("lite", P.lite);
function goLite() {
  if (P.lite || forcedLite) return;
  P.lite = true;
  root.classList.add("lite");
  snow.setLite(true);
  globeSnow.setLite(true);
}
/** Times a second of frames once a scene has settled; slow ones switch the extras off. */
function checkFrames() {
  if (P.lite || P.probing || forcedLite || reduced()) return;
  P.probing = true;
  setTimeout(() => {
    const times = [];
    let last = 0;
    const step = (now) => {
      if (document.hidden || S.busy) return void (P.probing = false);
      if (last) times.push(now - last);
      last = now;
      if (times.length < 45) return requestAnimationFrame(step);
      P.probing = false;
      times.sort((a, b) => a - b);
      if (times[22] > 24 || times[38] > 45) goLite();
    };
    requestAnimationFrame(step);
  }, 900);
}
// Focus rings are for people using keys; taps never need them.
document.addEventListener("keydown", () => root.classList.add("keys"), true);
document.addEventListener("pointerdown", () => root.classList.remove("keys"), true);

const music = new Music();
music.useSong(DATA.song); // her song, if one was added at build time
const S = {
  scene: "globe",
  epoch: 0,
  busy: false,
  globeTaps: 0,
  parolWished: false,
  group: 0,
  lit: new Set(),
  giftOpened: false,
  letterDone: false,
  inviteShown: false,
  posing: false,
  paging: false,
};

/** Runs an async sequence that is cancelled when the scene epoch changes. */
function seq(fn) {
  const ep = S.epoch;
  const w = async (ms) => {
    await sleep(reduced() ? Math.min(ms, 160) : ms);
    if (ep !== S.epoch) throw CANCEL;
  };
  return fn(w).catch((e) => {
    if (e !== CANCEL) console.error(e);
  });
}

const turns = []; // the pictures taking turns in the frame: only while the tree is on screen
const running = new Set();
function anim(el, keyframes, opts) {
  if (!el) return { finished: Promise.resolve(), cancel() {} };
  const o = { ...opts };
  if (reduced()) {
    o.duration = Math.min(o.duration ?? 300, 220);
    o.delay = 0;
  }
  const a = el.animate(keyframes, o);
  running.add(a);
  a.finished.then(
    () => o.fill !== "forwards" && running.delete(a),
    () => running.delete(a)
  );
  return a;
}
function cancelAnims(root) {
  for (const a of [...running]) {
    const t = a.effect && a.effect.target;
    if (!root || (t && root.contains(t))) {
      a.cancel();
      running.delete(a);
    }
  }
}
const done = (a) => a.finished.catch(() => {});

// ─── Build the page ─────────────────────────────────────────────────────

document.body.insertAdjacentHTML("afterbegin", Art.sharedDefs());
// Scenery: snowy fir boughs framing the globe and the night finale, a forest behind the tree.
$(".sky-globe").innerHTML = Art.boughSVG("bough-tl") + Art.boughSVG("bough-tr");
$(".sky-tree").innerHTML = Art.moonSVG() + Art.forestSVG();
$(".sky-wish").innerHTML = Art.boughSVG("bough-tl") + Art.boughSVG("bough-tr");
document.title = T.pageTitle || document.title;
$$("[data-text]").forEach((el) => (el.textContent = text(el.dataset.text)));

// Pictures: real photos when supplied, otherwise three illustrated memories.
const ITEMS = DATA.photos.length
  ? DATA.photos.map((p, i) => ({
      full: p.full,
      thumb: p.thumb,
      w: p.width,
      h: p.height,
      aspect: p.thumbAspect,
      caption: p.caption || text("tree.defaultCaption"),
      note: p.note || text("tree.defaultNote"),
      n: i + 1,
    }))
  : Art.illustratedMemories().map((m, i) => ({
      full: m.src,
      thumb: m.src,
      w: m.width,
      h: m.height,
      aspect: m.width / m.height,
      caption: DATA.memories?.[i]?.caption || text("tree.defaultCaption"),
      note: DATA.memories?.[i]?.note || text("tree.defaultNote"),
      n: i + 1,
      illustrated: true,
    }));
const PER_GROUP = 3;
const GROUPS = Math.max(1, Math.ceil(ITEMS.length / PER_GROUP));

// Scene 1
// Wide screens get a longer string of lights, not bigger bulbs.
const across = Math.max(400, innerWidth);
$(".lights", $("#scene-globe")).innerHTML = Art.lightsSVG(Math.round(across / 36), across);
const globeBtn = $("#globe-btn");
globeBtn.innerHTML = Art.globeSVG() + '<canvas class="globe-snow" aria-hidden="true"></canvas>';
globeBtn.setAttribute("aria-label", text("globe.globeLabel"));
const globeBear = $(".globe-bear");
const { sky: snow, globe: globeSnow } = createSnow(
  { sky: $("#snow"), globe: $(".globe-snow") },
  { reduced: reduced(), lite: P.lite }
);

// Scene 2
$(".tree-art").innerHTML = Art.treeSVG();
// Bulb glows are HTML so their twinkle runs on the compositor (no SVG repaint).
$(".tree-art").insertAdjacentHTML(
  "beforeend",
  `<div class="tree-glows" aria-hidden="true">${Art.treeBulbs()
    .map(
      ([x, y], i) =>
        `<span class="tg" style="left:${((x / Art.TREE_VIEW.w) * 100).toFixed(2)}%;top:${((y / Art.TREE_VIEW.h) * 100).toFixed(2)}%;--d:${(-((i * 0.77) % 3.2)).toFixed(2)}s;--t:${(2.6 + (i % 5) * 0.35).toFixed(2)}s"></span>`
    )
    .join("")}</div>`
);
const parolBtn = $("#parol-btn");
parolBtn.innerHTML = Art.parolSVG();
parolBtn.setAttribute("aria-label", text("tree.parolLabel"));
const treeGift = $("#tree-gift");
treeGift.innerHTML = Art.giftSVG("small");
treeGift.setAttribute("aria-label", text("tree.giftLabel"));
const treeFit = $(".tree-fit");

// Little friends: Santa flies past behind the tree, a snowman stands by it. Both react to a tap.
const santaBtn = $("#santa-btn");
const santaBubble = $("#santa-bubble");
const snowmanBtn = $("#snowman-btn");
const snowmanBubble = $("#snowman-bubble");
santaBtn.innerHTML = Art.santaSVG();
snowmanBtn.innerHTML = Art.snowmanSVG();
const lines = (path, fallback) => {
  const v = text(path);
  return Array.isArray(v) && v.length ? v : fallback;
};
const talk = { santa: 0, snowman: 0 };
function replayClass(el, cls) {
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  el.classList.add(cls);
}
/** A small burst of stars (or snow) from an element, on the effects layer. */
function toyBurst(el, n, colors, { spread = 1, lift = 0 } = {}) {
  const r = el.getBoundingClientRect();
  const star = (c) =>
    `<svg viewBox="-10 -10 20 20"><path d="M0 -9 L 2 -2 L 9 0 L 2 2 L 0 9 L -2 2 L -9 0 L -2 -2 Z" fill="${c}"/></svg>`;
  const count = reduced() || P.lite ? Math.ceil(n / 2) : n;
  for (let k = 0; k < count; k++) {
    const p = document.createElement("div");
    p.className = "toy-fx";
    p.innerHTML = star(colors[k % colors.length]);
    $("#fx").appendChild(p);
    const x0 = r.left + r.width * (0.3 + Math.random() * 0.4);
    const y0 = r.top + r.height * (0.2 + Math.random() * 0.4);
    const ang = (k / count) * Math.PI * 2 + Math.random() * 0.5;
    const d = (34 + Math.random() * 46) * spread;
    const s = 0.5 + Math.random() * 0.8;
    const a = anim(
      p,
      [
        { transform: `translate(${x0}px, ${y0}px) scale(.2) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${x0 + Math.cos(ang) * d * 0.6}px, ${y0 + Math.sin(ang) * d * 0.6 - lift}px) scale(${s}) rotate(45deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${x0 + Math.cos(ang) * d}px, ${y0 + Math.sin(ang) * d + 26 - lift * 0.8}px) scale(${s * 0.6}) rotate(120deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 500, delay: k * 20, easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" }
    );
    done(a).then(() => p.remove());
  }
}
/** Santa drops a tiny present that tumbles down and fades. */
function dropPresent(el) {
  const r = el.getBoundingClientRect();
  const p = document.createElement("div");
  p.className = "toy-fx";
  p.style.width = p.style.height = `${Math.round(r.height * 0.42)}px`;
  p.innerHTML = `<svg viewBox="-16 -28 32 32">${Art.tinyGift()}</svg>`;
  $("#fx").appendChild(p);
  const x0 = r.left + r.width * 0.28;
  const y0 = r.top + r.height * 0.55;
  const a = anim(
    p,
    [
      { transform: `translate(${x0}px, ${y0}px) rotate(0deg) scale(.6)`, opacity: 0 },
      { transform: `translate(${x0 + 6}px, ${y0 + 20}px) rotate(-20deg) scale(1)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${x0 - 10}px, ${y0 + 170}px) rotate(200deg) scale(.9)`, opacity: 0 },
    ],
    { duration: 1700, easing: "cubic-bezier(.4,0,.8,.6)" }
  );
  done(a).then(() => p.remove());
}
/** Keeps a bubble that travels with Santa on screen: nudged sideways, or under him if there's no room above. */
function placeToyBubble(b) {
  b.classList.remove("below");
  b.style.removeProperty("--nudge");
  const pad = 8;
  let r = b.getBoundingClientRect();
  if (r.top < pad) {
    b.classList.add("below");
    r = b.getBoundingClientRect();
  }
  const n = r.left < pad ? pad - r.left : r.right > innerWidth - pad ? innerWidth - pad - r.right : 0;
  if (n) b.style.setProperty("--nudge", `${Math.round(n)}px`);
}
santaBtn.addEventListener("click", () => {
  if (santaBtn.classList.contains("ho")) return;
  const toys = $(".sky-toys");
  replayClass(santaBtn, "ho");
  toys.classList.add("front");
  const say = lines("tree.santa", ["Ho ho ho! Merry Christmas! ♡"]);
  showBubble(santaBubble, say[talk.santa++ % say.length], 2600);
  placeToyBubble(santaBubble);
  toyBurst(santaBtn, 12, ["#ffc86b", "#fff6d8", "#ffe6a8"]);
  dropPresent(santaBtn);
  clearTimeout(santaBtn._t);
  santaBtn._t = setTimeout(() => {
    santaBtn.classList.remove("ho");
    toys.classList.remove("front");
  }, 2700);
});
snowmanBtn.addEventListener("click", () => {
  replayClass(snowmanBtn, "happy");
  const say = lines("tree.snowman", ["Brrr! Merry Christmas! ♡"]);
  showBubble(snowmanBubble, say[talk.snowman++ % say.length], 2600);
  toyBurst(snowmanBtn, 9, ["#ffffff", "#e6f0ff", "#ffd9e0"]);
  clearTimeout(snowmanBtn._t);
  snowmanBtn._t = setTimeout(() => snowmanBtn.classList.remove("happy"), 1500);
});
const garland = $$(".garland path", treeFit);

// Where each picture hangs (% of the tree box). Each string is tied to a real
// branch and the card hangs over the tree on every screen size (measured).
const SLOTS = [
  { x: 42, y: 34, tilt: -2.5, sway: 4.4, delay: -1.1 },
  { x: 66, y: 53.5, tilt: 2.5, sway: 3.8, delay: -2.3 },
  { x: 34, y: 55, tilt: -1.5, sway: 4.9, delay: -0.4 },
];
// Once the picture frame hangs at the top too, the pictures move over (and get a
// little smaller) so the four never cover each other on any screen (measured).
const SLOTS_WITH_FRAME = [
  { x: 38, y: 38 },
  { x: 66, y: 44 },
  { x: 30, y: 56 },
];
const ornHTML = (inner) => `
  <span class="orn-drop">
    <span class="orn-string"></span>
    <span class="orn-bow">${Art.bowSVG()}</span>
    <span class="orn-bulb"></span>
    <span class="orn-card">${inner}</span>
  </span>`;
const slots = SLOTS.map((p, k) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ornament";
  b.dataset.slot = k;
  b.style.cssText = `--x:${p.x}%;--y:${p.y}%;--tilt:${p.tilt}deg;--sway:${p.sway}s;--sway-delay:${p.delay}s`;
  b.innerHTML = ornHTML(`<span class="orn-window"><img alt="" decoding="async" draggable="false"></span><span class="orn-foot"></span>`);
  b.addEventListener("click", () => openViewer(+b.dataset.index));
  $("#ornaments").appendChild(b);
  return b;
});
const inviteOrn = $("#invite-ornament");
inviteOrn.style.cssText = `--x:50%;--y:17%;--tilt:-1deg;--sway:5.2s`;

/** Photo ornaments in their usual places, or moved over for the picture frame. */
function placeSlots(withFrame) {
  treeFit.classList.toggle("with-frame", withFrame);
  slots.forEach((b, k) => {
    const p = (withFrame ? SLOTS_WITH_FRAME : SLOTS)[k];
    b.style.setProperty("--x", `${p.x}%`);
    b.style.setProperty("--y", `${p.y}%`);
  });
}
inviteOrn.innerHTML = ornHTML(
  `<span class="orn-window blank-window">${Art.cameraDoodleSVG()}</span><span class="orn-cap">${escapeHTML(text("invite.front"))}</span>`
);
inviteOrn.setAttribute("aria-label", `${text("invite.label")}: ${text("invite.front")}`);
$(".blank-window", $("#invite-print")).innerHTML = Art.cameraDoodleSVG();
$("#invite-back-text").textContent = text("invite.back");

// Scene 3
const bigGift = $(".big-gift");
bigGift.innerHTML = Art.giftSVG("big");
const envelope = $("#envelope");
envelope.innerHTML = Art.envelopeSVG();
envelope.setAttribute("aria-label", text("gift.envelopeLabel"));
$(".paper-holly").innerHTML = Art.hollySVG();
const letterEl = $("#letter");
buildLetter();

// Pose
$(".pose-lights").innerHTML = Art.valanceSVG(across) + Art.lightsSVG(Math.round(across / 44), across);

// Wish
$(".heart-wrap").innerHTML = Art.heartConstellationSVG();
$(".wish-parol").innerHTML = Art.parolSVG();
$(".land-art").innerHTML = Art.wishLandSVG();
const wishBears = $("#wish-bears-btn");
wishBears.innerHTML = Art.wishBearsSVG();
wishBears.setAttribute("aria-label", text("wish.bearsLabel"));
$$(".heart-line, .heart-line-glow").forEach((p) => p.setAttribute("pathLength", "1"));

// Labels for icon-only buttons
$("#prev-btn").setAttribute("aria-label", text("viewer.previous"));
$("#next-btn").setAttribute("aria-label", text("viewer.next"));
$("#invite-close").setAttribute("aria-label", text("viewer.close"));
$("#pager-prev").setAttribute("aria-label", `${text("tree.morePictures")} – ${text("viewer.previous")}`);
$("#pager-next").setAttribute("aria-label", `${text("tree.morePictures")} – ${text("viewer.next")}`);

function sizeSnow() {
  const dpr = window.devicePixelRatio || 1;
  snow.size(innerWidth, innerHeight, dpr);
  globeSnow.size($(".globe-snow").clientWidth || 270, dpr);
}
snow.start();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    snow.stop();
    globeSnow.stop();
  } else {
    snow.start();
    if (S.scene === "globe") globeSnow.start();
  }
});

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ─── Layout: fit art boxes to the space available ───────────────────────

function fitAll() {
  for (const el of $$(".fit")) {
    const parent = el.parentElement;
    const cs = getComputedStyle(parent);
    const pw = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ph = parent.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const a = parseFloat(el.dataset.aspect);
    let w = Math.max(0, Math.min(pw, ph * a));
    if (el.classList.contains("globe-fit")) w = Math.min(w, 470);
    if (el.classList.contains("gift-fit")) w = Math.min(w, 440);
    if (el.classList.contains("pose-fit")) w = Math.min(w, 520);
    if (el.classList.contains("land-fit")) w = Math.min(w, 620);
    el.style.width = `${w}px`;
    el.style.height = `${w / a}px`;
    // Where the tree stands, so the snowy ground and the forest behind it line up on every screen.
    if (el === treeFit) {
      const base = parent.offsetTop + parseFloat(cs.paddingTop) + (ph + w / a) / 2;
      app.style.setProperty("--ground", `${Math.round(innerHeight - base + (w / a) * 0.075)}px`);
    }
  }
  const tw = treeFit.getBoundingClientRect().width || 300;
  treeFit.style.setProperty("--orn-w", `${Math.round(Math.max(66, Math.min(132, tw * 0.27)))}px`);
  if (V.index !== null) layoutPrint($("#print"), ITEMS[V.index]);
  if (V.invite) layoutPrint($("#invite-print"), { w: 4, h: 3 });
}
window.addEventListener("resize", () =>
  requestAnimationFrame(() => {
    fitAll();
    sizeSnow();
  })
);
// Buttons come and go (and wrap to a new row on small phones): refit when a stage changes size.
if ("ResizeObserver" in window) {
  let queued = false;
  const ro = new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fitAll();
    });
  });
  for (const el of $$(".fit")) ro.observe(el.parentElement);
}

// ─── Scenes ─────────────────────────────────────────────────────────────

const sceneEl = (name) => $(`#scene-${name}`);
const SCENES = ["globe", "tree", "gift", "letter", "pose", "wish"];

/** The backdrop (and its stars) for a scene; it cross-fades on its own. */
function setSky(name) {
  app.dataset.scene = name;
  snow.scene(name);
}

function setScene(name) {
  for (const n of SCENES) {
    const el = sceneEl(n);
    const on = n === name;
    el.classList.toggle("active", on);
    el.classList.remove("showing");
    el.inert = !on;
    if (on) el.removeAttribute("aria-hidden");
    else el.setAttribute("aria-hidden", "true");
  }
  setSky(name);
  S.scene = name;
  for (const a of turns) name === "tree" ? a.play() : a.pause();
  if (name === "globe") globeSnow.start();
  else globeSnow.stop();
  if (name !== "pose" && S.boothReady) stopCamera();
}

function focusQuiet(el) {
  if (el) el.focus({ preventScroll: true });
}

async function crossfade(from, to, { zoom = 1.04 } = {}) {
  const a = sceneEl(from);
  const b = sceneEl(to);
  b.classList.add("showing");
  setSky(to);
  const x = anim(a, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `scale(${zoom})` }], {
    duration: 650,
    easing: "ease",
    fill: "forwards",
  });
  const y = anim(b, [{ opacity: 0, transform: `scale(${2 - zoom})` }, { opacity: 1, transform: "none" }], {
    duration: 750,
    delay: 120,
    easing: "ease-out",
    fill: "backwards",
  });
  await Promise.all([done(x), done(y)]);
  setScene(to);
  x.cancel();
  y.cancel();
}

/** Navigate between scenes. Ignores taps while a transition is running. */
async function go(to, opts = {}) {
  if (S.busy || to === S.scene) return;
  if (V.index !== null || V.invite) return;
  S.busy = true;
  S.epoch++;
  const from = S.scene;
  try {
    if (!opts.fromHistory) history.pushState({ scene: to === "letter" ? "gift" : to }, "");
    if (from === "globe" && to === "tree" && !reduced()) await globeToTree();
    else if (from === "tree" && to === "gift" && !reduced()) await treeToGift();
    else if (from === "pose" && to === "wish" && !reduced()) await poseToWish();
    else if (from === "wish" && to === "tree" && !reduced()) await wishToTree();
    else {
      if (to === "tree") prepareTree();
      if (to === "gift") prepareGift();
      await crossfade(from, to);
    }
  } finally {
    S.busy = false;
  }
  afterArrive(to, from, opts);
}

function afterArrive(to, from, opts) {
  checkFrames();
  if (to === "tree") {
    if (from === "globe" && reduced()) dropOrnaments();
    if (opts.invite && !S.inviteShown) revealInvite();
    focusQuiet($("#tree-title"));
  } else if (to === "gift") {
    if (S.giftOpened) {
      showEnvelopeReady();
    } else untieGift();
  } else if (to === "letter") {
    $("#scene-letter").scrollTop = 0;
    if (S.letterDone) revealAll();
    else startLetterReveal();
    focusQuiet(letterEl);
  } else if (to === "pose") {
    startBooth();
  } else if (to === "wish") {
    startWish();
  } else if (to === "globe") {
    focusQuiet($("#globe-title"));
  }
}

// ─── Scene 1: the globe ─────────────────────────────────────────────────

const globeBubble = $("#globe-bubble");
const globeScene = sceneEl("globe");

function showBubble(el, msg, ms = 0) {
  el.textContent = msg;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(el._t);
  if (ms) el._t = setTimeout(() => el.classList.remove("show"), ms);
}
function hideBubble(el) {
  clearTimeout(el._t);
  el.classList.remove("show");
}

function resetGlobe() {
  globeBear.setAttribute("class", "bear bear-caramel multi-eyes globe-bear asleep eyes-closed");
  globeScene.classList.add("asleep-scene");
  hideBubble(globeBubble);
  globeBubble.textContent = "";
  $(".hint", globeScene).style.opacity = "";
  $(".lights", globeScene).classList.remove("bright");
  $$(".glass-hl").forEach((p) => (p.style.opacity = ""));
  S.globeTaps = 0;
}

function onGlobeTap() {
  S.globeTaps++;
  globeSnow.shake(S.globeTaps === 1 ? 1.2 : 0.7);
  const fit = $(".globe-fit");
  fit.classList.remove("wobble");
  void fit.offsetWidth;
  fit.classList.add("wobble");
  if (S.globeTaps === 1) {
    seq(async (w) => {
      globeBear.classList.add("twitch");
      $(".hint", globeScene).style.opacity = "0";
      await w(520);
      globeBear.classList.remove("eyes-closed");
      globeScene.classList.remove("asleep-scene");
      await w(160);
      globeBear.classList.add("eyes-closed");
      await w(140);
      globeBear.classList.remove("eyes-closed");
      await w(240);
      globeBear.classList.remove("asleep");
      await w(700);
      globeBear.classList.add("hug");
      showBubble(globeBubble, text("globe.wake"));
      await w(2300);
      globeBear.classList.add("point");
      $(".lights", globeScene).classList.add("bright");
      await w(600);
      globeBear.classList.remove("twitch");
    });
  } else if (S.globeTaps === 2) {
    seq(async (w) => {
      globeBear.classList.remove("asleep", "eyes-closed");
      globeBear.classList.add("blush", "kiss", "eyes-happy");
      showBubble(globeBubble, text("globe.secondTap"));
      await w(2600);
      globeBear.classList.remove("kiss", "eyes-happy");
    });
  } else {
    globeBear.classList.remove("twitch");
    void globeBear.getBoundingClientRect();
    globeBear.classList.add("twitch");
  }
}

async function globeToTree() {
  hideBubble(globeBubble);
  prepareTree({ hidden: true });
  const tree = sceneEl("tree");
  const tHead = $(".scene-head", tree);
  const tFoot = $(".scene-foot", tree);
  // Keep the tree scene out of sight until the hand-off, so the big tree never flashes in early.
  // (An animation, not an inline style: the head and foot have an opacity transition that would show.)
  const held = [treeFit, tHead, tFoot].map((el) => el.animate({ opacity: [0, 0] }, { duration: 60000 }));
  tree.classList.add("showing");
  const fit = $(".globe-fit");
  const tiny = $("#tinyTree");
  const gr = fit.getBoundingClientRect();
  const tr = tiny.getBoundingClientRect();
  fit.style.transformOrigin = `${tr.left + tr.width / 2 - gr.left}px ${tr.top + tr.height / 2 - gr.top}px`;
  $$(".glass-hl").forEach((p) => (p.style.opacity = "0"));
  const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
  anim($(".scene-head", globeScene), fadeOut, { duration: 320, fill: "forwards" });
  anim($(".scene-foot", globeScene), fadeOut, { duration: 320, fill: "forwards" });
  anim($(".lights", globeScene), fadeOut, { duration: 600, fill: "forwards" });
  // A small breath back, then the camera glides into the glass towards the little tree.
  // (Slow phones zoom less: a globe drawn at 4x its size is a lot to paint.)
  const near = P.lite ? [1.7, 2.2, 2.5] : [2.4, 3.7, 4.6];
  const zoom = anim(
    fit,
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(.96)", opacity: 1, offset: 0.14 },
      { transform: `scale(${near[0]})`, opacity: 1, offset: 0.55 },
      { transform: `scale(${near[1]})`, opacity: 0, offset: 0.85 },
      { transform: `scale(${near[2]})`, opacity: 0 },
    ],
    { duration: 1800, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" }
  );
  // The wooden stand, the table and the glass rim slip away first, so only the snowy world inside is left.
  const away = { duration: 520, delay: 380, easing: "ease-in", fill: "forwards" };
  $$(".globe-svg .table, .globe-svg .stand").forEach((el) => anim(el, fadeOut, away));
  anim($(".globe-svg .glass"), fadeOut, { ...away, delay: 520 });
  await sleep(380);
  // We're inside the glass now: the room turns into the night sky.
  setSky("tree");
  snow.rush(1400);
  await sleep(500);
  // Hand-off: the big tree starts exactly where the little tree is now and grows into place,
  // cross-fading with the glass as it fades away.
  const tr2 = tiny.getBoundingClientRect();
  const fr = treeFit.getBoundingClientRect();
  const s = Math.max(0.05, tr2.height / (fr.height * 0.86));
  const dx = tr2.left + tr2.width / 2 - (fr.left + fr.width / 2);
  const dy = tr2.top + tr2.height / 2 - (fr.top + fr.height * 0.5);
  const grow = anim(
    treeFit,
    [
      { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 1300, easing: "cubic-bezier(.22,.8,.3,1)", fill: "backwards" }
  );
  const rise = { duration: 650, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" };
  const headIn = anim(tHead, [{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { ...rise, delay: 900 });
  const footIn = anim(tFoot, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { ...rise, delay: 1100 });
  held.forEach((a) => a.cancel());
  drawGarland(1400, 450);
  await done(grow);
  setScene("tree");
  dropOrnaments();
  await Promise.all([done(zoom), done(headIn), done(footIn)]);
  cancelAnims(globeScene);
  fit.style.transformOrigin = "";
}

// ─── Scene 2: the tree ──────────────────────────────────────────────────

function drawGarland(duration, delay = 0) {
  for (const p of garland) {
    const len = p.getTotalLength();
    const dash = p.classList.contains("garland-stitch") ? null : `${len} ${len}`;
    if (!dash) {
      anim(p, [{ opacity: 0 }, { opacity: 0.75 }], { duration: 500, delay: delay + duration, fill: "backwards" });
      continue;
    }
    p.style.strokeDasharray = dash;
    const a = anim(p, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
      duration,
      delay,
      easing: "cubic-bezier(.45,0,.25,1)",
      fill: "backwards",
    });
    done(a).then(() => (p.style.strokeDasharray = ""));
  }
}

function slotFor(i) {
  return slots[i % PER_GROUP];
}
const groupOf = (i) => Math.floor(i / PER_GROUP);

function renderGroup(g) {
  S.group = g;
  slots.forEach((b, k) => {
    const i = g * PER_GROUP + k;
    const item = ITEMS[i];
    if (!item) {
      b.hidden = true;
      delete b.dataset.index;
      return;
    }
    b.hidden = false;
    b.dataset.index = i;
    const img = $("img", b);
    img.src = item.thumb;
    b.style.setProperty("--aspect", item.aspect);
    b.setAttribute("aria-label", `${text("ui.pictureLabel")} ${item.n}: ${item.caption}`);
    b.classList.toggle("lit", S.lit.has(i));
    b.classList.remove("lifted");
  });
  $("#pager").hidden = GROUPS < 2;
  $("#pager-count").textContent = `${g + 1} / ${GROUPS}`;
}

function prepareTree({ hidden = false } = {}) {
  fitAll();
  if (hidden) {
    slots.forEach((b) => b.querySelector(".orn-drop").style.setProperty("opacity", "0"));
  }
  slots.forEach((b) => b.classList.toggle("dim", false));
  treeGift.classList.toggle("opened", S.giftOpened);
}

function dropOrnaments(delay = 0) {
  slots.forEach((b, k) => {
    const d = b.querySelector(".orn-drop");
    d.style.removeProperty("opacity");
    if (b.hidden) return;
    anim(
      d,
      [
        { transform: "translateY(-150%)", opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 950, delay: delay + k * 150, easing: "cubic-bezier(.34,1.35,.6,1)", fill: "backwards" }
    );
  });
}

async function changeGroup(delta) {
  if (S.paging || GROUPS < 2 || V.index !== null) return;
  S.paging = true;
  const ng = (S.group + delta + GROUPS) % GROUPS;
  const lifts = slots
    .filter((b) => !b.hidden)
    .map((b, k) =>
      anim(b.querySelector(".orn-drop"), [{ transform: "none", opacity: 1 }, { transform: "translateY(-130%)", opacity: 0 }], {
        duration: 360,
        delay: k * 60,
        easing: "cubic-bezier(.5,0,.75,0)",
        fill: "forwards",
      })
    );
  await Promise.all(lifts.map(done));
  renderGroup(ng);
  lifts.forEach((a) => a.cancel());
  dropOrnaments();
  await sleep(reduced() ? 50 : 600);
  S.paging = false;
}

/** The light of the parol runs down the tree, bulb by bulb. */
function lightWave() {
  if (reduced()) return;
  const flare = document.createElement("div");
  flare.className = "light-wave";
  $(".tree-art").appendChild(flare);
  const a = anim(flare, [{ transform: "translateY(-30%) scale(.3)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "translateY(75%) scale(1.25)", opacity: 0 }], {
    duration: 1500,
    easing: "cubic-bezier(.35,.1,.5,1)",
  });
  done(a).then(() => flare.remove());
  $$(".tg").forEach((g, i) => {
    if (P.lite && i % 3) return;
    anim(g, [{ transform: "scale(1)", opacity: 0.8 }, { transform: "scale(2.1)", opacity: 1, offset: 0.35 }, { transform: "scale(1)", opacity: 0.8 }], {
      duration: 620,
      delay: parseFloat(g.style.top) * 13,
      easing: "ease-out",
    });
  });
}

function onParolTap() {
  S.parolWished = true;
  parolBtn.classList.remove("shine");
  void parolBtn.offsetWidth;
  parolBtn.classList.add("shine");
  music.bell();
  lightWave();
  showBubble($("#parol-bubble"), text("tree.parolWish"), 3600);
}

async function revealInvite() {
  S.inviteShown = true;
  placeSlots(true);
  inviteOrn.hidden = false;
  slots.forEach((b) => b.classList.add("dim"));
  const d = $(".orn-drop", inviteOrn);
  await done(
    anim(
      d,
      [
        { transform: "translateY(-220%)", opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: "translateY(4%)", offset: 0.8 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1700, delay: 250, easing: "cubic-bezier(.3,.8,.3,1)", fill: "backwards" }
    )
  );
  music.chime();
}

// ─── Photo viewer ───────────────────────────────────────────────────────

const V = { index: null, animating: false, closing: false, invite: false, opened: false, lastReturn: null };
const viewer = $("#viewer");
const print = $("#print");
const printImg = $("#print-img");

function layoutPrint(el, item) {
  const stage = el.parentElement;
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const a = item.w / item.h;
  const pad = Math.round(Math.max(10, Math.min(18, W * 0.04)));
  const capH = Math.round(Math.max(54, Math.min(76, H * 0.12)));
  const maxW = Math.min(W, 640);
  const imgW = Math.max(80, Math.min(maxW - pad * 2, (H - pad - capH) * a));
  const imgH = imgW / a;
  const pw = imgW + pad * 2;
  const ph = imgH + pad + capH;
  el.style.left = `${Math.round((W - pw) / 2)}px`;
  el.style.top = `${Math.max(0, Math.round((H - ph) / 2))}px`;
  el.style.setProperty("--pw", `${pw}px`);
  el.style.setProperty("--ph", `${ph}px`);
  el.style.setProperty("--pad", `${pad}px`);
  el.style.setProperty("--ih", `${imgH}px`);
  el.style.setProperty("--cap", `${Math.round(Math.min(34, capH * 0.46))}px`);
  fitNote(el, pw, ph);
}

/** Shrink the handwritten note until it fits on the back of the print. */
function fitNote(el, pw, ph) {
  const note = $(".print-note", el);
  const back = note.parentElement;
  let size = Math.min(34, Math.max(18, pw / 9));
  el.style.setProperty("--note", `${size}px`);
  el.style.setProperty("--lh", `${Math.round(size * 1.2)}px`);
  const avail = ph * 0.8;
  const availW = back.clientWidth * 0.85 || pw * 0.8;
  let guard = 0;
  while ((note.scrollHeight > avail || note.scrollWidth > availW + 2) && size > 14 && guard++ < 30) {
    size -= 1;
    el.style.setProperty("--note", `${size}px`);
    el.style.setProperty("--lh", `${Math.round(size * 1.2)}px`);
  }
}

function setPrintContent(i) {
  const item = ITEMS[i];
  const win = $("#print-window");
  win.style.backgroundImage = `url("${item.thumb}")`;
  printImg.classList.remove("ready");
  printImg.onload = () => printImg.classList.add("ready");
  printImg.src = item.full;
  if (printImg.complete && printImg.naturalWidth) printImg.classList.add("ready");
  printImg.alt = item.illustrated ? item.caption : `${text("ui.pictureLabel")} ${item.n}`;
  $("#viewer-caption").textContent = item.caption;
  $("#print-note").textContent = item.note;
  // Notes that already end with a heart do not get a second one.
  $("#print-note").classList.toggle("own-heart", /♡\s*$/.test(item.note));
  $("#viewer-count").textContent = `${item.n} / ${ITEMS.length}`;
  setFlipped(print, false);
}

function setFlipped(el, on) {
  el.classList.toggle("flipped", on);
  const label = el === print ? $("#flip-label") : $(".flip-label", el);
  label.textContent = on ? text("viewer.flipBack") : text("viewer.flip");
  $(".flip-corner", el).setAttribute("aria-pressed", String(on));
}

function rectTransform(from, to) {
  const s = from.width / to.width;
  return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`;
}

async function openViewer(i) {
  if (V.animating || V.index !== null || S.busy || Number.isNaN(i)) return;
  V.animating = true;
  V.index = i;
  const slot = slotFor(i);
  const from = $(".orn-card", slot).getBoundingClientRect();
  viewer.hidden = false;
  setPrintContent(i);
  layoutPrint(print, ITEMS[i]);
  slot.classList.add("lifted");
  toyBurst(slot, 8, ["#ffc86b", "#fff6d8", "#ffb3bf"], { spread: 1.3 });
  treeFit.classList.add("soft");
  sceneEl("tree").classList.add("viewing");
  sceneEl("tree").inert = true;
  history.pushState({ scene: "tree", viewer: true }, "");
  const to = print.getBoundingClientRect();
  requestAnimationFrame(() => viewer.classList.add("open"));
  await done(
    anim(
      print,
      [
        { transform: `${rectTransform(from, to)} rotate(${SLOTS[i % PER_GROUP].tilt}deg)` },
        { transform: "translate(0,-14px) scale(1.02) rotate(-.6deg)", offset: 0.72 },
        { transform: "none" },
      ],
      { duration: 720, easing: "cubic-bezier(.3,.7,.2,1)" }
    )
  );
  if (!V.opened) print.classList.add("nudge");
  V.opened = true;
  V.animating = false;
  focusQuiet($("#flip-btn"));
}

async function stepViewer(delta) {
  if (V.animating || V.index === null) return;
  V.animating = true;
  const old = V.index;
  const n = (old + delta + ITEMS.length) % ITEMS.length;
  print.classList.remove("nudge");
  await done(
    anim(print, [{ transform: "none", opacity: 1 }, { transform: `translateX(${-delta * 46}px) rotate(${-delta * 4}deg)`, opacity: 0 }], {
      duration: 240,
      easing: "ease-in",
      fill: "forwards",
    })
  );
  // The previous print goes back to its branch (and its bulb lights up).
  slotFor(old).classList.remove("lifted");
  markLit(old);
  if (groupOf(n) !== S.group) renderGroup(groupOf(n));
  slotFor(n).classList.add("lifted");
  V.index = n;
  setPrintContent(n);
  layoutPrint(print, ITEMS[n]);
  cancelAnims(print);
  await done(
    anim(print, [{ transform: `translateX(${delta * 46}px) rotate(${delta * 4}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], {
      duration: 320,
      easing: "ease-out",
    })
  );
  V.animating = false;
}

function markLit(i) {
  S.lit.add(i);
  const slot = slotFor(i);
  if (+slot.dataset.index === i) slot.classList.add("lit");
}

function requestCloseViewer() {
  if (V.index === null || V.animating || V.closing) return;
  V.closing = true; // one close per print, even with rapid taps
  if (history.state && history.state.viewer) history.back();
  else closeViewer();
}

async function closeViewer() {
  if (V.index === null) return;
  if (V.animating) {
    // Wait for the current motion to end, then close.
    await new Promise((r) => {
      const t = setInterval(() => !V.animating && (clearInterval(t), r()), 30);
    });
  }
  V.animating = true;
  const i = V.index;
  if (groupOf(i) !== S.group) renderGroup(groupOf(i));
  const slot = slotFor(i);
  slot.classList.add("lifted");
  const card = $(".orn-card", slot);
  const to = card.getBoundingClientRect();
  const from = print.getBoundingClientRect();
  setFlipped(print, false);
  print.classList.remove("nudge");
  viewer.classList.remove("open");
  const a = anim(
    print,
    [
      { transform: "none" },
      { transform: "translate(0,-10px) scale(1.01)", offset: 0.18 },
      { transform: `${rectTransform(to, from)} rotate(${SLOTS[i % PER_GROUP].tilt}deg)` },
    ],
    { duration: 640, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }
  );
  await done(a);
  const end = print.getBoundingClientRect();
  V.lastReturn = {
    index: i,
    slot: +slot.dataset.slot,
    slotIndex: +slot.dataset.index,
    print: { left: end.left, top: end.top, width: end.width },
    card: { left: to.left, top: to.top, width: to.width },
  };
  slot.classList.remove("lifted");
  markLit(i);
  music.chime();
  viewer.hidden = true;
  a.cancel();
  treeFit.classList.remove("soft");
  sceneEl("tree").classList.remove("viewing");
  sceneEl("tree").inert = S.scene !== "tree";
  V.index = null;
  V.animating = false;
  V.closing = false;
  focusQuiet(slot);
}

// ─── The blank invitation print ─────────────────────────────────────────

const inviteViewer = $("#invite-viewer");
const invitePrint = $("#invite-print");

async function openInvite() {
  if (V.animating || V.invite || S.busy) return;
  V.animating = true;
  V.invite = true;
  const from = $(".orn-card", inviteOrn).getBoundingClientRect();
  inviteViewer.hidden = false;
  setFlipped(invitePrint, false);
  layoutPrint(invitePrint, { w: 4, h: 3 });
  inviteOrn.classList.add("lifted");
  treeFit.classList.add("soft");
  sceneEl("tree").classList.add("viewing");
  sceneEl("tree").inert = true;
  history.pushState({ scene: "tree", viewer: true }, "");
  const to = invitePrint.getBoundingClientRect();
  requestAnimationFrame(() => inviteViewer.classList.add("open"));
  await done(
    anim(invitePrint, [{ transform: rectTransform(from, to) }, { transform: "translate(0,-14px) scale(1.02)", offset: 0.7 }, { transform: "none" }], {
      duration: 720,
      easing: "cubic-bezier(.3,.7,.2,1)",
    })
  );
  await sleep(reduced() ? 50 : 380);
  setFlipped(invitePrint, true); // turn it over like a real print
  V.animating = false;
  focusQuiet($("#pose-btn"));
}

function requestCloseInvite() {
  if (!V.invite || V.animating || V.closing) return;
  V.closing = true;
  if (history.state && history.state.viewer) history.back();
  else closeInvite();
}

async function closeInvite({ quick = false } = {}) {
  if (!V.invite) return;
  V.animating = true;
  const to = $(".orn-card", inviteOrn).getBoundingClientRect();
  const from = invitePrint.getBoundingClientRect();
  setFlipped(invitePrint, false);
  inviteViewer.classList.remove("open");
  const a = quick
    ? anim(invitePrint, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" })
    : anim(invitePrint, [{ transform: "none" }, { transform: rectTransform(to, from) }], {
        duration: 620,
        easing: "cubic-bezier(.5,0,.2,1)",
        fill: "forwards",
      });
  await done(a);
  inviteOrn.classList.remove("lifted");
  inviteViewer.hidden = true;
  a.cancel();
  treeFit.classList.remove("soft");
  sceneEl("tree").classList.remove("viewing");
  sceneEl("tree").inert = S.scene !== "tree";
  V.invite = false;
  V.animating = false;
  V.closing = false;
  if (!quick) focusQuiet(inviteOrn);
}

async function startPose() {
  if (V.animating) return;
  if (history.state && history.state.viewer) history.replaceState({ scene: "tree" }, "");
  await closeInvite({ quick: true });
  go("pose");
}

// ─── Scene 3: gift, envelope, letter ────────────────────────────────────

function prepareGift() {
  fitAll();
  bigGift.classList.remove("untie", "lid-off", "glow");
  envelope.classList.remove("float", "opening");
  envelope.style.opacity = "";
  $("#env-hint").classList.remove("show");
  if (S.giftOpened) bigGift.classList.add("untie", "lid-off", "glow");
  $(".gift-rays").classList.toggle("on", S.giftOpened);
}

async function treeToGift() {
  prepareGift();
  const gift = sceneEl("gift");
  const tree = sceneEl("tree");
  const gr = treeGift.getBoundingClientRect();
  const fr = treeFit.getBoundingClientRect();
  treeFit.style.transformOrigin = `${gr.left + gr.width / 2 - fr.left}px ${gr.top + gr.height / 2 - fr.top}px`;
  gift.classList.add("showing");
  setSky("gift");
  const big = bigGift.getBoundingClientRect();
  const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
  anim($(".scene-head", tree), fadeOut, { duration: 350, fill: "forwards" });
  anim($(".scene-foot", tree), fadeOut, { duration: 350, fill: "forwards" });
  const z = anim(treeFit, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(2.4)", opacity: 0 }], {
    duration: 1000,
    easing: "cubic-bezier(.55,0,.35,1)",
    fill: "forwards",
  });
  const g = anim(bigGift, [{ transform: `${rectTransform(gr, big)}`, opacity: 0.6 }, { transform: "none", opacity: 1 }], {
    duration: 1050,
    easing: "cubic-bezier(.45,0,.2,1)",
  });
  anim($(".btn-back", gift), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 800, fill: "backwards" });
  await Promise.all([done(z), done(g)]);
  setScene("gift");
  cancelAnims(tree);
  treeFit.style.transformOrigin = "";
}

function untieGift() {
  seq(async (w) => {
    await w(300);
    bigGift.classList.add("untie");
    await w(700);
    bigGift.classList.add("lid-off");
    await w(260);
    toyBurst(bigGift, 26, ["#ffc86b", "#fff6d8", "#ff9aa8", "#ffe6a8"], { spread: 2.3, lift: 70 });
    await w(190);
    bigGift.classList.add("glow");
    $(".gift-rays").classList.add("on");
    await w(350);
    S.giftOpened = true;
    treeGift.classList.add("opened");
    envelope.style.opacity = "1";
    envelope.classList.add("float");
    await done(
      anim(
        envelope,
        [
          { transform: "translateY(60%) scale(.6)", opacity: 0 },
          { opacity: 1, offset: 0.3 },
          { transform: "translateY(-4%) scale(1.02)", offset: 0.8 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 1300, easing: "cubic-bezier(.3,.7,.3,1)" }
      )
    );
    $("#env-hint").classList.add("show");
    focusQuiet(envelope);
  });
}

function showEnvelopeReady() {
  envelope.style.opacity = "1";
  envelope.classList.add("float");
  $("#env-hint").classList.add("show");
  focusQuiet(envelope);
}

async function openEnvelope() {
  if (S.busy || S.scene !== "gift" || !S.giftOpened) return;
  S.busy = true;
  S.epoch++;
  try {
    history.replaceState({ scene: "letter" }, "");
    envelope.classList.remove("float");
    envelope.classList.add("opening");
    $("#env-hint").classList.remove("show");
    await sleep(reduced() ? 80 : 620);
    const letter = sceneEl("letter");
    letter.scrollTop = 0;
    letter.classList.add("showing");
    setSky("letter");
    const paper = $("#paper");
    const er = envelope.getBoundingClientRect();
    const pr = paper.getBoundingClientRect();
    const sx = er.width / pr.width;
    anim(sceneEl("gift"), [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" });
    const unfold = anim(
      paper,
      [
        { transform: `translate(${er.left - pr.left}px, ${er.top - pr.top}px) scale(${sx}, ${sx * 0.34})`, opacity: 0.4 },
        { transform: `translate(${(er.left - pr.left) * 0.5}px, ${(er.top - pr.top) * 0.6 - 30}px) scale(${(sx + 1) / 2}, ${sx * 0.5})`, opacity: 1, offset: 0.4 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1100, easing: "cubic-bezier(.35,0,.2,1)" }
    );
    anim($(".btn-back", letter), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 900, fill: "backwards" });
    await done(unfold);
    setScene("letter");
    cancelAnims(sceneEl("gift"));
  } finally {
    S.busy = false;
  }
  afterArrive("letter", "gift", {});
}

function buildLetter() {
  const paras = String(T.letter || "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const phrases = (s) => s.match(/[^,.!?…;:—]+[,.!?…;:—]*\s*/g) || [s];
  letterEl.innerHTML = "";
  paras.forEach((p, idx) => {
    const el = document.createElement(idx === 0 ? "h3" : "p");
    if (/^p\.?\s?s\.?/i.test(p)) el.className = "ps";
    p.split("\n").forEach((line, li) => {
      if (li) el.appendChild(document.createElement("br"));
      for (const ph of phrases(line)) {
        const span = document.createElement("span");
        span.className = "ph";
        span.textContent = ph;
        el.appendChild(span);
      }
    });
    letterEl.appendChild(el);
  });
}

const L = { userScrolled: false, lastTop: 0, revealing: false };
const letterScene = sceneEl("letter");
["wheel", "touchstart", "mousedown", "keydown"].forEach((ev) =>
  letterScene.addEventListener(ev, () => (L.userScrolled = true), { passive: true })
);
letterScene.addEventListener(
  "scroll",
  () => {
    if (letterScene.scrollTop < L.lastTop - 2) L.userScrolled = true;
    L.lastTop = letterScene.scrollTop;
  },
  { passive: true }
);
$("#paper").addEventListener("click", (e) => {
  if (L.revealing && !e.target.closest("button")) revealAll();
});
// Keyboard: any key shows the whole letter (so the next button is reachable).
letterScene.addEventListener("keydown", () => L.revealing && revealAll());

function startLetterReveal() {
  L.userScrolled = false;
  L.lastTop = 0;
  L.revealing = true;
  $("#show-all").classList.remove("gone");
  $(".letter-end").classList.remove("show");
  const list = $$(".ph", letterEl);
  list.forEach((p) => p.classList.remove("on"));
  if (reduced()) return revealAll(); // gentle fade of the whole letter, no word-by-word motion
  seq(async (w) => {
    await w(450);
    for (const p of list) {
      if (!L.revealing) return;
      p.classList.add("on");
      follow(p);
      await w(Math.min(900, 140 + p.textContent.length * 17));
    }
    revealAll();
  });
}

/** Keep newly revealed words in view — until she scrolls herself. */
function follow(p) {
  if (L.userScrolled) return;
  const r = p.getBoundingClientRect();
  const limit = letterScene.clientHeight * 0.74;
  if (r.bottom > limit) {
    letterScene.scrollTo({ top: letterScene.scrollTop + (r.bottom - limit) + 24, behavior: reduced() ? "auto" : "smooth" });
  }
}

function revealAll() {
  L.revealing = false;
  $$(".ph", letterEl).forEach((p) => p.classList.add("on"));
  $("#show-all").classList.add("gone");
  $(".letter-end").classList.add("show");
  S.letterDone = true;
}

// ─── Photo booth: three pictures of the two of you, as a strip ──────────
//
// Uses the device camera (front camera on phones). Three countdowns, three
// pictures, then a framed photo strip comes out. The pictures never leave the
// device: they are drawn into canvases, shown in the frame on the tree, and
// kept only in this browser (localStorage). "Save photo" saves the framed
// strip, in the frame design she picks. "Upload photos" makes a strip from
// pictures already on the device (from a digicam, say): they are only read
// here, never sent anywhere. The camera can be switched (front/back on a
// phone, the next camera on a computer). If no camera can be opened (no
// permission, no camera, or not HTTPS), the photo picker is offered instead.

const PHOTOS_KEY = "xmas-our-photos";
const OLD_PHOTO_KEY = "xmas-our-photo"; // a single picture, from an earlier version
const SHOTS = 3;
const booth = sceneEl("pose");
const boothVideo = $("#booth-video");
const boothMsg = $("#booth-msg");
const boothCount = $("#booth-count");
const boothStep = $("#booth-step");
const boothThumbs = $$("#booth-thumbs span");
const boothShot = $("#booth-shot");
const stripPrint = $("#strip-print");
const poseHint = $("#pose-hint");
const shutterBtn = $("#shutter-btn");
const boothFile = $("#booth-file");
const uploadBtn = $("#upload-btn");
const switchBtn = $("#switch-cam-btn");
const framePicker = $("#frame-picker");
const FRAME_KEY = "xmas-frame";
const B = {
  stream: null,
  starting: 0,
  photos: [], // what hangs in the frame on the tree
  shots: [], // what is in the strip right now
  stripText: null,
  strip: null,
  stripUrl: null,
  stripFrame: null,
  render: 0,
  frame: "velvet",
  facing: "user", // phones: front or back camera
  deviceId: null, // computers: a chosen camera (e.g. a digicam used as a webcam)
  defaultDevice: null,
  cams: 0,
  mirror: true,
};
try {
  const f = localStorage.getItem(FRAME_KEY);
  if (FRAMES.some((x) => x.id === f)) B.frame = f;
} catch {
  /* default frame */
}

function setBooth(state) {
  // While it counts, the buttons step away but keep their room, so the booth holds still.
  const foot = $(".pose-foot");
  foot.style.minHeight = state === "counting" ? `${foot.offsetHeight}px` : "";
  booth.dataset.booth = state;
  S.booth = state;
  const nocam = state === "nocam";
  shutterBtn.textContent = text(nocam ? "pose.chooseFile" : "pose.take");
  shutterBtn.hidden = !(state === "live" || nocam);
  uploadBtn.hidden = !(state === "live" || state === "starting");
  switchBtn.hidden = !(state === "live" && B.cams > 1);
  framePicker.hidden = state !== "shot";
  $("#again-btn").hidden = state !== "shot";
  $("#save-btn").hidden = state !== "shot";
  $("#to-wish-btn").hidden = state === "counting";
  boothMsg.textContent = state === "starting" ? text("pose.starting") : nocam ? text("pose.noCamera") : "";
  poseHint.textContent = text(state === "shot" ? "pose.smile" : "pose.hint");
  if (state !== "counting") boothStep.textContent = "";
  fitAll(); // the buttons changed: give the booth the room that is left
}

function stopCamera() {
  B.starting++;
  if (B.stream) for (const t of B.stream.getTracks()) t.stop();
  B.stream = null;
  boothVideo.srcObject = null;
}

async function startCamera() {
  stopCamera();
  const my = ++B.starting;
  setBooth("starting");
  if (!navigator.mediaDevices?.getUserMedia) return setBooth("nocam");
  try {
    const size = { width: { ideal: 1280 }, height: { ideal: 960 } };
    const video = B.deviceId ? { ...size, deviceId: { exact: B.deviceId } } : { ...size, facingMode: B.facing };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    } catch (e) {
      if (!B.deviceId || (e && e.name === "NotAllowedError")) throw e;
      B.deviceId = null; // that camera went away: back to the usual one
      stream = await navigator.mediaDevices.getUserMedia({ video: { ...size, facingMode: B.facing }, audio: false });
    }
    if (my !== B.starting || S.scene !== "pose") {
      for (const t of stream.getTracks()) t.stop();
      return;
    }
    const st = stream.getVideoTracks()[0]?.getSettings?.() || {};
    if (!B.defaultDevice) B.defaultDevice = st.deviceId || "default";
    // Mirror only a camera facing her, like a mirror; a back camera or a
    // digicam shows the world the right way round.
    B.mirror = st.facingMode ? st.facingMode === "user" : (st.deviceId || "default") === B.defaultDevice;
    boothVideo.classList.toggle("mirror", B.mirror);
    try {
      B.cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput").length;
    } catch {
      B.cams = 1;
    }
    B.stream = stream;
    boothVideo.srcObject = stream;
    await boothVideo.play().catch(() => {});
    if (!boothVideo.videoWidth) await new Promise((r) => boothVideo.addEventListener("loadedmetadata", r, { once: true }));
    if (my !== B.starting) return;
    setBooth("live");
    focusQuiet(shutterBtn);
  } catch {
    if (my === B.starting) {
      setBooth("nocam");
      focusQuiet(shutterBtn);
    }
  }
}

/** Draws a 4:3, centre-cropped (and, for the live camera, mirrored) JPEG. */
function toPhoto(source, sw, sh, mirror) {
  const W = Math.min(1000, sw);
  const H = Math.round((W * 3) / 4);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const scale = Math.max(W / sw, H / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  if (mirror) {
    g.translate(W, 0);
    g.scale(-1, 1);
  }
  // Taller than 4:3 (a portrait picture): keep more of the top, where faces usually are.
  const dy = dh > H ? (H - dh) * 0.3 : (H - dh) / 2;
  g.drawImage(source, (W - dw) / 2, dy, dw, dh);
  return c.toDataURL("image/jpeg", 0.86);
}

function clearThumbs() {
  for (const s of boothThumbs) {
    s.style.backgroundImage = "";
    s.classList.remove("on");
  }
}

function hideStrip() {
  cancelAnims(stripPrint);
  stripPrint.classList.remove("show", "developing");
}

function resetBooth() {
  stopCamera();
  boothCount.textContent = "";
  boothCount.classList.remove("on");
  clearThumbs();
  hideStrip();
  S.posing = false;
  setBooth("starting");
}

function startBooth() {
  resetBooth();
  startCamera();
}

function flash() {
  anim($("#flash"), [{ opacity: 0 }, { opacity: 0.92, offset: 0.15 }, { opacity: 0 }], { duration: reduced() ? 1 : 420 });
  music.shutter();
}

/** Three countdowns, three pictures, like a real photo booth. */
function takePhotos() {
  if (S.posing || S.booth !== "live") return;
  S.posing = true;
  setBooth("counting");
  clearThumbs();
  seq(async (w) => {
    try {
      const shots = [];
      for (let i = 0; i < SHOTS; i++) {
        boothStep.textContent = `${i + 1} / ${SHOTS}`;
        if (i > 0) {
          boothMsg.textContent = text("pose.nextPose");
          await w(1100);
          boothMsg.textContent = "";
        }
        for (const n of [3, 2, 1]) {
          boothCount.textContent = String(n);
          boothCount.classList.remove("on");
          void boothCount.offsetWidth;
          boothCount.classList.add("on");
          music.pop();
          await w(900);
        }
        boothCount.textContent = "";
        boothCount.classList.remove("on");
        const photo = toPhoto(boothVideo, boothVideo.videoWidth, boothVideo.videoHeight, B.mirror);
        shots.push(photo);
        flash();
        boothThumbs[i].style.backgroundImage = `url("${photo}")`;
        boothThumbs[i].classList.add("on");
        await w(450);
      }
      stopCamera();
      await showStrip(shots, w);
    } finally {
      S.posing = false;
    }
  });
}

function stripText() {
  const date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return { title: text("pose.stripTitle"), footer: text("pose.stripFooter"), date };
}

/** Draws the strip in the chosen frame. A newer request wins over an older one. */
async function renderStrip() {
  const my = ++B.render;
  const frame = B.frame;
  const canvas = await composeStrip(B.shots, B.stripText, frame);
  const blob = await toBlob(canvas);
  if (my !== B.render || !blob) return false;
  const url = URL.createObjectURL(blob);
  boothShot.src = url;
  await boothShot.decode().catch(() => {});
  if (my !== B.render) return false;
  if (B.stripUrl) URL.revokeObjectURL(B.stripUrl);
  B.strip = blob;
  B.stripUrl = url;
  B.stripFrame = frame;
  return true;
}

/** The framed strip comes out of the booth and develops. */
async function showStrip(photos, w) {
  usePhotos(photos);
  B.shots = photos.slice(0, SHOTS);
  B.stripText = stripText();
  await renderStrip();
  await w(0);
  setBooth("shot");
  stripPrint.classList.add("show", "developing");
  await done(
    anim(
      stripPrint,
      [
        { transform: "translateY(38%)", opacity: 0 },
        { transform: "translateY(-2%) rotate(-1.5deg)", opacity: 1, offset: 0.75 },
        { transform: "translateY(0) rotate(-1.5deg)", opacity: 1 },
      ],
      { duration: 1300, easing: "cubic-bezier(.25,.6,.3,1)", fill: "forwards" }
    )
  );
  await w(250);
  stripPrint.classList.remove("developing");
  focusQuiet($("#save-btn"));
}

// Frame designs: five swatches; the strip is redrawn in the one she picks.
const frameName = $("#frame-name");
framePicker.setAttribute("aria-label", text("pose.frames"));
for (const fr of FRAMES) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "swatch";
  b.dataset.frame = fr.id;
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", fr.name);
  b.title = fr.name;
  b.style.setProperty("--sw", fr.swatch);
  b.addEventListener("click", () => setFrame(fr.id));
  framePicker.appendChild(b);
}
function showFrameChoice() {
  for (const b of $$(".swatch", framePicker)) b.setAttribute("aria-checked", String(b.dataset.frame === B.frame));
  frameName.textContent = (FRAMES.find((f) => f.id === B.frame) || FRAMES[0]).name;
}
showFrameChoice();

async function setFrame(id) {
  if (id === B.frame && B.stripFrame === id) return;
  B.frame = id;
  showFrameChoice();
  try {
    localStorage.setItem(FRAME_KEY, id);
  } catch {
    /* fine: just not remembered */
  }
  if (S.booth !== "shot" || !B.shots.length) return;
  music.pop();
  stripPrint.classList.add("swapping");
  await renderStrip();
  stripPrint.classList.remove("swapping");
}

/** Front ↔ back on a phone; the next camera on a computer (e.g. a digicam). */
async function switchCamera() {
  if (S.booth !== "live" || S.posing || !B.stream) return;
  const st = B.stream.getVideoTracks()[0]?.getSettings?.() || {};
  if (st.facingMode) {
    B.facing = st.facingMode === "user" ? "environment" : "user";
    B.deviceId = null;
  } else {
    const cams = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((d) => d.kind === "videoinput");
    if (cams.length < 2) return;
    const i = cams.findIndex((c) => c.deviceId === st.deviceId);
    B.deviceId = cams[(i + 1) % cams.length].deviceId || null;
  }
  startCamera();
}

function onShutter() {
  if (S.booth === "nocam") boothFile.click();
  else takePhotos();
}

function fileToPhoto(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve(toPhoto(img, img.naturalWidth, img.naturalHeight, false));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

boothFile.addEventListener("change", async () => {
  const files = [...(boothFile.files || [])].slice(0, SHOTS);
  boothFile.value = "";
  if (!files.length || S.posing || S.booth === "counting") return;
  S.posing = true;
  try {
    const photos = (await Promise.all(files.map(fileToPhoto))).filter(Boolean);
    if (photos.length) {
      stopCamera();
      clearThumbs();
      hideStrip();
      await seq((w) => {
        flash();
        return showStrip(photos, w);
      });
    }
  } finally {
    S.posing = false;
  }
});

/** Shows the pictures in the frame (viewer and tree), taking turns, and keeps them on this device. */
function usePhotos(photos, { store = true } = {}) {
  B.photos = photos.slice(0, SHOTS);
  for (const a of turns.splice(0)) a.cancel();
  const html = B.photos.map((p) => `<img src="${p}" alt="" draggable="false">`).join("");
  for (const win of [$(".blank-window", invitePrint), $(".blank-window", inviteOrn)]) {
    win.classList.add("has-photo");
    win.innerHTML = html;
    takeTurns(win);
  }
  const front = text("invite.frontTaken");
  $(".print-caption", invitePrint).textContent = front;
  $(".orn-cap", inviteOrn).textContent = front;
  inviteOrn.setAttribute("aria-label", `${text("invite.label")}: ${front}`);
  if (store) {
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(B.photos));
      localStorage.removeItem(OLD_PHOTO_KEY);
    } catch {
      /* storage full or blocked: the pictures still show until the page closes */
    }
  }
}

/** A slow crossfade through the pictures; with reduced motion only the first shows. */
function takeTurns(win) {
  const imgs = $$("img", win);
  const n = imgs.length;
  if (n < 2 || reduced()) return;
  const per = 2800;
  const dur = per * n;
  const f = 700 / dur;
  imgs.forEach((img, i) => {
    const a = img.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: f },
        { opacity: 1, offset: 1 / n },
        { opacity: 0, offset: 1 / n + f },
        { opacity: 0, offset: 1 },
      ],
      { duration: dur, iterations: Infinity, delay: -(((n - i) % n) * per + 700) }
    );
    if (S.scene !== "tree") a.pause();
    turns.push(a);
  });
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Saves the framed strip: share sheet on iPhone ("Save Image" → Photos), a download elsewhere. */
async function savePhoto() {
  if (!B.strip) return;
  const name = "christmas-natin-photobooth.jpg";
  if (isIOS() && navigator.canShare && window.File) {
    const file = new File([B.strip], name, { type: "image/jpeg" });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return; // she closed the sheet
      }
    }
  }
  const a = document.createElement("a");
  a.href = B.stripUrl;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

try {
  let kept = JSON.parse(localStorage.getItem(PHOTOS_KEY) || "null");
  if (!Array.isArray(kept)) {
    const one = localStorage.getItem(OLD_PHOTO_KEY);
    kept = one ? [one] : [];
  }
  kept = kept.filter((p) => typeof p === "string" && p.startsWith("data:image/")).slice(0, SHOTS);
  if (kept.length) usePhotos(kept, { store: false });
} catch {
  /* private mode or unreadable: nothing kept */
}
setBooth("starting");
S.boothReady = true;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && S.booth !== "shot") stopCamera();
  else if (!document.hidden && S.scene === "pose" && (S.booth === "live" || S.booth === "starting")) startCamera();
});

async function poseToWish() {
  const pose = sceneEl("pose");
  const wish = sceneEl("wish");
  resetWish();
  wish.classList.add("showing");
  setSky("wish");
  const target = $(".wish-parol").getBoundingClientRect();
  const fly = document.createElement("div");
  fly.className = "fly-parol";
  fly.innerHTML = Art.parolSVG();
  fly.style.width = `${target.width}px`;
  fly.style.height = `${target.height}px`;
  $("#fx").appendChild(fly);
  $(".wish-parol").style.opacity = "0";
  const sx = innerWidth / 2 - target.width / 2;
  const sy = innerHeight * 0.62;
  anim(pose, [{ transform: "none", opacity: 1 }, { transform: "translateY(35%)", opacity: 0 }], {
    duration: 1500,
    easing: "cubic-bezier(.6,0,.3,1)",
    fill: "forwards",
  });
  anim(wish, [{ transform: "translateY(-30%)", opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: "none", opacity: 1 }], {
    duration: 1700,
    easing: "cubic-bezier(.45,0,.2,1)",
  });
  const f = anim(
    fly,
    [
      { transform: `translate(${sx}px, ${sy}px) scale(1.6)`, opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${(sx + target.left) / 2 + 30}px, ${(sy + target.top) / 2}px) scale(1.25) rotate(-6deg)`, offset: 0.55 },
      { transform: `translate(${target.left}px, ${target.top}px) scale(1)`, opacity: 1 },
    ],
    { duration: 1900, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
  );
  await done(f);
  $(".wish-parol").style.opacity = "";
  fly.remove();
  setScene("wish");
  cancelAnims(pose);
}

async function wishToTree() {
  prepareTree();
  const wish = sceneEl("wish");
  const tree = sceneEl("tree");
  tree.classList.add("showing");
  setSky("tree");
  anim(wish, [{ transform: "none", opacity: 1 }, { transform: "translateY(-30%)", opacity: 0 }], {
    duration: 1200,
    easing: "cubic-bezier(.6,0,.3,1)",
    fill: "forwards",
  });
  await done(
    anim(tree, [{ transform: "translateY(30%)", opacity: 0 }, { transform: "none", opacity: 1 }], {
      duration: 1300,
      easing: "cubic-bezier(.4,0,.2,1)",
    })
  );
  setScene("tree");
  cancelAnims(wish);
}

// ─── Scene 5: the wish ──────────────────────────────────────────────────

function resetWish() {
  $$(".wish-line").forEach((l) => l.classList.remove("on"));
  $(".heart-wrap").classList.remove("draw");
  $(".wish-foot").classList.remove("show");
  wishBears.classList.remove("squeeze");
}

function startWish() {
  resetWish();
  const lines = $$(".wish-line");
  lines[0].textContent = S.parolWished ? text("wish.firstIfParol") : text("wish.firstIfNot");
  lines[1].textContent = text("wish.second");
  lines[2].textContent = text("wish.third");
  seq(async (w) => {
    await w(80);
    $(".heart-wrap").classList.add("draw");
    await w(700);
    $(".wish-foot").classList.add("show");
    for (const [i, l] of lines.entries()) {
      await w(i === 0 ? 500 : 2300);
      l.classList.add("on");
    }
    finale();
  });
  focusQuiet(wishBears);
}

/** Quiet fireworks over the snow: two round ones, then a heart. */
function finale() {
  snow.firework(0.24, 0.3, { color: 0, size: 0.9 });
  snow.firework(0.78, 0.24, { color: 3, size: 0.8, delay: 550 });
  snow.firework(0.5, 0.2, { shape: "heart", color: 1, size: 1.35, delay: 1500 });
}

function heartsShower() {
  const r = wishBears.getBoundingClientRect();
  const n = reduced() ? 6 : P.lite ? 10 : 18;
  const heart = `<svg viewBox="0 0 20 18"><path d="M10 17 C 2 11 0 7 1.5 4 C 3 1 7 0.5 10 4 C 13 0.5 17 1 18.5 4 C 20 7 18 11 10 17 Z" fill="#ffc86b" stroke="#c9a24a"/></svg>`;
  for (let k = 0; k < n; k++) {
    const el = document.createElement("div");
    el.className = "heart-fx";
    el.innerHTML = heart;
    $("#fx").appendChild(el);
    const x0 = r.left + r.width / 2 + (Math.random() - 0.5) * r.width * 0.4;
    const y0 = r.top + r.height * 0.25;
    const dx = (Math.random() - 0.5) * 200;
    const up = 80 + Math.random() * 120;
    const s = 0.6 + Math.random() * 0.9;
    const a = anim(
      el,
      [
        { transform: `translate(${x0}px, ${y0}px) scale(.2)`, opacity: 0 },
        { transform: `translate(${x0 + dx * 0.6}px, ${y0 - up}px) scale(${s}) rotate(${dx / 8}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${x0 + dx}px, ${y0 - up + 140}px) scale(${s * 0.8}) rotate(${dx / 4}deg)`, opacity: 0 },
      ],
      { duration: 1700 + Math.random() * 900, delay: k * 35, easing: "cubic-bezier(.2,.6,.4,1)", fill: "backwards" }
    );
    done(a).then(() => el.remove());
  }
}

function onBearsTap() {
  wishBears.classList.remove("squeeze");
  void wishBears.getBoundingClientRect();
  wishBears.classList.add("squeeze");
  clearTimeout(wishBears._t);
  wishBears._t = setTimeout(() => wishBears.classList.remove("squeeze"), 1100);
  music.pop();
  heartsShower();
  snow.firework(0.2 + Math.random() * 0.6, 0.18 + Math.random() * 0.14, { shape: Math.random() < 0.5 ? "heart" : "round", color: 1, size: 0.9 });
}

// ─── Replay ─────────────────────────────────────────────────────────────

async function replay() {
  if (S.busy) return;
  S.busy = true;
  S.epoch++;
  try {
    history.pushState({ scene: "globe" }, "");
    const from = S.scene;
    const a = anim(sceneEl(from), [{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" });
    await done(a);
    resetAll();
    sceneEl("globe").classList.add("showing");
    setSky("globe");
    await done(anim(sceneEl("globe"), [{ opacity: 0 }, { opacity: 1 }], { duration: 800 }));
    setScene("globe");
    cancelAnims();
  } finally {
    S.busy = false;
  }
  focusQuiet($("#globe-title"));
}

/** Clean reset of every scene. Music and the mute choice are left alone. */
function resetAll() {
  cancelAnims();
  S.globeTaps = 0;
  S.parolWished = false;
  S.giftOpened = false;
  S.letterDone = false;
  S.inviteShown = false;
  S.lit.clear();
  resetGlobe();
  renderGroup(0);
  slots.forEach((b) => {
    b.classList.remove("dim", "lit", "lifted");
    b.querySelector(".orn-drop").style.removeProperty("opacity");
  });
  inviteOrn.hidden = true;
  inviteOrn.classList.remove("lifted");
  placeSlots(false);
  treeGift.classList.remove("opened");
  treeFit.classList.remove("soft");
  sceneEl("tree").classList.remove("viewing");
  sceneEl("tree").inert = S.scene !== "tree";
  parolBtn.classList.remove("shine");
  hideBubble($("#parol-bubble"));
  prepareGift();
  L.revealing = false;
  $$(".ph", letterEl).forEach((p) => p.classList.remove("on"));
  $(".letter-end").classList.remove("show");
  letterScene.scrollTop = 0;
  resetBooth();
  resetWish();
  $$(".scene").forEach((s) => s.style.removeProperty("opacity"));
  $$(".scene-head, .scene-foot").forEach((s) => s.style.removeProperty("opacity"));
}

// ─── Wiring ─────────────────────────────────────────────────────────────

const muteBtn = $("#mute-btn");
function updateMute() {
  muteBtn.setAttribute("aria-pressed", String(music.muted));
  muteBtn.setAttribute("aria-label", music.muted ? text("ui.unmute") : text("ui.mute"));
  muteBtn.title = muteBtn.getAttribute("aria-label");
}
muteBtn.addEventListener("click", () => {
  music.setMuted(!music.muted);
  updateMute();
});

// The first deliberate interaction starts the music box (unless muted).
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest("button");
    if (b && b !== muteBtn) music.start();
  },
  true
);

globeBtn.addEventListener("click", onGlobeTap);
$("#enter-btn").addEventListener("click", () => go("tree"));
parolBtn.addEventListener("click", onParolTap);
treeGift.addEventListener("click", () => go(S.giftOpened && S.letterDone ? "letter" : "gift"));
$("#to-gift-btn").addEventListener("click", () => go(S.giftOpened && S.letterDone ? "letter" : "gift"));
$("#pager-prev").addEventListener("click", () => changeGroup(-1));
$("#pager-next").addEventListener("click", () => {
  // Once the next page has been seen, stop hinting that there are more.
  $("#pager-next").classList.add("seen");
  changeGroup(1);
});
$("#flip-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  print.classList.remove("nudge");
  setFlipped(print, !print.classList.contains("flipped"));
});
$(".print-inner", print).addEventListener("click", () => {
  if (V.animating) return;
  print.classList.remove("nudge");
  setFlipped(print, !print.classList.contains("flipped"));
});
$("#prev-btn").addEventListener("click", () => stepViewer(-1));
$("#next-btn").addEventListener("click", () => stepViewer(1));
$("#close-btn").addEventListener("click", requestCloseViewer);
$("#viewer-backdrop").addEventListener("click", requestCloseViewer);
inviteOrn.addEventListener("click", openInvite);
$("#invite-flip").addEventListener("click", () => setFlipped(invitePrint, !invitePrint.classList.contains("flipped")));
$(".print-inner", invitePrint).addEventListener("click", () => !V.animating && setFlipped(invitePrint, !invitePrint.classList.contains("flipped")));
$("#invite-close").addEventListener("click", requestCloseInvite);
$("#invite-backdrop").addEventListener("click", requestCloseInvite);
$("#pose-btn").addEventListener("click", startPose);
$("#gift-back").addEventListener("click", () => go("tree"));
$("#letter-back").addEventListener("click", () => go("tree"));
envelope.addEventListener("click", openEnvelope);
$("#what-btn").addEventListener("click", () => go("tree", { invite: true }));
$("#again-btn").addEventListener("click", () => {
  hideStrip();
  clearThumbs();
  startCamera();
});
$("#shutter-btn").addEventListener("click", onShutter);
$("#save-btn").addEventListener("click", savePhoto);
uploadBtn.addEventListener("click", () => boothFile.click());
switchBtn.addEventListener("click", switchCamera);
switchBtn.setAttribute("aria-label", text("pose.switchCam"));
switchBtn.title = text("pose.switchCam");
$("#to-wish-btn").addEventListener("click", () => go("wish"));
wishBears.addEventListener("click", onBearsTap);
$("#back-pictures-btn").addEventListener("click", () => go("tree"));
$("#replay-btn").addEventListener("click", replay);

// Keyboard inside the dialogs: Esc closes, arrows step, Tab stays inside.
document.addEventListener("keydown", (e) => {
  const dlg = V.index !== null ? viewer : V.invite ? inviteViewer : null;
  if (!dlg) return;
  if (e.key === "Escape") {
    e.preventDefault();
    dlg === viewer ? requestCloseViewer() : requestCloseInvite();
  } else if (dlg === viewer && e.key === "ArrowLeft") stepViewer(-1);
  else if (dlg === viewer && e.key === "ArrowRight") stepViewer(1);
  else if (e.key === "Tab") {
    const f = $$("button:not([hidden])", dlg).filter((b) => b.offsetParent !== null);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) {
      e.preventDefault();
      f[f.length - 1].focus();
    } else if (!e.shiftKey && i === f.length - 1) {
      e.preventDefault();
      f[0].focus();
    } else if (i === -1) {
      e.preventDefault();
      f[0].focus();
    }
  }
});

// Phone back button: closes an open print, otherwise steps back a scene.
window.addEventListener("popstate", async (e) => {
  if (V.index !== null) return closeViewer();
  if (V.invite) return closeInvite();
  const target = (e.state && e.state.scene) || "globe";
  while (S.busy) await sleep(60);
  if (target === S.scene) return;
  if (target === "globe") {
    S.epoch++;
    await crossfade(S.scene, "globe");
    return;
  }
  go(target === "letter" ? "letter" : target, { fromHistory: true });
});

// ─── Start ──────────────────────────────────────────────────────────────

history.replaceState({ scene: "globe" }, "");
renderGroup(0);
resetGlobe();
setScene("globe");
updateMute();
fitAll();
sizeSnow();
checkFrames();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

// Read-only hooks for the automated tests.
window.__xmas = {
  get state() {
    return {
      scene: S.scene,
      busy: S.busy,
      group: S.group,
      groups: GROUPS,
      items: ITEMS.length,
      illustrated: !!ITEMS[0]?.illustrated,
      lit: [...S.lit].sort((a, b) => a - b),
      parolWished: S.parolWished,
      giftOpened: S.giftOpened,
      letterDone: S.letterDone,
      inviteShown: S.inviteShown,
      viewerIndex: V.index,
      inviteOpen: V.invite,
      animating: V.animating,
      lastReturn: V.lastReturn,
      muted: music.muted,
      musicStarted: music.started,
      musicStarts: music.starts,
      audioState: music.ctx ? music.ctx.state : "none",
      song: music.songState,
      posing: S.posing,
      booth: S.booth,
      hasPhoto: B.photos.length > 0,
      photos: B.photos.length,
      strip: !!B.strip,
      frame: B.frame,
      stripFrame: B.stripFrame,
      cams: B.cams,
      mirror: B.mirror,
      lite: P.lite,
    };
  },
};
