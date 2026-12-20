// End-to-end tests in real Chrome (headless), using synthetic fixture photos
// and the generic content template — never the private photos or letter.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { promises as fs } from "node:fs";
import { OUT, buildFixtures, launch, serve, openPage, state, idle, sceneIs, tap, visibleButtons } from "./helpers.mjs";

const SHOTS = path.join(OUT, "screenshots");
const TEMPLATE = (await import("../templates/content.example.js")).default;
let browser, photosSrv, emptySrv;

before(async () => {
  const fx = await buildFixtures();
  await fs.mkdir(SHOTS, { recursive: true });
  browser = await launch();
  photosSrv = await serve(fx.withPhotos.out);
  emptySrv = await serve(fx.noPhotos.out);
});
after(async () => {
  await browser?.close();
  photosSrv?.server.close();
  emptySrv?.server.close();
});

async function toTree(page) {
  await page.click("#enter-btn");
  await sceneIs(page, "tree");
  await idle(page);
  await settled(page);
}
/** Wait until the ornaments have finished dropping onto their branches. */
const settled = (page) =>
  page.waitForFunction(() =>
    [...document.querySelectorAll(".orn-drop")].every((d) => d.getAnimations().every((a) => a.playState !== "running" && a.playState !== "pending"))
  );
async function openGiftToLetter(page) {
  await page.click("#to-gift-btn");
  await sceneIs(page, "gift");
  await page.waitForFunction(() => window.__xmas.state.giftOpened, null, { timeout: 15000 });
  await page.waitForSelector("#env-hint.show");
  await tap(page, "#envelope");
  await sceneIs(page, "letter");
}

/** Checks one scene: buttons ≥ 44px, text inside the viewport, no overlapping controls. */
async function checkLayout(page, label) {
  const vw = await page.evaluate(() => innerWidth);
  const btns = await visibleButtons(page);
  for (const b of btns) {
    assert.ok(b.w >= 44 && b.h >= 44, `${label}: button ${b.id} is ${b.w.toFixed(0)}×${b.h.toFixed(0)}`);
  }
  const controls = btns.filter((b) => !/ornament|globe-btn|tree-gift|parol-btn|wish-bears|envelope/.test(b.id));
  for (let i = 0; i < controls.length; i++)
    for (let j = i + 1; j < controls.length; j++) {
      const a = controls[i];
      const c = controls[j];
      const overlap = Math.min(a.right, c.right) - Math.max(a.left, c.left) > 2 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2;
      assert.ok(!overlap, `${label}: ${a.id} overlaps ${c.id}`);
    }
  const offscreen = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll(".scene.active h1, .scene.active h2, .scene.active .hint, .scene.active .btn, .viewer:not([hidden]) .btn, .bubble.show, .wish-line.on")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      if (r.left < -1 || r.right > innerWidth + 1) bad.push(el.className + ":" + el.textContent.slice(0, 20));
    }
    return bad;
  });
  assert.deepEqual(offscreen, [], `${label}: text leaves the screen`);
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= vw, `${label}: horizontal overflow`);
}

describe("the whole story (390 × 844, normal motion)", () => {
  test("plays from the snow globe to the wish and replays cleanly", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url);
    let s = await state(page);
    assert.equal(s.scene, "globe");
    assert.equal(s.musicStarted, false, "no sound before her first tap");
    assert.equal(await page.locator(".globe-bear").getAttribute("class").then((c) => c.includes("asleep")), true);

    // Scene 1: first tap wakes the bear and starts the music box.
    await page.click("#globe-btn");
    await page.waitForSelector("#globe-bubble.show", { timeout: 6000 });
    s = await state(page);
    assert.equal(s.musicStarted, true);
    assert.equal(s.audioState, "running");
    // Her song (a test tone here) plays in place of the music box, from her first tap.
    await page.waitForFunction(() => window.__xmas.state.song === "playing", null, { timeout: 6000 });
    assert.ok(await page.evaluate(() => [...document.querySelectorAll("audio")].length === 0), "no visible player added to the page");
    await page.waitForFunction(() => document.querySelector(".globe-bear").classList.contains("point"), null, { timeout: 8000 });
    await page.click("#globe-btn");
    await page.waitForFunction(() => document.querySelector("#globe-bubble").textContent.includes("Kiss"));
    assert.ok(await page.evaluate(() => document.querySelector(".globe-bear").classList.contains("blush")));
    await page.screenshot({ path: path.join(SHOTS, "flow-1-globe.png") });

    // Scene 2: the tree.
    await toTree(page);
    s = await state(page);
    assert.equal(s.items, 5);
    assert.equal(s.groups, 2);
    assert.equal(await page.locator("#pager").isVisible(), true, "page control for more photos");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOTS, "flow-2-tree.png") });

    // Parol easter egg.
    await tap(page, "#parol-btn");
    await page.waitForSelector("#parol-bubble.show");
    assert.equal((await state(page)).parolWished, true);

    // Photo viewer: open, flip, next across groups, close → correct ornament.
    await tap(page, '.ornament[data-slot="1"]');
    await idle(page);
    assert.equal((await state(page)).viewerIndex, 1);
    assert.ok(await page.locator("#flip-label").isVisible(), "flip hint is visible");
    await page.click("#flip-btn");
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => document.querySelector("#print").classList.contains("flipped")));
    await page.screenshot({ path: path.join(SHOTS, "flow-3-print-back.png") });
    await page.click("#next-btn");
    await idle(page);
    await page.click("#next-btn");
    await idle(page);
    s = await state(page);
    assert.equal(s.viewerIndex, 3);
    assert.equal(s.group, 1, "tree switched to the second group behind the print");
    await page.click("#close-btn");
    await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
    s = await state(page);
    assert.equal(s.lastReturn.index, 3);
    assert.equal(s.lastReturn.slotIndex, 3, "returned to its own ornament");
    assert.ok(Math.abs(s.lastReturn.print.left - s.lastReturn.card.left) < 8 && Math.abs(s.lastReturn.print.top - s.lastReturn.card.top) < 8, "landed on the branch");
    assert.deepEqual(s.lit, [1, 2, 3], "a warm bulb lit for each visited photo");
    assert.ok(await page.evaluate(() => document.querySelector('.ornament[data-index="3"]').classList.contains("lit")));

    // Scene 3: gift → envelope → letter.
    await openGiftToLetter(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOTS, "flow-4-letter.png") });
    const shown = await page.locator(".ph.on").count();
    const total = await page.locator(".ph").count();
    assert.ok(shown > 0 && shown < total, "words appear in short phrases");
    await page.click("#paper", { position: { x: 60, y: 200 } });
    await page.waitForSelector(".letter-end.show");
    assert.equal(await page.locator(".ph.on").count(), total, "a tap shows the whole letter");
    await page.locator("#what-btn").scrollIntoViewIfNeeded();
    await page.click("#what-btn");

    // Scene 4: blank invitation frame.
    await sceneIs(page, "tree");
    await page.waitForSelector("#invite-ornament:not([hidden])");
    await page.waitForTimeout(2200);
    assert.equal(await page.locator("#invite-ornament img").count(), 0, "no image element — never a broken-image icon");
    await page.screenshot({ path: path.join(SHOTS, "flow-5-invite.png") });
    await tap(page, "#invite-ornament");
    await idle(page);
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => document.querySelector("#invite-print").classList.contains("flipped")), "turned over like a print");
    // Photo booth: the real (here: fake) camera, a countdown, then the print.
    const origin = new URL(photosSrv.url).origin;
    const requests = [];
    page.on("request", (r) => requests.push({ method: r.method(), url: r.url() }));
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
    assert.ok(await page.evaluate(() => document.querySelector("#booth-video").videoWidth > 0), "live camera preview");
    await page.screenshot({ path: path.join(SHOTS, "flow-6-booth.png") });
    await page.click("#shutter-btn");
    await page.waitForSelector("#pose-bubble.show", { timeout: 15000 });
    s = await state(page);
    assert.equal(s.booth, "shot");
    assert.ok(s.hasPhoto);
    assert.match(await page.locator("#booth-shot").getAttribute("src"), /^data:image\/jpeg/);
    assert.equal(await page.locator("#invite-ornament .blank-window img").count(), 1, "the new picture hangs in the frame on the tree");
    assert.equal(await page.locator("#invite-print .blank-window img").count(), 1, "and in the frame print");
    for (const sel of ["#invite-print .blank-window img", "#invite-ornament .blank-window img"]) {
      const img = await page.evaluate((s) => {
        const el = document.querySelector(s);
        return { opacity: getComputedStyle(el).opacity, w: el.naturalWidth };
      }, sel);
      assert.equal(img.opacity, "1", `${sel} is visible, not a black frame`);
      assert.ok(img.w > 0, `${sel} decoded`);
    }
    assert.equal(await page.evaluate(() => document.querySelector("#booth-video").srcObject), null, "camera is off after the shot");
    await page.screenshot({ path: path.join(SHOTS, "flow-6-print.png") });
    // Retake.
    await page.click("#again-btn");
    await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
    await page.click("#shutter-btn");
    await page.waitForFunction(() => window.__xmas.state.booth === "shot" && document.querySelector("#pose-bubble.show"), null, { timeout: 15000 });
    // The picture never leaves the device: only plain GETs to this site.
    const bad = requests.filter((r) => r.method !== "GET" || !(r.url.startsWith(origin) || r.url.startsWith("data:") || r.url.startsWith("blob:")));
    assert.deepEqual(bad, [], "no uploads or third-party requests");

    // Scene 5: the wish.
    await page.click("#to-wish-btn");
    await sceneIs(page, "wish");
    // Back on the tree, the framed picture opens with the photo showing.
    await page.click("#back-pictures-btn");
    await sceneIs(page, "tree");
    await idle(page);
    await tap(page, "#invite-ornament");
    await page.waitForFunction(() => document.querySelector("#invite-print").classList.contains("flipped") && !window.__xmas.state.animating, null, { timeout: 8000 });
    await page.click("#invite-flip"); // turn it back to the picture side
    await page.waitForTimeout(1000);
    const framed = await page.evaluate(() => {
      const img = document.querySelector("#invite-print .blank-window img");
      const r = img.getBoundingClientRect();
      return { opacity: getComputedStyle(img).opacity, w: r.width, h: r.height };
    });
    assert.equal(framed.opacity, "1", "the photo shows in the opened frame, not a black box");
    assert.ok(framed.w > 100 && framed.h > 60, "photo fills the opened frame");
    await page.screenshot({ path: path.join(SHOTS, "flow-6-frame-open.png") });
    await page.click("#invite-close");
    await page.waitForFunction(() => !window.__xmas.state.animating && document.querySelector("#invite-viewer").hidden, null, { timeout: 8000 });
    // And on to the wish again through the booth.
    await idle(page);
    await tap(page, "#invite-ornament");
    await page.waitForFunction(() => !window.__xmas.state.animating && document.querySelector("#invite-print").classList.contains("flipped"), null, { timeout: 8000 });
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.click("#to-wish-btn");
    await sceneIs(page, "wish");
    await page.waitForFunction(() => document.querySelectorAll(".wish-line.on").length === 3, null, { timeout: 12000 });
    const first = await page.locator('.wish-line[data-line="0"]').textContent();
    assert.equal(first, TEMPLATE.wish.firstIfParol, "uses the parol line because she tapped the parol");
    await page.click("#wish-bears-btn");
    await page.waitForTimeout(300);
    assert.ok((await page.locator(".heart-fx").count()) > 5, "gold hearts shower");
    await page.screenshot({ path: path.join(SHOTS, "flow-7-wish.png") });

    // Replay: everything resets, music is not doubled.
    await page.click("#replay-btn");
    await sceneIs(page, "globe");
    s = await state(page);
    assert.equal(s.musicStarts, 1, "music box started exactly once");
    assert.equal(s.parolWished, false);
    assert.equal(s.giftOpened, false);
    assert.deepEqual(s.lit, []);
    assert.equal(s.inviteShown, false);
    assert.ok(await page.evaluate(() => document.querySelector(".globe-bear").classList.contains("asleep")), "bear is asleep again");
    await toTree(page);
    assert.equal(await page.locator("#invite-ornament").isHidden(), true);
    assert.equal(await page.locator(".tree-gift.opened").count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("photos return to their exact branch", () => {
  test("every photo, in every group", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url);
    await toTree(page);
    const n = (await state(page)).items;
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 3);
      while ((await state(page)).group !== g) {
        await page.click("#pager-next");
        await page.waitForFunction(() => !document.querySelector(".ornament").getAnimations().length || true);
        await page.waitForTimeout(1300);
      }
      await tap(page, `.ornament[data-index="${i}"]`);
      await idle(page);
      assert.equal((await state(page)).viewerIndex, i);
      // The full photo is shown uncropped: its window has the photo's own shape.
      const fit = await page.evaluate(() => {
        const w = document.querySelector("#print-window").getBoundingClientRect();
        const img = document.querySelector("#print-img");
        return { box: w.width / w.height, img: img.naturalWidth / img.naturalHeight, fit: getComputedStyle(img).objectFit };
      });
      assert.ok(Math.abs(fit.box - fit.img) / fit.img < 0.03, `photo ${i} shown without cropping`);
      assert.equal(fit.fit, "contain");
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
      const s = await state(page);
      assert.equal(s.lastReturn.slotIndex, i);
      assert.ok(Math.abs(s.lastReturn.print.left - s.lastReturn.card.left) < 8 && Math.abs(s.lastReturn.print.top - s.lastReturn.card.top) < 8, `photo ${i} landed on its ornament`);
      assert.ok(s.lit.includes(i));
    }
    // Images actually loaded (no broken images).
    const broken = await page.evaluate(() => [...document.images].filter((im) => im.src && im.complete && im.naturalWidth === 0).map((im) => im.src));
    assert.deepEqual(broken, []);
    assert.deepEqual(errors, []);
    await context.close();
  });
});

/**
 * Every picture really hangs on the tree: the top of its string (and a little
 * margin around it) is on a branch, and most of the card covers the tree.
 */
async function checkHanging(page, label) {
  const res = await page.evaluate(() => {
    const svg = document.querySelector(".tree-svg");
    const tiers = [...svg.querySelectorAll('.tree-body path[fill="url(#gPine)"]')];
    const m = svg.getScreenCTM().inverse();
    const inside = (x, y) => {
      const p = svg.createSVGPoint();
      p.x = x;
      p.y = y;
      const q = p.matrixTransform(m);
      return tiers.some((t) => t.isPointInFill(q));
    };
    return [...document.querySelectorAll(".ornament:not(.invite-ornament)")].map((o) => {
      const r = o.getBoundingClientRect();
      const card = o.querySelector(".orn-card").getBoundingClientRect();
      const hx = r.left + r.width / 2;
      const hy = r.top + 2;
      const hook = [[0, 0], [-5, 0], [5, 0], [0, 5]].every(([dx, dy]) => inside(hx + dx, hy + dy));
      let n = 0;
      let hit = 0;
      for (let i = 0; i <= 6; i++)
        for (let j = 0; j <= 6; j++) {
          n++;
          if (inside(card.left + (card.width * i) / 6, card.top + (card.height * j) / 6)) hit++;
        }
      return { slot: o.dataset.slot, hook, cover: hit / n };
    });
  });
  for (const o of res) {
    assert.ok(o.hook, `${label}: picture ${o.slot} is not tied to a branch`);
    assert.ok(o.cover >= 0.75, `${label}: picture ${o.slot} hangs off the tree (${Math.round(o.cover * 100)}% over it)`);
  }
}

describe("photo booth without a camera", () => {
  test("camera blocked: she can choose a photo instead, and it is kept on her device", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
    });
    await page.reload();
    await page.waitForFunction(() => window.__xmas && document.fonts.status === "loaded");
    await toTree(page);
    await openGiftToLetter(page);
    await page.locator("#what-btn").scrollIntoViewIfNeeded();
    await page.click("#what-btn");
    await sceneIs(page, "tree");
    await page.waitForSelector("#invite-ornament:not([hidden])");
    await idle(page);
    await tap(page, "#invite-ornament");
    await idle(page);
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.waitForFunction(() => window.__xmas.state.booth === "nocam", null, { timeout: 8000 });
    assert.equal((await page.locator("#booth-msg").textContent()).trim(), TEMPLATE.pose.noCamera);
    assert.equal((await page.locator("#shutter-btn").textContent()).trim(), TEMPLATE.pose.chooseFile);
    await checkLayout(page, "no camera");
    const photos = (await buildFixtures()).photos;
    await page.setInputFiles("#booth-file", path.join(photos, "01.jpg"));
    await page.waitForFunction(() => window.__xmas.state.booth === "shot" && document.querySelector("#pose-bubble.show"), null, { timeout: 15000 });
    assert.equal(await page.locator("#invite-ornament .blank-window img").count(), 1);
    // Kept in this browser only: a reload still shows it in the frame.
    await page.reload();
    await page.waitForFunction(() => window.__xmas);
    assert.equal(await page.locator("#invite-ornament .blank-window img").count(), 1, "picture is still there after reload");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("layout at phone and desktop sizes", () => {
  const sizes = [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [1280, 800],
    [844, 390],
  ];
  for (const [w, h] of sizes) {
    test(`${w} × ${h}`, async () => {
      const { page, context, errors } = await openPage(browser, photosSrv.url, { width: w, height: h, reducedMotion: "reduce", mobile: w < 900 });
      const tag = `${w}x${h}`;
      await checkLayout(page, `${tag} globe`);
      await page.click("#globe-btn");
      await page.waitForSelector("#globe-bubble.show");
      await checkLayout(page, `${tag} globe awake`);
      await toTree(page);
      await checkLayout(page, `${tag} tree`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-tree.png`) });
      await checkHanging(page, `${tag} tree`);
      await tap(page, '.ornament[data-slot="0"]');
      await idle(page);
      await checkLayout(page, `${tag} viewer`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-viewer.png`) });
      await page.click("#close-btn");
      await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
      await openGiftToLetter(page);
      await page.waitForSelector(".letter-end.show");
      await checkLayout(page, `${tag} letter`);
      await page.locator("#what-btn").scrollIntoViewIfNeeded();
      await page.click("#what-btn");
      await sceneIs(page, "tree");
      await page.waitForSelector("#invite-ornament:not([hidden])");
      await idle(page);
      await tap(page, "#invite-ornament");
      await idle(page);
      await checkLayout(page, `${tag} invite`);
      await page.click("#pose-btn");
      await sceneIs(page, "pose");
      await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
      await checkLayout(page, `${tag} pose`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-pose.png`) });
      await page.click("#shutter-btn");
      await page.waitForSelector("#pose-bubble.show", { timeout: 15000 });
      await checkLayout(page, `${tag} pose shot`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-pose-shot.png`) });
      await page.click("#to-wish-btn");
      await sceneIs(page, "wish");
      await page.waitForFunction(() => document.querySelectorAll(".wish-line.on").length === 3, null, { timeout: 8000 });
      await checkLayout(page, `${tag} wish`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-wish.png`) });
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
});

describe("reduced motion", () => {
  test("no endless motion, story still complete", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
    const endless = () =>
      page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.getComputedTiming().iterations === Infinity).length);
    assert.equal(await endless(), 0);
    await page.click("#globe-btn");
    await toTree(page);
    assert.equal(await endless(), 0, "ornaments do not sway");
    await openGiftToLetter(page);
    await page.waitForSelector(".letter-end.show", { timeout: 20000 });
    await page.locator("#what-btn").scrollIntoViewIfNeeded();
    await page.click("#what-btn");
    await sceneIs(page, "tree");
    await idle(page);
    await tap(page, "#invite-ornament");
    await idle(page);
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.click("#to-wish-btn");
    await sceneIs(page, "wish");
    await page.waitForFunction(() => document.querySelectorAll(".wish-line.on").length === 3, null, { timeout: 8000 });
    assert.equal(await endless(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("sound", () => {
  test("muted from the start: silent everywhere, mute choice survives replay", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
    await page.click("#mute-btn");
    assert.equal(await page.getAttribute("#mute-btn", "aria-pressed"), "true");
    await page.click("#globe-btn");
    await toTree(page);
    await tap(page, "#parol-btn");
    let s = await state(page);
    assert.equal(s.musicStarted, false, "no music while muted");
    assert.equal(s.audioState, "none", "no audio context at all while muted");
    // Un-mute: the music starts once.
    await page.click("#mute-btn");
    s = await state(page);
    assert.equal(s.muted, false);
    assert.equal(s.musicStarts, 1);
    await page.waitForFunction(() => window.__xmas.state.song === "playing", null, { timeout: 6000 });
    // Mute again, then replay: still muted, music not restarted.
    await page.click("#mute-btn");
    await page.waitForTimeout(600);
    s = await state(page);
    assert.equal(s.audioState, "suspended");
    assert.equal(s.song, "paused", "the song stops when muted");
    await openGiftToLetter(page);
    await page.click("#paper", { position: { x: 60, y: 200 } });
    await page.locator("#what-btn").scrollIntoViewIfNeeded();
    await page.click("#what-btn");
    await sceneIs(page, "tree");
    await idle(page);
    await tap(page, "#invite-ornament");
    await idle(page);
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.click("#to-wish-btn");
    await sceneIs(page, "wish");
    await page.click("#replay-btn");
    await sceneIs(page, "globe");
    s = await state(page);
    assert.equal(s.muted, true);
    assert.equal(s.musicStarts, 1);
    assert.equal(s.song, "paused", "still silent after replay");
    assert.equal(await page.getAttribute("#mute-btn", "aria-pressed"), "true");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("rapid taps and skipping", () => {
  test("hammering buttons never doubles scenes, music or viewers", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url);
    for (let i = 0; i < 6; i++) page.click("#globe-btn", { noWaitAfter: true }).catch(() => {});
    await page.waitForTimeout(150);
    for (let i = 0; i < 6; i++) page.click("#enter-btn", { noWaitAfter: true, timeout: 2000 }).catch(() => {});
    await sceneIs(page, "tree");
    await idle(page);
    const s1 = await state(page);
    assert.equal(s1.musicStarts, 1);
    // Tap three ornaments at once — only the first opens.
    await Promise.all(['.ornament[data-slot="0"]', '.ornament[data-slot="1"]', '.ornament[data-slot="2"]'].map((sel) => tap(page, sel).catch(() => {})));
    await idle(page);
    assert.ok([0, 1, 2].includes((await state(page)).viewerIndex), "exactly one print opened");
    assert.equal(await page.locator(".ornament.lifted").count(), 1);
    for (let i = 0; i < 8; i++) await page.click("#next-btn", { noWaitAfter: true }).catch(() => {});
    await idle(page);
    const idx = (await state(page)).viewerIndex;
    assert.ok(idx >= 0 && idx < 5);
    for (let i = 0; i < 4; i++) page.click("#close-btn", { noWaitAfter: true, timeout: 1500 }).catch(() => {});
    await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
    assert.equal(await page.locator("#viewer").isHidden(), true);
    assert.equal(await page.locator(".ornament.lifted").count(), 0, "no ornament left floating");
    // Pager hammering.
    for (let i = 0; i < 5; i++) await page.click("#pager-next", { noWaitAfter: true }).catch(() => {});
    await page.waitForTimeout(1600);
    const s2 = await state(page);
    assert.ok(s2.group === 0 || s2.group === 1);
    // Gift hammering.
    for (let i = 0; i < 4; i++) page.click("#to-gift-btn", { noWaitAfter: true, timeout: 1500 }).catch(() => {});
    await sceneIs(page, "gift");
    await page.waitForFunction(() => window.__xmas.state.giftOpened, null, { timeout: 10000 });
    for (let i = 0; i < 4; i++) tap(page, "#envelope").catch(() => {});
    await sceneIs(page, "letter");
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("skipping straight through: no bear tap, no photos, no parol", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url);
    await toTree(page); // straight in, no bear tap needed
    await openGiftToLetter(page); // gift without looking at any photo
    await page.click("#paper", { position: { x: 60, y: 200 } }); // show all at once
    await page.waitForSelector(".letter-end.show");
    await page.locator("#what-btn").scrollIntoViewIfNeeded();
    await page.click("#what-btn");
    await sceneIs(page, "tree");
    await page.waitForSelector("#invite-ornament:not([hidden])");
    await idle(page);
    await tap(page, "#invite-ornament");
    await idle(page);
    await page.click("#pose-btn");
    await sceneIs(page, "pose");
    await page.click("#to-wish-btn"); // skip the photo-booth moment immediately
    await sceneIs(page, "wish");
    await page.waitForFunction(() => document.querySelector('.wish-line[data-line="0"]').classList.contains("on"), null, { timeout: 8000 });
    const first = await page.locator('.wish-line[data-line="0"]').textContent();
    assert.equal(first, TEMPLATE.wish.firstIfNot, "uses the alternative first line when the parol was never tapped");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("navigation back to the tree", () => {
  test("back buttons, wish link and the phone back button", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
    await toTree(page);
    // Phone back button closes an open print first.
    await tap(page, '.ornament[data-slot="2"]');
    await idle(page);
    await page.goBack();
    await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
    assert.equal((await state(page)).scene, "tree");
    // Gift "Back to tree".
    await page.click("#to-gift-btn");
    await sceneIs(page, "gift");
    await page.waitForFunction(() => window.__xmas.state.giftOpened);
    await page.click("#gift-back");
    await sceneIs(page, "tree");
    // Gift again goes to the ready envelope; letter back button.
    await page.click("#to-gift-btn");
    await sceneIs(page, "gift");
    await page.waitForSelector("#env-hint.show");
    await tap(page, "#envelope");
    await sceneIs(page, "letter");
    await page.click("#letter-back");
    await sceneIs(page, "tree");
    // Phone back returns to the letter, then back again to the tree.
    await page.goBack();
    await sceneIs(page, "letter");
    await page.goBack();
    await sceneIs(page, "tree");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("the letter scrolls naturally", () => {
  test("manual scrolling works and is never pulled back down", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { width: 375, height: 667 });
    await toTree(page);
    await openGiftToLetter(page);
    const metrics = await page.evaluate(() => {
      const el = document.querySelector("#scene-letter");
      return { sh: el.scrollHeight, ch: el.clientHeight };
    });
    assert.ok(metrics.sh > metrics.ch + 100, "the letter is longer than the screen");
    // Let the reveal follow for a while, then she scrolls up herself.
    await page.waitForFunction(() => document.querySelector("#scene-letter").scrollTop > 80, null, { timeout: 25000 });
    await page.mouse.move(180, 400);
    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(400);
    const top1 = await page.evaluate(() => document.querySelector("#scene-letter").scrollTop);
    await page.waitForTimeout(4000); // reveal keeps going…
    const top2 = await page.evaluate(() => document.querySelector("#scene-letter").scrollTop);
    assert.ok(top2 <= top1 + 1, `not pulled down (was ${top1}, now ${top2})`);
    // And she can scroll down by herself.
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(500);
    const top3 = await page.evaluate(() => document.querySelector("#scene-letter").scrollTop);
    assert.ok(top3 > top2, "manual scrolling down works");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("keyboard only", () => {
  test("Tab / Enter / Escape through the story", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce", mobile: false });
    const focusOn = async (selector, max = 25) => {
      for (let i = 0; i < max; i++) {
        if (await page.evaluate((s) => document.activeElement && document.activeElement.matches(s), selector)) return;
        await page.keyboard.press("Tab");
      }
      throw new Error(`could not Tab to ${selector}`);
    };
    await focusOn("#globe-btn");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#globe-bubble.show");
    await focusOn("#enter-btn");
    await page.keyboard.press("Enter");
    await sceneIs(page, "tree");
    await focusOn('.ornament[data-slot="0"]');
    await page.keyboard.press("Enter");
    await idle(page);
    assert.equal((await state(page)).viewerIndex, 0);
    assert.ok(await page.evaluate(() => document.querySelector("#viewer").contains(document.activeElement)), "focus moves into the viewer");
    await page.keyboard.press("Enter"); // flip (focus is on the corner)
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => document.querySelector("#print").classList.contains("flipped")));
    await page.keyboard.press("ArrowRight");
    await idle(page);
    assert.equal((await state(page)).viewerIndex, 1);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      assert.ok(await page.evaluate(() => document.querySelector("#viewer").contains(document.activeElement)), "Tab stays inside the viewer");
    }
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
    assert.ok(await page.evaluate(() => document.activeElement.classList.contains("ornament")), "focus returns to the ornament");
    await focusOn("#tree-gift");
    await page.keyboard.press("Enter");
    await sceneIs(page, "gift");
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "envelope", null, { timeout: 8000 });
    await page.keyboard.press("Enter");
    await sceneIs(page, "letter");
    await focusOn("#what-btn");
    await page.keyboard.press("Enter");
    await sceneIs(page, "tree");
    await page.waitForSelector("#invite-ornament:not([hidden])");
    await idle(page);
    await focusOn("#invite-ornament");
    await page.keyboard.press("Enter");
    await idle(page);
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "pose-btn");
    await page.keyboard.press("Enter");
    await sceneIs(page, "pose");
    await focusOn("#to-wish-btn");
    await page.keyboard.press("Enter");
    await sceneIs(page, "wish");
    await focusOn("#replay-btn");
    await page.keyboard.press("Enter");
    await sceneIs(page, "globe");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

describe("no photos yet", () => {
  test("three illustrated bear memories keep the story playable", async () => {
    const { page, context, errors } = await openPage(browser, emptySrv.url);
    await toTree(page);
    const s = await state(page);
    assert.equal(s.items, 3);
    assert.equal(s.illustrated, true);
    assert.equal(await page.locator("#pager").isHidden(), true);
    const srcs = await page.$$eval(".ornament img", (imgs) => imgs.map((i) => i.src));
    assert.equal(srcs.length, 3);
    assert.ok(srcs.every((s) => s.startsWith("data:image/svg+xml")), "illustrated, not photos");
    await page.waitForTimeout(800);
    const broken = await page.evaluate(() =>
      [...document.images].filter((im) => im.getAttribute("src") && im.complete && im.naturalWidth === 0).map((im) => im.src.slice(0, 60))
    );
    assert.deepEqual(broken, []);
    await tap(page, '.ornament[data-slot="2"]');
    await idle(page);
    assert.equal((await state(page)).viewerIndex, 2);
    await page.screenshot({ path: path.join(SHOTS, "empty-viewer.png") });
    await page.click("#close-btn");
    await page.waitForFunction(() => window.__xmas.state.viewerIndex === null && !window.__xmas.state.animating);
    await page.screenshot({ path: path.join(SHOTS, "empty-tree.png") });
    assert.deepEqual(errors, []);
    await context.close();
  });
});
