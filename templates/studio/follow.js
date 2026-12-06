// The word that trails the pointer (Chief, 2026-12-07): one small uppercase word that follows the pointer about 0.1 s
// behind, so it is seen to trail, while the pointer itself stays visible. It names what a click will do: VIEW over a
// photograph on the page, and PREVIOUS, NEXT or EXIT in the photograph preview (lightbox.js). One follower for both, so
// they move alike. The time constant was measured from the reference recording (Brinq Studio's lab page).
// A pointer only: on touch there is nothing to follow. Reduced motion: the word sits on the pointer.

export const TRAIL = Object.freeze({
  // Share of the way the word closes to the pointer each 60 Hz frame, scaled by elapsed time: τ ≈ 0.1 s.
  follow: 0.15,
});

// One follower for one element: moveTo() sets where it is going; it eases there on its own frames and stops when it
// has arrived. A first move (or a jump) places it at once, so a word never flies in from a corner.
export function createTrail(el, { reduced = false } = {}) {
  const at = { x: 0, y: 0 }, to = { x: 0, y: 0 };
  let raf = 0, last = 0, placed = false;
  const place = () => { el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, -50%)`; };
  function tick(now) {
    raf = 0;
    const k = Math.min(4, Math.max(0, (now - last) / (1000 / 60)));
    last = now;
    const f = reduced ? 1 : 1 - (1 - TRAIL.follow) ** k;
    at.x += (to.x - at.x) * f; at.y += (to.y - at.y) * f;
    place();
    if (Math.abs(to.x - at.x) > 0.3 || Math.abs(to.y - at.y) > 0.3) raf = requestAnimationFrame(tick);
  }
  return {
    moveTo(x, y, { jump = false } = {}) {
      to.x = x; to.y = y;
      if (jump || !placed) { at.x = x; at.y = y; placed = true; place(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    },
    forget() { placed = false; },   // the next move places it afresh
    destroy() { cancelAnimationFrame(raf); },
  };
}

// VIEW over a photograph on the page (Chief: "when I hover any image card … a description of 'VIEW' (same concept with
// our follow through cursor)"). It shows while the pointer is over one of `selector` inside root, and fades away off it.
export function mountViewWord(root, { word, selector, reduced = false }) {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const el = document.createElement('span');
  el.className = 'view-word';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = word;
  document.body.appendChild(el);
  const trail = createTrail(el, { reduced });
  let shown = false;
  const show = (on) => {
    if (on === shown) return;
    shown = on;
    el.classList.toggle('is-shown', on);
    if (!on) trail.forget();
  };
  function onMove(e) {
    if (e.pointerType === 'touch' || !fine.matches) return;
    const over = e.target.closest && e.target.closest(selector);
    if (!over || !root.contains(over)) { show(false); return; }
    trail.moveTo(e.clientX, e.clientY);
    show(true);
  }
  const onLeave = () => show(false);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  return {
    get shown() { return shown; },
    hide: onLeave,
    destroy() {
      trail.destroy();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      el.remove();
    },
  };
}
