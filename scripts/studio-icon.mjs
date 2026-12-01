// Studio's tab icon: the Xi eye (public/studio/xi-eye.svg), drawn by Chrome into the PNGs that browsers without
// SVG icons use: a 32 px tab icon (ink on clear) and a 180 px home-screen icon (ink on the day ground). The SVG is
// the source; run this after changing it. Usage: node scripts/studio-icon.mjs   (CHROME=/path/to/chrome to override)
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const svg = await readFile(join(root, 'public/studio/xi-eye.svg'), 'utf8');

const port = 9900 + Math.floor(Math.random() * 90);
const profile = await mkdtemp(join(tmpdir(), 'studio-icon-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 60 && !version; i++) { await sleep(100); try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { /* starting */ } }
if (!version) throw new Error('Chrome did not start');
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

// One icon: the SVG in a page of its own, at size, with the light scheme (ink), on the given ground.
async function draw(size, ground, inset) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  try {
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await s('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:${ground};display:grid;place-items:center">`
      + `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="width:${size - 2 * inset}px;height:${size - 2 * inset}px"></body></html>`;
    await s('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` });
    await sleep(400);
    return Buffer.from((await s('Page.captureScreenshot', { format: 'png' })).data, 'base64');
  } finally { await send('Target.closeTarget', { targetId }).catch(() => {}); }
}

try {
  await writeFile(join(root, 'public/studio/xi-eye-32.png'), await draw(32, 'transparent', 0));
  await writeFile(join(root, 'public/studio/xi-eye-180.png'), await draw(180, '#FAFAF8', 28));
  console.log('Studio icon: xi-eye-32.png and xi-eye-180.png drawn from xi-eye.svg.');
} finally {
  ws.close();
  chrome.kill();
  await sleep(300);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
