# Throwaway prototype: the Widget pane lifecycle

**Question:** When should the Widget workspace take up space, and how should it hand the learner back to the Tutor after closing a Widget?

This is an offline, fixture-only walkthrough for [Decide how the Widget pane opens, resizes, and closes](https://github.com/SiddharthMuramkar/diversified/issues/13). The layout and interactions are proposals, not approved spec. The Widget cards use original hypothetical examples and are not a Widget visual design proposal.

## Open

Download [index.html](./index.html) (use GitHub’s download button) and open it in a browser. No server, install, credentials, network access, or browser storage. From a checkout, open this same file directly.

The preview starts in **C · Always visible** to show the three-panel layout immediately. The bottom switcher lets you compare **A · Tutor first**, **B · Collapsed rail**, and **C · Always visible** without clearing the transcript, draft or pinned comparison. In all three, a pin keeps the right pane available even after the upper Widget closes. Remove the pin to see what the variant does when nothing is left. **Fixture controls** can switch between the two pilot Lessons, compare full-window and framed widths, or change post-dismissal behavior independently of the layout choice.

## Walk through

1. Switch to **A · Tutor first** and select **Play a Tutor reply**. Type a draft while the Widget loads. Focus should stay in the draft after the Widget opens. The Tutor reply also explains the concept in text.
2. Drag the center grip, then focus it and try the arrow keys, Home, End and **Reset split**. Scroll the Tutor, Widget, and pinned comparison independently at desktop size; the composer stays outside the transcript scroll. Compare the full-window and two framed widths under **Fixture controls**.
3. Select **Pin this view**, change the upper Widget input and play another reply. The Tutor offers the different Widget instead of replacing your edited view. A repeat request for the same Widget does not reset inputs.
4. Close the upper Widget. The pin remains. **Reopen Widget** restores the last confirmed view and its inputs. Close again and remove the pin to compare the three layouts. After closing, play another reply and compare **Offer it in Tutor chat** with **Open it automatically** for a different Widget. Closing during a slow load always prevents that pending request from reopening the pane.
5. Try **Fail the next Widget load** before opening anything and again while an edited Widget is visible. Check that the transcript still makes sense, that any current view and pin remain, and that **Retry Widget** does not add a duplicate Tutor turn.
6. Make the browser narrow or short. The panes stack and scroll as one document, with **Go to Widgets** and **Back to Tutor** actions. A Tutor reply does not move focus into the Widget; an explicit open/jump can. Resize choices are held in memory until restart or reload.

The splitter uses the [W3C Window Splitter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/) for value and arrow-key semantics. Dismissing a Widget is a separate button rather than an action on the splitter, since it closes the Widget, not the Tutor.
