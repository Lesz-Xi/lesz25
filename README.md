# Rhine Tague's Portfolio

Live at [lesz25.com](https://lesz25.com).

[![lesz25.com](.github/studio-home.jpg)](https://lesz25.com)

## Usage

```sh
npm install
npm run dev     # Studio at /templates/studio/
npm run build   # writes dist/
```

Before committing:

```sh
npm test
node scripts/studio-sync.mjs --check
```

### Deployment

Vercel deploys `main`. `vercel.json` routes `/` to Studio (`templates/studio/`). The earlier portfolios stay at `/templates/quiet/` and `/templates/ocean/`.

### Design

Day for what is seen, night for what is reasoned and built.

```txt
day:    #FAFAF8
ink:    #111110
night:  #272727
accent: #B94708 (day) / #FB923C (night)
type:   Switzer, Newsreader, Geist Mono, WindSong
```

### Assets

```sh
# Copy the Odysxi template stills and the fonts, with provenance.
node scripts/studio-assets.mjs

# Capture project stills, or set a cover for a project without a site.
node scripts/studio-capture.mjs [id]
node scripts/studio-capture.mjs --cover <id>=<file>
```
