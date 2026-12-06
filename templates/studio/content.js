// Everything Studio shows, assembled from sources it only reads:
// src/data.js and src/i18n.js (shared records and six languages), Quiet's work order and copy,
// and the Odysxi snapshot (archive-data.js). Nothing here is written back.
import { t } from '../../src/i18n.js';
import { albums, research, career, socials, renderArchive } from '../../src/data.js';
import { workFor } from '../quiet/work.js';
import { copyFor } from '../quiet/copy.js';
import { TEMPLATES, TEMPLATE_URL } from './archive-data.js';
import { studioCopy } from './copy.js';
import { WORK_MEDIA } from './work-media.js';
import { THREADS } from './threads.js';
import { hrefOf } from './routes.js';

// Home's two specimens, chosen by Chief (2026-12-01): an album by day, a paper by night.
export const FEATURED_ALBUM = 'switzerland';
export const FEATURED_PAPER = 'Continuous Valence-Corrected Intelligence';
// Studio's contact address (Chief, 2026-12-01). The shared records keep the original portfolio's own.
export const STUDIO_EMAIL = 'rltague@mcm.edu.ph';
export const EMAIL = { label: STUDIO_EMAIL, url: `mailto:${STUDIO_EMAIL}` };
const studioSocials = socials.map((s) => (s.url.startsWith('mailto:') ? { ...s, ...EMAIL } : s));

// purpose.p1 holds four sentences; Studio gives one to each page. Chinese joins them with '；'.
export function statements() {
  const parts = t('purpose.p1').split(/(?<=[.。；;])\s*/).filter(Boolean)
    .map((s) => s.replace(/[；;]$/, '。'));
  return { practice: parts[0] || '', photography: parts[1] || '', work: parts[2] || '', research: parts[3] || '' };
}

// Notes: Chief's essays, read from the shared archive (src/data.js) as Quiet's reader reads them. An essay stays in
// the language it was written in and is never rewritten: its paragraphs are carried whole. Only two kinds of markup
// may pass, an outside link (made to open safely) and a line break; anything else stops the build, as Quiet's does.
export const slugOf = (title) => String(title).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const safe = `target="_blank" rel="noopener noreferrer"`;
function essayHtml(html) {
  const out = html.replace(/<a href="(https:\/\/[^"<>]+)"[^>]*>/g, (_, url) => `<a href="${url}" ${safe}>`);
  const rest = out.replace(/<a href="https:\/\/[^"<>]+" target="_blank" rel="noopener noreferrer">|<\/a>|<br>/g, '');
  if (/[<>]/.test(rest)) throw new Error('A note carries markup Studio does not show; inspect src/data.js before publishing.');
  return out;
}
export function notes() {
  const source = renderArchive();
  const title = source.match(/<h3 class="archive-title">([^<]+)<\/h3>/)?.[1];
  const eyebrow = source.match(/<div class="archive-eyebrow">([^<]+)<\/div>/)?.[1];
  const paragraphs = [...source.matchAll(/<p class="letter-body(?: ([^"]+))?">([\s\S]*?)<\/p>/g)]
    .map(([, role, html]) => ({ role: role === 'archive-lede' ? 'lede' : role === 'archive-close' ? 'ending' : '', html: essayHtml(html.trim()) }));
  if (!title || !eyebrow || !paragraphs.length) throw new Error('Archive source structure changed; inspect before publishing.');
  const [kind, date] = eyebrow.split(/\s+[—–-]\s+/);
  const lede = paragraphs.find((p) => p.role === 'lede') || paragraphs[0];
  return [{ slug: slugOf(title), title, kind: kind || eyebrow, date: date || '', preview: lede.html.replace(/<[^>]+>/g, ''), paragraphs }];
}

export const workStill = (id, kind, thumb = false) => `/studio/work/${id}-${kind}${thumb ? '-t' : ''}.webp`;

export const still = (slug, size = 's') =>
  (size === 'm' ? `/studio/archive/${slug}-day-m.webp` : `/studio/archive/${slug}-day-s.jpg`);

// Where Studio names an album's place differently from the shared records (Chief, 2026-12-01): Sunrise & Sunset
// reads "Collections". Only that album; Philippines keeps the shared "Davao", and src/i18n.js is untouched.
const PLACE = Object.freeze({ sunset: 'placeCollections' });

// Photographs Studio shows corrected, without touching the original portfolio's files: each is a copy under
// public/studio/photos with a sidecar naming its source and what was done (scripts/studio-assets.mjs --check verifies it).
export const UPRIGHT = Object.freeze({
  // Sunrise & Sunset: stored on its side; turned 90° counter-clockwise (Chief, 2026-12-07).
  '/img/sunset/sunset-port-4.webp': '/studio/photos/sunset-port-4-upright.webp',
});

// Each thread's far end as a link: the register it lives in (the rail's own word), its name, and where it opens.
// An end that names nothing on the site stops the build: a thread must never point at nothing.
function resolveThreads(c) {
  const end = (key) => {
    const [kind, ...rest] = key.split(':'); const id = rest.join(':');
    if (kind === 'work') { const w = c.work.find((x) => x.id === id); if (w) return { kind: c.words.nav.work, name: w.name, href: hrefOf('work', w.id) }; }
    if (kind === 'research') { const p = c.papers.find((x) => x.name === id); if (p) return { kind: c.words.nav.research, name: p.name, href: hrefOf('research', p.slug) }; }
    if (kind === 'notes') { const n = c.notes.find((x) => x.slug === id); if (n) return { kind: c.words.nav.notes, name: n.title, href: hrefOf('notes', n.slug), lang: 'en' }; }
    if (kind === 'archive') return { kind: c.words.nav.archive, name: 'Odysxi', href: hrefOf('archive') };
    throw new Error(`A thread names ${key}, which is not on the site; inspect templates/studio/threads.js.`);
  };
  const out = {};
  for (const { ends: [a, b] } of THREADS) {
    const [ea, eb] = [end(a), end(b)];
    if (a !== 'archive') (out[a] = out[a] || []).push(eb);
    if (b !== 'archive') (out[b] = out[b] || []).push(ea);
  }
  return out;
}

export function content(locale) {
  const q = copyFor(locale);
  const s = studioCopy(locale);
  const plain = (label) => String(label).replace(/\s*[→›‹]\s*/g, '').trim();
  const c = {
    locale,
    words: {
      ...s,
      skip: q.skip, menu: q.menu, close: plain(t('ui.close')), email: q.email,
      visit: plain(t('ui.visit')), read: plain(t('ui.read')), allAlbums: q.allAlbums, readNote: q.readNote,
      fullPurpose: q.fullPurpose, contactBody: q.contactBody, noScript: q.noScript,
      nav: {
        archive: t('nav.archive'), photography: t('nav.photography'), work: q.work,
        research: t('nav.research'), notes: q.notesHeading, purpose: t('nav.purpose'), about: t('nav.about'),
      },
      // The theme's dot has no words on screen; its name, for assistive tech, is the original portfolio's own, in all
      // six languages (src/i18n.js).
      theme: { toDarkAria: t('theme.aria.day'), toLightAria: t('theme.aria.night') },
    },
    // Photography speaks in Chief's own voice (2026-12-04); the shared purpose paragraph, and Purpose, keep theirs.
    statements: { ...statements(), photography: s.photographyLine, notes: q.notes },
    notes: notes(),
    templates: TEMPLATES.map((tpl) => ({ ...tpl, href: TEMPLATE_URL(tpl.slug), tierLabel: tpl.tier === 'flagship' ? s.flagship : s.standard })),
    albums: albums.map((a) => ({
      id: a.id, title: t(`album.${a.id}.title`), place: PLACE[a.id] ? s[PLACE[a.id]] : t(`album.${a.id}.place`), cover: a.cover, images: a.images.map((src) => UPRIGHT[src] || src),
    })),
    // A project shows the stills captured from its public site; one without a site shows its head only.
    work: workFor(locale).map((w) => ({ ...w, status: w.statusKey ? t(w.statusKey) : '', shots: (WORK_MEDIA[w.id] && WORK_MEDIA[w.id].shots) || [] })),
    papers: research.map((r, i) => ({
      name: r.name, slug: slugOf(r.name), url: r.url, kind: t(`res.${i}.kind`), line: (q.papers && q.papers[i]) || t(`res.${i}.desc`),
    })),
    purpose: {
      statement: q.purpose,
      heading: q.approachHeading,
      paragraphs: ['purpose.p1', 'purpose.p2', 'purpose.p3'].map(t),
      principles: [0, 1, 2, 3, 4, 5].map((i) => t(`purpose.pr${i}`)),
    },
    about: { body: q.aboutBody, contactBody: q.contactBody },
    career: career.map((c, i) => ({
      year: c.year || t('career.present'), name: c.name || t(c.nameKey), note: t(`career.${i}.note`),
    })),
    contact: studioSocials.map((c) => ({
      label: c.key || (c.keyLabel ? t(c.keyLabel) : ''), value: c.label || (c.labelKey ? t(c.labelKey) : ''), url: c.url,
    })),
  };
  c.threads = resolveThreads(c);
  return c;
}
