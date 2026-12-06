// The photograph preview (Chief, 2026-12-07): in an album, a click opens the photograph alone, over the page, and the
// pointer carries one word that says what a click will do: PREVIOUS over its left half, NEXT over its right half,
// EXIT anywhere outside it (Chief: "it's not 'CLOSE' it's 'EXIT'"). The word trails the pointer (follow.js), as VIEW
// does on the page. Exit returns the page to the photograph last looked at, not the one first opened.
// Gesture after Brinq Studio's lab page (paul-dalton.vercel.app/lab/lab-floral-shift), rebuilt in our own code: none of
// its code, sizes or assets.
//
// Each region is a real button (Previous, Next, Close), so the keyboard and a screen reader have the same three acts;
// arrows and Escape work too. On a touch screen there is no pointer to follow: the halves are tapped, and Exit shows
// as a plain label in the corner. Reduced motion: the word sits on the pointer, and pictures change at once.

import { TRAIL, createTrail } from './follow.js';

export const LIGHTBOX = Object.freeze({
  follow: TRAIL.follow,   // the shared trail (follow.js): about 0.1 s behind a pointer that stays visible
  settle: 500,    // ms: at most this long, on exit, for the photographs above the current one to take their size
  open: 420,      // ms: the veil and the photograph come in
  close: 260,     // ms: out faster than in
  swap: 380,      // ms: the next photograph comes in
  shift: 14,      // px: it arrives from the side it was asked for
});
const EASE = 'cubic-bezier(.19,1,.22,1)';

// Which act a point asks for, given the photograph's box: its left half, its right half, or outside it.
export function regionAt(x, y, box) {
  if (!box || x < box.left || x > box.right || y < box.top || y > box.bottom) return 'close';
  return x < box.left + box.width / 2 ? 'prev' : 'next';
}
// The next index, wrapping round the album.
export const step = (i, d, n) => ((i + d) % n + n) % n;

export function mountLightbox(root, { title = '', words, reduced = false, scroll = null }) {
  const frames = [...root.querySelectorAll('[data-open]')];
  if (!frames.length) return { destroy() {} };
  const sources = frames.map((b) => { const img = b.querySelector('img'); return { src: img.currentSrc || img.src, alt: img.alt }; });
  const n = sources.length;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', title);
  box.tabIndex = -1;
  box.innerHTML = `<div class="lb-veil"></div>
    <button class="lb-close" type="button" data-act="close" aria-label="${words.exit}"></button>
    <div class="lb-stage"><img class="lb-img" alt="" decoding="async"></div>
    <button class="lb-zone" type="button" data-act="prev" aria-label="${words.previous}"></button>
    <button class="lb-zone" type="button" data-act="next" aria-label="${words.next}"></button>
    <span class="lb-word" aria-hidden="true"></span>
    <p class="sr-only" aria-live="polite" data-lb-count></p>`;
  document.body.appendChild(box);
  const img = box.querySelector('.lb-img');
  const word = box.querySelector('.lb-word');
  const [prevZone, nextZone] = box.querySelectorAll('.lb-zone');
  const count = box.querySelector('[data-lb-count]');
  const label = { prev: words.previous, next: words.next, close: words.exit };

  let index = 0, open = false, region = '';
  let seen = false;   // the pointer has been seen since opening: until then the word waits, out of sight
  const trail = createTrail(word, { reduced });

  // ---------- the word that follows ----------
  function setRegion(r) {
    if (r === region) return;
    region = r;
    word.textContent = label[r];
    word.dataset.region = r;
  }
  function onMove(e) {
    if (!open || e.pointerType === 'touch') return;
    if (!seen) { seen = true; box.classList.add('is-pointing'); }
    trail.moveTo(e.clientX, e.clientY);
    setRegion(regionAt(e.clientX, e.clientY, img.getBoundingClientRect()));
  }
  // Keyboard focus on a region shows its word at the region's centre.
  function onFocus(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !b.matches(':focus-visible')) return;
    const r = (b.dataset.act === 'close' ? img : b).getBoundingClientRect();
    seen = true;
    box.classList.add('is-pointing');
    trail.moveTo(b.dataset.act === 'close' ? r.right + 48 : r.left + r.width / 2, b.dataset.act === 'close' ? r.top + 12 : r.top + r.height / 2);
    setRegion(b.dataset.act);
  }

  // ---------- the halves sit exactly over the photograph ----------
  function fit() {
    const r = img.getBoundingClientRect();
    if (!r.width) return;
    const half = r.width / 2;
    Object.assign(prevZone.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${half}px`, height: `${r.height}px` });
    Object.assign(nextZone.style, { left: `${r.left + half}px`, top: `${r.top}px`, width: `${half}px`, height: `${r.height}px` });
  }

  function show(i, dir = 0) {
    index = i;
    const s = sources[i];
    const pre = new Image();
    pre.decoding = 'async';
    pre.src = s.src;
    const go = () => {
      img.src = s.src; img.alt = s.alt;
      fit();
      count.textContent = `${i + 1} / ${n}`;
      if (dir && !reduced) img.animate([{ opacity: 0, transform: `translateX(${dir * LIGHTBOX.shift}px)` }, { opacity: 1, transform: 'none' }], { duration: LIGHTBOX.swap, easing: EASE });
      for (const d of [-1, 1]) { const p = new Image(); p.src = sources[step(i, d, n)].src; }   // the neighbours, ready
    };
    pre.decode().then(go, go);
  }

  function openAt(i) {
    if (open) return;
    open = true; seen = false; region = '';
    trail.forget();
    box.classList.remove('is-pointing');
    // While the photographs are looked at, the album loads in full beneath, so exit can find any of them in place.
    for (const f of frames) { const im = f.querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; }
    box.hidden = false;
    document.documentElement.classList.add('is-previewing');
    if (scroll) scroll.stop();
    if (!fine.matches) setRegion('close');   // touch: Exit stays in the corner
    show(i);
    box.focus({ preventScroll: true });
    if (!reduced) {
      box.querySelector('.lb-veil').animate([{ opacity: 0 }, { opacity: 1 }], { duration: LIGHTBOX.open, easing: EASE });
      box.querySelector('.lb-stage').animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: LIGHTBOX.open, easing: EASE });
    }
  }
  // Exit: under the veil, the page comes to the photograph last looked at (its place known once the photographs above it
  // have their size), then the veil lifts onto it, and focus lands on it (Chief: "make sure it goes to the actual state
  // of the current image I preview when I exit").
  async function close() {
    if (!open) return;
    open = false;
    const here = frames[index];
    const above = frames.slice(0, index + 1).map((f) => f.querySelector('img')).filter((im) => im && !im.complete);
    if (above.length) await Promise.race([Promise.all(above.map((im) => im.decode().catch(() => {}))), new Promise((r) => setTimeout(r, LIGHTBOX.settle))]);
    document.documentElement.classList.remove('is-previewing');
    if (scroll) { scroll.start(); scroll.toElement(here, { block: 'center', immediate: true }); } else here.scrollIntoView({ block: 'center' });
    const done = () => {
      box.hidden = true;
      if (here.isConnected) here.focus({ preventScroll: true });
    };
    if (reduced) { done(); return; }
    const a = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LIGHTBOX.close, easing: 'cubic-bezier(0,0,.2,1)' });
    a.onfinish = done;
  }
  const go = (d) => show(step(index, d, n), d);

  // ---------- input ----------
  function onOpen(e) {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    e.preventDefault();
    openAt(Number(b.dataset.open));
  }
  function onAct(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') close(); else go(act === 'next' ? 1 : -1);
  }
  function onKey(e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); return; }
    if (e.key === 'Tab') {   // keep focus inside the preview
      const stops = [prevZone, nextZone, box.querySelector('.lb-close')];
      const i = stops.indexOf(document.activeElement);
      e.preventDefault();
      stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  }
  function onLeave() { box.classList.remove('is-pointing'); seen = false; }

  root.addEventListener('click', onOpen);
  box.addEventListener('click', onAct);
  box.addEventListener('pointermove', onMove);
  box.addEventListener('pointerleave', onLeave);
  box.addEventListener('focusin', onFocus);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit);
  img.addEventListener('load', fit);
  box.classList.toggle('is-fine', fine.matches);

  return {
    open: (i) => openAt(i),
    close,
    get state() { return { open, index, region, word: word.textContent }; },
    destroy() {
      trail.destroy();
      root.removeEventListener('click', onOpen);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', fit);
      if (open) { document.documentElement.classList.remove('is-previewing'); if (scroll) scroll.start(); }
      box.remove();
    },
  };
}
