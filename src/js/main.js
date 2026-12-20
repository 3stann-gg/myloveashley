import * as Art from "./art.js";
import { Music } from "./audio.js";
import { Snow, GlobeSnow } from "./snow.js";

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
$(".sky-tree").innerHTML = Art.forestSVG();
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
$(".lights", $("#scene-globe")).innerHTML = Art.lightsSVG(11);
const globeBtn = $("#globe-btn");
globeBtn.innerHTML = Art.globeSVG();
globeBtn.setAttribute("aria-label", text("globe.globeLabel"));
const globeBear = $(".globe-bear");
const globeSnow = new GlobeSnow($("#globeSnow"), { back: $("#globeSnowBack"), reduced: reduced() });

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
const garland = $$(".garland path", treeFit);

// Where each picture hangs (% of the tree box). Each string is tied to a real
// branch and the card hangs over the tree on every screen size (measured).
const SLOTS = [
  { x: 42, y: 34, tilt: -2.5, sway: 4.4, delay: -1.1 },
  { x: 66, y: 53.5, tilt: 2.5, sway: 3.8, delay: -2.3 },
  { x: 34, y: 55, tilt: -1.5, sway: 4.9, delay: -0.4 },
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
inviteOrn.style.cssText = `--x:50%;--y:19%;--tilt:-1deg;--sway:5.2s`;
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
$(".pose-lights").innerHTML = Art.lightsSVG(9);
const miniPrint = $("#mini-print");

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

const snow = new Snow($("#snow"), { reduced: reduced() });
snow.start();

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
  }
  const tw = treeFit.getBoundingClientRect().width || 300;
  treeFit.style.setProperty("--orn-w", `${Math.round(Math.max(66, Math.min(132, tw * 0.27)))}px`);
  if (V.index !== null) layoutPrint($("#print"), ITEMS[V.index]);
  if (V.invite) layoutPrint($("#invite-print"), { w: 4, h: 3 });
}
window.addEventListener("resize", () => requestAnimationFrame(fitAll));

// ─── Scenes ─────────────────────────────────────────────────────────────

const sceneEl = (name) => $(`#scene-${name}`);
const SCENES = ["globe", "tree", "gift", "letter", "pose", "wish"];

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
  app.dataset.scene = name;
  S.scene = name;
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
  app.dataset.scene = to;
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
  tree.classList.add("showing");
  app.dataset.scene = "tree";
  const fit = $(".globe-fit");
  const tiny = $("#tinyTree");
  const gr = fit.getBoundingClientRect();
  const tr = tiny.getBoundingClientRect();
  fit.style.transformOrigin = `${tr.left + tr.width / 2 - gr.left}px ${tr.top + tr.height / 2 - gr.top}px`;
  snow.rush(1500);
  $$(".glass-hl").forEach((p) => (p.style.opacity = "0"));
  const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
  anim($(".scene-head", globeScene), fadeOut, { duration: 300, fill: "forwards" });
  anim($(".scene-foot", globeScene), fadeOut, { duration: 300, fill: "forwards" });
  anim($(".lights", globeScene), fadeOut, { duration: 500, fill: "forwards" });
  const zoom = anim(
    fit,
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(2.3)", opacity: 1, offset: 0.45 },
      { transform: "scale(5.5)", opacity: 0 },
    ],
    { duration: 1650, easing: "cubic-bezier(.55,0,.3,1)", fill: "forwards" }
  );
  await sleep(600);
  // The tiny tree inside the glass grows into the big tree.
  const tr2 = tiny.getBoundingClientRect();
  const fr = treeFit.getBoundingClientRect();
  const s = Math.max(0.05, tr2.height / (fr.height * 0.86));
  const dx = tr2.left + tr2.width / 2 - (fr.left + fr.width / 2);
  const dy = tr2.top + tr2.height / 2 - (fr.top + fr.height * 0.5);
  treeFit.style.opacity = "";
  const grow = anim(
    treeFit,
    [
      { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: 0 },
      { opacity: 1, offset: 0.22 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 1350, easing: "cubic-bezier(.3,0,.2,1)" }
  );
  drawGarland(1500, 250);
  anim($(".scene-head", tree), [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], {
    duration: 700,
    delay: 900,
    fill: "backwards",
  });
  anim($(".scene-foot", tree), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1100, fill: "backwards" });
  await done(grow);
  setScene("tree");
  dropOrnaments();
  await done(zoom);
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

function onParolTap() {
  S.parolWished = true;
  parolBtn.classList.remove("shine");
  void parolBtn.offsetWidth;
  parolBtn.classList.add("shine");
  music.bell();
  showBubble($("#parol-bubble"), text("tree.parolWish"), 3600);
}

async function revealInvite() {
  S.inviteShown = true;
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
}

async function treeToGift() {
  prepareGift();
  const gift = sceneEl("gift");
  const tree = sceneEl("tree");
  const gr = treeGift.getBoundingClientRect();
  const fr = treeFit.getBoundingClientRect();
  treeFit.style.transformOrigin = `${gr.left + gr.width / 2 - fr.left}px ${gr.top + gr.height / 2 - fr.top}px`;
  gift.classList.add("showing");
  app.dataset.scene = "gift";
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
    await w(450);
    bigGift.classList.add("glow");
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
    app.dataset.scene = "letter";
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

// ─── Photo booth: a real picture of the two of you ──────────────────────
//
// Uses the device camera (front camera on phones). The picture never leaves
// the device: it is drawn into a canvas, shown in the print and in the blank
// frame on the tree, and kept only in this browser (localStorage) so it is
// still there next time. "Save photo" downloads a copy. If the camera can't
// be opened (no permission, no camera, or not HTTPS), the phone's own camera
// or photo picker is offered instead.

const PHOTO_KEY = "xmas-our-photo";
const booth = sceneEl("pose");
const boothVideo = $("#booth-video");
const boothMsg = $("#booth-msg");
const boothCount = $("#booth-count");
const boothShot = $("#booth-shot");
const shutterBtn = $("#shutter-btn");
const boothFile = $("#booth-file");
const B = { stream: null, photo: null, starting: 0 };

function setBooth(state) {
  booth.dataset.booth = state;
  S.booth = state;
  const nocam = state === "nocam";
  shutterBtn.textContent = text(nocam ? "pose.chooseFile" : "pose.take");
  shutterBtn.hidden = !(state === "live" || nocam);
  $("#again-btn").hidden = state !== "shot";
  $("#save-btn").hidden = state !== "shot";
  $("#to-wish-btn").hidden = state === "counting";
  boothMsg.textContent = state === "starting" ? text("pose.starting") : nocam ? text("pose.noCamera") : "";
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
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    if (my !== B.starting || S.scene !== "pose") {
      for (const t of stream.getTracks()) t.stop();
      return;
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
  const W = Math.min(1280, sw);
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
  g.drawImage(source, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return c.toDataURL("image/jpeg", 0.86);
}

function resetBooth() {
  stopCamera();
  boothCount.textContent = "";
  boothCount.classList.remove("on");
  miniPrint.style.visibility = "";
  miniPrint.classList.remove("developing");
  cancelAnims(miniPrint);
  hideBubble($("#pose-bubble"));
  S.posing = false;
  setBooth("starting");
}

function startBooth() {
  resetBooth();
  startCamera();
}

function takePhoto() {
  if (S.posing || S.booth !== "live") return;
  S.posing = true;
  setBooth("counting");
  seq(async (w) => {
    try {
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
      const photo = toPhoto(boothVideo, boothVideo.videoWidth, boothVideo.videoHeight, true);
      stopCamera();
      await showShot(photo, w);
    } finally {
      S.posing = false;
    }
  });
}

/** Flash, then the print slides out of the camera and develops. */
async function showShot(photo, w) {
  anim($("#flash"), [{ opacity: 0 }, { opacity: 0.92, offset: 0.15 }, { opacity: 0 }], { duration: reduced() ? 1 : 420 });
  music.shutter();
  usePhoto(photo);
  boothShot.src = photo;
  setBooth("shot");
  await w(300);
  miniPrint.classList.add("developing");
  miniPrint.style.visibility = "visible";
  const pr = miniPrint.getBoundingClientRect();
  const cam = $(".camera-body").getBoundingClientRect();
  const dy = Math.max(0, cam.top + 6 - pr.top);
  const f = dy > 0 ? Math.min(0.95, pr.height / dy) : 0.5;
  await done(
    anim(
      miniPrint,
      [
        { transform: `translateY(${dy}px)`, clipPath: `inset(0 0 ${pr.height}px 0)` },
        { transform: `translateY(${dy - pr.height}px)`, clipPath: "inset(0 0 0px 0)", offset: f },
        { transform: "translateY(0) rotate(-3deg)", clipPath: "inset(0 0 0px 0)" },
      ],
      { duration: 1500, easing: "cubic-bezier(.25,.6,.3,1)", fill: "forwards" }
    )
  );
  await w(300);
  miniPrint.classList.remove("developing");
  await w(900);
  showBubble($("#pose-bubble"), text("pose.smile"));
  focusQuiet($("#to-wish-btn"));
}

function onShutter() {
  if (S.booth === "nocam") boothFile.click();
  else takePhoto();
}

boothFile.addEventListener("change", () => {
  const file = boothFile.files && boothFile.files[0];
  boothFile.value = "";
  if (!file || S.posing) return;
  S.posing = true;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const photo = toPhoto(img, img.naturalWidth, img.naturalHeight, false);
    URL.revokeObjectURL(url);
    seq((w) => showShot(photo, w)).finally(() => (S.posing = false));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    S.posing = false;
  };
  img.src = url;
});

/** Puts the picture into the blank frame (viewer and tree) and keeps it on this device. */
function usePhoto(photo, { store = true } = {}) {
  B.photo = photo;
  for (const win of [$(".blank-window", invitePrint), $(".blank-window", inviteOrn)]) {
    win.classList.add("has-photo");
    win.innerHTML = `<img src="${photo}" alt="" draggable="false">`;
  }
  const front = text("invite.frontTaken");
  $(".print-caption", invitePrint).textContent = front;
  $(".orn-cap", inviteOrn).textContent = front;
  inviteOrn.setAttribute("aria-label", `${text("invite.label")}: ${front}`);
  if (store) {
    try {
      localStorage.setItem(PHOTO_KEY, photo);
    } catch {
      /* storage full or blocked: the picture still shows until the page closes */
    }
  }
}

function savePhoto() {
  if (!B.photo) return;
  const a = document.createElement("a");
  a.href = B.photo;
  a.download = "christmas-natin.jpg";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

try {
  const kept = localStorage.getItem(PHOTO_KEY);
  if (kept && kept.startsWith("data:image/")) usePhoto(kept, { store: false });
} catch {
  /* private mode: nothing kept */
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
  app.dataset.scene = "wish";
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
  app.dataset.scene = "tree";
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
  });
  focusQuiet(wishBears);
}

function heartsShower() {
  const r = wishBears.getBoundingClientRect();
  const n = reduced() ? 6 : 18;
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
    app.dataset.scene = "globe";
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
  hideBubble($("#pose-bubble"));
  miniPrint.style.visibility = "";
  cancelAnims(miniPrint);
  startCamera();
});
$("#shutter-btn").addEventListener("click", onShutter);
$("#save-btn").addEventListener("click", savePhoto);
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
globeSnow.start();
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
      hasPhoto: !!B.photo,
    };
  },
};
