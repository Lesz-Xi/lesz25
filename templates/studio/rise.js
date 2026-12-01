// Photography's rise: tied to scrolling only, nothing plays by itself.
// In each staggered pair the second card rises a little faster than the first (1.15×), so the pair
// slides past and settles at the middle of the window; each picture drifts inside its frame, and each
// caption inks in once as it arrives. Gesture after the Saint-Louvent print index (reference only).

export const RISE = Object.freeze({ lead: 0, offset: 0.15, drift: 5.5, scale: 1.12, ink: 0.1 });

// How far a card moves (px) for its distance from the middle of the window (dy, px): pulled up as it
// passes the middle, at rest there, held within a third of the window.
export function riseOffset(dy, vh, factor) {
  const limit = vh / 3;
  return Math.max(-limit, Math.min(limit, dy * factor));
}

// Where the picture sits inside its frame, in %: −drift at the bottom of the window, +drift at the top.
export function driftOffset(dy, vh, h, drift = RISE.drift) {
  const span = vh / 2 + h / 2;
  return Math.max(-1, Math.min(1, -dy / span)) * drift + 0; // + 0 turns −0 into 0
}

export function mountRise(root, { reduced = false, narrow = () => window.innerWidth <= 860 } = {}) {
  // Measured from the pair (never transformed) plus the card's layout offset, so a card's own movement
  // never feeds back into where it is measured.
  const cards = [...root.querySelectorAll('.pair')].flatMap((pair) =>
    [...pair.querySelectorAll('.pcard')].map((el, k) => ({ pair, el, k, img: el.querySelector('[data-drift]'), caps: el.querySelectorAll('.cap-t, .cap-l') })));
  if (reduced) return { destroy() {} };
  root.classList.add('is-rising');
  // Captions start faint (CSS) and ink in once, as they arrive.
  const inkObserver = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { inkObserver.unobserve(en.target); en.target.classList.add('is-inked'); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const c of cards) for (const cap of c.caps) inkObserver.observe(cap);
  let raf = 0;
  function frame() {
    raf = 0;
    const vh = window.innerHeight;
    const factor = narrow() ? RISE.offset / 2 : RISE.offset;
    const pairTop = new Map();
    for (const c of cards) {
      if (!pairTop.has(c.pair)) pairTop.set(c.pair, c.pair.getBoundingClientRect().top);
      const top = pairTop.get(c.pair) + c.el.offsetTop, h = c.el.offsetHeight;
      if (top + h < -vh / 2 || top > vh * 1.5) continue;
      const dy = (top + h / 2) - vh / 2;
      const y = c.k === 1 ? riseOffset(dy, vh, factor) : 0;
      c.el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      if (c.img) c.img.style.transform = `translate3d(0, ${driftOffset(dy, vh, h).toFixed(2)}%, 0) scale(${RISE.scale})`;
    }
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  frame();
  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      inkObserver.disconnect();
      root.classList.remove('is-rising');
    },
  };
}
