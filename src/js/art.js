// Original layered SVG artwork. Every moving part is its own group so it can
// be animated independently (ears, eyes, paws, head, lid, bow, tassels …).
//
// Convention: an animated part is drawn around its own pivot at (0,0) and
// placed by a wrapper:  <g transform="translate(x,y)"><g class="part">…</g></g>
// CSS then rotates/moves `.part` around that pivot (transform-origin: 0 0).

export const C = {
  pine: "#1e4a36",
  pine2: "#2b6347",
  pine3: "#3c7c58",
  pineDark: "#12301f",
  midnight: "#0f1b33",
  cranberry: "#9e1b32",
  cranberryDark: "#6a0f22",
  cranberryLight: "#c8394f",
  honey: "#ffc86b",
  honeyLight: "#ffe6a8",
  ivory: "#fbf5e6",
  ivory2: "#efe2c4",
  brass: "#c9a24a",
  brassDark: "#8a6620",
  brassLight: "#f3da92",
  wood: "#7a4a2a",
  woodDark: "#4b2a14",
  caramel: "#c4874d",
  caramelDark: "#8f5a2b",
  caramelLight: "#ecc893",
  cream: "#f3e3c3",
  creamDark: "#c9ad7d",
  creamLight: "#fffaf0",
  ink: "#3a2418",
  blush: "#f08a8a",
};

export const BEARS = {
  caramel: {
    fur: C.caramel,
    dark: C.caramelDark,
    light: C.caramelLight,
    hi: "#e2a76a",
    shade: "#a86a35",
    muzzleHi: "#f7e1bb",
    lightShade: "#d9ab72",
    innerHi: "#f3d6a6",
  },
  cream: {
    fur: C.cream,
    dark: C.creamDark,
    light: C.creamLight,
    hi: "#fffaf0",
    shade: "#dcc49a",
    muzzleHi: "#ffffff",
    lightShade: "#ead9b8",
    innerHi: "#fff3df",
  },
};

/** Shared gradients, injected once into the page. */
export function sharedDefs() {
  return `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#9a6238"/><stop offset=".55" stop-color="#6e4022"/><stop offset="1" stop-color="#4b2a14"/>
      </linearGradient>
      <linearGradient id="gBrass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f7e3a1"/><stop offset=".45" stop-color="#c9a24a"/><stop offset="1" stop-color="#8a6620"/>
      </linearGradient>
      <linearGradient id="gBrassV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7e3a1"/><stop offset=".5" stop-color="#c9a24a"/><stop offset="1" stop-color="#9a7428"/>
      </linearGradient>
      <linearGradient id="gVelvet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c8394f"/><stop offset=".5" stop-color="#9e1b32"/><stop offset="1" stop-color="#6a0f22"/>
      </linearGradient>
      <linearGradient id="gVelvetV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d0475c"/><stop offset=".6" stop-color="#a11d35"/><stop offset="1" stop-color="#741226"/>
      </linearGradient>
      <linearGradient id="gRibbon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e0566a"/><stop offset=".5" stop-color="#b3243b"/><stop offset="1" stop-color="#7c1428"/>
      </linearGradient>
      <radialGradient id="gGlobe" cx=".42" cy=".34" r=".75">
        <stop offset="0" stop-color="#2d4a7a"/><stop offset=".6" stop-color="#16274a"/><stop offset="1" stop-color="#0b1529"/>
      </radialGradient>
      <radialGradient id="gGlassEdge" cx=".5" cy=".5" r=".5">
        <stop offset=".82" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#cfe3ff" stop-opacity=".28"/>
      </radialGradient>
      <linearGradient id="gSnow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd9ea"/>
      </linearGradient>
      <linearGradient id="gMound" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#f1f5fc"/><stop offset=".78" stop-color="#d5dff0" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="gSnowCap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f6ff"/><stop offset="1" stop-color="#c5d3ea"/>
      </linearGradient>
      <linearGradient id="gPine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3c7c58"/><stop offset=".55" stop-color="#2b6347"/><stop offset="1" stop-color="#1a4430"/>
      </linearGradient>
      <radialGradient id="gHalo" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ffe6a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc86b" stop-opacity=".45"/><stop offset="1" stop-color="#ffc86b" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="gParol" cx=".5" cy=".45" r=".6">
        <stop offset="0" stop-color="#fff6d6"/><stop offset=".45" stop-color="#ffd77e"/><stop offset="1" stop-color="#f0a33a"/>
      </radialGradient>
      <radialGradient id="gWarm" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff1c4" stop-opacity="1"/><stop offset=".4" stop-color="#ffcf73" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gWindow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffb04a"/>
      </linearGradient>
      ${furGradients()}
      <!-- Felt: tiny fibres, tiled. A pattern (not a filter) so it stays cheap. -->
      <pattern id="pFelt" width="7" height="7" patternUnits="userSpaceOnUse">
        <path d="M.6 1.4 l1.6 .7 M3.6 .5 l.6 1.7 M5.2 3.2 l1.4 -.8 M1.4 4.6 l.4 1.6 M3.8 5.6 l1.7 .4 M2.6 2.9 l1.1 -.9" stroke="#fff" stroke-opacity=".13" stroke-width=".5" stroke-linecap="round"/>
        <path d="M2 .5 l-.9 1.3 M5.6 1.2 l.9 1 M.4 3.2 l1.2 .6 M4.4 4 l-1.3 .9 M6 6 l-.8 -1.3 M.9 6.4 l1.4 -.3" stroke="#3b1f0c" stroke-opacity=".1" stroke-width=".5" stroke-linecap="round"/>
      </pattern>
      <pattern id="pCable" width="7" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0 C 1.2 2.4 2.4 3.4 3.5 5.6 M7 0 C 5.8 2.4 4.6 3.4 3.5 5.6" fill="none" stroke="#5e0b1d" stroke-opacity=".5" stroke-width="1.1"/>
        <path d="M.6 -.4 C 1.6 1.8 2.6 2.8 3.5 4.6 M6.4 -.4 C 5.4 1.8 4.4 2.8 3.5 4.6" fill="none" stroke="#ff9aa8" stroke-opacity=".32" stroke-width=".8"/>
      </pattern>
      <linearGradient id="gTable" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5a2f17"/><stop offset=".25" stop-color="#3e1f0d"/><stop offset="1" stop-color="#160802"/>
      </linearGradient>
      <radialGradient id="gTableLight" cx=".5" cy="0" r=".18" gradientTransform="translate(0 0) scale(1 2.2)">
        <stop offset="0" stop-color="#ffb35c" stop-opacity=".35"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gMahoganyTint" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5a1408" stop-opacity=".35"/><stop offset="1" stop-color="#140402" stop-opacity=".55"/>
      </linearGradient>
      <linearGradient id="gSatin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e45a6e"/><stop offset=".35" stop-color="#b3203a"/><stop offset=".7" stop-color="#7c1026"/><stop offset="1" stop-color="#c33a50"/>
      </linearGradient>
      <radialGradient id="gSmoke" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#e4ebf6" stop-opacity=".9"/><stop offset=".6" stop-color="#e4ebf6" stop-opacity=".35"/><stop offset="1" stop-color="#e4ebf6" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gLog" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#b47a46"/><stop offset=".45" stop-color="#7d4a26"/><stop offset="1" stop-color="#3e1f0c"/>
      </linearGradient>
      <pattern id="pKnit" width="6" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 0 l3 4.2 l3 -4.2" fill="none" stroke="#5e0b1d" stroke-opacity=".35" stroke-width=".9"/>
        <path d="M0 .9 l3 4.2 l3 -4.2" fill="none" stroke="#ff9aa8" stroke-opacity=".22" stroke-width=".6"/>
      </pattern>
      <radialGradient id="gCheek" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#f27f86" stop-opacity=".9"/><stop offset="1" stop-color="#f27f86" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="gNose" cx=".35" cy=".3" r=".75">
        <stop offset="0" stop-color="#7a4b36"/><stop offset=".55" stop-color="#3a2418"/><stop offset="1" stop-color="#1f120b"/>
      </radialGradient>
      <radialGradient id="gEye" cx=".38" cy=".32" r=".7">
        <stop offset="0" stop-color="#5b3a2a"/><stop offset=".6" stop-color="#241510"/><stop offset="1" stop-color="#120a06"/>
      </radialGradient>
      <radialGradient id="gGlobeIn" cx=".5" cy=".28" r=".85">
        <stop offset="0" stop-color="#2c4a66" stop-opacity=".92"/><stop offset=".5" stop-color="#16293f" stop-opacity=".9"/><stop offset=".85" stop-color="#0d1a28" stop-opacity=".9"/><stop offset="1" stop-color="#08121c" stop-opacity=".92"/>
      </radialGradient>
      <radialGradient id="gGlassRim" cx=".5" cy=".5" r=".5">
        <stop offset=".78" stop-color="#06101f" stop-opacity="0"/><stop offset=".94" stop-color="#06101f" stop-opacity=".32"/><stop offset="1" stop-color="#dfeaff" stop-opacity=".42"/>
      </radialGradient>
      <linearGradient id="gSheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="gMoonGlow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff8e4" stop-opacity=".55"/><stop offset=".3" stop-color="#cfe0ff" stop-opacity=".18"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gWoodSide" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3a1f0d"/><stop offset=".22" stop-color="#7d4a26"/><stop offset=".42" stop-color="#a8703f"/><stop offset=".6" stop-color="#83502b"/><stop offset="1" stop-color="#341a0a"/>
      </linearGradient>
      <linearGradient id="gBrassBand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff0b8"/><stop offset=".28" stop-color="#d9b25a"/><stop offset=".55" stop-color="#8a6620"/><stop offset=".78" stop-color="#c9a24a"/><stop offset="1" stop-color="#6f4f16"/>
      </linearGradient>
      <radialGradient id="gBauble" cx=".35" cy=".3" r=".75">
        <stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".18" stop-color="#fff" stop-opacity=".15"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/>
      </radialGradient>
      <radialGradient id="gTreeGlow" cx=".5" cy=".55" r=".5">
        <stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset=".55" stop-color="#ffb04a" stop-opacity=".16"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gPineBack" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#1f4d36"/><stop offset="1" stop-color="#0f2c1d"/>
      </linearGradient>
      <linearGradient id="gPineShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b2416" stop-opacity="0"/><stop offset=".7" stop-color="#0b2416" stop-opacity=".1"/><stop offset="1" stop-color="#0b2416" stop-opacity=".45"/>
      </linearGradient>
      <linearGradient id="gNightSnow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#eef3fb"/><stop offset=".35" stop-color="#c8d5ea"/><stop offset="1" stop-color="#8ea2c4"/>
      </linearGradient>
      <linearGradient id="gHillFar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5d7299"/><stop offset="1" stop-color="#2d4066"/>
      </linearGradient>
      <linearGradient id="gSkirt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#b52a40"/><stop offset="1" stop-color="#6a0f22"/>
      </linearGradient>
    </defs>
  </svg>`;
}

// ─── Bears ──────────────────────────────────────────────────────────────

/** Soft plush shading for each bear colour: lit from the upper left. */
function furGradients() {
  return Object.entries(BEARS)
    .map(
      ([name, k]) => `
      <radialGradient id="gFur-${name}" cx=".36" cy=".3" r=".78">
        <stop offset="0" stop-color="${k.hi}"/><stop offset=".42" stop-color="${k.fur}"/><stop offset=".85" stop-color="${k.shade}"/><stop offset="1" stop-color="${k.dark}"/>
      </radialGradient>
      <radialGradient id="gMuzzle-${name}" cx=".42" cy=".3" r=".8">
        <stop offset="0" stop-color="${k.muzzleHi}"/><stop offset=".7" stop-color="${k.light}"/><stop offset="1" stop-color="${k.lightShade}"/>
      </radialGradient>
      <radialGradient id="gInner-${name}" cx=".5" cy=".6" r=".6">
        <stop offset="0" stop-color="${k.innerHi}"/><stop offset="1" stop-color="${k.lightShade}"/>
      </radialGradient>`
    )
    .join("");
}

/**
 * A plush bear, front view, sitting. Origin = seat (bottom centre).
 * opts: kind 'caramel'|'cream', accessory 'scarf'|'bow'|'none', hat, eyes
 * 'open'|'closed'|'happy', slot (markup drawn between body and arms).
 */
export function bearFront(opts = {}) {
  const kind = opts.kind || "caramel";
  const k = BEARS[kind];
  const accessory = opts.accessory ?? (kind === "cream" ? "bow" : "scarf");
  const eyes = opts.eyes || "open";
  const fur = `url(#gFur-${kind})`;
  const muzzle = `url(#gMuzzle-${kind})`;
  const inner = `url(#gInner-${kind})`;
  const s = `stroke="${k.dark}" stroke-opacity=".75" stroke-width="1.4"`;
  const felt = `fill="url(#pFelt)"`;
  // Plush fuzz: tiny light fibres dotted along every outline.
  const fuzz = `fill="none" stroke="${k.hi}" stroke-width="2.3" stroke-dasharray=".01 2.1" stroke-linecap="round" opacity=".7"`;
  const fuzzDark = `fill="none" stroke="${k.dark}" stroke-width="1.6" stroke-dasharray=".01 2.7" stroke-linecap="round" opacity=".45"`;
  const stitch = `fill="none" stroke="${k.light}" stroke-width="1" stroke-dasharray="2 2.4" stroke-linecap="round" opacity=".9"`;
  const darkStitch = `fill="none" stroke="${k.dark}" stroke-width=".95" stroke-dasharray="1.8 2.4" stroke-linecap="round" opacity=".5"`;
  const earX = opts.hat ? 27 : 23;
  const ear = (side) => `
    <g transform="translate(${side * earX},${opts.hat ? -38 : -42})">
      <g class="b-ear b-ear-${side < 0 ? "l" : "r"}">
        <circle cx="0" cy="-5" r="11.5" fill="${fur}" ${s}/>
        <circle cx="0" cy="-5" r="11.5" ${felt}/>
        <circle cx="0" cy="-5" r="12.3" ${fuzz}/>
        <circle cx="${side * 0.6}" cy="-4.2" r="6.4" fill="${inner}"/>
        <circle cx="${side * 0.6}" cy="-4.2" r="4.6" ${darkStitch}/>
      </g>
    </g>`;
  const arm = (side) => `
    <g transform="translate(${side * 25},-62)">
      <g class="b-arm b-arm-${side < 0 ? "l" : "r"}">
        <g transform="rotate(${side * -16})">
          <rect x="-9.5" y="-6" width="19" height="40" rx="9.5" fill="${fur}" ${s}/>
          <rect x="-9.5" y="-6" width="19" height="40" rx="9.5" ${felt}/>
          <rect x="-10.3" y="-6.8" width="20.6" height="41.6" rx="10.3" ${fuzz}/>
          <path d="M${side * -5} 0 q ${side * -2.5} 14 0 26" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>
          <ellipse cx="0" cy="27" rx="6.6" ry="5.2" fill="${inner}"/>
          <ellipse cx="0" cy="27" rx="4.6" ry="3.4" ${darkStitch}/>
        </g>
      </g>
    </g>`;
  const eye = (x) => `
      <g transform="translate(${x},-28)"><g class="b-eye">
        <ellipse rx="3.9" ry="4.4" fill="url(#gEye)"/>
        <circle cx="1.3" cy="-1.6" r="1.35" fill="#fff"/>
        <circle cx="-1.3" cy="1.7" r=".6" fill="#fff" opacity=".7"/>
      </g></g>`;
  const openEyes = `<g class="b-eyes-open">${eye(-11)}${eye(11)}</g>`;
  const closedEyes = `
    <g class="b-eyes-closed" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round">
      <path d="M-15.5 -28 q4.5 4 9 0"/><path d="M6.5 -28 q4.5 4 9 0"/>
      <path d="M-15.8 -27 l-1.6 1.2 M15.8 -27 l1.6 1.2" stroke-width="1.2" opacity=".7"/>
    </g>`;
  const happyEyes = `
    <g class="b-eyes-happy" fill="none" stroke="${C.ink}" stroke-width="2.3" stroke-linecap="round">
      <path d="M-15.5 -26 q4.5 -5.5 9 0"/><path d="M6.5 -26 q4.5 -5.5 9 0"/>
    </g>`;
  const eyeSet =
    opts.eyeSets === "all"
      ? openEyes + closedEyes + happyEyes
      : eyes === "closed"
        ? closedEyes
        : eyes === "happy"
          ? happyEyes
          : openEyes;
  // Fluffy trim: a scalloped band, like real faux fur.
  const fluff = (cx, cy, rx, ry, n) => {
    let d = "";
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = cx - rx + t * rx * 2;
      const y = cy + Math.sin(t * Math.PI) * 1.5;
      d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(ry * (0.9 + ((i * 7) % 3) * 0.08)).toFixed(1)}"/>`;
    }
    return d;
  };
  const hat = opts.hat
    ? `<g class="b-hat">
        <path d="M-27 -40 C -24 -66 0 -82 18 -78 C 30 -76 38 -66 40 -54 L 34 -52 C 30 -62 22 -66 16 -64 C 14 -54 22 -44 26 -40 Z" fill="url(#gVelvetV)" stroke="${C.cranberryDark}" stroke-width="1.3"/>
        <path d="M-27 -40 C -24 -66 0 -82 18 -78 C 30 -76 38 -66 40 -54 L 34 -52 C 30 -62 22 -66 16 -64 C 14 -54 22 -44 26 -40 Z" ${felt} opacity=".8"/>
        <path d="M-16 -46 C -14 -62 0 -72 14 -73" fill="none" stroke="#ff9cab" stroke-opacity=".35" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M14 -64 C 12 -54 18 -46 22 -41" fill="none" stroke="#4d0a17" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
        <g fill="${C.ivory}" stroke="#d6c7a6" stroke-width=".9">${fluff(0, -40, 29, 5.2, 9)}</g>
        <ellipse cx="0" cy="-41" rx="27" ry="3.6" fill="#fffdf6" opacity=".7"/>
        <g transform="translate(38,-52)" fill="${C.ivory}" stroke="#d6c7a6" stroke-width=".9">
          <circle cx="-3" cy="-2" r="4.2"/><circle cx="3" cy="-2.5" r="4.2"/><circle cx="-2.5" cy="3" r="4.2"/><circle cx="3" cy="3" r="4.2"/><circle r="4.6" stroke="none"/>
          <circle cx="-1.6" cy="-1.8" r="1.6" fill="#fff" stroke="none"/>
        </g>
      </g>`
    : "";
  const bow =
    accessory === "bow"
      ? `<g transform="translate(15,-47) rotate(18)">
          <g class="b-bow">
            <path d="M0 0 C -6 -10 -18 -9 -17 0 C -18 9 -6 10 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
            <path d="M0 0 C 6 -10 18 -9 17 0 C 18 9 6 10 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
            <path d="M-4 -2 C -8 -6 -13 -6 -14 -2 M4 -2 C 8 -6 13 -6 14 -2" fill="none" stroke="#ffb3bf" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M-3 1 L -6 10 L -2 8.5 Z M3 1 L 6 10 L 2 8.5 Z" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width=".8"/>
            <circle r="4" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1"/>
            <circle cx="-1.2" cy="-1.3" r="1.2" fill="#fff" opacity=".45"/>
          </g>
        </g>`
      : "";
  const fringe = (n, x0, y0, step) =>
    Array.from({ length: n }, (_, i) => `<path d="M${(x0 + i * step).toFixed(1)} ${y0} q ${(i % 2 ? 0.8 : -0.8)} 4 ${(i % 3) * 0.4 - 0.4} ${8 + (i % 3)}" />`).join("");
  const scarf =
    accessory === "scarf"
      ? `<g class="b-scarf">
          <path d="M-30 -72 Q0 -56 30 -72 L31 -58 Q0 -41 -31 -58 Z" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
          <path d="M-30 -72 Q0 -56 30 -72 L31 -58 Q0 -41 -31 -58 Z" fill="url(#pCable)"/>
          <path d="M-29 -65 Q 0 -49 29 -65" fill="none" stroke="#5e0b1d" stroke-opacity=".45" stroke-width="1.2"/>
          <path d="M-26 -70 Q 0 -55 26 -70" fill="none" stroke="#ff9aa8" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
          <g transform="translate(13,-56)"><g class="b-scarf-tail">
            <path d="M-7 0 L 8 0 L 11 31 L -5 32 Z" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
            <path d="M-7 0 L 8 0 L 11 31 L -5 32 Z" fill="url(#pCable)"/>
            <path d="M.5 1 L 2.6 31" stroke="#5e0b1d" stroke-opacity=".4" stroke-width="1"/>
            <g fill="none" stroke="${C.cranberry}" stroke-width="2.3" stroke-linecap="round">${fringe(6, -4, 32, 2.9)}</g>
            <g fill="none" stroke="#5e0b1d" stroke-width=".8" stroke-linecap="round" opacity=".5">${fringe(6, -3.4, 33, 2.9)}</g>
          </g></g>
        </g>`
      : "";

  return `
  <g class="bear bear-${kind} ${opts.eyeSets === "all" ? "multi-eyes" : ""} ${opts.cls || ""}" data-eyes="${eyes}">
    <g class="b-lean">
      <ellipse cx="0" cy="1.5" rx="42" ry="6.5" fill="#000" opacity=".2"/>
      <g class="b-body">
        <ellipse cx="0" cy="-38" rx="33" ry="35" fill="${fur}" ${s}/>
        <ellipse cx="0" cy="-38" rx="33" ry="35" ${felt}/>
        <ellipse cx="0" cy="-38" rx="34" ry="36" ${fuzzDark}/>
        <ellipse cx="0" cy="-38" rx="33.8" ry="35.8" ${fuzz}/>
        <ellipse cx="0" cy="-33" rx="19" ry="21" fill="${muzzle}"/>
        <ellipse cx="0" cy="-33" rx="15.5" ry="17.5" ${stitch}/>
        <path d="M0 -71 V -55" ${darkStitch}/>
      </g>
      <g class="b-legs">
        <ellipse cx="-20" cy="-9" rx="15" ry="11.5" fill="${fur}" ${s}/>
        <ellipse cx="20" cy="-9" rx="15" ry="11.5" fill="${fur}" ${s}/>
        <ellipse cx="-20" cy="-9" rx="15" ry="11.5" ${felt}/>
        <ellipse cx="20" cy="-9" rx="15" ry="11.5" ${felt}/>
        <ellipse cx="-20" cy="-9" rx="15.8" ry="12.3" ${fuzz}/>
        <ellipse cx="20" cy="-9" rx="15.8" ry="12.3" ${fuzz}/>
        <ellipse cx="-22" cy="-8" rx="8" ry="6.5" fill="${inner}"/>
        <ellipse cx="22" cy="-8" rx="8" ry="6.5" fill="${inner}"/>
        <ellipse cx="-22" cy="-8" rx="5.5" ry="4.2" ${darkStitch}/>
        <ellipse cx="22" cy="-8" rx="5.5" ry="4.2" ${darkStitch}/>
        <g fill="${k.shade}" opacity=".55"><circle cx="-25" cy="-11" r="1.4"/><circle cx="-21.5" cy="-12.2" r="1.4"/><circle cx="-18" cy="-11" r="1.4"/><circle cx="25" cy="-11" r="1.4"/><circle cx="21.5" cy="-12.2" r="1.4"/><circle cx="18" cy="-11" r="1.4"/></g>
      </g>
      ${opts.slot || ""}
      ${scarf}
      ${arm(-1)}
      ${arm(1)}
      <g transform="translate(0,-68)">
        <g class="b-head">
          ${ear(-1)}${ear(1)}
          <circle cx="0" cy="-24" r="30" fill="${fur}" ${s}/>
          <circle cx="0" cy="-24" r="30" ${felt}/>
          <circle cx="0" cy="-24" r="31" ${fuzzDark}/>
          <circle cx="0" cy="-24" r="30.8" ${fuzz}/>
          <path d="M-20 -44 Q -12 -51 -2 -52" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="5" stroke-linecap="round"/>
          <path d="M-18 -46 q18 -9 36 0" ${darkStitch}/>
          <ellipse class="b-cheek" cx="-20" cy="-14" rx="7.5" ry="5" fill="url(#gCheek)"/>
          <ellipse class="b-cheek" cx="20" cy="-14" rx="7.5" ry="5" fill="url(#gCheek)"/>
          <ellipse cx="0" cy="-15" rx="13.5" ry="10.5" fill="${muzzle}"/>
          <ellipse cx="0" cy="-15" rx="10.5" ry="8" ${darkStitch}/>
          ${eyeSet}
          <path d="M-5.2 -20.5 C -5.2 -23.6 5.2 -23.6 5.2 -20.5 C 5.2 -17.4 1.6 -16 0 -16 C -1.6 -16 -5.2 -17.4 -5.2 -20.5 Z" fill="url(#gNose)"/>
          <ellipse cx="-1.6" cy="-21.3" rx="1.7" ry=".9" fill="#fff" opacity=".55"/>
          <path d="M0 -16 V -13.4" stroke="${C.ink}" stroke-width="1.3" stroke-linecap="round"/>
          <path class="b-mouth" d="M-4.5 -13 q2.25 3 4.5 0 q2.25 3 4.5 0" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>
          ${hat}
          ${bow}
        </g>
      </g>
    </g>
  </g>`;
}

/**
 * Bear seen from behind (for the wish scene), as two pieces so a scarf can go
 * between them: the body, and the head that rests on it. Origin = seat.
 */
export function bearBack(kind) {
  const k = BEARS[kind];
  const fur = `url(#gFur-${kind})`;
  const s = `stroke="${k.dark}" stroke-opacity=".8" stroke-width="1.4"`;
  const felt = `fill="url(#pFelt)"`;
  const fuzz = `fill="none" stroke="${k.hi}" stroke-width="2.3" stroke-dasharray=".01 2.1" stroke-linecap="round" opacity=".65"`;
  const seam = `fill="none" stroke="${k.dark}" stroke-width="1" stroke-dasharray="1.8 2.4" stroke-linecap="round"`;
  const inner = `url(#gInner-${kind})`;
  const bow =
    kind === "cream"
      ? `<g transform="translate(17,-49) rotate(24) scale(.95)">
          <path d="M-3 1 L -8 12 L -3 10 L 0 13 L 3 3 Z M 3 1 L 8 12 L 3 10 L 0 13 Z" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width=".9" stroke-linejoin="round"/>
          <path d="M0 0 C -6 -10 -18 -9 -17 0 C -18 9 -6 10 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
          <path d="M0 0 C 6 -10 18 -9 17 0 C 18 9 6 10 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
          <path d="M-4 -2 C -8 -6 -13 -6 -14 -2 M4 -2 C 8 -6 13 -6 14 -2" fill="none" stroke="#ffb3bf" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>
          <circle r="4" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1"/>
        </g>`
      : "";
  // Their outer arm rests at their side; the inner one is behind the other bear.
  const side = kind === "cream" ? 1 : -1;
  const ear = (x) => `
        <circle cx="${x}" cy="-46" r="11.5" fill="${fur}" ${s}/>
        <circle cx="${x}" cy="-46" r="6.6" fill="${inner}" opacity=".55"/>
        <circle cx="${x}" cy="-46" r="12.2" ${fuzz}/>`;
  // Warm light from the cabin on the right, cool moonlight on the left.
  return {
    body: `
    <g transform="rotate(${side * -9} ${side * 29} -56)">
      <ellipse cx="${side * 30}" cy="-37" rx="9.5" ry="21" fill="${fur}" ${s}/>
      <ellipse cx="${side * 30}" cy="-37" rx="10.2" ry="21.7" ${fuzz}/>
    </g>
    <path d="M0 -74 C 21 -74 31 -52 33 -32 C 35 -10 22 0 0 0 C -22 0 -35 -10 -33 -32 C -31 -52 -21 -74 0 -74 Z" fill="${fur}" ${s}/>
    <path d="M0 -74 C 21 -74 31 -52 33 -32 C 35 -10 22 0 0 0 C -22 0 -35 -10 -33 -32 C -31 -52 -21 -74 0 -74 Z" ${felt}/>
    <path d="M0 -74.6 C 21.6 -74.6 31.7 -52 33.7 -32 C 35.7 -10 22 .7 0 .7 C -22 .7 -35.7 -10 -33.7 -32 C -31.7 -52 -21.6 -74.6 0 -74.6 Z" ${fuzz}/>
    <path d="M0 -70 V -20" ${seam} opacity=".45"/>
    <circle cx="0" cy="-11" r="7.6" fill="${inner}" ${s}/>
    <circle cx="0" cy="-11" r="8.2" ${fuzz}/>
    <path d="M${kind === "cream" ? "29 -50 Q 34 -32 29 -13" : "-29 -50 Q -34 -32 -29 -13"}" fill="none" stroke="${kind === "cream" ? "#ffcf86" : "#cfe0ff"}" stroke-opacity="${kind === "cream" ? 0.45 : 0.25}" stroke-width="3" stroke-linecap="round"/>`,
    head: `
    <g transform="translate(0,-68)">
      <g class="bb-head">
        ${ear(-22)}${ear(22)}
        <circle cx="0" cy="-24" r="30" fill="${fur}" ${s}/>
        <circle cx="0" cy="-24" r="30" ${felt}/>
        <circle cx="0" cy="-24" r="30.8" ${fuzz}/>
        <path d="M0 -53 V 5" ${seam} opacity=".4"/>
        <path d="M25 -38 Q 30 -25 25 -11" fill="none" stroke="#ffcf86" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>
        <path d="M-24 -38 Q -29 -26 -24 -12" fill="none" stroke="#cfe0ff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
        ${bow}
      </g>
    </g>`,
  };
}

/** Tiny wrapped present (red, gold ribbon). Origin = bottom centre. */
export function tinyGift(cls = "") {
  return `
  <g class="${cls}">
    <rect x="-12" y="-19" width="24" height="19" rx="2" fill="url(#gVelvetV)" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <rect x="-13.5" y="-23" width="27" height="6" rx="1.5" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <rect x="-2.5" y="-23" width="5" height="23" fill="url(#gBrassV)"/>
    <path d="M0 -23 c -4 -7 -11 -6 -9 -1 c 1 3 6 2 9 1 z M0 -23 c 4 -7 11 -6 9 -1 c -1 3 -6 2 -9 1 z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width=".8"/>
  </g>`;
}

// ─── Snow globe ─────────────────────────────────────────────────────────

/** A pine heavy with snow: dark needles peeking out under white flocking. */
export function flockedPine(x, y, s, { tone = "#1d4a35", snow = "#f6f9ff", cls = "" } = {}) {
  const tiers = [
    [0, -18, 30, 8],
    [0, -40, 24, 7],
    [0, -60, 18, 6],
    [0, -78, 11, 5],
  ];
  const body = tiers
    .map(([cx, by, half]) => {
      const top = by - half * 1.25;
      return `<path d="M${cx} ${top.toFixed(1)} C ${cx + half * 0.4} ${(top + half * 0.5).toFixed(1)} ${cx + half * 0.8} ${(by - 4).toFixed(1)} ${cx + half} ${by} L ${cx + half * 0.55} ${(by - 2).toFixed(1)} L ${cx + half * 0.3} ${(by + 2).toFixed(1)} L 0 ${(by - 1).toFixed(1)} L ${cx - half * 0.3} ${(by + 2).toFixed(1)} L ${cx - half * 0.55} ${(by - 2).toFixed(1)} L ${cx - half} ${by} C ${cx - half * 0.8} ${(by - 4).toFixed(1)} ${cx - half * 0.4} ${(top + half * 0.5).toFixed(1)} ${cx} ${top.toFixed(1)} Z" fill="${tone}"/>`;
    })
    .join("");
  const flock = tiers
    .map(([, by, half], i) => {
      const top = by - half * 1.25;
      // Snow piled on the upper slope of each tier, in soft clumps.
      return `<path d="M0 ${(top - 1).toFixed(1)} C ${(half * 0.45).toFixed(1)} ${(top + half * 0.4).toFixed(1)} ${(half * 0.85).toFixed(1)} ${(by - 6).toFixed(1)} ${(half * 0.95).toFixed(1)} ${(by - 2).toFixed(1)} q ${(-half * 0.2).toFixed(1)} 3 ${(-half * 0.38).toFixed(1)} -1 q ${(-half * 0.2).toFixed(1)} 4 ${(-half * 0.4).toFixed(1)} 0 q ${(-half * 0.2).toFixed(1)} 3.5 ${(-half * 0.42).toFixed(1)} -.6 q ${(-half * 0.22).toFixed(1)} 4 ${(-half * 0.44).toFixed(1)} .4 q ${(-half * 0.15).toFixed(1)} 2 ${(-half * 0.32).toFixed(1)} -2 C ${(-half * 0.85).toFixed(1)} ${(by - 6).toFixed(1)} ${(-half * 0.45).toFixed(1)} ${(top + half * 0.4).toFixed(1)} 0 ${(top - 1).toFixed(1)} Z" fill="${snow}" opacity="${(0.95 - i * 0.03).toFixed(2)}"/>`;
    })
    .join("");
  return `<g class="${cls}" transform="translate(${x},${y}) scale(${s})">
    <rect x="-3" y="-6" width="6" height="8" fill="#3b2412"/>
    ${body}${flock}
    <path d="M-6 -82 q 6 -10 12 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
  </g>`;
}

/** Sorts pieces into a few groups that twinkle together: a handful of animations instead of dozens. */
const inGroups = (pieces, n, cls) =>
  Array.from({ length: n }, (_, k) => `<g class="${cls} ${cls}${k}">${pieces.filter((_, i) => i % n === k).join("")}</g>`).join("");

function tinyTree() {
  // A miniature version of the big tree; it "grows" into scene 2.
  const bulbs = inGroups(
    [
      [-6, -44], [7, -40], [-11, -30], [3, -28], [12, -24], [-14, -16], [-2, -14], [14, -10], [6, -4], [-10, -4],
    ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="url(#gHalo)" opacity=".85"/><circle cx="${x}" cy="${y}" r="1.7" fill="${C.honeyLight}"/>`),
    3,
    "tw"
  );
  const snowCap = (y, h) =>
    `<path d="M${-h} ${y} q ${h * 0.25} -3.5 ${h * 0.5} -.6 q ${h * 0.25} -3 ${h * 0.5} 0 q ${h * 0.25} -3 ${h * 0.5} .4 q ${h * 0.25} -3 ${h * 0.5} .2" fill="none" stroke="#f4f8ff" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>`;
  return `
  <g id="tinyTree" transform="translate(92,252)">
    <ellipse cx="0" cy="-26" rx="34" ry="40" fill="url(#gTreeGlow)"/>
    <rect x="-3" y="-4" width="6" height="8" fill="${C.woodDark}"/>
    <path d="M0 -40 L 22 -2 Q 0 4 -22 -2 Z" fill="url(#gPine)" stroke="${C.pineDark}" stroke-width="1"/>
    ${snowCap(-2, 20)}
    <path d="M0 -50 L 17 -18 Q 0 -13 -17 -18 Z" fill="url(#gPine)" stroke="${C.pineDark}" stroke-width="1"/>
    ${snowCap(-18, 15)}
    <path d="M0 -60 L 12 -34 Q 0 -30 -12 -34 Z" fill="url(#gPine)" stroke="${C.pineDark}" stroke-width="1"/>
    ${snowCap(-34, 10)}
    <path d="M-16 -16 Q 0 -6 17 -22" fill="none" stroke="${C.cranberryLight}" stroke-width="1.6"/>
    ${bulbs}
    <circle cx="0" cy="-62" r="10" fill="url(#gHalo)"/>
    <path d="M0 -67 l2 4.5 4.6.4-3.5 3 1.1 4.6L0 -57l-4.2 2.5 1.1-4.6-3.5-3 4.6-.4z" fill="${C.honey}"/>
  </g>`;
}

/** On the table in front of the globe: hot chocolate for two, a gingerbread heart and a candy cane. */
function tableTreats() {
  const marsh = [[-9, -2, -12], [1, 1.5, 8], [9, -2, 20]]
    .map(([x, y, a]) => `<rect x="-4.6" y="-4" width="9.2" height="7.6" rx="2.4" fill="#fffaf0" stroke="#e2cfae" stroke-width=".7" transform="translate(${x},${y}) rotate(${a})"/>`)
    .join("");
  const mug = `
    <ellipse cx="4" cy="50" rx="40" ry="8" fill="#000" opacity=".38"/>
    <path d="M23 10 q 19 -2 18 13 q -1 14 -20 14" fill="none" stroke="#8c1730" stroke-width="7" stroke-linecap="round"/>
    <path d="M23 10 q 19 -2 18 13 q -1 14 -20 14" fill="none" stroke="#c8394f" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M-26 0 C -26 24 -24 40 -19 47 Q 0 55 19 47 C 24 40 26 24 26 0 Z" fill="url(#gVelvet)" stroke="#5e0c1d" stroke-width="1.2"/>
    <path d="M-25.4 14 Q 0 24 25.4 14 L 24.4 28 Q 0 38 -24.4 28 Z" fill="#fbf5e6"/>
    <path d="M-20 22 l3 -3 3 3 -3 3 z M-8 26 l3 -3 3 3 -3 3 z M4 26.6 l3 -3 3 3 -3 3 z M15 23.4 l3 -3 3 3 -3 3 z" fill="#c8394f"/>
    <path d="M-20 6 C -19 26 -18 36 -14 44" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="0" cy="0" rx="26" ry="7.4" fill="#e9617a" stroke="#5e0c1d" stroke-width="1"/>
    <ellipse cx="0" cy=".8" rx="22.4" ry="5.6" fill="#4a2413"/>
    <ellipse cx="-4" cy="0" rx="14" ry="2.6" fill="#7b4526" opacity=".7"/>
    ${marsh}`;
  const steam = `<g class="steam" fill="none" stroke="#fff6e6" stroke-linecap="round">
      <path d="M-8 -12 q -8 -11 0 -21 q 7 -10 0 -21" stroke-width="4.5" opacity=".22"/>
      <path d="M7 -11 q 8 -10 1 -20 q -6 -9 1 -18" stroke-width="3.6" opacity=".18"/>
    </g>`;
  const cookie = `
    <path d="M1 21 C -30 -2 -34 -17 -25 -25 C -15 -33 -3 -27 1 -16 C 5 -27 17 -33 27 -25 C 36 -17 32 -2 1 21 Z" fill="#000" opacity=".32" transform="translate(3,6)"/>
    <path d="M0 20 C -30 -2 -34 -17 -25 -25 C -15 -33 -4 -27 0 -16 C 4 -27 15 -33 25 -25 C 34 -17 30 -2 0 20 Z" fill="#7e451c"/>
    <path d="M0 17 C -28 -4 -32 -18 -24 -25.5 C -15 -32 -4 -27 0 -16 C 4 -27 15 -32 24 -25.5 C 32 -18 28 -4 0 17 Z" fill="#b9763a"/>
    <path d="M0 11.5 C -22 -5 -26 -16 -20 -21.5 C -13 -26 -4 -21 0 -11 C 4 -21 13 -26 20 -21.5 C 26 -16 22 -5 0 11.5 Z" fill="none" stroke="#fffaf0" stroke-width="2" stroke-linejoin="round" stroke-dasharray=".1 3.6" stroke-linecap="round"/>
    <circle cx="-8" cy="-10" r="2.3" fill="#c8394f"/><circle cx="8" cy="-10" r="2.3" fill="#3c7c58"/><circle cx="0" cy="-2" r="2.3" fill="#ffc86b"/>`;
  const cane = "M-6 34 L 6 -10 q 5 -17 18 -13 q 12 5 7 17";
  const candy = `
    <path d="${cane}" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="8.5" stroke-linecap="round" transform="translate(3,5)"/>
    <path d="${cane}" fill="none" stroke="#8a2436" stroke-width="9" stroke-linecap="round"/>
    <path d="${cane}" fill="none" stroke="#fffaf2" stroke-width="7.4" stroke-linecap="round"/>
    <path d="${cane}" fill="none" stroke="#cf2f48" stroke-width="7.4" stroke-dasharray="6 6.4"/>
    <path d="${cane}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" transform="translate(-1.6,-1)"/>`;
  return `
      <g class="treats">
        <g transform="translate(36,462)">${mug}<g>${steam}</g></g>
        <g transform="translate(258,498) scale(.95)">${cookie}</g>
        <g transform="translate(302,472) rotate(24) scale(.9)">${candy}</g>
      </g>`;
}

export function globeSVG() {
  const caramelBear = bearFront({
    kind: "caramel",
    hat: true,
    accessory: "scarf",
    eyeSets: "all",
    cls: "globe-bear",
    slot: `<g transform="translate(40,0)"><g class="b-gift">${tinyGift()}</g></g>`,
  });
  // Golden sparkle dust suspended in the water, like the reference.
  const dust = Array.from({ length: 46 }, (_, i) => {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.5) / 46) * 118;
    const x = 160 + Math.cos(a) * d;
    const y = 160 + Math.sin(a) * d * 0.92;
    if (y > 252) return "";
    const big = i % 7 === 0;
    return big
      ? `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="url(#gHalo)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.1" fill="#fff6d8"/></g>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + (i % 3) * 0.3).toFixed(2)}" fill="${i % 2 ? "#ffe3a0" : "#fff"}" opacity="${(0.45 + (i % 4) * 0.13).toFixed(2)}"/>`;
  }).join("");
  const sparkles = Array.from({ length: 18 }, (_, i) => {
    const x = 40 + ((i * 61) % 240);
    const y = 262 + ((i * 29) % 40);
    return `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity="${(0.5 + (i % 3) * 0.2).toFixed(2)}"/>`;
  }).join("");
  // Fine grain across the turned mahogany base.
  const grain = Array.from({ length: 7 }, (_, i) => {
    const y = 312 + i * 6.6;
    const bow = 16 + i * 2.4;
    return `<path d="M${46 - i * 1.2} ${y} Q 160 ${y + bow} ${274 + i * 1.2} ${y}" fill="none" stroke="${i % 2 ? "#1c0904" : "#b8714a"}" stroke-width="${i % 2 ? 0.8 : 0.6}" opacity="${i % 2 ? 0.35 : 0.22}"/>`;
  }).join("");
  // The wooden tabletop the globe stands on (decor only, never a tap target).
  const planks = Array.from({ length: 9 }, (_, i) => {
    const y = 352 + i * i * 7 + i * 10;
    return `<path d="M-1400 ${y} L 1720 ${y}" stroke="#1d0d05" stroke-width="${(1 + i * 0.35).toFixed(2)}" opacity=".45"/><path d="M-1400 ${y + 2} L 1720 ${y + 2}" stroke="#c98a58" stroke-width=".7" opacity=".12"/>`;
  }).join("");
  return `
  <svg class="globe-svg" viewBox="0 28 320 372" role="img" aria-hidden="true" focusable="false" overflow="visible">
    <defs>
      <clipPath id="globeClip"><circle cx="160" cy="170" r="133"/></clipPath>
      <clipPath id="baseClip"><path d="M72 292 C 50 308 38 332 38 356 Q 160 394 282 356 C 282 332 270 308 248 292 Q 160 318 72 292 Z"/></clipPath>
    </defs>
    <g class="table" pointer-events="none">
      <rect x="-1400" y="340" width="3120" height="900" fill="url(#gTable)"/>
      ${planks}
      <rect x="-1400" y="340" width="3120" height="900" fill="url(#gTableLight)"/>
      <path d="M-1400 340 H 1720" stroke="#e2a874" stroke-width="1" opacity=".25"/>
      ${tableTreats()}
    </g>
    <g class="stand">
    <!-- warm pool of light on the table under the globe -->
    <ellipse cx="160" cy="372" rx="200" ry="30" fill="url(#gWarm)" opacity=".45"/>
    <ellipse cx="160" cy="378" rx="140" ry="12" fill="#000" opacity=".5"/>
    <!-- top face of the brass collar: only the rim around the glass shows -->
    <ellipse cx="160" cy="284" rx="88" ry="13" fill="url(#gBrassBand)" stroke="${C.brassDark}" stroke-width="1"/>
    </g>
    <circle cx="160" cy="170" r="135" fill="url(#gGlobeIn)"/>
    <g clip-path="url(#globeClip)">
      <g class="globe-inner">
        ${dust}
        ${flockedPine(214, 252, 0.95, { tone: "#183f2d" })}
        ${flockedPine(250, 258, 0.75, { tone: "#1b4532" })}
        ${flockedPine(56, 262, 0.62, { tone: "#1b4532" })}
        ${flockedPine(130, 246, 0.5, { tone: "#204d38" })}
        <path d="M18 262 Q 80 236 150 246 T 310 250 L 310 330 L 18 330 Z" fill="url(#gSnow)"/>
        <path d="M18 262 Q 80 236 150 246 T 310 250 L 310 262 Q 200 254 150 262 T 18 272 Z" fill="#fff" opacity=".6"/>
        <path d="M60 250 q 18 -8 36 -2 M 220 262 q 22 -6 44 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>
        <ellipse cx="200" cy="292" rx="70" ry="10" fill="#9fb2d3" opacity=".3"/>
        ${sparkles}
        ${tinyTree()}
        <g transform="translate(176,266) scale(.64)">${caramelBear}</g>
        <g class="zzz" transform="translate(212,152)" fill="${C.ivory}" font-family="Caveat, cursive" font-weight="700">
          <text class="z z1" x="0" y="0" font-size="16">z</text>
          <text class="z z2" x="10" y="-14" font-size="13">z</text>
          <text class="z z3" x="18" y="-26" font-size="10">z</text>
        </g>
        <!-- warm light bouncing up from the base -->
        <ellipse cx="160" cy="312" rx="130" ry="30" fill="#ffb347" opacity=".14"/>
      </g>
    </g>
    <g class="glass">
      <circle cx="160" cy="170" r="135" fill="url(#gGlassRim)"/>
      <circle cx="160" cy="170" r="134.5" fill="none" stroke="#fff4dc" stroke-opacity=".5" stroke-width="1.4"/>
      <circle cx="160" cy="170" r="130" fill="none" stroke="#e6f0ff" stroke-opacity=".08" stroke-width="3"/>
      <path class="glass-hl" d="M48 160 C 46 104 86 58 142 44 C 102 66 72 102 64 160 C 60 196 66 222 76 244 C 58 222 48 192 48 160 Z" fill="url(#gSheen)"/>
      <path class="glass-hl" d="M84 92 C 96 74 112 64 128 58" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/>
      <!-- reflections of the warm string lights in the glass -->
      <g class="glass-hl" fill="#ffd98a">
        <circle cx="206" cy="58" r="2.4" opacity=".7"/><circle cx="226" cy="66" r="1.8" opacity=".55"/><circle cx="244" cy="78" r="1.6" opacity=".45"/>
        <circle cx="62" cy="128" r="1.8" opacity=".5"/><circle cx="56" cy="148" r="1.4" opacity=".4"/>
      </g>
      <rect class="glass-hl" x="214" y="60" width="14" height="28" rx="7" fill="#fff" opacity=".16" transform="rotate(32 222 75)"/>
      <path class="glass-hl" d="M282 196 A 125 125 0 0 1 250 256" fill="none" stroke="#ffe2b0" stroke-opacity=".3" stroke-width="2.4" stroke-linecap="round"/>
      <g class="glass-hl" transform="translate(112,70)" fill="#fff"><path d="M0 -6 L 1 -1 L 6 0 L 1 1 L 0 6 L -1 1 L -6 0 L -1 -1 Z" opacity=".9"/></g>
    </g>
    <g class="stand">
    <!-- a turned mahogany base: narrow under the brass collar, flaring out to the table -->
    <path d="M72 292 C 50 308 38 332 38 356 Q 160 394 282 356 C 282 332 270 308 248 292 Q 160 318 72 292 Z" fill="url(#gWoodSide)" stroke="#1c0904" stroke-width="1.4"/>
    <path d="M72 292 C 50 308 38 332 38 356 Q 160 394 282 356 C 282 332 270 308 248 292 Q 160 318 72 292 Z" fill="url(#gMahoganyTint)"/>
    <g clip-path="url(#baseClip)">${grain}</g>
    <path d="M90 318 C 80 332 78 348 84 366" fill="none" stroke="#ffd2a1" stroke-opacity=".22" stroke-width="7" stroke-linecap="round"/>
    <path d="M38 356 Q 160 394 282 356 L 283 362 Q 160 400 37 362 Z" fill="#1a0803"/>
    <!-- front lip of the brass collar the glass sits in -->
    <path d="M72 284 Q 160 310 248 284 L 248 292 Q 160 318 72 292 Z" fill="url(#gBrassBand)" stroke="${C.brassDark}" stroke-width="1"/>
    <path d="M76 287 Q 160 311 244 287" fill="none" stroke="#fff3c8" stroke-opacity=".7" stroke-width="1"/>
    <path d="M74 292 Q 160 318 246 292" fill="none" stroke="#1c0904" stroke-opacity=".45" stroke-width="1.6"/>
    <!-- gold heart -->
    <g class="brass-heart" transform="translate(160,338) scale(1.2)">
      <path d="M0 10 C -13 0 -16 -6 -12 -10.5 C -7.5 -15 -2 -12 0 -7.5 C 2 -12 7.5 -15 12 -10.5 C 16 -6 13 0 0 10 Z" fill="#1a0803" opacity=".5" transform="translate(.8,1.4)"/>
      <path d="M0 9 C -12 0 -15 -6 -11 -10 C -7 -14 -2 -11 0 -7 C 2 -11 7 -14 11 -10 C 15 -6 12 0 0 9 Z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1"/>
      <path d="M-7 -7 q 2 -2 4 0" stroke="#fff6d0" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="6" cy="-6" r="1" fill="#fffbe8" opacity=".9"/>
    </g>
    <!-- red satin ribbon: around the base, tied in a bow, then trailing over the table -->
    <g class="ribbon" pointer-events="none">
      <path d="M40 352 Q 160 386 280 352" fill="none" stroke="#2b0710" stroke-opacity=".35" stroke-width="12" stroke-linecap="round" transform="translate(0,2)"/>
      <path d="M40 352 Q 160 386 280 352" fill="none" stroke="url(#gRibbon)" stroke-width="11" stroke-linecap="round"/>
      <path d="M44 349 Q 160 381 276 349" fill="none" stroke="#ffb3bf" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>
      <path class="ribbon-tail" d="M86 366 C 40 392 -40 372 -120 398 S -260 420 -360 404" fill="none" stroke="#2b0710" stroke-opacity=".3" stroke-width="14" stroke-linecap="round" transform="translate(3,5)"/>
      <path class="ribbon-tail" d="M86 366 C 40 392 -40 372 -120 398 S -260 420 -360 404" fill="none" stroke="url(#gSatin)" stroke-width="13" stroke-linecap="round"/>
      <path d="M80 370 C 40 390 -40 372 -120 396" fill="none" stroke="#ffc2cb" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>
      <path class="ribbon-tail" d="M96 368 C 140 410 230 396 300 412 S 420 440 520 420" fill="none" stroke="url(#gSatin)" stroke-width="10" stroke-linecap="round"/>
      <g transform="translate(86,366)">
        <path d="M0 0 C -12 -18 -34 -16 -30 -2 C -28 9 -9 7 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
        <path d="M0 0 C 12 -18 34 -16 30 -2 C 28 9 9 7 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.1"/>
        <path d="M-5 -3 C -12 -11 -22 -12 -25 -5 M5 -3 C 12 -11 22 -12 25 -5" fill="none" stroke="#ffb3bf" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>
        <circle r="5.5" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.1"/>
        <circle cx="-1.6" cy="-1.8" r="1.7" fill="#fff" opacity=".45"/>
      </g>
    </g>
    </g>
  </svg>`;
}

/** Warm string lights drooping across the top of the first scene. */
export function lightsSVG(count = 11, w = 400) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = t * w;
    const sag = Math.sin((x / 400) * Math.PI * 3) * 6 + 22 + Math.sin(t * Math.PI) * 10;
    pts.push([x, sag]);
  }
  const cord = `M-10 10 ${pts.map(([x, y]) => `L ${x.toFixed(1)} ${(y - 6).toFixed(1)}`).join(" ")} L ${w + 10} 10`;
  const halos = inGroups(pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="url(#gHalo)"/>`), 4, "lb-halo");
  const bulbs = pts
    .map(
      ([x, y]) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <rect x="-2.6" y="-8" width="5.2" height="4.5" rx="1" fill="url(#gBrassV)" stroke="${C.brassDark}" stroke-width=".5"/>
        <path d="M0 -4 C 4.6 -4 5.4 2 4 4.6 C 2.8 6.8 -2.8 6.8 -4 4.6 C -5.4 2 -4.6 -4 0 -4 Z" fill="url(#gParol)"/>
        <ellipse cx="-1.4" cy="-.6" rx="1.2" ry="2" fill="#fffbea" opacity=".9"/>
      </g>`
    )
    .join("");
  return `
  <svg class="lights-svg" viewBox="0 0 ${w} 56" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
    <path d="${cord}" fill="none" stroke="#1d2a22" stroke-width="1.6"/>
    <path d="${cord}" fill="none" stroke="#4d6b57" stroke-width=".6" opacity=".6" transform="translate(0,-.6)"/>
    ${halos}${bulbs}
  </svg>`;
}

/**
 * A snowy fir bough reaching in from a corner of the scene, with a few warm
 * fairy lights tangled in it. Drawn for the top-left corner; mirror for others.
 */
export function boughSVG(cls = "") {
  // Small deterministic random, so every load draws the same branch.
  let seed = 20261224;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // [start x, start y, angle (rad), length]; the first is the main limb.
  const limbs = [
    [-14, 6, 0.42, 196],
    [-14, -10, 0.16, 150],
    [44, 26, 1.0, 92],
    [96, 48, 0.58, 86],
    [-10, 70, 0.7, 118],
    [30, 92, 0.48, 70],
  ];
  const greens = ["#0e2a1c", "#173f2b", "#255a3d", "#3a7a53"];
  const needles = greens.map(() => "");
  let wood = "";
  let snow = "";
  for (const [x0, y0, ang, len] of limbs) {
    const ex = x0 + Math.cos(ang) * len;
    const ey = y0 + Math.sin(ang) * len;
    wood += `M${x0} ${y0} L ${ex.toFixed(1)} ${ey.toFixed(1)} `;
    const steps = Math.round(len / 3.2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + Math.cos(ang) * len * t;
      const py = y0 + Math.sin(ang) * len * t;
      const L = 20 * (1 - t * 0.6);
      for (const side of [-1, 1]) {
        for (let layer = 0; layer < 4; layer++) {
          const a = ang + side * (0.5 + rnd() * 0.55) + (rnd() - 0.5) * 0.15;
          const l = L * (1 - layer * 0.17) * (0.75 + rnd() * 0.35);
          needles[layer] += `M${px.toFixed(1)} ${py.toFixed(1)} l ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`;
        }
      }
    }
    // Snow lying along the top of the limb: one continuous ridge that thins
    // toward the tip, with a few soft lumps on it.
    const nx = Math.sin(ang);
    const ny = -Math.cos(ang); // the "up" normal
    const segs = 5;
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs;
      const t1 = (k + 1) / segs;
      const off = 3.2;
      const ax = x0 + Math.cos(ang) * len * t0 + nx * off;
      const ay = y0 + Math.sin(ang) * len * t0 + ny * off;
      const bx = x0 + Math.cos(ang) * len * t1 + nx * off;
      const by = y0 + Math.sin(ang) * len * t1 + ny * off;
      const w = 7.5 * (1 - t0 * 0.7);
      snow += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}" stroke-width="${w.toFixed(1)}"/>`;
    }
    const lumps = Math.max(2, Math.round(len / 34));
    for (let i = 0; i < lumps; i++) {
      const t = (i + 0.4 + rnd() * 0.3) / lumps;
      const px = x0 + Math.cos(ang) * len * t + nx * 5.5;
      const py = y0 + Math.sin(ang) * len * t + ny * 5.5;
      snow += `<path d="M${(px - Math.cos(ang) * 5).toFixed(1)} ${(py - Math.sin(ang) * 5).toFixed(1)} L ${(px + Math.cos(ang) * 5).toFixed(1)} ${(py + Math.sin(ang) * 5).toFixed(1)}" stroke-width="${(7 - t * 3).toFixed(1)}"/>`;
    }
  }
  const lights = [
    [64, 44], [122, 70], [30, 70], [92, 104], [150, 98], [52, 120],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="url(#gHalo)"/><circle cx="${x}" cy="${y}" r="2.3" fill="#fff1c4"/>`)
    .join("");
  return `
  <svg class="bough ${cls}" viewBox="0 0 200 180" aria-hidden="true" focusable="false">
    <path d="${wood}" stroke="#3a2412" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    ${needles.map((d, i) => `<path d="${d}" stroke="${greens[i]}" stroke-width="${(1.7 - i * 0.2).toFixed(1)}" stroke-linecap="round" fill="none"/>`).join("")}
    <g stroke="#cfdbea" stroke-linecap="round" fill="none" transform="translate(.4,1)">${snow}</g>
    <g stroke="#f4f8fd" stroke-linecap="round" fill="none">${snow}</g>
    ${lights}
  </svg>`;
}

// ─── Parol ──────────────────────────────────────────────────────────────

export function parolSVG(cls = "") {
  const R = 44;
  const r = 18.5;
  const star = (R1, r1) => {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = (-90 + i * 36) * (Math.PI / 180);
      const rad = i % 2 ? r1 : R1;
      p.push(`${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`);
    }
    return p.join(" ");
  };
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const a = (-90 + i * 72) * (Math.PI / 180);
    return `<line x1="0" y1="0" x2="${(Math.cos(a) * R * 0.92).toFixed(1)}" y2="${(Math.sin(a) * R * 0.92).toFixed(1)}"/>`;
  }).join("");
  const tip = (i) => {
    const a = (-90 + i * 72) * (Math.PI / 180);
    return [Math.cos(a) * R, Math.sin(a) * R];
  };
  const tassel = (i, side) => {
    const [x, y] = tip(i);
    return `
    <g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <g class="tassel tassel-${side}">
        <path d="M0 0 C 1 8 -1 14 0 22" stroke="${C.brass}" stroke-width="1.6" fill="none"/>
        <circle cx="0" cy="23" r="3.4" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1"/>
        <path d="M0 26 L -5 44 M0 26 L -2.5 45 M0 26 L 0 46 M0 26 L 2.5 45 M0 26 L 5 44" stroke="${C.brass}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M0 26 L -3.8 43 M0 26 L 3.8 43" stroke="${C.honey}" stroke-width="1.1" stroke-linecap="round"/>
      </g>
    </g>`;
  };
  return `
  <svg class="parol-svg ${cls}" viewBox="-62 -62 124 128" aria-hidden="true" focusable="false" overflow="visible">
    <circle class="parol-glow" r="72" fill="url(#gWarm)"/>
    ${tassel(2, "r")}${tassel(3, "l")}
    <polygon points="${star(R, r)}" fill="url(#gParol)" stroke="url(#gBrass)" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="${star(R * 0.62, r * 0.62)}" fill="#fff3c4" opacity=".7" stroke="${C.brass}" stroke-width="1.2" stroke-linejoin="round"/>
    <g stroke="${C.brassDark}" stroke-width="1" opacity=".55">${spokes}</g>
    <circle r="9.5" fill="#fff5d0" stroke="url(#gBrass)" stroke-width="2.4"/>
    <circle r="4" fill="${C.honey}"/>
    ${[0, 1, 2, 3, 4]
      .map((i) => {
        const [x, y] = tip(i);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${C.brassLight}"/>`;
      })
      .join("")}
  </svg>`;
}

// ─── Christmas tree ─────────────────────────────────────────────────────

function tier(cx, top, bottom, half, scallops) {
  const w = half * 2;
  let d = `M ${cx} ${top} C ${cx + half * 0.35} ${top + (bottom - top) * 0.35}, ${cx + half * 0.8} ${bottom - 22}, ${cx + half} ${bottom - 6}`;
  for (let i = 0; i < scallops; i++) {
    const x1 = cx + half - (w * (i + 1)) / scallops;
    const xm = cx + half - (w * (i + 0.5)) / scallops;
    d += ` Q ${xm.toFixed(1)} ${bottom + 9} ${x1.toFixed(1)} ${bottom - 6}`;
  }
  d += ` C ${cx - half * 0.8} ${bottom - 22}, ${cx - half * 0.35} ${top + (bottom - top) * 0.35}, ${cx} ${top} Z`;
  return d;
}

/** Little needle strokes fanning down along a tier's scalloped hem. */
function needles(cx, bottom, half, scallops, seed) {
  const w = half * 2;
  let dark = "";
  let light = "";
  for (let i = 0; i < scallops; i++) {
    const x0 = cx + half - (w * i) / scallops;
    for (let j = 1; j < 6; j++) {
      const t = j / 6;
      const x = x0 - (w / scallops) * t;
      const y = bottom - 6 + Math.sin(t * Math.PI) * 7.5;
      const lean = (x - cx) / half;
      const len = 7 + ((i * 5 + j * 3 + seed) % 4);
      dark += `M${x.toFixed(1)} ${(y - len - 2).toFixed(1)} l ${(lean * 2.5).toFixed(1)} ${len}`;
      if ((i + j + seed) % 2) light += `M${(x + 2).toFixed(1)} ${(y - len - 6).toFixed(1)} l ${(lean * 2 + 0.6).toFixed(1)} ${(len - 2).toFixed(1)}`;
    }
  }
  return `<path d="${dark}" stroke="#123522" stroke-width="1.5" stroke-linecap="round" opacity=".55"/><path d="${light}" stroke="#6fae83" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>`;
}

/** Snow lying along the rim of each scallop, thickest in the middle, like a real dusting. */
function snowHem(cx, bottom, half, scallops, i) {
  const w = half * 2;
  let d = "";
  for (let k = 0; k < scallops; k++) {
    if ((k * 7 + i * 3) % 5 === 4) continue;
    const xa = cx + half - (w * k) / scallops - 1.5;
    const xb = cx + half - (w * (k + 1)) / scallops + 1.5;
    const xm = (xa + xb) / 2;
    // A soft pillow of snow sitting on top of the bough, its underside following the rim.
    const h = 1.5 + ((k + i) % 3) * 0.7;
    d += `M${xa.toFixed(1)} ${bottom - 6} C ${(xa - 1.5).toFixed(1)} ${(bottom - 6 - h * 1.6).toFixed(1)}, ${(xm - 4).toFixed(1)} ${(bottom - 4 - h * 1.7).toFixed(1)}, ${xm.toFixed(1)} ${(bottom - 3 - h * 1.4).toFixed(1)} C ${(xm + 4).toFixed(1)} ${(bottom - 4 - h * 1.7).toFixed(1)}, ${(xb + 1.5).toFixed(1)} ${(bottom - 6 - h * 1.6).toFixed(1)}, ${xb.toFixed(1)} ${bottom - 6} Q ${xm.toFixed(1)} ${bottom + 7} ${xa.toFixed(1)} ${bottom - 6} Z`;
  }
  return `<path d="${d}" fill="#0b1f15" opacity=".25" transform="translate(0,2)"/><path d="${d}" fill="url(#gSnowCap)"/>`;
}

/** Fir fronds poking out of a tier's sides, so the outline reads as needles, not a cut-out. */
function boughTips(cx, top, bottom, half, i) {
  let fronds = "";
  for (let j = 0; j < 4; j++) {
    const u = 0.32 + j * 0.19;
    const y = top + (bottom - top) * u;
    const w = half * (0.16 + u * 0.84);
    for (const side of [-1, 1]) {
      const x = cx + side * (w - 7);
      const len = 9 + ((i * 3 + j * 5) % 5);
      fronds += `M${x.toFixed(1)} ${(y - 6).toFixed(1)} l ${(side * len).toFixed(1)} ${(len * 0.45).toFixed(1)} l ${(-side * len * 0.45).toFixed(1)} .6 l ${(side * len * 0.35).toFixed(1)} ${(len * 0.35).toFixed(1)} l ${(-side * len * 0.9).toFixed(1)} 1.4 Z `;
    }
  }
  return `<path d="${fronds}" fill="#1b4430" stroke="${C.pineDark}" stroke-width=".6" stroke-linejoin="round"/>`;
}

/** Many tiny fairy lights scattered through the branches (static glow). */
function fairyLights() {
  let out = "";
  for (let i = 0; i < 64; i++) {
    const u = ((i * 0.618) % 1) * 0.88 + 0.08;
    const y = 70 + u * 410;
    const half = 18 + u * 150;
    const x = 180 + (((i * 0.4142) % 1) * 2 - 1) * half * 0.85;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="url(#gHalo)" opacity=".75"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" fill="#fff4cf"/>`;
  }
  return out;
}

export const TREE_VIEW = { w: 360, h: 560 };

const TREE_TIERS = [
  [180, 250, 488, 168, 7],
  [180, 170, 392, 140, 6],
  [180, 100, 292, 110, 5],
  [180, 48, 196, 76, 4],
];
const TREE_STRINGS = [
  { y: 150, half: 58, sag: 14, n: 6 },
  { y: 236, half: 92, sag: 18, n: 8 },
  { y: 332, half: 120, sag: 20, n: 9 },
  { y: 430, half: 148, sag: 22, n: 11 },
];

/** Bulb positions in tree view units: the glows are drawn by HTML on top. */
export function treeBulbs() {
  const out = [];
  for (const s of TREE_STRINGS) {
    for (let i = 0; i < s.n; i++) {
      const t = s.n === 1 ? 0.5 : i / (s.n - 1);
      out.push([180 - s.half + t * s.half * 2, s.y + Math.sin(t * Math.PI) * s.sag - (t - 0.5) * 10]);
    }
  }
  return out;
}

export function treeSVG() {
  const cx = 180;
  const tiersSvg = TREE_TIERS.map(
    ([x, t, b, h, n], i) => `
      <path d="${tier(x, t, b, h, n)}" fill="#000" opacity=".26" transform="translate(0,8)"/>
      <path d="${tier(x, t - 4, b + 3, h + 9, n + 1)}" fill="url(#gPineBack)" stroke="${C.pineDark}" stroke-width="1.2"/>
      <path d="${tier(x, t, b, h, n)}" fill="url(#gPine)" stroke="${C.pineDark}" stroke-width="1.5"/>
      <path d="${tier(x, t, b, h, n)}" fill="url(#gPineShade)"/>
      <path d="M ${x - h * 0.08} ${t + 18} C ${x - h * 0.3} ${t + (b - t) * 0.45}, ${x - h * 0.55} ${b - 30}, ${x - h * 0.72} ${b - 16}" stroke="#7fbf92" stroke-width="5" fill="none" opacity=".16" stroke-linecap="round"/>
      ${needles(x, b, h, n, i)}
      ${boughTips(x, t, b, h, i)}
      ${snowHem(x, b, h, n, i)}`
  ).join("");
  // Cords and bulb cores. The glow around each bulb is an HTML layer.
  let bulbs = "";
  let cords = "";
  let bi = 0;
  const all = treeBulbs();
  for (const s of TREE_STRINGS) {
    const pts = all.slice(bi, bi + s.n);
    cords += `<path d="M ${pts.map(([x, y]) => `${x.toFixed(1)} ${(y - 3).toFixed(1)}`).join(" L ")}" fill="none" stroke="#173322" stroke-width="1.1" opacity=".8"/>`;
    for (const [x, y] of pts) {
      bulbs += `
      <g class="tb" data-bulb="${bi}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <circle r="6" fill="#ffcf7a" opacity=".35"/>
        <path d="M0 -4.2 C 4.2 -4.2 4.8 1.6 3.6 3.8 C 2.5 5.6 -2.5 5.6 -3.6 3.8 C -4.8 1.6 -4.2 -4.2 0 -4.2 Z" fill="url(#gParol)"/>
        <ellipse cx="-1.2" cy="-.9" rx="1.1" ry="1.7" fill="#fffbe9" opacity=".9"/>
      </g>`;
      bi++;
    }
  }
  const star5 = (r) => {
    const p = [];
    for (let k = 0; k < 10; k++) {
      const ang = (-90 + k * 36) * (Math.PI / 180);
      const rr = k % 2 ? r * 0.42 : r;
      p.push(`${(Math.cos(ang) * rr).toFixed(2)},${(Math.sin(ang) * rr).toFixed(2)}`);
    }
    return p.join(" ");
  };
  const baubles = [
    [128, 272, 1], [240, 302, 1], [150, 404, 0], [262, 410, 1], [206, 190, 1], [96, 458, 1], [272, 466, 0], [114, 200, 0], [228, 240, 1], [180, 330, 1],
  ]
    .map(
      ([x, y, red]) => `<g transform="translate(${x},${y})">
        <rect x="-2.2" y="-11.5" width="4.4" height="4" rx=".8" fill="url(#gBrassV)"/>
        <circle r="9" fill="${red ? "#a3142c" : C.brass}"/>
        ${red ? `<polygon points="${star5(4.6)}" fill="none" stroke="#f3d27a" stroke-width=".9" stroke-linejoin="round"/><path d="M-9 0 q 9 3.5 18 0" fill="none" stroke="#f3d27a" stroke-width=".6" opacity=".7"/>` : ""}
        <circle r="9" fill="url(#gBauble)" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>
      </g>`
    )
    .join("");
  // The red ribbon garland: comes down from the parol, winds across the
  // tree, and ends at the gift below — the same ribbon that ties it.
  const garland =
    "M 196 76 C 236 104, 230 130, 170 138 C 110 146, 112 176, 150 196 C 196 220, 262 214, 268 256 C 272 292, 200 296, 150 300 C 92 304, 72 336, 120 362 C 170 388, 268 366, 286 404 C 300 436, 232 452, 196 470 C 176 482, 178 500, 182 512";
  return `
  <svg class="tree-svg" viewBox="0 0 ${TREE_VIEW.w} ${TREE_VIEW.h}" aria-hidden="true" focusable="false">
    <path d="M6 548 C 30 520 100 512 180 514 C 260 512 330 520 354 548 C 330 560 260 562 180 562 C 100 562 30 560 6 548 Z" fill="url(#gMound)"/>
    <path d="M24 534 C 70 518 130 514 180 516 C 236 514 296 518 336 534" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="180" cy="528" rx="150" ry="16" fill="url(#gWarm)" opacity=".35"/>
    <ellipse cx="180" cy="526" rx="120" ry="10" fill="#000" opacity=".16"/>
    <rect x="164" y="470" width="32" height="54" rx="3" fill="url(#gWoodSide)" stroke="${C.woodDark}" stroke-width="1.4"/>
    <path d="M172 476 v 44 M 186 480 v 38" stroke="#2e170a" stroke-width=".8" opacity=".35"/>
    <!-- velvet tree skirt with a brass trim -->
    <path d="M86 522 Q 130 506 180 508 Q 230 506 274 522 Q 228 540 180 538 Q 132 540 86 522 Z" fill="url(#gSkirt)" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <path d="M90 523 Q 132 538 180 536 Q 228 538 270 523" fill="none" stroke="${C.brassLight}" stroke-width="1.2" stroke-dasharray="1 3" stroke-linecap="round" opacity=".9"/>
    <g class="tree-body">${tiersSvg}</g>
    <g class="tree-fairy">${fairyLights()}</g>
    <g class="tree-baubles">${baubles}</g>
    <g class="tree-lights">${cords}${bulbs}</g>
    <g class="garland">
      <path class="garland-shadow" d="${garland}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="9" stroke-linecap="round" transform="translate(1.5,3)"/>
      <path class="garland-edge" d="${garland}" fill="none" stroke="#5e0c1d" stroke-width="7.8" stroke-linecap="round"/>
      <path class="garland-main" d="${garland}" fill="none" stroke="url(#gRibbon)" stroke-width="6.2" stroke-linecap="round"/>
      <path class="garland-stitch" d="${garland}" fill="none" stroke="#ffc4cd" stroke-width="1.5" stroke-linecap="round" opacity=".5" transform="translate(-.5,-1.5)"/>
    </g>
  </svg>`;
}

/** Red gift with a gold bow. Groups: g-body, g-lid, g-bow, g-glow. */
export function giftSVG(cls = "") {
  return `
  <svg class="gift-svg ${cls}" viewBox="-72 -104 144 128" aria-hidden="true" focusable="false" overflow="visible">
    <ellipse class="g-glow" cx="0" cy="-44" rx="70" ry="54" fill="url(#gWarm)"/>
    <ellipse cx="0" cy="20" rx="62" ry="7" fill="#000" opacity=".28"/>
    <g class="g-body">
      <path d="M-52 -40 L -44 -53 H 44 L 52 -40 Z" fill="#4d0a17" stroke="${C.cranberryDark}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M-46 -41 L -40 -51 H 40 L 46 -41 Z" fill="#ffd98a" opacity=".85"/>
      <path d="M-38 -44 q 9 -13 18 -3 q 8 -12 19 -1 q 9 -11 19 0 q 9 -9 19 4 Z" fill="#fffaf0" stroke="#e6d3ab" stroke-width=".9"/>
      <rect x="-52" y="-42" width="104" height="62" rx="4" fill="url(#gVelvetV)" stroke="${C.cranberryDark}" stroke-width="1.6"/>
      <rect x="-52" y="-42" width="104" height="10" fill="#000" opacity=".16"/>
      <rect x="-52" y="-16" width="104" height="13" fill="url(#gBrassV)"/>
      <path d="M-52 -16 H 52 M -52 -3 H 52" stroke="${C.brassDark}" stroke-width="1"/><path d="M-52 -12 H 52" stroke="#fff3c4" stroke-width="1.2" opacity=".6"/>
      <rect x="-8" y="-42" width="16" height="62" fill="url(#gBrass)"/>
      <path d="M-8 -42 V 20 M 8 -42 V 20" stroke="${C.brass}" stroke-width="1.4"/>
      <path d="M-48 -38 H 48 M -48 16 H 48" stroke="#e46b7e" stroke-width=".9" stroke-dasharray="2.5 3" opacity=".6"/>
    </g>
    <g class="g-lid-wrap" transform="translate(0,-42)">
      <g class="g-lid">
        <rect x="-57" y="-16" width="114" height="18" rx="3.5" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.6"/>
        <rect x="-8" y="-16" width="16" height="18" fill="url(#gBrass)"/>
        <path d="M-8 -16 V 2 M 8 -16 V 2" stroke="${C.brass}" stroke-width="1.4"/>
        <path d="M-53 -12 H 53" stroke="#e46b7e" stroke-width=".9" stroke-dasharray="2.5 3" opacity=".6"/>
        <g transform="translate(0,-16)">
          <g class="g-bow">
            <g class="g-loop g-loop-l"><path d="M0 0 C -10 -26 -40 -26 -36 -6 C -34 6 -14 6 0 0 Z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1.4"/><path d="M-6 -4 C -14 -14 -26 -16 -28 -8" stroke="#fff3c4" stroke-width="1.4" fill="none" opacity=".7"/></g>
            <g class="g-loop g-loop-r"><path d="M0 0 C 10 -26 40 -26 36 -6 C 34 6 14 6 0 0 Z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1.4"/><path d="M6 -4 C 14 -14 26 -16 28 -8" stroke="#fff3c4" stroke-width="1.4" fill="none" opacity=".7"/></g>
            <g class="g-tail g-tail-l"><path d="M-2 2 C -10 12 -18 20 -26 30 L -18 30 L -16 38 C -8 26 -2 14 2 4 Z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1.2"/></g>
            <g class="g-tail g-tail-r"><path d="M2 2 C 10 12 18 20 26 30 L 18 30 L 16 38 C 8 26 2 14 -2 4 Z" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1.2"/></g>
            <ellipse class="g-knot" rx="7" ry="6" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width="1.4"/>
          </g>
        </g>
      </g>
    </g>
  </svg>`;
}

/** Ivory envelope with a cranberry heart seal. */
export function envelopeSVG() {
  return `
  <svg class="env-svg" viewBox="0 0 220 150" aria-hidden="true" focusable="false" overflow="visible">
    <rect class="env-paper" x="14" y="10" width="192" height="120" rx="4" fill="#fffdf6" stroke="#e5d6b4"/>
    <path class="env-lines" d="M34 34 H 150 M 34 48 H 170 M 34 62 H 140" stroke="#c8b796" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <rect x="4" y="20" width="212" height="126" rx="6" fill="${C.ivory}" stroke="#d9c69e" stroke-width="1.6"/>
    <path d="M4 146 L 110 78 L 216 146" fill="#f4ead2" stroke="#d9c69e" stroke-width="1.4"/>
    <path d="M4 20 L 110 92 L 216 20" fill="none" stroke="#e2d2ae" stroke-width="1.2"/>
    <g class="env-flap-wrap">
      <path class="env-flap" d="M4 20 L 110 94 L 216 20 Z" fill="#f7eedb" stroke="#d9c69e" stroke-width="1.6" stroke-linejoin="round"/>
    </g>
    <g class="env-seal" transform="translate(110,92)">
      <circle r="17" fill="${C.cranberry}" stroke="${C.cranberryDark}" stroke-width="2"/>
      <circle r="13" fill="none" stroke="${C.cranberryLight}" stroke-width="1.2" opacity=".8"/>
      <path d="M0 8 C -10 1 -12 -4 -9 -7 C -6 -10 -2 -8 0 -5 C 2 -8 6 -10 9 -7 C 12 -4 10 1 0 8 Z" fill="${C.cranberryLight}" stroke="#4d0a17" stroke-width="1"/>
    </g>
  </svg>`;
}

export function hollySVG() {
  return `
  <svg class="holly" viewBox="0 0 90 70" aria-hidden="true" focusable="false">
    <path d="M44 36 C 30 20 14 22 6 30 C 12 32 12 38 8 42 C 16 42 18 48 16 54 C 26 48 36 46 44 36 Z" fill="#2f6b4a" stroke="#173a29" stroke-width="1.4"/>
    <path d="M44 36 C 22 38 12 44 8 42" stroke="#173a29" stroke-width="1" fill="none"/>
    <path d="M46 34 C 58 14 76 12 86 18 C 80 22 82 28 86 32 C 78 34 78 40 80 46 C 68 42 56 44 46 34 Z" fill="#3c7c58" stroke="#173a29" stroke-width="1.4"/>
    <path d="M46 34 C 64 28 76 26 86 18" stroke="#173a29" stroke-width="1" fill="none"/>
    <circle cx="44" cy="40" r="6" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <circle cx="53" cy="44" r="5.5" fill="${C.cranberry}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <circle cx="40" cy="49" r="5" fill="${C.cranberry}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <circle cx="42.5" cy="38" r="1.6" fill="#fff" opacity=".7"/>
  </svg>`;
}

export function bowSVG() {
  return `
  <svg class="bow-svg" viewBox="-24 -14 48 30" aria-hidden="true" focusable="false">
    <path d="M0 0 C -6 -12 -22 -12 -20 -2 C -19 6 -6 5 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.3"/>
    <path d="M0 0 C 6 -12 22 -12 20 -2 C 19 6 6 5 0 0 Z" fill="url(#gVelvet)" stroke="${C.cranberryDark}" stroke-width="1.3"/>
    <path d="M-2 2 L -9 14 L -3 12 L 0 16 L 2 3 Z M 2 2 L 9 14 L 3 12 L 0 16 Z" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width="1"/>
    <circle r="4.2" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
  </svg>`;
}

/** Hand-drawn camera + two little hearts, for the blank invitation frame. */
export function cameraDoodleSVG() {
  return `
  <svg class="camera-doodle" viewBox="0 0 120 90" aria-hidden="true" focusable="false">
    <g fill="none" stroke="#7a5a44" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M30 34 q -1 -6 6 -7 l 10 -1 l 5 -8 q 2 -3 6 -3 l 12 0 q 4 0 6 3 l 4 8 l 10 1 q 7 1 6 8 l -1 28 q 0 6 -7 6 l -50 1 q -7 0 -7 -6 z"/>
      <circle cx="60" cy="47" r="13"/>
      <circle cx="60" cy="47" r="6.5"/>
      <path d="M38 37 h 7"/>
    </g>
    <path d="M90 18 c -4 -5 -10 -1 -7 4 l 7 7 l 7 -7 c 3 -5 -3 -9 -7 -4 z" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
    <path d="M24 64 c -3 -4 -8 -1 -6 3 l 6 6 l 6 -6 c 2 -4 -3 -7 -6 -3 z" fill="${C.cranberry}" stroke="${C.cranberryDark}" stroke-width="1.2"/>
  </svg>`;
}

// ─── Pose (cheek to cheek) ──────────────────────────────────────────────

export function poseBearsSVG(cls = "") {
  const caramel = bearFront({ kind: "caramel", accessory: "scarf", eyeSets: "all", cls: "pose-caramel" });
  const cream = bearFront({ kind: "cream", accessory: "bow", eyeSets: "all", cls: "pose-cream" });
  return `
  <svg class="pose-svg ${cls}" viewBox="-104 -148 208 160" aria-hidden="true" focusable="false" overflow="visible">
    <g transform="translate(-44,0)"><g class="pose-l">${caramel}</g></g>
    <g transform="translate(44,0)"><g class="pose-r">${cream}</g></g>
  </svg>`;
}

/** A static mini illustrated print of the two bears (blink or smile). */
export function miniPrintArt(variant) {
  const blink = variant === "blink";
  const caramel = bearFront({ kind: "caramel", accessory: "scarf", eyes: blink ? "closed" : "happy" });
  const cream = bearFront({ kind: "cream", accessory: "bow", eyes: blink ? "open" : "happy" });
  const lights = Array.from({ length: 9 }, (_, i) => {
    const x = -100 + i * 25;
    const y = -138 + Math.sin(i * 1.3) * 4;
    return `<circle cx="${x}" cy="${y}" r="3.2" fill="${C.honey}"/><circle cx="${x}" cy="${y}" r="9" fill="url(#gHalo)" opacity=".7"/>`;
  }).join("");
  return `
  <svg class="mini-art" viewBox="-120 -160 240 180" aria-hidden="true" focusable="false">
    <rect x="-120" y="-160" width="240" height="180" fill="#5a1222"/>
    <path d="M-120 -160 h 240 v 180 h -240 z" fill="url(#gVelvetV)" opacity=".55"/>
    <path d="M-120 -142 Q 0 -126 120 -142" stroke="#2a1a12" stroke-width="1.2" fill="none"/>
    ${lights}
    <rect x="-120" y="4" width="240" height="16" fill="#3a0b16" opacity=".5"/>
    <g transform="translate(-30,8) rotate(9)">${caramel}</g>
    <g transform="translate(30,8) rotate(-9)">${cream}</g>
    ${blink ? "" : `<path d="M0 -128 c -5 -7 -14 -2 -10 5 l 10 9 l 10 -9 c 4 -7 -5 -12 -10 -5 z" fill="${C.cranberryLight}"/>`}
  </svg>`;
}

// ─── Wish scene ─────────────────────────────────────────────────────────

/** Heart drawn in sparkling stars, with a faint golden thread that draws in. */
export function heartConstellationSVG() {
  const heart = (t) => {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return [150 + x * 6.2, 112 + y * 6.2];
  };
  const line = [];
  for (let i = 0; i <= 96; i++) line.push(heart((i / 96) * Math.PI * 2));
  const d = `M ${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ")} Z`;
  // Dense sparkle dust along the outline; every 6th dot is a bigger star.
  const N = 60;
  const dots = Array.from({ length: N }, (_, i) => {
    const [x, y] = heart((i / N) * Math.PI * 2);
    const jx = ((i * 37) % 7) / 3 - 1;
    const jy = ((i * 53) % 7) / 3 - 1;
    const px = (x + jx).toFixed(1);
    const py = (y + jy).toFixed(1);
    if (i % 6 === 0) {
      return `
      <g transform="translate(${px},${py})"><g class="hdot" style="--i:${i}"><g class="cstar cs${(i / 6) % 3}">
        <circle r="11" fill="url(#gHalo)"/>
        <path d="M0 -6 L 1.2 -1.2 L 6 0 L 1.2 1.2 L 0 6 L -1.2 1.2 L -6 0 L -1.2 -1.2 Z" fill="#fff6d6"/>
      </g></g></g>`;
    }
    return `<g class="hdot" style="--i:${i}"><circle cx="${px}" cy="${py}" r="3.6" fill="url(#gHalo)" opacity=".7"/><circle cx="${px}" cy="${py}" r="${(0.9 + (i % 3) * 0.35).toFixed(2)}" fill="#fff3cc"/></g>`;
  }).join("");
  return `
  <svg class="heart-svg" viewBox="0 0 300 230" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <path class="heart-line-glow" d="${d}" fill="none" stroke="${C.honey}" stroke-width="7" stroke-linejoin="round" opacity=".14"/>
    <path class="heart-line" d="${d}" fill="none" stroke="#ffe3a0" stroke-width="1.1" stroke-linejoin="round" opacity=".55"/>
    ${dots}
  </svg>`;
}

/** A glowing star lantern (small parol) hanging from the cabin porch. */
function starLantern() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 ? 4.4 : 10.5;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return `
    <circle r="26" fill="url(#gWarm)"/>
    <polygon points="${pts.join(" ")}" fill="url(#gParol)" stroke="${C.brass}" stroke-width="1" stroke-linejoin="round"/>
    <circle r="2.4" fill="#fffbe6"/>
    <path d="M-3 9 v 9 M 3 9 v 9" stroke="${C.honey}" stroke-width="1.4" stroke-linecap="round"/>`;
}

/** Snowy ground, a log cabin with warm windows, a bench, and the two bears. */
export function wishLandSVG() {
  // String lights along the eaves.
  const eave = inGroups(Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const x = -62 + t * 124;
    const y = -14 - (1 - Math.abs(t - 0.5) * 2) * 58 + 3;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="url(#gHalo)" opacity=".75"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${i % 3 === 1 ? C.cranberryLight : C.honeyLight}"/>`;
  }), 3, "hl");
  // Log walls: rounded horizontal logs.
  const logs = Array.from({ length: 6 }, (_, i) => {
    const y = -22 + i * 9.33;
    return `<rect x="-52" y="${y.toFixed(1)}" width="104" height="9.33" rx="4.6" fill="url(#gLog)" stroke="#2a1306" stroke-width=".6"/><ellipse cx="-50" cy="${(y + 4.66).toFixed(1)}" rx="3" ry="4" fill="#b98250" stroke="#3a1c08" stroke-width=".6"/><ellipse cx="50" cy="${(y + 4.66).toFixed(1)}" rx="3" ry="4" fill="#9a6538" stroke="#3a1c08" stroke-width=".6"/>`;
  }).join("");
  const win = (x) => `
        <circle cx="${x}" cy="-1" r="20" fill="url(#gWarm)" opacity=".55"/>
        <rect x="${x - 11}" y="-12" width="22" height="20" rx="1.5" fill="url(#gWindow)" stroke="#2a1306" stroke-width="2"/>
        <path d="M${x - 11} -12 q 5.5 8 1.8 20 L ${x - 11} 8 Z M ${x + 11} -12 q -5.5 8 -1.8 20 L ${x + 11} 8 Z" fill="#b8283f" opacity=".85"/>
        <path d="M${x} -12 V 8 M ${x - 11} -2 H ${x + 11}" stroke="#2a1306" stroke-width="1.3"/>
        <rect x="${x - 13}" y="8" width="26" height="4" rx="1" fill="#5b331a"/>
        <path d="M${x - 13} 8.5 q 6.5 -3 13 0 q 6.5 -3 13 0" fill="#f4f7fb"/>`;
  // Two sets of footprints wandering from the porch to the bench.
  const steps = (dx) =>
    Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      const x = 262 - t * 92 + Math.sin(t * 5) * 5 + dx;
      const y = 182 + t * 28;
      const side = i % 2 ? 2.4 : -2.4;
      const sc = 0.8 + t * 0.5;
      return `<ellipse cx="${(x + side).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(2.1 * sc).toFixed(2)}" ry="${(1.1 * sc).toFixed(2)}" transform="rotate(-36 ${(x + side).toFixed(1)} ${y.toFixed(1)})"/>`;
    }).join("");
  const sparkle = inGroups(Array.from({ length: 24 }, (_, i) => {
    const x = (i * 67) % 360;
    const y = 172 + ((i * 31) % 56);
    return `<circle cx="${x}" cy="${y}" r="${(0.7 + (i % 3) * 0.3).toFixed(1)}" fill="#fff"/>`;
  }), 3, "sn");
  return `
  <svg class="land-svg" viewBox="0 0 360 230" aria-hidden="true" focusable="false" overflow="visible">
    <!-- distant mountains with snowy peaks -->
    <path d="M-900 160 L -900 112 L -800 84 L -690 116 L -590 78 L -480 112 L -390 88 L -290 118 L -190 80 L -80 118 L -20 84 L 20 104 L 70 66 L 120 100 L 160 82 L 210 108 L 260 74 L 320 102 L 360 86 L 440 118 L 540 84 L 650 114 L 760 80 L 900 112 L 900 160 Z" fill="#34497a"/>
    <path d="M58 74 L 70 66 L 84 76 L 76 74 L 70 79 L 64 74 Z M 250 81 L 260 74 L 272 83 L 264 81 L 258 85 Z M -28 89 L -20 84 L -12 89 Z" fill="#c9d6ea" opacity=".6"/>
    <path d="M-900 140 Q -480 112 -60 136 Q 30 104 120 120 T 300 110 T 440 118 L 900 126 L 900 260 L -900 260 Z" fill="url(#gHillFar)" opacity=".85"/>
    ${flockedPine(14, 132, 0.62, { tone: "#1a3b33", snow: "#dfe8f5" })}
    ${flockedPine(44, 138, 0.5, { tone: "#1a3b33", snow: "#dfe8f5" })}
    ${flockedPine(344, 136, 0.7, { tone: "#1a3b33", snow: "#dfe8f5" })}
    <path d="M-900 150 Q -480 134 -40 146 Q 80 120 200 132 T 400 128 L 900 136 L 900 260 L -900 260 Z" fill="#c9d6ea" opacity=".55"/>
    <!-- warm light spilling from the cabin onto the snow -->
    <ellipse cx="262" cy="172" rx="110" ry="24" fill="url(#gWarm)" opacity=".6"/>
    <g class="house" transform="translate(268,140)">
      <g class="smoke" transform="translate(31,-80)">
        <circle class="puff p1" r="6" fill="url(#gSmoke)" opacity="0"/>
        <circle class="puff p2" r="8" fill="url(#gSmoke)" opacity="0"/>
        <circle class="puff p3" r="10" fill="url(#gSmoke)" opacity="0"/>
      </g>
      <!-- chimney (behind the roof) -->
      <rect x="25" y="-74" width="13" height="30" fill="#5b3a2a" stroke="#2a1306" stroke-width="1"/>
      <path d="M25 -66 h 13 M 25 -58 h 13" stroke="#2a1306" stroke-width=".7" opacity=".6"/>
      <rect x="23" y="-78" width="17" height="5" rx="2.5" fill="#f4f7fb" stroke="#b9c6da" stroke-width=".8"/>
      <!-- gable with vertical planks and a little round window -->
      <path d="M-50 -22 L 0 -64 L 50 -22 Z" fill="url(#gLog)" stroke="#2a1306" stroke-width="1"/>
      <path d="M-30 -22 V -39 M -15 -22 V -51 M 15 -22 V -51 M 30 -22 V -39" stroke="#2a1306" stroke-width=".8" opacity=".55"/>
      <circle cx="0" cy="-37" r="11" fill="url(#gWarm)" opacity=".7"/>
      <circle cx="0" cy="-37" r="6" fill="url(#gWindow)" stroke="#2a1306" stroke-width="1.6"/>
      <path d="M0 -43 V -31 M -6 -37 H 6" stroke="#2a1306" stroke-width="1"/>
      <!-- log walls -->
      ${logs}
      <!-- windows with warm light and red curtains -->
      <g class="win">${win(-29)}${win(29)}</g>
      <!-- door with a wreath -->
      <path d="M-10 34 V 10 a 10 10 0 0 1 20 0 V 34 Z" fill="#6e3a1c" stroke="#2a1306" stroke-width="1.4"/>
      <path d="M-5 32 V 12 M 0 32 V 8 M 5 32 V 12" stroke="#2a1306" stroke-width=".7" opacity=".5"/>
      <circle cx="0" cy="17" r="5.2" fill="none" stroke="#2f6b4a" stroke-width="2.8"/>
      <circle cx="0" cy="12.6" r="1.5" fill="${C.cranberryLight}"/>
      <circle cx="6" cy="24" r="1.2" fill="${C.brassLight}"/>
      <path d="M-15 35 H 15 M -18 39 H 18" stroke="#6e4122" stroke-width="3.2" stroke-linecap="round"/>
      <!-- star lantern on an iron bracket -->
      <path d="M-50 -10 H -62 M -58 -10 l -4 4" stroke="#2a1306" stroke-width="1.4" fill="none"/>
      <path d="M-62 -10 V -3" stroke="#2a1306" stroke-width=".8"/>
      <g transform="translate(-62,6) scale(.8)">${starLantern()}</g>
      <!-- steep roof with a thick snow cap and icicles -->
      <path d="M0 -72 L -66 -17 L -60 -12 L 0 -62 L 60 -12 L 66 -17 Z" fill="#3e200c" stroke="#1f0e04" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M-70 -17 L 0 -79 L 70 -17 Q 66 -12 62 -15 Q 58 -10 54 -15 L 0 -66 L -54 -15 Q -58 -10 -62 -15 Q -66 -12 -70 -17 Z" fill="#f4f7fb" stroke="#b9c6da" stroke-width="1" stroke-linejoin="round"/>
      <path d="M-40 -42 L 0 -76 L 40 -42" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
      <path d="M-44 -33 l 1.2 6 1.2 -6 M -24 -50 l 1 4.5 1 -4.5 M 22 -51 l 1 5 1 -5 M 42 -34 l 1.2 5.5 1.2 -5.5" fill="#e8f1ff" stroke="#b9c6da" stroke-width=".5"/>
      ${eave}
      <!-- snow drifted against the walls -->
      <path d="M-58 36 Q -50 26 -38 32 Q -28 28 -16 34 L 16 34 Q 28 28 40 32 Q 50 26 58 36 Z" fill="#f4f7fb" opacity=".95"/>
    </g>
    <path d="M-400 182 Q 90 150 200 166 T 400 160 L 800 160 L 800 900 L -400 900 Z" fill="url(#gNightSnow)"/>
    <path d="M-400 182 Q 90 150 200 166 T 400 160 L 800 160 L 800 170 L 400 170 Q 300 176 200 174 Q 90 160 -400 192 Z" fill="#fff" opacity=".55"/>
    <ellipse cx="258" cy="176" rx="76" ry="10" fill="#ffcf86" opacity=".24"/>
    <g fill="#8094b8" opacity=".55">${steps(-3)}${steps(5)}</g>
    <!-- rustic wooden bench under the bears -->
    <g class="bench">
      <ellipse cx="119" cy="240" rx="80" ry="8" fill="#0b1630" opacity=".25"/>
      <rect x="62" y="218" width="8" height="22" fill="url(#gLog)" stroke="#2a1306" stroke-width=".8"/>
      <rect x="168" y="218" width="8" height="22" fill="url(#gLog)" stroke="#2a1306" stroke-width=".8"/>
      <rect x="44" y="210" width="150" height="10" rx="2.5" fill="url(#gLog)" stroke="#2a1306" stroke-width="1"/>
      <path d="M48 213 H 190" stroke="#2a1306" stroke-width=".7" opacity=".5"/>
      <path d="M44 210 q 33 -4 66 -1 q 42 -3 84 1 l 0 3 q -42 -3 -84 0 q -33 -3 -66 1 Z" fill="#f4f8ff" opacity=".9"/>
    </g>
    <path d="M10 194 q 30 -8 60 -2 M 280 188 q 30 -6 58 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>
    ${sparkle}
  </svg>`;
}

/** The two bears from behind, heads together, his arm around her, sharing one scarf (tap target). */
export function wishBearsSVG() {
  const him = bearBack("caramel");
  const her = bearBack("cream");
  const left = (part) => `<g transform="translate(-35,0) rotate(4)"><g class="wb-l">${part}</g></g>`;
  const right = (part) => `<g transform="translate(35,0) rotate(-4)"><g class="wb-r">${part}</g></g>`;
  const k = BEARS.caramel;
  const armPath = "M16 -50 C 40 -36 64 -29 86 -34";
  const arm = `
    <path d="${armPath}" fill="none" stroke="#3a2010" stroke-opacity=".22" stroke-width="17" stroke-linecap="round" transform="translate(0,4)"/>
    <path d="${armPath}" fill="none" stroke="${k.dark}" stroke-width="18" stroke-linecap="round"/>
    <path d="${armPath}" fill="none" stroke="${k.fur}" stroke-width="15.6" stroke-linecap="round"/>
    <path d="${armPath}" fill="none" stroke="${k.shade}" stroke-width="6" stroke-linecap="round" opacity=".5" transform="translate(0,4.4)"/>
    <path d="${armPath}" fill="none" stroke="url(#pFelt)" stroke-width="15.6" stroke-linecap="round"/>
    <path d="${armPath}" fill="none" stroke="${k.hi}" stroke-width="5" stroke-linecap="round" opacity=".55" transform="translate(0,-3.4)"/>
    <path d="M86.5 -38.6 q 3.4 .4 5.6 -.8 M 87 -34 q 4 .5 6.6 -.4 M 86.5 -29.4 q 3.4 .6 5.6 .2" fill="none" stroke="${k.dark}" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>`;
  // The scarf goes round both necks; the heads, drawn after it, rest on its upper edge.
  const band = "M-50 -84 C -60 -80 -61 -66 -53 -60 C -42 -50 -16 -47 0 -56 C 16 -47 42 -50 53 -60 C 61 -66 60 -80 50 -84 Z";
  const tail = "M-46 -56 C -48 -44 -48 -34 -47 -21 L -31 -20 C -31 -32 -31 -43 -31 -53 Z";
  const fringe = Array.from({ length: 6 }, (_, i) => `M${(-45.6 + i * 2.7).toFixed(1)} -21 q ${i % 2 ? 0.8 : -0.8} 4 ${((i % 3) * 0.4 - 0.4).toFixed(1)} ${8 + (i % 3)}`).join(" ");
  return `
  <svg class="wish-bears-svg" viewBox="-76 -150 152 158" aria-hidden="true" focusable="false" overflow="visible">
    <g class="wish-bears">
      <ellipse cx="0" cy="0" rx="64" ry="3.4" fill="#0b1630" opacity=".2"/>
      ${right(her.body)}${left(arm)}${left(him.body)}
      <g class="shared-scarf">
        <path d="${band}" fill="#2b0710" opacity=".25" transform="translate(0,3.5)"/>
        <path d="${tail}" fill="#2b0710" opacity=".25" transform="translate(2,2.5)"/>
        <path d="${tail}" fill="url(#gRibbon)" stroke="${C.cranberryDark}" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${tail}" fill="url(#pCable)"/>
        <path d="M-47.4 -32 L -31 -31 M -47.3 -27 L -31 -26" stroke="${C.ivory}" stroke-width="2.2" opacity=".85"/>
        <path d="${fringe}" fill="none" stroke="${C.cranberry}" stroke-width="2.3" stroke-linecap="round"/>
        <path d="${band}" fill="url(#gVelvetV)" stroke="${C.cranberryDark}" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="${band}" fill="url(#pCable)"/>
        <path d="M-55 -66 C -43 -55 -16 -52 0 -61 C 16 -52 43 -55 55 -66" fill="none" stroke="#ffb0bc" stroke-width="1.8" stroke-linecap="round" opacity=".35"/>
      </g>
      ${left(him.head)}${right(her.head)}
    </g>
  </svg>`;
}

// ─── Illustrated stand-in memories (used only when there are no photos) ─

const svgUri = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);

function memoryFrame(inner, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="640" height="480">
    ${sharedDefs().replace(/<svg[^>]*>|<\/svg>/g, "")}
    <rect width="320" height="240" fill="${bg}"/>
    ${inner}
  </svg>`;
}

export function illustratedMemories() {
  const lights = Array.from({ length: 10 }, (_, i) => {
    const x = 14 + i * 33;
    const y = 22 + Math.sin(i * 1.1) * 5;
    return `<circle cx="${x}" cy="${y}" r="14" fill="url(#gHalo)"/><circle cx="${x}" cy="${y}" r="4" fill="${C.honey}"/>`;
  }).join("");
  const snow = Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 71) % 320}" cy="${(i * 37) % 150}" r="${1 + (i % 3) * 0.6}" fill="#fff" opacity=".8"/>`).join("");

  const one = memoryFrame(
    `<rect width="320" height="240" fill="#1b2c4f"/>
     <path d="M0 12 Q 160 34 320 12" stroke="#16241b" stroke-width="1.4" fill="none"/>${lights}
     <path d="M0 196 Q 160 176 320 196 V 240 H 0 Z" fill="url(#gSnow)"/>
     <g transform="translate(160,232) scale(1.55)">${bearFront({ kind: "cream", eyes: "happy" })}</g>`,
    "#1b2c4f"
  );
  const two = memoryFrame(
    `<rect width="320" height="240" fill="#173a2a"/>${snow}
     <g transform="translate(262,206) scale(.9)">
       <path d="M0 -110 L 34 -40 L 18 -40 L 44 0 L -44 0 L -18 -40 L -34 -40 Z" fill="url(#gPine)" stroke="${C.pineDark}" stroke-width="1.6"/>
       <circle cx="-10" cy="-50" r="3" fill="${C.honey}"/><circle cx="12" cy="-30" r="3" fill="${C.honey}"/><circle cx="-18" cy="-12" r="3" fill="${C.honey}"/><circle cx="20" cy="-8" r="3" fill="${C.honey}"/>
       <path d="M0 -122 l3 6 6.6 .6 -5 4.4 1.5 6.5 -6.1 -3.5 -6.1 3.5 1.5 -6.5 -5 -4.4 6.6 -.6 z" fill="${C.honey}"/>
     </g>
     <path d="M0 200 Q 160 186 320 200 V 240 H 0 Z" fill="url(#gSnow)"/>
     <g transform="translate(88,222) scale(1.05)">${bearFront({ kind: "caramel", eyes: "happy" })}</g>
     <g transform="translate(168,222) scale(1.05)">${bearFront({ kind: "cream", eyes: "happy" })}</g>`,
    "#173a2a"
  );
  const mug = (x) =>
    `<g transform="translate(${x},0)"><rect x="-11" y="-20" width="22" height="22" rx="4" fill="${C.ivory}" stroke="#b9a37a" stroke-width="1.4"/><path d="M11 -14 q 9 0 9 7 q 0 7 -9 7" fill="none" stroke="#b9a37a" stroke-width="2.4"/><path d="M-5 -26 q 3 -5 0 -9 M 3 -26 q 3 -5 0 -9" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
  const three = memoryFrame(
    `<rect width="320" height="240" fill="#4a1220"/>
     <path d="M0 0 h 320 v 240 h -320 z" fill="url(#gVelvetV)" opacity=".45"/>
     <circle cx="160" cy="90" r="90" fill="url(#gWarm)" opacity=".5"/>
     <path d="M160 44 c -8 -12 -26 -4 -18 10 l 18 16 l 18 -16 c 8 -14 -10 -22 -18 -10 z" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width="1.4"/>
     <rect x="0" y="206" width="320" height="34" fill="${C.wood}"/>
     <g transform="translate(112,228) scale(1.05)">${bearFront({ kind: "caramel", eyes: "happy", slot: `<g transform="translate(0,-26)">${mug(0)}</g>` })}</g>
     <g transform="translate(208,228) scale(1.05)">${bearFront({ kind: "cream", eyes: "happy", slot: `<g transform="translate(0,-26)">${mug(0)}</g>` })}</g>`,
    "#4a1220"
  );
  return [one, two, three].map((s) => ({ src: svgUri(s), width: 640, height: 480 }));
}

// ─── Scenery behind the scenes ──────────────────────────────────────────

/** A full moon with a soft halo, high over the forest. */
export function moonSVG() {
  return `
  <svg class="moon" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false" overflow="visible">
    <defs>
      <radialGradient id="gMoon" cx=".38" cy=".34" r=".75">
        <stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#fbeecb"/><stop offset="1" stop-color="#d9c598"/>
      </radialGradient>
    </defs>
    <circle r="96" fill="url(#gMoonGlow)"/>
    <circle r="27" fill="url(#gMoon)"/>
    <g fill="#d3bd8d" opacity=".42"><circle cx="-9" cy="-6" r="5.4"/><circle cx="8" cy="5" r="7"/><circle cx="-6" cy="12" r="3.4"/><circle cx="11" cy="-12" r="3"/><circle cx="-17" cy="5" r="2.2"/></g>
  </svg>`;
}

/** Pines on both sides of the tree, standing on rolling snow that reaches the bottom of the screen. */
export function forestSVG() {
  const cluster = (cls) => {
    const far = [[52, 176, 0.92], [96, 184, 0.72], [132, 188, 0.5]]
      .map(([x, y, s]) => flockedPine(x, y, s, { tone: "#1b3a46", snow: "#a9bdd9" }))
      .join("");
    const near = [[16, 196, 1.5], [74, 198, 0.9]]
      .map(([x, y, s]) => flockedPine(x, y, s, { tone: "#173a30", snow: "#e3ecf9" }))
      .join("");
    return `<svg class="forest ${cls}" viewBox="0 0 160 200" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">${far}${near}</svg>`;
  };
  return `
  ${cluster("forest-l")}${cluster("forest-r")}
  <svg class="forest-ground" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="gGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e8effa"/><stop offset=".3" stop-color="#c3d1e9"/><stop offset="1" stop-color="#7f95bf"/>
      </linearGradient>
      <linearGradient id="gGround2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7faff"/><stop offset=".4" stop-color="#cfdbef"/><stop offset="1" stop-color="#8fa4ca"/>
      </linearGradient>
    </defs>
    <path d="M0 14 C 60 -2 120 4 190 10 S 330 -4 400 12 L 400 200 L 0 200 Z" fill="url(#gGround)"/>
    <path d="M0 74 C 70 52 130 60 210 78 S 340 60 400 66 L 400 200 L 0 200 Z" fill="url(#gGround2)" opacity=".9"/>
    <path d="M0 140 C 90 116 170 128 240 138 S 350 128 400 120 L 400 200 L 0 200 Z" fill="#dfe8f7" opacity=".5"/>
    <ellipse cx="200" cy="30" rx="170" ry="38" fill="url(#gWarm)" opacity=".3"/>
  </svg>`;
}

/** Red velvet swags with a gold fringe across the top of the photo booth. */
export function valanceSVG(width = 400) {
  const n = Math.round(width / 80);
  const w = width / n;
  let swags = "";
  for (let i = 0; i < n; i++) {
    const x = i * w;
    const d = `M${x} 0 H ${x + w} V 16 Q ${x + w / 2} 62 ${x} 16 Z`;
    const fold = (k) => `M${x + 6} ${8 + k * 6} Q ${x + w / 2} ${20 + k * 13} ${x + w - 6} ${8 + k * 6}`;
    swags += `
      <path d="${d}" fill="#000" opacity=".3" transform="translate(0,5)"/>
      <path d="${d}" fill="url(#gVelvetV)"/>
      <path d="${fold(0)} ${fold(1)}" fill="none" stroke="#4d0a17" stroke-opacity=".5" stroke-width="3"/>
      <path d="${fold(0.45)}" fill="none" stroke="#ff9cab" stroke-opacity=".28" stroke-width="2.4"/>
      <path d="M${x} 16 Q ${x + w / 2} 62 ${x + w} 16" fill="none" stroke="url(#gBrass)" stroke-width="3"/>
      <path d="M${x + 1} 19 Q ${x + w / 2} 65 ${x + w - 1} 19" fill="none" stroke="#e2b95c" stroke-width="5" stroke-dasharray="1.2 1.7"/>`;
  }
  const knots = Array.from({ length: n + 1 }, (_, i) => `<path d="M${i * w - 4} 12 h 8 l 3 22 h -14 z" fill="url(#gVelvetV)" stroke="#5e0c1d" stroke-width=".8"/><circle cx="${i * w}" cy="13" r="5" fill="url(#gBrass)" stroke="${C.brassDark}" stroke-width=".8"/>`).join("");
  return `<svg class="valance" viewBox="0 0 ${width} 66" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">${swags}${knots}</svg>`;
}

// ─── Little friends on the tree scene ───────────────────────────────────

/** One flying reindeer facing right, centred on (x, y). Legs are their own groups. */
function reindeer(x, y, cls) {
  const fur = "#9a6236";
  const dark = "#6e4020";
  const light = "#d9ae7f";
  return `
  <g class="rd ${cls}">
    <g class="rd-legs-b" stroke="${dark}" stroke-width="3" stroke-linecap="round">
      <path d="M${x - 11} ${y + 4} l -10 5"/><path d="M${x - 7} ${y + 6} l -7 8"/>
    </g>
    <path d="M${x - 17} ${y - 4} q -6 -3 -5 2 q 2 3 6 1 z" fill="${light}"/>
    <ellipse cx="${x}" cy="${y}" rx="17" ry="8.5" fill="${fur}"/>
    <ellipse cx="${x + 1}" cy="${y + 3.5}" rx="11" ry="4" fill="${light}" opacity=".55"/>
    <g class="rd-legs-f" stroke="${dark}" stroke-width="3" stroke-linecap="round">
      <path d="M${x + 11} ${y + 4} l 9 6"/><path d="M${x + 7} ${y + 6} l 5 9"/>
    </g>
    <path d="M${x + 11} ${y - 4} q 6 -6 9 -12 l 6 3 q -3 7 -8 12 z" fill="${fur}"/>
    <path d="M${x + 12} ${y - 2} q 6 -3 10 -9" fill="none" stroke="${C.cranberry}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="${x + 17}" cy="${y - 5}" r="2.1" fill="${C.brass}" stroke="${C.brassDark}" stroke-width=".6"/>
    <g class="rd-head">
      <path d="M${x + 19} ${y - 19} q -3 -8 -9 -10 M${x + 14} ${y - 25} l -5 0 M${x + 22} ${y - 19} q 1 -9 7 -12 M${x + 26} ${y - 26} l 4 -1"
        fill="none" stroke="#7a4a24" stroke-width="1.7" stroke-linecap="round"/>
      <ellipse cx="${x + 22}" cy="${y - 14}" rx="7.5" ry="6.2" fill="${fur}"/>
      <ellipse cx="${x + 15.5}" cy="${y - 18}" rx="3.6" ry="1.8" fill="${dark}" transform="rotate(-30 ${x + 15.5} ${y - 18})"/>
      <ellipse cx="${x + 28}" cy="${y - 11.5}" rx="4.6" ry="3.6" fill="${light}"/>
      <circle cx="${x + 31.6}" cy="${y - 12.4}" r="2" fill="#3a2014"/>
      <circle cx="${x + 23}" cy="${y - 16}" r="1.2" fill="#24140c"/>
      <circle cx="${x + 25}" cy="${y - 11.5}" r="1.6" fill="${C.blush}" opacity=".45"/>
    </g>
  </g>`;
}

/** Santa waving from his sleigh, pulled by two reindeer, flying to the right. */
export function santaSVG() {
  const trail = [
    [10, 62, 3.2], [22, 70, 2.2], [30, 58, 1.8], [4, 74, 1.6], [16, 52, 1.4],
  ]
    .map(
      ([x, y, r], i) =>
        `<path class="sl-tw sl-tw${i % 3}" d="M${x} ${y - r * 2} L ${x + r * 0.45} ${y - r * 0.45} L ${x + r * 2} ${y} L ${x + r * 0.45} ${y + r * 0.45} L ${x} ${y + r * 2} L ${x - r * 0.45} ${y + r * 0.45} L ${x - r * 2} ${y} L ${x - r * 0.45} ${y - r * 0.45} Z" fill="${i % 2 ? "#fff6d8" : C.honey}"/>`
    )
    .join("");
  return `
  <svg class="santa-svg" viewBox="0 0 250 92" aria-hidden="true" focusable="false">
    <g class="sl-trail">${trail}</g>
    <path class="sl-reins" d="M86 44 Q 116 56 146 50 Q 172 46 196 48" fill="none" stroke="#5b2b12" stroke-width="1.3"/>
    ${reindeer(150, 52, "rd-back")}
    ${reindeer(200, 46, "rd-lead")}
    <g class="sl-body">
      <!-- the sack of presents behind Santa -->
      <path d="M36 46 q -6 -18 8 -24 q 6 -3 12 2 q 8 10 2 22 z" fill="#8a5a32" stroke="#4b2a14" stroke-width="1"/>
      <rect x="40" y="16" width="9" height="8" rx="1.2" fill="${C.pine3}" transform="rotate(-12 44 20)"/>
      <rect x="43.6" y="15.6" width="1.8" height="8.6" fill="${C.brassLight}" transform="rotate(-12 44 20)"/>
      <!-- Santa -->
      <g class="sl-santa">
        <ellipse cx="68" cy="42" rx="15" ry="14" fill="#c4213a"/>
        <path d="M54 46 q 14 6 28 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
        <g class="sl-arm">
          <path d="M77 36 q 8 -5 11 -14" fill="none" stroke="#c4213a" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="88.5" cy="20.5" r="3.8" fill="${C.pine2}"/>
        </g>
        <g class="sl-head">
          <circle cx="68" cy="23" r="9.5" fill="#f6d2b5"/>
          <path d="M58.6 23 q 0 15 9.4 17 q 9.4 -2 9.4 -17 q -4 5 -9.4 5 q -5.4 0 -9.4 -5 z" fill="#fffdf6"/>
          <ellipse cx="64.6" cy="27.4" rx="3.6" ry="1.9" fill="#fffdf6"/>
          <ellipse cx="71.4" cy="27.4" rx="3.6" ry="1.9" fill="#fffdf6"/>
          <circle cx="68" cy="25.6" r="1.9" fill="#ec9a8c"/>
          <circle cx="62.6" cy="25" r="2.2" fill="${C.blush}" opacity=".5"/>
          <circle cx="73.4" cy="25" r="2.2" fill="${C.blush}" opacity=".5"/>
          <g class="sl-eyes" fill="#2a1a12"><circle cx="65" cy="21.6" r="1.2"/><circle cx="71" cy="21.6" r="1.2"/></g>
          <path class="sl-happy" d="M63.4 22 q 1.6 -2 3.2 0 M69.4 22 q 1.6 -2 3.2 0" fill="none" stroke="#2a1a12" stroke-width="1.1" stroke-linecap="round"/>
          <g class="sl-hat">
            <path d="M58 18 C 58 9 64 5 71 6 C 75 7 77.6 12 78 18 Z" fill="#c4213a"/>
            <path d="M67 6 C 59 4 52 8 49.4 14.6 L 54.6 15.6 C 56.4 11.6 60.4 9.6 65.6 10.4 Z" fill="#a91a31"/>
            <circle class="sl-pom" cx="49" cy="15.6" r="3.6" fill="#fffdf6"/>
            <rect x="57" y="15.4" width="22" height="5.2" rx="2.6" fill="#fffdf6"/>
          </g>
        </g>
      </g>
      <!-- the sleigh -->
      <path d="M34 44 q -4 22 13 25 H 98 q 13 0 16 -15 l 3 -14 q -10 5 -20 5 H 52 q -10 0 -18 -1 Z" fill="#b3192f" stroke="${C.cranberryDark}" stroke-width="1.3"/>
      <path d="M37 48 q 30 5 60 1 q 11 -1 18 -6" fill="none" stroke="${C.brassLight}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M40 60 q 28 4 58 0" fill="none" stroke="#e05068" stroke-width="1.2" opacity=".6"/>
      <path d="M50 69 v 7 M 92 69 v 7" stroke="${C.brass}" stroke-width="2.2"/>
      <path d="M30 77 H 104 q 14 0 14 -12 q 0 -6 -6 -5" fill="none" stroke="${C.brass}" stroke-width="3" stroke-linecap="round"/>
      <path d="M30 77 H 104" stroke="${C.brassLight}" stroke-width="1" opacity=".8"/>
    </g>
  </svg>`;
}

/** A small, round snowman with a top hat, scarf and twig arms. */
export function snowmanSVG() {
  return `
  <svg class="snowman-svg" viewBox="0 0 100 132" aria-hidden="true" focusable="false" overflow="visible">
    <defs>
      <radialGradient id="gSnowBall" cx=".38" cy=".32" r=".75">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".62" stop-color="#eef4ff"/><stop offset="1" stop-color="#b9c9e6"/>
      </radialGradient>
    </defs>
    <ellipse cx="50" cy="125" rx="32" ry="5.5" fill="#0b1730" opacity=".22"/>
    <g class="sm-body">
      <g class="sm-arm-l"><path d="M34 62 L 12 50 M 19 54 l -4 -9 M 15 51 l -9 1" fill="none" stroke="#6b4423" stroke-width="2.6" stroke-linecap="round"/></g>
      <g class="sm-arm-r"><path d="M66 62 L 88 48 M 81 52 l 3 -9 M 85 50 l 9 0" fill="none" stroke="#6b4423" stroke-width="2.6" stroke-linecap="round"/></g>
      <circle cx="50" cy="98" r="26" fill="url(#gSnowBall)"/>
      <circle cx="50" cy="63" r="19" fill="url(#gSnowBall)"/>
      <g fill="#2b2b36"><circle cx="50" cy="58" r="2.3"/><circle cx="50" cy="67" r="2.3"/><circle cx="50" cy="91" r="2.5"/><circle cx="50" cy="101" r="2.5"/></g>
      <g class="sm-head">
        <circle cx="50" cy="33" r="15.5" fill="url(#gSnowBall)"/>
        <circle class="sm-cheek" cx="40.6" cy="37" r="3.2" fill="#ff8fa0" opacity=".45"/>
        <circle class="sm-cheek" cx="59.4" cy="37" r="3.2" fill="#ff8fa0" opacity=".45"/>
        <g class="sm-eyes" fill="#22222c"><circle cx="45" cy="30" r="2.1"/><circle cx="55" cy="30" r="2.1"/><circle cx="45.7" cy="29.3" r=".6" fill="#fff"/><circle cx="55.7" cy="29.3" r=".6" fill="#fff"/></g>
        <path class="sm-happy" d="M42.6 30.6 q 2.4 -3 4.8 0 M52.6 30.6 q 2.4 -3 4.8 0" fill="none" stroke="#22222c" stroke-width="1.5" stroke-linecap="round"/>
        <path class="sm-nose" d="M50 33 L 63 35.8 L 50 38 Z" fill="#f08a24" stroke="#c4651a" stroke-width=".6" stroke-linejoin="round"/>
        <path d="M45 41 q 5 4 10 0" fill="none" stroke="#22222c" stroke-width="1.4" stroke-linecap="round"/>
        <g class="sm-hat">
          <ellipse cx="50" cy="20" rx="15" ry="3.4" fill="#2a2230"/>
          <rect x="40.5" y="3" width="19" height="17.5" rx="2.2" fill="#2a2230"/>
          <rect x="40.5" y="14.6" width="19" height="3.8" fill="${C.cranberry}"/>
          <ellipse cx="57" cy="13.6" rx="3" ry="1.5" fill="${C.pine3}" transform="rotate(-25 57 13.6)"/>
          <circle cx="55" cy="15" r="1.4" fill="${C.cranberryLight}"/><circle cx="56.8" cy="16.2" r="1.2" fill="${C.cranberryLight}"/>
          <rect x="42" y="4" width="3" height="14" rx="1.5" fill="#fff" opacity=".1"/>
        </g>
      </g>
      <path d="M35 46 q 15 8 30 0 l .6 5.4 q -15.6 8 -31.2 0 z" fill="${C.cranberry}" stroke="${C.cranberryDark}" stroke-width=".8"/>
      <g class="sm-scarf">
        <path d="M57 49 l 5 17 l -6.5 1.6 l -3.6 -17 z" fill="${C.cranberryLight}" stroke="${C.cranberryDark}" stroke-width=".8"/>
        <path d="M57 64.6 l 1 3.4 M 59.6 64 l 1 3.4" stroke="${C.cranberryDark}" stroke-width=".9"/>
      </g>
    </g>
  </svg>`;
}
