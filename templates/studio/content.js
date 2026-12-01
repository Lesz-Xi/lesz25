// Everything Studio shows, assembled from sources it only reads:
// src/data.js and src/i18n.js (shared records and six languages), Quiet's work order and copy,
// and the Odysxi snapshot (archive-data.js). Nothing here is written back.
import { t } from '../../src/i18n.js';
import { albums, research, career, socials } from '../../src/data.js';
import { workFor } from '../quiet/work.js';
import { copyFor } from '../quiet/copy.js';
import { TEMPLATES, TEMPLATE_URL } from './archive-data.js';
import { studioCopy } from './copy.js';
import { WORK_MEDIA } from './work-media.js';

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

export const workStill = (id, kind, thumb = false) => `/studio/work/${id}-${kind}${thumb ? '-t' : ''}.webp`;

export const still = (slug, size = 's') =>
  (size === 'm' ? `/studio/archive/${slug}-day-m.webp` : `/studio/archive/${slug}-day-s.jpg`);

export function content(locale) {
  const q = copyFor(locale);
  const s = studioCopy(locale);
  const plain = (label) => String(label).replace(/\s*[→›‹]\s*/g, '').trim();
  return {
    locale,
    words: {
      ...s,
      skip: q.skip, menu: q.menu, close: plain(t('ui.close')), email: q.email,
      visit: plain(t('ui.visit')), read: plain(t('ui.read')), allAlbums: q.allAlbums,
      fullPurpose: q.fullPurpose, contactBody: q.contactBody, noScript: q.noScript,
      nav: {
        archive: t('nav.archive'), photography: t('nav.photography'), work: q.work,
        research: t('nav.research'), purpose: t('nav.purpose'), about: t('nav.about'),
      },
    },
    statements: statements(),
    templates: TEMPLATES.map((tpl) => ({ ...tpl, href: TEMPLATE_URL(tpl.slug), tierLabel: tpl.tier === 'flagship' ? s.flagship : s.standard })),
    albums: albums.map((a) => ({
      id: a.id, title: t(`album.${a.id}.title`), place: t(`album.${a.id}.place`), cover: a.cover, images: a.images,
    })),
    // A project shows the stills captured from its public site; one without a site shows its head only.
    work: workFor(locale).map((w) => ({ ...w, status: w.statusKey ? t(w.statusKey) : '', shots: (WORK_MEDIA[w.id] && WORK_MEDIA[w.id].shots) || [] })),
    papers: research.map((r, i) => ({
      name: r.name, url: r.url, kind: t(`res.${i}.kind`), line: (q.papers && q.papers[i]) || t(`res.${i}.desc`),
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
}
