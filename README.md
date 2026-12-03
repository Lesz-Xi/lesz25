# Rhine Tague

The portfolio of Rhine Tague, a designer, photographer and researcher in the Philippines. Live at **[lesz25.com](https://lesz25.com)**.

It is built around two minds, set as two lights. One rail holds still while the light changes:

- **Day**, for what is seen: the Archive and Photography.
- **Night**, for what is reasoned and built: Selected work, Research, Notes and Purpose.
- **The hinge**, both at once: Home and About.

## What's inside

| Page | What it holds |
| --- | --- |
| **Archive** | Twenty-five Odysxi templates in an endless 3D field you scroll, drag and fly through, with a flat Index beside it. |
| **Photography** | Six albums in staggered pairs that rise as you scroll. |
| **Selected work** | Eight projects as dossiers, with a map of their stills. |
| **Research** | Papers and preprints, set as a galley. |
| **Notes** | Essays, each on its own reading page. |
| **Purpose** | Principles, with a separate page for the approach. |
| **About** | The record and contact details on one screen. |

- **Threads** link pieces that meet across these sections.
- **Languages:** the site is in English, German, French, Italian, Chinese and Japanese.

## Stack

Plain JavaScript modules, built with Vite on Node.js 22, with no framework. The fonts are self-hosted: Switzer, Newsreader and Geist Mono.

## Editions

| Path | Edition |
| --- | --- |
| `/` | **Studio**, the current portfolio (`templates/studio/`). Vercel serves it at the root. |
| `/templates/quiet/` | **Quiet**, the previous portfolio. |
| `/templates/ocean/` | **Ocean**, the original WebGL portfolio. |

Studio never changes the earlier editions; `scripts/studio-boundary.mjs` guards that.

## Run locally

```sh
npm install
npm run dev        # Studio at /templates/studio/ (/ serves Quiet locally)
npm run build      # writes dist/
npm run preview
```

## Checks

```sh
npm test                                   # unit tests
node scripts/studio-sync.mjs --check       # the no-JavaScript edition matches its renderer
node scripts/studio-assets.mjs --check     # images and fonts match their provenance
node scripts/studio-boundary.mjs           # the earlier editions are untouched
```

The browser suite drives a real Chrome against a built or live site:

```sh
npm run build && npx vite preview --port 4317
STUDIO_URL=http://127.0.0.1:4317/templates/studio/ node tests/studio.browser.mjs
```

## Where things are

- `templates/studio/`: the pages, styles and motion. Its design record is in `DIRECTION.md`, `DESIGN.md`, `PLAN.md` and `ASSETS.md`.
- `src/`: the shared records and translations.
- `public/studio/`: stills and fonts, each with a provenance sidecar.
- `scripts/` and `tests/`: the generators, guards and checks.
