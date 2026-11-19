# Rhine Tague — portfolio

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Existing vanilla JavaScript / ES modules and Vite. No framework or new runtime dependency is required.

## Users

Visitors exploring Rhine's software, research, and photography, including potential collaborators. The approved minimal portfolio gives these three practices balanced representation rather than turning the portfolio into a sales funnel.

## Product Purpose

Make Rhine's work, publications, photographs, notes, and contact details available to inspect. Project status and publication type remain visible; presentation is not proof of a claim.

## Capabilities and Constraints

- Serve the minimal Quiet portfolio at `/`; keep `/templates/quiet/` as a compatible entry.
- Preserve the original ocean portfolio at `/templates/ocean/`, including its design, wording, hash routes, and controls.
- Keep Quiet's styling and interaction code independent of the ocean runtime.
- Support English, German, French, Italian, Chinese, and Japanese; reuse the existing language preference. Japanese covers the portfolio, readers' navigation, Approach, gallery and Dev controls; the authored essay remains English. The shared registry also adds Japanese to the independent ocean edition without rewriting its existing locales.
- Selected work includes one Relics entry immediately after 2041, with the doctrine label “Ex-formation” and the shared localized “Visit” action at https://relics.quest/#top. Ex-formation is the core method named in Relics’ local DESIGN-Hera-Doctrine.md, not an invented aesthetic label. The six-language description now presents a developing documentation/research reference for Twin-Sparrow’s TUI and 2041 (Aurelian), including a planned manuscript-based podcast on brittle AI and self-correcting intelligence. The local audio/transcript page and Continuous Valence-Corrected Intelligence manuscript ground the subject; integration remains planned and the manuscript’s framework is a proposal, not a validated result. Quiet’s GUI and Dev Mode share the same six work records; ocean keeps its original five. Approach stays original. Cut: generic template metadata, the oversized roadmap paragraph and a special action label. Tradeoff: less roadmap detail in the portfolio row. No new card, motion, dependency, release-status change or Relics-site edit. Local-only scope; no commit/push/deployment authorization.
- Preserve original project/publication URLs, in-development statuses, album manifests, and contact information.
- The new template must not import the ocean renderer or letter-overlay runtime.
- Chief authorized this homepage migration, production checks, commit and push. Do not install dependencies or start a development server automatically.
- Keep root HTML synchronized from Quiet, and distinguish a successful push from a verified deployment.
- Chief's latest explicit exception is one optional, finite Philippine-SVG welcome sequence, replacing the inline country flag. Preserve native scrolling and fail-open/no-script content; reduced motion bypasses it. This is not resource progress and must not delay initialization or repeat on reader returns. The prior inline-flag commit/push was paused when this scope changed; Chief subsequently approved the completed welcome with its 1500ms greeting hold and authorized committing/pushing it. A push does not establish deployment.

- Chief's reload refinement: Command–R/browser reload of Quiet returns to its hero and replays eligible welcome motion; clear only the fragment, preserve the route/query, and do not alter ordinary deep links, reader returns or Back navigation. The earlier refinement removed the visible “Skip introduction” button while retaining input dismissal; the latest completion refinement below supersedes that dismissal policy, not the reduced-motion/failure safeguards. Chief subsequently authorized committing and pushing this follow-up; deployment is verified separately.

- Chief's first-paint refinement removes the hero glimpse before eligible welcome playback: reserve the existing theme ground in the head, then hand off atomically to the visible SVG cover. Keep bounded startup with independent JS/CSS fail-open; do not hide or delay portfolio initialization. Reduced motion, ordinary deep links/Back and no-script content stay native. Chief explicitly authorized committing and pushing this follow-up together with the favicon/copy and Japanese changes on 2026-10-04; deployment is verified separately.

- Chief’s welcome-completion refinement lets healthy playback complete despite ordinary keys, clicks, touch or wheel input, including module/artwork preparation. Temporarily absorb covered-page activation/scroll/Tab so unseen controls cannot operate; release listeners at completion, cancellation or fail-open. Browser/OS modifier/function-key shortcuts, route/history changes, hidden-page departure, reduced motion and independent deadlines remain available. Preserve source art, sequence, 1500ms greeting hold, 3350ms nominal play time and native portfolio initialization. Cut: input-as-skip. Tradeoff: page controls wait for the bounded welcome; no modal/inert/body overflow lock or new runtime. Released in 2891356; push is not deployment evidence.

- **Current requirement — no flag welcome; retain the hero reveal:** Chief removed the flag loading/welcome again. Reinstate `01dcb1a`'s standalone hero aperture and readable text settle, with no greeting, page cover or input guard. Keep the existing reduced-motion, immediate-interruption and startup/failure fallbacks. Update the English description to “I design, build software, study how systems reason, and make photographs.” Keep Design as an independent practice, not only software design; reflect it in all six localized descriptions and homepage metadata. Cut: the welcome and its wait; tradeoff: the photo alone briefly opens from a window. No layout, heading, asset or dependency change. Commit/push and deployment are separate gates.

- **Superseded requirement — restore the original welcome:** Chief asked to retrieve the flag loading animation and related sequence. Recover the implementation from `ee57d15`: supplied flag drawing → device-local Filipino greeting with localized supporting text → full 1500ms greeting hold → cover fade → horizontal hero reveal. Preserve first-visit/reload eligibility, native reader/Back behavior, reduced-motion/no-script and startup/active failure safeguards. This reinstates the original brief ordinary-input wait during the welcome, not the standalone reveal's immediate input behavior; no new dependency, asset, loader progress or scroll owner. Current source classifies 00:00–11:59 as morning, 12:00–17:59 as afternoon, and 18:00–23:59 as evening; the older 05:00 prose below is historical, not the recovered runtime rule. Commit/push and hosted deployment are separate gates.

- **Superseded removal/standalone experiment:** Chief removed the loading/page animation (2026-10-31): no welcome cover, page-wide prepaint ground or timed greeting. Chief's follow-up retains the hero reveal alone: the existing Swiss photograph opens horizontally over 1100ms while the readable headline/body settle. A head-only hero mask prevents first-frame flashing, with a 900ms startup budget and independent 2200ms CSS fail-open; slow/missing enhancement or image decode stays static. Native input always wins, reduced motion/no-script/deep-link/Back paths remain static, and no flag/welcome dependency returns. Cut: welcome-to-hero completion coupling and all page-input guards. Tradeoff: the photo can briefly begin as a small window, but the rest of the page is immediately usable. Commit/push and deployment remain separate gates. The older welcome/greeting entries are historical.

- Chief approved one welcome greeting selected once from the visitor device’s local hour: 05:00–11:59 “Magandang umaga!”, 12:00–17:59 “Magandang hapon!”, 18:00–04:59 “Magandang gabi!”. Primary text stays Filipino; the supporting morning/afternoon/evening welcome follows the selected EN/DE/FR/IT/ZH/JA locale. No geolocation/IP service, permission, live clock, stored time preference or added animation. A playing greeting stays fixed across a time boundary; a new eligible welcome samples again. Keep deterministic generic static/invalid-clock fallback and all source-art/timing/input-guard/failure/reduced-motion invariants. Cut: one fixed greeting, not an added caption. Tradeoff: the configured device clock/time zone may be inaccurate. Local-only integration; commit/push and deployment are separate gates.

- Chief requested the Dev Mode hover accent on Quiet's header navigation. Reuse the existing theme-aware --accent for all six links on hover and keyboard focus; retain neutral rest, underline/focus outline, 44px targets, native routes, translations and wrapping. Dark stays #fb923c, light stays readable #b94708. No palette/layout change, filled nav treatment, persistent section state or ocean change. Chief explicitly authorized commit/push when verified; deployment is a separate gate.

- Chief requested one original adaptation of XI Lab's Reveal Hero, integrated after Quiet's welcome rather than copying the component. The real object is the welcome-to-inspectable-hero handoff: the existing Swiss photograph opens from a small horizontal window to a horizon strip, then full frame over 1100ms, while headline/body settle by 8/4px without hiding text. Prepare paused first frames while the greeting's cover is still opaque immediately before its existing 150ms exit; play only from successful actual welcome completion. Preserve the flag/greeting/1500ms hold, hero layout/type/copy, neutral themes and native controls. Cut: Lab full-viewport takeover, scale dip, dark overlay, SplitText, hardcoded text delay and additional dependencies. Tradeoff: a brief photographic arrival after the welcome, not another input lock. Any hero-stage interaction/route/resize/visibility/reduced-motion/language/Dev change settles it; unready images or absent/late modules keep the static page. Chief explicitly authorized committing and pushing this hero-arrival refinement after verification; hosted deployment remains a separate verification gate.

- Chief requested a white favicon chevron in dark browser/system appearance only. Preserve its original light rendering, orange dots, geometry and fixed PNG fallback; browser preference, not Quiet's saved page theme, owns the adaptive SVG.
- Describe 2041 as a terminal workspace for companion-assisted software work, consistently in Quiet and Dev Mode; preserve its development status and lack of a public link. Chief explicitly authorized committing and pushing the combined first-paint, favicon/copy and Japanese follow-ups on 2026-10-04. A successful push does not establish deployment.

- Chief approved a mobile-only Menu disclosure and authorized thorough integration, commit and push after verification. At <=700px, keep language/theme visible in one compact row; reveal the six native section links in one left-aligned index followed by a separate View group. Reuse the existing GUI/Dev buttons and selected state; return them to their original desktop position above the breakpoint. Preserve Quiet's visual language, native scroll/history, 44px targets, translations, readers, welcome and independent ocean. No fullscreen overlay, blur, card, focus trap, scroll lock, duplicate controls or new dependency. Static links stay usable without JavaScript/with a missing enhancement. Cut: uneven always-visible mobile rows and alternate-view controls competing with the first encounter. Tradeoff: one extra tap for section jumps/Dev and in-flow expansion; Explore the work remains direct. Hosted deployment remains independently unverified.

- Chief requested label-bound square bracket feedback for Quiet's section navigation and GUI/Dev controls instead of underline, using XI Base Motion System. Use reversible browser-owned CSS transforms/opacity (240ms inward, 160ms outward, XI cubic-out), no text shift, new scheduler or dependency. Active view retains brackets at rest; keyboard keeps the global focus outline, touch/reduced motion stay immediate. Email me now matches Read the note's cardless underlined 13px action while preserving mailto/arrow/44px target. Cut: nav/view underlines and filled email chrome. Tradeoff: slight side decoration and quieter email emphasis. Mobile menu, translations, theme, welcome/hero and independent ocean remain intact. Local refinement only; commit/push and hosted deployment are separate gates.

- 2026-10-26: Chief chose the hairline draw over brackets, focus-lock corners and a prompt caret for nav hover, and asked for it on every section text action. One 1px label line draws from the start (240ms) and retracts to it (160ms); resting-underlined actions keep their muted line beneath. Brackets stay only on the selected GUI/Dev view and never respond to hover or focus; GUI/Dev hover draws the same hairline, so hover no longer looks like selection. The note reader drops its 'Written in English' meta label. A yellow variant (ink hover text, 2px #f5c857 line) shipped in d0af386 and Chief reverted it the same day: hover keeps the orange accent and the 1px line. Cut: nav brackets and snap-on text underlines in GUI sections. Tradeoff: one more span per action label. Prose links and Dev Mode unchanged. Local change; commit, push and deployment are separate gates.

- 2026-10-27: Return to GUI joins the hairline grammar; Run, inside the Dev terminal, drops its snap underline for the terminal's colour-only hover. Preserved boundary: the terminal keeps its own feedback rather than borrowing the GUI line. Cut: the shared `.text-control:hover` underline.

- 2026-10-27: Chief replaced the sun/moon theme icons with XI Pro Motion Lab's sun-horizon mark and its motion: the sun sets behind a horizon that never moves for dark and rises for light. Fidelity lane: adaptation of the lab's exact geometry and timing to Quiet's theme button and `data-theme`; no new dependency. Cut: the separate moon icon. Tradeoff: the dark state reads as a sunset rather than a moon.

- Chief approved Ellipsis-informed Dev path display labels (`~/help`, `~/ls --work`, `~/relics --open`) for shortcuts/result links instead of underlines, preserving the finite commands, names/statuses, native destinations, header brackets and unavailable-work truth. Actual commands remain disclosed by tooltips/accessible labels/help/echo; display syntax is not a filesystem. Dev's desktop ID rail expands to 22ch and stacks on mobile; real links retain 44px targets and visible focus. The native language picker's enclosing focus rectangle becomes an accent underline, with a system outline in forced-colors and no blur/custom picker. Cut: Dev underlines and the select's normal-color focus frame. Tradeoff: a wider Dev rail and display labels distinct from typed grammar. Chief authorized thorough verification, commit and push; hosted deployment remains separate.

## Brand Commitments

Rhine Tague is a designer, photographer, and researcher based in the Philippines. Work is a form of inquiry: building to understand, preserving provenance and uncertainty, and making systems inspectable. Photography is part of that practice, not stock decoration.

The user approved Ellipsis's label/content structure and hairlines, Conductor-informed neutral themes, and one Readman-inspired wide photograph. This applies to the default Quiet portfolio and its readers, not to the preserved ocean edition.

The user additionally requested concise, simple, pragmatic section wording, grounded in existing work and personal principles. New wording must not invent experience, credentials, research validation, or commercial results.

Chief supplied his LinkedIn About text and clarified that design is the foundation of his creative work, imagination and software building. Quiet's About now connects AI engineering, causal reasoning and research tools, gives design its own central paragraph, and keeps explainable/remembering/causal intelligence as a direction being built toward—not a completed capability claim. Sources, evidence, uncertainty, correction and human judgment remain explicit. This copy refinement applies across all six Quiet languages; the English essay, original ocean copy and hero introduction remain unchanged. Chief authorized committing and pushing it with the cardless hero-action refinement on 2026-10-04; deployment is verified separately.

## Evidence on Hand

- `src/data.js`: project/research/album/contact records and authored archive essay.
- `src/i18n.js`: established content, language registry, and translation behaviour.
- `public/img/`: existing portfolio photographs supplied by the user.
- User-supplied Ellipsis and Readman local capture bundles and Conductor screenshot.

## Product Principles

- Let the visitor inspect work rather than rely on claims about it.
- Keep research proposals distinguishable from established results.
- Use concise language without erasing meaningful uncertainty.
- Make the work directly readable; preserve the earlier ocean edition without making it the default.

## Accessibility & Inclusion

Keyboard-operable controls, visible focus, contrast-aware themes, readable mobile layouts, native scrolling, reduced-motion support, and a useful English page when JavaScript is unavailable.
