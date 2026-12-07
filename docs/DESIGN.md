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
- **Hierarchy**: inside a Lesson workspace, the `<h1>` sits above both panes in `.lesson-rail` / `.lessonRail`, larger than the pane `<h2>` headings (`Tutor`, `Widget`, `Workspace`, `Pinned comparison`) and Widget `<h3>` headings.
- **Brand mark (`assets/diversified-logo.png`, `lib/brand-mark.ts`)**: dark slate rounded square (`#0c1926`, `#526a7d` border), horizontal baseline, three ascending cyan bars (`#93d6e3`), and a highlighted fourth mint bar (`#8ee1c8`) inside a subtle cyan frame, paired with monospace `Diversified`. Generated `icon.tsx`, `apple-icon.tsx`, and `opengraph-image.tsx` use the same mark and static Geist Mono `.woff` cuts in `assets/fonts/`.

---

## 4. Layout & Components

- **Site header**: sticky `54px` (`--bar-height: 3.35rem`) `--surface-panel` bar with translucent `oklab` fill, crisp `1px` `--line` rule, unclipped `Diversified` brand link, Topics `popover="auto"` menu (CSS Anchor Positioning + `getBoundingClientRect()` fallback), navigation links, icon theme toggle, and account control (a plain **Sign in** link signed out; a `1.75rem` monogram or photo avatar signed in, opening a `popover="auto"` panel with name, email and **Sign out**, anchored to the avatar's end edge with the shared `use-anchored-popover` fallback; a same-size placeholder while the first check runs when `html[data-auth="likely"]`). The small-screen menu carries the same control in its own Account section.
- **Sign-in dialog and page** (`app/_auth/`): one panel, drawn in a native modal `<dialog>` (a full sheet below `48em`, a `26rem` `--surface` card with `--shadow-popover` above) and on `/sign-in` (the same card on the page). It has the brand mark, a `--text-h3` mono title, and full-width `--target`-high provider buttons with each provider's own mark: Google's and Microsoft's keep their colours in both themes, while Apple's and GitHub's follow `currentColor`. Then a ruled "or", a `1rem` email field, and a primary **Continue with email**. A "Last used" tag sits on the method used last. The code step is one `inputmode="numeric" autocomplete="one-time-code"` field drawn as six `--surface-raised` cells (monospace, `1ch` letter-spacing), with the address in bold, a tabular-figure **Resend code (0:27)** countdown and **Use a different email**. Errors are `--loss` text tied to the field, or a bordered banner for the whole panel. Results confirm in a bottom-centre toast (`role="status"`).
- **Browsing shell**: `80rem` (`1280px`) `.page-shell` with fluid side gutters, balanced hero grid (`minmax(0, 1.15fr) minmax(0, 0.85fr)` from `60em`), terminal-pane `LessonGuideFrame` preview, framed Topic and Lesson cards, and `--surface-panel` footer pairing `NOT_ADVICE_NOTE` with the theme switch.
- **Lesson workspaces (`56rem` × `36rem` desktop threshold)**: both pilot Lessons (`PilotWorkbenchShell`) and non-pilot Lessons (`SplitWorkspace` / `EngineWorkspace` / `PresentValueWorkspace`) render a compact `.lesson-rail` above level `1px`-bordered workbench panes (`--surface`) with `--surface-panel` title bars, icons, `0.8rem` keyboard-accessible splitter (ArrowLeft/Right, Home/End, Enter/double-click reset), independent pane scrolling, and mobile Jump links below the desktop threshold.
- **Modern controls**: cross-browser range sliders rendered with `--range-pct` track fills, `appearance: base-select` (with `appearance: none` fallback), `:has(> input:checked)` choice cards that never shift siblings, semantic `gain` / `loss` feedback banners, and container-queried responsive tables.
- **Motion & Forced Colors**: smooth scroll, transitions, and popover `@starting-style` live inside `@media (prefers-reduced-motion: no-preference)`; `scrollbar-color` is never transitioned; `@media (forced-colors: active)` preserves active states, bars, tracks, status meters, and focus rings.
