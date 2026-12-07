# Diversified — Widget Design Spec

Version 1.0 · 2026-12-04
Companion to `DESIGN.md` for tokens, type, and layout.
Historical: the first mockups, the Widget library page of https://claude.ai/artifact/CrVQocT2rWRHN1NKN68uop. They predate the product's name and the landing Widgets (§14). Where they and this file differ, this file is right.

A Widget is an interactive teaching tool: the learner moves an input and one key number answers (`../GLOSSARY.md`). Inside a Lesson, the Widget pane renders Widgets from a json-render catalog (`app/widgets.tsx` and `app/engine-widgets.tsx`, §11). On the landing page, four compact Widgets are plain React components (§14). In both, React components implement each interaction and TypeScript computes each result in the browser.

---

## 1. Principles

1. **One idea per Widget.** A Widget proves one claim ("When rates rise, bond prices fall"). If you need two claims, make two Widgets.
2. **The learner moves something, a number answers.** At least one input, exactly one key number, at most one chart.
3. **Compute every result from the inputs.** Show units and distinguish example assumptions from calculated results. Use full calculation precision until display rounding.
4. **Use a familiar teaching sequence.** Set up the example, give the learner a control, show the result and visual, then explain what happened. Keep the explanation next to the thing it describes.
5. **Give color a job.** Use a Widget palette to highlight the input, the result and the relationships the learner should notice.
6. **No illustration.** No characters, mascots, 3D scenes or decorative icons. Shapes exist only to encode data. (A 24px stroke person icon may label a party such as "lenders" or "owners"; that's the only figure allowed.)

---

## 2. Anatomy

```
┌─ Widget shell ─────────────────────────────────────────────┐
│ Topic 2 · Basics of finance                         Reset  │ ← eyebrow, reset
│ A higher rate makes future money worth less                │ ← title
│ Someone promises you ₹1,10,000 in one year. Move the…      │ ← description
│                                                            │
│ Discount rate                                         20%  │ ← controls
│ ───────────────────●────────────────                       │
│                                                            │
│ ┌ Visual panel (tinted) ────────────┬────────────────────┐ │
│ │ Worth today                       │ ₹1,10,000 ÷ 1.20   │ │ ← formula
│ │ ₹91,667                           │ ≈ ₹91,667          │ │
│ │ −₹8,333 vs. the 10% starting rate │ What changed, what │ │ ← explanation
│ │                                   │ stayed fixed, why. │ │
│ │ legend · chart or value tracks    │ Assumptions.       │ │ ← assumptions
│ └───────────────────────────────────┴────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

Controls come before the answer. The answer and its picture share one tinted panel (§3): a label, the key number, a signed change where there is a starting point to compare with, then the legend and the chart. The explanation is part of the same panel: the formula with the live numbers, one sentence on what changed, what stayed fixed and why, then the assumptions (§5.13). It sits under the chart, and beside it from 620px of Widget width.

The Lesson's Widgets and the landing Widgets (§14) are built from the same classes, so they are drawn by the same rules. A Lesson's Widget may add sections under the panel, such as a comparison with real companies, each with its own footnote. Use a **table** when the learner needs to compare exact values.

---

## 3. Shell and spacing

| Property | Value |
|---|---|
| Width | 100% of the space it is given. In an engine Lesson's Workspace pane, `max-width: 760px`. A pilot Lesson's Widget pane has no maximum: its Widgets fill the pane (`DESIGN.md` §4.2). A slot on the landing page sets the width itself, so a landing Widget has no maximum (§14) |
| Height | Auto (mockups are 760 × 720 for comparison only) |
| Padding | `28px 32px` (20px 18px when the Widget is narrower than 600px) |
| Background | `--surface` |
| Border | 1px `--line`, radius 12px |
| Layout | A column with `gap: 20px` between slots (16px when the Widget is narrower than 600px) |
| Container | `container-type: inline-size` so blocks respond to the Widget's width, not the viewport |

In code the shell is two elements, because a container cannot restyle itself. The outer `widget-shell` is the size container, named `widget`, and holds the 760px maximum (`.widget-shell.landing-widget` lifts it in a landing slot). The pilot Lessons' Widgets do not use the shell: they sit in a `.widgetCard` with no width cap, and each Widget pane's body is the size container, named `pane`, so their wider layouts are `@container pane (…)` rules in `app/pilot-workbench.module.css`. The inner `widget` carries the background, border and padding. Use the `WidgetShell` component (`app/widget-shell.tsx`) for both, in a Lesson or on any other page, and write the Widget's responsive rules as `@container widget (…)`. Units such as `cqi` then measure the Widget too.

**The visual panel** is the one inner panel of a Widget (`.widget-visual`; the Lesson's Widgets call the same rule `.present-value-visual`). Fill: `--bg` tinted with 5% of `--widget-primary`, or plain `--bg` where `color-mix()` is missing. 1px `--line`, radius 12px, padding 12 to 22px with the Widget's width (`clamp(0.75rem, 3cqi, 1.375rem)`), 16px between its parts. `.widget-visual-main` holds the readout and the chart, and `.widget-explanation` the formula, the sentence and the assumptions. The explanation sits under the chart below a 1px `--line` rule. From 620px of Widget width it sits beside the chart, in columns of 1.35 to 1, with the rule on its left; a chart that needs the panel's full width keeps the explanation under it. Never nest a panel inside a panel.

### Palette

Choose a palette around the teaching idea. The Widget's controls, result, chart marks and highlights may use colors independent of the site palette. Keep the palette local to the Widget and define theme-aware colors with CSS custom properties. The shared Widget shell provides `--widget-primary` for the live scenario and `--widget-reference` for a fixed value or baseline. Override them locally when another hue explains the concept better.

Use green for a gain or upward movement, red for a loss or downward movement, and orange for risk or uncertainty where those concepts apply. The shared defaults are `--widget-gain`, `--widget-loss` and `--widget-risk`. Use a sign, text label, line style or shape to convey the same meaning. A higher numerical value can represent higher risk, so label the concept and distinguish it from a gain.

Each color has one job, the same in every Widget:

| Color | Job |
|---|---|
| `--widget-primary` | What the learner moves: a slider's fill and its live value, the selected option of a toggle, the live series, the formula |
| `--widget-reference` | What stays fixed, or the baseline the live value is compared with |
| `--widget-gain`, `--widget-loss` | A signed movement up or down, always beside its sign |
| `--widget-risk` | Risk or uncertainty |

An element takes a color through `data-tone="primary"` (or `reference`, `gain`, `loss`, `risk`) and draws with `var(--tone)`. A segment with no job of its own takes `data-tone="neutral"` and is drawn in `--muted`.

**Two palette colors never touch.** The five are close in lightness. To a reader with red-green color blindness, gain and loss are one color and primary and reference nearly so. To every reader, reference and gain, and loss and risk, are near neighbors. So hue is never the only thing that separates two marks. Where two meet, give them a 2px gap in the panel's color, a dash against a solid line, a place of their own (one track per row, a fixed stacking order) or a text label. A legend names every series.

Check colors in both themes, including focused controls and changing states. Small text needs at least 4.5:1 contrast and essential marks at least 3:1 against their surrounding colors. An empty mark that must be counted is outlined in `--line-strong`. Choose a new treatment if it relies on distinguishing hues alone.

---

## 4. Typography inside Widgets

| Element | Style |
|---|---|
| Eyebrow | Geist Mono 13/21, `--muted`, sentence case: the Widget's Topic, "Topic N · Title", as a link (§8) |
| Title | Geist Mono 22/28, weight 600 (compact inside narrow workbench panes). The claim, not the topic. ≤ 50 characters so it fits cleanly |
| Description | Geist Mono 14/22, `--muted`, 1–2 sentences, ≤ 200 characters. Sets up the example. A landing Widget keeps it within `62ch` |
| Input label | Geist Mono 13/19, `--muted` (`.field-label`) |
| Input value | Geist 13/19, weight 600, `--widget-primary`, tabular, with unit (`8%`, `25 bps`, `10`) |
| Result label | Geist 13/19, `--muted` (`.field-label`) |
| Key number | Geist 36 to 44px with the Widget's width, line-height 1.13, weight 600, tracking −0.035em, tabular |
| Signed change | Geist 13px, `--muted`. The amount is weight 600 in the color of its meaning (gain, loss or risk); no change is plain `--muted` |
| Secondary value | Geist 23px, weight 600, tabular |
| Formula | Geist 16px, weight 600, `--widget-primary`, tabular |
| Explanation | Geist 14/21, `--muted`. The assumptions sentence is 13px |
| Chart text | Geist 13px, `--muted`, tabular. Never smaller: axis labels are HTML, so they do not shrink with the chart |
| Legend | Geist 13px, `--muted`; a value in it is `--text`, weight 600, tabular |
| Footnote | Geist 14px, `--muted`, ≤ 2 sentences |

All numbers anywhere in a Widget use `font-variant-numeric: tabular-nums`.

---

## 5. Blocks

Start with these shared blocks and `squares` from §14. When a concept needs a different visual to explain it clearly, add a reviewed teaching block through the catalog (§11).

Built so far: `controls`, `result`, `table`, `formula`, `explain`, `barChart`, `lineChart`, `waterfall`, `stackedBar`, `squares`, `explanation` and `footnote`. The other blocks (`statRow`, `blocks`, `distribution`) are specified here and no Widget draws them yet; the first Widget that needs one builds it to these rules.

### 5.1 `controls`
- One control per row. From 470px of Widget width, sliders that have no exact field sit side by side in equal columns, 20px apart (`.widget-controls`).
- Up to 3 sliders per row; a second row is allowed but avoid it (simpler is better).
- **Slider:** label row (label left in `--muted`, live value right in `--widget-primary`) over a native `<input type="range">` in a 44px row, with `accent-color: var(--widget-primary)`. Use a real `<label for>`. The visible value is hidden from screen readers; the slider speaks it, with its unit, through `aria-valuetext`.
- **Exact field:** where the exact number matters, a text input labelled with its unit sits beside the slider (`.rate-fields`). While an entry cannot be used, the last valid scenario stays on screen and a line under the controls says what to type (`.field-error`).
- **Segmented toggle:** sits first in the row. Container: 1px `--line`, radius 8px, `overflow: hidden`. Buttons: min-height 44px, padding `0 14–18px`, Geist 14/500. Selected: `--widget-primary` fill, `--bg` text. Unselected: transparent, `--text`. Divider: 1px `--line` left border. `aria-pressed` on each. 2–3 options only.
- Optional **reset**: a quiet button at the right of the eyebrow row, 13px in `--muted`, with a 44px target. The Lesson's present-value Widget names the value it returns to ("Reset to 10%"). A landing Widget says "Reset", with the accessible name "Reset to starting values".

### 5.2 `result`
- The answer sits at the top of the visual panel (§3), above the chart. It has no panel of its own.
- **Readout** (`.value-readout`): label → key number (`.key-number`) → signed change (`.delta`). Exactly one key number per Widget.
- **Signed change:** the amount with its sign, in the color of its meaning, then what it is measured against in `--muted`: "−₹8,333 vs. the 10% starting rate". No change is said in words and has no color: "No change vs. the 10% starting rate".
- **Value track** (`.value-track`): where a value is a share of a fixed whole, a 10px track (`--line`, 4px corners) under the readout, filled to the value in `--widget-primary`, or in the gain or loss color once the value has moved from its start. The fixed whole gets a full track of its own in `--widget-reference`. Both values are text beside the tracks, so the tracks are hidden from screen readers.
- **Second readout** (optional, under the key number): label → value (23px) → note. Use it for a value that stays fixed ("Payment in one year", "Stays fixed") or a second view of the same answer ("Extra interest a year").

### 5.3 `statRow`
- Replaces `result` when 2–3 numbers matter equally (break-even / max loss / max gain).
- No panel fill. `border-top` + `border-bottom` 1px `--line`, padding `14px 0`. Columns flex 1, separated by 1px `--line` left borders with 16–20px padding. Values 24–32px / 600.
- Before-and-after comparisons with several measures (such as margin, return and capital after adjusting research) use the table form in §5.5 rather than competing key numbers. The selected interpretation is labelled and highlighted in the Widget palette; the unchanged figures stay visible.

### 5.4 `formula`
- Replaces `result` when the Lesson *is* a formula (Gordon growth).
- Sits in the visual panel (§3) in place of the readout. Terms are live values (26px / 600) each with a 13px `--muted` caption; operators (`÷ × − + =`) in 26px `--muted`, `aria-hidden`. The answer sits right-aligned at key-number size.

### 5.5 `table`
- For a short statement or before-and-after comparison (≤ 10 rows) such as an income statement. Geist Mono 13–14/20, tabular, numbers right-aligned, `<caption>` in 13px `--muted`. Subtotal rows: weight 600 with a 1px `--line` top border. Negative numbers use `−` (U+2212).
- Width 260–280px, beside the readout in the visual panel (§3); stacks above it below 600px.

### 5.6 `explain`
- For concept choices without numbers (the three decisions). Bound to a segmented input; the panel shows the selected option's **question** (Geist Mono 20/26) and **rule** (Geist Mono 14/22), each with a 13px `--muted` label, plus an optional small diagram built from `blocks`.

### 5.7 `lineChart`
For one value responding to one driver, or values over time.
- SVG with `viewBox="0 0 696 H"`, `width: 100%`, `height: auto`. `H` = 170–200.
- Plot area: x from 40–56 (room for y labels) to 686; y from ~10 to `H − 30`; x labels at `H − 6..10`.
- Give data series distinguishable colors from the Widget palette. Use a stroke of 2 and a dash pattern for comparisons when a direct label alone is insufficient.
- Label reference lines such as par value, spot rate and market floor. Use a 1.5px dashed stroke and a 13px label just above the line.
- **Mean/expected line:** `--muted`, stroke 1, dash `3 4`.
- **Current-value marker:** vertical guide (1px `--line`) at the input's x plus a circle with radius 5 in the series color.
- Give areas a meaningful palette color and identify them with text, patterns, or markers.
- **Axes:** a 1px `--line` baseline only; no gridlines. y labels: 2–3 (`0`, middle, top), auto-scaled to a nice step (see §7). x labels: start (with its unit word: "Yield 2%", "Today", "1 stock"), middle, end (right-anchored).
- ≤ 200 points per series.

### 5.8 `barChart`
For a value at each period (time value of money).
- HTML or SVG bars, flex row, `gap: 3px` for ≥ 10 bars, 12–16px for categories. Top radius 2–3px. Height ~180px, 1px `--line` baseline.
- Use the palette to distinguish the current input from reference bars. Label their values and units.
- Above the chart, only where the top of the scale is not already printed as the key number: one line at the right, "Top of chart ₹X" (chart text, §4). Below: start and end labels.
- A bar is always as tall as its value. In a stacked bar no band has a minimum size: a band too thin to draw with its gap is drawn as part of the band under it (§14).

### 5.9 `waterfall`
For a bridge from one number to another (profit → free cash flow).
- Columns flex 1, `gap: 12px`, bar width 64px, plot height ~140px, a 1px `--line` zero line.
- Distinguish totals, additions, and subtractions with the Widget palette and signed values.
- Value label above each bar (13px / 600, signed: `+50`, `−120`). Step names below (13px `--muted`, may wrap to 2 lines).
- The y-range must include negatives if the result can go below zero. A compact layout may put the same marks on horizontal tracks with their values in a table.

### 5.10 `stackedBar`
For what something is made of (DCF value split, components of a rate).
- One horizontal bar, height 14px (inline split) or 52px (hero), segments separated by a 3px gap, radius 4px, min-width 4px.
- Assign fills by segment with enough contrast for adjacent marks. Use the strongest emphasis for the concept being taught.
- Legend rows below: 10px swatch, label, value, and optional percent column.

### 5.11 `blocks`
For a structure where area = amount (the financial balance sheet).
- 1–2 columns, each with a 14px header row (title left, total right) and a fixed-height stack (~290px), `gap: 4px`.
- Each block: `flex-grow` = its amount, `min-height: 64px`, padding `10px 14px`, radius 4px. Title + value on one line (15/600), one-line note under it (13px, opacity 0.85).
- Choose fills from the Widget palette and check contrast with each block's text.

### 5.12 `distribution`
A `lineChart` preset for risk Widgets. The x-axis is return and y is probability density. Label the shaded tail and use a dashed mean line. Pair it with probabilities in words, such as “Chance of losing money: 34.5%”.

### 5.13 `explanation` and `footnote`
The explanation (`.widget-explanation`) is part of the visual panel (§3). Three parts, in this order:
- **Formula** (`.widget-formula`): the calculation with the live numbers, then its result: "₹1,10,000 ÷ 1.20 ≈ ₹91,667". It says "=" only when the result is exact at the precision shown, and "≈" otherwise. A formula too long for one line breaks before the equals sign.
- **One sentence** on what changed, what stayed fixed and why, written from the live numbers. It changes with the state: at an end of a slider, say what is special about that end.
- **Assumptions:** one sentence ("Example payment, due in exactly one year."). Required whenever inputs are illustrative.

None of the three is a live region. The key number is what a screen reader hears when a control moves.

A `footnote` (`.widget-footnote`) belongs to a section outside the panel: one or two sentences in `--muted` that give the source and units of the figures above it.

---

## 6. Choosing blocks

| The concept is… | Result block | Visual |
|---|---|---|
| A value driven by one or two inputs | `result` | `lineChart` with marker |
| A formula | `formula` | `lineChart` (sensitivity) |
| Money moving through time | `result` | `barChart` or `lineChart` over years |
| What a total is made of | `result` | `stackedBar` or `blocks` |
| A bridge from A to B | `result` + `table` | `waterfall` |
| Uncertainty / risk | `statRow` | `distribution` |
| A payoff with gains and losses | `statRow` | `lineChart` with gain/loss areas |
| A choice between concepts | — | `explain` |

Twelve reference concepts for future Lessons:

| # | Widget | Inputs | Result | Visual |
|---|---|---|---|---|
| 1 | The three decisions | segmented (3) | — | `explain` + mini `blocks` |
| 2 | Financial balance sheet | segmented (young/mature), slider (debt %) | — | `blocks` (2 columns) |
| 3 | Profit to free cash flow | 2 sliders | `result` + `table` | `waterfall` |
| 4 | What is risk? | 1 slider | `statRow` | `distribution` |
| 5 | Diversification | 1 slider | `result` (3 numbers inline) | `lineChart` + reference floor + area |
| 6 | Time value of money | segmented + 2 sliders | `result` + rule-of-72 note | `barChart` |
| 7 | Bonds | 3 sliders | `result` + second readout | `lineChart` + par line + marker |
| 8 | Equity (Gordon growth) | 3 sliders | `formula` | `lineChart` + marker |
| 9 | Options | segmented + 2 sliders | `statRow` | `lineChart` + gain/loss areas |
| 10 | Inflation | 3 sliders | `result` + second readout | `lineChart` (3 series) |
| 11 | Interest rates | 3 sliders | `stackedBar` + `statRow` | — |
| 12 | Exchange rates | 3 sliders | `result` + second readout | `lineChart` + spot line |

---

## 7. Numbers

### 7.1 Formats

| Name | Example | Rule |
|---|---|---|
| `inr0` | ₹1,53,280 | `Intl.NumberFormat('en-IN')`, 0 decimals |
| `inr2` | ₹877.11 | en-IN, 2 decimals (per-share and bond prices, FX rates) |
| `cr` | ₹1,533 cr | en-IN, 0 decimals, " cr" |
| `lakh` | ₹4L | axis labels only |
| `pct0` / `pct1` / `pct2` | 8% / 23.9% / 1.90% | Inputs show the slider's own precision |
| `signed` | +50 / −120 | Always show the sign; minus is U+2212 |
| `delta` | ▲ ₹123 cr above the starting value | Use ▲ or + for growth, ▼ or − for a decrease, and a neutral style for zero |

- Negative money: `−₹75 cr` (minus before the symbol).
- Percent: no space before `%`.
- Never show more precision than the inputs justify.

### 7.2 Axis scaling
- y-axis starts at 0 for money and prices unless the data never gets near 0 (exchange rates): then pad 3–5% and round to a nice step.
- Nice steps: 1, 2, 2.5, 5 × 10ⁿ. Top label = smallest step multiple ≥ max.
- Keep the scale fixed when the point is to *see* change (cash-flow bars at a fixed ₹250 cr top); auto-scale when ranges vary by orders of magnitude (compounding).

### 7.3 Inputs
- Slider ranges must keep the math valid (cost of equity min 8% > growth max 7%; discount rate > terminal growth).
- Pick defaults that produce a sensible, teachable number and match any Tutor text.
- Step sizes: whole numbers for counts and years, 0.25–0.5 for rates, round amounts for money.

### 7.4 Golden values (unit-test these)

The present-value Lesson (Topic 2 · Lesson 2) fixes the future payment at ₹110 in one year. Present values at 10%, 20%, and 25% are ₹100, ₹91.67, and ₹88. The 10% → 20% comparison reports −₹8.33 in present value and keeps ₹110 in both scenarios. The checkpoint uses a fresh ₹240 payment, shown as ₹218.18 at 10% and ₹200 at 20% after the learner passes.

The landing Widgets' golden values (present value, compound growth, basis points, two-asset volatility) are in `test/widget-maths.test.ts`.

Reference fixtures for future Widgets:

| Widget | Inputs | Expected |
|---|---|---|
| DCF (app screen) | FCF 100, g 8%, r 12%, terminal 4%, 5 yrs | total ₹1,533 cr; next 5 yrs ₹449 cr; terminal ₹1,084 cr (71%) |
| Cash flows | capex 120, Δwc 30 | FCFF ₹125 cr |
| Risk | mean 10%, sd 5% / 25% | loss 2.3% / 34.5%; over 30%: under 0.1% / 21.2% |
| Diversification | market 18%, own 35%, n = 1 / 5 / 50 | 39.4% / 23.9% / 18.7% |
| Time value | ₹1,00,000, 8%, 10 yrs | FV ₹2,15,892; PV ₹46,319; rule of 72: 9.0 yrs |
| Bonds | coupon 8%, 10 yrs, yield 10% | ₹877.11; at 11%: ₹823.32 (▼ 6.1%) |
| Equity | D1 ₹20, r 12%, g 5% | ₹285.71 |
| Options | call, K 100, premium 8 | break-even ₹108, max loss −₹8 |
| Inflation | nominal 7%, inflation 5%, 20 yrs | real 1.90%; cash buys ₹37,689 |
| Interest rates | real 2%, inflation 4%, spread 2% | risk-free 6.08%; borrow 8.08%; ₹1,000 in 10 yrs = ₹459.78; +1% → ₹419.32 (8.8% less) |
| Exchange rates | spot 85, ₹ 7%, $ 4% | 1 yr ₹87.45 (rupee ▼ 2.88%); 10 yrs ₹112.96 |

---

## 8. Copy

- **Eyebrow:** the Widget's Topic, "Topic N · Title" ("Topic 2 · Basics of finance"), read from the Topic catalogue and never typed into the Widget. It is a link to that Topic's page: 44px tall, `--muted`, underlined in `--line`, `--text` on hover. One component draws it on the landing page and in a Lesson (`WidgetTopic` in `app/widget-shell.tsx`).
- **Title:** the insight as a short sentence, no full stop. ✓ "When rates rise, bond prices fall" ✗ "Bond pricing".
- **Description:** what's going on and the example's setup ("Face value ₹1,000, coupons paid yearly"). Define jargon in plain words the first time.
- **Labels:** nouns, sentence case, ≤ 28 characters. Clarify jargon in brackets: "Spread (standard deviation)".
- **Result notes:** say what the number means ("Cash left for lenders and owners after reinvesting"), and change with the state (discount / par / premium).
- **Explanation:** the formula, one sentence on what changed, what stayed fixed and why, then the assumptions (§5.13). Say "example" when an input stands in for real data.
- Rupees and Indian number grouping by default.
- No exclamation marks, no emoji, no "Let's…", no all-caps.

---

## 9. Interaction and performance

- Show what changes, what stays fixed, and why the input changes the result. Put that explanation beside or directly below the visual and update it when the learner changes the scenario.
- Present Value models this with a live bar for today's amount, a fixed ₹110 payment bar and the calculation that connects them. The range and exact field accept 0–40% in 0.25-point steps and start at 10%. The signed change is relative to that starting rate. Keep the last valid scenario visible while the learner corrects invalid input.
- Recalculate locally from typed inputs. Rate edits update both the key number and its visual in the next paint. Save Lesson progress in the browser where storage is available. Record slider-to-paint timing locally with the browser Performance API.
- The present-value comparison shows the starting rate and the rate selected when the learner opened the comparison. Show both rates and the unchanged payment. Keep the captured comparison intact when the live rate changes.
- Use container queries on the Widget shell to adapt to the width it receives. The learner sets that width with the Lesson workspace's divider (`DESIGN.md` §4.2), so the compact layout must still work at the narrowest Workspace pane.

---

## 10. Accessibility

- Give controls visible labels, minimum 44px targets, and clear focus. Keep the exact-value field available as a touch and keyboard alternative to dragging.
- Show each chart’s values and units in text. Give any chart without adjacent equivalents an accessible description. Use labelled row and column headers in the comparison table, with both values visible at compact widths.
- Follow the [Widget palette rules](#palette) in both themes. Pair gain and loss with a signed number and an explanation of what changed.
- Under a contrast theme (`forced-colors: active`) the browser replaces every fill with the page color, so a mark drawn by its fill alone would vanish. Such a mark is redrawn in a system color inside `@media (forced-colors: active)`: `CanvasText` for a filled mark, a chart line and the fill of a value track (the track itself gets a `CanvasText` edge), `Canvas` for the gap between two bands, and `LinkText` for the Available marks of the About page's roadmap (`DESIGN.md` §5.14). The numbers stay in text beside every mark.
- Keep motion optional and respect reduced motion. A slider should feel immediate at all widths.

---

## 11. json-render catalog

Build the catalog in `@json-render/core` and register React components in `@json-render/react`. Use the library’s rooted `{ root, elements }` format for the authored views. The catalog owns typography, colors, formatting, and interaction.

| Component | Contract |
|---|---|
| `PresentValueExperiment` | Reads and edits the shared Lesson rate. Renders the current present value with its signed delta, the fixed one-year payment, a value track for each, and the formula from the tested calculation. |
| `PresentValueComparison` | Takes the captured rate and renders a read-only table with starting and captured columns for the rate, present value, and unchanged payment. |
| `AccountsTimeline` | Takes opening cash and dated changes in cash and sales. Shows totals through the date the learner picks. |
| `BalanceStack` | Takes an asset price and a loan range. Splits the price between borrowing and the bakery’s own funds. |
| `EventSorter` | Takes events and their effects on the three statements. Displays each statement’s response to the selected event. |
| `CafeSale` | Takes the invoice and payment ranges and a fixed ingredient cost. Shows the sale’s profit, unpaid amount and cash received. |
| `PeriodBars` | Takes a sale, flour purchase, or delivery contract with one editable amount. Compares recorded sales or costs with cash across fixed periods, with a labelled data table. |
| `CostSpreader` | Takes a purchase price and useful-life range. Shows the day-one cash outflow and one equal charge for each full year of use, assuming zero value at the end. |
| `ProfitLadder` | Takes a profit subtotal, its controls and the starting Cast company. Shows a signed waterfall for Kiran Bakes and sourced lines for the chosen Cast company. |
| `RatioBuilder` | Takes a margin variant with a range or comparison selectors. Shows the bakery’s live profit and sales as a formula, then compares them with the sourced Cast on a matching basis. |
| `CapitalReturn` | Takes an equity, funding, turnover or sales-target question and its controls. Shows Kiran Bakes with a formula or result and uses sourced comparisons for the Cast. |
| `MisleadingNumbers` | Takes tax expense, share-payment mix and add-back, lease classification or research useful life. Reuses the ratio formula and company comparer with a sourced tax benchmark, and compares original and illustrative measures in a labelled before-and-after table. |
| `CashUses` | Takes spending, borrowing and payout scenarios. Reuses the signed waterfall for Kiran Bakes, followed by sourced Cast lines and a seven-company cash flow comparison. |
| `CashBridge` | Takes a cash reconciliation and its controls. Traces changes in cash or the path from profit to operating cash with a signed waterfall for Kiran Bakes, followed by sourced Cast figures. |
| `CompanyAssets` | Takes a balance snapshot, asset sorter, carrying amount or goodwill question, its controls and the starting Cast company. Shows sourced balance stacks and reported cost, carrying value and separate valuation where available. |
| `CarryingDebt` | Takes the debt share, earnings multiple, interest cover or liquidity question and its controls. Uses the ratio formula and sourced company comparer, including explicit unavailable states for banks and unsuitable denominators. |
| `CompanyLiabilities` | Takes a liability or equity question, its controls and the starting Cast company. Reuses stacked bars for sorting, the maturity schedule and book equity, and the waterfall for the change in equity. |
| `TrentAccountsStatement` | Lesson 1's Prepared Widget. Takes a statement (Balance sheet, Income statement or Cash flow statement) and One year or Compare years. Shows Trent's reviewed consolidated lines, each tagged Reported or Derived, with the source page and any Tutor annotation. |
| `StatementLines` | Lesson 1 Composed Widget block. Takes one statement, up to 7 of its reviewed line keys, and one year or both. Shows only those lines, with scope, unit, period and source page. |
| `BalanceCheck` | Lesson 1 Composed Widget block. Takes the Widget's year. Shows total assets = total liabilities (Derived) + total equity at that close, two bars of equal length, and whether it balances. |
| `CashWalk` | Lesson 1 Composed Widget block. Takes the Widget's year. Shows the signed waterfall from opening cash through operating, investing and financing cash, the exchange effect and cash taken over on acquisition where reported, to closing cash, and reconciles it to balance-sheet cash. Cites the cash flow statement and the balance sheet. |
| `YearCompare` | Lesson 1 Composed Widget block. Takes one statement and up to 7 of its reviewed line keys. Shows FY 2024–25 and FY 2025–26 in two columns with the change; a line with no value in a year has no change. |
| `Group` | Holds Composed Widget blocks, one level deep. Lesson 1 and Lesson 2 each have their own. |

Lesson 1's Composed Widgets come from the Tutor's request, which names only blocks, reviewed line keys and years: at most 7 leaves, one level of grouping, no duplicates (`lib/pilot/statement-composition.ts`). Anything else is an invalid request. The app computes every value from Trent's reviewed FY 2025-26 / FY 2024-25 consolidated figures; the model never supplies a number. A balance check or cash walk opens on the request's year, and the learner switches it with the Widget's year control. "Simpler" means fewer real figures, never an invented company.

Example comparison spec for 10% versus 20%:

```json
{
  "root": "comparison",
  "elements": {
    "comparison": {
      "type": "PresentValueComparison",
      "props": { "rateBps": 2000 },
      "children": []
    }
  }
}
```

Extend the catalog with a reviewed component when a Lesson needs a new interaction. Add inputs with units and valid ranges, reference cases for the formula, a compact layout, and a text equivalent before publishing the Widget.

---

## 12. Don'ts

- No second key number competing with the first (put it in a second readout, §5.2).
- No more than 3 chart series, no gridlines, no 3D, no gradients, no shadows, no animated entrances. (On the landing page the slot that holds a Widget may reveal on scroll, `DESIGN.md` §7; the Widget's own parts never do.)
- No pie or donut charts: use `stackedBar` or `blocks`.
- No decorative icons, illustrations or characters (see §1.6).
- No free-form HTML, CSS or colors in Widget JSON. If it can't be said with the blocks, extend this spec.
- No live market numbers unless they come from a real, cited data source; otherwise label inputs "example".

---

## 13. Checklist for a new Widget

- [ ] Proves one idea and states it in a short title.
- [ ] Uses the shared Widget shell and teaching sequence.
- [ ] Uses a local palette chosen for the data. Check contrast and meaning in both themes.
- [ ] The visual and adjacent explanation show what changed, what stayed fixed, and why.
- [ ] Slider and exact field agree on units, valid ranges, and starting values.
- [ ] Golden values and boundary cases are unit-tested in the calculation code.
- [ ] Fits the compact pane and its mobile width at 375px viewport width. Verify wider layouts at 600px and 760px of Widget width.
- [ ] Charts have a text equivalent. Gain and loss colors accompany signed values.
- [ ] Comparison renders the question’s frozen scenario after the learner changes the input.

---

## 14. Landing Widgets

Four compact Widgets on the landing page let a visitor move the numbers before opening a Lesson. Each proves one idea from one Topic. They follow §1 to §13, and are built from the classes the Lesson's Widgets use (§2), with the details below.

| Widget | Topic | Controls | Key number | Beside it | Visual | Formula |
|---|---|---|---|---|---|---|
| A higher rate makes future money worth less | Topic 2 · Basics of finance | Discount rate, 0 to 30% in 1% steps, starts at 10% | Worth today, `inr0` | The change against the 10% starting rate, in the gain or loss color: "−₹8,333 vs. the 10% starting rate" | Two value tracks (§5.2): today's value against the ₹1,10,000 payment in one year, which "Stays fixed" | `₹1,10,000 ÷ 1.20 ≈ ₹91,667` |
| A basis point is a hundredth of a percent | Topic 5 · Money in the real world | Rate change, 0 to 100 bps in 1 bp steps, starts at 25. An exact field for the same change in percent (0 to 1, two decimals) | The change in percent, `pct2` | A second readout: extra interest a year on a ₹50,00,000 loan, `inr0` | `squares`: 100 squares make 1%, one filled (primary) per basis point. No gain or loss color | `25 bps ÷ 100 = 0.25%` |
| Growth earns growth, and it snowballs | Topic 2 · Basics of finance | Yearly growth, 0 to 15% in 1% steps, starts at 8%. Years, 1 to 30, starts at 10 | Value after N years of ₹1,00,000, `inr0` | The growth so far, in the gain color: "+₹1,15,892 growth" | Stacked `barChart`, one bar per year: what you put in (reference), growth on that sum (gain), growth on earlier growth (primary). The legend gives the three amounts, the two kinds of growth with their sign ("+₹80,000", "+₹35,892"); they add up to the key number | `₹1,00,000 × 1.08¹⁰ ≈ ₹2,15,892` |
| Mixing assets that move differently lowers risk | Topic 4 · Diversification | Share in asset A, 0 to 100% in 5% steps, starts at 50%. Correlation, −1 to 1 in 0.1 steps, starts at 0.5 | Volatility of the mix, `pct1` | The risk the mix removes, in the risk color: "−1.8 points vs. 15.0% in step" | `lineChart`: volatility against the share in A at the chosen correlation (primary, solid) and in step, at correlation 1 (reference, dashed). A dot marks the current share, and a 4px bar in the risk color joins it to the in-step line above | `15.0% − 1.8 points = 13.2%` |

- **Anatomy:** §2 as drawn. `<WidgetShell className="landing-widget">`, then `header.widget-header` (the eyebrow row with the reset, the title, the description), the controls, and one `figure.widget-visual` whose `figcaption.widget-explanation` holds the formula, the sentence and the assumptions. Only the rules under `.landing-widget` are the landing page's own.
- **Eyebrow:** the Widget's Topic as a link, by the one rule in §8. Here the Topic is the one whose Lesson teaches the Widget's idea (`lib/landing.ts`).
- **Reset:** a quiet "Reset" at the right of the eyebrow row, with the accessible name "Reset to starting values". It is always enabled, puts every control back to its start and clears an entry the exact field could not use.
- **Fixed examples:** inputs that are not controls are fixed and named as examples in the description or the assumptions: the ₹1,10,000 payment, the ₹1,00,000 sum, the ₹50,00,000 loan, and the two assets' volatilities (20% and 10% a year).
- **Exact fields:** only the basis-points Widget has one, because converting is its point. An empty field, or one that ends at the decimal point, is a number still being typed and shows no message; leaving the field puts the current value back. Any other entry outside 0 to 1 with two decimals shows "Enter 0 to 1, with up to two decimals. Showing 25 bps for now." under the controls and gives the field a `--text` border; red stays for a signed loss. The message's element is always in the page, so a screen reader hears it when its text arrives. The other sliders move in steps a keyboard reaches in a few presses, and each speaks its value with its unit ("20% a year", "10 years", "50% in A, 50% in B").
- **Key number:** `--text`, and an `<output>` tied to the controls that drive it. Then a screen reader also hears the result, not only the slider's value. It is the only live region: the signed change, the formula and the explanation are not announced. The signed change always takes the line under the key number, and the note of the basis-points second readout the line under its value, so nothing jumps sideways and back while a slider is dragged.
- **Numbers that agree:** what is printed adds up as printed. A change is taken between two amounts as they are shown: `changeInWholeRupees` for rupees, and `roundBpsToPercent` before subtracting two rates, so that "15.0% − 1.8 points = 13.2%" holds in every state. A formula says "=" only when `isWholeNumber` finds the result exact, as at a 10% discount rate. Where a real gap rounds to 0.0, the change says so in words, "Less than 0.1 points vs. 19.5% in step"; "Same as moving in step" is kept for correlation 1 and for all the money in one asset. A unit agrees with its number: one basis point is "1 bp" on screen and "1 basis point" to a screen reader.
- **Explanation:** §5.13, written from the live numbers. The sentence has its own wording where a slider reaches an end that changes the story: a 0% rate, the first year, a rate change of 0, correlation 1, and all the money in one asset.
- **Color:** each Widget uses the palette's jobs (§3). In the stacked bars the order from the baseline is always reference, gain, primary, with a 2px gap between bands, so primary and reference never meet. In the line chart the two lines differ by dash as well as color, and the dot wears a 2px ring of the panel's color. The dashed line is painted over the solid one, so at correlation 1, where the two are one line, both marks of the legend still show.
- **Stacked bars:** one bar for today and one for the end of each year, spread along the axis, never wider than 24px, scaled to the last bar. A bar is always as tall as its value, and never taller. Each band takes its exact share of its bar and none has a minimum size. Wherever all three are drawn, the top of what was put in is one level line across the chart and growth on that sum rises by the same step every year. The two bands above give up 2px at the foot as the gap. A band needs 2% of the chart's height (about 3px: the gap and 1px of color) to be drawn. A thinner one is drawn as part of the band under it: the two kinds of growth as one band in the gain color until each has room, and growth thinner still with what was put in. Those bars keep their true height and give up the split, by under 3px. `growthBands` in `lib/widget-maths.ts` decides this, and its test checks every bar of every state. Only a bar's top corners are rounded (2px). Labels under the axis: "Today" and "Year N".
- **`squares` (new block):** a 10 × 10 grid, 3px gaps, 13.5rem wide at most. Filled squares in `--widget-primary`, empty ones as a 1px `--line-strong` outline (3:1 on the panel in both themes, so all 100 can be counted), 2px corners. The explanation says what one square is worth. Use it only when the idea is a part of a whole that is exactly 100.
- **Charts:** the bar chart and the line chart are 9rem tall. The line chart is an SVG stretched to its plot with `vector-effect: non-scaling-stroke`. Axis labels, the legend, the dot and the risk bar are HTML, so text never scales below 13px. The bar chart, the squares and the line chart each have a `role="img"` summary with the current numbers. The two value tracks are hidden from screen readers, because both values are text beside them.
- **Shell:** the same Widget shell as in a Lesson (`app/widget-shell.tsx`): `.widget-shell` is the size container `widget`, and `.widget` draws the card with 20px 18px of padding, 28px 32px from 600px of Widget width. The title (22 to 30px) and the key number (36 to 44px) scale with the Widget's width (`cqi`). Two sliders sit side by side from 470px. In the basis-points Widget the readouts sit beside the squares from 470px, until the explanation moves beside the panel at 620px.
- **In a row:** in a landing slot the card fills the slot's height and the visual panel takes the height that is left. The readout always starts at the panel's top. The key numbers of two Widgets in a row are then level wherever their headers are the same height, and a key number never moves while a slider is dragged, however the sentence under it or the height of the row changes. While the explanation is under the chart, the spare height goes between the two and the explanation sits at the panel's foot, so the explanations of a row line up. Once the explanation is beside the chart, it is centered in the panel's height. The present value Widget keeps its explanation under its tracks at every width (`.widget-visual-stacked`, the `stacked` prop of `WidgetVisual`): the two tracks read across the whole panel, and beside them the explanation would leave the panel half empty and break the formula in two.
- **Labels:** a control's label keeps 4px clear of its control, so the focus ring (4px out from the control) never meets the tail of a "y", "g" or "p".
- **Maths:** `lib/widget-maths.ts`, which imports nothing, so the Widgets do not bring zod or the Topic catalogue into the page. Results keep full precision and only the formats round, except that compound growth drops float noise below a millionth of a rupee: ₹1,00,000 at 15% for 3 years is ₹1,52,087.50 and prints as ₹1,52,088. The test checks, for every state, that the total printed is the exact amount rounded half up. Present value is the Lesson's own function, which `lib/lesson.ts` re-exports. Two-asset volatility is summed in whole units (weights in %, volatilities in bps, correlation in hundredths), so correlation −1 gives exactly 0, never `NaN`. Tested in `test/widget-maths.test.ts`, which also checks, for every state the sliders can reach, that the printed numbers add up.
- **Code:** one client component per Widget in `app/_landing/`, sharing `widget-parts.tsx`. A Widget takes one prop, its Topic (a `TopicLink` from `lib/site-nav.ts`: number, title and address). `lib/landing.ts` finds each slot's Topic through a Lesson in the Topic catalogue, on the server, and `app/_landing/landing-widgets.tsx` hands it to the Widget and picks the Widget by slot id, so a slot without a Widget fails the type check.
- **On the landing page:** the four sit in the landing page's Widget slots (`app/_landing/landing-widgets.tsx`), in the order of the table above: the two short Widgets, then the two chart Widgets, so that side by side a row holds two Widgets of about the same height and no short panel is stretched to match a tall one. The grid is one column while a slot would be narrower than 470px and two by two from there (a window of about 1000px), never three. It counts its columns from its own width, so two sliders never go back to stacked as the window widens. A landing Widget takes its slot's whole width: the shell's 760px maximum is lifted (`.widget-shell.landing-widget`), so in the one-column grid a card ends at the edge the section's rule shares. A slot is 343px wide on a 375px phone, about 730px at 768px, up to about 955px just before the grid splits, about 480px at 1024px and 688px at 1440px and wider. So the explanation sits beside the chart at 768px and from about 1300px (a 620px slot), and under it on a phone and from about 1000px to there. The present value Widget is the exception: its explanation is under its tracks at every width.
