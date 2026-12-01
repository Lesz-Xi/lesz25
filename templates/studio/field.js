// The Archive's field: pure geometry and physics, no DOM (tested in node).
// The gesture is Mubien's archive (mubien.com/archive), studied 2026-12-01 and measured in
// portfolio-redesign-inspirations/mubien.com-archive--2026-12-01-1702/motion-constants.json.
// Rebuilt, not copied: our own hashing, placement, projection and timing; none of their code or media.
// One change on purpose: every decay is scaled by elapsed time, so the glide feels the same at 60 and 120 Hz.

export const FIELD = Object.freeze({
  focal: 600,            // camera distance at which 1 world unit is 1 CSS px
  chunk: 3100,           // the world is cut into cubes this wide
  perChunk: 5,           // templates hung in each cube
  minH: 400, maxH: 750, maxHNarrow: 450,
  aspect: 1.6,           // the stills are 16:10
  fadeStart: 2400, fadeEnd: 3600,
  velocityLerp: 0.2, velocityDecay: 0.93,
  scrollFactor: 0.08, touchScrollFactor: 0.5, scrollAccumDecay: 0.76,
  dragSpeed: 1,
  driftAmount: 80, driftSensitivity: 3, driftLerp: 0.2,
  cameraLerp: 0.12, revealLerp: 0.18,
  near: 60,
});

// --- deterministic randomness: the same place always holds the same templates ---
export function hash3(x, y, z, seed = 0) {
  let h = 0x811c9dc5;
  for (const n of [x, y, z, seed]) {
    h ^= n | 0; h = Math.imul(h, 0x01000193);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  }
  return h >>> 0;
}

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(n, rand) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// The templates hung in one cube, the same for the same cube and seed (a visit's seed, so each visit is its own
// arrangement). Scattered, not piled: the cube is cut into eight cells and each template takes its own cell,
// somewhere in its middle 70 %. Neighbouring cubes draw from different fives: the templates are dealt into
// groups of five, and a cube's group is (x + 2y + 4z) mod the number of groups, so cubes that share a face
// never share a template (with 25 templates, five groups). One card a template on screen is chooseShown's job.
export function chunkPlanes(cx, cy, cz, count, { maxH = FIELD.maxH, seed = 0 } = {}) {
  const rand = rng(hash3(cx, cy, cz, seed));
  const per = Math.min(FIELD.perChunk, count);
  const groups = Math.max(1, Math.ceil(count / per));
  const deck = shuffled(count, rng(hash3(7919, -104729, 1299709, seed)));
  const g = (((cx + 2 * cy + 4 * cz + seed) % groups) + groups) % groups;
  const hand = Array.from({ length: per }, (_, k) => deck[(g * per + k) % count]);
  const order = shuffled(per, rand).map((k) => hand[k]);
  const cells = shuffled(8, rand);
  const half = FIELD.chunk / 2;
  const planes = [];
  for (let i = 0; i < per; i++) {
    const cell = cells[i];
    const at = (c, bit) => c * FIELD.chunk - half + (bit + 0.15 + 0.7 * rand()) * half;
    const h = FIELD.minH + rand() * (maxH - FIELD.minH);
    const x = at(cx, cell & 1), y = at(cy, (cell >> 1) & 1), z = at(cz, (cell >> 2) & 1);
    planes.push({ key: `${cx},${cy},${cz},${i}`, t: order[i], x, y, z, h, w: h * FIELD.aspect });
  }
  return planes;
}

// One card a template on screen. cands: the planes in view this frame, { key, t, weight } (weight: how much of
// the screen it holds). owners (Map t → key) carries the choice between frames: a shown card keeps its place while
// it stays in view; when it leaves, the most prominent other copy takes over. pinned (a key) always wins its
// template (the one in focus). Returns the keys allowed to show.
export function chooseShown(cands, owners, pinned = '') {
  const byT = new Map();
  for (const c of cands) { if (!byT.has(c.t)) byT.set(c.t, []); byT.get(c.t).push(c); }
  const shown = new Set();
  for (const [t, list] of byT) {
    let owner = owners.get(t);
    if (pinned && list.some((c) => c.key === pinned)) owner = pinned;
    else if (!list.some((c) => c.key === owner && c.weight > 0)) owner = list.reduce((a, b) => (b.weight > a.weight ? b : a)).key;
    owners.set(t, owner);
    shown.add(owner);
  }
  for (const t of [...owners.keys()]) if (!byT.has(t)) owners.delete(t);
  return shown;
}

// How far a plane can sit from its cube's centre on any axis: chunkPlanes keeps each to the middle 70 % of a half.
export const REACH = 0.85 * (FIELD.chunk / 2);

// The cubes that can hold anything the camera sees, as index ranges on each axis. A plane can be seen from
// FIELD.near to the far fade in front of the camera and, at that depth, anywhere across the view widened by the
// cull margin and half the largest card; cube k holds planes within REACH of k · chunk. So the ranges come from where
// planes really are (a cube's centre, not its corner) and from the view itself: a phone's zoomed-out field and a
// wide screen both see further to the side. A plane outside these ranges cannot be in view, and one inside is never
// left out, so cubes come and go only out of sight and nothing on screen pops in or out as the camera moves.
export function chunkBounds(cam, { vw = 1512, vh = 982, zoom = 1, margin = 80 } = {}) {
  const c = FIELD.chunk;
  const dMax = FIELD.focal + FIELD.fadeEnd;
  const k = dMax / (FIELD.focal * zoom);           // world units per screen pixel at the far fade
  const rx = (vw / 2 + margin) * k + (FIELD.maxH * FIELD.aspect) / 2;
  const ry = (vh / 2 + margin) * k + FIELD.maxH / 2;
  const span = (lo, hi) => [Math.ceil((lo - REACH) / c), Math.floor((hi + REACH) / c)];
  const [x0, x1] = span(cam.x - rx, cam.x + rx);
  const [y0, y1] = span(cam.y - ry, cam.y + ry);
  const [z0, z1] = span(cam.z - dMax, cam.z - FIELD.near);
  return { x0, x1, y0, y1, z0, z1 };
}

export function chunkWindow(cam, view) {
  const b = chunkBounds(cam, view);
  const keys = [];
  for (let x = b.x0; x <= b.x1; x++) for (let y = b.y0; y <= b.y1; y++)
    for (let z = b.z0; z <= b.z1; z++) keys.push([x, y, z]);
  return keys;
}

// --- the camera ---
const lerpK = (rate, k) => 1 - (1 - rate) ** k;

export function createState() {
  const v3 = () => ({ x: 0, y: 0, z: 0 });
  return { O: v3(), v: v3(), A: v3(), q: 0, drift: { x: 0, y: 0 }, cam: { x: 0, y: 0, z: FIELD.focal } };
}

// One tick. dt in seconds. `pointer` is the cursor's place, -0.5…0.5 each way; `idle` is false while a
// template is in focus (the camera is then flown, not pushed).
export function step(s, dt, { pointer = { x: 0, y: 0 }, idle = true } = {}, C = FIELD) {
  const k = Math.min(Math.max(dt, 0) * 60, 4);
  if (idle) s.A.z += s.q * k;
  const lv = lerpK(C.velocityLerp, k);
  const decay = C.velocityDecay ** k;
  for (const a of ['x', 'y', 'z']) {
    s.v[a] += (s.A[a] - s.v[a]) * lv;
    s.O[a] += s.v[a] * k;
    s.A[a] *= decay;
  }
  s.q *= C.scrollAccumDecay ** k;
  const ld = lerpK(C.driftLerp, k);
  const tx = idle ? pointer.x * C.driftSensitivity * C.driftAmount : 0;
  const ty = idle ? -pointer.y * C.driftSensitivity * C.driftAmount : 0;
  s.drift.x += (tx - s.drift.x) * ld;
  s.drift.y += (ty - s.drift.y) * ld;
  const lc = lerpK(C.cameraLerp, k);
  s.cam.x += (s.O.x + s.drift.x - s.cam.x) * lc;
  s.cam.y += (s.O.y + s.drift.y - s.cam.y) * lc;
  s.cam.z += (s.O.z + C.focal - s.cam.z) * lc;
  return s;
}

// Where a plane lands on the screen, or null when it is behind, too near, or out of view.
// zoom < 1 lets a small screen see as much of the field as a large one.
export function project(p, cam, vw, vh, margin = 80, zoom = 1) {
  const d = cam.z - p.z;
  if (d < FIELD.near) return null;
  const s = (zoom * FIELD.focal) / d;
  const w = p.w * s, h = p.h * s;
  const x = vw / 2 + (p.x - cam.x) * s - w / 2;
  const y = vh / 2 - (p.y - cam.y) * s - h / 2;
  if (x > vw + margin || y > vh + margin || x + w < -margin || y + h < -margin) return null;
  return { x, y, w, h, s, d };
}

// How present a plane is: full near the focal plane, gone past the far fade, and thinning as it
// passes the camera so nothing swallows the screen.
export function presence(p, cam) {
  const l = Math.abs(p.z - (cam.z - FIELD.focal));
  const u = l <= FIELD.fadeStart ? 1 : Math.max(0, 1 - (l - FIELD.fadeStart) / (FIELD.fadeEnd - FIELD.fadeStart));
  const d = cam.z - p.z;
  const near = Math.min(1, Math.max(0, (d - FIELD.near) / 220));
  return u * u * near;
}

// The camera that frames one template beside its panel: no taller than maxH of the window,
// card and panel centred together in the room right of the rail.
export function frame(p, vw, vh, { left = 400, panel = 330, gap = 24, edge = 32, maxH = 0.7, zoom = 1 } = {}) {
  const room = Math.max(200, vw - edge - left);
  const s = Math.min((maxH * vh) / p.h, (room - gap - panel) / p.w);
  const w = p.w * s, h = p.h * s;
  const groupLeft = left + Math.max(0, (room - (w + gap + panel)) / 2);
  const cx = groupLeft + w / 2;
  const cam = { x: p.x - (cx - vw / 2) / s, y: p.y, z: p.z + (zoom * FIELD.focal) / s };
  const card = { x: groupLeft, y: (vh - h) / 2, w, h };
  return { cam, card, panel: { x: groupLeft + w + gap, y: card.y, w: panel, h } };
}

// How a neighbour turns toward the template in focus, in degrees (yaw, pitch), held to ±limit.
export function turnToward(p, f, limit = 24) {
  const dx = f.x - p.x, dy = f.y - p.y, dz = Math.max(1, Math.abs(f.z - p.z) + 600);
  const clamp = (v) => Math.max(-limit, Math.min(limit, v));
  return { yaw: clamp((Math.atan2(dx, dz) * 180) / Math.PI), pitch: clamp((-Math.atan2(dy, dz) * 180) / Math.PI) };
}

// CSS-style cubic-bezier easing, solved by Newton then bisection.
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-6) return sy(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1; t = x;
    for (let i = 0; i < 30; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return sy(t);
  };
}

export const EASE_FLIGHT = bezier(0.771, 0.029, 0.189, 1.007);
export const EASE_OUT = bezier(0.19, 1, 0.22, 1);
