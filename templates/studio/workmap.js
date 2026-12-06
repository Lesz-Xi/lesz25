// Selected work's map: every project's pictures as small thumbnails, one row a project, at the right of
// the window; a frame boxes the ones in view and follows the scroll. A click on a thumbnail brings its
// picture into view. The map repeats what the rail's project list already reaches, so it is hidden from
// assistive technology. Gesture after Cathy Dolle's project pages (reference only); no readout.

// The box (in map coordinates) around the thumbnails whose pictures are in view, or null.
export function frameBox(rects, pad = 3) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left)) - pad;
  const top = Math.min(...rects.map((r) => r.top)) - pad;
  const right = Math.max(...rects.map((r) => r.left + r.width)) + pad;
  const bottom = Math.max(...rects.map((r) => r.top + r.height)) + pad;
  return { left, top, width: right - left, height: bottom - top };
}

export function mountWorkMap(section, { reduced = false, scrollTo = null } = {}) {
  const map = section.querySelector('[data-work-map]');
  if (!map) return { destroy() {} };
  const entries = [];
  for (const d of section.querySelectorAll('.dossier')) {
    const plates = [...d.querySelectorAll('.plate')];
    if (!plates.length) continue;
    const row = document.createElement('div');
    row.className = 'map-row';
    for (const plate of plates) {
      const t = document.createElement('div');
      t.className = `map-thumb is-${plate.dataset.kind}`;
      t.style.backgroundImage = `url("${plate.dataset.thumb}")`;
      t.addEventListener('click', () => (scrollTo ? scrollTo(plate) : plate.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })));
      row.appendChild(t);
      entries.push({ plate, thumb: t });
    }
    map.appendChild(row);
  }
  const frame = document.createElement('div');
  frame.className = 'map-frame';
  map.appendChild(frame);

  let raf = 0;
  function update() {
    raf = 0;
    const vh = window.innerHeight;
    const origin = map.getBoundingClientRect();
    const seen = entries.filter(({ plate }) => { const b = plate.getBoundingClientRect(); return b.bottom > vh * 0.1 && b.top < vh * 0.9; })
      .map(({ thumb }) => { const b = thumb.getBoundingClientRect(); return { left: b.left - origin.left, top: b.top - origin.top, width: b.width, height: b.height }; });
    const box = frameBox(seen);
    frame.style.opacity = box ? '1' : '0';
    if (box) Object.assign(frame.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      map.textContent = '';
    },
  };
}
