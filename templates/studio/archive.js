// The Archive: Odysxi's 25 templates hung in an endless field you move through.
// Gesture after Mubien's archive (mubien.com/archive), rebuilt in our own code on real DOM elements
// (see field.js). Scroll moves through depth, drag pans with momentum, the cursor leans the view,
// a click flies to a template and opens its panel. The Slider (slider.js) shows the same 25 in one row, in order.
import {
  FIELD, chunkPlanes, chooseShown, chunkBounds, chunkWindow, createState, step, project, presence, frame, turnToward, EASE_FLIGHT, EASE_OUT,
} from './field.js';
import { still } from './content.js';
import { mountSlider } from './slider.js';

const MAX_CARDS_WIDE = 96, MAX_CARDS_NARROW = 48;
const lerpK = (rate, k) => 1 - (1 - rate) ** k;
const CULL = 80;          // px beyond the view a card is still drawn
const WASH = 0.8;         // how far the rest of the field recedes while a template is in focus
// Per 60 Hz frame; scaled by elapsed time, so a card fades the same at 60 and 120 Hz.
const REVEAL_IN = 0.18, REVEAL_OUT = 0.35;

// Rendering contract (the Archive's flicker, 1 Dec 2026): per frame a card changes only its transform, opacity and
// visibility, which the compositor applies without repainting it. Its depth order, size and picture are written
// once. The wash used to be a painted overlay inside every card, so each frame of a flight repainted and re-rastered
// the whole field, and a card could be drawn for a frame without its picture; it is now part of the opacity.

// A visit's arrangement: random, and held for the rest of the visit (sessionStorage), so the field stays put while
// you browse and a template can be found again; a new visit deals a new field.
export function sessionSeed() {
  try {
    let v = sessionStorage.getItem('studio-field-seed');
    if (!v) { v = String(crypto.getRandomValues(new Uint32Array(1))[0]); sessionStorage.setItem('studio-field-seed', v); }
    return Number(v) >>> 0;
  } catch { return (Math.random() * 2 ** 32) >>> 0; }
}
const mix = (a, b, p) => a + (b - a) * p;

export function mountArchive(root, { templates, reduced = false, slider: startSlider = reduced, initial = '', seed = sessionSeed(), onSelect = () => {}, onRelease = () => {} }) {
  const fieldEl = root.querySelector('[data-field]');
  const panel = root.querySelector('[data-panel]');
  const index = root.querySelector('[data-index]');
  const narrow = () => window.innerWidth <= 860;
  const zoom = () => (narrow() ? 0.45 : 1);
  const slugs = templates.map((t) => t.slug);
  const bySlug = new Map(templates.map((t, i) => [t.slug, { ...t, i }]));

  const s = createState();
  const chunks = new Map();          // "x,y,z" → planes
  const nodes = new Map();           // plane key → element
  const owners = new Map();          // template index → the key of the one card showing it
  let windowKey = '';
  let mode = 'idle';                 // idle | flying | focused
  // The template in focus, held by its plane's key and place, never by object: a cube that leaves the
  // window and comes back is rebuilt as new objects with the same keys (the field is deterministic).
  let focus = null;                  // { key, slug, chunk, x, y, z }
  let flight = null;                 // { from, to, start, dur, wash: [a,b], turn: [a,b], done }
  let wash = 0, turn = 0, reveal = 0;
  let intro = null;
  const pointer = { x: 0, y: 0 };
  let raf = 0, last = performance.now(), alive = true, sliderMode = false, fieldShown = false;
  let slider = null;                 // the mounted Slider while it shows

  // The field's flight in plays the first time the field shows, so a visit that opens on the Slider keeps it.
  function startField() {
    if (fieldShown) return;
    fieldShown = true;
    if (reduced) { reveal = 1; return; }
    intro = { start: performance.now(), dur: 2600 };
    s.O.z = -4000; s.cam.z = -3400;
  }

  // ---------- the world ----------
  function ensureWindow() {
    const view = { vw: window.innerWidth, vh: window.innerHeight, zoom: zoom(), margin: CULL };
    const b = chunkBounds(s.cam, view);
    const key = `${b.x0},${b.y0},${b.z0}|${b.x1},${b.y1},${b.z1}`;
    if (key === windowKey) return;
    windowKey = key;
    const keys = chunkWindow(s.cam, view);
    const want = new Set(keys.map((k) => k.join(',')));
    if (focus) want.add(focus.chunk);
    for (const k of chunks.keys()) if (!want.has(k)) {
      for (const p of chunks.get(k)) { const n = nodes.get(p.key); if (n) { n.remove(); nodes.delete(p.key); } }
      chunks.delete(k);
    }
    for (const k of keys) {
      const id = k.join(',');
      if (!chunks.has(id)) {
        const planes = chunkPlanes(k[0], k[1], k[2], templates.length, { maxH: narrow() ? FIELD.maxHNarrow : FIELD.maxH, seed });
        planes.forEach((p) => { p.reveal = 0; p.slug = slugs[p.t]; });
        chunks.set(id, planes);
      }
    }
  }

  function nodeFor(p) {
    let n = nodes.get(p.key);
    if (n) return n;
    n = document.createElement('div');
    n.className = 'card';
    n.dataset.key = p.key;
    n.dataset.slug = p.slug;
    n.style.width = `${p.w}px`;
    n.style.height = `${p.h}px`;
    // Every card faces the camera, so nearer is simply larger z: the depth order is the plane's own, set once.
    // (Rewriting z-index per frame re-sorted and re-layered the whole field on every frame.)
    n.style.zIndex = String(Math.round(p.z));
    n.__s = {};               // the last value written for each per-frame property
    n.__ready = false;        // its picture is loaded and decoded
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    // A card is never drawn without its picture: it fades in only once the still is decoded, and 'sync' keeps a
    // later re-raster from painting the card first and the picture a frame after ('async' allowed exactly that).
    img.decoding = 'sync';
    const isFocus = focus && p.key === focus.key;
    img.dataset.size = isFocus ? 'm' : 's';
    img.src = still(p.slug, img.dataset.size);
    const ready = () => { n.__ready = true; };
    img.decode().then(ready, ready);   // a still that fails shows its plate rather than leave a hole
    if (isFocus) n.classList.add('is-focus');
    n.appendChild(img);
    fieldEl.appendChild(n);
    nodes.set(p.key, n);
    return n;
  }

  // Write a per-frame property only when it changes.
  function put(n, prop, v) {
    if (n.__s[prop] === v) return;
    n.__s[prop] = v;
    n.style[prop] = v;
  }

  // The card in focus trades its small still for the large one once that is decoded, in a single frame.
  function sharpen(n, slug) {
    const img = n.querySelector('img');
    if (img) sharpenImg(img, slug);
  }
  function sharpenImg(img, slug) {
    if (img.dataset.size === 'm') return;
    img.dataset.size = 'm';
    const url = still(slug, 'm');
    const pre = new Image();
    pre.decoding = 'sync';
    pre.src = url;
    pre.decode().then(() => { if (img.isConnected && img.dataset.size === 'm') img.src = url; }, () => {});
  }

  function draw(dt) {
    const vw = window.innerWidth, vh = window.innerHeight, z = zoom();
    const k = Math.min(Math.max(dt, 0) * 60, 4);
    const rise = lerpK(REVEAL_IN, k), fall = lerpK(REVEAL_OUT, k);
    // 1. What is in view, and how much of the screen each holds.
    const seen = [];
    for (const planes of chunks.values()) for (const p of planes) {
      const pr = project(p, s.cam, vw, vh, CULL, z);
      const o = pr ? presence(p, s.cam) : 0;
      p.pr = pr; p.o = o;
      if (pr && o > 0.004) seen.push({ key: p.key, t: p.t, weight: o * pr.w * pr.h });
    }
    // 2. One card a template: every other copy fades out, and a new choice waits until the old one has gone,
    //    so two of the same never show together.
    const shown = chooseShown(seen, owners, focus ? focus.key : '');
    const lingering = new Map();     // template → the most a copy that is not its card is still showing
    for (const planes of chunks.values()) for (const p of planes) {
      if (!shown.has(p.key) && p.reveal > (lingering.get(p.t) || 0)) lingering.set(p.t, p.reveal);
    }
    const visible = [];
    const recede = 1 - WASH * wash;
    for (const planes of chunks.values()) for (const p of planes) {
      const mine = shown.has(p.key) && p.o > 0;
      if (mine && !nodes.has(p.key)) nodeFor(p);   // fetch and decode its still as soon as it is wanted
      const n = nodes.get(p.key);
      const target = mine && n && n.__ready && (lingering.get(p.t) || 0) < 0.04 ? 1 : 0;
      p.reveal += (target - p.reveal) * (target ? rise : fall);
      if (p.reveal < 0.002) p.reveal = 0;
      const isFocus = !!focus && p.key === focus.key;
      // The rest of the field recedes by fading, not by a painted wash, so a flight repaints nothing.
      const a = p.o * p.reveal * reveal * (isFocus ? 1 : recede);
      if (!p.pr || a < 0.004) { if (n) put(n, 'visibility', 'hidden'); continue; }
      visible.push({ p, pr: p.pr, a, isFocus });
    }
    visible.sort((u, v) => u.pr.d - v.pr.d);
    const cap = narrow() ? MAX_CARDS_NARROW : MAX_CARDS_WIDE;
    visible.forEach(({ p, pr, a, isFocus }, i) => {
      if (i >= cap && !isFocus) { const n = nodes.get(p.key); if (n) put(n, 'visibility', 'hidden'); return; }
      const n = nodeFor(p);
      const tx = pr.x - (p.w - pr.w) / 2, ty = pr.y - (p.h - pr.h) / 2;
      let rot = '';
      if (focus && !isFocus && turn > 0.001) {
        const { yaw, pitch } = turnToward(p, focus);
        rot = ` perspective(1600px) rotateY(${(yaw * turn).toFixed(2)}deg) rotateX(${(pitch * turn).toFixed(2)}deg)`;
      }
      put(n, 'transform', `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${pr.s.toFixed(4)})${rot}`);
      put(n, 'opacity', a.toFixed(3));
      put(n, 'visibility', 'visible');
    });
  }

  // ---------- time ----------
  // The engine's own cost per frame (physics, culling, DOM writes), kept for the last 240 frames so a
  // check can read it; the browser's own paint and composite are measured from outside.
  const costs = new Float32Array(240);
  let costAt = 0, costN = 0;
  function tick(now) {
    if (!alive) return;
    const t0 = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (intro) {
      const p = Math.min(1, (now - intro.start) / intro.dur);
      const e = EASE_OUT(p);
      s.O.z = mix(-4000, 0, e);
      s.cam.z = mix(-3400, FIELD.focal, e);
      reveal = e;
      if (p >= 1) { intro = null; reveal = 1; if (initial) select(initial); }
    } else if (flight) {
      const p = Math.min(1, (now - flight.start) / flight.dur);
      const e = flight.ease(p);
      for (const a of ['x', 'y', 'z']) s.cam[a] = mix(flight.from[a], flight.to[a], e);
      wash = mix(flight.wash[0], flight.wash[1], e);
      turn = mix(flight.turn[0], flight.turn[1], e);
      if (p >= 1) { const done = flight.done; flight = null; done(); }
    } else if (mode === 'idle') {
      step(s, dt, { pointer, idle: true });
    }
    ensureWindow();
    draw(dt);
    costs[costAt] = performance.now() - t0; costAt = (costAt + 1) % costs.length; costN = Math.min(costN + 1, costs.length);
    raf = requestAnimationFrame(tick);
  }
  function costStats() {
    const v = Array.from(costs.slice(0, costN)).sort((a, b) => a - b);
    const q = (p) => (v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : 0);
    return { frames: v.length, p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), max: +(v[v.length - 1] || 0).toFixed(3) };
  }

  function fly(to, { dur = 1200, ease = EASE_FLIGHT, washTo = wash, turnTo = turn, done = () => {} } = {}) {
    if (reduced) dur = 1;
    flight = { from: { ...s.cam }, to, start: performance.now(), dur, ease, wash: [wash, washTo], turn: [turn, turnTo], done };
  }

  function settleAt(cam) {
    s.O.x = cam.x; s.O.y = cam.y; s.O.z = cam.z - FIELD.focal;
    for (const v of [s.v, s.A]) { v.x = 0; v.y = 0; v.z = 0; }
    s.q = 0; s.drift.x = 0; s.drift.y = 0;
    s.cam.x = cam.x; s.cam.y = cam.y; s.cam.z = cam.z;
  }

  // The plane showing a template nearest the middle of the view, building the field around it if need be.
  // The plane to open for a template: the card already showing it, else the copy nearest the view.
  function nearestPlane(slug) {
    const t = bySlug.has(slug) ? bySlug.get(slug).i : -1;
    const ownerKey = owners.get(t);
    if (ownerKey) for (const planes of chunks.values()) for (const p of planes) if (p.key === ownerKey && p.z < s.cam.z - FIELD.near * 2) return p;
    let best = null, bestD = Infinity;
    for (const planes of chunks.values()) for (const p of planes) {
      if (p.slug !== slug) continue;
      const d = Math.hypot(p.x - s.cam.x, p.y - s.cam.y, (p.z - (s.cam.z - FIELD.focal)) * 0.6);
      if (d < bestD && p.z < s.cam.z - FIELD.near * 2) { bestD = d; best = p; }
    }
    return best;
  }

  const contentLeft = () => (narrow() ? 20 : parseFloat(getComputedStyle(root).getPropertyValue('--content-x')) || 400);

  // ---------- focus ----------
  function select(slug, { fromUser = false } = {}) {
    const tpl = bySlug.get(slug);
    if (!tpl) return;
    if (sliderMode) { slider.go(tpl.i); return; }
    if (intro) { initial = slug; return; }
    const p = nearestPlane(slug);
    if (!p) return;
    if (focus && focus.key !== p.key) unmark(focus.key);
    focus = { key: p.key, slug: p.slug, chunk: p.key.split(',').slice(0, 3).join(','), x: p.x, y: p.y, z: p.z };
    mode = 'flying';
    const vw = window.innerWidth, vh = window.innerHeight;
    const f = narrow()
      ? frame(p, vw, vh * 0.62, { left: 20, panel: 0, gap: 0, edge: 20, maxH: 0.8, zoom: zoom() })
      : frame(p, vw, vh, { left: contentLeft(), panel: 330, gap: 24, edge: 32, maxH: 0.7 });
    const n = nodeFor(p);
    sharpen(n, p.slug);
    n.classList.add('is-focus');
    hidePanel(true);
    fly(f.cam, {
      washTo: 1, turnTo: 1,
      done: () => { mode = 'focused'; settleAt(f.cam); showPanel(tpl, f.panel, narrow()); },
    });
    if (fromUser) onSelect(slug);
  }

  function unmark(key) { const n = nodes.get(key); if (n) n.classList.remove('is-focus'); }

  function release({ fromUser = false } = {}) {
    if (mode === 'idle' || !focus) return;
    hidePanel(false);
    const back = { x: s.cam.x, y: s.cam.y, z: s.cam.z + FIELD.focal };
    mode = 'flying';
    const was = focus.key;
    fly(back, {
      washTo: 0, turnTo: 0,
      done: () => { unmark(was); focus = null; mode = 'idle'; settleAt(back); },
    });
    if (fromUser) onRelease();
  }

  function showPanel(tpl, rect, isNarrow) {
    panel.querySelector('[data-panel-name]').textContent = tpl.name;
    panel.querySelector('[data-panel-line]').textContent = tpl.line;
    panel.querySelector('[data-panel-tags]').innerHTML = [tpl.tierLabel, tpl.pages].map((x) => `<li>${x.replace(/[&<>]/g, '')}</li>`).join('');
    panel.querySelector('[data-panel-open]').href = tpl.href;
    if (isNarrow) {
      Object.assign(panel.style, { left: '20px', right: '20px', top: 'auto', bottom: '20px', width: 'auto', height: 'auto' });
    } else {
      Object.assign(panel.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, right: 'auto', bottom: 'auto' });
    }
    panel.hidden = false;
    if (!reduced) panel.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 450, easing: 'cubic-bezier(.771,.029,.189,1.007)', fill: 'both' });
  }

  function hidePanel(instant) {
    if (panel.hidden) return;
    if (instant || reduced) { panel.hidden = true; return; }
    const a = panel.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 300, easing: 'cubic-bezier(.771,.029,.189,1.007)', fill: 'both' });
    a.onfinish = () => { if (mode !== 'focused') panel.hidden = true; };
  }

  // Keyboard: Tab through the 25 glides to each; Enter opens it.
  function glideTo(slug, { mark = true } = {}) {
    if (sliderMode || mode !== 'idle' || intro) return;
    const p = nearestPlane(slug);
    if (!p) return;
    for (const n of fieldEl.querySelectorAll('.is-pointed')) n.classList.remove('is-pointed');
    if (mark) nodeFor(p).classList.add('is-pointed');
    mode = 'flying';
    const to = { x: p.x, y: p.y, z: p.z + FIELD.focal * zoom() };
    fly(to, { dur: 900, ease: EASE_OUT, done: () => { mode = 'idle'; settleAt(to); } });
  }

  // ---------- input ----------
  const drag = { on: false, moved: false, x: 0, y: 0, axis: null, type: 'mouse' };
  const touches = new Map();
  let pinch = 0;

  function onWheel(e) {
    if (sliderMode) return;
    e.preventDefault();
    if (mode !== 'idle') return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    s.q += e.deltaY * unit * FIELD.scrollFactor;
    s.A.x += e.deltaX * unit * 0.35;
  }
  function onDown(e) {
    if (sliderMode || e.target.closest('[data-panel], a, button')) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
    Object.assign(drag, { on: true, moved: false, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, axis: null, type: e.pointerType });
    s.A.x = 0; s.A.y = 0;
    root.classList.add('is-grabbing');
  }
  function onMove(e) {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (mode === 'idle') s.q += (pinch - d) * FIELD.touchScrollFactor * 0.5;
      pinch = d; return;
    }
    if (!drag.on || mode !== 'idle') return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) {
      drag.moved = true;
      if (drag.type === 'touch') drag.axis = Math.abs(e.clientX - drag.sx) > Math.abs(e.clientY - drag.sy) ? 'pan' : 'depth';
    }
    if (drag.moved) {
      if (drag.axis === 'depth') s.q += -dy * FIELD.touchScrollFactor;
      else { s.A.x -= dx * FIELD.dragSpeed; s.A.y += dy * FIELD.dragSpeed; }
    }
    drag.x = e.clientX; drag.y = e.clientY;
  }
  function onUp(e) {
    touches.delete(e.pointerId);
    if (!drag.on) return;
    drag.on = false;
    root.classList.remove('is-grabbing');
    if (drag.moved) return;
    const card = e.target.closest && e.target.closest('.card');
    if (card && card.dataset.slug) select(card.dataset.slug, { fromUser: true });
    else if (mode !== 'idle') release({ fromUser: true });
  }
  function onKey(e) {
    if (e.key === 'Escape' && mode !== 'idle') { release({ fromUser: true }); }
  }
  function onIndexFocus(e) {
    const b = e.target.closest('[data-pick]');
    if (b && !sliderMode) glideTo(b.dataset.pick);
  }
  function onIndexClick(e) {
    const b = e.target.closest('[data-pick]');
    if (!b || sliderMode) return;   // the Slider answers its own clicks
    select(b.dataset.pick, { fromUser: true });
  }
  function onClose() { release({ fromUser: true }); }

  // The template nearest the middle of the field's view, so the Slider opens on what you were looking at.
  function centreSlug() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const cx = narrow() ? vw / 2 : (contentLeft() + vw) / 2, cy = vh / 2;
    let best = '', bestD = Infinity;
    for (const planes of chunks.values()) for (const p of planes) {
      const n = nodes.get(p.key);
      if (!p.pr || !n || n.style.visibility !== 'visible' || p.o < 0.3) continue;
      const d = Math.hypot(p.pr.x + p.pr.w / 2 - cx, p.pr.y + p.pr.h / 2 - cy) / Math.max(1, p.pr.w);
      if (d < bestD) { bestD = d; best = p.slug; }
    }
    return best;
  }

  // Field ⇄ Slider. The field rests (no frames) while the Slider shows; each opens on the other's template.
  function setSlider(on) {
    if (on === sliderMode) return on;
    if (on) {
      const from = (focus && focus.slug) || (fieldShown && centreSlug()) || initial || slugs[0];
      hidePanel(true);
      if (focus) { unmark(focus.key); focus = null; mode = 'idle'; wash = 0; turn = 0; flight = null; }
      cancelAnimationFrame(raf); raf = 0;
      sliderMode = true;
      root.classList.add('is-slider');
      slider = mountSlider(root, {
        reduced, start: Math.max(0, slugs.indexOf(from)), contentLeft,
        sharpen: (li) => { const img = li.querySelector('img'); if (img) sharpenImg(img, li.dataset.slug); },
      });
    } else {
      const at = slider.current;
      slider.destroy(); slider = null;
      sliderMode = false;
      root.classList.remove('is-slider');
      const first = !fieldShown;
      if (first) initial = '';      // the field's first flight in ends on no panel
      startField();
      last = performance.now();
      if (alive && !raf) raf = requestAnimationFrame(tick);
      if (at && !first) glideTo(at, { mark: false });
    }
    return on;
  }

  root.addEventListener('wheel', onWheel, { passive: false });
  root.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  index.addEventListener('focusin', onIndexFocus);
  index.addEventListener('click', onIndexClick);
  panel.querySelector('[data-close]').addEventListener('click', onClose);

  if (startSlider) setSlider(true);
  else {
    startField();
    ensureWindow();
    if (!intro && initial && !reduced) select(initial);
    raf = requestAnimationFrame(tick);
  }

  return {
    select: (slug) => select(slug),
    release: () => release(),
    setSlider,
    get slider() { return sliderMode; },
    get sliderState() { return slider && slider.state; },
    get state() { return { mode: sliderMode ? 'slider' : mode, focus: focus && focus.slug, focusKey: focus && focus.key, cam: { ...s.cam }, cards: [...nodes.values()].filter((n) => n.style.visibility === 'visible').length, cost: costStats() }; },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      if (slider) { slider.destroy(); slider = null; }
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      index.removeEventListener('focusin', onIndexFocus);
      index.removeEventListener('click', onIndexClick);
      for (const n of nodes.values()) n.remove();
      nodes.clear(); chunks.clear();
    },
  };
}
