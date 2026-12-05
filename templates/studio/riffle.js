// Riffle — the Lab's `core-riffle` (xi-demos-core-labels.js), rebuilt for Studio's labels.
// Credit: XI reconstruction after Details.so Vault · Button 03 (gesture only; none of its code).
// Contract: letter i: 4 + (i mod 3) turns, each 0.045 s, from i × 0.03 s; shows letters[(i + 2t + 1) mod n];
// lands on itself. Left to right, in the pigment while it runs and in ink once landed; every letter keeps
// its place, so the word never moves. Hover and keyboard focus look the same; a touch press plays it.
// Reduced motion: nothing riffles. Screen readers keep reading the word itself, never the letters.

export const RIFFLE = Object.freeze({ step: 45, stagger: 30, base: 4, spread: 3 });
export const RIFFLE_HOSTS = '.brand, .rail-link, .action, .chain-next, .aside-list a';

// Every change a word goes through, in time order: { i, at (ms), char, running }. Spaces never turn.
export function riffleSchedule(word) {
  const chars = Array.from(word);
  const letters = chars.filter((c) => c.trim());
  const events = [];
  if (!letters.length) return events;
  chars.forEach((c, i) => {
    if (!c.trim()) return;
    const turns = RIFFLE.base + (i % RIFFLE.spread);
    for (let t = 0; t <= turns; t++) {
      const landed = t === turns;
      events.push({ i, at: i * RIFFLE.stagger + t * RIFFLE.step, char: landed ? c : letters[(i + t * 2 + 1) % letters.length], running: !landed });
    }
  });
  return events.sort((a, b) => a.at - b.at || a.i - b.i);
}

// Split a host's label (its .w, else the host) into one span a letter, keeping the word for assistive tech.
// Idempotent: a label is split once.
function prepare(host) {
  const label = host.querySelector('.w') || host;
  if (label.__riffle) return label.__riffle;
  const word = label.textContent;
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = word;
  const shown = document.createElement('span');
  shown.className = 'rf';
  shown.setAttribute('aria-hidden', 'true');
  const cs = Array.from(word).map((c) => {
    const s = document.createElement('span');
    s.className = 'rf-c';
    s.textContent = c === ' ' ? ' ' : c;
    shown.appendChild(s);
    return s;
  });
  label.textContent = '';
  label.append(sr, shown);
  label.__riffle = { word: Array.from(word), cs, timers: [] };
  return label.__riffle;
}

function play(host) {
  const r = prepare(host);
  r.timers.forEach(clearTimeout);
  r.timers = [];
  // Hold every letter at its resting width while the word runs; let go once it has landed.
  r.cs.forEach((c, i) => { c.textContent = r.word[i] === ' ' ? ' ' : r.word[i]; c.classList.remove('is-running'); c.style.width = ''; });
  r.cs.forEach((c) => { c.style.width = `${c.getBoundingClientRect().width}px`; });
  const events = riffleSchedule(r.word.join(''));
  const end = events.length ? events[events.length - 1].at : 0;
  for (const ev of events) {
    r.timers.push(setTimeout(() => {
      const c = r.cs[ev.i];
      c.textContent = ev.char;
      c.classList.toggle('is-running', ev.running);
    }, ev.at));
  }
  r.timers.push(setTimeout(() => r.cs.forEach((c) => { c.style.width = ''; }), end + 20));
}

// Change a label's word (e.g. Slider ↔ Field) and split it again.
export function relabel(host, word, { reduced = () => false } = {}) {
  const label = host.querySelector('.w') || host;
  if (label.__riffle) { label.__riffle.timers.forEach(clearTimeout); label.__riffle = null; }
  label.textContent = word;
  if (!reduced()) prepare(host);
}

// Split every label under root at rest, as the Lab does, so the first play never shifts a word
// (splitting a word into letters loses its kerning, about a pixel). Skipped under reduced motion.
export function prepareRiffle(root, { reduced = () => false } = {}) {
  if (reduced() || !root) return;
  for (const host of root.querySelectorAll(RIFFLE_HOSTS)) prepare(host);
}

export function armRiffle(root = document, { reduced = () => false } = {}) {
  const hostOf = (el) => (el && el.closest ? el.closest(RIFFLE_HOSTS) : null);
  const onOver = (e) => {
    const host = hostOf(e.target);
    if (!host || reduced() || (e.relatedTarget && host.contains(e.relatedTarget))) return;
    play(host);
  };
  const onFocus = (e) => {
    const host = hostOf(e.target);
    if (host && !reduced() && host.matches(':focus-visible')) play(host);
  };
  const onDown = (e) => {
    const host = hostOf(e.target);
    if (host && !reduced() && e.pointerType !== 'mouse') play(host);
  };
  root.addEventListener('pointerover', onOver);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('pointerdown', onDown);
  return () => {
    root.removeEventListener('pointerover', onOver);
    root.removeEventListener('focusin', onFocus);
    root.removeEventListener('pointerdown', onDown);
  };
}
