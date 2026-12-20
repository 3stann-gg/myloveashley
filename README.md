<img src="assets/icon.svg" width="64" height="64" alt="">

# myloveashley — a little Christmas diorama

A tiny, mobile-first interactive Christmas gift: a snow globe with a sleeping
bear, a tree hung with your photos, a red gift with a letter, a blank
"next picture" frame, and a wish under the stars. Plain HTML, CSS and
JavaScript with original layered SVG art, an optional song of your own (or an
original music box synthesized in the browser) and a little photo booth that
uses the device camera. There are no external services, trackers or uploads:
the booth picture is kept only in that browser.

> **What is where.** This branch (`master`) holds only the generic code. The
> built site (optimized, metadata-free photo copies, the letter and the song)
> is published from the separate `gh-pages` branch with `npm run deploy`.
> The original photos never leave this computer.

---

## Paano idagdag ang mga picture (para sa hindi programmer)

1. **Buksan ang folder** `photos-private` sa loob ng project na ’to.
   (Kung wala pa, gagawin ’to ng `npm run preview` sa unang takbo.)
2. **Kopyahin dito ang mga picture** at pangalanan nang may numero:
   `01.jpg`, `02.jpg`, `03.jpg`, … — puwede rin ang `.png` at `.webp`.
   Ang numero ang magiging pagkakasunod-sunod sa puno.
   *Kopya lang — hindi ginagalaw ang mga original.*
3. **Captions:** buksan ang `photos-private/captions.json` at palitan ang text:

   ```json
   "04.jpg": {
     "caption": "Ang caption sa harap ng picture.",
     "note": "Ang maliit na sulat sa likod."
   },
   ```

   Ang pangalan sa kaliwa (`"04.jpg"`) ay dapat tugma sa filename.
   Lagyan ng comma (`,`) sa pagitan ng bawat picture. Kung blangko, may
   default na lalabas.
4. **Ang sulat at lahat ng ibang text:** nasa `photos-private/content.js`.
   Palitan lang ang nasa loob ng "quotes" o `backticks`. Isang blank line sa
   sulat = bagong paragraph.
5. **Kanta (optional):** ilagay sa `photos-private/` bilang `song.mp3`
   (o `.m4a`, `.ogg`, `.wav`). Tutugtog ito nang paulit-ulit pagka-tap niya,
   imbes na ang music box. Tinatanggal ang title/artist tags sa kopya.
   Paalala: kapag na-publish, puwedeng i-download ng kahit sinong may link
   ang kanta — siguraduhing okay sa ’yo ’yon.
6. **I-preview:**

   ```
   npm run preview
   ```

   Gagawa ito ng maliliit at naka-rotate nang tamang kopya ng mga picture
   (walang location o ibang metadata), tapos bubuksan ang browser sa
   `http://localhost:4321`. Pindutin ang `Ctrl+C` sa terminal para itigil.

Walang picture pa? Ayos lang — tatlong illustrated bear memories muna ang
lalabas, at buo pa rin ang kuwento. Kapag naglagay ka ng picture at nag-
`npm run preview` ulit, papalitan sila nang kusa.

### Sa phone (same Wi-Fi)

```
npm run preview:phone
```

Ipapakita ang address na bubuksan sa phone. Habang tumatakbo ito, kita ng
kahit sino sa parehong Wi-Fi ang preview — itigil pagkatapos.

---

## Commands

| Command | What it does |
|---|---|
| `npm install` | One-time setup (sharp for photos, Playwright for tests). |
| `npm run preview` | Build `preview/` from `photos-private/` and open it locally. |
| `npm run preview:phone` | Same, but reachable from a phone on the same Wi-Fi. |
| `npm run build` | Build only. |
| `npm run deploy` | Build, then publish `preview/` to the `gh-pages` branch (GitHub Pages). Public. |
| `npm test` | Build + privacy checks and end-to-end browser tests (uses Chrome). |

## Where things live

| Path | Tracked in Git? | What |
|---|---|---|
| `src/` | yes | The page: HTML, CSS, JS, SVG art, bundled fonts (OFL). |
| `templates/` | yes | **Generic** content and caption templates (no personal text). |
| `scripts/` | yes | Build (photo optimisation) and tiny local server. |
| `tests/` | yes | Tests. They use synthetic images only. |
| `photos-private/` | **no** | Your photos, `captions.json`, `content.js` (the letter), optional `song.mp3`. |
| `preview/` | **no** | Generated preview, including optimised photo copies. |
| `test-output/` | **no** | Test builds and screenshots. |

## Photo handling

- Numbered files only (`01.jpg`, `2.png`, `10.webp` …), sorted numerically.
- Copies are auto-rotated from EXIF, resized (max 1600 px), re-encoded as JPEG
  and written **without any metadata** (no GPS, camera or date info).
- The full-size view is never cropped. Only the small ornament thumbnail is
  gently cropped, using a face- and detail-aware crop.
- Originals are only read, never modified.

## Before any release (not done yet)

The preview is local. A hidden link, a PIN in the page or `.gitignore` cannot
protect photos once they are published. Choose deliberately:

- **Private:** a host that enforces access for the page *and* every image.
- **Public:** publish only the optimised copies you approve; never originals.

Then generate a new QR code for the final, verified HTTPS address.
