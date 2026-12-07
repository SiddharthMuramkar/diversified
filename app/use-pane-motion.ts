"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { motionView, planPaneMotion } from "@/lib/pilot/pane-motion";
import type { WidgetInputs, WorkbenchState } from "@/lib/pilot/workbench-state";
import { WIDGET_WORKSPACE_ID } from "./pilot-pane-ids";
import { markPaneMotionFallback, paneTransitionsAvailable, paneUpdatePending, runPaneTransition, swapInPlace } from "./widget-pane-motion";

/** What the Widget panes show, following the workbench's latest state through the pane
 * motion. `commit(next)` is called with each new state: a change that adds, removes or
 * replaces a pane, whatever the event, is planned from what the panes show to the new
 * state; a Widget that only changes in place is committed at once and fades in; anything
 * else waits for the conversation (and the marker a pane grows out of) to render, then
 * moves inside one View Transition. */
export function usePaneMotion<T extends WidgetInputs>(initial: WorkbenchState<T>, latest: RefObject<WorkbenchState<T>>) {
  const [state, setState] = useState(initial);
  /** The state last given to the panes. */
  const shown = useRef(initial);
  /** A pane change waits for the conversation to render, then moves in a View Transition. */
  const motionWanted = useRef(false);

  function showPanes(next: WorkbenchState<T>) {
    shown.current = next;
    setState(next);
  }

  function commit(next: WorkbenchState<T>) {
    if (motionWanted.current || paneUpdatePending()) {
      motionWanted.current = true;
      return;
    }
    const plan = planPaneMotion(motionView(shown.current), motionView(next));
    if (plan?.inPlace) swapInPlace(plan.replaced.map(({ key }) => key));
    if (plan && !plan.inPlace && paneTransitionsAvailable()) motionWanted.current = true;
    else showPanes(next);
  }

  // Once the conversation shows the change (and the marker a pane grows out of), the
  // panes follow inside one View Transition. A transition that has not committed yet
  // commits the latest state when it does, so nothing is planned until it has.
  useLayoutEffect(() => {
    if (!motionWanted.current || paneUpdatePending()) return;
    motionWanted.current = false;
    const plan = planPaneMotion(motionView(shown.current), motionView(latest.current));
    if (!plan || plan.inPlace) {
      if (plan) swapInPlace(plan.replaced.map(({ key }) => key));
      if (shown.current !== latest.current) showPanes(latest.current);
      return;
    }
    runPaneTransition(plan, () => flushSync(() => showPanes(latest.current)));
  });

  // Without View Transitions, the CSS fallback animates the Widget column.
  useEffect(() => markPaneMotionFallback(document.getElementById(WIDGET_WORKSPACE_ID)), []);

  return { state, commit };
}
