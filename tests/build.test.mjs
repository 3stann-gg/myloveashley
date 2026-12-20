import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import { promises as fs, existsSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { build, collectPhotos, stripMp3Tags } from "../scripts/build.mjs";
import { ROOT, OUT, MARKER, makeFixtures, buildFixtures } from "./helpers.mjs";

const sha = async (f) => crypto.createHash("sha256").update(await fs.readFile(f)).digest("hex");
const readData = async (dir) => {
  const js = await fs.readFile(path.join(dir, "data.js"), "utf8");
  return JSON.parse(js.replace(/^window\.XMAS_DATA = /, "").replace(/;\s*$/, ""));
};
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });

describe("photo build", () => {
  let fx;
  const before_ = {};
  before(async () => {
    const dir = await makeFixtures(path.join(OUT, "fixture-hash-check"));
    for (const f of await fs.readdir(dir)) before_[f] = await sha(path.join(dir, f));
    fx = await buildFixtures();
  });

  test("collects numbered photos in numeric order and skips the rest", async () => {
    const { photos, skipped } = await collectPhotos(fx.photos);
    assert.deepEqual(photos.map((p) => p.name), ["01.jpg", "02.jpg", "3.png", "04.webp", "10.jpg"]);
    assert.ok(skipped.includes("IMG_0001.jpg"));
    const data = await readData(fx.withPhotos.out);
    assert.deepEqual(data.photos.map((p) => p.id), ["01", "02", "03", "04", "10"]);
  });

  test("respects EXIF rotation and never crops the full-size image", async () => {
    const data = await readData(fx.withPhotos.out);
    const byId = Object.fromEntries(data.photos.map((p) => [p.id, p]));
    assert.ok(byId["02"].height > byId["02"].width, "orientation-6 photo should be portrait");
    const expected = { "01": 1200 / 800, "02": 600 / 900, "03": 1, "04": 1800 / 520, "10": 800 / 1000 };
    for (const [id, ratio] of Object.entries(expected)) {
      const meta = await sharp(path.join(fx.withPhotos.out, byId[id].full)).metadata();
      assert.ok(Math.abs(meta.width / meta.height - ratio) < 0.01, `photo ${id} aspect kept`);
      assert.ok(Math.max(meta.width, meta.height) <= 1600, `photo ${id} resized for phones`);
    }
  });

  test("strips all metadata from the copies", async () => {
    const files = await fs.readdir(path.join(fx.withPhotos.out, "photos"));
    assert.equal(files.length, 10, "full + thumb for 5 photos");
    for (const f of files) {
      const buf = await fs.readFile(path.join(fx.withPhotos.out, "photos", f));
      const meta = await sharp(buf).metadata();
      assert.equal(meta.exif, undefined, `${f} has no EXIF`);
      assert.equal(meta.xmp, undefined, `${f} has no XMP`);
      assert.equal(meta.iptc, undefined, `${f} has no IPTC`);
      assert.ok(!meta.orientation || meta.orientation === 1, `${f} has no rotation tag`);
      assert.ok(!buf.includes(Buffer.from(MARKER)), `${f} leaks no metadata text`);
    }
  });

  test("leaves the original photos untouched", async () => {
    const dir = path.join(OUT, "fixture-hash-check");
    await build({ photos: dir, captions: path.join(dir, "captions.json"), content: path.join(ROOT, "templates", "content.example.js"), out: path.join(OUT, "build-hash"), quiet: true });
    for (const [f, h] of Object.entries(before_)) assert.equal(await sha(path.join(dir, f)), h, `${f} unchanged`);
  });

  test("captions are keyed by filename (or number); missing ones fall back", async () => {
    const data = await readData(fx.withPhotos.out);
    const byId = Object.fromEntries(data.photos.map((p) => [p.id, p]));
    assert.equal(byId["01"].caption, "Caption one.");
    assert.equal(byId["03"].note, "Note three.");
    assert.equal(byId["04"].caption, "Wide one.");
    assert.equal(byId["04"].note, "");
    assert.equal(byId["10"].caption, "");
    assert.ok(!JSON.stringify(data).includes('"source"'), "original filenames are not published");
  });

  test("with no photos the build still works (illustrated memories)", async () => {
    const data = await readData(fx.noPhotos.out);
    assert.equal(data.photos.length, 0);
    assert.equal(data.memories.length, 3);
    assert.ok(existsSync(path.join(fx.noPhotos.out, "index.html")));
    const files = await fs.readdir(path.join(fx.noPhotos.out, "photos"));
    assert.equal(files.length, 0);
  });

  test("the optional song is copied under a generic name; none means the music box", async () => {
    const data = await readData(fx.withPhotos.out);
    assert.equal(data.song, "music/song.wav");
    assert.deepEqual(await fs.readFile(path.join(fx.withPhotos.out, "music", "song.wav")), await fs.readFile(path.join(fx.photos, "song.wav")));
    assert.equal((await readData(fx.noPhotos.out)).song, null);
    assert.ok(!existsSync(path.join(fx.noPhotos.out, "music")));
  });

  test("MP3 tags (title, artist, artwork…) are stripped from the copy", async () => {
    const audio = Buffer.from([0xff, 0xfb, 0x90, 0x64, 1, 2, 3, 4, 5, 6, 7, 8]);
    const tagBody = Buffer.alloc(40, 0);
    tagBody.write("TIT2" + MARKER, 0, "latin1");
    const id3 = Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, tagBody.length]), tagBody]);
    const v1 = Buffer.alloc(128, 0);
    v1.write("TAG" + MARKER, 0, "latin1");
    assert.deepEqual(stripMp3Tags(Buffer.concat([id3, audio, v1])), audio);
    assert.deepEqual(stripMp3Tags(audio), audio, "untagged file unchanged");

    const dir = path.join(OUT, "fixture-mp3");
    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
    const original = Buffer.concat([id3, audio, v1]);
    await fs.writeFile(path.join(dir, "song.mp3"), original);
    const out = path.join(OUT, "build-mp3");
    await build({ photos: dir, captions: path.join(dir, "captions.json"), content: path.join(ROOT, "templates", "content.example.js"), out, quiet: true });
    const copy = await fs.readFile(path.join(out, "music", "song.mp3"));
    assert.ok(!copy.includes(Buffer.from(MARKER)), "no tag text in the published copy");
    assert.deepEqual(await fs.readFile(path.join(dir, "song.mp3")), original, "original left untouched");
  });

  test("refuses to write outside preview/ or test-output/", async () => {
    await assert.rejects(() => build({ out: path.join(ROOT, "src"), quiet: true }), /Refusing/);
    await assert.rejects(() => build({ out: path.join(ROOT, "..", "elsewhere"), quiet: true }), /Refusing/);
  });

  test("the built page bundles everything locally (no external URLs)", async () => {
    const html = await fs.readFile(path.join(fx.withPhotos.out, "index.html"), "utf8");
    const css = await fs.readFile(path.join(fx.withPhotos.out, "css", "styles.css"), "utf8");
    for (const src of [html, css]) assert.ok(!/(src|href)=["']https?:\/\//.test(src) && !/url\(["']?https?:/.test(src));
    assert.ok(html.includes('name="robots" content="noindex'));
  });
});

describe("privacy", () => {
  test("private folders are ignored by Git", () => {
    for (const p of ["photos-private/01.jpg", "photos-private/captions.json", "photos-private/content.js", "photos-private/song.mp3", "preview/index.html", "preview/music/song.mp3", "preview/photos/photo-01.jpg", "test-output/x.png", "screenshots/a.png"]) {
      assert.doesNotThrow(() => git("check-ignore", "-q", p), `${p} should be ignored`);
    }
  });

  test("no personal media or private output is tracked or staged", () => {
    const listed = git("ls-files", "--cached", "--others", "--exclude-standard").split("\n").filter(Boolean);
    const bad = listed.filter(
      (f) => /^(photos-private|preview|test-output|screenshots)\//.test(f) || /\.(jpe?g|png|webp|heic|gif|mp3|m4a|ogg|wav)$/i.test(f)
    );
    assert.deepEqual(bad, []);
  });

  test("personalized copy appears only in the ignored private folder", async () => {
    const file = path.join(ROOT, "photos-private", "content.js");
    if (!existsSync(file)) return; // nothing personal yet
    const mine = (await import(pathToFileURL(file).href)).default;
    const phrases = [mine.globe?.title, mine.wish?.third, ...String(mine.letter || "").split(/[.!?\n]/)]
      .map((s) => String(s || "").trim())
      .filter((s) => s.length >= 14);
    const tracked = git("ls-files", "--cached", "--others", "--exclude-standard").split("\n").filter(Boolean);
    for (const f of tracked) {
      if (/\.(woff2|png|jpe?g|webp)$/i.test(f)) continue;
      const txt = await fs.readFile(path.join(ROOT, f), "utf8").catch(() => "");
      for (const p of phrases) {
        const generic = ["Merry Christmas! ♡"].includes(p);
        if (!generic) assert.ok(!txt.includes(p), `${f} contains personal text: "${p.slice(0, 30)}…"`);
      }
    }
  });
});
