# Throwaway prototype: Tutor-driven Widget panes, Saved notes and the compact Lesson bar

**Question:** Do the layout and the motion of spec [#41](https://github.com/SiddharthMuramkar/diversified/issues/41) feel right on a 14- and 16-inch laptop, and which values should production use?

A fixture-only, clickable walkthrough of both pilot Lessons for [#42](https://github.com/SiddharthMuramkar/diversified/issues/42). Fixture Tutor replies drive the Widget panes; no live Tutor, account or network is involved. Nothing in production imports this folder, and it changes no production behaviour. The pane rules in `model.ts` are a small stand-in for the review, not the production workbench state module.

Every figure is read from the reviewed Trent data (`lib/pilot/trent-accounts.ts`, `lib/pilot/trent-revenue.ts`) or Lesson 2's approved hypothetical ₹100 order. No figure is typed in, and no invented company appears.

## Open

- **Live preview:** [127.0.0.1:3108/widget-panes](http://127.0.0.1:3108/widget-panes/) when the private SSH preview tunnel is running (see [Show a browser preview](../../../../../AGENTS.md#show-a-browser-preview)). Lesson 2: [`?lesson=when-a-sale-counts`](http://127.0.0.1:3108/widget-panes/?lesson=when-a-sale-counts).
- **Rebuild** the single HTML file from the repo root, after `npm ci`:

  ```sh
  node 'app/topics/[topicSlug]/[lessonSlug]/_pane-prototype/export-standalone.mjs' /tmp/pane-prototype/index.html
  ```

  Serve the folder that holds it; opened as a `file:` URL everything works except the fixed-viewport frame.

## Walk through

The inverted bar is the review control, not part of the design. On a wide window it sits in the empty middle of the site bar so it covers nothing; on a narrow or short one it is a pill at the bottom that **×** hides.

1. **Next ▸** plays the next step: a fixture Tutor reply, or a learner action done for you. You can do every learner action by hand instead, and **Ask Tutor** plays the next Tutor reply with whatever you typed. **Step n/13** lists the script and jumps to any step. **Restart** starts over and keeps your Saved notes.
2. Each Lesson opens with the Tutor beside one Widget pane. Check the header: site bar and Lesson bar in two rows, about 90px in all, with the Lesson title as the last breadcrumb.
3. Step 1 opens a second pane below. It grows out of the marker on the Tutor message (“Opened below”), and the top pane makes room. Type a draft first: focus and the draft stay where they are. Selecting the marker moves focus to its pane.
4. Step 2 replaces the untouched bottom pane. Change the top Widget (step 3) and the next replacement arrives as an offer in that pane, with **Accept** and **Decline**.
5. Step 6 folds the untouched bottom pane back into its marker. Then pin the top view with the pin icon: a note is saved, the count in **Saved notes** goes up, and the Pinned view appears below. The Tutor then asks before closing it: **Close it** or **Keep it** under the Tutor message.
6. Open **Saved notes** in the Lesson bar. The side panel sits over the Widget column and the Tutor stays usable; Escape closes it and returns focus to the button. Add a line, use **Open beside**, delete a note. Notes are kept per Lesson in this browser, so reload to see them survive. A `?step=n` link keeps notes in memory only.
7. Close a pane with the close icon: the other pane takes the full height. Close the last one to see the “Widget closed” card.
8. Drag either divider, or focus it and use the arrow keys, Home, End and Enter. Enter and double-click reset to the opening split.

## Tune

**Tune** opens the controls. Each one changes the page at once, is written to the URL, and shows the CSS custom property that holds it: site bar and Lesson bar heights, the Tutor's opening width, the two-pane split, open and close durations, the spring bounce for each (the generated `linear()` curve is printed), title-bar height, icon size and hit area. **Values to carry over** prints them as text with a **Copy values** button; paste that into the review comment on #42.

Also under **Tune**: whether an opening pane scales up from its marker or is revealed by clipping, whether a replacement grows from its marker or crossfades in place, the fallback engine without View Transitions (grid rows interpolate, the new pane enters from `@starting-style`), and simulated reduced motion (a crossfade of 120ms, nothing moves). The real system setting is followed too.

## Sizes

The viewport list in the bar frames the page at exactly 1512 × 860, 1728 × 1000 or 1280 × 650, scaled down if this window is smaller, and at 1280 × 600 and 390 × 844 for the stacked layout. For true size, choose **This window** and size the browser to match; the bar reads back the window size and the measured header height. Panes sit side by side from 56rem × 40rem and stack below that, in the order Tutor, top pane, bottom pane, with jump links. The theme control is the sun or moon in the site bar.

## What to look for

- Does the Tutor at 40% leave the Widgets enough room at 1512 wide, and is two panes at 1280 × 650 (about 270px each) still usable?
- Do the open and close springs feel calm? Compare bounce 0, 0.15 and 0.3, and 350–450ms against 250–300ms.
- Are the pin and close icons quiet enough at 1rem in a 2.75rem hit area, and is the 2.75rem title bar the right weight?
- A bar or hit area under 2.75rem puts its targets below the project's 2.75rem rule; the Tune panel says so when that happens.
