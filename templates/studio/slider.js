// The Slider (Chief, 2026-12-05): the Archive's second way of looking. The Field is for wandering (endless, in
// depth, found by chance); the Slider is for looking at one template at a time, in order. One row of the 25 stills,
// flush edge to edge; the one in the middle stands larger, and only it carries words.
//
// Gesture after Cathy Dolle's slider (cathydolle.com), rebuilt in our own code: none of its code, sizes or assets.
// Our stills are all 16:10 website captures, so the middle stands out by size, not by a portrait crop.
//
// It replaces the Index and takes over everything the Index did: it is what reduced motion opens, the keyboard's and
// the screen reader's list (the same <ol>), and the place a template's line is read. Without JavaScript the list
// stays a plain grid.
//
// Rendering contract (as the Field's, DESIGN.md): per frame a still changes only its transform and visibility, which
// the compositor applies without repainting it. Its size and picture are written once; the words change by class.

export const SLIDER = Object.freeze({
  small: 0.56,     // a still away from the middle, as a share of the middle one
  gap: 0,          // flush, as the reference: the stills meet edge to edge
  omega: 11,       // the settle: a critically damped spring, about half a second
  flick: 0.16,     // s: how far a released drag carries, as velocity × this
  flickMax: 3,     // stills a flick may carry past where it was let go
  rubber: 0.35,    // past either end a drag moves this much of the pointer
  wheelRest: 140,  // ms of quiet after a trackpad scroll before the nearest still settles in the middle
  enter: 0.9,      // the row comes in from this far right when the Slider opens
});

const clampTo = (n) => (i) => Math.min(n - 1, Math.max(0, i));

// 1 in the middle, 0 a still or more away; flat at both ends, so the middle lingers and the edge arrives softly.
export function bell(d) {
  const a = Math.min(1, Math.abs(d));
  return 0.5 * (1 + Math.cos(Math.PI * a));
}
export const scaleAt = (d, small = SLIDER.small) => small + (1 - small) * bell(d);

// Where the middle still sits and how large it is: in the content area beside the rail on a wide screen, centred on
// a phone. Words take the room under it.
export function sliderGeometry({ vw, vh, contentLeft = 400, edge = 32 }) {
  if (vw <= 860) {
    const w = Math.round(Math.min(vw - 72, vh * 0.42 * 1.6));
    const h = Math.round(w / 1.6);
    const x = Math.round((vw - w) / 2);
    const y = Math.round(Math.max(96, vh * 0.42 - h / 2));
    return { narrow: true, x, y, w, h };
  }
  const avail = vw - contentLeft - edge;
  const h = Math.round(Math.min(vh * 0.54, (avail * 0.72) / 1.6));
  const w = Math.round(h * 1.6);
  const x = Math.round(contentLeft + (avail - w) / 2);
  const y = Math.round(Math.max(72, (vh - h - 120) / 2));
  return { narrow: false, x, y, w, h };
}

// The row at position p (a still's index, fractional while it moves): each still's offset from the middle and its
// scale. Widths follow p, the stills stay flush, and position p sits exactly at the middle, so everything moves
// continuously: S(p) runs from one still's centre to the next as p runs from k to k + 1.
export function stripLayout(p, n, { w, gap = SLIDER.gap, small = SLIDER.small }) {
  const width = (i) => w * scaleAt(i - p, small);
  const L = new Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) { L[i] = acc; acc += width(i) + gap; }
  const k = Math.min(n - 1, Math.max(0, Math.floor(p)));
  const f = p - k;
  const wk = width(k), wn = width(f >= 0 ? k + 1 : k - 1);
  const S = L[k] + wk / 2 + f * ((wk + wn) / 2 + gap);
  return Array.from({ length: n }, (_, i) => { const wi = width(i); return { dx: L[i] + wi / 2 - S, s: wi / w }; });
}

// One step of a critically damped spring toward target: keeps a flick's speed and never overshoots.
export function springStep(p, v, target, dt, omega = SLIDER.omega) {
  const a = -omega * omega * (p - target) - 2 * omega * v;
  const nv = v + a * dt;
  return [p + nv * dt, nv];
}

export function mountSlider(root, { reduced = false, start = 0, contentLeft = () => 400, sharpen = () => {}, onSettle = () => {} } = {}) {
  const list = root.querySelector('[data-index]');
  const items = [...list.querySelectorAll('.ix-item')];
  const frames = items.map((li) => li.querySelector('.frame'));
  const n = items.length;
  const clamp = clampTo(n);
  const written = items.map(() => ({}));
  const put = (i, prop, value) => { if (written[i][prop] !== value) { written[i][prop] = value; frames[i].style[prop] = value; } };

  let g = null;
  let target = clamp(start);
  let p = reduced ? target : target + SLIDER.enter;
  let v = 0, raf = 0, last = 0, current = -1, still = null, wheelTimer = 0, suppress = false, alive = true;
  let drag = null;   // { id, sx, x, moved, trail: [[t, p], …] over the last 100 ms }

  function measure() {
    g = sliderGeometry({ vw: window.innerWidth, vh: window.innerHeight, contentLeft: contentLeft() });
    for (const [k, val] of Object.entries({ x: g.x, y: g.y, w: g.w, h: g.h })) root.style.setProperty(`--sl-${k}`, `${val}px`);
    draw();
  }
  const step = () => (g.w * (1 + SLIDER.small)) / 2 + SLIDER.gap;   // px per still, near the middle

  function draw() {
    const vw = window.innerWidth;
    const row = stripLayout(p, n, { w: g.w });
    const mid = g.x + g.w / 2;
    for (let i = 0; i < n; i++) {
      const { dx, s } = row[i];
      const half = (g.w * s) / 2;
      const seen = mid + dx + half > -40 && mid + dx - half < vw + 40;
      if (!seen) { put(i, 'visibility', 'hidden'); continue; }
      put(i, 'transform', `translate3d(${dx.toFixed(1)}px,0,0) scale(${s.toFixed(4)})`);
      put(i, 'visibility', 'visible');
    }
    const c = clamp(Math.round(p));
    if (c !== current) {
      if (current >= 0) items[current].classList.remove('is-current');
      items[c].classList.add('is-current');
      current = c;
    }
    const isStill = !drag && target !== null && Math.abs(p - target) < 0.02;
    if (isStill !== still) { root.classList.toggle('is-still', isStill); still = isStill; }
  }

  function settled() {
    for (const i of [current - 1, current, current + 1]) if (i >= 0 && i < n) sharpen(items[i]);
    onSettle(items[current].dataset.slug);
  }

  function frame(now) {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let moving = !!drag;
    if (!drag && target !== null) {
      for (let t = dt; t > 1e-6; t -= 1 / 240) [p, v] = springStep(p, v, target, Math.min(t, 1 / 240));
      if (Math.abs(p - target) < 5e-4 && Math.abs(v) < 5e-3) { p = target; v = 0; draw(); settled(); return; }
      moving = true;
    }
    draw();
    if (moving) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // Bring still i to the middle. Under reduced motion it is there at once.
  function go(i, { instant = false } = {}) {
    clearTimeout(wheelTimer);
    target = clamp(i);
    if (reduced || instant) { p = target; v = 0; draw(); settled(); return; }
    wake();
  }

  // ---------- input ----------
  function onDown(e) {
    suppress = false;
    if (e.button !== 0 || e.target.closest('a, .ix-words')) return;
    drag = { id: e.pointerId, sx: e.clientX, x: e.clientX, moved: false, trail: [] };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.sx) < 6) return;
      drag.moved = true;
      target = null;
      clearTimeout(wheelTimer);
      root.classList.add('is-grabbing');
      try { root.setPointerCapture(drag.id); } catch {}
    }
    let dp = -(e.clientX - drag.x) / step();
    if (p < 0 || p > n - 1) dp *= SLIDER.rubber;
    p += dp;
    drag.x = e.clientX;
    const now = performance.now();
    drag.trail.push([now, p]);
    while (drag.trail.length > 2 && now - drag.trail[0][0] > 100) drag.trail.shift();
    wake();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    root.classList.remove('is-grabbing');
    if (!d.moved) return;          // a click: onClick decides
    suppress = true;               // the click that ends a drag is not a pick
    if (reduced) { go(Math.round(p)); return; }
    // Velocity over the last 100 ms of the drag, not between two events (two can share a timestamp); none if the
    // pointer rested before letting go.
    const now = performance.now(), t = d.trail;
    const [t0, p0] = t[0] || [now, p], [t1] = t[t.length - 1] || [now];
    const vel = t.length > 1 && now - t1 < 90 && t1 - t0 >= 16 ? (p - p0) / ((t1 - t0) / 1000) : 0;
    const carry = Math.max(-SLIDER.flickMax, Math.min(SLIDER.flickMax, vel * SLIDER.flick));
    v = vel;
    target = clamp(Math.round(p + carry));
    wake();
  }
  function onClick(e) {
    if (suppress) { suppress = false; e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest('.ix-pick');
    if (!b) return;
    const i = items.indexOf(b.closest('.ix-item'));
    if (i < 0) return;
    if (i === target) items[i].querySelector('.action').click();   // the middle one opens
    else go(i);
  }
  // Tab reaches each still in turn and brings it to the middle (a pointer's focus is the click's business).
  function onFocus(e) {
    if (drag) return;
    const b = e.target.closest('.ix-pick');
    if (b) go(items.indexOf(b.closest('.ix-item')));
  }
  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    const base = target ?? Math.round(p);
    const to = { ArrowRight: base + 1, ArrowLeft: base - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = clamp(to);
    if (list.contains(document.activeElement)) items[i].querySelector('.ix-pick').focus({ preventScroll: true });
    go(i);
  }
  function onWheel(e) {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    const dX = e.deltaX * unit, dY = e.deltaY * unit;
    const d = Math.abs(dX) > Math.abs(dY) ? dX : dY;
    if (!d || drag) return;
    // A mouse wheel's notch moves one still; a trackpad moves the row with the fingers, then settles.
    const notch = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    if (notch) { go((target ?? Math.round(p)) + Math.sign(d)); return; }
    target = null; v = 0;
    p = Math.min(n - 1 + SLIDER.rubber, Math.max(-SLIDER.rubber, p + d / step()));
    draw();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => go(Math.round(p)), SLIDER.wheelRest);
  }

  const noNativeDrag = (e) => e.preventDefault();   // a picture's own drag would cancel the pointer mid-gesture
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('dragstart', noNativeDrag);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  root.addEventListener('click', onClick, true);
  list.addEventListener('focusin', onFocus);
  window.addEventListener('keydown', onKey);
  root.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', measure);

  measure();
  if (!reduced) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.19,1,.22,1)' });
  go(target);

  return {
    go: (i, o) => go(i, o),
    get current() { return items[current] ? items[current].dataset.slug : ''; },
    get state() { return { p, target, current: items[current] && items[current].dataset.slug, still: !!still, dragging: !!drag }; },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(wheelTimer);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('dragstart', noNativeDrag);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      root.removeEventListener('click', onClick, true);
      list.removeEventListener('focusin', onFocus);
      window.removeEventListener('keydown', onKey);
      root.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', measure);
      for (const f of frames) { f.style.transform = ''; f.style.visibility = ''; }
      for (const li of items) li.classList.remove('is-current');
      root.classList.remove('is-still', 'is-grabbing');
      for (const k of ['x', 'y', 'w', 'h']) root.style.removeProperty(`--sl-${k}`);
    },
  };
}
