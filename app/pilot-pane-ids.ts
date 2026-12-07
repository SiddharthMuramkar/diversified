import type { PanePosition } from "@/lib/pilot/workbench-state";

/** The DOM ids of the pilot Widget column and its panes, in one place. The shell sets them;
 * the markers link to them and the pane motion finds them. (The motion stylesheet and the
 * smoke scripts name them too.) */
export const WIDGET_WORKSPACE_ID = "widget-workspace";
/** The "Widget closed" card shown when no pane is open. */
export const WIDGET_CLOSED_ID = "widget-closed";
/** Each Widget pane by where it is; the top pane keeps the id the single pane always had. */
export const paneElementId: Readonly<Record<PanePosition, string>> = { top: "widget-pane", bottom: "widget-pane-bottom" };
