/** Shared learner-controlled workbench contract for the pilot Lessons.
 * Pure split and pin logic so Lesson 1 and Lesson 2 reuse the same invariants.
 * Transient live/pin state lives in memory only; it is never assessment progress. */

export const SPLIT_TRACK_REM = 0.8 as const;
export const SPLIT_KEY_STEP_PX = 36 as const;

/** Minimum pane sizes (rem) that keep both sides of a split usable. */
export const WIDTH_SPLIT_MIN_REM = { first: 20, second: 22 } as const;
export const HEIGHT_SPLIT_MIN_REM = { first: 10, second: 10 } as const;

export type SplitOrientation = 'vertical' | 'horizontal';
export type SplitBounds = { readonly minPx: number; readonly maxPx: number };

/** Where the dividers start, and where reset returns them: the Tutor's share of the
 * width beside the Widget panes, and the top Widget pane's share of their column.
 * Starting values from the pane prototype (#42); tuning either is a change here. */
export const OPENING_SPLIT = { tutorWidth: 0.4, topPaneHeight: 0.5 } as const;

/** The first pane's opening share for a divider: the width divider sits beside the Tutor. */
export function openingSplitFraction(orientation: SplitOrientation): number {
  return orientation === 'vertical' ? OPENING_SPLIT.tutorWidth : OPENING_SPLIT.topPaneHeight;
}

export function splitBounds(availablePx: number, minFirstPx: number, minSecondPx: number): SplitBounds {
  const available = Math.max(0, availablePx);
  const minPx = Math.min(minFirstPx, available / 2);
  const maxPx = Math.max(minPx, available - Math.min(minSecondPx, available / 2));
  return { minPx, maxPx };
}

export function clampSplitPx(
  positionPx: number,
  availablePx: number,
  minFirstPx: number,
  minSecondPx: number,
): number {
  const { minPx, maxPx } = splitBounds(availablePx, minFirstPx, minSecondPx);
  return Math.max(minPx, Math.min(maxPx, positionPx));
}

/** The opening split for this divider, kept inside both panes' minimums. */
export function resetSplitPx(
  orientation: SplitOrientation,
  availablePx: number,
  minFirstPx: number,
  minSecondPx: number,
): number {
  return clampSplitPx(availablePx * openingSplitFraction(orientation), availablePx, minFirstPx, minSecondPx);
}

export function splitPercent(positionPx: number, availablePx: number): number {
  if (availablePx <= 0) return 50;
  return Math.round((100 * positionPx) / availablePx);
}

export type SplitKeyAction =
  | { readonly kind: 'move'; readonly deltaPx: number }
  | { readonly kind: 'min' }
  | { readonly kind: 'max' }
  | { readonly kind: 'reset' };

export function splitKeyAction(key: string, orientation: SplitOrientation): SplitKeyAction | null {
  if (key === 'Home') return { kind: 'min' };
  if (key === 'End') return { kind: 'max' };
  if (key === 'Enter') return { kind: 'reset' };
  if (orientation === 'vertical') {
    if (key === 'ArrowLeft') return { kind: 'move', deltaPx: -SPLIT_KEY_STEP_PX };
    if (key === 'ArrowRight') return { kind: 'move', deltaPx: SPLIT_KEY_STEP_PX };
    return null;
  }
  if (key === 'ArrowUp') return { kind: 'move', deltaPx: -SPLIT_KEY_STEP_PX };
  if (key === 'ArrowDown') return { kind: 'move', deltaPx: SPLIT_KEY_STEP_PX };
  return null;
}

export function applySplitKey(
  currentPx: number,
  key: string,
  orientation: SplitOrientation,
  availablePx: number,
  minFirstPx: number,
  minSecondPx: number,
): number | null {
  const action = splitKeyAction(key, orientation);
  if (!action) return null;
  const { minPx, maxPx } = splitBounds(availablePx, minFirstPx, minSecondPx);
  switch (action.kind) {
    case 'move':
      return clampSplitPx(currentPx + action.deltaPx, availablePx, minFirstPx, minSecondPx);
    case 'min':
      return minPx;
    case 'max':
      return maxPx;
    case 'reset':
      return resetSplitPx(orientation, availablePx, minFirstPx, minSecondPx);
  }
}

/** Capture an immutable confirmed view. Later live edits cannot mutate it. */
export function capturePinSnapshot<T extends Record<string, unknown>>(inputs: T): Readonly<T> {
  const snapshot = structuredClone(inputs);
  function freeze(value: unknown) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
  }
  freeze(snapshot);
  return snapshot;
}

/** Label for the live Pin action: replacing an existing pin must be explicit. */
export function pinActionLabel(hasPin: boolean, pinIsCurrent: boolean): 'Pin this view' | 'Replace pinned view' {
  return hasPin && !pinIsCurrent ? 'Replace pinned view' : 'Pin this view';
}

export function pinSnapshotsEqual(
  a: Record<string, unknown> | null | undefined,
  b: Record<string, unknown> | null | undefined,
): boolean {
  if (!a || !b) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((key) => Object.is(a[key], b[key]));
}
