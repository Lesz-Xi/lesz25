// Studio's scroll weight (Chief, 2026-12-07: "Can we integrate the 0.8 stuff?"): the XI "Feather" weight, Lenis with a
// 0.8 s glide on the wheel and trackpad, a whisper of smoothing over native scroll. It was native (weightless) before.
// Touch, keyboard and find-in-page stay native, and Lenis adopts them. Reduced motion: no Lenis at all.
// The Archive owns its own wheel and drag (its field and its Slider), and the photograph preview holds the page
// still, so Lenis leaves both alone. Every programmatic scroll goes through here, so it rides the same weight.
// Lenis 1.3.4 (MIT, darkroom.engineering), vendored with its licence: Studio adds nothing to the shared package.json.
import Lenis from './vendor/lenis.mjs';

export const SCROLL_WEIGHT = 0.8;   // seconds of glide, Lenis `duration`
export const SCROLL_PREVENT = '.archive, .lightbox';

export function mountScroll({ reduced = false } = {}) {
  const native = {
    lenis: null,
    to(y, { immediate = false } = {}) { window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' }); },
    toElement(el, { block = 'start', immediate = false } = {}) { el.scrollIntoView({ block, behavior: immediate || reduced ? 'auto' : 'smooth' }); },
    stop() {}, start() {},
  };
  if (reduced) return native;
  let lenis;
  try {
    lenis = new Lenis({
      duration: SCROLL_WEIGHT, smoothWheel: true, autoRaf: true,
      prevent: (node) => typeof node.matches === 'function' && node.matches(SCROLL_PREVENT),
    });
  } catch { return native; }   // never a substitute effect: native scroll
  const offsetFor = (el, block) => (block === 'center' ? -(window.innerHeight - el.getBoundingClientRect().height) / 2 : 0);
  return {
    lenis,
    to(y, { immediate = false } = {}) { lenis.scrollTo(y, { immediate, force: true }); },
    toElement(el, { block = 'start', immediate = false } = {}) { lenis.scrollTo(el, { offset: offsetFor(el, block), immediate, force: true }); },
    stop() { lenis.stop(); },
    start() { lenis.start(); },
  };
}
