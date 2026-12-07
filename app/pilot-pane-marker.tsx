"use client";

import { useId, useLayoutEffect, useRef } from "react";
import type { PaneKey, PaneMarker, PaneUndo } from "@/lib/pilot/workbench-state";
import workbench from "./pilot-workbench.module.css";
import styles from "./pilot-pane-marker.module.css";

/** The shell's id for the pane at each position. */
const paneIds = { top: "widget-pane", bottom: "widget-pane-bottom" } as const;

/** The small marker beside the "Tutor" label of a message that changed a Widget pane
 * or asked about one. A pane grows out of it and folds back into it
 * (`data-pane-marker` names the message for the motion). While its pane is open it is
 * a link that takes focus to that pane, named by what happened and then where it
 * goes; afterwards it stays, disabled and still focusable, so focus on it never
 * moves. "Folded away" leads nowhere. A message that replaced or folded away a pane
 * by itself has a quiet "Undo" beside its marker. The live region already announced
 * the change, so the conversation log does not read it out again. */
export default function PilotPaneMarker({ marker, onGo, onUndo }: {
  marker: PaneMarker;
  onGo: (pane: PaneKey) => void;
  onUndo?: () => void;
}) {
  const { turnId, kind, text, pane, undo } = marker;
  const chip = kind === "folded" ? (
    <span className={styles.marker} data-pane-marker={turnId} data-kind={kind}>{text}</span>
  ) : (
    <a
      className={styles.marker}
      {...(pane ? { href: `#${paneIds[pane.at]}` } : { role: "link", tabIndex: 0, "aria-disabled": true })}
      aria-label={`${text}. ${pane ? `Go to the ${pane.at} Widget pane.` : "That pane is no longer open."}`}
      data-pane-marker={turnId}
      data-kind={kind}
      onClick={(event) => {
        event.preventDefault();
        if (pane) onGo(pane.key);
      }}
    >
      {text}
    </a>
  );
  return (
    <span aria-live="off" className={styles.slot}>
      {chip}
      {undo && onUndo && <PaneUndoControl undo={undo} onUndo={onUndo} />}
    </span>
  );
}

/** "Undo" while the change can be taken back; afterwards a quiet line in its place. */
function PaneUndoControl({ undo, onUndo }: { undo: PaneUndo; onUndo: () => void }) {
  const detailId = useId();
  const lineRef = useRef<HTMLSpanElement>(null);
  /** Whether the learner pressed Undo, so focus that fell with the button can land on the line. */
  const pressed = useRef(false);
  const available = undo.status === "available";

  // Focus never moves on its own. Only when the button the learner pressed has gone
  // and focus fell to the page does it go to the line that took the button's place.
  useLayoutEffect(() => {
    if (!pressed.current || available) return;
    pressed.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) lineRef.current?.focus({ preventScroll: true });
  }, [available]);

  if (!available) {
    return <span ref={lineRef} className={styles.undoLine} tabIndex={-1} data-undo={undo.status}>{undo.text}</span>;
  }
  return (
    <>
      <button
        type="button"
        className={`${workbench.quietButton} ${styles.undo}`}
        aria-describedby={detailId}
        onClick={() => {
          pressed.current = true;
          onUndo();
        }}
      >
        {undo.text}
      </button>
      <span id={detailId} hidden>{undo.detail}</span>
    </>
  );
}
