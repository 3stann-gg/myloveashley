// Shared helpers for the tests. Fixtures are synthetic images — never real photos.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { build } from "../scripts/build.mjs";
import { startServer } from "../scripts/serve.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = path.join(ROOT, "test-output");
export const MARKER = "PRIVATE-METADATA-MARKER-7731";

function label(text, w, h, bg) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="${bg}"/>
    <circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 4}" fill="#fff" opacity=".85"/>
    <text x="50%" y="54%" font-size="${Math.min(w, h) / 6}" text-anchor="middle" font-family="sans-serif" fill="#222">${text}</text>
    <rect x="0" y="0" width="${w}" height="${Math.max(6, h / 40)}" fill="#f00"/>
  </svg>`);
}

/** A quiet 440 Hz tone as a 16-bit mono WAV: a stand-in song for the tests. */
export function toneWav(seconds, rate = 8000) {
  const n = Math.round(seconds * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0, "latin1");
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVEfmt ", 8, "latin1");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "latin1");
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 800), 44 + i * 2);
  return buf;
}

/**
 * Fixture set:
 *   01.jpg  landscape, with EXIF text we must strip
 *   02.jpg  stored landscape + EXIF orientation 6  →  must display as portrait
 *   3.png   square with transparency (number without zero padding)
 *   04.webp very wide panorama
 *   10.jpg  numeric order check (comes after 04, not after 01)
 *   IMG_0001.jpg, notes.txt → skipped
 *   song.wav  a short quiet tone standing in for her song
 */
export async function makeFixtures(dir) {
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  await sharp(label("1", 1200, 800, "#3a6ea5"))
    .jpeg()
    .withExif({ IFD0: { Artist: MARKER, Copyright: MARKER } })
    .toFile(path.join(dir, "01.jpg"));
  // Red bar marks the stored top edge; with orientation 6 it ends up on the right.
  await sharp(label("2", 900, 600, "#7a3aa5")).jpeg().withMetadata({ orientation: 6 }).toFile(path.join(dir, "02.jpg"));
  await sharp({ create: { width: 700, height: 700, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: label("3", 500, 500, "#2f8f5b"), left: 100, top: 100 }])
    .png()
    .toFile(path.join(dir, "3.png"));
  await sharp(label("4", 1800, 520, "#a5703a")).webp().toFile(path.join(dir, "04.webp"));
  await sharp(label("10", 800, 1000, "#a53a55")).jpeg().toFile(path.join(dir, "10.jpg"));
  await sharp(label("x", 300, 300, "#555")).jpeg().toFile(path.join(dir, "IMG_0001.jpg"));
  await fs.writeFile(path.join(dir, "notes.txt"), "not a photo");
  await fs.writeFile(path.join(dir, "song.wav"), toneWav(2));
  await fs.writeFile(
    path.join(dir, "captions.json"),
    JSON.stringify(
      {
        "01.jpg": { caption: "Caption one.", note: "Note one." },
        "3": { caption: "Caption three.", note: "Note three." },
        "04.webp": { caption: "Wide one." },
      },
      null,
      2
    )
  );
  return dir;
}

/** Generic content with a long letter, so scrolling can be tested. */
async function makeFixtureContent() {
  const file = path.join(OUT, "fixture-content.mjs");
  const template = pathToFileURL(path.join(ROOT, "templates", "content.example.js")).href;
  const para = "Isang mahabang paragraph para sa test, may mga kuwit, at mga tuldok. Ito ay para makita kung gumagana ang pag-scroll, at kung hindi hinihila pababa ang sulat.";
  const letter = ["Merry Christmas! ♡", ...Array.from({ length: 9 }, () => para), "P.S. Isang maliit na P.S. dito. ♡"].join("\n\n");
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(file, `import t from ${JSON.stringify(template)};\nexport default { ...t, letter: ${JSON.stringify(letter)} };\n`);
  return file;
}

let builtOnce = null;
/** Builds the fixture preview and an empty (no-photo) preview once per process. */
export async function buildFixtures() {
  if (builtOnce) return builtOnce;
  builtOnce = (async () => {
    const photos = await makeFixtures(path.join(OUT, "fixture-photos"));
    const content = await makeFixtureContent();
    const withPhotos = await build({
      photos,
      captions: path.join(photos, "captions.json"),
      content,
      out: path.join(OUT, "build-photos"),
      quiet: true,
    });
    const empty = path.join(OUT, "fixture-empty");
    await fs.rm(empty, { recursive: true, force: true });
    await fs.mkdir(empty, { recursive: true });
    const noPhotos = await build({
      photos: empty,
      captions: path.join(empty, "captions.json"),
      content,
      out: path.join(OUT, "build-empty"),
      quiet: true,
    });
    return { photos, withPhotos, noPhotos };
  })();
  return builtOnce;
}

export async function launch() {
  // Chrome's built-in fake camera, auto-allowed, so the photo booth can be tested.
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  });
  return browser;
}

export async function serve(dir) {
  const { server, port } = await startServer({ root: dir, port: 0 });
  return { server, url: `http://127.0.0.1:${port}/` };
}

/** Opens a page and records console errors. */
export async function openPage(browser, url, { width = 390, height = 844, reducedMotion = "no-preference", mobile = true, init = null } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion,
  });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForFunction(() => window.__xmas && document.fonts.status === "loaded");
  return { page, context, errors };
}

export const state = (page) => page.evaluate(() => window.__xmas.state);
export const idle = (page, timeout = 15000) =>
  page.waitForFunction(() => {
    const s = window.__xmas.state;
    return !s.busy && !s.animating;
  }, null, { timeout });
export const sceneIs = (page, name, timeout = 15000) =>
  page.waitForFunction((n) => window.__xmas.state.scene === n && !window.__xmas.state.busy, name, { timeout });

/** Tap helper: swaying ornaments are never "stable", so force the click. */
export const tap = (page, selector) => page.click(selector, { force: true });

/** All visible, enabled buttons in the active layer with their boxes. */
export function visibleButtons(page) {
  return page.evaluate(() => {
    const out = [];
    for (const b of document.querySelectorAll("button")) {
      if (b.closest("[inert]") || b.closest("[hidden]") || b.hidden) continue;
      const cs = getComputedStyle(b);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      let el = b;
      let op = 1;
      while (el && el !== document.body) {
        op *= parseFloat(getComputedStyle(el).opacity);
        el = el.parentElement;
      }
      if (op < 0.05) continue;
      const r = b.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      out.push({ id: b.id || b.className, w: r.width, h: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
    return out;
  });
}
