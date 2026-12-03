# Studio — assets and provenance

## Archive: Chief's Odysxi templates
- **Stills:** `public/studio/archive/<slug>-day-s.jpg` (720×450, the field) and `<slug>-day-m.webp` (1440×900, focus and home). They are copied unchanged from `xi_pro_lab/odysxi/shots/shelf/`, Odysxi @ `9973174`, by `node scripts/studio-assets.mjs`.
- **Sidecars:** each file's `.json` sidecar records its source, byte count and SHA-256. `node scripts/studio-assets.mjs --check` verifies them.
- **Words:** names, lines, tiers and pages are snapshotted from Odysxi's `templates.js` into `archive-data.js` (generated). They stay in English: they are the products' own words.
- **Links:** "Open the template" goes to `https://www.odysxi.com/preview?slug=<slug>`, the fitting room. Checked live (HTTP 200) on 2026-12-01.

## Fonts
- **Switzer** (regular, medium): Indian Type Foundry Free Font License, distributed by Fontshare.
- **Newsreader** (roman): SIL Open Font License 1.1, Production Type.
- **Source:** both are copied from `xi_pro_lab/odysxi/vendor/` with sidecars, as listed in Odysxi's own licences page.
- **Geist Mono** (regular), album captions only (Chief, 2026-12-04): SIL Open Font License 1.1, The Geist Project Authors. Copied from `xi_pro_lab/geist-font/` with a sidecar, and its licence travels with it (`geist-mono-OFL.txt`).

## Photography and portrait
- **Albums:** covers and photographs come unchanged from the existing `public/img/` manifest in `src/data.js`.
- **Portrait:** `public/quiet/xi-profile.webp`, Quiet's existing derivative, referenced and not copied.

## The Archive's gesture
- **Source:** the field is studied from Mubien's archive (mubien.com/archive, 2026-12-01). The study and its measured constants are in `portfolio-redesign-inspirations/mubien.com-archive--2026-12-01-1702/`.
- **Rebuilt, not copied:** the hashing, placement, projection, timing and DOM renderer are Studio's own (`field.js`, `archive.js`), and nothing of Mubien's code or media is used.
- **Departs from Mubien:** Mubien lets the same template repeat in view. Studio shows each template at most once on screen, places one card a cell, and deals a new arrangement each visit.
- **One deliberate change:** decay is scaled by elapsed time, so the glide feels the same at any refresh rate.

## The tab icon: the Xi eye
- **Source:** Chief's own mark, study 04 "Xi eye" on the XI Lab Canvas (`untitled-canvas`, page `p8` "Odysxi Logo", node `nfa433d`, the sheet "Three more, from the name"): Ξ drawn as an eye, its top and bottom bars bent into lids, the middle bar the pupil. Chosen for Studio's tab on 2026-12-02 in place of the shared `>_` mark (`/web_profile_code.svg`, which the original portfolio keeps).
- **Redrawn as a vector:** the sheet is a picture on the Canvas, and the Lab has no vector of this study, so `public/studio/xi-eye.svg` is redrawn from measurements of the sheet at 2×:
  - each lid is a 110° arc of radius 39.6 at stroke 7.5, with ends cut square to the arc;
  - the pupil is a 23.8 × 7.2 bar.
  - It matches the sheet's proportions: width to height 1.276 against 1.275, the pupil 0.33 of the width against 0.34, the stroke 0.107 against 0.108.
- **Colour:** ink `#111110` by day; Studio's night ink `#E8E5DF` in a dark browser.
- **PNG fallbacks:** `xi-eye-32.png` (ink on clear) and `xi-eye-180.png` (the home-screen icon, ink on the day ground), drawn from the SVG by Chrome with `node scripts/studio-icon.mjs`.

## Selected work: Chief's own project sites
- **Sources:** Groundwork, Odysxi, Relics, Wu-Weism, Seismic Observation (TSRA) and ThesisLens, each from its public link in Quiet's work records. Captured 2026-12-01 with Chief's approval by `node scripts/studio-capture.mjs` in a fresh headless Chrome profile (no cookies, no sign-in).
- **Three stills each, with a thumbnail for the map:**
  - the home at 1440×900;
  - one window further down, or no second still when the page does not scroll;
  - the home on a phone, 390×844 at 1.5×.
- **Sidecars:** each still's `.json` records the URL, date, viewport, byte count and SHA-256, and `studio-assets.mjs --check` verifies them.
- **No public site, so a cover Chief gave (2026-12-01):** Twin-Sparrow and 2041 have no public site. Each shows one picture Chief provided, `twin-sparrow-feat.png` (the TUI's greeting) and `2041.png` (the app at work, its system inspector reading lesz25.com).
  - Made by `node scripts/studio-capture.mjs --cover <id>=<file>`.
  - Each is cropped to the frame measured for that exact file (`COVERS` in the script, checked by the file's SHA-256), set on its own ground at 1440×900, and encoded as the captures are.
  - The originals stay with Chief; each sidecar records the source name, its SHA-256, the crop and the ground.
  - The dossiers keep their "In development" status, which is the shared record's own.
- **Retaking:** run the capture script again when a site changes, and review the stills before shipping.
