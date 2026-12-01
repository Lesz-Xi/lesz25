// Studio: routes and light, the Archive's field, content in six languages, markup, and its boundary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access } from 'node:fs/promises';

Object.defineProperty(globalThis, 'navigator', { value: { languages: ['en'], language: 'en' }, configurable: true });
globalThis.document = globalThis.document || { documentElement: {}, querySelectorAll: () => [], querySelector: () => null };

const { parseRoute, lightOf, hrefOf, PAGES } = await import('../templates/studio/routes.js');
const field = await import('../templates/studio/field.js');
const { LANGUAGES, setLang } = await import('../src/i18n.js');
const { content, statements, still } = await import('../templates/studio/content.js');
const render = await import('../templates/studio/render.js');
const { TEMPLATES } = await import('../templates/studio/archive-data.js');
const { WORK_MEDIA } = await import('../templates/studio/work-media.js');
const { riseOffset, driftOffset, RISE } = await import('../templates/studio/rise.js');
const { frameBox } = await import('../templates/studio/workmap.js');
const root = new URL('../', import.meta.url).pathname;
const run = (script, ...args) => execFileSync('node', [script, ...args], { cwd: root, encoding: 'utf8' });

test('each page stands in its light: day for what is seen, night for what is reasoned and built', () => {
  assert.deepEqual(PAGES, ['archive', 'photography', 'work', 'research', 'purpose', 'about']);
  assert.equal(lightOf('archive'), 'day');
  assert.equal(lightOf('photography'), 'day');
  for (const p of ['work', 'research', 'purpose']) assert.equal(lightOf(p), 'night');
  for (const p of ['home', 'about']) assert.equal(lightOf(p), 'hinge');
  assert.deepEqual(parseRoute('#archive/kasumi'), { page: 'archive', item: 'kasumi' });
  assert.deepEqual(parseRoute('#nowhere'), { page: 'home', item: '' });
  assert.deepEqual(parseRoute(''), { page: 'home', item: '' });
  assert.deepEqual(parseRoute('#archive/%E0%A4%A'), { page: 'archive', item: '' }, 'a malformed link does not throw');
  assert.equal(hrefOf('work', 'relics'), '#work/relics');
  assert.equal(hrefOf('home'), '#/');
});

test('the field is the same wherever it is reached, and a cube never hangs one template twice', () => {
  const a = field.chunkPlanes(3, -2, 7, 25);
  const b = field.chunkPlanes(3, -2, 7, 25);
  assert.deepEqual(a, b);
  assert.equal(a.length, field.FIELD.perChunk);
  assert.equal(new Set(a.map((p) => p.t)).size, a.length);
  const reach = (field.FIELD.chunk / 2 - 100) * field.FIELD.spread;
  for (const p of a) {
    assert.ok(Math.abs(p.x - 3 * field.FIELD.chunk) <= reach);
    assert.ok(p.h >= field.FIELD.minH && p.h <= field.FIELD.maxH);
    assert.ok(Math.abs(p.w / p.h - field.FIELD.aspect) < 1e-9);
  }
  assert.notDeepEqual(field.chunkPlanes(3, -2, 8, 25).map((p) => p.t), a.map((p) => p.t));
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
    assert.ok(c.words.homeDay && c.words.homeNight, code);
    assert.equal(c.albums.length, 6);
    assert.ok(c.work.length >= 8, code);
  }
  setLang('en');
});

test('markup: one rail, the current page marked, every outside link opens safely, text escaped', () => {
  setLang('en');
  const c = content('en');
  const rail = render.renderRail(c, 'research');
  assert.equal((rail.match(/data-page="/g) || []).length, 6);
  assert.match(rail, /data-page="research" aria-current="page"/);
  const all = render.renderStatic(c);
  for (const m of all.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)) assert.match(m[0], /rel="noopener noreferrer"/, m[0]);
  assert.equal(render.esc('<b>"x"&</b>'), '&lt;b&gt;&quot;x&quot;&amp;&lt;/b&gt;');
  assert.doesNotMatch(all, /%|scroll (up|down)/i, 'no readouts or narrated gestures');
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
    assert.match(WORK_MEDIA[id].source, /^https:\/\//);
    for (const kind of WORK_MEDIA[id].shots) for (const f of [`${id}-${kind}.webp`, `${id}-${kind}-t.webp`]) {
      await access(`${root}public/studio/work/${f}`); await access(`${root}public/studio/work/${f}.json`);
    }
  }
  setLang('en');
  const html = render.renderWork(content('en'));
  assert.equal((html.match(/class="plate /g) || []).length, ids.reduce((n, id) => n + WORK_MEDIA[id].shots.length, 0));
  for (const m of html.matchAll(/<img [^>]*>/g)) assert.match(m[0], /alt="[^"]+"/, 'every plate is described');
  assert.equal(frameBox([]), null);
  assert.deepEqual(frameBox([{ left: 10, top: 20, width: 48, height: 30 }, { left: 62, top: 20, width: 14, height: 30 }], 3), { left: 7, top: 17, width: 72, height: 36 });
});

test('the English edition in index.html matches its renderer', () => {
  assert.match(run('scripts/studio-sync.mjs', '--check'), /matches its renderer/);
});

test('Studio never changes the original portfolio', (t) => {
  try { execFileSync('git', ['rev-parse', '--verify', 'origin/main'], { cwd: root, stdio: 'ignore' }); }
  catch { t.skip('no origin/main to compare with'); return; }
  assert.match(run('scripts/studio-boundary.mjs'), /boundary holds/);
});
