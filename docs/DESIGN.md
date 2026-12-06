# Diversify — Design Spec

Version 2.1 · 2026-12-06
`WIDGETS.md` documents Widget behavior and calculations.

This file is the source of truth for how Diversify looks and behaves visually across the site chrome, layout, typography, color system, controls, and Lesson workspace. The product vocabulary is in `../GLOSSARY.md`: **Diversify**, **Topic**, **Lesson**, **Lesson status** (`Available` / `In progress`), **Lesson workspace**, **Key idea**, **Checkpoint**, **Kiran Bakes**, **Cast**, **Widget**, **Widget palette**, and **Tutor** are written as they are there, capitalised, in this file and on every page. When existing code and this file disagree, this file defines the target visual standard for the implementation pass.

---

## 1. Design direction

- **Serious, framed, and tactile.** Diversify should feel like a calm, high-craft modern finance workbench paired with an editorial textbook: framed `1280px` reading proportions, distinct elevated and recessed surface tiers, crisp `1.5px` borders, soft multi-layered depth shadows, and restrained `150ms–200ms` transitions. No playful pills, no neon glows, no emoji in UI, no decorative illustrations.
- **Dark-blue first, with an equal Light theme.** Dark is the default theme, built on Diversify's deep-navy base (`#05101C`) and signature brand blue (`#22396F`), accented with luminous cobalt (`#6D93FF`) rather than harsh pure-white chrome or clashing pastel accents. Light mode (`#F6F8FC` canvas with `#FFFFFF` elevated cards and `#2343D6` cobalt primary) is a full, equal counterpart.
- **Two voices, cleanly separated.** All page headings, hero display typography, wordmark, navigation, cards, controls, tables, and numbers speak in **Geist Variable** (sans-serif, with `tabular-nums` for figures). **Newsreader Variable** (serif, roman and genuine italic) is reserved exclusively for the **Tutor's voice**—authored explanations and the Tutor preview pane—so anyone glancing at the screen distinguishes editorial explanation from interactive tool immediately.
- **Modern web platform foundations.** Built with explicit CSS cascade layers, logical properties, `color-mix(in oklab, ...)`, native `popover` with CSS Anchor Positioning (plus fallback), `appearance: base-select` (with graceful degradation), custom cross-browser range controls, `:has(:checked)` tactile choice cards, CSS Subgrid, container queries, and complete `@media (forced-colors: active)` support.
- **Widget rendering boundary (intentionally open).** This spec locks the **color tone, surface scheme, typography voice, and contrast standards** that Widgets inherit so the whole site feels unified. How Widgets are rendered, structured internally, laid out, explained, and architected is intentionally left open for a dedicated Widget redesign pass (§6).

### 1.1 Approved workbench direction

**Project direction:** Move Diversify toward the calm, terminal-inspired workbench approved in [Decide how the Widget pane opens, resizes, and closes](https://github.com/SiddharthMuramkar/diversified/issues/13): close-valued blue-black surfaces, thin cool borders, little elevation, compact title rails, monospace-forward typography, and sparing color with a clear job. Preserve Diversify’s own identity and plain learning language; do not copy terminal branding, shell text, or unrelated window controls. The pilot is the reference for this direction. Extending it to browsing and the rest of the site is future work, not a change to those layouts in this spec pass.

**Precedence:** For the two pilot Lessons, this section supersedes conflicting Dark palette, typography, heading-size, layout, and chrome defaults elsewhere in §§1–6 and their matching checks in §§9–11. Those defaults still describe the non-pilot site until rollout. Light remains a full counterpart: use the same visual hierarchy and layout in Light. The prototype illustrates a matching Light palette; its exact colors are not part of the Dark approval. Keep §2.5’s accessibility minimums, visible focus, coarse-pointer targets, text scaling, reduced motion, and forced-color support. The legacy token-pair ratios describe their original palette, not the new Dark colors.

| Dark workbench role | Approved token |
| --- | --- |
| Outer canvas; pane fill | `--canvas: #050e17`; `--pane: #081522` |
| Title/composer rail; control fill; hover | `--bar: #0c1926`; `--well: #0e1d2b`; `--hover: #172839` |
| Noninteractive hairline; operable edge and divider grip | `--line: #273745`; `--edge: #526a7d` |
| Main ink; secondary ink | `--ink: #c9dbe6`; `--muted: #8da3b6` |
| Cyan action/focus; mint learner/confirmation accent; amber warning | `--accent: #93d6e3`; `--mint: #8ee1c8`; `--warn: #f3bc89` |

- **Chrome and type:** One compact context rail with the brand and Lesson title above the panes; quiet labelled pane headers, plain transcript turns, and an anchored composer. Use `ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace`, normal body copy at `0.875rem`, labels at least `0.8125rem`, and tabular figures. The compact visual hierarchy does not remove semantic headings. Use `1px` borders, `0.65rem` pane corners, and distinct focus/hover contrast. Keep fixtures and prototype variant controls out of the learner interface.
- **Default pilot layout — Always visible (C):** The Widget workspace is visible on entry with distinct empty upper Widget and lower Pinned comparison frames. At `56rem` wide and `44rem` tall or above, the full-window canvas uses `0.55rem` outside gutters and a `0.55rem` seam between the two equal-height right frames. A full-height Tutor sits left; share the remaining width 50/50 after the divider, with Tutor and Widget-workspace minimums of `20rem` and `22rem`. Closing the upper Widget does not dismiss the right workspace; if a comparison is pinned, it can take the full right height while the upper Widget is closed.
- **Resize and scroll:** The separate `0.8rem` divider track never overlaps a scrollbar. Give the vertical separator pointer drag, keyboard focus and value feedback, Left/Right by `36px`, Home/End to the pane limits, and Reset split to 50/50. In the statement workbench, the horizontal dash between Widget and Pinned comparison also resizes the two panes: drag to adjust their heights independently of the width split, or use Up/Down, Home/End, and Enter to reset. The three bodies scroll independently with stable scrollbar gutters and contained overscroll in the viewport-height desktop frame; their headings and the Tutor composer stay outside those scroll areas. Below either threshold, use one document scroller in Tutor → Widget → Pinned comparison order, hide both dividers, and offer explicit jumps between Tutor and Widgets. Keep the transcript, draft, and focus in place when a Tutor reply opens a Widget; do not move focus into it without learner action.
- **Statement callouts:** The [financial-statement pilot](https://github.com/SiddharthMuramkar/diversified/issues/14) opens the Balance sheet in One year mode and offers Compare years. To point to a value, the Tutor can request a validated callout for one exact amount in the live Widget. Use a subtle translucent tint in the Widget’s accent color around only that amount, plus a text cue. Keep the statement selection, year mode, focus, and pinned comparison unchanged.
- **Not changed by this approval:** A learner’s close is distinct from empty, loading, or failed state; a pending request cannot undo that close. Use an explicit Tutor offer after dismissal in the pilot walkthrough; automatic reopening and persistence across reload were not approved. The theme was approved in [Design the pilot Widgets’ look and feel](https://github.com/SiddharthMuramkar/diversified/issues/12): keep the live and pinned views labelled, retain signs and accessible semantic colors for figures or charts, and use the existing Impact first default in the review artifact. Filing ledger remains available for comparison; the theme choice does not settle evidence reading order or change calculations or renderer.

---

## 2. Color and surfaces

### 2.1 Site tokens

All colors are CSS custom properties defined in `@layer tokens`. No raw hex values appear inside component rules.

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--bg` | `#05101C` | `#F6F8FC` | Page canvas, Lesson Workspace pane canvas, text/select input fill, browser `theme-color` |
| `--surface` | `#0C1A2A` | `#FFFFFF` | Elevated cards, Tutor pane, floating menus/popovers, Widget outer shell |
| `--surface-raised` | `#15283D` | `#E8EEF6` | Hover fills, active menu rows, status tags, interactive elevation |
| `--surface-panel` | `#071320` | `#F1F5FB` | Recessed panels inside cards/Widgets, Workspace header, Checkpoint box, footer band |
| `--line` | `#1F344A` | `#D4DFEC` | Structural containers, card borders, section dividers, table rules, slider tracks |
| `--line-strong` | `#536D88` | `#677B91` | Operable edges (secondary buttons, inputs, selects, floating popovers, hovered cards, splitter grip) |
| `--text` | `#EEF3F9` | `#071422` | Primary text and headings |
| `--muted` | `#9DB1C7` | `#44566A` | Secondary text, labels, captions, inactive nav, placeholders |
| `--accent` | `#6D93FF` | `#2343D6` | Primary button fill, focus ring, current nav/step underline, active control fill, hero emphasis |
| `--accent-hover` | `#88A8FF` | `#1A35B3` | Primary button hover fill |
| `--on-accent` | `#05101C` | `#FFFFFF` | Text and icons on `--accent` |
| `--link` | `#84A6FF` | `#2343D6` | Inline text links and source/citation links |
| `--link-hover` | `#ADC4FF` | `#1A35B3` | Hovered links |
| `--chart-2` | `#6E86C2` | `#4A66AE` | Completed step underline in the Tutor progress row |
| `--gain` | `#4FD6A0` | `#0D734E` | Positive signed numbers and positive Checkpoint feedback (always paired with sign/icon) |
| `--loss` | `#FF8598` | `#BA2A43` | Negative signed numbers, field validation errors, and retry feedback (always paired with sign/icon) |

Surface depth principles:
- **Four distinct surface tiers** prevent nested flat-box collapse: in dark mode `--bg` (`#05101C`) is the deep canvas, `--surface` (`#0C1A2A`) lifts cards and panes cleanly above it, `--surface-raised` (`#15283D`) marks hovered/active states, and `--surface-panel` (`#071320`) recesses inner content panels below `--surface`. Light mode mirrors the same four-step lift (`#F6F8FC` canvas → `#FFFFFF` cards → `#F1F5FB` recessed panels → `#E8EEF6` hover/active fills).
- **Dynamic tints** use `color-mix(in oklab, ...)`—never `in srgb` and never `in oklch` when mixing neutrals (avoiding low-chroma hue-angle shifts).
- **Default `<a>` color** is explicitly `--link` (`--link-hover` on hover) so no link anywhere—including footnotes and source citations—can fall back to browser-default blue or purple.

### 2.2 Elevation and scrollbar tokens

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--shadow-card` | `0 1px 2px rgb(0 0 0 / 0.34), 0 12px 28px -14px rgb(0 0 0 / 0.62)` | `0 1px 2px rgb(7 20 34 / 0.05), 0 10px 26px -14px rgb(7 20 34 / 0.14)` | Resting cards, Lesson frame, Widget shells |
| `--shadow-card-hover` | `0 2px 6px rgb(0 0 0 / 0.4), 0 18px 34px -14px rgb(0 0 0 / 0.72)` | `0 2px 6px rgb(7 20 34 / 0.08), 0 16px 32px -14px rgb(7 20 34 / 0.18)` | Hovered interactive cards |
| `--shadow-popover` | `0 4px 12px rgb(0 0 0 / 0.45), 0 20px 44px -12px rgb(0 0 0 / 0.78)` | `0 6px 16px rgb(7 20 34 / 0.1), 0 22px 44px -14px rgb(7 20 34 / 0.2)` | Floating Topics popover, mobile menu, branded select pickers |
| `--shadow-inset` | `inset 0 1px 0 rgb(255 255 255 / 0.04)` | `inset 0 1px 0 rgb(255 255 255 / 0.85)` | Subtle top-edge highlight on elevated panels |
| `--scrollbar-track` | `#071320` | `#EDF2F8` | Scrollbar track for root and independent panes |
| `--scrollbar-thumb` | `#3C5672` | `#7B8FA6` | Scrollbar thumb (≥ 3:1 contrast against track) |

### 2.3 Harmonized Widget color tone

While Widget rendering and internal composition remain open for a separate design pass (§6), every Widget inherits this harmonized color scheme so interactive tools belong seamlessly to the deep-navy and cobalt visual language (replacing v1.0's pastel lavender `#C5A6FF`):

| Token | Dark (default) | Light | Semantic job |
|---|---|---|---|
| `--widget-primary` | `#739BFF` | `#2343D6` | Live learner-controlled input, active series, primary highlight |
| `--widget-reference` | `#64D2E8` | `#0F6B85` | Fixed baseline or reference comparison |
| `--widget-gain` | `#4FD6A0` | `#0D734E` | Positive signed change (identical to `--gain`) |
| `--widget-loss` | `#FF8598` | `#BA2A43` | Negative signed change (identical to `--loss`) |
| `--widget-risk` | `#FFB866` | `#994F00` | Risk, volatility, or caution |
| `--widget-alt` | `#A899FF` | `#5B43C4` | Optional 4th chromatic series when a multi-part breakdown exceeds three categories |

### 2.4 The 60-30-10 balance

Measured by screen area:
- **60% dominant**: `--bg` (`#05101C` dark / `#F6F8FC` light) and recessed `--surface-panel`.
- **30% secondary**: `--surface` (`#0C1A2A` dark / `#FFFFFF` light) with `--line` borders and subtle `--shadow-card` depth.
- **10% accent**: `--accent` (`#6D93FF` dark / `#2343D6` light) for the one primary CTA per view, focus rings, active nav/step rules, and active controls.

Rules:
- Never use color alone to convey meaning: gains/losses always include a sign (`+` / `−`, Unicode U+2212) or directional indicator; feedback banners always include an icon (`✓` / `!`) alongside color.
- Subtle radial atmospheric washes (`color-mix(in oklab, var(--accent) 10%–12%, transparent)`) are permitted sparingly on the landing hero band and closing CTA card only; never use loud or multi-stop gradients on chrome or cards.

### 2.5 Verified contrast (WCAG 2.x)

Every pair below was verified mathematically against WCAG 2.x luminance ratios in both themes:

| Pair | Dark | Light | Floor |
|---|---|---|---|
| `--text` on `--bg` | 17.15:1 | 17.45:1 | 15:1 |
| `--text` on `--surface` | 15.73:1 | 18.55:1 | 14:1 |
| `--text` on `--surface-panel` | 16.76:1 | 16.95:1 | 14:1 |
| `--muted` on `--bg` | 8.70:1 | 7.09:1 | 7:1 |
| `--muted` on `--surface` | 7.98:1 | 7.54:1 | 6.5:1 |
| `--muted` on `--surface-raised` | 6.81:1 | 6.46:1 | 5.5:1 |
| `--line-strong` on `--bg` | 3.56:1 | 4.10:1 | 3:1 |
| `--line-strong` on `--surface` | 3.27:1 | 4.36:1 | 3:1 |
| `--on-accent` on `--accent` | 6.62:1 | 7.38:1 | 4.5:1 |
| `--accent` on `--bg` | 6.62:1 | 6.94:1 | 4.5:1 |
| `--link` on `--surface` | 7.42:1 | 7.38:1 | 4.5:1 |
| `--chart-2` on `--surface` | 4.89:1 | 5.52:1 | 3:1 |
| `--widget-primary` on `--surface` | 6.57:1 | 7.38:1 | 4.5:1 |
| `--widget-primary` on `--surface-panel` | 7.00:1 | 6.75:1 | 4.5:1 |
| `--widget-reference` on `--surface` | 9.96:1 | 6.07:1 | 4.5:1 |
| `--widget-gain` (`--gain`) on `--surface` | 9.57:1 | 5.87:1 | 4.5:1 |
| `--widget-loss` (`--loss`) on `--surface` | 7.57:1 | 6.00:1 | 4.5:1 |
| `--widget-risk` on `--surface` | 10.28:1 | 6.05:1 | 4.5:1 |
| `--widget-alt` on `--surface` | 7.24:1 | 6.90:1 | 4.5:1 |

Minimums: normal text 4.5:1, large text / interactive boundaries / chart marks 3:1. `test/tokens.test.ts` must be updated alongside the implementation pass to enforce these token sets and floors.

---

## 3. Typography

### 3.1 Families and voice separation

| Role | Family | Source |
|---|---|---|
| **UI, all headings, wordmark, cards, controls, and all numbers** | **Geist Variable** (roman + italic) | `@fontsource-variable/geist` |
| **Tutor voice only** (Lesson explanations and Tutor preview) | **Newsreader Variable** (optical size, roman + italic) | `@fontsource-variable/newsreader/standard.css` + `standard-italic.css` |

Critical rendering rules:
- Always load **both** `standard.css` and `standard-italic.css` for Newsreader so genuine italic cuts render in Tutor prose (no browser-synthesized faux slanting).
- Apply `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility;` under `html[data-theme="dark"]` so light text on `#05101C` renders cleanly without stroke bloat.
- Apply `font-variant-numeric: tabular-nums` to all numbers, `<output>`, `<table>` cells, `<time>`, readouts, and live control values.
- Use `text-wrap: balance` on headings (`h1`–`h4`) and table headers (`<th>`); use `text-wrap: pretty` on `.tutor-prose` and body paragraphs.
- Use unitless `line-height` values and `rem` / `cqi` sizing everywhere so browser zoom and user root font preferences scale reliably.

### 3.2 Fluid type scale

All `clamp()` bounds respect WCAG 1.4.4 (maximum ≤ 2.5× minimum) and enforce a **strict `13px` (`0.8125rem`) minimum**—no text anywhere on the site may drop below `13px`.

| Token | Family | Fluid expression | Min → Max | Weight / Line-height / Tracking | Use |
|---|---|---|---|---|---|
| `--text-hero` | Geist | `clamp(2.375rem, 1.55rem + 3vw, 4.125rem)` | 38 → 66px | 700 / 1.06 / −0.032em | Landing hero `<h1>` only |
| `--text-display` | Geist | `clamp(1.875rem, 1.45rem + 1.5vw, 2.75rem)` | 30 → 44px | 700 / 1.12 / −0.025em | Browsing page `<h1>`, major landing `<h2>` |
| `--text-h2` | Geist | `clamp(1.375rem, 1.18rem + 0.65vw, 1.875rem)` | 22 → 30px | 650 / 1.22 / −0.02em | Section headings (`<h2>`), Lesson title (`clamp(1.45rem, 1.25rem + 0.5vw, 1.75rem)`) |
| `--text-h3` | Geist | `clamp(1.125rem, 1.04rem + 0.3vw, 1.3125rem)` | 18 → 21px | 600 / 1.30 / −0.015em | Card headings (`<h3>`) |
| `--text-wordmark` | Geist | `1.375rem` | 22px | 700 / 1.0 / −0.025em | "Diversify" wordmark in header and footer |
| `--text-tutor` | Newsreader | `clamp(1.0625rem, 1rem + 0.2vw, 1.1875rem)` | 17 → 19px | 400 / 1.68 / normal | `.tutor-prose` exclusively (`max-inline-size: 56ch`, `font-optical-sizing: auto`) |
| `--text-lead` | Geist | `clamp(1.0625rem, 1rem + 0.22vw, 1.1875rem)` | 17 → 19px | 400 / 1.58 / normal | Hero and section introductions (`max-inline-size: 62ch`) |
| `--text-body` | Geist | `1rem` | 16px | 400 / 1.58 / normal | Default body copy, `<h4>`, UI text |
| `--text-ui` | Geist | `0.9375rem` | 15px | 400–500 / 1.48 / normal | Primary nav items and Widget descriptions |
| `--text-small` | Geist | `0.875rem` | 14px | 400–600 / 1.50 / normal | Buttons, descriptions, tables, breadcrumbs, Checkpoint options, footer links |
| `--text-caption` | Geist | `0.8125rem` | 13px | 400–600 / 1.45 / normal | Strict floor: eyebrows, labels, metadata, badges, chart axes, footnotes |

Hierarchy and readability rules:
- **Strict Lesson > Widget heading invariant**: inside a Lesson workspace, the Lesson `<h1>` (`23px–28px`) must always be larger than any Widget heading rendered in the Workspace pane (which caps below it, e.g. `18px–22px`).
- **Sentence case everywhere**: no all-caps UI eyebrows or letter-spaced uppercase labels.
- **Line measure**: Tutor prose caps at `56ch` (`--tutor-measure`); UI introductions and running descriptions cap at `62ch` (`--measure`).
- **Text spacing resilience (WCAG 1.4.12)**: never set fixed `block-size` / `height` on text-bearing elements (buttons, tags, cards, headers); always use `min-block-size`.

---

## 4. Layout, framing, and spacing

### 4.1 Page containers

Every page renders inside the shared site frame: skip link, sticky top bar (§5.1), one `<main id="main-content" tabindex="-1">`, and footer (§5.7, omitted on focused Available Lesson workspaces).

| Container | Max width | Side gutters | Used for |
|---|---|---|---|
| Browsing shell (`.page-shell`) | `80rem` (**1280px**) | `clamp(1rem, 2.8vw, 1.75rem)` (16 → 28px) | Landing, About, Topics index, Topic detail, Lesson previews, 404, header & footer |
| Workspace shell (`.page-shell.workspace-shell`) | `112rem` (**1792px**) | Same `--gutter` | Available Lesson workspace (header aligns cleanly to the same width) |

- Nothing scrolls horizontally at `375px` viewport width, and all text and controls reflow cleanly at `200%` browser zoom.
- Never use `100vw` for full-bleed widths (which ignores scrollbars); use `100%`, `100dvw`, or `100dvb` (`dvh`).

### 4.2 Unified two-pane Lesson workspace

| Pane | Minimum width | Default share | Background |
|---|---|---|---|
| Tutor (left) | `320px` | ~46%–48% of available width after divider | `--surface` |
| Divider | `12px` fixed track | — | `--surface-panel` with `1px` `--line` edges and centered `4px × 36px` grip |
| Workspace (right) | `440px` | ~52%–54% of available width after divider | `--bg` |

**Unified split-and-scroll breakpoint**: side-by-side panes and `100dvb` independent pane scrolling activate **together** under one media query: `@media (min-width: 56rem) and (min-height: 36rem)` (`896px × 576px`).
- Above the threshold: `body` locks to `100dvb`, `main`, `.lesson-page`, `.lesson-frame`, and `.lesson-layout` use `flex: 1 1 0; min-block-size: 0;`, each pane's `.pane-scroll` scrolls independently with `scrollbar-gutter: stable` and `overscroll-behavior: contain`.
- Below the threshold (narrow viewports or short landscape windows): panes stack cleanly with normal document scrolling, the divider and `Reset split` hide, and a `"Jump to Workspace ↓"` action appears beside the breadcrumbs. There is no intermediate width where panes sit side-by-side without independent scroll.
- **Non-overlapping divider**: the `12px` splitter track sits cleanly between panes and never protrudes over the Tutor scrollbar. It is a keyboard-focusable `role="separator"` (`ArrowLeft`/`ArrowRight` step `36px`, `Home`/`End` jump to pane minimums), persists the learner's preferred ratio in `localStorage`, supports `Reset split` (restoring the default ratio), and supports `Widen Workspace` (actively shifting the split to ~`34%` Tutor / `66%` Workspace whenever toggled on).
- **Centered Workspace column**: content inside `.workspace-body` centers cleanly up to `max-inline-size: 51.25rem` (`820px`) rather than pinning left against dead ultrawide space.

### 4.3 Spacing, corners, borders, and targets

- **Fixed micro-steps**: `--space-4` (`4px`), `--space-8` (`8px`), `--space-12` (`12px`), `--space-16` (`16px`), `--space-20` (`20px`).
- **Fluid macro-steps**:
  - `--space-24`: `clamp(1.125rem, 0.95rem + 0.6vw, 1.5rem)` (18 → 24px)
  - `--space-32`: `clamp(1.5rem, 1.25rem + 0.9vw, 2rem)` (24 → 32px)
  - `--space-48`: `clamp(2.25rem, 1.75rem + 1.8vw, 3.25rem)` (36 → 52px)
  - `--space-64`: `clamp(3rem, 2.25rem + 2.4vw, 4.5rem)` (48 → 72px)
- **Corner radii**:
  - `--radius-bar`: `3px` (chart bars, small counted marks, swatches)
  - `--radius-tag`: `6px` (Lesson status tags, eyebrow pills, compact citation pills, segmented tab items)
  - `--radius-control`: `10px` (buttons, inputs, selects, choice cards, nav items)
  - `--radius-panel`: `12px` (recessed panels, Checkpoint box, table containers, select pickers)
  - `--radius-card`: `16px` (Topic cards, Lesson frame, closing CTA, floating popovers, Widget shells)
  - `50%` reserved exclusively for circular dots (slider thumbs, chart markers, status indicators).
- **Borders**: `1.5px` crisp borders on cards, primary containers, inputs, buttons, and popovers; `1px` hairlines for internal dividers, table rows, and header/footer rules.
- **Touch targets**: every interactive control (buttons, nav links, inputs, selects, sliders, choice cards, icon buttons) maintains at least `--target: 2.75rem` (`44px`) minimum block size; compact inline utility triggers (`36px–38px`) are permitted only in dense toolbars with generous horizontal padding.

---

## 5. Components and page patterns

### 5.1 Top bar and navigation

- Sticky single row (`min-block-size: var(--bar-height)` = `72px`), `color-mix(in oklab, var(--bg) 90%, transparent)` background with `backdrop-filter: blur(12px)`, `1px` `--line` bottom border.
- **Left**: brand link combining the `28px` fixed blue brand mark (§5.6) and the Geist 700 `"Diversify"` wordmark (`--text-wordmark`).
- **Primary nav (≥ `48em` / `768px`)**: `"Topics"` disclosure button + top-level links (`--text-ui`, weight 500, `--muted` resting, `--surface-raised` + `--text` on hover). Current page/section (`aria-current="page"` or `"true"`) renders in `--text` weight 600 with a `2px` `--accent` underline bar inset `6px` from the bottom edge.
- **Topics popover**: native `<div popover="auto">` triggered declaratively via `popovertarget`, positioned beneath the trigger using CSS Anchor Positioning (`anchor-name`, `position-anchor`, `position-area: block-end span-inline-end`, `position-try-fallbacks: flip-block, flip-inline`) with a `getBoundingClientRect()` fallback gated by `!CSS.supports('position-area', 'block-end')`. Styled with `--surface`, `1.5px` `--line-strong`, `--radius-card`, and `--shadow-popover`. Enters/exits smoothly via `@starting-style` and separate `transition-behavior: allow-discrete` inside `prefers-reduced-motion: no-preference`.
- **Right**: icon-only theme button (`44px × 44px`, `--surface`, `1px` `--line`, sun/moon SVGs swapped purely in CSS via `[data-theme="light"]`), and below `48em` a `"Menu"` button opening a native `<div popover="auto">` mobile navigation panel (responsive hide rules live in `@layer utilities` so they always override `.btn` in `@layer components`).

### 5.2 Buttons

| Variant | Background | Text | Border | Hover |
|---|---|---|---|---|
| Primary (`.btn-primary`) | `--accent` | `--on-accent` | transparent | `--accent-hover` |
| Secondary (`.btn-secondary`) | `--surface` | `--text` | `1.5px` `--line-strong` | `--surface-raised`, border `--accent` |
| Quiet (`.btn-quiet`) | transparent | `--muted` | transparent | `--surface-raised`, text `--text` |
| Icon (`.btn-icon`) | `--surface` | `--text` | `1px` `--line` | `--surface-raised`, border `--line-strong` |

One primary button per view (landing hero and closing CTA are separated by multiple sections). Transitions run `150ms` `--ease-out` inside `prefers-reduced-motion: no-preference`.

### 5.3 Modern form controls and data tables

- **Text and decimal inputs (`.text-input`)**: `--bg` fill, `1.5px` `--line-strong` border (hover `--accent`), `10px` radius, `tabular-nums`, `--muted` placeholder. Numeric inputs use `type="text" inputmode="decimal"` (preserving the minus key on iOS keyboards for negative financial figures) or hide native spinbuttons. Invalid state styles via `:user-invalid` (excluding range inputs) and `[aria-invalid="true"]` with `--loss` border and `color-mix(in oklab, var(--loss) 8%, var(--bg))` tint, paired with an accessible status message.
- **Branded `<select>` (`.brand-select`)**: opts into `appearance: base-select`, `::picker(select)`, `::picker-icon` (rotating chevron on `:open`), and `option::checkmark` inside `@supports (appearance: base-select)`, with clean `appearance: none` + custom CSS chevron fallback for browsers without `base-select` (e.g. Firefox).
- **Range sliders (`.range-input`)**: always custom-styled cross-browser (never hidden behind `@supports not (accent-color: white)`). `44px` hit target, `6px` rounded track with dynamic `--range-pct` fill in `--widget-primary` / `--accent`, `20px` circular thumb with `--bg` inner ring and subtle elevation shadow.
- **Segmented controls (`.segmented`)**: recessed `--surface-panel` track with `1px` `--line`, `3px` padding, active option (`aria-pressed="true"`) filled in `--widget-primary` / `--accent` with `--on-accent` text.
- **Choice cards (`.choice-card`)**: `<label>` wrapping a native radio/checkbox inside a `1.5px` `--line` card (`--surface`), selected purely via CSS `:has(> input:checked)` changing border to `--accent` and background to `color-mix(in oklab, var(--accent) 13%, var(--surface))`—never altering border width, padding, or font weight on selection so siblings never jump.
- **Semantic feedback banners (`.feedback-banner`)**: replace plain grey status lines for Checkpoint results, validation alerts, and save errors. Uses `data-tone="gain"` or `"loss"` with `10%` `oklab` background tint, `55%` tinted border, and an explicit non-color icon (`✓` / `!`).
- **Responsive data tables (`.table-region` + `.data-table`)**: keyboard-scrollable `role="region" tabindex="0"` wrapper with `container: data-table / inline-size`, sticky `<thead>` column headers (`--surface-panel`), explicit `text-align: start` on both `thead th` and `tbody th` (never browser-centered row headers), right-aligned `tabular-nums` numeric columns, compact `.source-pill` links (`--link` contrast), and an `@container data-table (inline-size < 28rem)` stacked-card layout injecting column labels via `td::before { content: attr(data-label); }`.

### 5.4 Cards

- `--surface` fill, `1.5px` `--line` border, `--radius-card` (`16px`), `--shadow-card`, `var(--space-24)` padding.
- Single-destination cards (such as Topic list items) use the stretched-link pattern (`.card-link::after { content: ""; position: absolute; inset: 0; }`), drawing hover (`--line-strong`, `--shadow-card-hover`, `translateY(-2px)` under `prefers-reduced-motion: no-preference`) and `:focus-visible` outline cleanly on the card container itself via `:has()`.

### 5.5 Tutor pane and Lesson workspace chrome

- **Breadcrumbs**: above the Lesson frame (`Topics › Topic › Lesson`), `small`, `--muted`, `aria-current="page"` in `--text` 600.
- **Tutor header**: `"Topic N · Lesson M"` + `<time>N min</time>` + `.status-tag` (`Available` / `In progress`, `--radius-tag`, `1px` `--line-strong`, `--surface-raised`), followed by the Geist Lesson `<h1>` (`23–28px`) and a wrapping `.phase-list` progress strip (`2px` bottom rule: `--accent` current, `--chart-2` done, `--line` upcoming).
- **Tutor body**: `"Tutor"` label (`--accent`, `13px`, 600) over `.tutor-prose` (**Newsreader Variable** roman + *italic*, `17–19px`, line-height `1.68`, `max-inline-size: 56ch`). Checkpoints live inside `.checkpoint-box` (`--surface-panel`, `1.5px` `--line`) with two-part `.choice-card` fieldsets and submit disabled until both parts are chosen.
- **Workspace pane header**: `min-block-size: 3.5rem`, `--surface-panel` fill, `1px` `--line` bottom border, `"Workspace"` heading (`small`/600) on the left, `Widen Workspace` and `Reset split` on the right.

### 5.6 Brand mark, icons, and share image

- **Brand mark (`lib/brand-mark.ts`)**: preserved unchanged—four white (`#FFFFFF`) ascending bars on the fixed `#22396F` rounded tile (`32×32` grid, `8`-unit tile corner, `1`-unit bar top corners). Rendered identically in Dark and Light themes.
- **Share image (`app/opengraph-image.tsx`, `app/brand-image.tsx`)**: update restated dark ink constants to match v2.0 (`--bg: #05101C`, `--text: #EEF3F9`, `--muted: #9DB1C7`) and switch the wordmark/tagline rendering to Geist to match the v2.0 typography voice.

### 5.7 Landing, browsing pages, and footer

- **Landing Hero** (`.landing-hero-band`): subtle top-right cobalt radial wash over `--bg`, `1px` `--line` bottom border. Inside `.page-shell` (`1280px`), a balanced 2-column grid from `64em` (`minmax(0, 1.15fr) minmax(0, 0.85fr)`, `align-items: center`, `column-gap: var(--space-64)`)—eliminating v1.0's `align-items: end` misalignment, `white-space: nowrap` overflow, and duplicate wordmark. Left holds the wrapping availability eyebrow badge and the two-sentence Geist `--text-hero` headline (second sentence accented in `--accent`). Right holds the lead paragraph, primary + secondary buttons, and an `"On this page"` jump nav separated by a `1px` `--line` rule.
- **Landing sections**: generous `var(--space-64)` vertical padding separated by `1px` `--line` rules. Split sections (`#topics`, `#how-a-lesson-works`) use a `4.5fr / 7.5fr` grid from `60em` with sticky left headings (`inset-block-start: calc(var(--bar-height) + var(--space-24))`).
- **Lesson guide frame**: miniature two-pane preview contrasting `"The Tutor explains"` (`--surface`, Newsreader `.tutor-prose`) against `"You move the Widgets"` (`--surface-panel`, Geist sans), with a `1px` `--line` seam and voice badges.
- **Closing CTA card**: elevated `--surface` card (`--radius-card`, `var(--space-48)` padding, subtle top-right cobalt radial wash) with primary and secondary buttons.
- **About, Topics index, Topic detail, Lesson previews, and 404**: all adopt the `1280px` `.page-shell`, Geist headings, elevated `--surface` cards, `1.5px` borders, and v2.0 tokens while preserving all catalogue-driven structure and copy rules.
- **Footer**: `--surface-panel` fill, `1px` `--line` top border, 3-column grid from `48em` (brand + tagline, Topics list, Diversify links), and a bottom bar pairing `NOT_ADVICE_NOTE` with the theme toggle.

---

## 6. Widgets — color scheme lock and intentionally open scope

Widgets are the core interactive teaching tools of Diversify, and they will undergo their own dedicated design and rendering pass. To avoid locking premature decisions while keeping the visual system cohesive, this spec draws an explicit boundary:

### 6.1 What this spec locks for Widgets

- **Color tone & surfaces**: Widgets sit on `--surface` shells (`1.5px` `--line`, `--radius-card`, `--shadow-card`) and draw recessed content panels in `--surface-panel` (optionally tinted via `color-mix(in oklab, var(--widget-primary) 5%, var(--surface-panel))`), using the harmonized `--widget-*` palette in §2.3 (`#739BFF` / `#2343D6` primary, `#64D2E8` / `#0F6B85` reference, `#4FD6A0` / `#0D734E` gain, `#FF8598` / `#BA2A43` loss, `#FFB866` / `#994F00` risk, `#A899FF` / `#5B43C4` alt).
- **Typography & numerals**: All Widget titles, labels, tables, and numbers use **Geist Variable** with `tabular-nums`, respecting the strict `13px` minimum floor and ensuring Widget headings stay strictly smaller than the Lesson `<h1>`.
- **Controls & accessibility**: Native form controls inside Widgets follow §5.3 (custom cross-browser sliders, `base-select`, decimal inputs, `44px` targets, visible `:focus-visible`), meet §2.5 WCAG contrast floors in both themes, pair color with signs/labels/gaps, and include `@media (forced-colors: active)` fallbacks for all visual marks.
- **Responsive containment**: Widgets continue to size to their own container (`container: widget / inline-size`), never overflowing horizontally at `375px` viewport width or inside narrow split panes.

### 6.2 What is intentionally left open (deferred to the Widget redesign spec)

- **Internal Widget rendering, visual styling, and anatomy**: how charts, bridges, grids, tracks, formulas, tables, and visual panels are composed and styled internally.
- **Pedagogical depth and explanation design**: how each Widget frames concepts, sequences explanations, handles multi-step breakdowns or real-company Cast comparisons, and communicates takeaways.
- **Component architecture**: Lesson Widgets use authored specifications rendered with `@json-render/react`. Landing Widgets render directly as React components.
- **`WIDGETS.md` status**: `WIDGETS.md` (v1.0) remains the existing reference for current math contracts and golden test values until replaced by a dedicated v2.0 Widget specification.

---

## 7. CSS architecture, motion, and accessibility

- **Explicit cascade layers**: declare `@layer reset, tokens, base, layout, components, widgets, utilities;` at the entry point. Avoid BEM specificity workarounds and avoid global `*` resets (target element lists inside `@layer reset` so web components and lower layers remain overridable).
- **Logical properties**: prefer `inline-size`, `block-size`, `padding-inline`, `padding-block`, `margin-inline`, `border-block-end`, and `inset-block-start` throughout.
- **Focus management**: `:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible` draws `outline: 2px solid var(--accent); outline-offset: 2px;`. Keep the `"Skip to content"` link first in tab order.
- **Restrained motion**:
  - Opt into all transitions, hover lifts, smooth scrolling, and popover `@starting-style` reveals inside `@media (prefers-reduced-motion: no-preference)`.
  - Smooth scrolling disables automatically under keyboard focus (`html:has(:focus-visible) { scroll-behavior: auto; }`) so Tab navigation never lags.
  - Never animate `scrollbar-color` (prevents WebKit scrollbar flicker).
  - Never hold content at reduced opacity via scroll-driven animations when a visitor pauses scrolling.
- **Forced Colors Mode (`@media (forced-colors: active)`)**: every custom filled mark, progress track, chart bar, active button, and focus indicator must declare explicit system-color fallbacks (`CanvasText`, `Canvas`, `Highlight`, `ButtonText`, `LinkText`) so nothing disappears in Windows High Contrast mode.

---

## 8. Content and voice

- Sentence case for every heading, label, and button.
- Action-specific button copy (`"Check answer"`, `"Reset split"`), never generic `"Submit"` or `"Go"`.
- Currency in Indian grouping (`Intl.NumberFormat('en-IN')`: `₹1,53,280`, `₹1,533 cr`), percentages without a space (`18.0%`), and true Unicode minus (`−`, U+2212) placed before the currency symbol (`−₹8,333`).
- Strict `../GLOSSARY.md` capitalization across all learner-facing strings (`Topic`, `Lesson`, `Available`, `In progress`, `Widget`, `Tutor`, `Key idea`, `Checkpoint`, `Cast`); never `course`, `module`, `session`, or `coming soon`.
- Shared strings stay single-sourced in `lib/brand.ts`, `lib/lesson-guide.ts`, `lib/topic-pages.ts`, and `lib/topic-menu.ts`.

---

## 9. Implementation and migration notes (Next.js + TypeScript)

When implementing this v2.0 spec in the Next.js codebase (separate from this spec-only update), coordinate the following files:

1. **Fonts (`app/layout.tsx`)**:
   - Import `@fontsource-variable/geist`, `@fontsource-variable/newsreader/standard.css`, and `@fontsource-variable/newsreader/standard-italic.css`.
   - Include `<meta name="color-scheme" content="dark light" />` in `<head>` alongside the blocking theme restore script.
2. **Design tokens & CSS (`app/globals.css`)**:
   - Organize rules under `@layer reset, tokens, base, layout, components, widgets, utilities;`.
   - Replace v1.0 site tokens and `.widget-shell` palette with the §2.1–§2.3 dark and light tokens.
   - Apply Geist Variable to headings/UI and restrict Newsreader Variable to `.tutor-prose`.
   - Update `.page-shell` to `80rem` (`1280px`), fix the landing hero grid (§5.7), unify the split-pane breakpoint (`56rem` & `36rem` height), and replace native-gated slider/select/radio rules with §5.3 controls.
3. **Theme sync (`lib/theme.ts`, `app/brand-image.tsx`, `app/opengraph-image.tsx`)**:
   - Update `THEME_COLORS` in `lib/theme.ts` to `{ dark: '#05101C', light: '#F6F8FC' }`.
   - Update `ink` in `app/brand-image.tsx` to `{ bg: '#05101C', text: '#EEF3F9', muted: '#9DB1C7' }`.
4. **Automated token guard (`test/tokens.test.ts`)**:
   - Update expected token key sets (adding `--surface-raised`, `--surface-panel`, `--accent-hover`, `--link`, `--link-hover`, `--widget-alt`, and removing obsolete `--raised` if renamed) and contrast floors to match §2.5.
5. **Split workspace (`app/split-workspace.tsx`, `app/_frame/site-nav.tsx`, `app/_frame/mobile-menu.tsx`)**:
   - Align `SplitWorkspace` CSS breakpoint with `56rem` / `36rem`, ensure `Widen Workspace` reliably shifts split share on desktop screens, and adopt native `popover="auto"` + anchor positioning with fallback for the Topics menu.
6. **Widgets (`app/*widget*.tsx`, `WIDGETS.md`)**:
   - During the site-chrome implementation pass, widgets immediately inherit the new `--surface`, `--surface-panel`, `--widget-*` color tokens, Geist typography, and modern controls. Deeper Widget rendering, layout, and explanatory redesigns remain deferred to the upcoming Widget spec.

---

## 10. Don'ts

- No cream or beige backgrounds; no harsh pure `#FFFFFF` accent blocks in dark mode; no pastel lavender `#C5A6FF` clashing with the navy-blue system.
- No neon glows, glassmorphism cards, bouncy full-pill buttons (`border-radius: 999px` on text controls), or loud multi-color gradients.
- No Newsreader serif on UI headings, buttons, labels, tables, or numbers—serif belongs to the Tutor alone.
- No text smaller than `13px` (`0.8125rem`) anywhere.
- No global `*` resets, no `color-mix(in srgb, ...)` or `color-mix(in oklch, ...)` on neutrals, and no custom form styling locked behind `@supports not (accent-color: white)`.
- No color-only state indicators and no unstyled browser-default links.
- No emoji in UI; icons are crisp `1.5px–1.7px` stroke SVGs.
- No raw hex values in component stylesheets outside `@layer tokens` (and the three generated-asset/theme-color sync files checked by `test/tokens.test.ts`).

---

## 11. Acceptance checklist

A page or feature conforms to Design Spec v2.0 when:

- [ ] Both Dark (`#05101C` / `#0C1A2A` / `#071320` + `#6D93FF`) and Light (`#F6F8FC` / `#FFFFFF` / `#F1F5FB` + `#2343D6`) themes use only `@layer tokens` custom properties and pass all §2.5 contrast floors.
- [ ] All headings, chrome, controls, and `tabular-nums` figures render in **Geist Variable**; only the Tutor's voice renders in **Newsreader Variable** (with genuine italic loaded).
- [ ] Zero rendered text anywhere is smaller than `13px` (`0.8125rem`), and Lesson `<h1>` is always larger than any Widget heading.
- [ ] Browsing pages sit cleanly in the `1280px` `.page-shell` with balanced hero geometry and zero horizontal scrolling at `375px` or `200%` zoom.
- [ ] Available Lesson workspaces switch cleanly at `56rem` × `36rem` with independent pane scrolling, non-overlapping pointer/keyboard splitter, working `Widen Workspace`, and `Reset split`.
- [ ] All interactive controls meet `44px` targets (or approved compact toolbar heights), use custom cross-browser range sliders, branded `base-select` (with fallback), `:has(:checked)` choice cards, and visible `2px` `--accent` `:focus-visible` outlines.
- [ ] Floating popovers (Topics menu, mobile menu, select pickers) carry `--shadow-popover` elevation and adapt cleanly near viewport edges.
- [ ] All charts, tracks, bars, and active controls remain visible under `@media (forced-colors: active)`, and motion respects `prefers-reduced-motion`.
- [ ] Glossary terms (`Topic`, `Lesson`, `Available`, `In progress`, `Widget`, `Tutor`, `Key idea`, `Checkpoint`, `Cast`) are capitalised consistently and no item from §10 is violated.
