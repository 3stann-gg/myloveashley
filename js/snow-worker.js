// Runs the snow engines off the main thread. See snow-host.js for the page side.
import { Sky, GlobeSnow } from "./snow.js?v=fb20b6b6e0";

const KINDS = { sky: Sky, globe: GlobeSnow };
const engines = {};

self.onmessage = ({ data }) => {
  if (data.canvas) engines[data.id] = new KINDS[data.id](data.canvas, data.opts);
  else engines[data.id]?.[data.op](...data.args);
};

// Only offer to take over when this browser can really draw from here.
try {
  if (typeof requestAnimationFrame === "function" && new OffscreenCanvas(1, 1).getContext("2d")) self.postMessage("ready");
} catch {
  /* the page draws the snow itself */
}
