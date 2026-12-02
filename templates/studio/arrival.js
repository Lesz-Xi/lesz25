// The arrival (Chief, 2026-12-02): once a visit, the Xi eye opens and the page comes up through it.
// It is not a loader: the page is ready in about half a second (measured on lesz25.com). It covers the one thing a
// first visit would otherwise see, the type swapping from a fallback face to Switzer and Newsreader, and opens the
// site by seeing. The eye opens while the fonts arrive, so the waiting is filled, not added.
//
// The gesture, polished to about 1.5 s at Chief's request (xi-motion-polish): the eye starts as one closed line; its
// lids part into the mark; the veil then splits along the eye's line and carries the lids away, so the page is seen
// through the opening eye; on a hinge page the night half slides in and the sentence reads across it.
//
// The head script in index.html decides before the first paint (html.arriving): the first page of a visit, not the
// Archive (its field's flight in is its own arrival), never under reduced motion. Nothing here plays otherwise.
// If this never runs, a CSS failsafe lifts the veil and shows the lines at 4 s.
export const ARRIVAL = Object.freeze({
  open: 480,       // the lids part, from one closed line into the mark
  pupil: 160,      // the pupil comes in this long after the lids start
  hold: 140,       // the eye stays open a beat before the veil splits (longer if the fonts are late)
  part: 520,       // the veil splits along the eye's line, top up and bottom down
  dayLine: 120,    // the day line rises this long after the split begins
  slide: 480,      // the night half comes in from the right (a hinge page, where it shows)
  slideAfter: 160, // after the split begins
  line: 460,       // a statement rises
  paper: 400,      // what stands on the night fades in, once its ground is under it
  cap: 1400,       // never wait for fonts or the photograph past this, from the start of navigation
});
// Two curves, both the site's own: structural moves (lids, veil, night) on the Archive flight's in-out; words rise
// on the house ease-out (DESIGN.md).
export const FLIGHT = 'cubic-bezier(.771,.029,.189,1.007)';
export const EASE = 'cubic-bezier(.19,1,.22,1)';
const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

// When each part starts, in ms from the arrival's start, if the page is ready in time (the split waits for the
// fonts otherwise, and everything after it moves with it). Pure, so its length is held in a test: about 1.5 s.
export function plan({ slides = true } = {}) {
  const a = ARRIVAL;
  const split = a.open + a.hold;
  const nightLine = a.slideAfter + Math.round(a.slide * 0.6);
  const parts = {
    split,
    dayLine: split + a.dayLine,
    slide: slides ? split + a.slideAfter : null,
    nightLine: split + (slides ? nightLine : a.dayLine + 220),
    paper: slides ? split + nightLine + 60 : null,
  };
  parts.end = Math.max(split + a.part, parts.dayLine + a.line, parts.nightLine + a.line,
    slides ? parts.slide + a.slide : 0, slides ? parts.paper + a.paper : 0);
  return parts;
}

// Resolves when what the first look needs is ready: the faces in use, and Home's photograph decoded.
function ready(view) {
  const img = view.querySelector('.specimen img, .portrait');
  const pieces = [document.fonts ? document.fonts.ready : Promise.resolve()];
  if (img) pieces.push(img.decode().catch(() => {}));
  return Promise.race([Promise.all(pieces), wait(ARRIVAL.cap - performance.now())]);
}

export async function arrive({ html = document.documentElement, view = document.querySelector('#view') } = {}) {
  const veil = document.querySelector('.arrival');
  if (!html.classList.contains('arriving') || !veil) return;
  const record = window.__arrival = { played: true, startAt: Math.round(performance.now()) };
  const a = ARRIVAL;
  const top = veil.querySelector('.arrival-top'), bottom = veil.querySelector('.arrival-bottom');
  const pupil = veil.querySelector('.arrival-pupil');
  const shut = { transform: 'scaleY(.001)' };
  const opening = [
    top.querySelector('.lid').animate([shut, { transform: 'none' }], { duration: a.open, easing: FLIGHT, fill: 'forwards' }),
    bottom.querySelector('.lid').animate([shut, { transform: 'none' }], { duration: a.open, easing: FLIGHT, fill: 'forwards' }),
    pupil.animate([{ opacity: 0, transform: 'scaleX(.3)' }, { opacity: 1, transform: 'none' }], { duration: a.open - a.pupil, delay: a.pupil, easing: EASE, fill: 'both' }),
  ];
  await Promise.all([ready(view), wait(a.open + a.hold)]);
  record.liftAt = Math.round(performance.now());
  record.fontsReady = document.fonts ? document.fonts.status === 'loaded' : true;
  const photo = view.querySelector('.specimen img');
  record.photoReady = photo ? photo.complete && photo.naturalWidth > 0 : true;

  const night = document.querySelector('.night-half');
  const slides = html.dataset.light === 'hinge' && !!night && getComputedStyle(night).display !== 'none';
  const p = plan({ slides });
  const at = (t) => t - p.split;   // the plan counts from the arrival's start; from here on, from the split
  const rise = [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }];
  const motion = [
    top.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: a.part, easing: FLIGHT, fill: 'forwards' }),
    bottom.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: a.part, easing: FLIGHT, fill: 'forwards' }),
    pupil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: EASE, fill: 'forwards' }),
  ];
  if (slides) {
    motion.push(night.animate([{ transform: 'translateX(calc(100% + 2px))' }, { transform: 'none' }], { duration: a.slide, delay: at(p.slide), easing: FLIGHT, fill: 'backwards' }));
    // What stands on the night waits until its ground is under it: light words on the day ground read as nothing.
    for (const el of view.querySelectorAll('.half-night > :not(.statement)')) {
      motion.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: a.paper, delay: at(p.paper), easing: EASE, fill: 'both' }));
    }
  }
  // The page's statements rise in reading order: on Home, the sentence crosses the hinge.
  [...view.querySelectorAll('.statement')].slice(0, 2).forEach((s, i) => {
    const start = s.closest('.half-night') || i > 0 ? p.nightLine : p.dayLine;
    motion.push(s.animate(rise, { duration: a.line, delay: at(start), easing: EASE, fill: 'both' }));
  });
  await Promise.all(motion.map((m) => m.finished.catch(() => {})));
  html.classList.remove('arriving');
  for (const m of [...opening, ...motion]) m.cancel();
  record.doneAt = Math.round(performance.now());
  record.length = record.doneAt - record.startAt;
}
