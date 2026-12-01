// Studio's routes and the light each one stands in (DIRECTION.md).
// Day: what is seen. Night: what is reasoned and built. Hinge: both, half and half.

export const PAGES = Object.freeze(['archive', 'photography', 'work', 'research', 'notes', 'purpose', 'about']);

const LIGHT = Object.freeze({
  home: 'hinge', about: 'hinge',
  archive: 'day', photography: 'day',
  work: 'night', research: 'night', notes: 'night', purpose: 'night',
});

export const lightOf = (page) => LIGHT[page] || 'hinge';

// '#archive/kasumi' → { page: 'archive', item: 'kasumi' }; anything unknown is home.
export function parseRoute(hash = '') {
  const clean = String(hash).replace(/^#\/?/, '').trim();
  const [page = '', item = ''] = clean.split('/');
  if (!PAGES.includes(page)) return { page: 'home', item: '' };
  let decoded = '';
  try { decoded = decodeURIComponent(item || ''); } catch { decoded = ''; } // a malformed link opens the page itself
  return { page, item: decoded };
}

export const hrefOf = (page, item = '') =>
  (page === 'home' ? '#/' : `#${page}${item ? `/${encodeURIComponent(item)}` : ''}`);
