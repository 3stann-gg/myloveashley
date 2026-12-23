// Builds the local preview folder.
//
//   npm run build                → photos-private/  ➜  preview/
//   node scripts/build.mjs --photos <dir> --captions <file> --content <file> --out <dir>
//
// • Collects numbered photos (01.jpg, 02.png, 03.webp …) in numeric order.
// • Writes optimized COPIES: auto-rotated, metadata stripped, resized for phones.
//   The originals are only read, never modified.
// • Never crops the full-size image (faces stay intact); only the small
//   ornament thumbnail is gently cropped, with a face/salience-aware crop.

import { promises as fs, existsSync } from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const TEMPLATES = path.join(ROOT, "templates");

export const DEFAULTS = {
  photos: path.join(ROOT, "photos-private"),
  captions: path.join(ROOT, "photos-private", "captions.json"),
  content: path.join(ROOT, "photos-private", "content.js"),
  out: path.join(ROOT, "preview"),
};

export const PHOTO_PATTERN = /^(\d{1,3})\.(jpe?g|png|webp)$/i;
const FULL_MAX = 1600; // long edge of the full-size view
const THUMB_W = 360; // ornament thumbnail width
const ASPECT_MIN = 3 / 4; // ornament window: portrait at most 3:4 …
const ASPECT_MAX = 4 / 3; // … landscape at most 4:3

class BuildError extends Error {}

function parseArgs(argv) {
  const opts = { ...DEFAULTS, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (!v) throw new BuildError(`Missing value after ${a}`);
      return path.resolve(v);
    };
    if (a === "--photos") opts.photos = next();
    else if (a === "--captions") opts.captions = next();
    else if (a === "--content") opts.content = next();
    else if (a === "--out") opts.out = next();
    else if (a === "--quiet") opts.quiet = true;
    else throw new BuildError(`Unknown option: ${a}`);
  }
  return opts;
}

/** Only ever wipe folders we generate ourselves. */
function assertSafeOut(out) {
  const rel = path.relative(ROOT, out);
  const ok =
    rel === "preview" ||
    rel.startsWith("test-output" + path.sep) ||
    rel === "test-output";
  if (!ok || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new BuildError(
      `Refusing to write to ${out}. Output must be preview/ or inside test-output/.`
    );
  }
}

export async function collectPhotos(dir) {
  if (!existsSync(dir)) return { photos: [], skipped: [] };
  const names = await fs.readdir(dir);
  const byNumber = new Map();
  const skipped = [];
  for (const name of names) {
    const m = PHOTO_PATTERN.exec(name);
    if (!m) {
      if (/\.(jpe?g|png|webp|heic|heif|gif)$/i.test(name)) skipped.push(name);
      continue;
    }
    const n = parseInt(m[1], 10);
    if (byNumber.has(n)) {
      skipped.push(name);
      continue;
    }
    byNumber.set(n, name);
  }
  const photos = [...byNumber.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([number, name]) => ({ number, name, file: path.join(dir, name) }));
  return { photos, skipped };
}

function stripBom(s) {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

async function loadCaptions(file) {
  if (!existsSync(file)) return {};
  const raw = stripBom(await fs.readFile(file, "utf8"));
  if (!raw.trim()) return {};
  try {
    const data = JSON.parse(raw);
    if (typeof data !== "object" || Array.isArray(data) || !data) {
      throw new Error("Dapat ay { … } ang laman.");
    }
    return data;
  } catch (e) {
    throw new BuildError(
      `May mali sa captions file (${path.relative(ROOT, file)}):\n  ${e.message}\n` +
        `  Tip: bawat caption at note ay dapat nasa "double quotes", at may comma (,) sa pagitan ng mga picture.`
    );
  }
}

/** Look up a caption entry by exact filename, then by number ("01", "1", "01.png"…). */
export function captionFor(captions, name, number) {
  if (captions[name]) return captions[name];
  for (const [key, value] of Object.entries(captions)) {
    const m = /^(\d{1,3})(\.\w+)?$/.exec(key.trim());
    if (m && parseInt(m[1], 10) === number) return value;
  }
  return {};
}

async function loadContent(file) {
  const templateUrl = pathToFileURL(path.join(TEMPLATES, "content.example.js")).href;
  const template = (await import(templateUrl)).default;
  if (!existsSync(file)) return { content: template, usedTemplate: true };
  try {
    const mod = await import(pathToFileURL(file).href + `?v=${Date.now()}`);
    return { content: deepMerge(template, mod.default || {}), usedTemplate: false };
  } catch (e) {
    throw new BuildError(
      `May mali sa content file (${path.relative(ROOT, file)}):\n  ${e.message}\n` +
        "  Tip: tingnan kung may nawalang quote (\"), backtick (`), o comma (,)."
    );
  }
}

function deepMerge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object") {
      out[k] = deepMerge(base[k], v);
    } else if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
}

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(a, b);
    else await fs.copyFile(a, b);
  }
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Optional background song, chosen by the owner: photos-private/song.mp3
// (or .m4a / .ogg / .wav). Copied under a generic name, tags removed.
export const SONG_PATTERN = /^song\.(mp3|m4a|ogg|wav)$/i;

export async function findSong(dir) {
  if (!existsSync(dir)) return null;
  const name = (await fs.readdir(dir)).find((n) => SONG_PATTERN.test(n));
  return name ? path.join(dir, name) : null;
}

/** Removes ID3v2 (front) and ID3v1 (last 128 bytes) tags from an MP3. */
export function stripMp3Tags(buf) {
  let start = 0;
  // Several ID3v2 tags can follow one another.
  while (buf.length - start > 10 && buf.toString("latin1", start, start + 3) === "ID3") {
    const size = ((buf[start + 6] & 0x7f) << 21) | ((buf[start + 7] & 0x7f) << 14) | ((buf[start + 8] & 0x7f) << 7) | (buf[start + 9] & 0x7f);
    const footer = buf[start + 5] & 0x10 ? 10 : 0;
    start += 10 + size + footer;
  }
  let end = buf.length;
  if (end - start >= 128 && buf.toString("latin1", end - 128, end - 125) === "TAG") end -= 128;
  return buf.subarray(Math.min(start, end), end);
}

async function copySong(file, outDir) {
  const ext = path.extname(file).toLowerCase();
  let data = await fs.readFile(file);
  if (ext === ".mp3") data = stripMp3Tags(data);
  await fs.mkdir(path.join(outDir, "music"), { recursive: true });
  const rel = `music/song${ext}`;
  await fs.writeFile(path.join(outDir, rel), data);
  return rel;
}

/** Writes optimized copies. Returns manifest info for one photo. */
export async function optimizePhoto(input, outDir, id) {
  const base = sharp(input, { failOn: "none" });
  // .rotate() with no argument applies the EXIF orientation, then the
  // orientation tag is dropped. sharp writes no metadata unless asked, so
  // EXIF / GPS / XMP / IPTC never reach the copies.
  const full = await base
    .clone()
    .rotate()
    .resize({ width: FULL_MAX, height: FULL_MAX, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#fbf5e6" })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  const { width, height } = full.info;
  const aspect = width / height;
  const thumbAspect = clamp(aspect, ASPECT_MIN, ASPECT_MAX);
  const thumbH = Math.round(THUMB_W / thumbAspect);
  const thumb = await base
    .clone()
    .rotate()
    .resize(THUMB_W, thumbH, { fit: "cover", position: sharp.strategy.attention })
    .flatten({ background: "#fbf5e6" })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  const fullName = `photo-${id}.jpg`;
  const thumbName = `photo-${id}-thumb.jpg`;
  await fs.writeFile(path.join(outDir, fullName), full.data);
  await fs.writeFile(path.join(outDir, thumbName), thumb.data);
  return {
    full: `photos/${fullName}`,
    thumb: `photos/${thumbName}`,
    width,
    height,
    thumbAspect: +(THUMB_W / thumbH).toFixed(4),
  };
}

/**
 * Gives this build a version (a hash of everything in it) so phones never mix old and new files:
 * the page, styles, data and scripts are loaded as `…?v=<version>`, and version.json lets an
 * old copy of the page notice that a newer one is live.
 */
async function stampVersion(outDir) {
  const hash = crypto.createHash("sha256");
  const walk = async (dir) => {
    for (const e of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else hash.update(path.relative(outDir, p)).update(await fs.readFile(p));
    }
  };
  await walk(outDir);
  const v = hash.digest("hex").slice(0, 10);

  const indexFile = path.join(outDir, "index.html");
  const html = (await fs.readFile(indexFile, "utf8"))
    .replace("%BUILD_VERSION%", v)
    .replace('href="css/styles.css"', `href="css/styles.css?v=${v}"`)
    .replace('src="data.js"', `src="data.js?v=${v}"`)
    .replace('src="js/main.js"', `src="js/main.js?v=${v}"`);
  await fs.writeFile(indexFile, html);
  const jsDir = path.join(outDir, "js");
  for (const f of await fs.readdir(jsDir)) {
    if (!f.endsWith(".js")) continue;
    const file = path.join(jsDir, f);
    const src = await fs.readFile(file, "utf8");
    await fs.writeFile(file, src.replace(/(from\s+["'])(\.\/[\w-]+\.js)(["'])/g, `$1$2?v=${v}$3`));
  }
  await fs.writeFile(path.join(outDir, "version.json"), JSON.stringify({ v }) + "\n");
  return v;
}

export async function build(options = {}) {
  const opts = { ...DEFAULTS, quiet: false, ...options };
  const log = opts.quiet ? () => {} : (...a) => console.log(...a);
  assertSafeOut(opts.out);

  // First run: give the user editable private copies of the templates.
  if (opts.photos === DEFAULTS.photos) {
    await fs.mkdir(opts.photos, { recursive: true });
    if (!existsSync(opts.content)) {
      await fs.copyFile(path.join(TEMPLATES, "content.example.js"), opts.content);
      log(`  • Gumawa ng ${path.relative(ROOT, opts.content)} mula sa template.`);
    }
    if (!existsSync(opts.captions)) {
      await fs.copyFile(path.join(TEMPLATES, "captions.example.json"), opts.captions);
      log(`  • Gumawa ng ${path.relative(ROOT, opts.captions)} mula sa template.`);
    }
  }

  const { content, usedTemplate } = await loadContent(opts.content);
  const captions = await loadCaptions(opts.captions);
  const { photos, skipped } = await collectPhotos(opts.photos);

  await fs.rm(opts.out, { recursive: true, force: true });
  await copyDir(SRC, opts.out);
  const photoOut = path.join(opts.out, "photos");
  await fs.mkdir(photoOut, { recursive: true });

  const manifest = [];
  for (const p of photos) {
    const id = String(p.number).padStart(2, "0");
    try {
      const info = await optimizePhoto(p.file, photoOut, id);
      const c = captionFor(captions, p.name, p.number);
      manifest.push({
        id,
        source: p.name,
        caption: String(c.caption ?? "").trim(),
        note: String(c.note ?? "").trim(),
        ...info,
      });
      log(`  ✓ ${p.name}  →  ${info.width}×${info.height}`);
    } catch (e) {
      log(`  ✗ ${p.name} — hindi mabasa (${e.message}). Nilaktawan.`);
      skipped.push(p.name);
    }
  }

  // Captions for the illustrated stand-in memories (used only with no photos).
  const memories = [1, 2, 3].map((n) => {
    const c = captionFor(captions, `0${n}.jpg`, n);
    return { caption: String(c.caption ?? "").trim(), note: String(c.note ?? "").trim() };
  });

  const songFile = await findSong(opts.photos);
  const song = songFile ? await copySong(songFile, opts.out) : null;

  const data = {
    content,
    photos: manifest.map(({ source, ...rest }) => rest), // never expose original filenames
    memories,
    song,
    builtAt: new Date().toISOString(),
  };
  const js = `window.XMAS_DATA = ${JSON.stringify(data).replace(/</g, "\\u003c")};\n`;
  await fs.writeFile(path.join(opts.out, "data.js"), js);

  const indexFile = path.join(opts.out, "index.html");
  const html = await fs.readFile(indexFile, "utf8");
  const title = String(content.pageTitle || "A little Christmas ♡")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;");
  await fs.writeFile(indexFile, html.replace("%PAGE_TITLE%", title));
  const version = await stampVersion(opts.out);

  log("");
  if (manifest.length === 0) {
    log("  Wala pang picture — gagamitin muna ang tatlong illustrated bear memories.");
  } else {
    log(`  ${manifest.length} picture(s) ang nasa puno.`);
  }
  if (skipped.length) {
    log(
      `  Nilaktawan: ${skipped.join(", ")}\n` +
        "  (Pangalanan bilang 01.jpg, 02.jpg, … — JPG, PNG o WebP lang.)"
    );
  }
  log(song ? "  ♫ May kanta: tutugtog habang nag-e-explore siya." : "  ♫ Walang song file — music box ang tutugtog.");
  if (usedTemplate) log("  Note: generic template ang ginamit na text (walang photos-private/content.js).");
  log(`  Preview folder: ${path.relative(ROOT, opts.out) || opts.out}`);
  return { manifest, skipped, usedTemplate, song, version, out: opts.out };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    console.log("🎄 Building preview…");
    await build(parseArgs(process.argv.slice(2)));
  } catch (e) {
    if (e instanceof BuildError) {
      console.error("\n✗ " + e.message + "\n");
      process.exit(1);
    }
    throw e;
  }
}
