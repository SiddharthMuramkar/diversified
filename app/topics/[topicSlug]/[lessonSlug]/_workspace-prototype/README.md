# Throwaway pilot Widget design prototype

**Approved visual reference:** Both Widget treatments use the same dark workbench theme as the approved Always visible layout: compact chrome, monospace type, a full-height Tutor, and equal-height Widget and pinned comparison frames on the right. The treatment switch still compares leading with a result versus leading with the evidence; the theme decision did not choose a new evidence order or change the data, pin behavior, renderer, or production UI.

| Treatment | Reading order and visual device |
| --- | --- |
| **A · Impact first** | Leads with the answer, then shows what changed it: signed cash movement bars and cash balance bookends, two facts side by side where they fit, or a timeline across the March cutoff. |
| **B · Filing ledger** | Leads with the input, then the evidence in ruled rows or a dated journal. The answer closes the readout like a total on a statement. |

## Review

For VPS review, follow [Show a browser preview](../../../../../AGENTS.md#show-a-browser-preview). Verify the exact route before sharing it.

Run `npm ci` once, then `npm run dev`, and open either development-only Lesson at `http://localhost:3000`:

- [What do a company’s accounts tell you?](http://localhost:3000/topics/numbers-and-stats/company-accounts?variant=A)
- [When does a sale count?](http://localhost:3000/topics/numbers-and-stats/when-a-sale-counts?variant=A)

Or export a single HTML file and open it in a browser (after `npm ci`):

```sh
node 'app/topics/[topicSlug]/[lessonSlug]/_workspace-prototype/export-standalone.mjs' /tmp/diversify-pilot-widget-visuals.html
```

1. In Lesson 1, pin **Cash flow**, then switch the live statement to **Income statement**. Check whether the negative cash change, positive profit, reporting period, and source can all be found without reading the Tutor.
2. In Lesson 2, pin **Delivery first**, then switch to **Payment first**. Can you see why the month changes, and who still owes what at the cutoff? The dates are hypothetical, not Trent transactions.
3. Switch treatments using the bottom arrows (or left/right keys while either arrow is focused). The chosen live and pinned views stay put. The pinned card has no editable input and its breakdown can be opened without changing the snapshot.
4. Use the sun/moon control to compare Dark and Light. Open **Preview options** to switch Lessons or try the 390 px preview. At 56rem wide and 44rem tall or larger, drag the center divider (or focus it and use the arrow keys; Enter centers it). The Tutor transcript, Widget, and pin scroll independently. Any smaller window or the 390 px option stacks them into one document. The sample Tutor is not interactive.

No live Tutor, grading, persistence, or production render changes are part of this study. The Next.js preview is opt-in and development-only. The exported HTML has no server dependency; issuer source links require internet access.
