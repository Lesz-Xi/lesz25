// Studio in a real Chrome, driven over the DevTools protocol (no package needed).
// Serve the site first (npm run build && npx vite preview --port 4317), then:
//   STUDIO_URL=http://127.0.0.1:4317/templates/studio/ node tests/studio.browser.mjs
// Env: CHROME (path to Chrome), SHOTS (a folder for screenshots, optional).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const BASE = process.env.STUDIO_URL || 'http://127.0.0.1:4317/templates/studio/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = process.env.SHOTS || '';
const PORT = 9400 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = await mkdtemp(join(tmpdir(), 'studio-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--window-size=1512,982', 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 50 && !version; i++) { await sleep(100); try { version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { /* starting */ } }
assert.ok(version, 'Chrome did not start');

const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0; const pending = new Map(); const listeners = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { const { res, rej } = pending.get(d.id); pending.delete(d.id); d.error ? rej(new Error(d.error.message)) : res(d.result); }
  else listeners.forEach((fn) => fn(d));
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const problems = [];
const results = [];
// Every tab a check opens is closed when the check ends, pass or fail: a tab left open pushes the main one into the
// background, where Chrome throttles animation frames and the Archive never draws (2026-12-02, a live run stalled).
const openPages = new Set();
async function page({ width = 1512, height = 982, reduced = false, mobile = false, dpr = 1, lang = '', arrival = false, scheme = 'light' } = {}) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Log.enable'); await s('Network.enable');
  listeners.push((d) => {
    if (d.sessionId !== sessionId) return;
    if (d.method === 'Runtime.exceptionThrown') problems.push(`page error: ${d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text}`);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') problems.push(`console: ${d.params.args.map((a) => a.value || a.description).join(' ')}`);
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) problems.push(`HTTP ${d.params.response.status}: ${d.params.response.url}`);
  });
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
  // The device's colour scheme is pinned (light unless a check asks), so the suite reads the same on a Mac in dark mode.
  await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, ...(reduced ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [])] });
  if (lang) await s('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('rhine-lang', ${JSON.stringify(lang)}); } catch (e) {}` });
  // Each tab is a new visit, so the arrival would play in every check; only the arrival's own checks let it.
  if (!arrival) await s('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('studio-arrived', '1'); } catch (e) {}` });
  const ev = async (expression) => { const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expression); return r.result.value; };
  const go = async (hash) => { await s('Page.navigate', { url: BASE + hash }); await sleep(500); };
  const mouse = (type, x, y, extra = {}) => s('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const key = async (k, code) => {
    const vk = code === 'Escape' ? 27 : code === 'Enter' ? 13 : 0;
    await s('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, ...(code === 'Enter' ? { text: '\r' } : {}) });
    await s('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  };
  const shot = async (name) => { if (!SHOTS) return; const r = await s('Page.captureScreenshot', { format: 'png' }); await writeFile(join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64')); };
  let api;
  const close = () => { openPages.delete(api); return send('Target.closeTarget', { targetId }).catch(() => {}); };
  // Wait for a condition in the page, up to ms, instead of guessing a beat (a cold production load is slower).
  const until = async (expression, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expression)) return true; await sleep(50); } return false; };
  // The colour actually drawn at one CSS pixel of the viewport: a 1×1 screenshot, its PNG decoded here. The clip is in
  // page coordinates once the page scrolls (measured), so the scroll is added. With one pixel and no row above it,
  // every PNG filter leaves the bytes as they are, so the first pixel after the filter byte is the colour.
  const pixel = async (x, y) => {
    const [sx, sy] = await ev('[scrollX, scrollY]');
    const buf = Buffer.from((await s('Page.captureScreenshot', { format: 'png', clip: { x: x + sx, y: y + sy, width: 1, height: 1, scale: 1 } })).data, 'base64');
    const idat = []; let at = 8;
    while (at < buf.length) { const len = buf.readUInt32BE(at); const type = buf.toString('ascii', at + 4, at + 8); if (type === 'IDAT') idat.push(buf.subarray(at + 8, at + 8 + len)); at += 12 + len; }
    const raw = inflateSync(Buffer.concat(idat)); return [raw[1], raw[2], raw[3]];
  };
  api = { s, ev, go, mouse, key, shot, close, until, pixel };
  openPages.add(api);
  return api;
}
// Each check has two minutes; a stall becomes a named failure, not a silent hang. Results print as they land.
const CHECK_LIMIT = 120000;
async function check(name, fn) {
  const before = new Set(openPages);
  let timer;
  const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`timed out after ${CHECK_LIMIT / 1000} s`)), CHECK_LIMIT); });
  try { await Promise.race([fn(), limit]); results.push(`ok   ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
  finally {
    clearTimeout(timer);
    for (const pg of [...openPages]) if (!before.has(pg)) await pg.close();
  }
  if (process.env.PROGRESS) console.log(results[results.length - 1].split('\n')[0].slice(0, 160));
}

const FOCUS_SHOWN = `(() => { const k = window.__studioArchive.state.focusKey; const n = k && document.querySelector('.field .card[data-key="' + k + '"]');
  if (!n) return 'no card for the focused template';
  const b = n.getBoundingClientRect();
  if (n.style.visibility !== 'visible') return 'hidden'; if (+n.style.opacity < 0.9) return 'faint ' + n.style.opacity;
  if (b.width < 300) return 'small ' + b.width;
  if (!n.querySelector('img').src.endsWith('-day-m.webp')) return 'still the small still';
  return 'shown'; })()`;
// Watches every card each frame: which inline properties change, and whether any card shows without its picture.
// A flight may change only what the compositor applies without repainting (transform, opacity, visibility); the
// flicker of 1 Dec 2026 came from a painted wash and a z-index rewritten on every card, every frame.
const WATCH = `(() => { const W = window.__watch = { props: {}, bare: [], frames: 0, on: true }; let prev = new Map();
  const parse = (s) => { const o = {}; for (const d of (s || '').split(';')) { const i = d.indexOf(':'); if (i > 0) o[d.slice(0, i).trim()] = d.slice(i + 1).trim(); } return o; };
  (function loop() { const next = new Map();
    for (const c of document.querySelectorAll('.field .card')) {
      const st = parse(c.getAttribute('style')); next.set(c, st); const was = prev.get(c);
      if (was) for (const k of new Set([...Object.keys(st), ...Object.keys(was)])) if (st[k] !== was[k]) W.props[k] = (W.props[k] || 0) + 1;
      const img = c.querySelector('img');
      if (c.style.visibility === 'visible' && +c.style.opacity > 0.004 && !(img && img.complete && img.naturalWidth > 0)) W.bare.push(c.dataset.slug);
    }
    prev = next; W.frames++; if (W.on) requestAnimationFrame(loop); })();
  return 1; })()`;
const COMPOSITOR = ['transform', 'opacity', 'visibility'];
const CARD_IN_REACH = (left) => `(() => { const cs = [...document.querySelectorAll('.field .card')].filter(c => c.style.visibility === 'visible' && +c.style.opacity > .5);
    const r = cs.map(c => c.getBoundingClientRect()).filter(b => b.left > ${left} && b.width > 60 && b.right < innerWidth && b.top > 0 && b.bottom < innerHeight);
    if (!r.length) return null; const b = r[0]; return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const p = await page();

await check('home stands on the hinge: day half, night half, rail', async () => {
  await p.go('#/'); await sleep(700);
  // A cold first visit can take longer than a beat for the photograph: wait for it, up to 8 s, rather than guess.
  await p.ev(`new Promise((ok) => { const i = document.querySelector('.specimen img'); const t = setTimeout(ok, 8000);
    if (i.complete && i.naturalWidth) { clearTimeout(t); ok(); } else { i.addEventListener('load', () => { clearTimeout(t); ok(); }, { once: true }); i.addEventListener('error', () => { clearTimeout(t); ok(); }, { once: true }); } })`);
  assert.equal(await p.ev('document.documentElement.dataset.light'), 'hinge');
  assert.equal(await p.ev('getComputedStyle(document.querySelector(".night-half")).opacity'), '1');
  assert.equal(await p.ev('document.querySelectorAll(".rail-nav [data-page]").length'), 7);
  const spec = await p.ev(`(() => { const f = document.querySelector('.specimen .frame').getBoundingClientRect(); const i = document.querySelector('.specimen img');
    return { w: f.width, h: f.height, loaded: i.complete && i.naturalWidth > 0, href: document.querySelector('.specimen').getAttribute('href'), paper: document.querySelector('.half-night .paper-title').textContent }; })()`);
  assert.ok(spec.w > spec.h * 1.2, `the feature card is landscape (${spec.w}×${spec.h})`);
  assert.ok(spec.loaded, 'the feature photograph loads');
  assert.equal(spec.href, '#photography/switzerland');
  assert.equal(spec.paper, 'Continuous Valence-Corrected Intelligence');
  await p.shot('01-home');
});

await check('the rail holds still across pages; the light changes with the mind', async () => {
  await p.ev('window.__railMark = document.querySelector("[data-rail]"); window.__railBox = JSON.stringify(document.querySelector(".rail-nav").getBoundingClientRect()); 1');
  const seen = {};
  for (const [hash, light] of [['#research', 'night'], ['#photography', 'day'], ['#work', 'night'], ['#notes', 'night'], ['#about', 'hinge'], ['#purpose', 'night']]) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(500); // past the 0.35 s dot transition
    seen[hash] = await p.ev('document.documentElement.dataset.light');
    assert.equal(seen[hash], light, `${hash} should be ${light}`);
    assert.ok(await p.ev('window.__railMark === document.querySelector("[data-rail]")'), 'the rail element was replaced');
    assert.equal(await p.ev('JSON.stringify(document.querySelector(".rail-nav").getBoundingClientRect())'), await p.ev('window.__railBox'), 'the rail moved');
    assert.equal(await p.ev(`document.querySelector('.rail-nav [aria-current="page"]').dataset.page`), hash.slice(1));
    const mark = await p.ev(`(() => { const a = document.querySelector('.rail-nav [aria-current="page"]'); const d = getComputedStyle(a, '::before');
      return { underline: getComputedStyle(a.querySelector('.w')).textDecorationLine, w: d.width, r: d.borderRadius, others: [...document.querySelectorAll('.rail-nav .rail-link:not([aria-current])')].map((x) => getComputedStyle(x, '::before').transform) }; })()`);
    assert.equal(mark.underline, 'none', 'the current page is not underlined');
    assert.equal(mark.w, '4px', 'a small dot marks it'); assert.equal(mark.r, '50%');
    // At rest the others are scale(0); on a busy machine the ease can still be a hair from 0 (seen: 2.9e-14), which shows nothing.
    assert.ok(mark.others.every((t) => Math.abs(parseFloat(t.slice(7))) < 1e-3), `only the current page has a dot: ${mark.others}`);
    assert.equal(await p.ev('getComputedStyle(document.documentElement).scrollbarWidth + getComputedStyle(document.body).scrollbarWidth'), 'nonenone', 'no scrollbar');
  }
});

await check('riffle: a hovered label runs through its own letters in the accent and lands, without moving', async () => {
  await p.ev('location.hash = "#research"; 1'); await sleep(700);
  const box = await p.ev(`(() => { const a = document.querySelector('.rail-nav [data-page=photography]'); const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width }; })()`);
  await p.mouse('mouseMoved', 900, 600); await sleep(100);
  await p.mouse('mouseMoved', box.x, box.y); await sleep(90);
  const mid = await p.ev(`(() => { const a = document.querySelector('.rail-nav [data-page=photography]');
    return { running: a.querySelectorAll('.rf-c.is-running').length, shown: [...a.querySelectorAll('.rf-c')].map((c) => c.textContent).join(''), color: getComputedStyle(a.querySelector('.rf-c.is-running') || a).color,
      w: a.getBoundingClientRect().width, name: a.querySelector('.sr-only').textContent, dot: getComputedStyle(a, '::before').transform }; })()`);
  await p.shot('14-riffle-mid');
  assert.ok(mid.running > 0, 'letters are running');
  assert.notEqual(mid.shown, 'Photography', 'the word is mid-riffle');
  assert.equal(mid.color, 'rgb(185, 71, 8)', 'in the accent while it runs (the light theme\'s, on every page)');
  assert.ok(Math.abs(mid.w - box.w) < 0.5, `the word never moves (${box.w} → ${mid.w})`);
  assert.equal(mid.name, 'Photography', 'assistive technology still reads the word');
  assert.notEqual(mid.dot, 'matrix(0, 0, 0, 0, 0, 0)', 'a hovered nav item gets the dot');
  await sleep(700);
  const end = await p.ev(`(() => { const a = document.querySelector('.rail-nav [data-page=photography]'); return { running: a.querySelectorAll('.rf-c.is-running').length, shown: [...a.querySelectorAll('.rf-c')].map((c) => c.textContent).join('') }; })()`);
  assert.equal(end.running, 0); assert.equal(end.shown, 'Photography', 'it lands on itself');
});

await check('buttons: a hovered action gets the dot, never an underline', async () => {
  const b = await p.ev(`(() => { const a = document.querySelector('.galley .action'); const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.mouse('mouseMoved', b.x, b.y); await sleep(450);
  const st = await p.ev(`(() => { const a = document.querySelector('.galley .action'); return { dot: getComputedStyle(a, '::before').transform, w: getComputedStyle(a, '::before').width, line: getComputedStyle(a.querySelector('.w')).textDecorationLine }; })()`);
  await p.shot('15-button-dot');
  assert.equal(st.dot, 'matrix(1, 0, 0, 1, 0, 0)'); assert.equal(st.w, '4px'); assert.equal(st.line, 'none');
  await p.mouse('mouseMoved', 900, 900); await sleep(400);
  assert.equal(await p.ev(`getComputedStyle(document.querySelector('.galley .action'), '::before').transform`), 'matrix(0, 0, 0, 0, 0, 0)', 'the dot leaves with the pointer');
});

await check('research is the galley; work chains eight dossiers; photography pairs six albums', async () => {
  await p.ev('location.hash = "#research"; 1'); await sleep(700);
  assert.equal(await p.ev('document.querySelectorAll(".galley .row").length'), 5);
  await p.shot('02-research');
  await p.ev('location.hash = "#work"; 1'); await sleep(700);
  assert.ok(await p.ev('document.querySelectorAll(".dossier").length') >= 8);
  assert.ok(await p.ev('document.querySelectorAll("[data-rail-aside] [data-work]").length') >= 8);
  await p.shot('03-work');
  await p.ev('location.hash = "#photography"; 1'); await sleep(900);
  assert.equal(await p.ev('document.querySelectorAll(".photo .pcard").length'), 6);
  assert.equal(await p.ev('[...document.querySelectorAll(".photo img")].filter(i => i.complete && i.naturalWidth === 0).length'), 0, 'a cover failed to load');
  await p.shot('04-photography');
  await p.ev('location.hash = "#photography/paris"; 1'); await sleep(700);
  assert.ok(await p.ev('document.querySelectorAll(".is-album .pcard").length') >= 8);
});

await check('photography: the second card of a pair rises faster, the picture drifts, captions ink in', async () => {
  await p.ev('location.hash = "#photography"; 1'); await sleep(800);
  await p.ev('window.scrollTo(0, 0); 1'); await sleep(300);
  const read = () => p.ev(`(() => { const pr = document.querySelector('.pair'); const [a, b] = pr.querySelectorAll('.pcard');
    const m = (el) => new DOMMatrix(getComputedStyle(el).transform).m42; return { a: m(a), b: m(b), img: getComputedStyle(b.querySelector('img')).transform }; })()`);
  const top = await read();
  await p.ev('window.scrollTo(0, 700); 1'); await sleep(400);
  const lower = await read();
  await p.ev('window.scrollTo(0, 1400); 1'); await sleep(400);
  const lowest = await read();
  assert.equal(top.a, 0); assert.equal(lower.a, 0, 'the first card moves with the page');
  assert.ok(lower.b < top.b - 40, `the second card should rise (${top.b} → ${lower.b})`);
  assert.ok(lowest.b <= lower.b, `and keep rising, never fall back (${lower.b} → ${lowest.b})`);
  await p.ev('window.scrollTo(0, 700); 1'); await sleep(300);
  assert.notEqual(top.img, lower.img, 'the picture drifts inside its frame');
  assert.ok(await p.ev('document.querySelectorAll(".pcard .is-inked").length') >= 2);
  await p.shot('04b-photography-scrolled');
  await p.ev('window.scrollTo(0, 0); 1');
});

await check('selected work: plates on changing grounds; the map frame follows the scroll', async () => {
  await p.ev('location.hash = "#work"; 1'); await sleep(900);
  assert.ok(await p.ev('document.querySelectorAll(".plate").length') >= 18);
  assert.ok(await p.ev('document.querySelectorAll(".map-thumb").length') >= 18);
  await p.ev('document.querySelector(".plate").scrollIntoView({ block: "center" }); 1'); await sleep(700);
  const f1 = await p.ev('document.querySelector(".map-frame").getBoundingClientRect().top');
  await p.ev('[...document.querySelectorAll(".dossier")].filter((d) => d.querySelector(".plate"))[3].querySelector(".plate").scrollIntoView({ block: "center" }); 1'); await sleep(700);
  const f2 = await p.ev('document.querySelector(".map-frame").getBoundingClientRect().top');
  assert.ok(f2 > f1 + 20, `the frame should move down the map (${f1} → ${f2})`);
  assert.equal(await p.ev('[...document.querySelectorAll(".plate img")].filter(i => i.complete && i.naturalWidth === 0).length'), 0, 'a plate failed to load');
  await p.shot('03b-work-plates');
  // Twin-Sparrow and 2041 show the covers Chief gave, loaded, at 16:10, with the map holding their thumbnails.
  for (const id of ['twin-sparrow', '2041']) {
    await p.ev(`document.querySelector('#work-${id} .plate').scrollIntoView({ block: 'center' }); 1`); await sleep(900);
    const cover = await p.ev(`(() => { const i = document.querySelector('#work-${id} .plate img'); const b = i.getBoundingClientRect();
      return { loaded: i.complete && i.naturalWidth === 1440, ratio: +(b.width / b.height).toFixed(2), alt: i.alt, thumb: !!document.querySelector('.map-thumb.is-app') }; })()`);
    assert.deepEqual(cover, { loaded: true, ratio: 1.6, alt: `${id === '2041' ? '2041' : 'Twin-Sparrow'}, the app at work`, thumb: true }, id);
  }
  await p.shot('03c-work-covers');
  await p.ev('window.scrollTo(0, 0); 1');
});

await check('threads: a project leads to its paper, its row in view; Odysxi crosses into the day', async () => {
  await p.ev('location.hash = "#work/wuweism"; 1'); await sleep(1200);
  const link = '#work-wuweism .threads a[href="#research/masa-methods-of-automated-scientific-analysis"]';
  // Riffle splits the name into letters and keeps the word for assistive tech in .sr-only: read that.
  assert.equal(await p.ev(`(() => { const a = document.querySelector('${link}'); return a.querySelector('.kind').textContent + ' ' + (a.querySelector('.sr-only') || a.querySelector('.w')).textContent; })()`), 'Research MASA — Methods of Automated Scientific Analysis', 'the thread names the register, then the piece');
  await p.ev(`document.querySelector('${link}').click(); 1`); await sleep(1300);
  const row = await p.ev(`(() => { const r = document.querySelector('#paper-masa-methods-of-automated-scientific-analysis').getBoundingClientRect();
    return { hash: location.hash, light: document.documentElement.dataset.light, inView: r.top >= 0 && r.bottom <= innerHeight,
      back: !!document.querySelector('#paper-masa-methods-of-automated-scientific-analysis .threads a[href="#work/wuweism"]') }; })()`);
  assert.deepEqual(row, { hash: '#research/masa-methods-of-automated-scientific-analysis', light: 'night', inView: true, back: true });
  await p.shot('22-thread-to-paper');
  await p.ev('location.hash = "#work/odysxi"; 1'); await sleep(1200);
  await p.ev(`document.querySelector('#work-odysxi .threads a[href="#archive"]').click(); 1`); await sleep(1000);
  assert.deepEqual(await p.ev('[location.hash, document.documentElement.dataset.light]'), ['#archive', 'day'], 'the thread crosses the light');
  await p.ev('location.hash = "#research"; 1'); await sleep(900);
});

await check('purpose: More on my approach opens Studio\'s own approach page, at night, and leads back', async () => {
  await p.ev('location.hash = "#purpose"; 1'); await sleep(600);
  assert.equal(await p.ev('document.querySelector(".purpose > .action").getAttribute("href")'), '#purpose/approach');
  await p.ev('document.querySelector(".purpose > .action").click(); 1'); await sleep(700);
  assert.equal(await p.ev('location.hash'), '#purpose/approach');
  assert.equal(await p.ev('location.pathname'), new URL(BASE).pathname, 'still in Studio');
  assert.equal(await p.ev('document.documentElement.dataset.light'), 'night');
  assert.equal(await p.ev('document.querySelector("#view h1").textContent'), 'My approach');
  assert.equal(await p.ev('document.querySelectorAll(".approach .reading p").length'), 3);
  assert.equal(await p.ev(`document.querySelector('.rail-nav [aria-current="page"]').dataset.page`), 'purpose');
  assert.equal(await p.ev('document.title'), 'My approach — Rhine Tague');
  assert.equal(await p.ev('document.activeElement.id'), 'approach-h', 'focus moved to the heading');
  assert.equal(await p.ev('getComputedStyle(document.activeElement).outlineStyle'), 'none', 'the focused heading draws no ring');
  await p.shot('17-approach');
  await p.ev('document.querySelector(".approach > .action").click(); 1'); await sleep(600);
  assert.equal(await p.ev('location.hash'), '#purpose');
  assert.equal(await p.ev('document.querySelector(".rail-foot").textContent'), 'rltague@mcm.edu.ph');
  assert.equal(await p.ev('document.querySelector(".rail-foot").getAttribute("href")'), 'mailto:rltague@mcm.edu.ph');
});

await check('the light theme: every page on Photography\'s paper; only the hinge\'s other half keeps one quiet step; the dark theme keeps its two grounds', async () => {
  const PAGES = [['#photography', 'html'], ['#work', 'html'], ['#research', 'html'], ['#notes', 'html'], ['#notes/what-my-hands-knew-first', 'html'], ['#purpose', 'html'], ['#purpose/approach', 'html'], ['#archive', 'html']];
  const seen = {};
  for (const [hash, read] of PAGES) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(900); // past the 0.6 s crossing of the light
    seen[hash] = await p.ev(`getComputedStyle(document.querySelector('${read}')).backgroundColor + '|' + getComputedStyle(document.body).color`);
  }
  assert.deepEqual(Object.values(seen), Array(PAGES.length).fill('rgb(250, 250, 248)|rgb(17, 17, 16)'), `every page the paper, in ink (${JSON.stringify(seen)})`);
  for (const hash of ['#/', '#about']) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(900);
    assert.equal(await p.ev(`getComputedStyle(document.querySelector('.night-half')).backgroundColor`), 'rgb(240, 240, 237)', `${hash}: the other half one quiet step down`);
    assert.equal(await p.ev(`getComputedStyle(document.querySelector('.half-night')).color`), 'rgb(17, 17, 16)', `${hash}: its words in the day's ink`);
  }
  const m = await page({ width: 390, height: 844, mobile: true });
  await m.go('#/'); await sleep(600);
  assert.equal(await m.ev(`getComputedStyle(document.querySelector('.half-night')).backgroundColor`), 'rgb(240, 240, 237)', 'a phone stacks the same step under the day');
  await m.close();
  const d = await page({ scheme: 'dark' });
  const dark = {};
  for (const [hash, read] of [['#/', '.night-half'], ['#about', '.night-half'], ['#work', 'html'], ['#research', 'html'], ['#notes', 'html'], ['#purpose', 'html'], ['#photography', 'html'], ['#archive', 'html']]) {
    await d.go(hash); await sleep(700);
    dark[hash] = await d.ev(`getComputedStyle(document.querySelector('${read}')).backgroundColor`);
  }
  await d.close();
  assert.deepEqual(Object.values(dark), [...Array(6).fill('rgb(26, 26, 26)'), 'rgb(39, 39, 39)', 'rgb(39, 39, 39)'], `dark: the night deeper, the day charcoal (${JSON.stringify(dark)})`);
});

await check('notes: the essay opens from Notes on its own night page, whole, its sources opening safely, and leads back', async () => {
  await p.ev('location.hash = "#notes"; 1'); await sleep(900);
  assert.equal(await p.ev('document.documentElement.dataset.light'), 'night');
  assert.equal(await p.ev(`document.querySelector('.rail-nav [aria-current="page"]').dataset.page`), 'notes');
  const row = await p.ev(`(() => { const r = document.querySelector('.notes .row'); return { title: r.querySelector('.paper-title').textContent, kind: r.querySelector('.kind').textContent, href: r.querySelector('.action').getAttribute('href') }; })()`);
  assert.deepEqual(row, { title: 'What My Hands Knew First', kind: 'Field Note · Jul 2026', href: '#notes/what-my-hands-knew-first' });
  await p.shot('20-notes');
  await p.ev(`document.querySelector('.notes .row .action').click(); 1`); await sleep(700);
  const note = await p.ev(`(() => { const a = document.querySelector('.note article'); const links = [...a.querySelectorAll('.reading a')];
    return { hash: location.hash, title: document.title, h1: a.querySelector('h1').textContent, lang: a.lang, paragraphs: a.querySelectorAll('.reading p').length,
      links: links.length, safe: links.every((l) => l.target === '_blank' && l.rel === 'noopener noreferrer' && l.href.startsWith('https://')),
      underlined: getComputedStyle(links[0]).textDecorationLine, face: getComputedStyle(a.querySelector('.reading')).fontFamily.split(',')[0].replace(/["']/g, ''),
      focus: document.activeElement === a.querySelector('h1'), measure: Math.round(a.querySelector('.reading').getBoundingClientRect().width) }; })()`);
  await p.shot('21-note-reading');
  assert.equal(note.hash, '#notes/what-my-hands-knew-first');
  assert.equal(note.title, 'What My Hands Knew First — Rhine Tague');
  assert.equal(note.h1, 'What My Hands Knew First');
  assert.equal(note.lang, 'en');
  assert.equal(note.paragraphs, 18, 'the whole essay');
  assert.equal(note.links, 7, 'its seven sources');
  assert.ok(note.safe, 'each source opens in a new tab, safely');
  assert.equal(note.underlined, 'underline');
  assert.equal(note.face, 'Newsreader');
  assert.ok(note.focus, 'the title takes focus');
  assert.ok(note.measure <= 700, `one reading column (${note.measure}px)`);
  await p.ev(`document.querySelector('.note > .action').click(); 1`); await sleep(500);
  assert.equal(await p.ev('location.hash'), '#notes');
});

await check('daylight greys keep 4.5:1: the rail on day pages, and the Archive panel on its surface', async () => {
  await p.ev('location.hash = "#photography"; 1'); await sleep(900);
  assert.equal(await p.ev(`getComputedStyle(document.querySelector('.rail-nav .rail-link:not([aria-current])')).color`), 'rgb(115, 115, 111)');
});

await check('the night half cuts only its top-left corner, 45° and 18 px; its bottom left stays square: Home, About and a phone', async () => {
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 3);
  const DAY = [250, 250, 248], NIGHT = [240, 240, 237];   // the light theme's quiet step (Chief, 2026-12-06)
  for (const hash of ['#/', '#about']) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(900);
    const { L, H } = await p.ev(`(() => { const b = document.querySelector('.night-half').getBoundingClientRect(); return { L: Math.round(b.left), H: Math.round(b.bottom) }; })()`);
    const seen = { topCut: await p.pixel(L + 3, 3), topIn: await p.pixel(L + 40, 3), side: await p.pixel(L + 3, Math.round(H / 2)), bottomCorner: await p.pixel(L + 1, H - 2), bottomIn: await p.pixel(L + 40, H - 4) };
    assert.ok(near(seen.topCut, DAY), `${hash}: the top-left cut shows the day (${JSON.stringify(seen)})`);
    assert.ok(near(seen.bottomCorner, NIGHT), `${hash}: the bottom left is square, night to its corner (${JSON.stringify(seen)})`);
    assert.ok(near(seen.topIn, NIGHT) && near(seen.side, NIGHT) && near(seen.bottomIn, NIGHT), `${hash}: the panel is whole beside the cut (${JSON.stringify(seen)})`);
  }
  const m = await page({ width: 390, height: 844, mobile: true });
  await m.go('#/'); await sleep(600);
  await m.ev(`window.scrollTo(0, document.querySelector('.half-night').getBoundingClientRect().top + scrollY - 400); 1`); await sleep(200);
  const T = await m.ev(`Math.round(document.querySelector('.half-night').getBoundingClientRect().top)`);
  const phone = { cut: await m.pixel(3, T + 3), beside: await m.pixel(40, T + 3), below: await m.pixel(3, T + 40) };
  await m.close();
  assert.ok(near(phone.cut, DAY) && near(phone.beside, NIGHT) && near(phone.below, NIGHT), `a phone's stacked night cuts its top left too (${JSON.stringify(phone)})`);
});

await check('the tab icon is the Xi eye, served as SVG, with PNG fallbacks, ink by day and light in a dark browser', async () => {
  const got = await p.ev(`Promise.all([...document.querySelectorAll('link[rel=icon], link[rel=apple-touch-icon]')].map(async (l) => {
    const r = await fetch(l.href); return [l.getAttribute('href').split('?')[0], r.status, r.headers.get('content-type').split(';')[0]]; }))`);
  assert.deepEqual(got, [['/studio/xi-eye.svg', 200, 'image/svg+xml'], ['/studio/xi-eye-32.png', 200, 'image/png'], ['/studio/xi-eye-180.png', 200, 'image/png']]);
  const ink = async (scheme) => {
    await p.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    const c = await p.ev(`new Promise((ok) => { const i = new Image(); i.onload = () => { const k = document.createElement('canvas'); k.width = k.height = 64;
      const g = k.getContext('2d'); g.drawImage(i, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data; let best = [0, 0, 0, 0];
      for (let q = 0; q < d.length; q += 4) if (d[q + 3] > best[3]) best = [d[q], d[q + 1], d[q + 2], d[q + 3]]; ok(best); }; i.src = '/studio/xi-eye.svg?' + Math.random(); })`);
    await p.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });   // back to the suite's pinned light
    return c.slice(0, 3);
  };
  assert.deepEqual(await ink('light'), [17, 17, 16], 'ink by day');
  assert.deepEqual(await ink('dark'), [232, 229, 223], "Studio's night ink in a dark browser");
});

await check('arrival: the first page of a visit opens through the Xi eye, after the fonts and photograph, then never again that visit', async () => {
  const q = await page({ arrival: true, dpr: 2 });
  await q.s('Page.navigate', { url: BASE + '#/' });
  // Wait for the styles to apply (position: fixed), not just the markup: before the stylesheet loads, the veil is a
  // plain block and its lids are unstyled. The page isn't painted before then, so no visitor sees that moment.
  assert.ok(await q.until(`document.documentElement.classList.contains('arriving') && getComputedStyle(document.querySelector('.arrival')).position === 'fixed'`, 5000), 'the veil and the eye show first');
  const shut = await q.ev(`getComputedStyle(document.querySelector('.arrival-top .lid')).transform`);
  assert.notEqual(shut, 'none', 'the eye starts shut, its lids pressed to one line');
  // Mid-split: the halves have moved apart along the eye's line, and the page shows through the opening.
  assert.ok(await q.until(`(() => { const t = document.querySelector('.arrival-top'); const m = new DOMMatrix(getComputedStyle(t).transform); return m.m42 < -40; })()`, 4000), 'the veil splits along the eye');
  assert.ok(await q.until(`!document.documentElement.classList.contains('arriving')`, 6000), 'the arrival ends');
  const a = await q.ev('window.__arrival');
  assert.ok(a.played && a.fontsReady && a.photoReady, `the veil lifts only once the faces and the photograph are ready (${JSON.stringify(a)})`);
  assert.ok(a.doneAt < 3000, `over in under 3 s from navigation, measured ${a.doneAt} ms`);
  assert.ok(a.length >= 1350 && a.length <= 2400, `about 1.5 s (Chief, 2026-12-02), measured ${a.length} ms`);
  const end = await q.ev(`({ veil: getComputedStyle(document.querySelector('.arrival')).display, night: getComputedStyle(document.querySelector('.night-half')).transform,
    lines: [...document.querySelectorAll('#view .statement')].map((s) => getComputedStyle(s).opacity), anims: document.getAnimations().filter((x) => x.playState === 'running').length })`);
  assert.deepEqual(end, { veil: 'none', night: 'none', lines: ['1', '1'], anims: 0 }, 'it leaves the page exactly as it is, with nothing still running');
  results.push(`info arrival: ${JSON.stringify(a)}`);
  await q.s('Page.reload', {}); await sleep(900);
  assert.deepEqual(await q.ev(`[document.documentElement.classList.contains('arriving'), !!window.__arrival]`), [false, false], 'a reload in the same visit opens at once');
  await q.close();
  const r = await page({ arrival: true, reduced: true });
  await r.go('#/');
  assert.equal(await r.ev(`document.documentElement.classList.contains('arriving')`), false, 'never under reduced motion');
  await r.close();
  const z = await page({ arrival: true });
  await z.go('#archive');
  assert.equal(await z.ev(`document.documentElement.classList.contains('arriving')`), false, "not on the Archive: its field's flight in is its arrival");
  await z.close();
  const m = await page({ arrival: true, width: 390, height: 844, mobile: true });
  await m.s('Page.navigate', { url: BASE + '#/' });
  assert.ok(await m.until(`window.__arrival && window.__arrival.doneAt`, 6000), 'a phone has it too');
  assert.equal(await m.ev(`[...document.querySelectorAll('#view .statement')].map((s) => getComputedStyle(s).opacity).join()`), '1,1');
  await m.close();
});

await check('every arrow leaves and comes back on hover, on every page that has one, once; reduced motion holds it still', async () => {
  // Every link that carries the arrow: Home's paper, Research, Selected work's Visit, Notes, Purpose (the Slider's is checked with the Slider).
  const places = [['#/', '.half-night .action'], ['#research', '.galley .action'], ['#work', '.dossier .action'], ['#notes', '.notes .action'], ['#purpose', '.purpose > .action']];
  const read = (sel) => `(() => { const t = getComputedStyle(document.querySelector('${sel} .arrow path')).transform; if (t === 'none') return 'none'; const m = new DOMMatrix(t); if (Math.abs(m.e) < .01 && Math.abs(m.f) < .01) return 'none'; return [Math.round(m.e * 10) / 10, Math.round(m.f * 10) / 10]; })()`; // a finished animation reports a zero matrix
  const seen = {};
  for (const [hash, sel] of places) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(900);
    await p.ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center' }); 1`); await sleep(300);
    const box = await p.ev(`(() => { const b = document.querySelector('${sel}').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    await p.mouse('mouseMoved', 5, 5); await sleep(150);
    const rest = await p.ev(read(sel));
    await p.mouse('mouseMoved', box.x, box.y); await sleep(180);
    const mid = await p.ev(read(sel));
    await sleep(700);
    const after = await p.ev(read(sel));
    seen[hash] = { rest, mid, after };
    assert.equal(rest, 'none', `${hash}: at rest`);
    assert.ok(Array.isArray(mid) && mid[0] > 0 && mid[1] < 0, `${hash}: mid-hover it leaves up and to the right (${JSON.stringify(mid)})`);
    assert.equal(after, 'none', `${hash}: and is home again, once`);
  }
  await p.mouse('mouseMoved', 5, 5);
  results.push(`info arrow: ${JSON.stringify(seen)}`);
  const r = await page({ reduced: true });
  await r.go('#/'); await sleep(600);
  const b2 = await r.ev(`(() => { const b = document.querySelector('.half-night .action').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await r.mouse('mouseMoved', b2.x, b2.y); await sleep(180);
  assert.equal(await r.ev(`getComputedStyle(document.querySelector('.half-night .action .arrow path')).transform`), 'none', 'reduced motion holds it still');
  await r.close();
});

await check('photography has no tick column at its right edge', async () => {
  await p.ev('location.hash = "#photography"; 1'); await sleep(500);
  assert.equal(await p.ev('document.querySelectorAll(".ridge, .tick").length'), 0);
});

await check('archive: the field fills after its entrance, scroll moves through depth', async () => {
  await p.ev('location.hash = "#archive"; 1'); await sleep(3200);
  assert.equal(await p.ev('document.documentElement.dataset.light'), 'day');
  const st = await p.ev('window.__studioArchive.state');
  assert.ok(st.cards >= 6, `only ${st.cards} cards visible`);
  await p.shot('05-archive-field');
  const z0 = st.cam.z;
  for (let i = 0; i < 8; i++) { await p.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 500, deltaX: 0, deltaY: 100 }); await sleep(30); }
  await sleep(1200);
  const z1 = (await p.ev('window.__studioArchive.state')).cam.z;
  assert.ok(z1 - z0 > 300, `wheel moved z by ${z1 - z0}`);
  await p.shot('06-archive-after-scroll');
});

const UNIQUE_ON_SCREEN = `(() => { const on = [...document.querySelectorAll('.field .card')].filter((c) => c.style.visibility === 'visible' && +c.style.opacity > 0.05);
  const slugs = on.map((c) => c.dataset.slug); const dup = slugs.filter((x, i) => slugs.indexOf(x) !== i); return { n: slugs.length, dup }; })()`;
await check('archive: never two of the same template on screen, at rest or moving', async () => {
  const samples = [];
  for (let k = 0; k < 24; k++) {
    if (k % 3 === 0) await p.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 500, deltaX: k % 2 ? 40 : -40, deltaY: k % 6 < 3 ? 160 : -120 });
    if (k % 4 === 1) { await p.mouse('mousePressed', 900, 500, { button: 'left', clickCount: 1 }); for (let i = 1; i <= 6; i++) { await p.mouse('mouseMoved', 900 - i * 25, 500 + i * 8, { button: 'left', buttons: 1 }); await sleep(16); } await p.mouse('mouseReleased', 750, 548, { button: 'left', clickCount: 1 }); }
    await sleep(150);
    samples.push(await p.ev(UNIQUE_ON_SCREEN));
  }
  const bad = samples.filter((x) => x.dup.length);
  assert.equal(bad.length, 0, `duplicates seen: ${JSON.stringify(bad.slice(0, 3))}`);
  assert.ok(Math.min(...samples.map((x) => x.n)) >= 6, `the field stays full (${samples.map((x) => x.n).join(',')})`);
  await p.shot('18-archive-unique');
});

await check('archive: drag pans with momentum', async () => {
  const x0 = (await p.ev('window.__studioArchive.state')).cam.x;
  await p.mouse('mousePressed', 900, 500, { button: 'left', clickCount: 1 });
  for (let i = 1; i <= 15; i++) { await p.mouse('mouseMoved', 900 - i * 20, 500, { button: 'left', buttons: 1 }); await sleep(16); }
  await p.mouse('mouseReleased', 600, 500, { button: 'left', clickCount: 1 });
  const xr = (await p.ev('window.__studioArchive.state')).cam.x;
  await sleep(1200);
  const x1 = (await p.ev('window.__studioArchive.state')).cam.x;
  assert.ok(x1 > x0 + 100, `drag left should move the camera right (${x0} → ${x1})`);
  assert.ok(x1 > xr, 'it keeps coasting after release');
});

const perf = {};
await check('archive: frame budget under continuous scroll and drag (measured, not assumed)', async () => {
  const p = await page({ dpr: 2 });
  await p.go('#archive'); await sleep(3200);
  await p.ev(`window.__frames = []; (function loop(t) { window.__frames.push(t); if (window.__frames.length < 2000) requestAnimationFrame(loop); })(performance.now()); 1`);
  const start = Date.now();
  let i = 0;
  while (Date.now() - start < 5000) {
    await p.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 500, deltaX: 0, deltaY: i % 40 < 20 ? 60 : -60 });
    if (i % 10 === 0) await p.mouse('mouseMoved', 700 + (i % 50) * 8, 420 + (i % 30) * 6);
    i++; await sleep(16);
  }
  const frames = await p.ev(`(() => { const f = window.__frames; const d = []; for (let k = 1; k < f.length; k++) d.push(f[k] - f[k - 1]); d.sort((a, b) => a - b);
    const q = (x) => d[Math.min(d.length - 1, Math.floor(x * d.length))]; return { n: d.length, p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), over20: d.filter((x) => x > 20).length }; })()`);
  const st = await p.ev('window.__studioArchive.state');
  Object.assign(perf, { frames, engine: st.cost, cards: st.cards, dpr: await p.ev('devicePixelRatio') });
  results.push(`info archive perf: ${JSON.stringify(perf)}`);
  await p.close();
  assert.ok(st.cost.p95 < 8, `engine p95 ${st.cost.p95} ms should stay under half a 60 Hz frame`);
});

await check('archive: flying to a template and back changes cards only on the compositor, never a card without its picture', async () => {
  const q = await page({ dpr: 2 });
  await q.go('#archive'); await sleep(3400);
  const target = await q.ev(CARD_IN_REACH(420));
  assert.ok(target, 'no card in reach to click');
  await q.ev(WATCH);
  await q.mouse('mouseMoved', target.x, target.y);
  await q.mouse('mousePressed', target.x, target.y, { button: 'left', clickCount: 1 });
  await q.mouse('mouseReleased', target.x, target.y, { button: 'left', clickCount: 1 });
  await sleep(1700);
  assert.equal((await q.ev('window.__studioArchive.state')).mode, 'focused');
  await q.key('Escape', 'Escape'); await sleep(1500);
  const w = await q.ev('window.__watch.on = false; window.__watch');
  await q.close();
  const painted = Object.keys(w.props).filter((k) => !COMPOSITOR.includes(k));
  assert.deepEqual(painted, [], `cards changed ${painted.join(', ')} mid-flight (${JSON.stringify(w.props)})`);
  assert.ok(w.props.transform > 100 && w.frames > 90, `the field moved (${JSON.stringify(w.props)}, ${w.frames} frames)`);
  assert.deepEqual([...new Set(w.bare)], [], 'a card showed without its picture');
});

await check('archive: a click flies to a template, the panel opens, Escape lets it go', async () => {
  const target = await p.ev(`(() => { const cs = [...document.querySelectorAll('.field .card')].filter(c => c.style.visibility === 'visible' && +c.style.opacity > .5);
    const r = cs.map(c => c.getBoundingClientRect()).filter(b => b.left > 420 && b.width > 60 && b.right < innerWidth && b.top > 0 && b.bottom < innerHeight);
    if (!r.length) return null; const b = r[0]; return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  assert.ok(target, 'no card in reach to click');
  await p.mouse('mouseMoved', target.x, target.y);
  await p.mouse('mousePressed', target.x, target.y, { button: 'left', clickCount: 1 });
  await p.mouse('mouseReleased', target.x, target.y, { button: 'left', clickCount: 1 });
  await sleep(1900);
  const st = await p.ev('window.__studioArchive.state');
  assert.equal(st.mode, 'focused');
  assert.equal(await p.ev(FOCUS_SHOWN), 'shown');
  assert.match(await p.ev('location.hash'), new RegExp(`^#archive/${st.focus}$`));
  assert.equal(await p.ev('document.querySelector("[data-panel]").hidden'), false);
  assert.ok(await p.ev('document.querySelector("[data-panel-open]").href.startsWith("https://www.odysxi.com/preview?slug=")'));
  assert.deepEqual(await p.ev('[".panel-src", ".panel-line"].map((q) => getComputedStyle(document.querySelector(q)).color)'), ['rgb(109, 109, 105)', 'rgb(96, 96, 92)'], 'the panel carries its own greys on its surface');
  await p.shot('07-archive-focus');
  await p.key('Escape', 'Escape'); await sleep(1500);
  assert.equal((await p.ev('window.__studioArchive.state')).mode, 'idle');
  assert.equal(await p.ev('location.hash'), '#archive');
});

await check('archive: Back returns to the template; the keyboard reaches all 25', async () => {
  await p.ev('history.back(); 1'); await sleep(1900);
  assert.equal((await p.ev('window.__studioArchive.state')).mode, 'focused');
  await p.key('Escape', 'Escape'); await sleep(1400);
  assert.equal(await p.ev('document.querySelectorAll("[data-index] [data-pick]").length'), 25);
  await p.ev('document.querySelector("[data-pick=\\"kasumi\\"]").focus(); 1'); await sleep(1100);
  await p.key('Enter', 'Enter'); await sleep(1900);
  const st = await p.ev('window.__studioArchive.state');
  assert.equal(st.focus, 'kasumi');
});

// The Slider (slider.js): what the row looks like right now, read from the page.
const SLIDER_NOW = `(() => { const st = window.__studioArchive.sliderState; if (!st) return null;
  const items = [...document.querySelectorAll('.ix-item')]; const i = items.findIndex((li) => li.classList.contains('is-current'));
  const box = (k) => items[k] && items[k].querySelector('.frame').getBoundingClientRect();
  const words = items.filter((li) => { const w = getComputedStyle(li.querySelector('.ix-words')); return w.visibility === 'visible' && +w.opacity > .5; }).map((li) => li.dataset.slug);
  const b = box(i), r = box(i + 1), l = box(i - 1);
  return { ...st, i, words, mid: b && { x: b.left, y: b.top, w: b.width, h: b.height }, right: r && { x: r.left, w: r.width, y: r.top, h: r.height }, leftEdge: l && l.right }; })()`;
// Watches every still of the Slider each frame: which inline properties change (only the compositor's may).
const WATCH_SLIDER = `(() => { const W = window.__watchSlider = { props: {}, frames: 0, on: true }; let prev = new Map();
  const parse = (s) => { const o = {}; for (const d of (s || '').split(';')) { const i = d.indexOf(':'); if (i > 0) o[d.slice(0, i).trim()] = d.slice(i + 1).trim(); } return o; };
  (function loop() { const next = new Map();
    for (const c of document.querySelectorAll('.is-slider .ix .frame')) { const st = parse(c.getAttribute('style')); next.set(c, st); const was = prev.get(c);
      if (was) for (const k of new Set([...Object.keys(st), ...Object.keys(was)])) if (st[k] !== was[k]) W.props[k] = (W.props[k] || 0) + 1; }
    prev = next; W.frames++; if (W.on) requestAnimationFrame(loop); })();
  return 1; })()`;
const STILL = '(() => { const st = window.__studioArchive.sliderState; return !!st && st.still && st.p === st.target; })()';

await check('archive: the Slider shows the 25 in one row, flush, the middle larger, and only its words', async () => {
  await p.key('Escape', 'Escape'); await sleep(1400);
  await p.ev('document.querySelector("[data-archive-mode]").click(); 1');
  assert.ok(await p.until(STILL, 3000), 'the row comes in and settles');
  assert.ok(await p.ev('document.querySelector(".archive").classList.contains("is-slider")'));
  assert.equal(await p.ev('document.querySelector("[data-archive-mode] .sr-only").textContent + "|" + [...document.querySelectorAll("[data-archive-mode] .rf-c")].map((x) => x.textContent).join("")'), 'Field|Field', 'the toggle now names the Field, split for riffle');
  assert.equal(await p.ev('sessionStorage.getItem("studio-archive-mode")'), 'slider', 'kept for the visit');
  if ((await p.ev(SLIDER_NOW)).i === 0) { await p.key('ArrowRight', 'ArrowRight'); await p.until(STILL, 3000); }
  assert.ok(await p.until(`(${SLIDER_NOW}).words.length === 1`, 2000), 'its words come in once the row is still');
  const now = await p.ev(SLIDER_NOW);
  assert.equal(now.words.length, 1, `one template speaks: ${now.words}`);
  assert.equal(now.words[0], now.current, 'and it is the one in the middle');
  assert.ok(now.mid.w > 600 && now.mid.w < 900, `the middle still is large (${now.mid.w})`);
  assert.ok(Math.abs(now.right.w / now.mid.w - 0.56) < 0.02, `a neighbour is 0.56 of it (${now.right.w})`);
  assert.ok(Math.abs(now.right.x - (now.mid.x + now.mid.w)) < 1.5 && Math.abs(now.leftEdge - now.mid.x) < 1.5, 'the stills meet edge to edge');
  assert.ok(Math.abs((now.right.y + now.right.h / 2) - (now.mid.y + now.mid.h / 2)) < 1, 'on one line through their middles');
  assert.ok(now.mid.x >= 400, 'the middle still stands in the content area, clear of the rail');
  assert.equal(await p.ev('[...document.querySelectorAll(".field .card")].filter((c) => c.getBoundingClientRect().width > 0 && getComputedStyle(c).display !== "none").length'), 0, 'the field is put away');
  const src = await p.ev(`document.querySelector('.ix-item.is-current img').src`);
  assert.ok(await p.until(`document.querySelector('.ix-item.is-current img').src.endsWith('-day-m.webp')`, 4000), `the middle still is the large one (${src})`);
  await p.shot('08-archive-slider');
});

await check('archive: the Slider moves by drag, wheel, keys, Tab and click, one still at a time, only on the compositor', async () => {
  // From the first still: the Slider opens on whatever the field had in the middle, so a start near the end would
  // leave no room for the moves below.
  await p.key('Home', 'Home'); assert.ok(await p.until(`${STILL} && window.__studioArchive.sliderState.p === 0`, 3000), 'Home brings the first still');
  await p.ev(WATCH_SLIDER);
  const at = async () => (await p.ev(SLIDER_NOW)).i;
  let i0 = await at();
  // A drag to the left brings a later still to the middle, and settles on one exactly.
  await p.mouse('mouseMoved', 1300, 420);
  await p.mouse('mousePressed', 1300, 420, { button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 12; k++) { await p.mouse('mouseMoved', 1300 - k * 30, 420, { button: 'left', buttons: 1 }); await sleep(16); }
  const moving = await p.ev(SLIDER_NOW);
  assert.ok(moving.dragging && !moving.still, 'mid-drag the row is held by the pointer');
  await p.mouse('mouseReleased', 940, 420, { button: 'left', buttons: 0, clickCount: 1 });
  assert.ok(await p.until(STILL, 3000), 'settles');
  let st = await p.ev(SLIDER_NOW);
  assert.ok(st.i > i0 && st.i <= i0 + 4, `a drag left brings a later still, a few on at most (${i0} → ${st.i})`);
  assert.equal(st.p, Math.round(st.p), 'and rests on one exactly');
  assert.ok(await p.until(`(${SLIDER_NOW}).words.length === 1`, 2000), 'whose words show once it is still');
  // The keys.
  i0 = st.i;
  await p.key('ArrowRight', 'ArrowRight'); assert.ok(await p.until(`${STILL} && window.__studioArchive.sliderState.current !== ${JSON.stringify(st.current)}`, 3000));
  assert.equal(await at(), i0 + 1, 'ArrowRight: the next');
  await p.key('ArrowLeft', 'ArrowLeft'); await p.until(STILL, 3000); await sleep(100); await p.until(STILL, 3000);
  assert.equal(await at(), i0, 'ArrowLeft: back');
  // A mouse wheel's notch moves one still.
  await p.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 420, deltaX: 0, deltaY: 100 }); await sleep(80); await p.until(STILL, 3000);
  assert.equal(await at(), i0 + 1, 'a wheel notch: the next');
  // A trackpad moves the row with the fingers, then the nearest settles.
  for (let k = 0; k < 14; k++) { await p.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 420, deltaX: 33.5, deltaY: 0 }); await sleep(16); }
  assert.ok(await p.until(STILL, 3000), 'a trackpad scroll settles');
  st = await p.ev(SLIDER_NOW);
  assert.ok(st.i > i0 + 1 && st.p === Math.round(st.p), `a trackpad moves it on and rests on one (${st.p})`);
  // A click on a neighbour brings it to the middle; a click on the middle one opens the template.
  const next = st.current;
  const r = st.right;
  const rx = r.x + 60;   // inside its visible part: a neighbour runs off the screen's edge
  await p.mouse('mousePressed', rx, r.y + r.h / 2, { button: 'left', buttons: 1, clickCount: 1 });
  await p.mouse('mouseReleased', rx, r.y + r.h / 2, { button: 'left', buttons: 0, clickCount: 1 });
  assert.ok(await p.until(`${STILL} && window.__studioArchive.sliderState.current !== ${JSON.stringify(next)}`, 3000), 'a click on a neighbour brings it in');
  st = await p.ev(SLIDER_NOW);
  await p.ev(`(() => { window.__opened = ''; for (const a of document.querySelectorAll('.ix .action')) a.addEventListener('click', (e) => { e.preventDefault(); window.__opened = a.href; }, { once: true }); return 1; })()`);
  await p.mouse('mousePressed', st.mid.x + st.mid.w / 2, st.mid.y + st.mid.h / 2, { button: 'left', buttons: 1, clickCount: 1 });
  await p.mouse('mouseReleased', st.mid.x + st.mid.w / 2, st.mid.y + st.mid.h / 2, { button: 'left', buttons: 0, clickCount: 1 });
  assert.match(await p.ev('window.__opened'), new RegExp(`odysxi\\.com/preview\\?slug=${st.current}$`), 'a click on the middle one opens its template');
  // Tab: focusing a still brings it to the middle.
  await p.ev('document.querySelector("[data-pick=\\"datum\\"]").focus(); 1');
  assert.ok(await p.until(`${STILL} && window.__studioArchive.sliderState.current === 'datum'`, 3000), 'focus brings Datum to the middle');
  const w = await p.ev('(() => { window.__watchSlider.on = false; return window.__watchSlider; })()');
  const extra = Object.keys(w.props).filter((k) => !['transform', 'visibility'].includes(k));
  assert.deepEqual(extra, [], `per frame a still changes only transform and visibility (${JSON.stringify(w.props)})`);
  assert.ok(w.frames > 30, `watched ${w.frames} frames`);
  // Its action's arrow moves on hover, as every other.
  const a = await p.ev(`(() => { const b = document.querySelector('.ix-item.is-current .action').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await p.mouse('mouseMoved', a.x, a.y); await sleep(180);
  assert.notEqual(await p.ev(`getComputedStyle(document.querySelector('.ix-item.is-current .action .arrow path')).transform`), 'none', 'the arrow leaves on hover');
  await p.mouse('mouseMoved', 5, 5);
});

await check('archive: the Slider is kept for the visit, a deep link lands on its template, and the Field comes back on the same one', async () => {
  const q = await page();
  await q.go('#/');
  await q.ev(`sessionStorage.setItem('studio-archive-mode', 'slider'); 1`);
  await q.go('#archive/kasumi');
  assert.ok(await q.until(`window.__studioArchive && window.__studioArchive.slider && ${STILL}`, 4000), 'opens on the Slider');
  assert.equal((await q.ev(SLIDER_NOW)).current, 'kasumi', 'on the deep-linked template');
  await q.ev('document.querySelector("[data-archive-mode]").click(); 1');
  assert.ok(await q.until('!document.querySelector(".archive").classList.contains("is-slider") && window.__studioArchive.state.cards > 3', 6000), 'the field flies in');
  assert.equal(await q.ev('sessionStorage.getItem("studio-archive-mode")'), 'field');
  await q.ev('document.querySelector("[data-archive-mode]").click(); 1');
  assert.ok(await q.until(STILL, 3000));
  await q.ev('document.querySelector("[data-archive-mode]").click(); 1'); await sleep(1600);
  const st = await q.ev('window.__studioArchive.state');
  assert.equal(st.mode, 'idle', 'the field is free to move');
  await q.close();
});

await check('a deep link to a template lands on it after the entrance', async () => {
  const q = await page();
  await q.go('#archive/meridian'); await sleep(4600);
  assert.equal((await q.ev('window.__studioArchive.state')).focus, 'meridian');
  assert.equal(await q.ev(FOCUS_SHOWN), 'shown', 'the deep-linked template is drawn in focus');
  await q.close();
});

await check('reduced motion: the Archive opens as the Slider, which moves at once; the light changes at once', async () => {
  const r = await page({ reduced: true });
  await r.go('#archive'); await sleep(400);
  assert.ok(await r.ev('document.querySelector(".archive").classList.contains("is-slider")'));
  assert.equal(await r.ev('document.querySelector("[data-archive-mode] .w").textContent'), 'Field', 'its toggle names the Field');
  await r.key('ArrowRight', 'ArrowRight');
  const st = await r.ev('window.__studioArchive.sliderState');
  assert.equal(st.p, 1, 'the next still is in the middle at once, no glide');
  assert.ok(st.still);
  await r.ev('location.hash = "#research"; 1'); await sleep(60);
  assert.equal(await r.ev('getComputedStyle(document.documentElement).backgroundColor'), 'rgb(250, 250, 248)', 'Research on the same paper, at once');
  await r.ev('document.querySelector("[data-theme-toggle]").click(); 1'); await sleep(60);
  assert.equal(await r.ev('getComputedStyle(document.documentElement).backgroundColor'), 'rgb(26, 26, 26)', 'and the dark night at once');
  await r.ev('localStorage.removeItem("studio-theme"); 1');   // shared by every tab of the run
  await r.close();
});

await check('reduced motion: nothing riffles', async () => {
  const r = await page({ reduced: true });
  await r.go('#research'); await sleep(400);
  const b = await r.ev(`(() => { const a = document.querySelector('.rail-nav [data-page=archive]').getBoundingClientRect(); return { x: a.left + a.width / 2, y: a.top + a.height / 2 }; })()`);
  await r.mouse('mouseMoved', b.x, b.y); await sleep(120);
  assert.equal(await r.ev('document.querySelectorAll(".rf-c.is-running").length'), 0);
  await r.close();
});

await check('reduced motion: photographs hold still', async () => {
  const r = await page({ reduced: true });
  await r.go('#photography'); await sleep(400);
  await r.ev('window.scrollTo(0, 700); 1'); await sleep(300);
  assert.equal(await r.ev('[...document.querySelectorAll(".pcard")].filter(c => getComputedStyle(c).transform !== "none").length'), 0);
  await r.close();
});

await check('a phone: the rail folds into a menu that opens over the page', async () => {
  const m = await page({ width: 390, height: 844, mobile: true });
  await m.go('#research'); await sleep(500);
  assert.equal(await m.ev('getComputedStyle(document.querySelector(".rail-nav")).display'), 'none');
  await m.ev('document.querySelector(".rail-menu").click(); 1'); await sleep(100);
  assert.equal(await m.ev('getComputedStyle(document.querySelector(".rail-nav")).display'), 'block');
  await m.shot('09-phone-menu');
  await m.ev('document.querySelector("[data-page=archive]").click(); 1'); await sleep(3200);
  assert.ok((await m.ev('window.__studioArchive.state')).cards >= 3);
  assert.deepEqual((await m.ev(UNIQUE_ON_SCREEN)).dup, [], 'no repeats on a phone either');
  await m.shot('10-phone-archive');
  await m.close();
});

await check('a phone: a tap flies to a template above its panel, without flicker, and the panel lets it go', async () => {
  const m = await page({ width: 390, height: 844, mobile: true, dpr: 3 });
  await m.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await m.go('#archive'); await sleep(3400);
  const target = await m.ev(CARD_IN_REACH(0));
  assert.ok(target, 'no card in reach to tap');
  const tap = async (x, y) => {
    await m.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await m.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await m.ev(WATCH);
  await tap(target.x, target.y); await sleep(1800);
  assert.equal((await m.ev('window.__studioArchive.state')).mode, 'focused');
  assert.equal(await m.ev(FOCUS_SHOWN), 'shown');
  const lay = await m.ev(`(() => { const k = window.__studioArchive.state.focusKey; const c = document.querySelector('.field .card[data-key="' + k + '"]').getBoundingClientRect();
    const p = document.querySelector('[data-panel]').getBoundingClientRect(); return { c: [c.left, c.top, c.right, c.bottom].map(Math.round), p: [p.left, p.top, p.right, p.bottom].map(Math.round), vw: innerWidth, vh: innerHeight }; })()`);
  assert.ok(lay.c[0] >= 0 && lay.c[2] <= lay.vw && lay.c[1] >= 0, `the template sits inside the screen (${lay.c})`);
  assert.ok(lay.c[3] <= lay.p[1], `the template sits above its panel (card ${lay.c}, panel ${lay.p})`);
  assert.ok(lay.p[0] >= 0 && lay.p[2] <= lay.vw && lay.p[3] <= lay.vh, `the panel fits the screen (${lay.p})`);
  await m.shot('19-phone-archive-focus');
  const close = await m.ev(`(() => { const b = document.querySelector('[data-panel] [data-close]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }; })()`);
  await tap(close.x, close.y); await sleep(1500);
  assert.equal((await m.ev('window.__studioArchive.state')).mode, 'idle');
  const w = await m.ev('window.__watch.on = false; window.__watch');
  await m.close();
  const painted = Object.keys(w.props).filter((k) => !COMPOSITOR.includes(k));
  assert.deepEqual(painted, [], `cards changed ${painted.join(', ')} mid-flight`);
  assert.deepEqual([...new Set(w.bare)], [], 'a card showed without its picture');
});

for (const lang of ['ja', 'zh', 'de']) {
  await check(`${lang}: the rail, statements and panel are in ${lang}, nothing wraps or overflows`, async () => {
    const q = await page({ lang });
    await q.go('#/');
    // A stored language applies once Studio's script runs: about 0.66 s on a cold load of the live site, 0.25 s warm.
    assert.ok(await q.until(`document.documentElement.lang === '${lang}'`), `the page never turned ${lang}`);
    await sleep(300);
    const railWraps = await q.ev('[...document.querySelectorAll(".rail-nav .rail-link")].filter((a) => a.getBoundingClientRect().height > 24).length');
    assert.equal(railWraps, 0, 'a rail item wraps');
    const overflow = await q.ev('[...document.querySelectorAll(".statement, .line, .paper-title")].filter((e) => e.scrollWidth > e.clientWidth + 1).length');
    assert.equal(overflow, 0, 'text overflows its box');
    await q.shot(`11-${lang}-home`);
    for (const hash of ['#research', '#work', '#notes', '#photography']) {
      await q.ev(`location.hash = "${hash}"; 1`); await sleep(500);
      assert.equal(await q.ev('[...document.querySelectorAll(".statement, .line, .paper-title, .cap-l, .dh-meta")].filter((e) => e.scrollWidth > e.clientWidth + 1).length'), 0, `${hash} overflows`);
    }
    await q.shot(`12-${lang}-photography`);
    await q.go('#archive/kasumi'); await sleep(4600);
    assert.equal(await q.ev('document.querySelector("[data-panel]").hidden'), false);
    assert.equal(await q.ev(FOCUS_SHOWN), 'shown');
    assert.equal(await q.ev('document.querySelector("[data-panel] .panel-close").getBoundingClientRect().height <= 24'), true, 'the panel words wrap');
    await q.shot(`13-${lang}-archive-focus`);
    await q.close();
  });
}

for (const [w, h] of [[1512, 982], [1512, 860], [1440, 800]]) {
  await check(`about: the whole record and contact fit one screen at ${w}×${h}, nothing to scroll`, async () => {
    const q = await page({ width: w, height: h, lang: 'en' }); // earlier checks leave another language stored
    await q.go('#about'); await sleep(700);
    const m = await q.ev(`(() => { const last = [...document.querySelectorAll('.contact li')].pop().getBoundingClientRect();
      return { scroll: document.documentElement.scrollHeight - innerHeight, lastBottom: last.bottom, vh: innerHeight,
        rows: document.querySelectorAll('.career li').length, cut: [...document.querySelectorAll('.career .nm, .career .nt')].filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent), tall: [...document.querySelectorAll('.career li > span')].filter((c) => c.getBoundingClientRect().height > 24).map((c) => c.textContent + ' ' + Math.round(c.getBoundingClientRect().height)),
        rowH: [...document.querySelectorAll('.career li')].map((li) => Math.round(li.getBoundingClientRect().height * 10) / 10),
        email: [...document.querySelectorAll('.contact a')].some((a) => a.href === 'mailto:rltague@mcm.edu.ph'), place: document.querySelector('.contact').textContent.includes('Philippines') }; })()`);
    assert.ok(m.scroll <= 1, `the page scrolls by ${m.scroll}px`);
    assert.ok(m.lastBottom <= m.vh, `the contact list ends at ${m.lastBottom} of ${m.vh}`);
    assert.deepEqual(m.tall, [], `every career line is one line (rows ${m.rowH.join(',')})`);
    assert.deepEqual(m.cut, [], 'no project name or note is cut short');
    assert.ok(m.rows >= 11 && m.email && m.place, `record, email and location are all there (${JSON.stringify({ rows: m.rows, email: m.email, place: m.place })})`);
    if (w === 1512 && h === 860) await q.shot('16-about-compact');
    await q.close();
  });
}

await check('a phone: the Archive\'s toggle sits in the top bar; a tap opens the Slider; a swipe brings the next, its words on screen', async () => {
  const m = await page({ width: 390, height: 844, mobile: true, dpr: 3 });
  await m.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await m.go('#archive'); await sleep(800);
  const bar = await m.ev(`(() => { const r = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
    return { t: r('[data-archive-mode]'), menu: r('.rail-menu'), brand: r('.brand') }; })()`);
  assert.ok(bar.t[3] <= 56 && bar.t[2] < bar.menu[0] && bar.t[0] > bar.brand[2], `between the name and ( Menu ) in the top bar (${JSON.stringify(bar)})`);
  const tap = async (x, y) => {
    await m.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await m.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await tap((bar.t[0] + bar.t[2]) / 2, (bar.t[1] + bar.t[3]) / 2);
  assert.ok(await m.until(STILL, 3000), 'the Slider opens and settles');
  const i0 = (await m.ev(SLIDER_NOW)).i;
  const y = await m.ev(`(() => { const b = document.querySelector('.ix-item.is-current .frame').getBoundingClientRect(); return b.top + b.height / 2; })()`);
  await m.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y }] });
  for (let k = 1; k <= 8; k++) { await m.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300 - k * 22, y }] }); await sleep(16); }
  await m.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(await m.until(STILL, 3000), 'settles after the swipe');
  const st = await m.ev(SLIDER_NOW);
  assert.equal(st.i, i0 + 1, `a short swipe brings the next (${i0} → ${st.i})`);
  assert.ok(await m.until(`(${SLIDER_NOW}).words.length === 1`, 2000), 'its words show');
  const lay = await m.ev(`(() => { const f = document.querySelector('.ix-item.is-current .frame').getBoundingClientRect(); const w = document.querySelector('.ix-item.is-current .ix-words').getBoundingClientRect();
    return { f: [f.left, f.top, f.right, f.bottom].map(Math.round), w: [w.left, w.top, w.right, w.bottom].map(Math.round) }; })()`);
  assert.ok(lay.f[0] >= 0 && lay.f[2] <= 390 && lay.f[1] >= 56, `the middle still fits the screen below the bar (${lay.f})`);
  assert.ok(lay.w[2] <= 390 && lay.w[3] <= 844, `and its words fit too (${lay.w})`);
  await m.shot('20-phone-slider');
  await m.close();
});

await check('the theme: a ridge whose sun sets for dark and rises for light, growing under the pointer; night stays the deeper side; the choice is kept', async () => {
  const q = await page();
  await q.go('#/'); await sleep(900);
  const rgbOf = (sel) => `getComputedStyle(${sel}).backgroundColor`;
  const dotScale = `new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.ridge-sun')).transform).a`;
  const sunY = `new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.ridge-sun-path')).transform).f`;
  assert.equal(await q.ev('document.documentElement.dataset.theme'), 'light', 'a light device opens light');
  assert.equal(await q.ev('getComputedStyle(document.documentElement).colorScheme'), 'light only', 'and refuses a browser\'s own darkening');
  const b = await q.ev(`(() => { const r = document.querySelector('[data-theme-toggle]').getBoundingClientRect(); const d = document.querySelector('.theme-ridge').getBoundingClientRect(); const s = document.querySelector('.ridge-sun').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, right: innerWidth - r.right, top: r.top, w: r.width, mark: [Math.round(d.width), Math.round(d.height)], sun: Math.round(s.width * 10) / 10 }; })()`);
  assert.ok(b.right <= 24 && b.top <= 16 && b.w >= 44, `top right, a 44 px target (${JSON.stringify(b)})`);
  assert.deepEqual(b.mark, [21, 14], 'a 21 × 14 px ridge');
  assert.ok(b.sun >= 3 && b.sun <= 4, `a sun about 3.5 px across (${b.sun})`);
  const brandY = await q.ev(`(() => { const r = document.querySelector('.brand').getBoundingClientRect(); return r.top + r.height / 2; })()`);
  assert.ok(Math.abs(brandY - b.y) < 2, `level with the name (${brandY} / ${b.y})`);
  assert.equal(await q.ev('document.querySelectorAll(".theme-tip, .theme-sun, .theme-dot, [data-theme-tip]").length'), 0, 'no words, no old sun, no old dot');
  assert.equal(await q.ev('document.querySelector("[data-theme-toggle]").textContent.trim()'), '', 'nothing to read on screen');
  assert.equal(await q.ev('document.querySelector("[data-theme-toggle]").getAttribute("aria-label")'), 'Switch to dark');
  assert.equal(await q.ev(`getComputedStyle(document.querySelector('[data-theme-toggle]')).color`), 'rgb(17, 17, 16)', 'in the light the mark is in the day\'s ink');
  assert.equal(await q.ev(sunY), 0, 'the sun is up over the lower peak');
  assert.equal(await q.ev(dotScale), 1, 'at rest');
  await q.mouse('mouseMoved', b.x, b.y); await sleep(120);
  const growing = await q.ev(dotScale);
  assert.ok(growing > 1 && growing < 1.45, `the sun grows under the pointer (${growing})`);
  await sleep(300);
  assert.ok(Math.abs(await q.ev(dotScale) - 1.45) < 0.001, 'to 1.45×');
  await q.mouse('mousePressed', b.x, b.y, { button: 'left', buttons: 1, clickCount: 1 });
  await q.mouse('mouseReleased', b.x, b.y, { button: 'left', buttons: 0, clickCount: 1 });
  await sleep(900);
  assert.equal(await q.ev('document.documentElement.dataset.theme + "|" + localStorage.getItem("studio-theme")'), 'dark|dark', 'dark, and kept');
  assert.equal(await q.ev(sunY), 12, 'the sun has set behind the ridge');
  const hidden = await q.ev(`(() => { const s = document.querySelector('.ridge-sun').getBoundingClientRect(); const r = document.querySelector('.theme-ridge').getBoundingClientRect(); return s.top > r.top + r.height * 11.2 / 16; })()`);
  assert.ok(hidden, 'below the ridge line, where the sky is clipped');
  assert.equal(await q.ev('document.querySelector("[data-theme-toggle]").getAttribute("aria-label")'), 'Switch to light');
  assert.equal(await q.ev(rgbOf('document.documentElement')), 'rgb(39, 39, 39)', 'the day half takes the charcoal');
  assert.equal(await q.ev(rgbOf('document.querySelector(".night-half")')), 'rgb(26, 26, 26)', 'and the night goes one step deeper, #1A1A1A (Chief, option A)');
  assert.equal(await q.ev('getComputedStyle(document.documentElement).colorScheme'), 'dark');
  await q.shot('21-theme-dark-home');
  await q.mouse('mouseMoved', 5, 5); await sleep(400);
  assert.equal(await q.ev(dotScale), 1, 'and settles back when the pointer leaves');
  await q.ev('location.hash = "#research"; 1'); await sleep(900);
  assert.equal(await q.ev(rgbOf('document.documentElement')), 'rgb(26, 26, 26)', 'a night page stands on the deeper night');
  await q.ev('location.hash = "#archive"; 1'); await sleep(900);
  assert.equal(await q.ev(rgbOf('document.documentElement')), 'rgb(39, 39, 39)', 'a day page on the charcoal');
  await q.s('Page.reload', {}); await sleep(900);
  assert.equal(await q.ev('document.documentElement.dataset.theme'), 'dark', 'kept across a visit, set before the first paint');
  await q.ev('localStorage.removeItem("studio-theme"); 1');   // the profile's storage is shared by every tab of the run
  await q.close();
  const n = await page({ scheme: 'dark' });
  await n.go('#/'); await sleep(700);
  assert.equal(await n.ev('document.documentElement.dataset.theme'), 'dark', 'a dark device opens dark');
  await n.close();
  const r = await page({ reduced: true });
  await r.go('#/'); await sleep(600);
  await r.ev('document.querySelector("[data-theme-toggle]").click(); 1'); await sleep(40);
  assert.equal(await r.ev(rgbOf('document.documentElement')), 'rgb(39, 39, 39)', 'reduced motion: the room is dark at once');
  await r.ev('localStorage.removeItem("studio-theme"); 1');   // shared by every tab of the run
  await r.close();
});

await check('a phone: the ridge sits in the top bar between the name and ( Menu ), clear of the Archive\'s toggle', async () => {
  const m = await page({ width: 390, height: 844, mobile: true, dpr: 3 });
  await m.go('#archive'); await sleep(700);
  const r = await m.ev(`(() => { const box = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    return { brand: box('.brand'), mode: box('[data-archive-mode]'), hit: box('[data-theme-toggle]'), menu: box('.rail-menu') }; })()`);
  assert.ok(r.mode[2] < r.hit[0] && r.hit[2] < r.menu[0] && r.brand[2] < r.mode[0], `name · toggle · sun · menu, none touching (${JSON.stringify(r)})`);
  assert.ok(r.hit[3] <= 56 && r.hit[2] - r.hit[0] >= 44, 'a 44 px target inside the bar');
  await m.close();
});

await check('photography: an album photograph opens alone; the pointer carries PREVIOUS, NEXT or EXIT, trailing it; arrows, Escape and the keyboard work', async () => {
  const q = await page({ dpr: 2 });
  await q.go('#photography/switzerland'); await sleep(1200);
  const first = await q.ev(`(() => { const b = document.querySelector('[data-open="0"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await q.mouse('mouseMoved', first.x, first.y);
  await q.mouse('mousePressed', first.x, first.y, { button: 'left', buttons: 1, clickCount: 1 });
  await q.mouse('mouseReleased', first.x, first.y, { button: 'left', buttons: 0, clickCount: 1 });
  assert.ok(await q.until('window.__studio.lightbox && window.__studio.lightbox.state.open && document.querySelector(".lb-img").complete && document.querySelector(".lb-img").naturalWidth > 0', 3000), 'the preview opens with its photograph');
  await sleep(500);
  const img = await q.ev(`(() => { const b = document.querySelector('.lb-img').getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })()`);
  assert.ok(img.w > img.vw * 0.5 && Math.abs(img.l + img.w / 2 - img.vw / 2) < 2 && Math.abs(img.t + img.h / 2 - img.vh / 2) < 2, `alone, large, in the middle (${JSON.stringify(img)})`);
  assert.equal(await q.ev('document.documentElement.classList.contains("is-previewing") && document.querySelector(".lightbox").getAttribute("role") + "|" + document.querySelector(".lightbox").getAttribute("aria-modal")'), 'dialog|true', 'a modal dialog; the page holds still');
  const wordAt = async (x, y) => { await q.mouse('mouseMoved', x, y); await sleep(60); return q.ev('window.__studio.lightbox.state.word'); };
  assert.equal(await wordAt(img.l + img.w * 0.8, img.t + img.h / 2), 'Next', 'right half: NEXT');
  assert.equal(await wordAt(img.l + img.w * 0.2, img.t + img.h / 2), 'Previous', 'left half: PREVIOUS');
  assert.equal(await wordAt(img.l - 80, img.t + 40), 'Exit', 'outside: EXIT (Chief: not CLOSE)');
  assert.equal(await q.ev('getComputedStyle(document.querySelector(".lb-word")).textTransform + "|" + getComputedStyle(document.querySelector(".lb-word")).mixBlendMode'), 'uppercase|difference', 'set in capitals, drawn in difference so it reads on any picture');
  assert.equal(await q.ev(`(() => { const cs = getComputedStyle(document.querySelector('.lb-word')); return cs.fontFamily.split(',')[0].replace(/"/g, '') + '|' + cs.fontSize; })()`), 'Geist Mono|9px', 'in Geist Mono, 9 px (Chief, 2026-12-07)');
  assert.ok(await q.ev('document.fonts.check("9px \'Geist Mono\'", "NEXT")'), 'Geist Mono is loaded from the site');
  // It trails the pointer: a jump leaves it behind for a moment, then it arrives.
  await q.mouse('mouseMoved', img.l + img.w * 0.9, img.t + img.h * 0.2); await sleep(16);
  const trail = await q.ev(`(() => { const m = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.lb-word')).transform); return m.e; })()`);
  const centre = `(() => { const r = document.querySelector('.lb-word').getBoundingClientRect(); return r.left + r.width / 2; })()`;
  await q.until(`Math.abs(${centre} - ${img.l + img.w * 0.9}) < 2`, 1500);   // wait for the condition, never a fixed beat
  const rest = await q.ev(centre);
  assert.ok(Math.abs(rest - (img.l + img.w * 0.9)) < 2, `it arrives on the pointer (${rest})`);
  assert.ok(Math.abs(trail - (img.l + img.w * 0.9)) > 20, `after trailing it (${trail})`);
  assert.notEqual(await q.ev('getComputedStyle(document.querySelector(".lb-zone")).cursor'), 'none', 'the pointer stays visible, and the word is seen to trail it');
  await q.shot('22-photo-preview-next');
  // A click on the right half: the next photograph; on the left: back; arrows the same; it wraps round.
  await q.mouse('mousePressed', img.l + img.w * 0.8, img.t + img.h / 2, { button: 'left', buttons: 1, clickCount: 1 });
  await q.mouse('mouseReleased', img.l + img.w * 0.8, img.t + img.h / 2, { button: 'left', buttons: 0, clickCount: 1 });
  assert.ok(await q.until('window.__studio.lightbox.state.index === 1', 2000), 'NEXT shows the next');
  await q.key('ArrowLeft', 'ArrowLeft'); assert.ok(await q.until('window.__studio.lightbox.state.index === 0', 2000), 'ArrowLeft goes back');
  await q.key('ArrowLeft', 'ArrowLeft'); assert.ok(await q.until('window.__studio.lightbox.state.index === 11', 2000), 'and wraps round the album');
  assert.match(await q.ev('document.querySelector(".lb-img").alt'), /Swiss|Switzerland|Alpine/i, 'the photograph keeps its words');
  await q.key('Escape', 'Escape');
  assert.ok(await q.until('!window.__studio.lightbox.state.open && document.querySelector(".lightbox").hidden', 2500), 'Escape lets it go');
  // Exit lands on the photograph last looked at (the 12th), not the one first opened (Chief, 2026-12-07).
  assert.equal(await q.ev('document.activeElement.dataset.open'), '11', 'focus lands on the photograph last looked at');
  const landed = await q.ev(`(() => { const b = document.querySelector('[data-open="11"]').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, vh: innerHeight, y: scrollY }; })()`);
  assert.ok(landed.top >= -1 && landed.bottom <= landed.vh + 1 && landed.y > 1000, `and the page has come to it (${JSON.stringify(landed)})`);
  assert.equal(await q.ev('document.documentElement.classList.contains("is-previewing")'), false, 'the page scrolls again');
  // Outside: EXIT closes, and the page comes to the photograph (the 3rd).
  await q.ev('window.__studio.lightbox.open(2); 1'); await sleep(600);
  await q.mouse('mousePressed', 30, 500, { button: 'left', buttons: 1, clickCount: 1 });
  await q.mouse('mouseReleased', 30, 500, { button: 'left', buttons: 0, clickCount: 1 });
  assert.ok(await q.until('!window.__studio.lightbox.state.open && document.querySelector(".lightbox").hidden', 2500), 'a click outside exits');
  assert.equal(await q.ev('document.activeElement.dataset.open'), '2', 'onto the photograph it showed');
  // Keyboard: the three acts are real buttons, named.
  assert.deepEqual(await q.ev('[...document.querySelectorAll(".lightbox [data-act]")].map((b) => b.tagName + ":" + b.getAttribute("aria-label"))'), ['BUTTON:Exit', 'BUTTON:Previous', 'BUTTON:Next']);
  await q.close();
});

await check('photography: VIEW trails the pointer over a photograph, an album\'s and a cover, and leaves with it', async () => {
  const q = await page();
  for (const hash of ['#photography/flowers', '#photography']) {
    await q.go(hash); await sleep(1200);
    const f = await q.ev(`(() => { const b = document.querySelector('.pcard .frame').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; })()`);
    await q.mouse('mouseMoved', 5, 5); await sleep(50);
    assert.equal(await q.ev('+getComputedStyle(document.querySelector(".view-word")).opacity'), 0, `${hash}: no word off the photographs`);
    await q.mouse('mouseMoved', f.x, f.y); await sleep(300);
    assert.equal(await q.ev('document.querySelector(".view-word").textContent'), 'View');
    assert.equal(await q.ev('+getComputedStyle(document.querySelector(".view-word")).opacity'), 1, `${hash}: VIEW over a photograph`);
    await q.mouse('mouseMoved', f.x + f.w * 0.3, f.y + f.h * 0.3); await sleep(16);
    const mid = await q.ev(`(() => { const r = document.querySelector('.view-word').getBoundingClientRect(); return r.left + r.width / 2; })()`);
    assert.ok(Math.abs(mid - (f.x + f.w * 0.3)) > 10, `${hash}: it trails (${mid})`);
    await sleep(700);
    const rest = await q.ev(`(() => { const r = document.querySelector('.view-word').getBoundingClientRect(); return r.left + r.width / 2; })()`);
    assert.ok(Math.abs(rest - (f.x + f.w * 0.3)) < 2, `${hash}: and arrives (${rest})`);
    assert.notEqual(await q.ev('getComputedStyle(document.querySelector(".pcard .frame")).cursor'), 'none', 'the pointer stays visible');
    await q.mouse('mouseMoved', 5, 5); await sleep(300);
    assert.equal(await q.ev('+getComputedStyle(document.querySelector(".view-word")).opacity'), 0, `${hash}: it leaves with the pointer`);
  }
  await q.close();
});

await check('Sunrise & Sunset: the photograph that was on its side stands upright', async () => {
  const q = await page();
  await q.go('#photography/sunset'); await sleep(900);
  await q.ev('document.querySelector(\'[data-open="5"]\').scrollIntoView({ block: "center" }); 1');
  assert.ok(await q.until('(() => { const i = document.querySelector(\'[data-open="5"] img\'); return i.complete && i.naturalWidth > 0; })()', 4000), 'it loads');
  const im = await q.ev(`(() => { const i = document.querySelector('[data-open="5"] img'); return { src: i.getAttribute('src'), w: i.naturalWidth, h: i.naturalHeight }; })()`);
  assert.equal(im.src, '/studio/photos/sunset-port-4-upright.webp', 'Studio\'s corrected copy');
  assert.ok(im.h > im.w, `a portrait, as it was taken (${im.w}×${im.h})`);
  await q.shot('23-sunset-upright');
  await q.close();
});

await check('the scroll weight: 0.8 s of Lenis on the wheel, native under reduced motion, and never on the Archive', async () => {
  const q = await page();
  await q.go('#notes/what-my-hands-knew-first'); await sleep(900);   // the long essay: room to scroll
  assert.ok(await q.ev('document.documentElement.scrollHeight > innerHeight + 800'), 'a page long enough to judge');
  assert.ok(await q.ev('document.documentElement.classList.contains("lenis")'), 'Lenis owns the wheel');
  assert.equal(await q.ev('window.__studio.scroll.lenis.options.duration'), 0.8, 'the Feather weight, 0.8 s (Chief, 2026-12-07)');
  await q.mouse('mouseMoved', 900, 500);
  await q.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 500, deltaX: 0, deltaY: 400 });
  await sleep(120);
  const early = await q.ev('scrollY');
  await sleep(1000);
  const late = await q.ev('scrollY');
  assert.ok(early > 0 && early < late && Math.abs(late - 400) < 2, `the page glides to where the wheel asked (${early} → ${late})`);
  await q.go('#archive'); await sleep(2800);
  const before = await q.ev('window.__studioArchive.state.cam.z');
  await q.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 900, y: 500, deltaX: 0, deltaY: 300 }); await sleep(600);
  assert.notEqual(await q.ev('window.__studioArchive.state.cam.z'), before, 'the Archive keeps its own wheel');
  assert.equal(await q.ev('scrollY'), 0, 'and the page itself never moves under it');
  await q.close();
  const r = await page({ reduced: true });
  await r.go('#research'); await sleep(600);
  assert.equal(await r.ev('document.documentElement.classList.contains("lenis") || !!window.__studio.scroll.lenis'), false, 'reduced motion: native scroll, no weight');
  await r.close();
});

await check('no page errors, console errors or failed requests', async () => {
  assert.deepEqual(problems, []);
});

console.log(results.join('\n'));
const failed = results.filter((r) => r.startsWith('FAIL')).length;
console.log(`\n${results.filter((r) => r.startsWith('ok')).length} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
ws.close();
const exited = new Promise((r) => chrome.once('exit', r));
chrome.kill();
await Promise.race([exited, sleep(3000)]);
await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
