# Studio · Plan

*Status (2026-12-01): approved by Chief. **All six stages are built and verified; every item of this plan is in.** Waiting on Chief's review of the build and of the drafted translations.*
- **Closed in the follow-up:**
  - Photography's ridge;
  - `DESIGN.md`;
  - the Archive's frame budget, measured;
  - the rise checked at three scroll positions;
  - Japanese, Chinese and German seen in a browser.
- **Fixed then:** the visual pass found a deep-linked template drawn washed-out behind its panel. Focus is now held by the plane's key and its chunk is pinned, guarded by a browser check.
- **Fixed later (Chief's recording, 2026-12-01): the Archive flickered on clicking a template and on closing it.** Background cards blinked out on alternate frames while the focused card held. There were two causes.
  - **The wash was painted:** it was a painted overlay inside every card, and its strength changed every frame of a flight. With a z-index rewritten on every card, every frame, each flight repainted and re-rastered the whole field. A re-raster could draw a card before its still was decoded (`decoding="async"`); washed, the bare plate is nearly the ground, so the card vanished. The wash is now part of the card's opacity, depth order is each plane's own z, set once, and stills decode before a card fades in. In headless Chrome, raster tasks per flight went from about 2,700 to 36 on a laptop and from about 9,200 to 191 on a phone.
  - **The window of cubes was counted from a cube's corner,** while planes sit around its centre, and spanned two cubes either side whatever the view. So cards in full view dropped out when the camera crossed a cube's edge, worst on phones. It is now measured from the planes' real extent and the view's width; a brute-force test finds none missed.
- **Measured, headless Chrome at DPR 2, continuous scroll and pointer for 5 s:**

  | Measure | Result |
  | --- | --- |
  | Frames | 301, all at 16.7 ms; none over 20 ms |
  | Archive engine, per frame | 0.2 ms median, 0.4 ms at the 95th percentile |

  By §4.2's rule, no WebGL fallback is needed. Not yet confirmed on the physical display.
- **Still open (Chief's decisions):**
  - ~~pictures for Twin-Sparrow and 2041 (no public site)~~: covers Chief gave, added 2026-12-01 (`ASSETS.md`);
  - a language switch;
  - whether Studio replaces Quiet at `/`.
- **Checks:**
  - `npm test` (Quiet's 53 and Studio's 13 tests) and `node tests/studio.browser.mjs` (20) against the built `dist/`;
  - `node scripts/studio-boundary.mjs`, `node scripts/studio-assets.mjs --check` and `node scripts/studio-sync.mjs --check`.

*Sketches: XI canvas, page "Portfolio · Two Minds" (`p34`). Direction: [DIRECTION.md](DIRECTION.md).*

Studio is a **separate version** of the portfolio. Quiet (the live homepage), its readers and the ocean edition stay exactly as they are.

---

## 0. Boundary (hard rules for every stage)

| | Paths |
| --- | --- |
| **Never written** | `index.html` (root), `templates/quiet/**`, `templates/ocean/**`, `src/**`, `public/img/**`, `public/quiet/**`, `scripts/sync-quiet.mjs`, every existing file in `tests/` |
| **Read only** (imported, never edited) | `src/data.js` (records), `src/i18n.js` (`t`, locale, existing six-language keys), `templates/quiet/work.js` + `copy.js` (Chief's work order and its copy) |
| **New** | `templates/studio/**`, `public/studio/**`, `scripts/studio-*.mjs`, `tests/studio.*` |
| **One shared line, needs Chief's OK** | `vite.config.js`: add `studio: templates/studio/index.html` to `rollupOptions.input` so `npm run build` ships it |

- **Boundary check:** `scripts/studio-boundary.mjs` fails if any path in the first row differs from `origin/main`. It runs in Studio's checks.
- **No new dependencies:** no Three.js, GSAP, Lenis or framework. The work is vanilla ES modules and Vite, as the project already requires.
- **No commit, push or deploy** without Chief's word.
- **Where it lives (Chief, 2026-12-01):** https://lesz25.com/ now serves Studio. A `vercel.json` route sends `/` to Studio's built page, so the original portfolio's files (root `index.html`, Quiet, its sync and tests) stay as they were. It is a route, not a rewrite: Vercel serves the existing root `index.html` before any rewrite (PR #2's rewrite never applied), but routes come first.
  - Quiet remains at `/templates/quiet/` and ocean at `/templates/ocean/`.
  - Locally, `npm run dev` still shows Quiet at `/`; Studio is at `/templates/studio/`.
  - Undo by deleting `vercel.json`.

---

## 1. Product decision

| | |
| --- | --- |
| **Inherited representation** | A portfolio as a menu of outputs: Work, Research, Photography, About. |
| **Lived transformation** | A visitor feels there are two kinds of mind at work and always knows which one they are reading, without being told. |
| **Real object of design** | The light of the page. The rail stays still; the ground says which mind you are in. |
| **Product soul** | *One rail that never moves and a light that changes: daylight for what is seen, night for what is reasoned and built.* |
| **Cuts** | Mind labels in the rail (the light says it). Cathy Dolle's scroll percentage and "scroll up / down" hints (readouts and narration). Years on album labels (your last commit). Colour everywhere except the link arrow. Quiet's Dev Mode, welcome sequence and theme toggle (the law sets the light; a toggle would contradict it). |
| **Integrations** | Odysxi's 25 templates become the Archive: their shelf stills and one-line descriptions. Quiet's records, work order and six-language copy are reused, not rewritten. |
| **Tradeoff** | No light/dark preference: a visitor who wants dark gets it only on Intellectual pages. Photography leaves the dark room of its reference. The 3D Archive asks more of a first-time visitor than a grid would. |
| **Acceptance test** | Someone who has never seen the site, on any page, says which mind they are in (*seeing* or *reasoning/building*) and reaches the other in one click. In the Archive, they find a template again after wandering off. Chief's verdict on how Photography moves decides that page. |

---

## 2. The law of the page (tokens → `templates/studio/DESIGN.md`)

| | Day | Night |
| --- | --- | --- |
| Ground | `#FAFAF8` | `#272727` (was `#100F0E`; charcoal chosen 1 Dec 2026) |
| Ink | `#111110` | `#E8E5DF` |
| Not now (grey) | `#8E8E8A` | `rgba(232,229,223,.55)` |
| Hairline | `#E6E6E3` | `rgba(232,229,223,.14)` |
| Plate (before an image loads) | `#E8E8E4` | `#363636` |
| Link arrow (the only colour) | `#B94708` | `#FB923C` |

**Type:**
- **Switzer** 400 for everything, plus 600 for photo captions. It is self-hosted from the copies already in `xi_pro_lab/odysxi/vendor/`; its free licence (ITF FFL) gets checked before shipping.
- **Newsreader** 400 for paper titles only. Its licence is OFL.
- **Sizes:**

| Size | Used for |
| --- | --- |
| 11 | Rail and labels, in capitals with ( brackets ) |
| 13 | Body text |
| 24 | Paper titles |
| 28 | The one statement on a page |

**Space:**
- The rail is 32 px from the left; page content starts at 400 px.
- Content sits on twelve columns with 24 px gutters.
- One statement per page, at the rail's height (224 px).

**Edges:** square, or a 2 px radius on plates. Hairlines inside a chapter; a change of ground between chapters. No shadows and no cards.

**Ease:** one for the interface, `cubic-bezier(.19,1,.22,1)`. The Archive keeps its own measured physics (§4.2).

---

## 3. Shell and routing

- **One document**, `templates/studio/index.html`, so the rail never reloads. Routes are hashes, which need no server rewrites:

  | Route | Page |
  | --- | --- |
  | `#/` | Home |
  | `#archive`, `#archive/<slug>` | Archive, and one template in focus |
  | `#photography`, `#photography/<album>` | Photography, and one album |
  | `#work`, `#work/<id>` | Selected work, and one project |
  | `#research`, `#research/<paper>` | Research, and one paper's row in view (a thread's target) |
  | `#notes`, `#notes/<slug>` | Notes, and one note to read |
  | `#purpose` | Purpose |
  | `#about` | About |

  Back and Forward work natively, and scroll position is restored per route.
- **The rail** is a real `<nav>` of links with `aria-current="page"`. Hovering a grey item lifts it to ink in 0.2 s, and keyboard focus gets a visible outline.
- **Light change:** a `data-light="day|night|hinge"` attribute on `<html>`. Going day ↔ night cross-fades the ground and ink in 0.6 s; staying in the same light cross-fades only `<main>` (0.3 s). After a route change, focus moves to the page's heading.
- **Languages:** the six existing locales.
  - Rail labels reuse the translated keys `nav.archive`, `nav.photography`, `nav.work`, `nav.research`, `nav.purpose` and `nav.about`.
  - The few new strings (the two halves of the home sentence, page statements, panel words) live in `templates/studio/copy.js` in six languages, with translations marked for Chief's review.
  - Studio reuses Quiet's saved language preference but has no language switch of its own. **Open:** should a switch be added in the rail's foot?
- **Without JavaScript:** the HTML holds the rail and a plain list of every page's links (templates, albums, projects, papers), so nothing is hidden.

---

## 4. Pages

### 4.1 Home: the hinge
- **Layout:** the left half is day, with "I design and make photographs." and Chief's feature photograph, **Alpine Serenity** (Switzerland), at its own landscape proportion (4:3, uncropped), linking to the album. The right half is night, with "I build software and study how systems reason." and the featured paper, **Continuous Valence-Corrected Intelligence**.
- **Choices:** both are Chief's, made on 2026-12-01, replacing Kasumi and Higher-Order Epistemic Ghost States. They are set in `content.js` (`FEATURED_ALBUM`, `FEATURED_PAPER`).
- **Copy:** both halves come from the approved description, "I design, build software, study how systems reason, and make photographs."
- **Phone:** the day half sits above the night half.

### 4.2 Archive (day): the field of 25 templates
- **Content:** a snapshot of Odysxi's registry (`xi_pro_lab/odysxi/templates.js`): slug, name, line, tier and pages, written to `templates/studio/archive-data.js` with its source commit.
- **Stills:** `public/studio/archive/<slug>-day-s.jpg` (720×450) for the field and `<slug>-day-m.webp` (1440×900) for focus. `scripts/studio-assets.mjs` copies them from `odysxi/shots/shelf/`, each with a `.json` sidecar (source path, SHA-256), as Quiet does in its `ASSETS.md`.
- **Engine: our own code, CSS 3D on real DOM elements.**
  - **Gesture rebuilt, not copied:** it rebuilds Mubien's gesture from the measured constants in `portfolio-redesign-inspirations/mubien.com-archive--2026-12-01-1702/motion-constants.json`. None of Mubien's code or media is used, and the file credits it in a comment.
  - **The world:** 3100 px chunks with 5 cards each.
  - **Placement (revised 2026-12-01, at Chief's word: no repeats on screen, properly scattered):**
    - Each card takes its own cell of the chunk (8 cells), somewhere in its middle 70 %, so cards never pile up.
    - Chunks that share a face draw from different groups of five templates.
    - **One card a template is ever shown** (`chooseShown`): other copies fade out, and a new one waits until the old one has gone.
    - The arrangement is random per visit (a session seed) and holds while you browse.
    - Measured over 300 camera positions: repeats on screen fell from every frame (2,045 repeated cards) to none.
  - **Camera:** a perspective container. Scroll moves through depth, drag pans with momentum, and the cursor leans the view up to ±120 px.
  - **Visibility:** cards fade with distance (fully visible to 2400 px, gone at 3600 px). Only cards in view are kept in the page, at most 96 on desktop and 48 on a phone.
  - **Frame rate:** all decay is scaled by elapsed time (`v *= decay ** (dt*60)`), so the feel is the same at 60 and 120 Hz. Mubien's own does not do this.
- **Why DOM and not WebGL:** every card is a real `<button>`, so the keyboard and screen readers reach all 25. It needs no dependency, and 96 composited images sit well within a laptop's budget. If it measures under 60 fps, the fallback is our own small WebGL2 renderer.
- **Focus (click, or Enter on a focused card):**
  - The camera flies to the card in 1.2 s, eased `cubic-bezier(.771,.029,.189,1.007)`.
  - The rest of the field washes toward white and turns to face the card (up to ±18°).
  - The panel wipes in after the flight with the name, line, tags, ( Close ) and "Open the template ↗".
  - Esc or ( Close ) eases out, and you stay where you are.
  - The route becomes `#archive/<slug>`, so a template can be linked.
- **Keyboard:** Tab moves through the 25 in registry order and the camera glides to each.
- **Reduced motion, and the "( Index )" control:** both show the 25 as a flat grid at rest. Same content, no flight. *(Superseded 2026-12-05: the Slider replaced the Index; reduced motion opens the Slider, which moves at once. See DIRECTION.md, "The Slider".)*
- **Touch:** one-finger drag pans; vertical drag moves through depth (axis locked after 5 px); pinch also moves through depth.

### 4.3 Photography (day): staggered pairs that rise
- **Content:** the six albums from `src/data.js`, with covers from `public/img/<id>.webp` (1600×1200), titles from `album.<id>.title` and places from `album.<id>.place`.
- **Layout:** Saint-Louvent's composition: pairs on twelve columns, the second card set lower, three rhythms in turn, captions in capitals over one grey line.
- **How they move up:**
  - The second card of each pair rises a little faster than the first (1.15×), so the pair slides past and settles.
  - Each picture drifts ±5.5 % inside its frame.
  - Each caption inks in once (opacity 0.1 → 1, 0.6 s).
  - It is tied to scrolling only: nothing plays by itself.
  - One `requestAnimationFrame` loop moves only transforms, on cards currently in view.
- **Ridge:** built, then removed at Chief's word (2026-12-01): the tick column read as a vertical hairline at the page's right edge.
- **Album page** (`#photography/<id>`): the album's photographs in the same rhythm, then the next album.

### 4.4 Selected work (night): one dossier per project
- **Content:** Chief's order from Quiet's `workFor(locale)`: Groundwork, Odysxi, Twin-Sparrow, 2041, Relics, Wu-Weism / MASA, Seismic Observation, ThesisLens.
- **Dossier:**
  - A head row: name and line, kind or principle, status, and Visit ↗ when there is a link.
  - Then the project's images on grounds that change (night, deeper night, raised).
  - Then "( Next ) <project>" leading on.
- **Project list:** sits in the rail under the nav, with the current project in ink.
- **Map:** thumbnails of the project's images at the right; its frame follows what is in view.
- **Imagery is missing:** see §6.

### 4.5 Research (night): the galley
- **Content:** the five papers from `src/data.js` with their translated kinds and lines.
- **Layout:** each row reads kind · title (Newsreader) · line · ( Read ↗ ). Claim discipline has no link, so it shows none.

### 4.5b Notes (night), and a note to read
- **Added 2026-12-01 (Chief: "we forgot to integrate my personal notes").** Quiet's Notes section and its reader, brought into Studio.
- **Notes** (`#notes`):
  - the statement is Quiet's `notes` line;
  - each note is a galley row: kind · date, title (Newsreader), its first line, and "( Read the note ↗ )".
- **A note** (`#notes/<slug>`):
  - the title, then "Field Note · Jul 2026";
  - the essay whole, in the reading face, marked `lang="en"`, with its seven sources underlined and opening safely;
  - "( Notes )" leads back.
- **Source:** read from `renderArchive()` in `src/data.js`, as Quiet's reader does, and never rewritten. Only outside links and line breaks may pass; anything else stops the build.
- **Language:** the words around the essay come from Quiet's six-language copy; the essay keeps its English.

### 4.6 Purpose (night), and My approach
- **Purpose** (`#purpose`): the short purpose statement (Quiet's approved `purpose` copy), the six principles, and "( More on my approach ↗ )".
- **My approach** (`#purpose/approach`): Studio's own reading page (Chief, 2026-12-01; it used to leave for Quiet's `approach.html`). It holds the heading and the three `purpose.p1–p3` paragraphs in the reading face, and "( Purpose )" leads back. The rail keeps Purpose marked.
- **Language:** all six languages, from the existing translated copy.
- **Studio never links to another edition.**

### 4.7 About (hinge)
- **Day half:** the profile (`public/quiet/xi-profile.webp`) and who you are.
- **Night half:** the whole record, one line a project, and the contact list, in one screen at a laptop's height. The night half is 46 vw here.
- **Contact address:** `rltague@mcm.edu.ph` (Chief, 2026-12-01), in the contact list and the rail's foot. It is set in `content.js`; the shared records keep the original portfolio's own address.

---

## 5. Phone (≤ 860 px)

- **Rail:** a top line with the name and "( Menu )", which opens the same list over the current ground.
- **Hinge pages:** the day half sits above the night half.
- **Photography:** one column, with the rise kept but halved.
- **Archive:** fewer cards, touch as described in §4.2.
- **Selected work:** the map is hidden; the dossier stays in one column.

---

## 6. What I need from you

1. **Images for Selected work.** None of the eight projects has images in this repo.
   - **With a public site** (Groundwork, Odysxi, Relics, Wu-Weism, Seismic Observation, ThesisLens): I could capture stills from them if you approve.
   - **No public site** (Twin-Sparrow, 2041): these need images from you.
   - **Done (2026-12-01):** the public sites were captured with Chief's approval, and Twin-Sparrow and 2041 show the covers Chief gave (`ASSETS.md`).
   - **Until then:** the dossiers ship with only their head row and the Visit link.
2. **Where "Open the template" goes.** I plan `https://www.odysxi.com/preview.html?slug=<slug>` (the fitting room) and will check that it answers before linking.
3. **Font.** Switzer, self-hosted, unless you hold a Neue Montreal or Suisse licence you'd rather use.
4. **The `vite.config.js` line** (§0).
5. **Photography's light.** Daylight under the law, as on the Canvas now, or the one dark exception.
6. **Installing dependencies.** `npm install` in this workspace: `node_modules` is missing, so Vite and the test suite can't run (12/13 pass; the 13th needs Vite). The project's notes say not to install automatically.

---

## 7. Stages, each one checked and reviewable

| Stage | Builds | Proof |
| --- | --- | --- |
| **1 · Shell** | Tokens, rail, router, the light change, the hinge Home, the no-JS list | `tests/studio.test.mjs`: route → light map, rail order and labels in six locales, boundary check. Browser: the rail is the *same element* across routes, ground per route, reduced motion changes at once, focus moves to the heading. |
| **2 · Archive** | Assets with sidecars, field engine, focus panel, keyboard and Index | Unit: deterministic chunk placement, no template repeated among neighbours, physics the same at dt 1/60 and 1/120. Browser: all 25 reachable by keyboard, focus/close/deep link, reduced-motion grid. Performance-panel trace on the MacBook: frame time recorded, not assumed. |
| **3 · Photography** | Pairs, the rise, ridge, album pages | Browser: rise offsets at three scroll positions, nothing moves at rest or under reduced motion, every cover loads. |
| **4 · Selected work** | Dossier, chain, map | Browser: all eight in Chief's order, Next chain, map frame tracks the view, no readouts. (Imagery per §6.) |
| **5 · Research, Purpose, About** | Galley, reading page, hinge About | Browser: every external link opens with `rel="noopener"`, translated in six locales. |
| **6 · Phone, languages, finish** | ≤ 860 px, Japanese/Chinese line breaks, Polestar pass | `npm run build`, browser checks against `dist/`, Quiet's existing tests unchanged and passing, boundary check clean. |

**Pause:** after Stages 1 and 2 (the shell and the riskiest piece) for Chief's look in a real browser, then continue.
