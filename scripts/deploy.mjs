// Publishes the built site to the `gh-pages` branch of this repository.
//
//   npm run deploy
//
// • Builds preview/ first (optimized, metadata-free copies only).
// • Pushes ONLY the contents of preview/ to gh-pages, as a single fresh commit
//   that replaces the previous one, so old versions do not pile up there.
// • The original photos in photos-private/ are never read into Git.
// • master (the code) is not touched.

import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build, DEFAULTS } from "./build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();

const remote = git(ROOT, "remote", "get-url", "origin");
console.log("🎄 Building…");
const { manifest, song } = await build({ ...DEFAULTS, quiet: true });
console.log(`  ${manifest.length} picture(s)${song ? " + song" : ""}`);

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "xmas-deploy-"));
try {
  await fs.cp(DEFAULTS.out, tmp, { recursive: true });
  await fs.writeFile(path.join(tmp, ".nojekyll"), ""); // serve files as they are
  git(tmp, "init", "-q", "-b", "gh-pages");
  git(tmp, "add", "-A");
  git(tmp, "-c", "user.name=deploy", "-c", "user.email=deploy@localhost", "commit", "-q", "-m", "Publish site");
  console.log("  Pushing to gh-pages…");
  git(tmp, "push", "-q", "--force", remote, "gh-pages");
  console.log("✓ Published. GitHub Pages updates in a minute or two.");
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}
