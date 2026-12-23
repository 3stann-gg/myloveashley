// End-to-end tests in real Chrome (headless), using synthetic fixture photos
// and the generic content template — never the private photos or letter.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { promises as fs } from "node:fs";
import sharp from "sharp";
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

/** Waits for the photo strip to come out of the booth and finish developing. */
const stripDone = (page) =>
  page.waitForFunction(
    () => window.__xmas.state.booth === "shot" && window.__xmas.state.strip && !document.querySelector("#strip-print").classList.contains("developing"),
    null,
    { timeout: 40000 }
  );

/** The strip is on screen, a good size, and clear of the hint and the buttons. */
async function checkStrip(page, label) {
  const r = await page.evaluate(() => {
    const box = (el) => el && el.getBoundingClientRect().toJSON();
    const btns = ["#again-btn", "#save-btn", "#to-wish-btn"].map((s) => document.querySelector(s)).filter((b) => b && !b.hidden).map(box);
    return { strip: box(document.querySelector("#booth-shot")), hint: box(document.querySelector("#pose-hint")), btns, vw: innerWidth, vh: innerHeight };
  });
  const s = r.strip;
  assert.ok(s.top >= -1 && s.left >= -1 && s.bottom <= r.vh + 1 && s.right <= r.vw + 1, `${label}: strip fits the screen`);
  assert.ok(s.height >= Math.min(260, r.vh * 0.45), `${label}: strip is big enough (${s.height.toFixed(0)}px tall)`);
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  for (const b of r.btns) assert.ok(!hit(s, b), `${label}: strip covers a button`);
  if (r.hint.width) assert.ok(!hit(s, r.hint), `${label}: strip covers the message`);
}

/** The blank frame holds the booth pictures, taking turns, never a black box. */
async function checkFrame(page, root, msg) {
  const f = await page.evaluate((root) => {
    const imgs = [...document.querySelectorAll(`${root} .blank-window img`)];
    return { n: imgs.length, decoded: imgs.every((i) => i.naturalWidth > 0), shown: imgs.reduce((a, i) => a + +getComputedStyle(i).opacity, 0) };
  }, root);
  assert.equal(f.n, 3, msg);
  assert.ok(f.decoded, `${msg}: decoded`);
  assert.ok(f.shown >= 0.9, `${msg}: a picture is showing (opacity ${f.shown.toFixed(2)})`);
}

/** Checks one scene: buttons ≥ 44px, text inside the viewport, no overlapping controls. */
async function checkLayout(page, label) {
  const vw = await page.evaluate(() => innerWidth);
  const btns = await visibleButtons(page);
  for (const b of btns) {
    assert.ok(b.w >= 44 && b.h >= 44, `${label}: button ${b.id} is ${b.w.toFixed(0)}×${b.h.toFixed(0)}`);
  }
  // Tappable artwork (not controls) may sit over other things; Santa even flies across the sky.
  const controls = btns.filter((b) => !/ornament|globe-btn|tree-gift|parol-btn|wish-bears|envelope|santa-btn|snowman-btn/.test(b.id));
  for (let i = 0; i < controls.length; i++)
    for (let j = i + 1; j < controls.length; j++) {
      const a = controls[i];
      const c = controls[j];
      const overlap = Math.min(a.right, c.right) - Math.max(a.left, c.left) > 2 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2;
      assert.ok(!overlap, `${label}: ${a.id} overlaps ${c.id}`);
    }
  // Words are never under a button.
  const hints = await page.evaluate(() =>
    [...document.querySelectorAll(".scene.active .hint")]
      .filter((el) => el.textContent.trim() && el.getClientRects().length)
      .map((el) => el.getBoundingClientRect().toJSON()),
  );
  for (const h of hints)
    for (const c of controls) {
      const hit = Math.min(h.right, c.right) - Math.max(h.left, c.left) > 2 && Math.min(h.bottom, c.bottom) - Math.max(h.top, c.top) > 2;
      assert.ok(!hit, `${label}: ${c.id} covers the hint`);
    }
  // The live booth stays clear of the hint, the sign and the buttons.
  const booth = await page.evaluate(() => {
    const fit = document.querySelector(".scene.active .pose-fit");
    if (!fit || getComputedStyle(fit).visibility === "hidden") return null;
    const r = (el) => el.getBoundingClientRect().toJSON();
    const others = [...document.querySelectorAll(".scene.active .hint, .scene.active .booth-sign, .scene.active .scene-foot .btn")]
      .filter((el) => el.getClientRects().length && getComputedStyle(el).display !== "none")
      .map((el) => ({ id: el.id || el.className, ...r(el) }));
    return { fit: r(fit), others };
  });
  if (booth)
    for (const o of booth.others) {
      const f = booth.fit;
      const hit = Math.min(f.right, o.right) - Math.max(f.left, o.left) > 2 && Math.min(f.bottom, o.bottom) - Math.max(f.top, o.top) > 2;
      assert.ok(!hit, `${label}: the booth covers ${o.id}`);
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
    const boothBox = () => page.evaluate(() => document.querySelector(".pose-fit").getBoundingClientRect().toJSON());
    const liveBox = await boothBox();
    await page.click("#shutter-btn");
    // Like a photo booth: three countdowns, three pictures.
    await page.waitForFunction(() => document.querySelector("#booth-step").textContent === "2 / 3", null, { timeout: 15000 });
    assert.equal(await page.locator("#booth-thumbs span.on").count(), 1, "first picture shows as a thumbnail");
    const countBox = await boothBox();
    assert.ok(Math.abs(countBox.top - liveBox.top) < 1 && Math.abs(countBox.width - liveBox.width) < 1, "the booth holds still while it counts");
    await stripDone(page);
    s = await state(page);
    assert.equal(s.booth, "shot");
    assert.equal(s.photos, 3, "three pictures");
    assert.equal(await page.locator("#booth-thumbs span.on").count(), 3);
    assert.match(await page.locator("#booth-shot").getAttribute("src"), /^blob:/);
    const strip = await page.evaluate(() => {
      const img = document.querySelector("#booth-shot");
      const r = img.getBoundingClientRect();
      return { w: img.naturalWidth, h: img.naturalHeight, top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    });
    assert.equal(strip.w, 1200, "strip is drawn at full size");
    assert.ok(strip.h > 2.4 * strip.w, "a tall strip with three pictures");
    await checkStrip(page, "story");
    await checkFrame(page, "#invite-ornament", "the new pictures hang in the frame on the tree");
    await checkFrame(page, "#invite-print", "and in the frame print");
    assert.equal(await page.evaluate(() => document.querySelector("#booth-video").srcObject), null, "camera is off after the shot");
    await page.screenshot({ path: path.join(SHOTS, "flow-6-print.png") });
    // Five frame designs: each one redraws the strip; the choice is remembered.
    const frames = await page.$$eval("#frame-picker .swatch", (bs) => bs.map((b) => b.dataset.frame));
    assert.equal(frames.length, 5, "five frame designs");
    for (const id of [...frames.slice(1), frames[0]]) {
      const before = await page.locator("#booth-shot").getAttribute("src");
      await page.click(`.swatch[data-frame="${id}"]`);
      await page.waitForFunction((id) => window.__xmas.state.stripFrame === id, id, { timeout: 15000 });
      assert.notEqual(await page.locator("#booth-shot").getAttribute("src"), before, `${id}: strip redrawn`);
      assert.equal(await page.getAttribute(`.swatch[data-frame="${id}"]`, "aria-checked"), "true");
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(SHOTS, `flow-6-frame-${id}.png`) });
    }
    await page.click(`.swatch[data-frame="${frames[2]}"]`);
    await page.waitForFunction((id) => window.__xmas.state.stripFrame === id, frames[2], { timeout: 15000 });
    assert.equal(await page.evaluate(() => localStorage.getItem("xmas-frame")), frames[2], "frame choice remembered");
    // Save: the framed strip itself, as one JPEG.
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#save-btn")]);
    assert.equal(dl.suggestedFilename(), "christmas-natin-photobooth.jpg");
    const saved = await sharp(await dl.path()).metadata();
    assert.equal(saved.format, "jpeg");
    assert.deepEqual([saved.width, saved.height], [strip.w, strip.h], "the saved picture is the whole framed strip");
    // Retake.
    await page.click("#again-btn");
    await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
    assert.equal(await page.locator("#strip-print.show").count(), 0, "strip put away for the retake");
    await page.click("#shutter-btn");
    await stripDone(page);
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
    await checkFrame(page, "#invite-print", "the pictures show in the opened frame, not a black box");
    const framed = await page.evaluate(() => document.querySelector("#invite-print .blank-window img").getBoundingClientRect().toJSON());
    assert.ok(framed.width > 100 && framed.height > 60, "pictures fill the opened frame");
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
    return [...document.querySelectorAll(".ornament:not([hidden])")].map((o) => {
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
      return { slot: o.dataset.slot ?? "frame", hook, cover: hit / n, card: card.toJSON() };
    });
  });
  for (const o of res) {
    assert.ok(o.hook, `${label}: picture ${o.slot} is not tied to a branch`);
    assert.ok(o.cover >= 0.75, `${label}: picture ${o.slot} hangs off the tree (${Math.round(o.cover * 100)}% over it)`);
  }
  // No card covers another (the picture frame included, once it hangs).
  for (let i = 0; i < res.length; i++)
    for (let j = i + 1; j < res.length; j++) {
      const a = res[i].card;
      const b = res[j].card;
      const hit = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      assert.ok(!hit, `${label}: picture ${res[i].slot} covers picture ${res[j].slot}`);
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
    await page.setInputFiles("#booth-file", ["01.jpg", "02.jpg", "10.jpg"].map((f) => path.join(photos, f)));
    await stripDone(page);
    assert.equal((await state(page)).photos, 3);
    assert.equal(await page.locator("#invite-ornament .blank-window img").count(), 3);
    // Kept in this browser only: a reload still shows it in the frame.
    await page.reload();
    await page.waitForFunction(() => window.__xmas);
    assert.equal(await page.locator("#invite-ornament .blank-window img").count(), 3, "pictures are still there after reload");
    assert.deepEqual(errors, []);
    await context.close();
  });
});

/** From the start to the photo booth (reduced motion keeps it quick). */
async function toBooth(page) {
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
}

/** Two cameras: a phone (front/back by facingMode) or a computer with a webcam and a digicam (by deviceId). */
async function fakeTwoCameras(page, mode) {
  await page.addInitScript((mode) => {
    const md = navigator.mediaDevices;
    const real = md.getUserMedia.bind(md);
    const realEnum = md.enumerateDevices.bind(md);
    md.enumerateDevices = async () => [
      ...(await realEnum()).filter((d) => d.kind !== "videoinput"),
      { kind: "videoinput", deviceId: "webcam", label: "", groupId: "a" },
      { kind: "videoinput", deviceId: "digicam", label: "", groupId: "b" },
    ];
    md.getUserMedia = async (c) => {
      const s = await real({ video: true });
      const tr = s.getVideoTracks()[0];
      const orig = tr.getSettings.bind(tr);
      const v = (c && c.video) || {};
      tr.getSettings = () =>
        mode === "phone"
          ? { ...orig(), facingMode: v.facingMode || "user" }
          : { ...orig(), deviceId: (v.deviceId && v.deviceId.exact) || "webcam", facingMode: undefined };
      return s;
    };
  }, mode);
}

describe("photo booth extras", () => {
  test("upload photos (from a digicam) while the camera is on", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
    await toBooth(page);
    await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
    assert.equal((await page.locator("#upload-btn").textContent()).trim(), TEMPLATE.pose.upload);
    assert.equal(await page.locator("#upload-btn").isVisible(), true);
    assert.equal(await page.locator("#switch-cam-btn").isVisible(), false, "only one camera: no switch button");
    const s = await state(page);
    assert.equal(s.mirror, true, "the usual camera is mirrored like a selfie");
    await checkLayout(page, "booth with upload");
    const photos = (await buildFixtures()).photos;
    await page.setInputFiles("#booth-file", ["04.webp", "10.jpg"].map((f) => path.join(photos, f)));
    await stripDone(page);
    assert.equal((await state(page)).photos, 2, "two pictures make a two-picture strip");
    assert.equal(await page.evaluate(() => document.querySelector("#booth-video").srcObject), null, "camera turned off");
    const size = await page.evaluate(() => [document.querySelector("#booth-shot").naturalWidth, document.querySelector("#booth-shot").naturalHeight]);
    assert.ok(size[1] / size[0] > 1.5 && size[1] / size[0] < 2.4, "shorter strip for two pictures");
    assert.equal(await page.locator("#upload-btn").isVisible(), false, "upload hides once the strip is out");
    assert.deepEqual(errors, []);
    await context.close();
  });

  for (const mode of ["phone", "computer"]) {
    test(`switch camera on a ${mode}`, async () => {
      const { page, context, errors } = await openPage(browser, photosSrv.url, { reducedMotion: "reduce" });
      await fakeTwoCameras(page, mode);
      await page.reload();
      await page.waitForFunction(() => window.__xmas && document.fonts.status === "loaded");
      await toBooth(page);
      await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
      assert.equal(await page.locator("#switch-cam-btn").isVisible(), true);
      assert.equal((await state(page)).mirror, true, "front camera / webcam: mirrored");
      await checkLayout(page, `${mode} booth with switch`);
      await page.click("#switch-cam-btn");
      await page.waitForFunction(() => window.__xmas.state.booth === "live" && window.__xmas.state.mirror === false, null, { timeout: 15000 });
      assert.equal(await page.evaluate(() => document.querySelector("#booth-video").classList.contains("mirror")), false, "back camera / digicam: not mirrored");
      await page.click("#switch-cam-btn");
      await page.waitForFunction(() => window.__xmas.state.booth === "live" && window.__xmas.state.mirror === true, null, { timeout: 15000 });
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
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
      await page.waitForTimeout(1000); // the pictures glide over to make room
      await checkHanging(page, `${tag} tree with the frame`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-tree-frame.png`) });
      await tap(page, "#invite-ornament");
      await idle(page);
      await checkLayout(page, `${tag} invite`);
      await page.click("#pose-btn");
      await sceneIs(page, "pose");
      await page.waitForFunction(() => window.__xmas.state.booth === "live", null, { timeout: 15000 });
      await checkLayout(page, `${tag} pose`);
      await page.screenshot({ path: path.join(SHOTS, `layout-${tag}-pose.png`) });
      await page.click("#shutter-btn");
      await stripDone(page);
      await checkLayout(page, `${tag} pose shot`);
      await checkStrip(page, tag);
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

describe("slow phones", () => {
  // How much of a canvas is painted; the canvases are drawn by a worker, so look at the screen's copy.
  const painted = (page, selector) =>
    page.evaluate((sel) => {
      const src = document.querySelector(sel);
      const c = document.createElement("canvas");
      c.width = c.height = 120;
      const g = c.getContext("2d");
      g.drawImage(src, 0, 0, 120, 120);
      return g.getImageData(0, 0, 120, 120).data.filter((v, i) => i % 4 === 3 && v > 8).length;
    }, selector);

  test("a small phone gets the light version, with its snow, and the whole way to the tree", async () => {
    const { page, context, errors } = await openPage(browser, `${photosSrv.url}?lite=1`);
    assert.equal((await state(page)).lite, true);
    await page.waitForTimeout(1200);
    assert.ok((await painted(page, "#snow")) > 20, "it snows");
    assert.ok((await painted(page, ".globe-snow")) > 20, "it snows in the globe");
    const box = await page.locator("#snow").boundingBox();
    assert.equal(Math.round(box.width), await page.evaluate(() => innerWidth), "the snow covers the screen, no more");
    await toTree(page);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("without a worker the page draws the snow itself", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url, { init: () => delete window.OffscreenCanvas });
    await page.waitForTimeout(1200);
    assert.ok((await painted(page, "#snow")) > 20);
    assert.ok((await painted(page, ".globe-snow")) > 20);
    await toTree(page);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test("scenes that aren't showing hold still", async () => {
    const { page, context, errors } = await openPage(browser, photosSrv.url);
    await toTree(page);
    const moving = await page.evaluate(
      () =>
        document.getAnimations().filter((a) => {
          const el = a.effect.target;
          const scene = el.closest(".scene");
          return a.playState === "running" && scene && scene.id !== "scene-tree";
        }).length
    );
    assert.equal(moving, 0);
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
