// Studio in a real Chrome, driven over the DevTools protocol (no package needed).
// Serve the site first (npm run build && npx vite preview --port 4317), then:
//   STUDIO_URL=http://127.0.0.1:4317/templates/studio/ node tests/studio.browser.mjs
// Env: CHROME (path to Chrome), SHOTS (a folder for screenshots, optional).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
async function page({ width = 1512, height = 982, reduced = false, mobile = false, dpr = 1, lang = '' } = {}) {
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
  if (reduced) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (lang) await s('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('rhine-lang', ${JSON.stringify(lang)}); } catch (e) {}` });
  const ev = async (expression) => { const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expression); return r.result.value; };
  const go = async (hash) => { await s('Page.navigate', { url: BASE + hash }); await sleep(500); };
  const mouse = (type, x, y, extra = {}) => s('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const key = async (k, code) => {
    const vk = code === 'Escape' ? 27 : code === 'Enter' ? 13 : 0;
    await s('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, ...(code === 'Enter' ? { text: '\r' } : {}) });
    await s('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  };
  const shot = async (name) => { if (!SHOTS) return; const r = await s('Page.captureScreenshot', { format: 'png' }); await writeFile(join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64')); };
  const close = () => send('Target.closeTarget', { targetId });
  return { s, ev, go, mouse, key, shot, close };
}
async function check(name, fn) {
  try { await fn(); results.push(`ok   ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

const FOCUS_SHOWN = `(() => { const k = window.__studioArchive.state.focusKey; const n = k && document.querySelector('.field .card[data-key="' + k + '"]');
  if (!n) return 'no card for the focused template';
  const b = n.getBoundingClientRect();
  if (n.style.visibility !== 'visible') return 'hidden'; if (+n.style.opacity < 0.9) return 'faint ' + n.style.opacity;
  if (n.style.getPropertyValue('--wash') !== '0') return 'washed ' + n.style.getPropertyValue('--wash'); if (b.width < 300) return 'small ' + b.width;
  return 'shown'; })()`;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const p = await page();

await check('home stands on the hinge: day half, night half, rail', async () => {
  await p.go('#/'); await sleep(700);
  assert.equal(await p.ev('document.documentElement.dataset.light'), 'hinge');
  assert.equal(await p.ev('getComputedStyle(document.querySelector(".night-half")).opacity'), '1');
  assert.equal(await p.ev('document.querySelectorAll(".rail-nav [data-page]").length'), 6);
  await p.shot('01-home');
});

await check('the rail holds still across pages; the light changes with the mind', async () => {
  await p.ev('window.__railMark = document.querySelector("[data-rail]"); window.__railBox = JSON.stringify(document.querySelector(".rail-nav").getBoundingClientRect()); 1');
  const seen = {};
  for (const [hash, light] of [['#research', 'night'], ['#photography', 'day'], ['#work', 'night'], ['#about', 'hinge'], ['#purpose', 'night']]) {
    await p.ev(`location.hash = "${hash}"; 1`); await sleep(250);
    seen[hash] = await p.ev('document.documentElement.dataset.light');
    assert.equal(seen[hash], light, `${hash} should be ${light}`);
    assert.ok(await p.ev('window.__railMark === document.querySelector("[data-rail]")'), 'the rail element was replaced');
    assert.equal(await p.ev('JSON.stringify(document.querySelector(".rail-nav").getBoundingClientRect())'), await p.ev('window.__railBox'), 'the rail moved');
    assert.equal(await p.ev(`document.querySelector('.rail-nav [aria-current="page"]').dataset.page`), hash.slice(1));
  }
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

await check('photography: the ridge names each album and brings it to the middle', async () => {
  await p.ev('location.hash = "#/"; 1'); await sleep(300);
  await p.ev('location.hash = "#photography"; 1'); await sleep(700);
  assert.equal(await p.ev('document.querySelectorAll("[data-ridge] .tick").length'), 6);
  assert.equal(await p.ev('document.querySelector("[data-ridge] [aria-current]").dataset.ridgeTo'), 'switzerland');
  await p.ev('document.querySelector("[data-ridge-to=sunset]").click(); 1'); await sleep(1400);
  const mid = await p.ev(`(() => { const b = document.querySelector('[data-album=sunset]').getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - innerHeight / 2); })()`);
  assert.ok(mid < 120, `sunset should sit near the middle (${mid}px off)`);
  assert.equal(await p.ev('document.querySelector("[data-ridge] [aria-current]").dataset.ridgeTo'), 'sunset');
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
  await p.ev('window.scrollTo(0, 0); 1');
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

await check('archive: the Index lays the 25 flat', async () => {
  await p.key('Escape', 'Escape'); await sleep(1400);
  await p.ev('document.querySelector("[data-archive-mode]").click(); 1'); await sleep(300);
  assert.ok(await p.ev('document.querySelector(".archive").classList.contains("is-index")'));
  assert.equal(await p.ev('[...document.querySelectorAll(".ix-item")].filter(li => li.getBoundingClientRect().width > 100).length'), 25);
  await p.shot('08-archive-index');
});

await check('a deep link to a template lands on it after the entrance', async () => {
  const q = await page();
  await q.go('#archive/meridian'); await sleep(4600);
  assert.equal((await q.ev('window.__studioArchive.state')).focus, 'meridian');
  assert.equal(await q.ev(FOCUS_SHOWN), 'shown', 'the deep-linked template is drawn in focus');
  await q.close();
});

await check('reduced motion: the Archive opens as the Index; the light changes at once', async () => {
  const r = await page({ reduced: true });
  await r.go('#archive'); await sleep(400);
  assert.ok(await r.ev('document.querySelector(".archive").classList.contains("is-index")'));
  await r.ev('location.hash = "#research"; 1'); await sleep(60);
  assert.equal(await r.ev('getComputedStyle(document.documentElement).backgroundColor'), 'rgb(16, 15, 14)');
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
  await m.shot('10-phone-archive');
  await m.close();
});

for (const lang of ['ja', 'zh', 'de']) {
  await check(`${lang}: the rail, statements and panel are in ${lang}, nothing wraps or overflows`, async () => {
    const q = await page({ lang });
    await q.go('#/'); await sleep(700);
    assert.equal(await q.ev('document.documentElement.lang'), lang);
    const railWraps = await q.ev('[...document.querySelectorAll(".rail-nav .rail-link")].filter((a) => a.getBoundingClientRect().height > 24).length');
    assert.equal(railWraps, 0, 'a rail item wraps');
    const overflow = await q.ev('[...document.querySelectorAll(".statement, .line, .paper-title")].filter((e) => e.scrollWidth > e.clientWidth + 1).length');
    assert.equal(overflow, 0, 'text overflows its box');
    await q.shot(`11-${lang}-home`);
    for (const hash of ['#research', '#work', '#photography']) {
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
