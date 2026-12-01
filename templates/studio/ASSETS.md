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

## Photography and portrait
- **Albums:** covers and photographs come unchanged from the existing `public/img/` manifest in `src/data.js`.
- **Portrait:** `public/quiet/xi-profile.webp`, Quiet's existing derivative, referenced and not copied.

## The Archive's gesture
- **Source:** the field is studied from Mubien's archive (mubien.com/archive, 2026-12-01). The study and its measured constants are in `portfolio-redesign-inspirations/mubien.com-archive--2026-12-01-1702/`.
- **Rebuilt, not copied:** the hashing, placement, projection, timing and DOM renderer are Studio's own (`field.js`, `archive.js`), and nothing of Mubien's code or media is used.
- **Departs from Mubien:** Mubien lets the same template repeat in view. Studio shows each template at most once on screen, places one card a cell, and deals a new arrangement each visit.
- **One deliberate change:** decay is scaled by elapsed time, so the glide feels the same at any refresh rate.

## Selected work: Chief's own project sites
- **Sources:** Groundwork, Odysxi, Relics, Wu-Weism, Seismic Observation (TSRA) and ThesisLens, each from its public link in Quiet's work records. Captured 2026-12-01 with Chief's approval by `node scripts/studio-capture.mjs` in a fresh headless Chrome profile (no cookies, no sign-in).
- **Three stills each, with a thumbnail for the map:**
  - the home at 1440×900;
  - one window further down, or no second still when the page does not scroll;
  - the home on a phone, 390×844 at 1.5×.
- **Sidecars:** each still's `.json` records the URL, date, viewport, byte count and SHA-256, and `studio-assets.mjs --check` verifies them.
- **No public site:** Twin-Sparrow and 2041 have none, so their dossiers show their head and link only.
- **Retaking:** run the capture script again when a site changes, and review the stills before shipping.
