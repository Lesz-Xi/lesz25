// Studio: one document, one rail that never reloads, and a light that changes with the mind
// (DIRECTION.md). Routes are hashes; the page without JavaScript is the static English edition
// written into index.html by scripts/studio-sync.mjs.
import { getLang } from '../../src/i18n.js';
import { content } from './content.js';
import { parseRoute, lightOf, hrefOf } from './routes.js';
import { renderRail, renderRailAside, renderPage } from './render.js';
import { mountArchive } from './archive.js';
import { mountRise } from './rise.js';
import { mountWorkMap } from './workmap.js';
import { armRiffle, prepareRiffle, relabel } from './riffle.js';
import { arrive } from './arrival.js';
import { mountScroll } from './scroll.js';
import { mountLightbox } from './lightbox.js';
import { mountViewWord } from './follow.js';

const html = document.documentElement;
const rail = document.querySelector('[data-rail]');
const view = document.querySelector('#view');
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reducedQuery.matches;
const c = content(getLang());
const scrollMemory = new Map();
let current = null;
let archive = null;
let dossierWatch = null;
let rise = null;
let workMap = null;
let lightbox = null;
let viewWord = null;
let scroll = null;   // the scroll weight (scroll.js), built at boot

const routeKey = (r) => `${r.page}/${r.item}`;

function setLight(light, instant) {
  if (instant) html.classList.add('is-instant');
  html.dataset.light = light;
  if (instant) requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-instant')));
}

function markRail(page, item) {
  for (const a of rail.querySelectorAll('.rail-nav [data-page]')) {
    if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const aside = rail.querySelector('[data-rail-aside]');
  aside.dataset.for = page;
  aside.innerHTML = renderRailAside(c, page, item);
  if (page === 'archive') aside.querySelector('[data-archive-mode]').addEventListener('click', toggleArchiveMode);
  prepareRiffle(rail, { reduced });
  rail.classList.remove('is-open');
  rail.querySelector('.rail-menu').setAttribute('aria-expanded', 'false');
}

// The Archive's way of looking, kept for the visit: Field (the default) or Slider. Reduced motion opens the Slider.
const ARCHIVE_MODE = 'studio-archive-mode';
function savedSlider() { try { return sessionStorage.getItem(ARCHIVE_MODE) === 'slider'; } catch { return false; } }
function labelArchiveToggle(on) {
  const b = rail.querySelector('[data-archive-mode]');
  if (!b) return;
  b.setAttribute('aria-pressed', String(on));
  relabel(b, on ? c.words.field : c.words.slider, { reduced });
}

function toggleArchiveMode() {
  if (!archive) return;
  const on = archive.setSlider(!archive.slider);
  try { sessionStorage.setItem(ARCHIVE_MODE, on ? 'slider' : 'field'); } catch {}
  labelArchiveToggle(on);
  window.scrollTo(0, 0);
}

// The theme (Chief, 2026-12-06): one dot, as in the Lab's Index template, switches it. The head script set it before the first
// paint; a choice made here is kept, and until one is made the device's own setting is followed.
const THEME = 'studio-theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
function chosenTheme() { try { const v = localStorage.getItem(THEME); return v === 'dark' || v === 'light' ? v : ''; } catch { return ''; } }
function labelTheme() {
  const b = rail.querySelector('[data-theme-toggle]');
  if (!b) return;
  const dark = html.dataset.theme === 'dark';
  b.setAttribute('aria-label', dark ? c.words.theme.toLightAria : c.words.theme.toDarkAria);
}
function setTheme(theme) {
  if (reduced()) { html.classList.add('is-instant'); requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-instant'))); }
  html.dataset.theme = theme;
  labelTheme();
}
function toggleTheme() {
  const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME, next); } catch {}
  setTheme(next);
}

function teardown() {
  if (archive) { archive.destroy(); archive = null; }
  if (dossierWatch) { dossierWatch.disconnect(); dossierWatch = null; }
  if (rise) { rise.destroy(); rise = null; }
  if (workMap) { workMap.destroy(); workMap = null; }
  if (lightbox) { lightbox.destroy(); lightbox = null; }
  if (viewWord) { viewWord.destroy(); viewWord = null; }
}

function mount(route) {
  if (route.page === 'archive') {
    archive = mountArchive(view.querySelector('.archive'), {
      templates: c.templates, reduced: reduced(), slider: reduced() || savedSlider(), initial: route.item,
      onSelect: (slug) => { history.pushState(null, '', hrefOf('archive', slug)); current = { page: 'archive', item: slug }; },
      onRelease: () => { history.pushState(null, '', hrefOf('archive')); current = { page: 'archive', item: '' }; },
    });
    if (archive.slider) labelArchiveToggle(true);
    window.__studioArchive = archive;
  }
  if (route.page === 'photography') {
    rise = mountRise(view.querySelector('.photo'), { reduced: reduced() });
    const album = route.item && c.albums.find((a) => a.id === route.item);
    if (album) lightbox = mountLightbox(view.querySelector('.photo'), { title: album.title, words: c.words, reduced: reduced(), scroll });
    // VIEW trails the pointer over every photograph on Photography: an album's opens the preview, a cover opens its album.
    viewWord = mountViewWord(view.querySelector('.photo'), { word: c.words.view, selector: '.pcard .frame', reduced: reduced() });
  }
  if (route.page === 'work') {
    dossierWatch = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) {
        for (const a of rail.querySelectorAll('[data-work]')) {
          if (a.dataset.work === en.target.dataset.workId) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        }
      }
    }, { rootMargin: '-45% 0px -45% 0px' });
    for (const d of view.querySelectorAll('.dossier')) dossierWatch.observe(d);
    workMap = mountWorkMap(view.querySelector('.work'), { reduced: reduced(), scrollTo: (el) => scroll.toElement(el, { block: 'center' }) });
    if (route.item) scrollToDossier(route.item, true);
  }
  if (route.page === 'research' && route.item) scrollToPaper(route.item, true);
}

// A thread to a paper opens Research with that paper's row in the middle of the window.
function scrollToPaper(slug, instant) {
  const el = view.querySelector(`#paper-${CSS.escape(slug)}`);
  if (el) scroll.toElement(el, { block: 'center', immediate: instant });
}

function scrollToDossier(id, instant) {
  const el = view.querySelector(`#work-${CSS.escape(id)}`);
  if (el) scroll.toElement(el, { block: 'start', immediate: instant });
}

function route({ first = false } = {}) {
  const next = parseRoute(location.hash);
  if (current && routeKey(current) === routeKey(next)) return;
  // A move inside the same page keeps the page: the Archive flies, the dossiers scroll.
  if (current && current.page === next.page && (next.page === 'archive' || next.page === 'work' || next.page === 'research')) {
    if (next.page === 'archive' && archive) { if (next.item) archive.select(next.item); else archive.release(); }
    if (next.page === 'work' && next.item) scrollToDossier(next.item);
    if (next.page === 'research' && next.item) scrollToPaper(next.item);
    current = next;
    return;
  }
  if (current) scrollMemory.set(routeKey(current), window.scrollY);
  const lightChanges = !current || lightOf(current.page) !== lightOf(next.page);
  html.dataset.page = next.page;
  setLight(lightOf(next.page), first || reduced());
  teardown();
  view.innerHTML = renderPage(c, next);
  markRail(next.page, next.item);
  const note = next.page === 'notes' && c.notes.find((n) => n.slug === next.item);
  const pageTitle = next.page === 'purpose' && next.item === 'approach' ? c.purpose.heading : note ? note.title : c.words.nav[next.page];
  document.title = next.page === 'home' ? c.words.name : `${pageTitle} — ${c.words.name}`;
  current = next;
  scroll.to(scrollMemory.get(routeKey(next)) || 0, { immediate: true });
  mount(next);
  prepareRiffle(view, { reduced });
  if (!first) {
    const h = view.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    if (!reduced()) view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: lightChanges ? 600 : 300, easing: 'cubic-bezier(.19,1,.22,1)' });
  }
}

function boot() {
  html.classList.add('js');
  html.lang = getLang();
  scroll = mountScroll({ reduced: reduced() });
  rail.innerHTML = renderRail(c);
  if (html.dataset.theme !== 'dark' && html.dataset.theme !== 'light') html.dataset.theme = systemDark.matches ? 'dark' : 'light';
  labelTheme();
  rail.querySelector('[data-theme-toggle]').addEventListener('click', toggleTheme);
  systemDark.addEventListener('change', (e) => { if (!chosenTheme()) setTheme(e.matches ? 'dark' : 'light'); });
  rail.querySelector('.rail-menu').addEventListener('click', (e) => {
    const open = !rail.classList.contains('is-open');
    rail.classList.toggle('is-open', open);
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  armRiffle(document, { reduced });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  route({ first: true });
  arrive();
  window.addEventListener('hashchange', () => route());
  window.addEventListener('popstate', () => route());
  window.__studio = { get route() { return current; }, get light() { return html.dataset.light; }, get theme() { return html.dataset.theme; }, get lightbox() { return lightbox; }, get scroll() { return scroll; } };
}

boot();
