# Studio · Design

*The law of the page: what every Studio screen is made of. Direction: [DIRECTION.md](DIRECTION.md). Values live in `styles.css`; this file says what they are for. Change a value there, and its reason here.*

## The light

The rail holds still. **Day** is for what is seen (Archive, Photography). **Night** is for what is reasoned and built (Selected work, Research, Purpose). The **hinge** is both, half and half (Home, About). The light's colours are registered with `@property`, so they fade rather than jump (0.6 s).

> **Changed 2026-12-06 (Chief):**
> - **Light theme:** every page stands on Photography's paper ("integrate everything perfectly with light theme the same from 'Photography'"). Only the hinge's other half keeps one quiet step, `#F0F0ED`.
> - **Dark theme:** the minds still change the ground: the day is charcoal and the night one step deeper.
> - **The charcoal-night table below** is now the dark theme's night tokens (on `#1A1A1A` rather than `#272727`); see "The theme".

| Token | Day | Night | For |
| --- | --- | --- | --- |
| `--ground` | `#FAFAF8` | `#272727` (`--night`) | The page |
| `--ink` | `#111110` | `#E8E5DF` | Words, the current rail item, the map frame |
| `--grey` | `#73736F` | `rgba(232,229,223,.55)` | "Not now": the other rail items, kinds, places |
| `--soft` | `#6E6E6A` | `rgba(232,229,223,.62)` | Body lines under a title |
| `--hair` | `#E6E6E3` | `rgba(232,229,223,.14)` | Rules inside a chapter |
| `--plate` | `#E8E8E4` | `#363636` | A picture's place before it loads |
| `--surface` | `#F0F0ED` | `#323232` | The Archive's panel; a raised plate |
| `--accent` | `#B94708` | `#FB923C` | The link arrow ↗, and a label's letters only while Riffle runs: the portfolio's own colour |

- **The hinge's night half:** a fixed panel (`.night-half`, 36 vw) that stays put while the page scrolls.
- **Deeper night:** `#1E1E1E` (`--night-deep`), used once, behind a project's phone still.
- **The night is charcoal, `#272727`** (chosen on the Canvas, 1 Dec 2026: "Elegant and beautiful"; it was near-black `#100F0E`). It is one value, `--night`, for the night pages, Home's and About's night half and a phone's. On it the night text keeps its contrast:

  | Text | Contrast on `#272727` |
  | --- | --- |
  | Ink | 11.9:1 |
  | Soft | 5.5:1 |
  | Grey, lifted from .5 to .55 | 4.5:1 |
  | Accent | 6.6:1 |

  A test reads these from `styles.css`.
- **Day text keeps the same floor** (Chief, 1 Dec 2026): the grey is `#73736F` (4.56:1 on the ground; it was `#8E8E8A`, 3.15:1). The Archive's panel stands on the lighter surface, so it carries its own greys: grey `#6D6D69` (4.55:1) and soft `#60605C` (5.53:1), the body a step above the labels as everywhere.

## The theme: how bright the room is (Chief, 2026-12-06)

A second, separate setting from the light. The theme sets how bright the whole room is.

| | Day pages | Night pages | The hinge's other half |
| --- | --- | --- | --- |
| Light theme | `#FAFAF8` | `#FAFAF8`, the same paper (Chief, 2026-12-06) | `#F0F0ED`, one quiet step; its words carry the panel's greys (`#6D6D69` 4.55:1, `#60605C` 5.53:1) |
| Dark theme | `#272727` | `#1A1A1A` | `#1A1A1A` |

- **In the light theme no page changes its ground with the mind.** A phone still's backing (`--night-deep`) is `#EBEBE7`, a step below the paper.

- **Chosen:** option A of three drawn on the real Home page:
  - **A:** `#1A1A1A`, one step deeper;
  - **B:** `#141414`, the deepest;
  - **C:** one charcoal with a hairline between.

  A night lighter than its day reads as a grey card, which was what Chief disliked when his browser darkened the page itself.
- **The dark day** takes the night's own tokens on `#272727`: ink `#E8E5DF`, grey .55, soft .62, plate `#363636`, surface `#323232`, accent `#FB923C`.
- **The dark night** keeps the same ink and greys on `#1A1A1A`:

  | Text | Contrast |
  | --- | --- |
  | Ink | 13.8:1 |
  | Soft | 6.0:1 |
  | Grey | 5.0:1 |
  | Accent | 7.7:1 |

  Its plate `#2A2A2A` and surface `#262626` stay a step above it. The deeper night behind a phone still is `#141414`.
- **The Archive's panel in the dark** carries grey .6 (4.8:1) and soft .66 (5.4:1) on its `#323232` surface. A test reads every pair from `styles.css`.
- **Who decides:**
  - the ridge's sun, once touched (kept in `localStorage`, `studio-theme`);
  - until then, the device's own setting, followed live.

  The head script sets `data-theme` before the first paint, so a dark visit never flashes light.
- **A browser's own darkening is refused:**
  - the light theme declares `color-scheme: only light`;
  - the dark theme declares `dark`, so nothing is darkened twice;
  - `<meta name="darkreader-lock">` asks the Dark Reader extension to leave the page alone.
- **The crossing:** a theme change crosses over in 0.6 s, as a change of mind does (`--night` and `--night-deep` are registered too).

## Type

- **Faces:**
  - **Switzer** 400 and 500 (ITF FFL) for everything.
  - **Newsreader** (OFL) for what is read: paper and note titles, the approach's paragraphs and a note's.
  - **Geist Mono** (OFL), 12 px uppercase, for a photograph's title (Chief, 2026-12-04, chosen from four Geist faces drawn on the real page). It reads as an archive label. Also, at 9 px with .04em tracking, the words that trail the pointer: VIEW, PREVIOUS, NEXT, EXIT (Chief, 2026-12-07: "change the font style … to Geist Mono … reduce the font size").
- **Sizes:**

  | Size | For |
  | --- | --- |
  | 11 | Rail, labels, actions, kinds; capitals with `.02em` tracking, set ( like this ) |
  | 13 | Body; 500 weight and `.045em` capitals for photo captions |
  | 19 | Reading paragraphs, the approach's and a note's (Newsreader) |
  | 24 | Paper titles (Newsreader) |
  | 28 | The one statement on a page (24 on a phone) |

- **Rank:** comes from place and ink, not from adding sizes. There is no bold and no italic.

## Space

- **Rail and content:** the rail sits 32 px from the left (`--edge`). Content starts at `--content-x`, `clamp(300px, 26.5vw, 400px)`.
- **Vertical position:** the statement and the rail list share one height (`--top`, `max(160px, 22.8svh)`).
- **Grid:** Photography uses twelve columns with 24 px gutters and three staggered rhythms. Dossiers are 860 px wide at most.
- **Edges:** square, or a 2 px radius on pictures and the panel. Chapters change ground; inside a chapter, a hairline. No shadows, no cards.
- **The night half's cut corner** (Chief, 2026-12-02): on Home and About, and on a phone where the night stacks under the day, the night panel's top-left corner is cut at 45°, 18 px (`--chamfer`). This follows the XI Lab's panel chamfer (`xi-lab-material.css`, `--lp-chamfer`), mirrored to the corner that faces the day. The bottom-left corner stays square (a cut there was tried the same day and taken out at Chief's request). It is a `clip-path`, so nothing moves and nothing repaints.

## Motion

| What moves | How | What it says | Reduced motion |
| --- | --- | --- | --- |
| The light | Ground and ink cross over, 0.6 s, `cubic-bezier(.19,1,.22,1)` | You changed mind | At once |
| The arrival (`arrival.js`, Chief 2026-12-02; polished to about 1.5 s the same day) | Once a visit, on the first page except the Archive. The Xi eye starts as one closed line, and its lids part into the mark (0.48 s) while the faces and the photograph arrive. The veil then splits along the eye's line, carrying the lids away (0.52 s), so the page is seen through the opening eye. On a hinge page the night half slides in and the sentence rises across it, day line then night line. About 1.5 s in all; structural moves on the Archive flight's in-out curve, words on the house ease-out. It waits for no more than 1.4 s, and a CSS failsafe lifts it at 4 s | Seeing: the site opens with an eye, and the first look is the finished page, never a font swap | Never plays |
| A page | Fades in, 0.3 s (0.6 s when the light changes) | Arrived | At once |
| Rail hover | Grey → ink, 0.2 s | Available | Same, no transition |
| The dot | A 4 px ink dot grows in the margin left of a label, 0.35 s: on the current page and project, and on any nav item or button under the pointer or focus. It replaces every underline | This one | At once |
| The arrow (Chief, 2026-12-04) | On hover or keyboard focus of an outside link, the ↗ leaves through its top-right corner and returns from the bottom-left, clipped by its own box, once, 0.62 s | It opens elsewhere | Holds still |
| Riffle (the Lab's `core-riffle`) | On hover, focus or a touch press, each letter of a nav or button label runs through the word's own letters (4–6 turns, 0.045 s each, 0.03 s apart, left to right) and lands on itself, in the accent while it runs; letters keep their widths | Alive, ready | Nothing riffles |
| Archive · Field | Scroll through depth, drag with momentum, cursor lean ±120 px; a click flies 1.2 s `cubic-bezier(.771,.029,.189,1.007)` and the panel wipes in 0.45 s | This one | Opens as the Slider; flights are instant |
| Archive · Slider (`slider.js`, Chief 2026-12-05) | One row of the 25, flush edge to edge, in order. The still at the middle is full size and its neighbours 0.56, the size following the row's position (a cosine across one still, so the middle lingers). Drag (momentum over the last 100 ms, at most three stills a flick), wheel (a notch is one still; a trackpad moves with the fingers), arrow keys, Home/End, Tab or a click on a neighbour bring one to the middle; a critically damped spring settles it in about half a second, never past. A click on the middle still opens its template. Its words (name, line, Open the template) rise in under it, 0.5 s, only once the row is still | This one, next | Moves at once; the words show at once |
| Photography | The second card of a pair rises 1.15× as fast; the picture drifts ±5.5 % in its frame; captions ink in from 0.1 | They settle at the middle | Still |
| Map | The map's frame follows the view, 0.35 s | Where you are | No transition |
| The photograph preview (`lightbox.js`, Chief 2026-12-07) | In an album, a click opens the photograph alone, as large as the window allows, over a veil of the page's own ground (92 %). The veil and photograph come in 0.42 s; they go in 0.26 s. One word trails the pointer, Geist Mono 9 px capitals, drawn in difference so it reads on any picture: PREVIOUS over the left half, NEXT over the right, EXIT outside. The pointer stays visible and the word follows about 0.1 s behind it, closing 15 % of the gap a frame (time constant measured from the reference recording, Chief 2026-12-07). A click on a half brings that photograph in 0.38 s from its own side; the album wraps round. Exit brings the page, under the veil, to the photograph last looked at, and focus lands on it. Arrows, Escape and Tab work; the three acts are real buttons. On the page, VIEW trails the pointer the same way over every photograph on Photography (`follow.js`, one follower for all four words). On a touch screen the halves are tapped, and Exit sits in the top-right corner | This one, next, enough | The word sits on the pointer; pictures change at once |
| Scroll weight (`scroll.js`, Chief 2026-12-07) | Lenis 1.3.4 (vendored), `duration` 0.8 s, the XI "Feather" weight, on the wheel and trackpad only. Touch, keyboard and find-in-page stay native. Anchors and route changes go through it. The Archive and the photograph preview keep the wheel to themselves | Smooth, not slow | Native scroll, no Lenis |
| The theme's ridge and sun (Chief 2026-12-13, option A of three) | Top right, level with the name, 21 × 14 px with a 44 px target: a pulse line whose one beat is a mountain (high peak, saddle, lower peak), in the ink, and the dot as its sun, about 3.5 px across. Light: the sun stands over the lower peak. A click to dark sets it behind the ridge, clipped at the line, 0.62 s `cubic-bezier(.55,0,.35,1)`; to light it rises, 0.62 s `cubic-bezier(.45,0,.2,1)` (the Lab's sun curves). Hover or focus: the sun grows 1.45×, 0.25 s, the Index dot's own hover. No words on screen; named "Switch to dark" / "Switch to light" | The light of the room; the sun shows it | Up or down at once; the room changes at once |

- **The field moves on the compositor:** while the Archive moves, a card changes only its transform, opacity and visibility. Its depth order (its own z), size and picture are written once. The rest of the field recedes during focus by fading to 20 %, never by a painted wash. A card fades in only once its still is decoded, so no card is ever drawn without its picture. The window of cubes is measured from where planes really sit and from the view's own width, so cards come and go only out of sight (the flicker on clicking and closing, fixed 2026-12-01).
- **The Slider moves on the compositor too:** per frame a still changes only its transform and visibility; its size and picture are written once, and the words change by class. Stills off the screen are hidden. The middle still and its neighbours trade the small still for the large one once it is decoded. A picture cannot be dragged as a picture (that cancelled the pointer mid-drag). Measured on 2026-12-05 in headless Chrome at 1512×982 and 2× density: 268 frames of a continuous drag, p50 and p95 16.7 ms, none over 20 ms.
- **Threads** (`threads.js`, Chief, 2026-12-02): a piece that meets another names it in one line, in the voice of "( Next )": the far end's register in grey (the rail's own word), then its name in ink. They appear at a dossier's foot above Next, under a paper's line, and at the end of a note. The Notes list keeps its rows as they were (Chief, 2026-12-02: "I want more the original one"). A thread to the Archive crosses the light. No counts and no graph.
- **Nothing plays by itself:** every movement answers scrolling, dragging, pointing or a click.
- **What is refused:** readouts, counters, percentages and hints that narrate a gesture.
- **No scrollbars:** hidden everywhere (Chief, 2026-12-01). Pages still scroll natively; on Selected work the map says where you are.

## Breakpoints

| Width | What changes |
| --- | --- |
| ≤ 1240 px | The work map hides |
| ≤ 860 px | Phone layout: the rail folds into "( Menu )"; hinge pages stack day over night; Photography takes one column with half the rise; the Archive zooms out (0.45) and keeps at most 48 cards; the top bar reads, left to right: the name, the Archive's Field ⇄ Slider toggle (on the Archive), the theme's ridge, then ( Menu ); and the Slider's middle still is the screen's width less 72 px, its neighbours peeking in at both sides |
