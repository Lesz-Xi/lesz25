// Studio: routes and light, the Archive's field, content in six languages, markup, and its boundary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access } from 'node:fs/promises';

Object.defineProperty(globalThis, 'navigator', { value: { languages: ['en'], language: 'en' }, configurable: true });
globalThis.document = globalThis.document || { documentElement: {}, querySelectorAll: () => [], querySelector: () => null };

const { parseRoute, lightOf, hrefOf, PAGES } = await import('../templates/studio/routes.js');
const field = await import('../templates/studio/field.js');
const { LANGUAGES, setLang, t } = await import('../src/i18n.js');
const { content, statements, still } = await import('../templates/studio/content.js');
const { renderArchive } = await import('../src/data.js');
const { THREADS } = await import('../templates/studio/threads.js');
const render = await import('../templates/studio/render.js');
const { TEMPLATES } = await import('../templates/studio/archive-data.js');
const { WORK_MEDIA } = await import('../templates/studio/work-media.js');
const { riseOffset, driftOffset, RISE } = await import('../templates/studio/rise.js');
const { frameBox } = await import('../templates/studio/workmap.js');
const { riffleSchedule, RIFFLE } = await import('../templates/studio/riffle.js');
const slider = await import('../templates/studio/slider.js');
const lightboxMod = await import('../templates/studio/lightbox.js');
const root = new URL('../', import.meta.url).pathname;
const run = (script, ...args) => execFileSync('node', [script, ...args], { cwd: root, encoding: 'utf8' });

test('each page stands in its light: day for what is seen, night for what is reasoned and built', () => {
  assert.deepEqual(PAGES, ['archive', 'photography', 'work', 'research', 'notes', 'purpose', 'about']);
  assert.equal(lightOf('archive'), 'day');
  assert.equal(lightOf('photography'), 'day');
  for (const p of ['work', 'research', 'notes', 'purpose']) assert.equal(lightOf(p), 'night');
  for (const p of ['home', 'about']) assert.equal(lightOf(p), 'hinge');
  assert.deepEqual(parseRoute('#archive/kasumi'), { page: 'archive', item: 'kasumi' });
  assert.deepEqual(parseRoute('#nowhere'), { page: 'home', item: '' });
  assert.deepEqual(parseRoute(''), { page: 'home', item: '' });
  assert.deepEqual(parseRoute('#archive/%E0%A4%A'), { page: 'archive', item: '' }, 'a malformed link does not throw');
  assert.equal(hrefOf('work', 'relics'), '#work/relics');
  assert.equal(hrefOf('home'), '#/');
});

test('light theme: every page on the paper, the hinge one step down; dark theme: charcoal day, deeper night; every text keeps 4.5:1', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../templates/studio/styles.css', import.meta.url), 'utf8');
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rgb = (v) => { const h = v.match(/^#([0-9a-f]{6})$/i); if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)).concat(1);
    const m = v.match(/rgba?\(([^)]+)\)/).slice(1)[0].split(',').map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = (c) => { const l = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const composite = (fg, bg) => { const f = rgb(fg), g = rgb(bg); return f.slice(0, 3).map((x, i) => x * f[3] + g[i] * (1 - f[3])); };
  const ratio = (fg, bg) => { const a = lum(composite(fg, bg)), b = lum(rgb(bg).slice(0, 3)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const tok = (name, src) => src.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();
  const need = { ink: 7, soft: 4.5, grey: 4.5, accent: 4.5 };
  // Light (Chief, 2026-12-06): no page changes its ground with the mind; the night pages stand on the day's paper.
  assert.doesNotMatch(bare, /(^|\n)html\[data-light="night"\]/, 'no light-theme rule darkens a night page');
  const day = css.match(/html, \.is-day \{([^}]*)\}/)[1];
  const paper = tok('ground', day);
  assert.equal(paper.toUpperCase(), '#FAFAF8');
  for (const [name, min] of Object.entries(need)) { const v = ratio(tok(name, day), paper); assert.ok(v >= min, `light --${name} is ${v.toFixed(2)}:1 on the paper`); }
  const step = css.match(/:root \{[^}]*--night:\s*(#[0-9A-Fa-f]{6})/)[1];
  assert.equal(step.toUpperCase(), '#F0F0ED', 'the hinge\'s other half: one quiet step, the panel\'s surface');
  const half = css.match(/\n\.half-night \{ (--grey[^}]*)\}/)[1];
  for (const name of ['grey', 'soft']) { const v = ratio(tok(name, half), step); assert.ok(v >= 4.5, `the light night half's --${name} is ${v.toFixed(2)}:1 on its step`); }
  for (const name of ['ink', 'accent']) { const v = ratio(tok(name, day), step); assert.ok(v >= 4.5, `the light --${name} is ${v.toFixed(2)}:1 on the night half`); }
  for (const rule of ['.night-half {', '.half-night { background:']) {
    const at = css.indexOf(rule); assert.ok(at >= 0, rule);
    assert.ok(/background: var\(--night\)/.test(css.slice(at, css.indexOf('}', at))), `${rule} stands on --night`);
  }
  const panel = css.match(/\.panel \{ (--grey[^}]*)\}/)[1];
  for (const name of ['grey', 'soft']) { const v = ratio(tok(name, panel), tok('surface', day)); assert.ok(v >= 4.5, `the panel's --${name} is ${v.toFixed(2)}:1 on its surface`); }
  assert.ok(ratio(tok('soft', panel), tok('surface', day)) > ratio(tok('grey', panel), tok('surface', day)), 'body stays a step above the labels on the panel');
  assert.ok(!/#100F0E|#080807/i.test(bare), 'no old near-black left behind (comments aside)');
  // Dark (Chief, 2026-12-06, option A): the day on charcoal, the night one step deeper.
  const dark = css.match(/html\[data-theme="dark"\] \{([^}]*)\}/)[1];
  const deep = dark.match(/--night:\s*(#[0-9A-Fa-f]{6})/)[1];
  assert.equal(deep.toUpperCase(), '#1A1A1A', 'the dark theme\'s night (option A)');
  const dday = css.match(/html\[data-theme="dark"\], html\[data-theme="dark"\] \.is-day \{([^}]*)\}/)[1];
  const dnight = css.match(/html\[data-theme="dark"\]\[data-light="night"\], html\[data-theme="dark"\] \.half-night \{([^}]*)\}/)[1];
  const dpanel = css.match(/html\[data-theme="dark"\] \.panel \{ ([^}]*)\}/)[1];
  assert.equal(tok('ground', dday).toUpperCase(), '#272727', 'the dark day stands on the charcoal Chief chose');
  assert.equal(tok('ground', dnight), 'var(--night)', 'the dark night on the deeper night');
  assert.ok(lum(rgb(deep).slice(0, 3)) < lum(rgb('#272727').slice(0, 3)), 'night stays the deeper side in the dark theme');
  const dneed = { ink: 7, soft: 4.5, grey: 4.5, accent: 3 };
  for (const [src, ground, where] of [[dday, '#272727', 'dark day'], [dnight, deep, 'dark night']]) {
    for (const [name, min] of Object.entries(dneed)) { const v = ratio(tok(name, src), ground); assert.ok(v >= min, `${where} --${name} is ${v.toFixed(2)}:1, needs ${min}:1`); }
    for (const name of ['plate', 'surface']) assert.ok(lum(rgb(tok(name, src)).slice(0, 3)) > lum(rgb(ground).slice(0, 3)), `${where} ${name} stays a step above its ground`);
  }
  for (const name of ['grey', 'soft']) { const v = ratio(tok(name, dpanel), tok('surface', dday)); assert.ok(v >= 4.5, `the dark panel's --${name} is ${v.toFixed(2)}:1 on its surface`); }
  assert.match(css, /html \{ color-scheme: only light; \}/, 'the light theme refuses a browser\'s own darkening');
});

test('the theme: a ridge and its sun (the pulse as a mountain), top right, no words on screen, named in six languages, set before the first paint', async () => {
  const { readFile } = await import('node:fs/promises');
  const rail = render.renderRail(content('en'));
  assert.match(rail, /<button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark"><svg class="theme-ridge"[^>]*aria-hidden="true"/, 'one mark, named for assistive tech');
  assert.match(rail, /<clipPath id="studio-ridge-sky">[\s\S]*<circle class="ridge-sun"[\s\S]*<path d="M1 12H5L9\.5 4\.5 12\.5 9 14\.5 7 17\.5 12H23"\/>/, 'the sun, clipped at the ridge (Chief, 2026-12-13, option A)');
  assert.doesNotMatch(rail, /return to the dark|let there be light|<svg[^>]*viewBox="0 0 256 256"/, 'no words beside it and no sun (Chief, 2026-12-06)');
  for (const lang of LANGUAGES) {
    const w = content(lang).words.theme;
    for (const k of ['toDarkAria', 'toLightAria']) assert.ok(w[k] && !/^theme\./.test(w[k]), `${lang}: ${k}`);
  }
  const html = await readFile(`${root}templates/studio/index.html`, 'utf8');
  assert.match(html, /localStorage\.getItem\('studio-theme'\)/, 'a chosen theme is read before the first paint');
  assert.match(html, /prefers-color-scheme: dark/, 'else the device\'s own');
  assert.match(html, /r\.setAttribute\('data-theme', theme\)/);
  assert.match(html, /<meta name="darkreader-lock">/, 'a dark-mode extension leaves it alone');
  const css = await readFile(`${root}templates/studio/styles.css`, 'utf8');
  assert.match(css, /html\[data-theme="dark"\] \.ridge-sun-path \{ transform: translateY\(12px\); transition: transform \.62s cubic-bezier\(\.55, 0, \.35, 1\); \}/, 'the sun sets on the Lab\'s curve');
  assert.match(css, /@media \(hover: hover\) \{ \.theme-toggle:hover \.ridge-sun \{ transform: scale\(1\.45\); \} \}/, 'and grows on hover, as the dot did');
  assert.match(css, /html:not\(\.js\) \.theme-toggle \{ display: none; \}/, 'without JavaScript it would do nothing, so it is not shown');
  assert.doesNotMatch(css, /WindSong/, 'the theme\'s words went, and their face with them');
  await assert.rejects(access(`${root}public/studio/fonts/windsong-regular.woff2`), 'no font left behind');
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /font-style: italic/, 'there is no italic (DESIGN.md)');
});

test('the field is the same wherever it is reached, and a cube never hangs one template twice', () => {
  const a = field.chunkPlanes(3, -2, 7, 25);
  const b = field.chunkPlanes(3, -2, 7, 25);
  assert.deepEqual(a, b);
  assert.equal(a.length, field.FIELD.perChunk);
  assert.equal(new Set(a.map((p) => p.t)).size, a.length);
  for (const p of a) {
    assert.ok(Math.abs(p.x - 3 * field.FIELD.chunk) <= field.FIELD.chunk / 2, 'a template stays inside its own cube');
    assert.ok(p.h >= field.FIELD.minH && p.h <= field.FIELD.maxH);
    assert.ok(Math.abs(p.w / p.h - field.FIELD.aspect) < 1e-9);
  }
  assert.notDeepEqual(field.chunkPlanes(3, -2, 8, 25).map((p) => p.t), a.map((p) => p.t));
});

test('the field is scattered: each template in its own cell, and cubes that share a face share no template', () => {
  const C = field.FIELD.chunk;
  let closest = Infinity, shared = 0, checked = 0;
  for (let n = 0; n < 400; n++) {
    const cx = (n * 7) % 23 - 11, cy = (n * 13) % 19 - 9, cz = (n * 5) % 17 - 8;
    const a = field.chunkPlanes(cx, cy, cz, 25, { seed: 12345 });
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      closest = Math.min(closest, Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y, a[i].z - a[j].z));
    }
    const mine = new Set(a.map((p) => p.t));
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      checked++;
      if (field.chunkPlanes(cx + dx, cy + dy, cz + dz, 25, { seed: 12345 }).some((p) => mine.has(p.t))) shared++;
    }
  }
  assert.ok(closest >= 0.3 * C / 2 - 1, `two templates in one cube came within ${closest.toFixed(0)} (cells keep them ≥ ${(0.3 * C / 2).toFixed(0)} apart)`);
  assert.equal(shared, 0, `${shared} of ${checked} face neighbours share a template`);
  const one = field.chunkPlanes(2, 2, 2, 25, { seed: 1 }).map((p) => p.t).join();
  assert.equal(field.chunkPlanes(2, 2, 2, 25, { seed: 1 }).map((p) => p.t).join(), one, 'the same visit, the same field');
  const others = [2, 3, 4, 5, 6].map((sd) => field.chunkPlanes(2, 2, 2, 25, { seed: sd }).map((p) => p.t).join());
  assert.ok(others.some((o) => o !== one), 'another visit, another field');
});

test('the field\'s window holds every card the camera can see, on a laptop, a wide screen and a phone', () => {
  // The flicker of 1 Dec 2026, in part: the window was counted from a cube's corner while planes sit around its
  // centre, and two cubes either side whatever the view, so cards in full view dropped out as the camera crossed a
  // cube's edge mid-flight. Brute force: every plane near the camera that is in view must be in a cube the window keeps.
  const C = field.FIELD.chunk;
  for (const [vw, vh, zoom] of [[1512, 982, 1], [2560, 1440, 1], [390, 844, 0.45], [844, 390, 0.45]]) {
    let missed = 0, seen = 0;
    for (let i = 0; i < 160; i++) {
      const cam = { x: (i * 977.31) % (3 * C) - 1.5 * C, y: (i * 613.7) % (2 * C) - C, z: field.FIELD.focal - i * 141.3 };
      const keep = new Set(field.chunkWindow(cam, { vw, vh, zoom }).map((k) => k.join()));
      const [cx, cy, cz] = [cam.x, cam.y, cam.z].map((v) => Math.round(v / C));
      for (let x = cx - 6; x <= cx + 6; x++) for (let y = cy - 6; y <= cy + 6; y++) for (let z = cz - 3; z <= cz + 1; z++) {
        for (const p of field.chunkPlanes(x, y, z, 25, { seed: 7 })) {
          if (!field.project(p, cam, vw, vh, 80, zoom) || field.presence(p, cam) <= 0) continue;
          seen++;
          if (!keep.has([x, y, z].join())) missed++;
        }
      }
    }
    assert.ok(seen > 500, `the sweep saw ${seen} planes at ${vw}×${vh}`);
    assert.equal(missed, 0, `${missed} of ${seen} planes in view were outside the window at ${vw}×${vh}`);
  }
  assert.ok(field.chunkWindow({ x: 0, y: 0, z: 600 }, { vw: 1512, vh: 982 }).length <= 60, 'and the window stays small');
});

test('one card a template: copies never show together, a shown card holds while in view, focus wins', () => {
  const owners = new Map();
  const frame1 = [{ key: 'a', t: 1, weight: 10 }, { key: 'b', t: 1, weight: 50 }, { key: 'c', t: 2, weight: 5 }];
  let shown = field.chooseShown(frame1, owners);
  assert.deepEqual([...shown].sort(), ['b', 'c'], 'the most prominent copy shows');
  shown = field.chooseShown([{ key: 'a', t: 1, weight: 90 }, { key: 'b', t: 1, weight: 1 }, { key: 'c', t: 2, weight: 5 }], owners);
  assert.ok(shown.has('b') && !shown.has('a'), 'a shown card keeps its place while still in view (no flicker)');
  shown = field.chooseShown([{ key: 'a', t: 1, weight: 90 }, { key: 'c', t: 2, weight: 5 }], owners);
  assert.ok(shown.has('a'), 'when it leaves the view, another copy takes over');
  shown = field.chooseShown([{ key: 'a', t: 1, weight: 90 }, { key: 'd', t: 1, weight: 1 }], owners, 'd');
  assert.ok(shown.has('d') && !shown.has('a'), 'the template in focus wins');
  for (let n = 0; n < 200; n++) {
    const cands = Array.from({ length: 60 }, (_, i) => ({ key: `k${n}-${i}`, t: (i * 7 + n) % 25, weight: (i * 37 + n * 11) % 97 }));
    const out = field.chooseShown(cands, owners);
    const ts = [...out].map((k) => cands.find((c) => c.key === k).t);
    assert.equal(new Set(ts).size, ts.length, 'never two of one template');
  }
});

test('the glide feels the same at 60 and 120 Hz', () => {
  const travel = (hz) => {
    const s = field.createState();
    s.q = 8; // one firm wheel turn
    for (let i = 0; i < hz * 3; i++) field.step(s, 1 / hz);
    return s.O.z;
  };
  const z60 = travel(60), z120 = travel(120);
  assert.ok(z60 > 100, `scroll should move through depth (${z60})`);
  assert.ok(Math.abs(z60 - z120) / z60 < 0.12, `60 Hz ${z60.toFixed(1)} vs 120 Hz ${z120.toFixed(1)}`);
});

test('the cursor leans the view at most 120 px, and not while a template is in focus', () => {
  const s = field.createState();
  for (let i = 0; i < 240; i++) field.step(s, 1 / 60, { pointer: { x: 0.5, y: -0.5 } });
  assert.ok(Math.abs(s.drift.x - 120) < 1 && Math.abs(s.drift.y - 120) < 1, JSON.stringify(s.drift));
  for (let i = 0; i < 240; i++) field.step(s, 1 / 60, { pointer: { x: 0.5, y: -0.5 }, idle: false });
  assert.ok(Math.abs(s.drift.x) < 1);
});

test('focus frames a template and its panel inside the window, no taller than 70 %', () => {
  const p = { x: 900, y: -300, z: -2000, w: 640, h: 400 };
  const { cam, card, panel } = field.frame(p, 1512, 982, { left: 400, panel: 330 });
  assert.ok(card.h <= 0.7 * 982 + 0.5);
  assert.ok(card.x >= 400 && panel.x + panel.w <= 1512 - 32 + 0.5);
  const pr = field.project(p, cam, 1512, 982);
  assert.ok(Math.abs(pr.x - card.x) < 0.5 && Math.abs(pr.y - card.y) < 0.5, 'the camera puts the card where the frame says');
  const phone = field.frame(p, 390, 520, { left: 20, panel: 0, gap: 0, edge: 20, maxH: 0.8, zoom: 0.45 });
  const pp = field.project(p, phone.cam, 390, 520, 80, 0.45);
  assert.ok(Math.abs(pp.w - phone.card.w) < 0.5 && Math.abs(pp.x - phone.card.x) < 0.5, 'and on a phone, at its zoom');
});

test('easing curves start at rest and arrive', () => {
  for (const e of [field.EASE_FLIGHT, field.EASE_OUT]) {
    assert.equal(e(0), 0); assert.equal(e(1), 1);
    let prev = 0;
    for (let x = 0.05; x < 1; x += 0.05) { const y = e(x); assert.ok(y >= prev - 0.02); prev = y; }
  }
});

test('the Archive holds the 25 Odysxi templates, each with both stills', async () => {
  assert.equal(TEMPLATES.length, 25);
  assert.equal(new Set(TEMPLATES.map((t) => t.slug)).size, 25);
  for (const t of TEMPLATES) {
    assert.ok(t.name && t.line, t.slug);
    await access(`${root}public${still(t.slug, 's')}`);
    await access(`${root}public${still(t.slug, 'm')}`);
  }
  assert.match(run('scripts/studio-assets.mjs', '--check'), /match their provenance/);
});

test('every language has its rail, its statements and the home halves, with no missing keys', () => {
  for (const { code } of LANGUAGES) {
    setLang(code);
    const c = content(code);
    for (const p of PAGES) assert.ok(c.words.nav[p] && !c.words.nav[p].includes('.'), `${code} ${p}`);
    const s = statements();
    for (const k of ['photography', 'work', 'research']) assert.ok(s[k].length > 4, `${code} ${k}`);
    assert.ok(c.statements.notes.length > 4 && c.words.readNote, `${code} notes`);
    assert.equal(c.statements.photography, c.words.photographyLine, `${code}: Photography speaks in Chief's voice`);
    assert.ok(c.words.homeDay && c.words.homeNight, code);
    // One sentence across the hinge (Chief, 2026-12-02): the day half never ends the sentence; the night half does.
    assert.match(c.words.homeDay, /[,，、]$/, `${code}: the day line runs on into the night`);
    assert.match(c.words.homeNight, /[.。]$/, `${code}: the night line finishes it`);
    assert.equal(c.albums.length, 6);
    assert.ok(c.work.length >= 8, code);
  }
  setLang('en');
});

test('markup: one rail, the current page marked, every outside link opens safely, text escaped', () => {
  setLang('en');
  const c = content('en');
  const rail = render.renderRail(c, 'research');
  assert.equal((rail.match(/data-page="/g) || []).length, 7);
  assert.match(rail, /data-page="research" aria-current="page"/);
  const all = render.renderStatic(c);
  for (const m of all.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)) assert.match(m[0], /rel="noopener noreferrer"/, m[0]);
  assert.equal(render.esc('<b>"x"&</b>'), '&lt;b&gt;&quot;x&quot;&amp;&lt;/b&gt;');
  const home = render.renderHome(c);
  assert.match(home, /href="#photography\/switzerland"/, 'home features Alpine Serenity');
  assert.match(home, /Alpine Serenity/);
  assert.match(home, /I design and make photographs,<\/p>[\s\S]*and build software to study how systems reason\.<\/p>/, 'one sentence across the hinge');
  assert.match(home, /Continuous Valence-Corrected Intelligence/, 'home features the valence paper');
  assert.doesNotMatch(home, /Higher-Order Epistemic Ghost States|Kasumi/);
  assert.doesNotMatch(all, /%|scroll (up|down)/i, 'no readouts or narrated gestures');
  const aside = render.renderRailAside(c, 'archive');
  assert.match(aside, /data-archive-mode/, 'the Archive keeps its toggle');
  assert.match(aside, />Slider</, 'which names the Slider: the Index is gone (Chief, 2026-12-05)');
  const archive = render.renderArchive(c);
  assert.equal((archive.match(/class="ix-words"/g) || []).length, 25, 'every template keeps its words beside its still');
  assert.match(archive, /aria-labelledby="ix-name-midst" aria-describedby="ix-line-midst"/, 'a still is named and described by its words');
  assert.doesNotMatch(aside, /Twenty-five|aside-line/, 'and no caption (cut at Chief\'s request, 2026-12-01)');
});

test('the Slider: stills meet edge to edge, the one at the middle at full size, its neighbours at 0.56', () => {
  const { stripLayout, SLIDER } = slider;
  for (const p of [0, 3, 12, 24]) {
    const row = stripLayout(p, 25, { w: 700 });
    assert.equal(row[p].dx, 0, `still ${p} sits at the middle`);
    assert.equal(row[p].s, 1);
    if (p > 0) assert.ok(Math.abs(row[p - 1].s - SLIDER.small) < 1e-9);
    if (p < 24) assert.ok(Math.abs(row[p + 1].s - SLIDER.small) < 1e-9);
  }
  for (const p of [0, 0.3, 4.5, 7.77, 23.99, 24, -0.3, 24.3]) {
    const row = stripLayout(p, 25, { w: 700 });
    for (let i = 0; i < 24; i++) {
      const rightEdge = row[i].dx + (700 * row[i].s) / 2, nextLeft = row[i + 1].dx - (700 * row[i + 1].s) / 2;
      assert.ok(Math.abs(nextLeft - rightEdge - SLIDER.gap) < 1e-6, `at ${p}, stills ${i} and ${i + 1} meet`);
    }
  }
});

test('the Slider moves continuously: no still jumps as the row passes from one to the next', () => {
  const { stripLayout } = slider;
  for (let p = -0.5; p < 24.5; p += 0.01) {
    const a = stripLayout(p, 25, { w: 700 }), b = stripLayout(p + 0.001, 25, { w: 700 });
    for (let i = 0; i < 25; i++) {
      assert.ok(Math.abs(a[i].dx - b[i].dx) < 2, `still ${i} jumps at ${p.toFixed(2)}`);
      assert.ok(b[i].dx <= a[i].dx + 1e-9, `still ${i} moves left as the row moves on, at ${p.toFixed(2)}`);
    }
  }
});

test('the Slider settles like a spring: a flick keeps its speed and never overshoots', () => {
  const { springStep, SLIDER } = slider;
  let p = 3.4, v = 6, t = 0, max = p;
  while (t < 1.2) { [p, v] = springStep(p, v, 5, 1 / 240); t += 1 / 240; max = Math.max(max, p); }
  assert.ok(Math.abs(p - 5) < 1e-3, `rests at 5 (${p})`);
  assert.ok(max <= 5 + 1e-6, `never past it (${max})`);
  let q = 0, w = 0, settle = 0;
  while (Math.abs(q - 1) > 5e-4) { [q, w] = springStep(q, w, 1, 1 / 240); settle += 1 / 240; }
  assert.ok(settle > 0.4 && settle < 1.2, `a still settles in about half a second (${settle.toFixed(2)} s)`);
  assert.ok(SLIDER.flickMax <= 4, 'and a flick carries a few stills at most');
});

test('the Slider\'s middle still stands in the content area on a laptop, and fits a phone with room for its words', () => {
  const { sliderGeometry } = slider;
  for (const [vw, vh] of [[1512, 982], [1440, 800], [1920, 1080], [1280, 720]]) {
    const cx = Math.min(400, Math.max(300, vw * 0.265));
    const g = sliderGeometry({ vw, vh, contentLeft: cx });
    assert.ok(!g.narrow && g.x >= cx && g.x + g.w <= vw - 32, `${vw}×${vh}: inside the content area (${g.x}, ${g.w})`);
    assert.ok(g.y + g.h + 120 <= vh, `${vw}×${vh}: words fit under it`);
    assert.ok(Math.abs(g.w / g.h - 1.6) < 0.01, '16:10, as the stills');
  }
  for (const [vw, vh] of [[390, 844], [360, 640], [430, 932]]) {
    const g = sliderGeometry({ vw, vh });
    assert.ok(g.narrow && g.x > 20 && g.x + g.w < vw - 20, `${vw}×${vh}: neighbours peek in at both sides`);
    assert.ok(g.y >= 96 && g.y + g.h + 160 <= vh, `${vw}×${vh}: under the bar, with room for its words`);
  }
});

test('Sunrise & Sunset\'s sideways photograph is shown upright, from Studio\'s own corrected copy; the original file is untouched', async () => {
  const { readFile } = await import('node:fs/promises');
  const { UPRIGHT } = await import('../templates/studio/content.js');
  const sunset = content('en').albums.find((a) => a.id === 'sunset');
  assert.ok(sunset.images.includes('/studio/photos/sunset-port-4-upright.webp'), 'the album shows the upright copy');
  assert.ok(!sunset.images.includes('/img/sunset/sunset-port-4.webp'), 'not the sideways original');
  for (const [from, to] of Object.entries(UPRIGHT)) {
    const meta = JSON.parse(await readFile(`${root}public${to}.json`, 'utf8'));
    assert.equal(meta.source, `public${from}`, 'the sidecar names its source');
    assert.match(meta.operation, /rotated 90° counter-clockwise/);
    const buf = await readFile(`${root}public${to}`);
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
    const { createHash } = await import('node:crypto');
    assert.equal(createHash('sha256').update(await readFile(`${root}public${from}`)).digest('hex'), meta.sourceSha256, 'the original is as it was');
  }
});

test('the photograph preview: left half PREVIOUS, right half NEXT, outside EXIT; it wraps round the album; its words in six languages', async () => {
  const { regionAt, step, LIGHTBOX } = lightboxMod;
  const box = { left: 100, top: 50, right: 900, bottom: 650, width: 800, height: 600 };
  assert.equal(regionAt(120, 300, box), 'prev');
  assert.equal(regionAt(499, 300, box), 'prev');
  assert.equal(regionAt(501, 300, box), 'next');
  assert.equal(regionAt(899, 640, box), 'next');
  for (const [x, y] of [[50, 300], [950, 300], [500, 20], [500, 700]]) assert.equal(regionAt(x, y, box), 'close', `(${x}, ${y}) is outside`);
  assert.equal(step(0, -1, 12), 11, 'back from the first is the last');
  assert.equal(step(11, 1, 12), 0, 'on from the last is the first');
  assert.ok(LIGHTBOX.close < LIGHTBOX.open, 'out faster than in');
  const tau = -1 / (60 * Math.log(1 - LIGHTBOX.follow));
  assert.ok(tau > 0.08 && tau < 0.13, `the word trails about 0.1 s behind (τ ${tau.toFixed(3)} s), as in the reference recording`);
  for (const lang of LANGUAGES) {
    const w = content(lang).words;
    for (const k of ['next', 'previous', 'exit', 'view']) assert.ok(w[k], `${lang}: ${k}`);
  }
  assert.equal(content('en').words.view, 'View', 'VIEW over a photograph (Chief, 2026-12-07)');
  const { TRAIL } = await import('../templates/studio/follow.js');
  assert.equal(LIGHTBOX.follow, TRAIL.follow, 'the preview\'s words and VIEW trail alike');
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(`${root}templates/studio/styles.css`, 'utf8');
  assert.match(css, /\.lb-word, \.view-word \{[^}]*font-family: 'Geist Mono', ui-monospace, Menlo, monospace; font-size: 9px;/, 'the trailing words in Geist Mono, 9 px (Chief, 2026-12-07)');
  assert.equal(content('en').words.exit, 'Exit', 'EXIT, not CLOSE (Chief, 2026-12-07)');
  const album = render.renderPhotography(content('en'), 'switzerland');
  assert.equal((album.match(/<button class="frame" type="button" data-open="\d+"><img /g) || []).length, 12, 'each photograph is a button that opens the preview');
  assert.doesNotMatch(render.renderPhotography(content('en')), /data-open/, 'the albums page still leads to albums');
});

test('the scroll weight is 0.8 s of Lenis, vendored with its licence; the shared package.json is untouched', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(`${root}templates/studio/scroll.js`, 'utf8');
  assert.match(src, /export const SCROLL_WEIGHT = 0\.8;/, 'the Feather weight (Chief, 2026-12-07)');
  assert.match(src, /import Lenis from '\.\/vendor\/lenis\.mjs';/, 'Lenis from Studio\'s own vendor folder');
  assert.match(src, /if \(reduced\) return native;/, 'reduced motion: native scroll');
  assert.match(src, /SCROLL_PREVENT = '\.archive, \.lightbox'/, 'the Archive and the preview keep the wheel');
  assert.match(await readFile(`${root}templates/studio/vendor/lenis-LICENSE.txt`, 'utf8'), /MIT License/);
  assert.match(await readFile(`${root}templates/studio/vendor/lenis.mjs`, 'utf8'), /var version = "1\.3\.4"/, 'the pinned version');
  const pkg = JSON.parse(await readFile(`${root}package.json`, 'utf8'));
  assert.ok(!('lenis' in { ...pkg.dependencies, ...pkg.devDependencies }), 'no dependency added to the shared package');
  const main = await readFile(`${root}templates/studio/main.js`, 'utf8');
  assert.doesNotMatch(main, /scrollIntoView|window\.scrollTo\(0, scrollMemory/, 'every programmatic scroll rides the weight');
});

test('photography: the second card rises faster, rests at the middle, and never runs away', () => {
  assert.equal(riseOffset(0, 900, RISE.offset), 0);
  assert.ok(riseOffset(400, 900, RISE.offset) > 0 && riseOffset(-400, 900, RISE.offset) < 0);
  assert.equal(riseOffset(1e6, 900, RISE.offset), 300, 'held within a third of the window');
  assert.equal(driftOffset(0, 900, 400), 0);
  assert.ok(Math.abs(driftOffset(-1e6, 900, 400)) <= RISE.drift && Math.abs(driftOffset(1e6, 900, 400)) <= RISE.drift);
  assert.ok(driftOffset(-300, 900, 400) > 0, 'a picture above the middle drifts up inside its frame');
});

test('selected work: each captured still has its thumbnail and provenance; the map frames what is seen', async () => {
  const ids = Object.keys(WORK_MEDIA);
  assert.ok(ids.length >= 6, ids.join());
  for (const id of ids) {
    const m = WORK_MEDIA[id];
    assert.ok(/^https:\/\//.test(m.source) || (m.cover && /^Chief's own picture \(/.test(m.source)), `${id}: a public site, or a cover Chief gave`);
    for (const kind of WORK_MEDIA[id].shots) for (const f of [`${id}-${kind}.webp`, `${id}-${kind}-t.webp`]) {
      await access(`${root}public/studio/work/${f}`); await access(`${root}public/studio/work/${f}.json`);
    }
  }
  // Twin-Sparrow and 2041 have no public site: each shows the cover Chief gave (2026-12-01), as its first plate.
  for (const id of ['twin-sparrow', '2041']) {
    assert.deepEqual(WORK_MEDIA[id].shots, ['app'], id);
    const meta = JSON.parse(await (await import('node:fs/promises')).readFile(`${root}public/studio/work/${id}-app.webp.json`, 'utf8'));
    assert.match(meta.sourceSha256, /^[0-9a-f]{64}$/, `${id}: the source picture is fingerprinted`);
    assert.equal(meta.viewport, '1440x900@1');
  }
  setLang('en');
  const html = render.renderWork(content('en'));
  assert.match(html, /<figure class="plate plate-wide" data-plate="twin-sparrow-app"[^>]*><img src="\/studio\/work\/twin-sparrow-app\.webp" alt="Twin-Sparrow, the app at work"/);
  assert.match(html, /data-plate="2041-app"[^>]*><img [^>]*alt="2041, the app at work"/);
  assert.equal((html.match(/class="plate /g) || []).length, ids.reduce((n, id) => n + WORK_MEDIA[id].shots.length, 0));
  for (const m of html.matchAll(/<img [^>]*>/g)) assert.match(m[0], /alt="[^"]+"/, 'every plate is described');
  assert.equal(frameBox([]), null);
  assert.deepEqual(frameBox([{ left: 10, top: 20, width: 48, height: 30 }, { left: 62, top: 20, width: 14, height: 30 }], 3), { left: 7, top: 17, width: 72, height: 36 });
});

test('riffle keeps the Lab contract: 4 + (i mod 3) turns, 0.045 s apart, from i × 0.03 s, landing on itself', () => {
  const word = 'Rhine Tague';
  const ev = riffleSchedule(word);
  const letters = Array.from(word).filter((ch) => ch.trim());
  Array.from(word).forEach((ch, i) => {
    const mine = ev.filter((e) => e.i === i);
    if (!ch.trim()) { assert.equal(mine.length, 0, 'a space never turns'); return; }
    const turns = 4 + (i % 3);
    assert.equal(mine.length, turns + 1);
    mine.forEach((e, t) => {
      assert.equal(e.at, i * RIFFLE.stagger + t * RIFFLE.step);
      if (t < turns) { assert.equal(e.char, letters[(i + 2 * t + 1) % letters.length]); assert.equal(e.running, true); }
    });
    const last = mine[mine.length - 1];
    assert.equal(last.char, ch, 'lands on itself'); assert.equal(last.running, false);
  });
  assert.deepEqual(riffleSchedule('   '), []);
  for (let k = 1; k < ev.length; k++) assert.ok(ev[k].at >= ev[k - 1].at, 'in time order');
});

test('notes: Chief\'s essay is carried whole from the original, read on its own night page, its sources opening safely', () => {
  setLang('en');
  const c = content('en');
  assert.equal(c.notes.length, 1);
  const [n] = c.notes;
  assert.deepEqual([n.slug, n.title, n.kind, n.date], ['what-my-hands-knew-first', 'What My Hands Knew First', 'Field Note', 'Jul 2026']);
  // Whole: every paragraph of the original, in order, word for word (only the links' rel is made safe).
  const original = [...renderArchive().matchAll(/<p class="letter-body[^"]*">([\s\S]*?)<\/p>/g)].map((m) => m[1].trim().replace(/<[^>]+>/g, ''));
  assert.equal(n.paragraphs.length, original.length);
  assert.equal(original.length, 18);
  n.paragraphs.forEach((p, i) => assert.equal(p.html.replace(/<[^>]+>/g, ''), original[i], `paragraph ${i + 1}`));
  assert.deepEqual(n.paragraphs.map((p) => p.role).filter(Boolean), ['lede', 'ending']);
  const page = render.renderNotes(c, n.slug);
  const links = [...page.matchAll(/<a [^>]*href="https:[^"]*"[^>]*>/g)].map((m) => m[0]);
  assert.equal(links.length, 7, 'its seven sources');
  for (const a of links) assert.match(a, /target="_blank" rel="noopener noreferrer"/, a);
  assert.match(page, /<article lang="en">/, 'the essay stays marked English');
  assert.match(page, /<h1 id="note-h" class="statement">What My Hands Knew First<\/h1>/);
  assert.match(page, /href="#notes"/, 'and a way back to Notes');
  const list = render.renderNotes(c);
  assert.match(list, /href="#notes\/what-my-hands-knew-first"/);
  assert.match(list, /I only discover what I believe after I build it\./);
  assert.equal(render.renderNotes(c, 'no-such-note'), list, 'an unknown note opens the list');
  assert.match(render.renderStatic(c), /id="notes\/what-my-hands-knew-first"/, 'readable without JavaScript too');
  for (const { code } of LANGUAGES) { setLang(code); const k = content(code); assert.match(render.renderNotes(k, n.slug), /<article lang="en">/, code); }
  setLang('en');
});

test('Sunrise & Sunset reads "Collections" in Studio; Philippines keeps "Davao"; the shared record is untouched', () => {
  for (const { code } of LANGUAGES) {
    setLang(code);
    const c = content(code);
    const place = (id) => c.albums.find((a) => a.id === id).place;
    assert.ok(place('sunset') && place('sunset') === c.words.placeCollections, `${code} sunset`);
    assert.equal(place('philippines'), t('album.philippines.place'), `${code} philippines`);
  }
  setLang('en');
  const c = content('en');
  assert.equal(t('album.sunset.place'), 'Davao', 'the original portfolio still says Davao');
  assert.match(render.renderPhotography(c, 'sunset'), /<p class="statement-sub">Collections<\/p>/);
  assert.match(render.renderPhotography(c), /<span class="cap-t">Sunrise &amp; Sunset<\/span><span class="cap-l">Collections<\/span>/);
});

test('threads: the six Chief confirmed, each shown on both ends in the rail\'s own words, none pointing at nothing', () => {
  assert.equal(THREADS.length, 6);
  for (const th of THREADS) assert.ok(th.basis && th.ends.length === 2, JSON.stringify(th));
  assert.match(THREADS.find((th) => th.ends.includes('research:Continuous Valence-Corrected Intelligence')).basis, /confirmed by Chief/, 'the inferred one says whose word it rests on');
  for (const { code } of LANGUAGES) {
    setLang(code);
    const c = content(code); // throws if a thread names something the site does not have
    for (const [key, list] of Object.entries(c.threads)) for (const t of list) {
      assert.ok([c.words.nav.work, c.words.nav.research, c.words.nav.notes, c.words.nav.archive].includes(t.kind), `${code} ${key}: ${t.kind}`);
      assert.match(t.href, /^#(work|research|notes|archive)/);
    }
  }
  setLang('en');
  const c = content('en');
  const work = render.renderWork(c), research = render.renderResearch(c);
  const dossier = (id) => work.slice(work.indexOf(`id="work-${id}"`), work.indexOf('</article>', work.indexOf(`id="work-${id}"`)));
  assert.match(dossier('wuweism'), /href="#research\/masa-methods-of-automated-scientific-analysis"/);
  assert.match(dossier('odysxi'), /href="#archive"><span class="kind">Archive<\/span> <span class="w">Odysxi<\/span>/, 'the one thread that crosses into the day');
  assert.match(dossier('relics'), /href="#work\/twin-sparrow"[\s\S]*href="#work\/2041"/);
  assert.match(dossier('twin-sparrow'), /href="#work\/relics"[\s\S]*href="#research\/continuous-valence-corrected-intelligence"/);
  assert.match(dossier('thesislens'), /href="#notes\/what-my-hands-knew-first"/);
  assert.doesNotMatch(dossier('groundwork'), /class="threads"/, 'a piece with no confirmed thread shows none');
  assert.match(research, /id="paper-masa-methods-of-automated-scientific-analysis"[\s\S]*?href="#work\/wuweism"/);
  assert.match(research, /id="paper-continuous-valence-corrected-intelligence"[\s\S]*?href="#work\/twin-sparrow"/);
  assert.match(render.renderNotes(c, 'what-my-hands-knew-first'), /href="#work\/thesislens"/);
  assert.doesNotMatch(render.renderNotes(c), /class="threads"/, 'the Notes list stays as it was (Chief, 2026-12-02); the thread lives on the note itself');
  assert.equal((work.match(/class="chain-next thread"/g) || []).length, 8, 'eight thread links in Selected work (Wu-Weism 1, Relics 2, Twin-Sparrow 2, 2041 1, Odysxi 1, ThesisLens 1)');
});

test('purpose leads to its own approach page inside Studio; the contact address is Studio\'s', () => {
  setLang('en');
  const c = content('en');
  const purpose = render.renderPurpose(c);
  assert.match(purpose, /href="#purpose\/approach"/, 'More on my approach stays in Studio');
  const approach = render.renderPurpose(c, 'approach');
  assert.match(approach, /My approach/);
  for (const p of c.purpose.paragraphs) assert.ok(approach.includes(render.esc(p)), 'the approach holds its three paragraphs');
  assert.match(approach, /href="#purpose"/, 'and a way back');
  const all = render.renderStatic(c) + render.renderRail(c);
  assert.doesNotMatch(all, /templates\/quiet|templates\/ocean/, 'Studio never sends a reader to another edition');
  assert.match(all, /mailto:rltague@mcm\.edu\.ph/);
  assert.doesNotMatch(all, /gmail/i, 'the old address is gone from Studio');
});

test('the tab shows the Xi eye: Studio\'s own icon, with its PNG fallbacks; the shared >_ mark stays for the original', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(`${root}templates/studio/index.html`, 'utf8');
  const icons = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"?]+)/g)].map((m) => m[1]);
  assert.deepEqual(icons, ['/studio/xi-eye.svg', '/studio/xi-eye-32.png', '/studio/xi-eye-180.png']);
  assert.doesNotMatch(html, /web_profile_code/, 'Studio no longer uses the shared >_ mark');
  for (const f of icons) await access(`${root}public${f}`);
  const svg = await readFile(`${root}public/studio/xi-eye.svg`, 'utf8');
  assert.equal((svg.match(/<path class="m"/g) || []).length, 2, 'two lids');
  assert.match(svg, /<rect class="p"/, 'and the pupil');
  assert.match(svg, /prefers-color-scheme:dark/, 'it turns light in a dark browser');
  await access(`${root}public/web_profile_code.svg`);
});

test('before the first paint: the light matches routes.js for every page, and the arrival is decided once a visit', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(`${root}templates/studio/index.html`, 'utf8');
  const map = Function(`return ${html.match(/var light = (\{[^}]*\})/)[1]}`)();
  for (const p of PAGES) assert.equal(map[p] || 'hinge', lightOf(p), `${p}: a deep link must not flash the wrong ground`);
  assert.match(html, /sessionStorage\.getItem\('studio-arrived'\)/, 'once a visit');
  assert.match(html, /prefers-reduced-motion: reduce/, 'never under reduced motion');
  assert.match(html, /p !== 'archive'/, 'not on the Archive');
  assert.match(html, /<div class="arrival" aria-hidden="true"><div class="arrival-half arrival-top">[\s\S]*?<div class="arrival-half arrival-bottom">[\s\S]*?<svg class="arrival-pupil"/, 'the veil in two halves, a lid each, and the pupil; hidden from assistive tech');
  const css = await readFile(`${root}templates/studio/styles.css`, 'utf8');
  assert.match(css, /^\.arrival \{ display: none; \}/m, 'nothing shows without JavaScript');
  assert.match(css, /animation: arrival-failsafe 0s linear 4s forwards/, 'a failsafe lifts the veil if the script never runs');
});

test('the arrival lasts about 1.5 s when the page is ready in time, and its parts keep their order', async () => {
  const { plan, ARRIVAL } = await import('../templates/studio/arrival.js');
  const home = plan({ slides: true });
  assert.ok(Math.abs(home.end - 1500) <= 80, `Home: ${home.end} ms`);
  assert.ok(home.split >= ARRIVAL.open, 'the veil splits only once the eye is open');
  assert.ok(home.dayLine < home.slide && home.slide < home.nightLine && home.nightLine < home.paper, 'day line, then the night comes in, then the night line, then what stands on it');
  const plain = plan({ slides: false });
  assert.ok(plain.end <= home.end && plain.end >= 1100, `a page without the hinge: ${plain.end} ms`);
});

test('Photography reads "Photography trains my eye to see…"; album captions are set in Geist Mono, with its licence', async () => {
  setLang('en');
  const c = content('en');
  assert.match(render.renderPhotography(c), /<p class="statement">Photography trains my eye to see what is actually there\.<\/p>/);
  assert.match(t('purpose.p1'), /The photograph trains the eye/, 'the shared paragraph (and Purpose) keep their own words');
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(`${root}templates/studio/styles.css`, 'utf8');
  assert.match(css, /\.cap-t \{[^}]*font-family: 'Geist Mono'/);
  await access(`${root}public/studio/fonts/geist-mono-regular.woff2`);
  assert.match(await readFile(`${root}public/studio/fonts/geist-mono-OFL.txt`, 'utf8'), /SIL Open Font License/);
});

test('the English edition in index.html matches its renderer', () => {
  assert.match(run('scripts/studio-sync.mjs', '--check'), /matches its renderer/);
});

test('lesz25.com/ serves Studio: the root rewrite points at Studio\'s built page', async () => {
  const { readFile } = await import('node:fs/promises');
  const vercel = JSON.parse(await readFile(`${root}vercel.json`, 'utf8'));
  // A route, not a rewrite: Vercel serves an existing file (the root index.html, Quiet's copy) before any
  // rewrite, but evaluates routes first, so / reaches Studio while the original files stay as they are.
  assert.equal(vercel.rewrites, undefined, 'a rewrite would lose to the root index.html');
  const rule = (vercel.routes || []).find((r) => r.src === '^/$');
  assert.equal(rule && rule.dest, '/templates/studio/index.html');
  const config = (await import('../vite.config.js')).default;
  assert.equal(config.build.rollupOptions.input.studio, `${root}templates/studio/index.html`, 'and that page is built');
  const html = await readFile(`${root}templates/studio/index.html`, 'utf8');
  for (const m of html.matchAll(/(?:src|href)="(\/(?!\/)[^"]*|https?:[^"]*|#[^"]*|mailto:[^"]*|\.\/[^"]*)"/g)) assert.ok(!m[1].startsWith('../'), m[1]);
  assert.match(html, /href="\.\/styles\.css"/, 'Vite rewrites its own entry assets to absolute paths at build');
});

test('Studio never changes the original portfolio', (t) => {
  try { execFileSync('git', ['rev-parse', '--verify', 'origin/main'], { cwd: root, stdio: 'ignore' }); }
  catch { t.skip('no origin/main to compare with'); return; }
  assert.match(run('scripts/studio-boundary.mjs'), /boundary holds/);
});
