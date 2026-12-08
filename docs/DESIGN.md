# Diversified — Design Spec

Version 3.0 · 2026-12-07
`WIDGETS.md` documents Widget behavior and calculations.

This file is the source of truth for how **Diversified** looks and behaves visually across the site chrome, layout, typography, color system, controls, and Lesson workspaces. Product vocabulary follows `../GLOSSARY.md`: **Diversified**, **Topic**, **Lesson**, **Lesson status** (`Available` / `In progress`), **Lesson workspace**, **Key idea**, **Checkpoint**, **Final assessment**, **Kiran Bakes**, **Cast**, **Widget**, **Widget palette**, and **Tutor**.

---

## 1. Design direction

- **One terminal-inspired financial workbench.** Following the approved direction in [Issue #13](https://github.com/SiddharthMuramkar/diversified/issues/13) and [Issue #12](https://github.com/SiddharthMuramkar/diversified/issues/12), every page on Diversified—header, landing page, Topics catalog, About page, Lesson previews, non-pilot Lessons, and pilot Lessons—shares one close-valued blue-black surface system, `1px` cool borders, compact monospace type hierarchy, crisp pane framing, and sparing accent color with a clear job.
- **Dark-first, with an equal Light counterpart.** Dark is the default theme (`#050e17` canvas, `#081522` panes/cards, `#0c1926` title rails), accented with crisp cyan (`#93d6e3`) and mint (`#8ee1c8`). Light (`#eef3f7` canvas, `#fbfdff` cards, `#f3f7fa` title rails, `#0c6077` cyan-teal accent, `#12664c` mint gain) preserves identical contrast and structural framing.
- **Unified monospace clarity.** Typography across chrome, headings, Tutor copy, controls, statements, and figures runs in **Geist Mono Variable** (`@fontsource-variable/geist-mono`, plus geometric monospace system fallbacks) with `tabular-nums` on every number.
- **Modern web platform foundations.** Built with `@layer reset, tokens, base, layout, components, widgets, utilities;`, logical properties, `color-mix(in oklab, ...)`, native `popover="auto"` with CSS Anchor Positioning + fallback, `appearance: base-select` (with graceful degradation), custom cross-browser range controls driven by `--range-pct`, `:has(:checked)` tactile choice cards, container queries, and `@media (forced-colors: active)` support.

---

## 2. Color and surfaces

### 2.1 Site tokens (`@layer tokens`)

All colors are CSS custom properties defined in `@layer tokens`.

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--bg` | `#050e17` | `#eef3f7` | Outer canvas, `<meta name="theme-color">` |
| `--surface` | `#081522` | `#fbfdff` | Cards, workbench panes, Widget shells, popovers |
| `--surface-panel` | `#0c1926` | `#f3f7fa` | Title rails, composer bar, recessed panels, footer band, sticky `<thead>` |
| `--surface-input` | `#0e1d2b` | `#f9fcfe` | Control wells, inputs, `<select>`, resting choice cards |
| `--surface-raised` | `#172839` | `#e3edf3` | Hover fills, active toggles, selected choice cards |
| `--raised` | `#172839` | `#e3edf3` | Alias of `--surface-raised` for existing component styles |
| `--line` | `#273745` | `#c7d6e1` | `1px` structural borders, dividers, tracks |
| `--line-strong` | `#526a7d` | `#677b91` | Operable borders, secondary buttons, splitter grips, empty marks |
| `--text` | `#c9dbe6` | `#172e41` | Primary ink |
| `--muted` | `#8da3b6` | `#4b6073` | Secondary ink, labels, metadata |
| `--accent` | `#93d6e3` | `#0c6077` | Primary CTA, focus ring, active nav/step rule |
| `--accent-hover` | `#b6e6f0` | `#084b5e` | Primary CTA hover |
| `--on-accent` | `#050e17` | `#ffffff` | Ink on `--accent` |
| `--link` | `#93d6e3` | `#0c6077` | Inline links and filing links |
| `--link-hover` | `#bef5ff` | `#06465c` | Hovered links |
| `--chart-2` | `#6ea8bd` | `#3f6387` | Completed step indicator |
| `--gain` | `#8ee1c8` | `#12664c` | Mint learner/Available/positive feedback accent |
| `--loss` | `#ffa0ad` | `#a32b42` | Coral negative/error feedback accent |
| `--warn` | `#f3bc89` | `#875214` | Amber warning/risk accent |
| `--scrollbar-track` | `#081522` | `#e3edf3` | Root and pane scrollbar track |
| `--scrollbar-thumb` | `#526a7d` | `#677b91` | Root and pane scrollbar thumb |

### 2.2 Harmonized Widget palette (`.widget-shell`)

| Token | Dark (default) | Light | Semantic job |
|---|---|---|---|
| `--widget-primary` | `#93d6e3` | `#0c6077` | Live learner-controlled input, active series, primary highlight |
| `--widget-reference` | `#749ec2` | `#3b5d8f` | Fixed baseline or reference comparison (distinct hue/lightness from primary and gain) |
| `--widget-gain` | `#8ee1c8` | `#12664c` | Positive signed change (`--gain`) |
| `--widget-loss` | `#ffa0ad` | `#a32b42` | Negative signed change (`--loss`) |
| `--widget-risk` | `#f3bc89` | `#875214` | Risk, volatility, or caution (`--warn`) |
| `--widget-alt` | `#b2a8ff` | `#5848b8` | 4th chromatic series when needed |

Rules:
- Never rely on color alone: signed changes include `+` / `−` (Unicode U+2212), feedback banners include `✓` / `!`, and status tags pair dots/text.
- Dynamic tints use `color-mix(in oklab, ...)` so neutrals stay free of hue drift.
- Contrast minimums enforced automatically in `test/tokens.test.ts`: `--text` ≥ 12:1 on canvas/surface, `--muted` ≥ 5.5:1, `--line-strong` ≥ 3:1, `--on-accent` on `--accent` ≥ 7:1, accents/links/widget tokens ≥ 4.5:1 on surfaces.

---

## 3. Typography & Brand Mark

- **Family**: `"Geist Mono Variable", ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace`.
- **Floor**: strict `0.8125rem` (`13px`) minimum everywhere; tabular figures (`font-variant-numeric: tabular-nums`) on numbers, tables, readouts, and `<time>`.
- **Hierarchy**: on every Lesson page the `<h1>` is the Lesson title, the last step of the Lesson bar's breadcrumb trail (§4.1), above the panes and larger than the pane `<h2>` headings (`Tutor`; in the pilot Lessons each Widget pane's title, the name of its Widget or `Pinned view`; `Workspace` in other Lessons) and the Widget `<h3>` headings.
- **Brand mark (`assets/diversified-logo.png`, `lib/brand-mark.ts`)**: dark slate rounded square (`#0c1926`, `#526a7d` border), horizontal baseline, three ascending cyan bars (`#93d6e3`), and a highlighted fourth mint bar (`#8ee1c8`) inside a subtle cyan frame, paired with monospace `Diversified`. Generated `icon.tsx`, `apple-icon.tsx`, and `opengraph-image.tsx` use the same mark and static Geist Mono `.woff` cuts in `assets/fonts/`.

---

## 4. Layout & Components

### 4.1 Page frame

- **Site header**: sticky `--surface-panel` bar with translucent `oklab` fill, crisp `1px` `--line` rule, unclipped `Diversified` brand link, Topics `popover="auto"` menu (CSS Anchor Positioning + `getBoundingClientRect()` fallback), navigation links, icon theme toggle, and account control (a plain **Sign in** link signed out; a `1.75rem` monogram or photo avatar signed in, opening a `popover="auto"` panel with name, email and **Sign out**, anchored to the avatar's end edge with the shared `use-anchored-popover` fallback; a same-size placeholder while the first check runs when `html[data-auth="likely"]`). The small-screen menu carries the same control in its own Account section. It is `--bar-height: 3.35rem` (about `54px`) on most pages. On Lesson pages it is one `2.75rem` row (`--lesson-site-bar-height`, which `--bar-height` follows there), with its rule drawn as a `0 1px 0` shadow so the row keeps its full height.
- **Lesson bar** (`app/_topics/lesson-bar.tsx`, every Lesson page): one `2.75rem` row (`--lesson-bar-height`). A breadcrumb trail ends in the Lesson title, the `<h1>`, and position, minutes and status sit as a quiet tag at the inline end. A container query on the bar wraps it when narrow. With the site bar it puts the panes `90px` down at laptop widths.
- **Sign-in dialog and page** (`app/_auth/`): one panel, drawn in a native modal `<dialog>` (a full sheet below `48em`, a `26rem` `--surface` card with `--shadow-popover` above) and on `/sign-in` (the same card on the page). It has the brand mark, a `--text-h3` mono title, and full-width `--target`-high provider buttons with each provider's own mark: Google's and Microsoft's keep their colours in both themes, while Apple's and GitHub's follow `currentColor`. Then a ruled "or", a `1rem` email field, and a primary **Continue with email**. A "Last used" tag sits on the method used last. The code step is one `inputmode="numeric" autocomplete="one-time-code"` field drawn as six `--surface-raised` cells (monospace, `1ch` letter-spacing), with the address in bold, a tabular-figure **Resend code (0:27)** countdown and **Use a different email**. Errors are `--loss` text tied to the field, or a bordered banner for the whole panel. Results confirm in a bottom-centre toast (`role="status"`).
- **Browsing shell**: `80rem` (`1280px`) `.page-shell` with fluid side gutters, balanced hero grid (`minmax(0, 1.15fr) minmax(0, 0.85fr)` from `60em`), terminal-pane `LessonGuideFrame` preview, framed Topic and Lesson cards, and `--surface-panel` footer pairing `NOT_ADVICE_NOTE` with the theme switch.

### 4.2 Lesson workspace

Every Available Lesson opens a Lesson workspace: the Tutor beside the Lesson's Widgets, in level `1px`-bordered panes (`--surface`) with `--surface-panel` title bars and icons, under the Lesson bar. It is designed at `1512 × 860` and `1728 × 1000` CSS pixels (14- and 16-inch laptops).

**Pilot Lessons** (`PilotWorkbenchShell`, `app/pilot-workbench.module.css`). The values below are starting values from the pane prototype (#42), held in named constants and custom properties so a change is one line.

- **Pane model.** The Tutor pane beside one or two Widget panes, the top pane and the bottom pane, never more (ADR 0004). A Widget pane holds a live Prepared Widget, a live Composed Widget, or a Pinned view. The Lesson's data names its opening pane or panes (`lib/pilot/lesson-data.ts`); both pilot Lessons open with one. When the top pane closes, the bottom pane moves up and takes the full height. With no pane open, the Widget column shows the "Widget closed" card and "Reopen Widget", which brings back the last Widget the learner closed as they left it, or the Lesson's opening pane when there is none. A late Tutor reply is judged against the panes the learner had when they asked: a pane the learner has since closed is never filled in again by itself (the request arrives as an offer), and with every pane closed the offer waits in the card.
- **Splits.** The Tutor starts at `40%` of the width and two Widget panes at `50 / 50` (`OPENING_SPLIT` in `lib/pilot/workbench.ts`). The server render already lays the panes out at that split. `0.8rem` dividers (`role="separator"`) move by pointer or keys: ArrowLeft/Right or ArrowUp/Down by `36px`, Home/End to the limits, and Enter or double-click back to the opening split. The Tutor keeps at least `20rem`, the Widget column `22rem`, and each Widget pane `10rem`. Splits are not saved.
- **Side by side** from `@media (min-width: 56rem) and (min-height: 40rem)`, so a `1280 × 650` window keeps the panes side by side and `1280 × 600` stacks. The page is one `100dvb` tall and each pane scrolls on its own.
- **Stacked** below that: Tutor, top Widget pane, bottom Widget pane, in one document scroll, without dividers. Each title bar gains a row of jump links ("Jump to ⟨pane title⟩ ↓", "Back to Tutor ↑") that follow the panes as they come and go. A pane that enters never scrolls the page.
- **Pane chrome.** Each pane has a `2.75rem` title bar (`--wb-title-bar`) with its title, the name of the Widget it holds ("Trent’s statements", "Sale timing", a Composed Widget by its blocks) or `Pinned view` (`lib/pilot/pane-titles.ts`), then pin and close as `1rem` stroke icons (`--wb-icon`), muted until hover or focus, in `2.75rem` targets (`--wb-hit`). Each icon has a tooltip on hover and keyboard focus, which Escape dismisses. Their names are "Pin this view" and "Close ⟨pane title⟩"; when pinning would replace the Pinned view below, the tooltip says so and describes the button. Panes are labelled regions (`<section aria-labelledby>`). Offers, close questions and "Reopen Widget" use the quiet button (`.quietButton`): a small drawn chip inside a `2.75rem` target. A pane's messages (an offer, the Tutor's pin prompt, a notice) sit at the top of its body and stay there while the learner scrolls the pane (`.paneFeedback`, `position: sticky`; stacked, under the site bar); the pane keeps a scroll padding of their height so a control taking focus is never scrolled under them. Offers and the pin prompt are groups labelled by their own words.
- **Markers.** Each Tutor message that changed a Widget pane or asked about one carries a small chip beside its `Tutor` label naming what happened: "Opened" or "Opened below", "Replaced", "Replaced above" or "Replaced below", "Folded away", "Asked before closing", "Offered" (or "Offered above" / "Offered below"), "Suggested a pin", "Marked a figure" (`selectMarker` in `lib/pilot/workbench-state.ts`, `app/pilot-pane-marker.tsx`). A message that changed nothing has none. While its pane is open and still shows what the message left there, the marker is a link named "⟨what happened⟩. Go to the ⟨top|bottom⟩ Widget pane." that moves focus to that pane's scroll region; afterwards it stays as a disabled link ("That pane is no longer open."), so focus on it never moves. "Folded away" is text. Changes use the accent chip, questions and offers the warn chip, markers that lead nowhere the muted one; in forced colours they are drawn in system colours, dashed when they lead nowhere. The conversation log does not read markers out: the polite live region already announced the change. Panes grow out of markers and fold back into them (§4.3).
- **Replies land in view.** Side by side, when a Tutor reply lands, the Tutor pane (never the page) scrolls so the new message shows from its start, and to its end with any close question when it fits, before a Widget pane grows out of its marker. A learner who scrolled up to read earlier messages is left where they are, and focus never moves. Stacked, only the page scrolls, so nothing moves.
- **Undo.** A message whose change the Tutor made by itself, replacing an untouched Widget or folding away an untouched pane, carries a quiet "Undo" (`.quietButton`) beside its marker, described by what it brings back. It brings the pane back as the learner had it, in its place (a folded top pane returns on top and the other moves down). It is offered only for the latest automatic change to that pane and only while the workspace still shows what the Tutor left there; once the learner or the Tutor changes that pane again, or a pane opens or closes after a fold, the button gives way to a quiet line ("Can no longer be undone"), and after an undo to "Undone". An offer or a close question needs no undo. Undo is the learner's action: it goes through the same commit point and motion as any change, the polite region announces it ("Undone. …"), it counts for the late-reply rule, and it is recorded as `undone` under the Tutor's turn ID. Focus stays where the button was, on the line that replaces it.
- **Saved notes panel.** "Saved notes · N" in the pilot Lesson bar opens a labelled non-modal panel (a `<dialog>` opened with `show()`, `app/pilot-saved-notes-panel.tsx`) over the Widget column: the sheet is `min(25rem, 100%)` (`--notes-panel-inline-size`) at the column's inline end, the panes beneath are dimmed and inert, and the Tutor stays usable. It lists notes newest first, each with its caption, an editable line of up to 140 characters, "Open beside" and "Delete". Escape, its close button or a click on the dimmed column closes it and returns focus to the button. Stacked, it overlays the Widget panes and opening it scrolls it into view. Notes are kept per Lesson in browser storage (`lib/pilot/saved-notes.ts`). Open tabs of a Lesson take turns at storage under one Web Lock per Lesson (`navigator.locks`, where the browser has it): each turn merges what another tab wrote before writing, so a note pinned or deleted in either tab is kept. Pinning stops at 50 notes; nothing is ever dropped to stay under it, so two tabs pinning at once can go past it, and then pinning asks the learner to delete enough notes first.
- **Widths.** Widgets fill their pane: the pilot Widget card has no width cap, and the `760px` shell maximum belongs to engine Lessons' `.widget-shell` (`WIDGETS.md` §3). Each pane body is a size container named `pane`; container queries arrange wider panes (the statement controls beside the readout from `46rem`, the sale-timing events beside the cutoff table from `44rem`, grouped composed blocks side by side from `40rem`). The Tutor's reading measure is `64ch` (`--wb-tutor-measure`), never more than about `68ch`.

**Other Lessons** (`SplitWorkspace` for the engine Lessons and present value): the Tutor beside one Workspace pane, side by side from `@media (min-width: 56rem) and (min-height: 36rem)` and stacked again when the frame is narrower than `52rem` (`@container lesson`), with the same dividers and jump links. Their split is saved in the browser (`diversify-tutor-width-v2`).

### 4.3 Controls, motion and forced colors

- **Modern controls**: cross-browser range sliders rendered with `--range-pct` track fills, `appearance: base-select` (with `appearance: none` fallback), `:has(> input:checked)` choice cards that never shift siblings, semantic `gain` / `loss` feedback banners, and container-queried responsive tables.
- **Motion & Forced Colors**: smooth scroll, transitions, and popover `@starting-style` live inside `@media (prefers-reduced-motion: no-preference)`; `scrollbar-color` is never transitioned; `@media (forced-colors: active)` preserves active states, bars, tracks, status meters, and focus rings, and redraws the pane icons' hover plate, tooltips, quiet buttons and markers in system colours.
- **Widget pane motion** (pilot Lessons; planned by `lib/pilot/pane-motion.ts`, run by `app/widget-pane-motion.ts`, styled in `app/widget-pane-motion.css`). The values are starting values from the pane prototype (#42), each one custom property on `:root`.
  - **What moves.** Every change that adds, removes or replaces a Widget pane, whatever caused it (a Tutor reply, the learner, Saved notes), runs as one same-document View Transition when the browser has them. A pane that arrives grows out of the marker of the message that brought it; a Widget the Tutor replaces grows out of its new marker over the old one, which fades; a pane that leaves folds back into a marker (the message's "Folded away", or the marker that led to it); the other pane moves and resizes to make room. A marker lends its place only when at least half of it is on screen, and never under reduced motion. A pane with no marker in view scales from `0.96` and fades. Only a pane that is at least partly in the window grows out of or folds into a marker: in the stacked layout a new bottom pane usually lands below the window, so the marker's ghost just fades, the pane scales and fades in where it is, and the page does not scroll.
  - **Timing.** Opening or changing: `--pane-open-duration: 400ms` on `--pane-open-easing`, a `linear()` spring with a little bounce (0.15). Closing or folding away: `--pane-close-duration: 280ms` on `--pane-close-easing`, a spring that settles without bounce. Fades are linear, never on the spring.
  - **What animates.** Only the transition's pseudo-elements: transform, opacity and each pane's clipping box. A pane's content is clipped at its top left, never stretched or reflowed, and its edge is redrawn on the box; a pane that keeps its Widget does not crossfade with itself. During a transition the grid has already changed, so the remaining pane's height is animated by its transition box.
  - **The page stays live.** The root takes no part, so everything else is live and clickable under the transition, and the transition is clipped so it never covers the composer or the sticky site bar. A panel open over the Widget column (Saved notes) stays above the panes.
  - **Reduced motion.** A crossfade of `--pane-fade-duration: 120ms`: nothing moves, and no pane grows out of a marker.
  - **Without View Transitions.** A new pane enters from `@starting-style` (opacity `0`, scale `0.97`, with discrete `display`), and the column's three row tracks interpolate between one pane (`1fr 0rem 0fr`) and two (the split as fractions) while nobody drags the divider. A pane that leaves goes at once. With reduced motion the change is instant.
  - **In place.** A Widget that changes in its own pane with no new marker (an offer the learner accepts there, a Pinned view shown over an untouched Widget) is committed at once and fades in over `200ms`, so what the learner pressed answers at once.
  - **Focus.** Focus and the unsent draft never move; only when the focused element leaves with its pane does focus go to the remaining pane's region, or to "Reopen Widget" when none is left. The polite live region still announces each change. A change during a transition skips the running one to its end and starts from what is on screen, so nothing is left half drawn.
