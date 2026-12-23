// Page side of the snow: hands the canvases to a worker when the browser can do
// that, otherwise runs the same engines here. Calls made before that is settled
// are kept and played back, so callers never have to wait.
import { Sky, GlobeSnow } from "./snow.js?v=fb20b6b6e0";

const OPS = {
  sky: ["size", "start", "stop", "setLite", "scene", "rush", "firework"],
  globe: ["size", "start", "stop", "setLite", "shake"],
};

export function createSnow(canvases, opts) {
  let send = null;
  const waiting = [];
  const call = (id, op, args) => (send ? send(id, op, args) : waiting.push([id, op, args]));
  const settle = (fn) => {
    if (send) return;
    send = fn;
    for (const w of waiting.splice(0)) fn(...w);
  };

  const here = () => {
    if (send) return;
    const engines = { sky: new Sky(canvases.sky, opts), globe: new GlobeSnow(canvases.globe, opts) };
    settle((id, op, args) => engines[id][op](...args));
  };

  const canMove = "Worker" in window && "OffscreenCanvas" in window && !!canvases.sky.transferControlToOffscreen;
  if (!canMove) here();
  else {
    try {
      // Same ?v= as this file, so an update never mixes old and new scripts.
      const url = new URL("./snow-worker.js", import.meta.url);
      url.search = new URL(import.meta.url).search;
      const worker = new Worker(url, { type: "module" });
      const giveUp = () => {
        if (send) return;
        worker.terminate();
        here();
      };
      const timer = setTimeout(giveUp, 6000);
      worker.onerror = giveUp;
      worker.onmessage = () => {
        if (send) return;
        clearTimeout(timer);
        for (const id of Object.keys(canvases)) {
          const canvas = canvases[id].transferControlToOffscreen();
          worker.postMessage({ id, canvas, opts }, [canvas]);
        }
        settle((id, op, args) => worker.postMessage({ id, op, args }));
      };
    } catch {
      here();
    }
  }

  const proxy = (id) => Object.fromEntries(OPS[id].map((op) => [op, (...args) => call(id, op, args)]));
  return { sky: proxy("sky"), globe: proxy("globe") };
}
