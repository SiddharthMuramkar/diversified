/** The browser side of Widget pane motion: turns a plan from `lib/pilot/pane-motion.ts`
 * into one same-document View Transition. The styles are in `app/widget-pane-motion.css`.
 *
 * - Before the change, every pane on screen is named by its key, and so is the "Widget
 *   closed" card and any panel open over the column. A pane that will grow out of a
 *   marker lends its name to that marker, if the marker is fully on screen.
 * - The change is committed inside the transition. Afterwards the panes are named
 *   again, a growing pane takes its marker's name, and a pane that left gives its
 *   name to the marker it folds into. Reduced motion links nothing: a short crossfade.
 * - Names last for one transition. A newer transition skips the one before it; only
 *   the newest cleans up, so a learner acting mid-transition never leaves a pane half drawn.
 *
 * Without View Transitions the change is committed at once, and the column is marked
 * so the CSS fallback can animate it. Focus is never moved here. */

import type { PaneKey } from "@/lib/pilot/workbench-state";
import type { PaneMotion } from "@/lib/pilot/pane-motion";
import { WIDGET_CLOSED_ID, WIDGET_WORKSPACE_ID } from "./pilot-pane-ids";

type Transition = { ready: Promise<void>; finished: Promise<void> };
type Starter = (update: () => void) => Transition;

/** The browser's same-document View Transitions, when it has them. */
function starter(): Starter | null {
  if (typeof document === "undefined") return null;
  const start = (document as Document & { startViewTransition?: Starter }).startViewTransition;
  return typeof start === "function" ? (update) => start.call(document, update) : null;
}

export const paneTransitionsAvailable = () => starter() !== null;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Parts of the page a transition never covers: the composer (marked in the shell) and the sticky site bar. */
const KEEP_CLEAR = "[data-pane-motion-clear], .site-header";
/** Panels open over the Widget column, which stay above the panes. */
function overlays(): HTMLElement[] {
  const open = (element: HTMLElement) => {
    if (element instanceof HTMLDialogElement) return element.open;
    try {
      return element.matches(":popover-open");
    } catch {
      return false;
    }
  };
  return [...document.querySelectorAll<HTMLElement>("main dialog, main [popover]")].filter(open);
}

let generation = 0;
let updatePending = false;
const named = new Set<HTMLElement>();

/** Whether a transition has started but not yet committed its change: it will commit the latest state. */
export const paneUpdatePending = () => updatePending;

const paneName = (key: PaneKey) => `wb-${key}`;
const growName = (key: PaneKey) => `wb-grow-${key}`;

function name(element: HTMLElement, viewTransitionName: string, viewTransitionClass: string) {
  element.style.setProperty("view-transition-name", viewTransitionName);
  element.style.setProperty("view-transition-class", viewTransitionClass);
  named.add(element);
}

function unname(element: HTMLElement) {
  element.style.removeProperty("view-transition-name");
  element.style.removeProperty("view-transition-class");
  named.delete(element);
}

function clear() {
  for (const element of [...named]) unname(element);
  const root = document.documentElement;
  delete root.dataset.paneMotion;
  root.style.removeProperty("--pane-motion-clip");
}

const panes = () => [...document.querySelectorAll<HTMLElement>(`#${WIDGET_WORKSPACE_ID} > [data-pane-key]`)];
const paneElement = (key: PaneKey) => panes().find((element) => element.dataset.paneKey === key) ?? null;
const markerElement = (turnId: string | null) =>
  turnId === null ? null : document.querySelector<HTMLElement>(`[data-pane-marker="${CSS.escape(turnId)}"]`);

/** Only a marker the learner can see may lend its place to a pane: at least half of it,
 * in the window and in every scroller around it. A reply lands at the foot of the
 * Tutor's scroller, so its marker is often cut there; the part over the composer is
 * cut out of the transition too. */
function onScreen(element: HTMLElement | null): element is HTMLElement {
  if (!element?.isConnected) return false;
  const box = element.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return false;
  let [top, right, bottom, left] = [Math.max(box.top, 0), Math.min(box.right, window.innerWidth), Math.min(box.bottom, window.innerHeight), Math.max(box.left, 0)];
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowY === "visible") continue;
    const view = parent.getBoundingClientRect();
    [top, right, bottom, left] = [Math.max(top, view.top), Math.min(right, view.right), Math.min(bottom, view.bottom), Math.max(left, view.left)];
  }
  return right > left && bottom > top && (right - left) * (bottom - top) >= 0.5 * box.width * box.height;
}

/** Part of a pane is on screen, so it can grow there or fold away from there. */
function inView(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight && box.width > 0;
}

/** Everything else on screen takes part under its own name. A pane that keeps its
 * Widget (`keepsWidget`) does not crossfade with itself. */
function nameTheRest(keepsWidget: ReadonlySet<PaneKey>) {
  for (const element of panes()) {
    const key = element.dataset.paneKey ?? "";
    if (!named.has(element)) name(element, paneName(key), keepsWidget.has(key) ? "wb-pane wb-stay" : "wb-pane");
  }
  const closed = document.getElementById(WIDGET_CLOSED_ID);
  if (closed) name(closed, "wb-closed", "wb-card");
  overlays().forEach((element, index) => name(element, `wb-overlay-${index}`, "wb-overlay"));
}

/** The transition's area without the parts it must never cover. */
function keepClear(): string | null {
  const holes = [...document.querySelectorAll<HTMLElement>(KEEP_CLEAR)]
    .map((element) => element.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight);
  if (holes.length === 0) return null;
  const px = (value: number) => `${Math.round(value)}px`;
  const points = ["0 0", "100vw 0", "100vw 100vh", "0 100vh", "0 0"];
  for (const box of holes) {
    const [left, top, right, bottom] = [px(box.left), px(box.top), px(box.right), px(box.bottom)];
    points.push(`${left} ${top}`, `${right} ${top}`, `${right} ${bottom}`, `${left} ${bottom}`, `${left} ${top}`, "0 0");
  }
  return `polygon(evenodd, ${points.join(", ")})`;
}

/** Commit `update` (which must render the change synchronously) inside one View Transition planned by `plan`. */
export function runPaneTransition(plan: PaneMotion, update: () => void): void {
  const start = starter();
  if (!start) {
    update();
    return;
  }
  const reduced = reducedMotion();
  const token = ++generation;
  clear();
  const root = document.documentElement;

  // Before: a marker that a pane grows out of carries that pane's name.
  const grows = reduced ? [] : [...plan.entering, ...plan.replaced].flatMap(({ key, from }) => {
    const marker = markerElement(from);
    return onScreen(marker) ? [{ key, marker }] : [];
  });
  for (const { key, marker } of grows) name(marker, growName(key), "wb-marker");
  // Only a pane the learner can see folds into a marker; one below the window just goes.
  const folds = reduced ? [] : plan.leaving.filter(({ key }) => {
    const pane = paneElement(key);
    return pane !== null && inView(pane);
  });
  const replaced = new Set(plan.replaced.map(({ key }) => key));
  const kept = new Set(plan.staying.filter((key) => !replaced.has(key)));
  nameTheRest(kept);
  root.dataset.paneMotion = plan.timing;
  const clip = keepClear();
  if (clip) root.style.setProperty("--pane-motion-clip", clip);

  const after = () => {
    updatePending = false;
    for (const { marker } of grows) unname(marker);
    for (const element of panes()) unname(element);
    const closed = document.getElementById(WIDGET_CLOSED_ID);
    if (closed) unname(closed);
    overlays().forEach(unname);
    update();
    if (generation !== token) return;
    // After: a pane that grows takes its marker's name; a pane that left gives its name to the marker it folds into.
    for (const { key } of grows) {
      const pane = paneElement(key);
      if (pane && inView(pane)) name(pane, growName(key), "wb-pane wb-grow");
    }
    for (const { key, into } of folds) {
      const marker = markerElement(into);
      if (onScreen(marker)) name(marker, paneName(key), "wb-fold");
    }
    nameTheRest(kept);
  };

  updatePending = true;
  let transition: Transition;
  try {
    transition = start(after);
  } catch {
    if (updatePending) after();
    clear();
    return;
  }
  transition.ready.catch(() => {});
  const done = () => {
    if (generation === token) clear();
  };
  transition.finished.then(done, done);
}

const swapping = new Map<HTMLElement, number>();

/** Widgets about to change in place, committed at once: their panes are marked so the
 * new Widget fades in where it is (app/widget-pane-motion.css). */
export function swapInPlace(keys: readonly PaneKey[]) {
  for (const key of keys) {
    const pane = paneElement(key);
    if (!pane) continue;
    window.clearTimeout(swapping.get(pane));
    pane.setAttribute("data-pane-swap", "");
    swapping.set(pane, window.setTimeout(() => {
      pane.removeAttribute("data-pane-swap");
      swapping.delete(pane);
    }, 1000));
  }
}

/** Without View Transitions, the column is marked so the CSS fallback animates pane changes. */
export function markPaneMotionFallback(column: HTMLElement | null) {
  column?.toggleAttribute("data-pane-motion-fallback", !paneTransitionsAvailable());
}

/** The learner asked to go to a pane: focus its scroll region, bringing it into view. */
export function focusPane(key: PaneKey) {
  paneElement(key)?.querySelector<HTMLElement>('[role="region"]')?.focus();
}
