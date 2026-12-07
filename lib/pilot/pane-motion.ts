/** Which transition a Widget pane change gets, planned from the workbench state
 * before and after one event. Nothing here knows which event it was, so any event
 * that adds, removes or replaces a pane gets its motion.
 *
 * - A pane that arrives grows out of the marker of the Tutor message that brought
 *   it, when that message's marker is new with this change.
 * - A pane whose Widget changes in place is replaced, also from a new marker.
 * - A pane that leaves folds back into a marker: the new one of the message that
 *   folded it away, else the latest marker that led to it.
 * - Panes that arrive or change take the open timing; panes that only leave, the close timing.
 * - When only Widgets change in place and none grows out of a new marker (an offer the
 *   learner accepts in the pane, a Pinned view shown over an untouched Widget), the
 *   change is in place: committed at once, with the new Widget fading in, so what the
 *   learner pressed answers at once.
 *
 * The browser side (app/widget-pane-motion.ts) turns a plan into a View Transition. */

import { selectMarkers, selectPanes, type PaneKey, type WorkbenchState } from './workbench-state';

/** What the motion reads of one workbench state. */
export type MotionView = {
  readonly panes: readonly { readonly key: PaneKey; readonly renderKey: string }[];
  readonly markers: readonly {
    readonly turnId: string;
    readonly paneKey: PaneKey | null;
    readonly leadsTo: PaneKey | null;
  }[];
};

export function motionView(state: WorkbenchState): MotionView {
  return {
    panes: selectPanes(state).map(({ key, renderKey }) => ({ key, renderKey })),
    markers: selectMarkers(state).map(({ turnId, paneKey, pane }) => ({ turnId, paneKey, leadsTo: pane?.key ?? null })),
  };
}

/** Each pane names the Tutor message whose marker it grows from (`from`) or folds into (`into`); null for none. */
export type PaneMotion = {
  readonly timing: 'open' | 'close';
  readonly entering: readonly { readonly key: PaneKey; readonly from: string | null }[];
  readonly replaced: readonly { readonly key: PaneKey; readonly from: string | null }[];
  readonly leaving: readonly { readonly key: PaneKey; readonly into: string | null }[];
  /** Panes on screen both before and after, top first as they end up. */
  readonly staying: readonly PaneKey[];
  /** Only Widgets changing in place, none from a new marker: no View Transition is needed. */
  readonly inPlace: boolean;
};

/** The motion from `before` to `after`, or null when no pane arrives, leaves or changes its Widget. */
export function planPaneMotion(before: MotionView, after: MotionView): PaneMotion | null {
  const earlier = new Map(before.panes.map((pane) => [pane.key, pane.renderKey]));
  const later = new Set(after.panes.map((pane) => pane.key));
  const known = new Set(before.markers.map((marker) => marker.turnId));
  const fresh = after.markers.filter((marker) => !known.has(marker.turnId));
  const grownFrom = (key: PaneKey) => fresh.find((marker) => marker.leadsTo === key)?.turnId ?? null;
  const foldedInto = (key: PaneKey) =>
    fresh.find((marker) => marker.paneKey === key)?.turnId ??
    before.markers.findLast((marker) => marker.leadsTo === key)?.turnId ??
    null;

  const entering = after.panes.filter((pane) => !earlier.has(pane.key)).map(({ key }) => ({ key, from: grownFrom(key) }));
  const replaced = after.panes
    .filter((pane) => earlier.has(pane.key) && earlier.get(pane.key) !== pane.renderKey)
    .map(({ key }) => ({ key, from: grownFrom(key) }));
  const leaving = before.panes.filter((pane) => !later.has(pane.key)).map(({ key }) => ({ key, into: foldedInto(key) }));
  if (entering.length === 0 && replaced.length === 0 && leaving.length === 0) return null;
  return {
    timing: entering.length > 0 || replaced.length > 0 ? 'open' : 'close',
    entering,
    replaced,
    leaving,
    staying: after.panes.filter((pane) => earlier.has(pane.key)).map(({ key }) => key),
    inPlace: entering.length === 0 && leaving.length === 0 && replaced.every(({ from }) => from === null),
  };
}
