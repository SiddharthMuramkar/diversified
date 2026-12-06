# `SPEC.md`: what this file is

> Class has since been renamed Topic.

This file holds one document, "Addendum 1 · Refinement and dark theme" (sections R1 to R11), kept as a record. It was written on 24 November 2026 to amend an earlier base spec (sections 1 to 14) that is not in this repository, and it describes a different visual system from the one that was built.

**It is not the product spec and not the design rulebook.** What Diversify does is in spec #2 (GitHub issue #2 and its tickets #3 to #11). How it looks is in `DESIGN.md` and `WIDGETS.md`, and the code follows those. Spec #2 says that the sections of this addendum that conflict with it are superseded. Each such section is marked below with a "Superseded" note that names what replaces it. Nothing has been deleted.

| Section | Standing |
|---|---|
| Header ("Reference" row) | Superseded |
| R1 | Superseded in part: R1.1 and points 2, 4 and 5. Point 3 (hairlines over boxes) stands |
| R2 | Superseded |
| R3 | Superseded |
| R4 | Superseded, except 8px controls and 12px surfaces, which stand |
| R5 (R5.1 to R5.8) | Superseded |
| R6 (R6.1 to R6.5) | Superseded |
| R7 | Superseded in part. The attribute on `<html>`, the blocking script before first paint and the instant swap stand |
| R8 | Superseded: it validates the R2 colours, which are not used |
| R9 | Superseded in part: points 2 and 4. Point 3 (`forced-colors`) is not built and spec #2 does not require it |
| R10 | Superseded |
| R11 | Closed: every item was decided by `DESIGN.md` or spec #2 |

Where this file says "widget", "lesson" or "tutor" in lower case, or uses words such as "Topic", "Case pages" or "moves", it is the addendum's own older wording. The product's words are in `GLOSSARY.md`.

---

# Addendum 1 · Refinement and dark theme

| | |
|---|---|
| Status | **Superseded in part by spec #2 (see the table above and the note under each section).** As written: Proposed. Amends the spec above. Any section this addendum does not name stays exactly as written. |
| Date | 24 November 2026 |
| Amends | 2.1 (blue's jobs only), 3.1, 3.2, 3.3, 3.4, 4.2, 4.5, 5.1 to 5.4, 5.7, 5.10, 5.16, 5.17, 7.2.1, 7.2.2, 7.2.8, 9, 13, 14 |
| Leaves alone | The colour meanings, every widget's maths, strings and acceptance values, all pages and flows, the Tutor contract, the voice rules and the copy deck |
| Reference | **Superseded: spec #2 and `DESIGN.md` name no outside site as a reference.** As written: Proportion and restraint studied from enjoy.dev on 24 Nov 2026. Diversify takes its principles only: none of that site's logo, copy, illustrations, layouts or code. |

**Why.** The system in sections 1 to 14 is right. The surface reads young because blue does too many jobs, every label is a rounded pill, and the type scale is small at the top and large at the bottom. This addendum fixes those three things and adds a dark theme. Where the live widgets sit, nothing changes: they are the pictures on this site.

---

## R1. Six refinements

> **Superseded** in part by `DESIGN.md` §1 to §4. Point 2 (display sizes up, interface sizes down, a monospace face) is replaced by §3: Newsreader and Geist only, and interface text never below its design size. Point 4 (three corners, 6px tags) is replaced by §4.3: 8px and 12px, 4px for small marks. Point 5 (one raised thing per view, a shadow) is replaced by §4.3 and §10: no shadows at all. Point 3 stands.

1. **Chrome is ink and paper.** Buttons, tabs, borders and labels use ink, paper and hairlines. Colour appears only where section 2 gives it a meaning. This makes rule 2.1 stronger: blue now means only "You".
2. **Big, tight headings. Small, steady interface text.** The display sizes go up, the interface sizes go down, and a monospace face carries labels, dates and counts.
3. **Hairlines over boxes.** Group with space and 1px rules. A border goes only on something you can press or a surface that holds a live widget.
4. **Three corners.** 6px for tags, 8px for controls, 12px for surfaces. A fully round shape is kept for dots, thumbs and knobs. Text never sits in a capsule.
5. **One raised thing per view.** Principle 1.1.4 stands. The shadow becomes neutral and longer, with no blue tint.
6. **Dark is re-stepped, never inverted.** Every signal colour gets its own dark value and is checked with the method in 2.4 (R8).

### R1.1 Blue's jobs (amends the blue row of 2.1)

> **Superseded** by `DESIGN.md` §2.1 and §2.2 for the site palette and `WIDGETS.md` §3 for Widget palettes.

| Blue keeps ("You") | Blue gives up, and what replaces it |
|---|---|
| Slider thumbs and filled track, lever knobs, the learner's value (big number, ruler dot, bridge total), the new-rate dot, the learner's chat bubble, the "Your call" tag, focus rings, the brand glyph's lit bars | Buttons → ink fill · Text links → ink with underline · Eyebrows and "Live widget" label → muted mono · Selected neutral chips → ink outline · Tutor avatar → ink tile · Progress "now" step → ink |

Ink as a **surface** (a button, a pressed tab, the closing band) is chrome. Ink as a **mark inside a plot** is still "The record". A control is never drawn inside a plot, so the two never meet.

---

## R2. Tokens (replaces 3.1)

> **Superseded** by `DESIGN.md` §2.1. The site uses thirteen tokens (`--bg`, `--surface`, `--raised`, `--line`, `--text`, `--muted`, `--accent`, `--on-accent`, `--chart-2`, `--user`, `--user-text`, `--gain`, `--loss`), dark by default. None of the tokens below exist in the code, and there are no shadow tokens (`--lift`, `--lift-w`): §4.3 allows no shadows.

The light values of sections 2 and 3 stay. New tokens are added, and a full dark set is defined. Charts, patterns and the tooltip must reference these variables, never hex literals, so a theme change needs no redraw.

```css
:root, [data-theme="light"]{
  /* unchanged from 3.1 */
  --paper:#FFFFFF; --wash:#F5F7FB; --wash-2:#E9EDF5; --grid:#E9EDF4;
  --ink:#0B0D12; --ink-2:#30353F; --muted:#5F6571; --faint:#8B919B;
  --rule:#E2E5EA; --line:#C6CAD2;
  --blue:#1F3FAE; --blue-tint:#EEF2FC; --blue-tint-2:#E3E9FA; --blue-line:#A9B8EC;
  --gain:#0FAA7B; --gain-deep:#087F5B; --gain-ink:#0B7A5A; --gain-tint:#E7F7F0; --gain-line:#9EE0C6;
  --loss:#BE1E3A; --loss-ink:#A3152E; --loss-tint:#FCEBEE; --loss-line:#F0A9B5;
  --wait:#F97316; --wait-ink:#A84B00; --wait-tint:#FFF1E3; --wait-line:#FBC592;
  /* new */
  --raised:#FFFFFF;                    /* live widget, demo frame, menus */
  --fill:#0B0D12; --on-fill:#FFFFFF;   /* primary button, pressed tab */
  --fill-hover:#30353F; --fill-active:#000000; --on-fill-muted:#B4B9C2;
  --blue-ink:#1F3FAE;                  /* blue text on blue-tint */
  --blue-fill:#1F3FAE; --on-blue-fill:#FFFFFF;   /* learner bubble */
  --record:var(--ink); --on-record:#FFFFFF;
  --on-gain:#0B0D12; --on-deep:#FFFFFF; --on-loss:#FFFFFF;
  --hatch:#C6CAD2;                     /* "not real yet" stripes */
  --knob:#FFFFFF;
  --band:#0B0D12; --band-ink:#FFFFFF; --band-muted:#B4B9C2;
  --overlay:rgb(255 255 255 / .88);
  --ring:0 0 0 1px var(--rule);
  --lift:var(--ring), 0 24px 48px -24px rgb(11 13 18 / .22);
  --lift-w:var(--ring), 0 1px 2px rgb(11 13 18 / .05), 0 36px 72px -44px rgb(11 13 18 / .34);
  color-scheme:light;
}

[data-theme="dark"]{
  --paper:#0A0B0E; --wash:#121317; --wash-2:#22252B; --grid:#1B1D22;
  --raised:#17191D;
  --ink:#F2F3F7; --ink-2:#D1D4DB; --muted:#9BA0AA; --faint:#767A83;
  --rule:#202328; --line:#32353C;
  --blue:#6985E7; --blue-ink:#B6C9FE; --blue-tint:#242A3D; --blue-tint-2:#2E3756; --blue-line:#3C4A78;
  --blue-fill:#3552BC; --on-blue-fill:#FFFFFF;
  --gain:#0EC193; --gain-deep:#81F1C7; --gain-ink:#85E8C0; --gain-tint:#163430; --gain-line:#136552;
  --loss:#D5354A; --loss-ink:#FEAAAA; --loss-tint:#351D24; --loss-line:#6D2631;
  --wait:#FD8537; --wait-ink:#FEC396; --wait-tint:#3C2A21; --wait-line:#7E4A29;
  --fill:#F2F3F7; --on-fill:#0A0B0E; --fill-hover:#D1D4DB; --fill-active:#FFFFFF; --on-fill-muted:#5F6571;
  --record:var(--ink); --on-record:#0A0B0E;
  --on-gain:#0A0B0E; --on-deep:#0A0B0E; --on-loss:#FFFFFF;
  --hatch:#4A4D54;
  --knob:#F2F3F7;
  --band:#17191D; --band-ink:#F2F3F7; --band-muted:#9BA0AA;
  --overlay:rgb(10 11 14 / .86);
  --ring:0 0 0 1px var(--rule);
  --lift:var(--ring), 0 24px 48px -20px rgb(0 0 0 / .6);
  --lift-w:var(--ring), 0 36px 72px -36px rgb(0 0 0 / .7);
  color-scheme:dark;
}
```

Dark rules:

- **Surfaces step up as they come forward:** paper (page) → wash (bands, and the recessed chart stage) → raised (widget, menus, demo frame). In dark, a raised surface is lighter than the page. Shadows are kept but do little, so the 1px `--ring` does the separating.
- **Gain-deep is always the higher-contrast step of gain.** On light it is darker than gain. On dark it is lighter. The lesson ("growth on growth") stays the loudest part of the compounding chart in both themes.
- **The record follows ink.** Price pins, recorded bars, the old-rate ring and "what you put in" are drawn in `--record`, which is near-white in dark. Labels printed on a record fill use `--on-record`.
- **Hatching uses `--hatch`**, not `--line`, so the pattern stays visible on the dark stage.
- Section 3.1's line "A dark theme is not specified" is withdrawn.

---

## R3. Typography (replaces the role table in 3.2)

> **Superseded** by `DESIGN.md` §3. Fonts are Newsreader (prose, headings, wordmark) and Geist (interface and numbers); there is no Inter, Inter Tight or monospace face. There are no uppercase or letter-spaced labels, and nothing is set below 13px. The largest type is the landing tagline, 36 to 68px (`--text-hero`, §3.3), at weight 500; there are no two-tone headlines.

Fonts: Inter and Inter Tight stay. Add **IBM Plex Mono 400/500** (SIL Open Font License, Google Fonts) as `--font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace`. Body text sets `-webkit-font-smoothing: antialiased` and letter-spacing −0.006em.

| Role | Font | Size / line-height | Weight | Tracking | Colour |
|---|---|---|---|---|---|
| Hero H1 | display | clamp(52px, 8.6vw, 124px) / 0.93 | 600 | −0.042em, optical left inset −0.04em | ink |
| Page H1 | display | clamp(44px, 6vw, 88px) / 0.96 | 600 | −0.038em | ink |
| H2 (section head) | display | clamp(36px, 4.2vw, 58px) / 1.03 | 600 | −0.032em | ink |
| H3 | display | clamp(20px, 1.7vw, 22px) / 1.18 | 600 | −0.02em | ink |
| Two-tone headline | as H1 or H2 | — | 600 | — | first clause `--faint`, second clause ink |
| Lede / hero side line | body | 21px / 1.42 (19px at ≤760px) | 400 | −0.014em | ink-2 |
| Section-head body | body | 18px / 1.5 | 400 | −0.006em | muted |
| Body | body | 16px / 1.55 | 400 | −0.006em | ink-2 |
| Story text | body | 17px / 1.65 | 400 | −0.006em | ink-2 |
| Small | body | 14px / 1.45 | 400 | 0 | muted |
| Fine | body | 13px / 1.45 | 400 | 0 | muted |
| **Label** (new; replaces Eyebrow and Uppercase label) | mono | 12px / 1.25, uppercase | 500 | 0.08em | muted |
| Count, date, step number | mono | 12.5px / 1 | 400 | 0.02em | faint |
| Nav link | body | 15px | 500 | −0.006em | ink-2 → ink on hover |
| Button | body | 14.5px / 1 (large 16.5px) | 600 | −0.01em | on-fill |
| Widget title | display | 21px / 1.25 | 600 | −0.018em | ink |
| Widget sub | body | 15px / 1.5 | 400 | 0 | ink-2 |
| Big number | display | clamp(34px, 3.8vw, 44px) / 1 | 600 | −0.035em | ink, or blue when it is the learner's value |
| Lever-lab number | display | clamp(44px, 5.4vw, 64px) / 1 | 600 | −0.04em | blue |
| Chart text, source line | unchanged from 3.2 | | | | |

Rules:

- Mono is for labels, dates, stamps, counts and step numbers only. Body text, verdicts and every figure a learner reads stay in Inter with tabular numerals.
- A headline may use the two-tone pattern once per page: the set-up in `--faint`, the point in ink. Good fits: "Prices are what people paid. / Value is a story." on the levers section, "Money makes sense, / one bar at a time." on the closing. The closing's blue second line in 7.2.8 becomes this pattern.
- `mark.key` keeps its highlight, at `--blue-tint-2`, which now has a dark value.

---

## R4. Space, corners, surfaces (amends 3.3, 3.4, 4.5)

> **Superseded** by `DESIGN.md` §4 and §7, except the 8px control and 12px surface corners, which stand. Reading pages go up to 1440px and the Lesson workspace up to 1920px (§4.1, §4.2), not 1200px. There is no 6px tag corner and no entrance animation as a default: reveals exist only on the landing page, tied to scrolling, and are off under reduced motion (§7). The "Depth" table is replaced by §4.3: 1px `--line` borders and no shadows.

| Token | New value | Was |
|---|---|---|
| Page measure | `width: min(1200px, 100% − 96px)`; at ≤760px `100% − 40px` | max-width 1200px + gutter padding |
| Grid | 12 columns, `--gutter` 20px (16px at ≤760px) | ad-hoc fr columns |
| Section rhythm | `--section`: 136px; 112px at ≤1100px; 80px at ≤760px | clamp(64px, 8vw, 112px) |
| Section divider | 1px `--rule` across the measure, placed at the top of each section | band backgrounds |
| `--r-tag` | 6px | pills 999px |
| `--r-btn` | 8px (buttons, chips, inputs, tabs, flat cards) | 10px |
| `--r-surface` | 12px (widgets, stage, demo frame, menus, dialogs) | 18px widgets, 12px stage, 14px cards |
| `--nav-h` | 72px | 64px |
| Hover and state transitions | 0.14s | 0.15s to 0.2s |
| Entrance ease | `cubic-bezier(.2,.7,.2,1)`, 0.22s, 6px rise | 0.35s to 0.45s, 8px |

Depth (replaces the table in 4.5):

| Surface | Treatment |
|---|---|
| Live widget, hero demo frame | `--raised`, radius 12px, `--lift-w`. No border: the ring in the shadow is the edge. |
| Chart stage | `--wash` with the ledger grid in `--grid`, radius 8px |
| Flat card | `--paper`, 1px `--line`, radius 8px, no shadow. Hover: border `--ink`. |
| Menu, tooltip panel, toast | `--raised` with `--lift`, radius 12px |
| Band section | Removed from home except the closing (R6.4). Sections are separated by hairlines and space instead. |

---

## R5. Components (amends 5.1 to 5.4, 5.7, 5.10, 5.16, 5.17)

> **Superseded** by `DESIGN.md` §5 and `WIDGETS.md`. All of R5.1 to R5.8 below describe components of the other visual system. On the site: every target is at least 44px, not 40 or 32px (§4.3, §5.8); the focus ring is `--accent` with a 2px offset, not blue with 3px (§5.10); there are no chips, tinted tags, mono labels, stamps, toasts, avatars or animated button glyphs; the one tag is the Lesson status tag (§5.15); the Tutor's text has no bubble (§5.2).

### R5.1 Button (replaces 5.1)

> **Superseded** by `DESIGN.md` §5.8 and §5.10.

| Variant | Rest | Hover | Active | Use |
|---|---|---|---|---|
| `primary` | `--fill` bg, `--on-fill` text | `--fill-hover` | `--fill-active` | One per view |
| `secondary` | `--paper` bg, 1px `--line`, ink text | border `--ink` | `--wash` bg | Second action, presets, "Next beat" |
| `quiet` | transparent, `--ink-2` text | `--wash` bg, ink text | `--wash-2` bg | Reset, Start again, Skip |
| `[disabled]` | opacity 0.45, `cursor: not-allowed` | — | — | |

| Size | Height | Padding | Font |
|---|---|---|---|
| default | 40px | 0 16px | 600 14.5px/1, −0.01em |
| `lg` | 54px | 0 24px 0 22px | 600 16.5px |
| `sm` | 32px visible, with a transparent `::after` extending the hit area to 40px | 0 12px | 600 13.5px |

- Radius 8px, `gap` 10px, icons 18px with 2px round strokes.
- **Glyph button.** A primary CTA may lead with the four-bar glyph at 16px in `--on-fill`, with unlit bars at 0.35 opacity. On hover the unlit bars light one after another (40ms apart). The member "Continue" button already shows moves done; on hover it previews the next bar. Under reduced motion the glyph does not change. This is the only button animation.
- Focus: 2px `--blue` outline, 3px offset, on every button. Blue is the learner's hand, so the keyboard position is blue.
- The two-line `.continue` variant keeps its layout, with the sub-line in `--on-fill-muted` 500 13px.

### R5.2 Text link (replaces 5.2)

> **Superseded** by `DESIGN.md` §5.14 (links in running text) and §5.1, §5.12 and §5.15 (navigation links).

Ink, weight 500, `text-decoration: underline 1px`, `text-underline-offset: .2em`, decoration colour `--line`. On hover the decoration colour becomes `--ink`. Arrow links ("See a Topic step by step →") have no underline, weight 600, and the arrow moves 3px right on hover. In-text links inside story paragraphs follow the same rule.

### R5.3 Chip (amends 5.3)

> **Superseded.** The site has no chips. `WIDGETS.md` §5.1 defines the segmented toggle a Widget may use.

Height 38px, padding 0 14px, 1px `--line`, radius 8px, 500 14.5px, ink text.

| State | Change from 5.3 |
|---|---|
| Hover | border `--ink` (no background change) |
| Selected, neutral (`aria-pressed="true"` on presets, filters, toggles) | `--fill` background, `--on-fill` text. A count inside it uses `--on-fill-muted` mono. |
| Right / Wrong / Careful | Unchanged meaning, icon and `-tint`/`-ink` pairs. Border becomes the matching `-line` token, so verdict chips read calmer than before. |

Filter chips on Examples carry their count in mono: "Everyday money `2`".

### R5.4 Pill becomes Tag (replaces 5.4)

> **Superseded** by `DESIGN.md` §5.15: the Lesson status tag is the only tag, with 4px corners and no tint.

A tag is 22px high, padding 0 8px, radius 6px, 600 12px/1, `-tint` background and `-ink` text, no inner border. The fixed vocabulary in 5.4 stays.

- **Tags drop their icons.** Every tag already carries a word or a sign ("Right", "Careful", "+$28"), which meets rule 2.2.1. Icons stay on chips, where the label is the learner's answer and not the verdict.
- `pill-plain` becomes `--wash-2` background with `--muted` text.
- `pill-blue` uses `--blue-ink` text on `--blue-tint`.

### R5.5 Labels and tags inside a widget (amends 5.6, 5.7, 5.10)

> **Superseded** by `WIDGETS.md` §4 and §8: a Widget's eyebrow is its Class, in Geist, sentence case.

| Element | New look |
|---|---|
| "Live widget" head label | Mono label, muted, with the glyph at 12px in `--blue` beside it. The date on the right is a mono label in `--faint`. |
| "YOUR CALL" tag | Mono 11px uppercase 0.08em, `--blue-tint` background, `--blue-ink` text, radius 4px |
| "GO DEEPER" tag | Mono, same size, `--wash-2` background, ink-2 text. Open state: the layer gets `--wash` background, 1px `--rule`, radius 8px (was blue-tint) |
| Source line | Mono 11.5px, `--faint` |
| Colour key labels | 13px muted Inter (unchanged) |

### R5.6 Segmented control (new)

> **Superseded** by `DESIGN.md` §5.1 and §9.3 for the theme button and `WIDGETS.md` §5.1 for Widget controls.

Used for the theme switch in the account menu and for any two-to-four way toggle (for example the compounding split toggle may use it).

A `--wash-2` track, radius 8px, padding 2px. Items are 28px high, padding 0 10px, 500 13px `--muted`, radius 6px. The chosen item gets `--raised` background, ink text and a hairline shadow `0 0 0 .5px rgb(11 13 18 / .16), 0 1px 2px rgb(11 13 18 / .1)` (dark: `0 0 0 1px var(--line)`). Built as a radio group with arrow-key movement.

### R5.7 Chat (amends 5.16)

> **Superseded** by `DESIGN.md` §5.2.

| Bubble | New look |
|---|---|
| Learner | `--blue-fill` background, `--on-blue-fill` text, radius 12px with a 4px bottom-right corner |
| Tutor | `--raised`, 1px `--rule`, radius 12px with a 4px bottom-left corner |
| Speaker label | Mono label: "YOU", "TUTOR", followed by the time in `--faint` |
| Tutor avatar | 28px ink tile (`--fill`), radius 7px, glyph in `--on-fill` |
| Typing dots | `--muted` |

### R5.8 Other components (amends 5.17)

> **Superseded** by `DESIGN.md` §5. None of these components exist on the site, apart from the text input (§5.2) and the Classes menu (§5.1), which follow `DESIGN.md`.

| Component | Change |
|---|---|
| Stamp | Becomes a mono label in a 1px `--line` box, radius 4px, height 22px. No wash background. |
| Facts grid | Hairline grid: 1px `--rule` gaps, no outer box. Label is a mono label; value is display 600 22px. The learner's own value stays blue. |
| Dateline | Mono label in ink, followed by a 12px gap |
| Progress steps | Numbered mono steps joined by 1px rules. `now`: ink number in a 1px ink ring. `done`: `--gain` check in the ring. Upcoming: `--faint`. No pill shapes. |
| FAQ | Summary 600 18px display. The "+" becomes a 16px stroke icon in `--muted` that rotates 45° when open. |
| Input | 48px, 1px `--line`, radius 8px, 16px text, `--paper` background. Hover: border `--ink`. Focus: 2px `--blue` outline. Error text `--loss-ink`. |
| Toast | `--fill` background, `--on-fill` text, radius 8px |
| Tooltip | `--fill` background, `--on-fill` text, radius 8px (in dark it is a light tooltip on a dark page) |
| Menu | `--raised`, `--lift`, radius 12px, padding 6px. Items 36px, radius 7px, hover `--wash`. |

---

## R6. Composition (amends 4.2, 7.2.1, 7.2.2, 7.2.8 and every section head)

> **Superseded** by `DESIGN.md` §5.1 and §5.12 to §5.17, which describe the pages spec #2 built.

### R6.1 Navigation (amends 4.2)

> **Superseded** by `DESIGN.md` §5.1 (ticket #5). The bar is 68px, holds a Classes menu, About, a labelled theme toggle and the account actions, and collapses to "Menu" below `48em`, not at 860px.

- Height 72px, `--paper` background (no blur), sticky. A 1px `--rule` sits under the nav across the page measure, always visible.
- Brand left. Links (15px 500, ink-2, gap 32px) push right with `margin-inline-start: auto`. Then the state's action (R5.1 default size), then a 40px **theme button** (R7).
- At ≤860px the links collapse to "Menu" as before. The theme button stays visible.

### R6.2 Section head (new, used by every titled section)

> **Superseded** by `DESIGN.md` §5.14 (About: heading in 4 of 12 columns) and §5.17 (landing: head in 5 of 12). There is no mono label above a heading.

```
[ H2 ·············· 8 columns ][ body · 4 columns, muted 18px, 8px top offset ]
```

The mono label (old eyebrow) sits above the H2. At ≤1100px the body drops below the H2 at max-width 560px. Sections open with a hairline across the measure, then 28px, then the head, then 56px to the content.

### R6.3 Home hero (replaces the layout in 7.2.1; content and script unchanged)

> **Superseded** by `DESIGN.md` §5.17 (tickets #9 and #10). The hero is the name over the tagline "Learn how money works. Then learn to diversify.", with no Tutor demo window; four landing Widgets follow it (`WIDGETS.md` §14).

The hero stacks instead of splitting:

1. **Head row** on the 12-column grid, aligned to the bottom. H1 "Learn what / things are / worth." spans 8 columns at the hero size. The side column (4 columns) holds the lede, the CTA row and the fine print, with 28px gaps.
2. **The Tutor demo** sits below at full measure, 72px down, as the one raised surface on the page (radius 12px, `--lift-w`, `--raised`). It works like a product window with two panes:
   - Left pane, 5 of 12 columns: the header (avatar, "The Tutor", the recorded note), the question chips and the thread.
   - Right pane, 7 of 12 columns, divided by a 1px `--rule`: the widget the Tutor opened, at **full mode** with its head, title and foot. The skeleton and the "The Tutor picked this widget" caption move here.
   - Height `clamp(560px, 52vw, 760px)`; each pane scrolls on its own.
   - At ≤980px the panes stack (thread first, then widget) and the frame grows to fit.
3. Chips under "Pick a question" use the neutral chip (R5.3). The selected one is ink-filled.

### R6.4 Other home sections

> **Superseded** by `DESIGN.md` §5.17. The landing page's parts are the hero, the Widgets, the Classes, how a Lesson works and a closing card. There is no full-bleed band and no email field: spec #2 puts email capture out of scope.

| Section | Composition |
|---|---|
| Four moves (7.2.2) | A 4-column hairline grid (1px `--rule` gaps, outer cells flush with the measure, no box). Each cell: a 72px picture row holding the glyph at 28px with *n* bars lit, then "MOVE 0*n*" mono label, the name as H3 and the line in muted 15px. 2 × 2 at ≤1100px, one column at ≤640px. |
| Levers story (7.2.3) | Unchanged behaviour. The section head uses the two-tone H2. The sticky stage is a raised widget surface. |
| Colour language (7.2.4) | Moves off the wash band onto paper. Same hairline grid. Tiles 44px on `--wash`. |
| Questions (7.2.5) | Unchanged list. Row height grows to 96px, the stamp becomes the R5.8 stamp, "Play →" is an arrow link, hover adds `--wash`. |
| Trust (7.2.6) | 2px black rules become 1px `--ink` rules (`--record` in dark). |
| Closing (7.2.8) | The one full-bleed band on the page: `--band` background, `--band-ink` text, two-tone headline (first clause `--band-muted`). The four growing bars stay blue. The email field sits on the band with a `--band` matched input (1px `--band-muted` border). The three join steps use mono numbers. |

### R6.5 Inner pages

> **Superseded** by `DESIGN.md` §5.14 (About), §5.15 (Classes index, Class page, Lesson page) and §5.16 (Lesson workspace), from tickets #6, #7 and #8.

Every H1 header uses the page H1 size, left aligned on the grid (8 columns), with the lede in the right 4 columns where there is one. Case pages keep their two-column body; the widget column is the raised surface. About's "At a glance" card becomes a hairline facts grid.

---

## R7. Theme switching (new)

> **Superseded** in part by `DESIGN.md` §5.1 and §9.3. Dark is the default, `diversify-theme` stores the choice, and an icon button with an accessible name switches themes. The rows "Attribute", "No flash" and "Motion" stand.

| Item | Spec |
|---|---|
| Attribute | `data-theme="light" \| "dark"` on `<html>` |
| Default | The system setting (`prefers-color-scheme`) |
| Choice | A 40px quiet icon button in the nav (sun icon in dark, moon in light, 1.7px stroke, `aria-label` "Switch to dark theme" / "Switch to light theme"). The account menu also offers Light / Dark / System as a segmented control. |
| Storage | `localStorage["vi-theme"]` = `light`, `dark` or absent (system), inside try/catch |
| No flash | A blocking inline script in `<head>` sets the attribute before first paint. The `body { background: var(--paper) }` rule from 3.1 stays. |
| Browser chrome | `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">` updated to `--paper` on change |
| Live change | Listen to the media query while no choice is stored. A theme change triggers no chart redraw, because all marks use CSS variables. |
| Motion | No crossfade. The swap is instant. |
| Prototype pill | Gains a theme `select` beside the viewer-state `select`. |

---

## R8. Dark theme validation (extends 2.4)

> **Superseded** by `DESIGN.md` §2.3, which gives the contrast of the colours the site uses. The figures below are for the R2 colours.

Same method as 2.4: OKLab × 100, Machado 2009 at full severity, WCAG 2 contrast. The script that produced these figures reproduces every number in 2.4 exactly.

Signal separation, dark values:

| Pair | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|
| Green ↔ Red | 35.6 | 13.8 | 28.5 | 39.0 |
| Green ↔ Orange | 27.1 | 12.3 | 12.3 | 30.8 |
| Red ↔ Orange | 18.8 | 16.9 | 20.9 | 13.4 |
| Blue ↔ Green | 24.3 | 20.1 | 22.0 | 11.3 |
| Blue ↔ Red | 28.9 | 23.6 | 25.2 | 34.1 |
| Blue ↔ Orange | 31.7 | 31.9 | 26.6 | 29.2 |
| Green ↔ Deep green | 16.1 | 15.9 | 15.3 | 14.5 |
| Red ↔ Deep green | 42.7 | 29.0 | 43.7 | 46.2 |

Every pair clears the floor of 8 under colour blindness and 15 under normal vision. The weakest pair under colour blindness is 11.3, against 5.7 in the light theme. Red and deep green, which must stay apart in light, are safe together in dark, but the light rule still governs layout.

Contrast, dark values:

| Use | Pair | Ratio |
|---|---|---|
| Headings | ink on paper | 17.75 |
| Body | ink-2 on paper | 13.26 |
| Muted | muted on paper / on raised | 7.50 / 6.71 |
| Faint (axis ends only) | faint on paper | 4.57 |
| Blue text | blue on paper / on raised | 5.73 / 5.12 |
| Blue tag text | blue-ink on blue-tint | 8.67 |
| Tag text | gain-ink on gain-tint | 9.12 |
| Tag text | loss-ink on loss-tint | 8.54 |
| Tag text | wait-ink on wait-tint | 8.71 |
| Learner bubble | white on blue-fill | 6.81 |
| Labels on fills | on-gain / on-deep / on-record (paper) on their fills | 8.50 / 14.38 / 17.75 |
| Labels on fills | white on loss | 4.73 |
| Marks on the stage | gain / deep / loss / wait / record on wash | 8.02 / 13.56 / 3.92 / 7.59 / 16.74 |

Every mark clears 3:1 on the dark stage, so the two exceptions in 2.4 (green and orange below 3:1 on wash) do not arise in dark. Their labels, patterns and table views stay anyway, because the light theme still needs them.

---

## R9. Accessibility additions (extends 9)

> **Superseded** in part. The current theme button and target sizes are in `DESIGN.md` §5.1 and §4.3. Follow the accessibility rules in `DESIGN.md` §11 and `WIDGETS.md` §10.

1. Both themes meet every rule in section 9. Contrast is checked per theme (R8).
2. The theme button has a visible label on focus (tooltip) and its `aria-label` names the theme it switches to.
3. `forced-colors: active`: tags and chips get a 1px `CanvasText` border, and hatching falls back to `CanvasText` stripes.
4. Interactive targets stay at least 40px high. The 32px `sm` button gets its hit area from `::after` (R5.1).

---

## R10. QA additions (extends 13)

> **Superseded** by `DESIGN.md` §11, `WIDGETS.md` §13 and ticket #11's review list. The rows below assume the superseded sections (blue focus, 6/8/12px corners, dollar amounts, a 390px phone).

| # | Test | Expected |
|---|---|---|
| 27 | Load any route with the system in dark and nothing stored | Dark theme on first paint, no white flash |
| 28 | Toggle the theme on the home page with the jackpot widget mid-run | Colours swap instantly. The run continues. No chart redraw, no layout shift. |
| 29 | Dark: compounding at 30 years, split on | Black base drawn in near-white, green, then the lighter deep green on top. Segment labels readable. |
| 30 | Dark: levers at "One story worth $84" | Price pin near-white, knobs blue on light thumbs, green tags on dark tints, "You reached the price" tag in blue-ink on blue-tint |
| 31 | Dark: jackpot at 5% | Hatched ghost bars visible on the stage, green bars in front |
| 32 | Inspect every button, chip and tag | No capsule shapes on text. Radii are 6, 8 or 12px. |
| 33 | Search the build for hex literals inside chart and widget code | None. Only `var(--…)` tokens. |
| 34 | Keyboard through the hero at 1440 × 900 in both themes | Focus ring is blue everywhere and visible on ink buttons |
| 35 | 390 × 844, both themes | Hero stacks head, side column, then the demo with thread above widget. No horizontal scroll. |

---

## R11. Open decisions (extends 14)

> **Closed.** Primary button: ink (`DESIGN.md` §5.8). Mono face: none (§3.1). Hero demo: none; four landing Widgets instead (§5.17). Closing band: none; a `--surface` card (§5.17). Theme on launch: dark by default (§9.3).

| Item | Default in this addendum | Alternative |
|---|---|---|
| Primary button colour | Ink, so blue means only "You" | Keep blue buttons at the new sizes and radii. The rest of the addendum works either way. |
| Mono face | IBM Plex Mono | JetBrains Mono or Geist Mono. Any open-licence mono with tabular figures works. |
| Hero demo widget | Full mode in a right-hand pane | Keep compact mode inside the thread, as in 7.2.1 |
| Closing band | Ink band in light, raised band in dark | Stay on paper, with a hairline above |
| Dark theme on launch | Follows the system setting | Light by default, dark on request |
