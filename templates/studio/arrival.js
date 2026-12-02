// The arrival (Chief, 2026-12-02): once a visit, the Xi eye opens and the page comes up through it.
// It is not a loader: the page is ready in about half a second (measured on lesz25.com). It covers the one thing a
// first visit would otherwise see, the type swapping from a fallback face to Switzer and Newsreader, and opens the
// site by seeing. The eye opens while the fonts arrive, so the waiting is filled, not added.
//
// The head script in index.html decides before the first paint (html.arriving): the first page of a visit, not the
// Archive (its field's flight in is its own arrival), never under reduced motion. Nothing here plays otherwise.
// If this never runs, a CSS failsafe lifts the veil and shows the lines at 4 s.
export const ARRIVAL = Object.freeze({
  open: 360,       // the lids part
  hold: 100,       // the eye stays open a beat
  lift: 340,       // the veil fades
  slide: 520,      // the night half comes in from the right (a hinge page, where it shows)
  slideAfter: 90,  // a beat after the veil starts to lift, so the slide is seen, not lost under the fade
  line: 420,       // a statement reads in
  gap: 220,        // the night line follows the day line: one sentence across the hinge
  cap: 1400,       // never wait for fonts or the photograph past this, from the start of navigation
});
const EASE = 'cubic-bezier(.19,1,.22,1)';
const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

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
  const eye = veil.querySelector('.arrival-eye');
  const open = { duration: ARRIVAL.open, easing: EASE, fill: 'forwards' };
  const lids = [
    eye.querySelector('.lid-top').animate([{ transform: 'translateY(5px) scaleY(.12)' }, { transform: 'none' }], open),
    eye.querySelector('.lid-bottom').animate([{ transform: 'translateY(-5px) scaleY(.12)' }, { transform: 'none' }], open),
    eye.querySelector('.pupil').animate([{ opacity: 0, transform: 'scaleX(.4)' }, { opacity: 1, transform: 'none' }], { ...open, delay: 120 }),
  ];
  await Promise.all([ready(view), wait(ARRIVAL.open + ARRIVAL.hold)]);
  record.liftAt = Math.round(performance.now());
  record.fontsReady = document.fonts ? document.fonts.status === 'loaded' : true;
  const photo = view.querySelector('.specimen img');
  record.photoReady = photo ? photo.complete && photo.naturalWidth > 0 : true;

  const motion = [veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ARRIVAL.lift, easing: EASE, fill: 'forwards' })];
  const rise = [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }];
  const night = document.querySelector('.night-half');
  const slides = html.dataset.light === 'hinge' && night && getComputedStyle(night).display !== 'none';
  // Where the night half slides in, what stands on it waits until the ground is under it (light words on the day
  // ground would read as nothing).
  const nightReady = slides ? ARRIVAL.slideAfter + Math.round(ARRIVAL.slide * 0.55) : 0;
  if (slides) {
    motion.push(night.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: ARRIVAL.slide, delay: ARRIVAL.slideAfter, easing: EASE, fill: 'backwards' }));
    for (const el of view.querySelectorAll('.half-night > :not(.statement)')) {
      motion.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ARRIVAL.line, delay: nightReady + 80, easing: EASE, fill: 'both' }));
    }
  }
  // The page's statements read in, in reading order: on Home, the sentence crosses the hinge.
  [...view.querySelectorAll('.statement')].slice(0, 2).forEach((s, i) => {
    const onNight = slides && s.closest('.half-night');
    motion.push(s.animate(rise, { duration: ARRIVAL.line, easing: EASE, delay: onNight ? nightReady : 60 + i * ARRIVAL.gap, fill: 'both' }));
  });
  await Promise.all(motion.map((a) => a.finished.catch(() => {})));
  html.classList.remove('arriving');
  for (const a of [...lids, ...motion]) a.cancel();
  record.doneAt = Math.round(performance.now());
}
