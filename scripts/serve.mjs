// Tiny static server for the prepared preview folder ONLY.
//
//   npm run serve                 → http://localhost:4321 (this computer only)
//   node scripts/serve.mjs --lan  → also reachable from a phone on the same Wi-Fi
//   node scripts/serve.mjs --open → opens the default browser

import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

export function startServer({ root = path.join(ROOT, "preview"), port = 4321, host = "127.0.0.1" } = {}) {
  const base = path.resolve(root);
  const server = http.createServer(async (req, res) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405).end();
        return;
      }
      let rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (rel.endsWith("/")) rel += "index.html";
      const file = path.resolve(base, "." + rel);
      const inside = file === base || file.startsWith(base + path.sep);
      const hidden = rel.split("/").some((s) => s.startsWith("."));
      if (!inside || hidden) {
        res.writeHead(404).end("Not found");
        return;
      }
      const stat = await fs.stat(file).catch(() => null);
      if (!stat || !stat.isFile()) {
        res.writeHead(404).end("Not found");
        return;
      }
      const headers = {
        "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      };
      // Byte ranges: Safari will not play audio without them.
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
      if (m && (m[1] || m[2])) {
        let start = m[1] ? parseInt(m[1], 10) : Math.max(0, stat.size - parseInt(m[2], 10));
        let end = m[1] && m[2] ? Math.min(parseInt(m[2], 10), stat.size - 1) : stat.size - 1;
        if (start > end || start >= stat.size) {
          res.writeHead(416, { "Content-Range": `bytes */${stat.size}` }).end();
          return;
        }
        res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Content-Length": end - start + 1 });
        if (req.method === "HEAD") return res.end();
        const buf = await fs.readFile(file);
        res.end(buf.subarray(start, end + 1));
        return;
      }
      res.writeHead(200, { ...headers, "Content-Length": stat.size });
      if (req.method === "HEAD") return res.end();
      res.end(await fs.readFile(file));
    } catch {
      res.writeHead(500).end();
    }
  });
  return new Promise((resolve, reject) => {
    const tryListen = (p, attemptsLeft) => {
      server.once("error", (err) => {
        if (err.code === "EADDRINUSE" && attemptsLeft > 0) tryListen(p + 1, attemptsLeft - 1);
        else reject(err);
      });
      server.listen(p, host, () => resolve({ server, port: server.address().port }));
    };
    tryListen(port, port === 0 ? 0 : 20);
  });
}

function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => i.address);
}

function openBrowser(url) {
  const cmd =
    process.platform === "win32"
      ? ["cmd", ["/c", "start", "", url]]
      : process.platform === "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  spawn(cmd[0], cmd[1], { stdio: "ignore", detached: true }).unref();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const lan = args.includes("--lan");
  const open = args.includes("--open");
  const root = path.join(ROOT, "preview");
  try {
    await fs.access(path.join(root, "index.html"));
  } catch {
    console.error("✗ Walang preview/ folder pa. I-run muna:  npm run preview");
    process.exit(1);
  }
  const { port } = await startServer({ root, host: lan ? "0.0.0.0" : "127.0.0.1" });
  const url = `http://localhost:${port}/`;
  console.log(`\n🎄 Preview: ${url}`);
  if (lan) {
    for (const ip of lanAddresses()) console.log(`   Sa phone (same Wi-Fi): http://${ip}:${port}/`);
    console.log("   Paalala: kita ito ng kahit sino sa parehong Wi-Fi habang tumatakbo.");
  }
  console.log("   Pindutin ang Ctrl+C para itigil.\n");
  if (open) openBrowser(url);
}
