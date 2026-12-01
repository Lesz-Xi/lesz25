// Stills of Chief's own public project sites for Studio's Selected work (captured with Chief's approval).
// Usage: node scripts/studio-capture.mjs [id ...]      (CHROME=/path/to/chrome to override)
//        node scripts/studio-capture.mjs --cover <id>=<file> [--cover <id>=<file>]
//   A project with no public site shows a cover Chief provides: his own picture, cropped to the frame
//   measured for that exact file (COVERS, checked by its SHA-256), set on its own ground at 1440×900 and
//   encoded as the captures are. Covers leave the site stills alone, and capturing sites leaves covers alone.
// For each project with a public link: its home at 1440×900, the same page one window down, and its home
// on a phone (390×844 at 1.5×); a small thumbnail of each for the map. Writes public/studio/work/* with
// .json sidecars (source URL, date, viewport, bytes, sha256) and templates/studio/work-media.js.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

Object.defineProperty(globalThis, 'navigator', { value: { languages: ['en'], language: 'en' }, configurable: true });
const { workFor } = await import('../templates/quiet/work.js');

const root = new URL('../', import.meta.url).pathname;
const out = join(root, 'public/studio/work');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const today = new Date().toISOString().slice(0, 10);

// The frame of each cover, measured on the file Chief gave (2026-12-01): crop is [x, y, w, h] in its pixels,
// ground fills what 16:10 leaves over. A different file needs measuring again, so it is refused.
const COVERS = Object.freeze({
  // The TUI's whole window, keeping its own padding; the white margin around it goes (its corner notches are
  // #FFF on the window's #FBFBFA, too faint to see), and its own flat ground pads it to 16:10.
  'twin-sparrow': { file: '3d1edc6fa40c8d3121a98980e19ec1bfbefe1d2d9dedf42d1d056b2b7c40c12c', crop: [14, 10, 2984, 1802], ground: '#FBFBFA' },
  // The app full-bleed, less the white rows beneath it.
  '2041': { file: '0f7e8a61342c62dab6a652bd129983b7a661ce15f5ff5230bb184ac72523a007', crop: [0, 0, 3020, 1887], ground: '#EDEDEA' },
});
const covers = [];
for (let i = 0; i < only.length; i++) if (only[i] === '--cover') { const [id, ...f] = String(only[i + 1] || '').split('='); covers.push({ id, file: f.join('=') }); i++; }
for (const c of covers) if (!COVERS[c.id] || !c.file) throw new Error(`--cover ${c.id}=${c.file}: no frame is measured for that project`);

const projects = covers.length ? [] : workFor('en').filter((w) => w.url && (!only.length || only.includes(w.id)));
await mkdir(out, { recursive: true });

const port = 9800 + Math.floor(Math.random() * 100);
const profile = await mkdtemp(join(tmpdir(), 'studio-capture-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 60 && !version; i++) { await sleep(100); try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { /* starting */ } }
if (!version) throw new Error('Chrome did not start');
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
// Every call has a deadline: a page that never answers costs one still, not the run.
const send = (method, params = {}, sessionId, ms = 20000) => new Promise((res, rej) => {
  const id = ++seq;
  const timer = setTimeout(() => { pending.delete(id); rej(new Error(`${method} timed out`)); }, ms);
  pending.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); } });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

async function shoot(url, { width, height, dpr, scrollBy = 0, wait = 4500 }) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: width < 600 });
  await s('Page.navigate', { url });
  await sleep(wait);
  if (scrollBy) {
    // Scroll the page, or the element that really scrolls when the page itself doesn't; report how far.
    const moved = (await s('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const se = document.scrollingElement || document.documentElement;
      const before = se.scrollTop; window.scrollTo(0, ${scrollBy});
      if (se.scrollTop !== before) return se.scrollTop - before;
      const els = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight - e.clientHeight > 200 && /(auto|scroll)/.test(getComputedStyle(e).overflowY));
      els.sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight));
      if (!els[0]) return 0; const b0 = els[0].scrollTop; els[0].scrollTop = ${scrollBy}; return els[0].scrollTop - b0; })()` })).result.value;
    if (!moved) { await send('Target.closeTarget', { targetId }).catch(() => {}); throw new Error('the page does not scroll; no second still'); }
    await sleep(2200);
  }
  let full, thumb;
  try {
    full = Buffer.from((await s('Page.captureScreenshot', { format: 'webp', quality: 82 })).data, 'base64');
    thumb = Buffer.from((await s('Page.captureScreenshot', { format: 'webp', quality: 70, clip: { x: 0, y: 0, width, height, scale: (width < 600 ? 60 : 120) / (width * dpr) } })).data, 'base64');
  } finally { await send('Target.closeTarget', { targetId }).catch(() => {}); }
  return { full, thumb };
}
const media = {};
try {
  const existing = await readFile(join(root, 'templates/studio/work-media.js'), 'utf8').catch(() => '');
  const m = existing.match(/WORK_MEDIA = Object\.freeze\((\{[\s\S]*\})\);/);
  if (m) Object.assign(media, JSON.parse(m[1]));
} catch { /* first run */ }

for (const p of projects) {
  const shots = {
    wide: { width: 1440, height: 900, dpr: 1 },
    scroll: { width: 1440, height: 900, dpr: 1, scrollBy: 990 },
    phone: { width: 390, height: 844, dpr: 1.5 },
  };
  media[p.id] = { source: p.url, captured: today, shots: [] };
  for (const [kind, opts] of Object.entries(shots)) {
    try {
      const { full, thumb } = await shoot(p.url, opts);
      for (const [name, buf] of [[`${p.id}-${kind}.webp`, full], [`${p.id}-${kind}-t.webp`, thumb]]) {
        await writeFile(join(out, name), buf);
        await writeFile(join(out, `${name}.json`), `${JSON.stringify({ source: p.url, captured: today, viewport: `${opts.width}x${opts.height}@${opts.dpr}`, scrolled: opts.scrollBy || 0, bytes: buf.length, sha256: sha(buf) }, null, 2)}\n`);
      }
      media[p.id].shots.push(kind);
      console.log(`captured ${p.id} ${kind} (${full.length} bytes)`);
    } catch (e) {
      console.error(`no ${kind} still for ${p.id}: ${e.message}`);
      for (const f of [`${p.id}-${kind}.webp`, `${p.id}-${kind}-t.webp`]) for (const x of [f, `${f}.json`]) await rm(join(out, x), { force: true });
    }
  }
}

// A cover: Chief's picture, cropped and set on its ground in a page of its own, encoded by Chrome as above.
async function cover(id, file) {
  const src = await readFile(file);
  const frame = COVERS[id];
  if (sha(src) !== frame.file) throw new Error(`${file} is not the picture measured for ${id}; measure its frame again`);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  try {
    const [x, y, w, h] = frame.crop;
    const r = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const img = new Image(); img.src = 'data:image/png;base64,${src.toString('base64')}'; await img.decode();
      const draw = (W, H, from) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '${frame.ground}'; g.fillRect(0, 0, W, H);
        if (from) { g.drawImage(from, 0, 0, W, H); return c; }
        const s = Math.min(W / ${w}, H / ${h}), dw = ${w} * s, dh = ${h} * s;
        g.drawImage(img, ${x}, ${y}, ${w}, ${h}, (W - dw) / 2, (H - dh) / 2, dw, dh); return c; };
      const full = draw(1440, 900); const thumb = draw(120, 75, full);
      return [full.toDataURL('image/webp', 0.82), thumb.toDataURL('image/webp', 0.7)].map((u) => u.split(',')[1]); })()` }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'cover failed');
    return { src, full: Buffer.from(r.result.value[0], 'base64'), thumb: Buffer.from(r.result.value[1], 'base64') };
  } finally { await send('Target.closeTarget', { targetId }).catch(() => {}); }
}
for (const { id, file } of covers) {
  const { src, full, thumb } = await cover(id, file);
  const name = file.split('/').pop();
  for (const [f, buf] of [[`${id}-app.webp`, full], [`${id}-app-t.webp`, thumb]]) {
    await writeFile(join(out, f), buf);
    await writeFile(join(out, `${f}.json`), `${JSON.stringify({ source: `Chief's own picture (${name})`, sourceSha256: sha(src), crop: COVERS[id].crop, ground: COVERS[id].ground, captured: today, viewport: '1440x900@1', bytes: buf.length, sha256: sha(buf) }, null, 2)}\n`);
  }
  media[id] = { source: `Chief's own picture (${name})`, cover: true, captured: today, shots: ['app'] };
  console.log(`cover ${id} from ${name} (${full.length} bytes)`);
}

await writeFile(join(root, 'templates/studio/work-media.js'),
  `// GENERATED by scripts/studio-capture.mjs: stills of Chief's own public project sites, captured with approval,\n// and covers Chief gave for projects with no public site (--cover).\n// Review each before shipping; remove a project's entry to show its dossier without pictures.\nexport const WORK_MEDIA = Object.freeze(${JSON.stringify(media, null, 2)});\n`);
ws.close();
const exited = new Promise((r) => chrome.once('exit', r));
chrome.kill();
await Promise.race([exited, sleep(3000)]);
await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
console.log(`Studio capture: ${Object.keys(media).length} projects.`);
