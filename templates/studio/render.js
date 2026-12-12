// Studio's markup as strings: used live by main.js and, in English, by scripts/studio-sync.mjs
// for the page that stands without JavaScript. Every value is escaped; nothing here touches the DOM.
import { PAGES, hrefOf } from './routes.js';
import { EMAIL, FEATURED_ALBUM, FEATURED_PAPER, still, workStill } from './content.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ext = 'target="_blank" rel="noopener noreferrer"';
export const ARROW = '<svg class="arrow" width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8 L8 2 M3.5 2 H8 V6.5"/></svg>';
// The theme's mark (Chief, 2026-12-13, option A of three): a pulse line whose one beat is a mountain, a high peak, a
// saddle, a lower peak, with the dot he chose before as its sun. Light: the sun stands over the lower peak. Dark: it
// sets behind the ridge (clipped at the line). Drawn for this site.
const RIDGE = '<svg class="theme-ridge" viewBox="0 0 24 16" width="21" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><defs><clipPath id="studio-ridge-sky"><rect x="0" y="-6" width="24" height="17.2"/></clipPath></defs><g clip-path="url(#studio-ridge-sky)"><g class="ridge-sun-path"><circle class="ridge-sun" cx="17" cy="3" r="2" fill="currentColor" stroke="none"/></g></g><path d="M1 12H5L9.5 4.5 12.5 9 14.5 7 17.5 12H23"/></svg>';
const bracket = (label) => `<span aria-hidden="true">(&nbsp;</span><span class="w">${esc(label)}</span><span aria-hidden="true">&nbsp;)</span>`;

// ---------- the rail ----------
export function renderRail(c, page = 'home') {
  const items = PAGES.map((p) => `<li><a class="rail-link" href="${hrefOf(p)}" data-page="${p}"${p === page ? ' aria-current="page"' : ''}>${bracket(c.words.nav[p])}</a></li>`).join('');
  return `<a class="brand" href="#/"><span class="w">${esc(c.words.name)}</span></a>
    <button class="rail-menu" type="button" aria-expanded="false" aria-controls="rail-list">${bracket(c.words.menu)}</button>
    <button class="theme-toggle" type="button" data-theme-toggle aria-label="${esc(c.words.theme.toDarkAria)}">${RIDGE}</button>
    <nav class="rail-nav" aria-label="${esc(c.words.name)}"><ul id="rail-list">${items}</ul></nav>
    <div class="rail-aside" data-rail-aside></div>
    <a class="rail-foot" href="${esc(EMAIL.url)}">${esc(EMAIL.label)}</a>`;
}

export function renderRailAside(c, page, item = '') {
  if (page === 'archive') {
    // The Field ⇄ Slider toggle only: it names the other way of looking (the Slider replaced the Index, Chief,
    // 2026-12-05). The caption ("Twenty-five templates, made for Odysxi.") was cut at Chief's request, 2026-12-01.
    return `<button class="rail-link aside-toggle" type="button" data-archive-mode aria-pressed="false">${bracket(c.words.slider)}</button>`;
  }
  if (page === 'work') {
    return `<ul class="aside-list">${c.work.map((w) => `<li><a href="${hrefOf('work', w.id)}" data-work="${esc(w.id)}"${w.id === item ? ' aria-current="true"' : ''}>${esc(w.name)}</a></li>`).join('')}</ul>`;
  }
  return '';
}

// ---------- threads: where one piece meets another (threads.js) ----------
// The far end's register, then its name: the same voice as "( Next ) Relics", so a thread reads as a way on.
function threads(c, key) {
  const list = c.threads[key] || [];
  if (!list.length) return '';
  return `<ul class="threads">${list.map((t) => `<li><a class="chain-next thread" href="${esc(t.href)}"><span class="kind">${esc(t.kind)}</span> <span class="w"${t.lang ? ` lang="${t.lang}"` : ''}>${esc(t.name)}</span></a></li>`).join('')}</ul>`;
}

// ---------- pages ----------
function paper(p, c) {
  const link = p.url ? `<a class="action" href="${esc(p.url)}" ${ext}>${bracket(c.words.read)}${ARROW}</a>` : '';
  return `<article class="paper"><p class="kind">${esc(p.kind)}</p><h2 class="paper-title">${esc(p.name)}</h2><p class="line">${esc(p.line)}</p>${link}</article>`;
}

export function renderHome(c) {
  const album = c.albums.find((a) => a.id === FEATURED_ALBUM) || c.albums[0];
  const featured = c.papers.find((p) => p.name === FEATURED_PAPER) || c.papers[0];
  return `<section class="hinge" aria-labelledby="home-h">
    <h1 id="home-h" class="sr-only">${esc(c.words.name)}</h1>
    <div class="half half-day">
      <p class="statement">${esc(c.words.homeDay)}</p>
      <a class="specimen" href="${hrefOf('photography', album.id)}">
        <span class="frame"><img src="${esc(album.cover)}" alt="" width="1600" height="1200" decoding="async"></span>
        <span class="cap-t">${esc(album.title)}</span><span class="cap-l">${esc(album.place)}</span>
      </a>
    </div>
    <div class="half half-night">
      <p class="statement">${esc(c.words.homeNight)}</p>
      ${paper(featured, c)}
    </div>
  </section>`;
}

export function renderArchive(c) {
  // One list serves three ways of looking: the Field's keyboard and screen-reader list, the Slider's row, and
  // without JavaScript a plain grid. The words sit apart from the still so the Slider can show them under the middle.
  const items = c.templates.map((t, i) => `<li class="ix-item" data-slug="${esc(t.slug)}" style="--i:${i}">
      <button class="ix-pick" type="button" data-pick="${esc(t.slug)}" aria-labelledby="ix-name-${esc(t.slug)}" aria-describedby="ix-line-${esc(t.slug)}">
        <span class="frame"><img src="${still(t.slug)}" alt="" width="720" height="450" loading="lazy" decoding="async"></span>
      </button>
      <div class="ix-words">
        <p class="cap-t" id="ix-name-${esc(t.slug)}">${esc(t.name)}</p>
        <p class="cap-l" id="ix-line-${esc(t.slug)}">${esc(t.line)}</p>
        <a class="action" href="${esc(t.href)}" ${ext}>${bracket(c.words.openTemplate)}${ARROW}</a>
      </div>
    </li>`).join('');
  return `<section class="archive" aria-labelledby="archive-h">
    <h1 id="archive-h" class="sr-only">${esc(c.words.nav.archive)}</h1>
    <div class="field" data-field aria-hidden="true"></div>
    <ol class="ix" data-index>${items}</ol>
    <aside class="panel" data-panel hidden aria-live="polite">
      <div class="panel-top"><h2 class="panel-name" data-panel-name></h2><button class="rail-link panel-close" type="button" data-close>${bracket(c.words.close)}</button></div>
      <p class="panel-line" data-panel-line></p>
      <div class="panel-foot">
        <ul class="tags" data-panel-tags></ul>
        <div class="panel-row"><a class="action" data-panel-open href="#" ${ext}>${bracket(c.words.openTemplate)}${ARROW}</a><span class="panel-src">Odysxi</span></div>
      </div>
    </aside>
  </section>`;
}

const RHYTHMS = [['a1', 'a2'], ['b1', 'b2'], ['c1', 'c2']];
function pairs(cards) {
  let html = '';
  for (let i = 0; i < cards.length; i += 2) {
    const r = RHYTHMS[(i / 2) % 3];
    html += `<div class="pair">${cards.slice(i, i + 2).map((card, k) => card.replace('class="pcard"', `class="pcard ${r[k]}"`)).join('')}</div>`;
  }
  return html;
}

export function renderPhotography(c, albumId = '') {
  const album = c.albums.find((a) => a.id === albumId);
  if (album) {
    const next = c.albums[(c.albums.indexOf(album) + 1) % c.albums.length];
    // Each photograph opens the preview (lightbox.js); its accessible name is the picture's own alt text.
    const cards = album.images.map((src, i) => `<figure class="pcard" data-rise><button class="frame" type="button" data-open="${i}"><img src="${esc(src)}" alt="${esc(`${album.title}, ${album.place} — ${i + 1}`)}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" data-drift></button></figure>`);
    return `<section class="photo is-album" aria-labelledby="photo-h">
      <h1 id="photo-h" class="statement">${esc(album.title)}</h1><p class="statement-sub">${esc(album.place)}</p>
      ${pairs(cards)}
      <nav class="chain"><a class="rail-link" href="#photography">${bracket(c.words.allAlbums)}</a><a class="chain-next" href="${hrefOf('photography', next.id)}"><span class="kind">${esc(c.words.next)}</span> <span class="w">${esc(next.title)}</span></a></nav>
    </section>`;
  }
  const cards = c.albums.map((a, i) => `<a class="pcard" href="${hrefOf('photography', a.id)}" data-rise data-album="${esc(a.id)}"><span class="frame"><img src="${esc(a.cover)}" alt="" width="1600" height="1200" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" data-drift></span><span class="cap-t">${esc(a.title)}</span><span class="cap-l">${esc(a.place)}</span></a>`);
  return `<section class="photo" aria-labelledby="photo-h">
    <h1 id="photo-h" class="sr-only">${esc(c.words.nav.photography)}</h1>
    <p class="statement">${esc(c.statements.photography)}</p>
    ${pairs(cards)}
  </section>`;
}

const SHOT = {
  app: { w: 1440, h: 900, word: 'shotApp' },   // a cover Chief gave, for a project with no public site
  wide: { w: 1440, h: 900, word: 'shotHome' },
  scroll: { w: 1440, h: 900, word: 'shotScroll' },
  phone: { w: 585, h: 1266, word: 'shotPhone' },
};
// One project's pictures on grounds that change: its home wide, then on a phone in a deeper night,
// then further down its page on a raised ground.
function plates(w, c) {
  const img = (kind, cls) => {
    const sh = SHOT[kind];
    return `<figure class="plate ${cls}" data-plate="${esc(w.id)}-${kind}" data-thumb="${workStill(w.id, kind, true)}" data-kind="${kind}">${
      kind === 'phone' ? '<span class="phone">' : ''}<img src="${workStill(w.id, kind)}" alt="${esc(`${w.name}, ${c.words[sh.word]}`)}" width="${sh.w}" height="${sh.h}" loading="lazy" decoding="async">${kind === 'phone' ? '</span>' : ''}</figure>`;
  };
  const order = [['app', 'plate-wide'], ['wide', 'plate-wide'], ['phone', 'plate-deep'], ['scroll', 'plate-raised']];
  return order.filter(([k]) => w.shots.includes(k)).map(([k, cls]) => img(k, cls)).join('');
}

export function renderWork(c) {
  const dossiers = c.work.map((w, i) => {
    const next = c.work[(i + 1) % c.work.length];
    const visit = w.url ? `<a class="action" href="${esc(w.url)}" ${ext}>${bracket(c.words.visit)}${ARROW}</a>` : '';
    return `<article class="dossier" id="work-${esc(w.id)}" data-work-id="${esc(w.id)}">
      <header class="dossier-head">
        <div class="dh-main"><h2 class="dh-name">${esc(w.name)}</h2><p class="line">${esc(w.description)}</p></div>
        <p class="dh-meta">${esc(w.principle || '')}</p>
        <p class="dh-meta">${esc(w.status || '')}</p>
        <div class="dh-act">${visit}</div>
      </header>
      ${w.shots.length ? `<div class="plates">${plates(w, c)}</div>` : ''}
      ${threads(c, `work:${w.id}`)}
      <a class="chain-next" href="${hrefOf('work', next.id)}"><span class="kind">${esc(c.words.next)}</span> <span class="w">${esc(next.name)}</span></a>
    </article>`;
  }).join('');
  return `<section class="work" aria-labelledby="work-h">
    <h1 id="work-h" class="sr-only">${esc(c.words.nav.work)}</h1>
    <p class="statement">${esc(c.statements.work)}</p>
    ${dossiers}
    <div class="work-map" data-work-map aria-hidden="true"></div>
  </section>`;
}

export function renderResearch(c) {
  const rows = c.papers.map((p) => {
    const link = p.url ? `<a class="action" href="${esc(p.url)}" ${ext}>${bracket(c.words.read)}${ARROW}</a>` : '';
    return `<li class="row" id="paper-${esc(p.slug)}"><p class="kind">${esc(p.kind)}</p><h2 class="paper-title">${esc(p.name)}</h2><div class="row-text"><p class="line">${esc(p.line)}</p>${threads(c, `research:${p.name}`)}</div><div class="row-act">${link}</div></li>`;
  }).join('');
  return `<section class="research" aria-labelledby="research-h">
    <h1 id="research-h" class="sr-only">${esc(c.words.nav.research)}</h1>
    <p class="statement">${esc(c.statements.research)}</p>
    <ol class="galley">${rows}</ol>
  </section>`;
}

// Notes: Chief's essays, listed like the papers and each read on a page of its own (#notes/<slug>), at night with
// the reasoning. An essay keeps the language it was written in (lang="en"); the words around it translate.
export function renderNotes(c, item = '') {
  const note = c.notes.find((n) => n.slug === item);
  if (note) {
    const meta = [note.kind, note.date].filter(Boolean).join(' · ');
    const body = note.paragraphs.map((p) => `<p${p.role ? ` class="note-${p.role}"` : ''}>${p.html}</p>`).join('');
    return `<section class="notes note" aria-labelledby="note-h">
      <article lang="en">
        <h1 id="note-h" class="statement">${esc(note.title)}</h1>
        <p class="statement-sub">${esc(meta)}</p>
        <div class="reading">${body}</div>
      </article>
      ${threads(c, `notes:${note.slug}`)}
      <a class="action" href="${hrefOf('notes')}">${bracket(c.words.nav.notes)}</a>
    </section>`;
  }
  const rows = c.notes.map((n) => `<li class="row"><p class="kind" lang="en">${esc([n.kind, n.date].filter(Boolean).join(' · '))}</p><h2 class="paper-title" lang="en">${esc(n.title)}</h2><p class="line" lang="en">${esc(n.preview)}</p><div class="row-act"><a class="action" href="${hrefOf('notes', n.slug)}">${bracket(c.words.readNote)}${ARROW}</a></div></li>`).join('');
  return `<section class="notes" aria-labelledby="notes-h">
    <h1 id="notes-h" class="sr-only">${esc(c.words.nav.notes)}</h1>
    <p class="statement">${esc(c.statements.notes)}</p>
    <ol class="galley">${rows}</ol>
  </section>`;
}

// Purpose holds the short statement and the principles; "More on my approach" opens the approach itself,
// a reading page of its own (#purpose/approach), as Quiet's homepage leads to its Approach page.
export function renderPurpose(c, item = '') {
  if (item === 'approach') {
    return `<section class="purpose approach" aria-labelledby="approach-h">
      <h1 id="approach-h" class="statement">${esc(c.purpose.heading)}</h1>
      <div class="reading">${c.purpose.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <a class="action" href="${hrefOf('purpose')}">${bracket(c.words.nav.purpose)}</a>
    </section>`;
  }
  return `<section class="purpose" aria-labelledby="purpose-h">
    <h1 id="purpose-h" class="sr-only">${esc(c.words.nav.purpose)}</h1>
    <p class="statement">${esc(c.purpose.statement)}</p>
    <ol class="principles">${c.purpose.principles.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
    <a class="action" href="${hrefOf('purpose', 'approach')}">${bracket(c.words.fullPurpose)}${ARROW}</a>
  </section>`;
}

export function renderAbout(c) {
  const career = c.career.map((r) => `<li><span class="yr">${esc(r.year)}</span><span class="nm">${esc(r.name)}</span><span class="nt">${esc(r.note)}</span></li>`).join('');
  const contact = c.contact.map((r) => {
    const v = r.url ? `<a href="${esc(r.url)}"${r.url.startsWith('http') ? ` ${ext}` : ''}>${esc(r.value)}</a>` : esc(r.value);
    return `<li><span class="kind">${esc(r.label)}</span><span>${v}</span></li>`;
  }).join('');
  return `<section class="hinge about" aria-labelledby="about-h">
    <div class="half half-day">
      <h1 id="about-h" class="statement">${esc(c.words.name)}</h1>
      <img class="portrait" src="/quiet/xi-profile.webp" alt="" width="160" height="160" decoding="async">
      <p class="about-body">${esc(c.about.body)}</p>
    </div>
    <div class="half half-night">
      <ol class="career">${career}</ol>
      <p class="line">${esc(c.about.contactBody)}</p>
      <ul class="contact">${contact}</ul>
    </div>
  </section>`;
}

export function renderPage(c, route) {
  switch (route.page) {
    case 'archive': return renderArchive(c);
    case 'photography': return renderPhotography(c, route.item);
    case 'work': return renderWork(c);
    case 'research': return renderResearch(c);
    case 'notes': return renderNotes(c, route.item);
    case 'purpose': return renderPurpose(c, route.item);
    case 'about': return renderAbout(c);
    default: return renderHome(c);
  }
}

// Without JavaScript: every page, one after another, each reachable from the rail's own links.
export function renderStatic(c) {
  const block = (id, html) => `<div class="static-page" id="${id}">${html}</div>`;
  return block('/', renderHome(c)) + block('archive', renderArchive(c)) + block('photography', renderPhotography(c))
    + block('work', renderWork(c)) + block('research', renderResearch(c))
    + block('notes', renderNotes(c)) + c.notes.map((n) => block(`notes/${n.slug}`, renderNotes(c, n.slug))).join('')
    + block('purpose', renderPurpose(c))
    + block('purpose/approach', renderPurpose(c, 'approach')) + block('about', renderAbout(c));
}
