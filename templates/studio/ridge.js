// Photography's ridge: one tick an album at the right edge. The album nearest the middle of the window
// is the long tick; hovering or focusing a tick names its album; a click brings it to the middle.
// After the Saint-Louvent print index's tick rail (reference only), rebuilt here.

export function mountRidge(root, { reduced = false } = {}) {
  const ridge = root.querySelector('[data-ridge]');
  if (!ridge) return { destroy() {} };
  const cards = new Map([...root.querySelectorAll('[data-album]')].map((el) => [el.dataset.album, el]));
  const ticks = [...ridge.querySelectorAll('[data-ridge-to]')];
  const mark = (id) => {
    for (const t of ticks) {
      if (t.dataset.ridgeTo === id) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    }
  };
  const onClick = (e) => {
    const t = e.target.closest('[data-ridge-to]');
    const card = t && cards.get(t.dataset.ridgeTo);
    if (!card) return;
    card.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    mark(t.dataset.ridgeTo);
  };
  ridge.addEventListener('click', onClick);
  // The album whose card crosses the middle band of the window is the current one.
  const watch = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) mark(en.target.dataset.album);
  }, { rootMargin: '-45% 0px -45% 0px' });
  for (const card of cards.values()) watch.observe(card);
  mark(ticks[0] && ticks[0].dataset.ridgeTo);
  return {
    destroy() { watch.disconnect(); ridge.removeEventListener('click', onClick); },
  };
}
