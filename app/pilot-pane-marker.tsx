"use client";

import type { PaneKey, PaneMarker } from "@/lib/pilot/workbench-state";
import styles from "./pilot-pane-marker.module.css";

/** The shell's id for the pane at each position. */
const paneIds = { top: "widget-pane", bottom: "widget-pane-bottom" } as const;

/** The small marker beside the "Tutor" label of a message that changed a Widget pane
 * or asked about one. A pane grows out of it and folds back into it
 * (`data-pane-marker` names the message for the motion). While its pane is open it is
 * a link that takes focus to that pane, named by what happened and then where it
 * goes; afterwards it stays, disabled and still focusable, so focus on it never
 * moves. "Folded away" leads nowhere. The live region already announced the change,
 * so the conversation log does not read it out again. */
export default function PilotPaneMarker({ marker, onGo }: { marker: PaneMarker; onGo: (pane: PaneKey) => void }) {
  const { turnId, kind, text, pane } = marker;
  if (kind === "folded") {
    return (
      <span aria-live="off" className={styles.slot}>
        <span className={styles.marker} data-pane-marker={turnId} data-kind={kind}>{text}</span>
      </span>
    );
  }
  return (
    <span aria-live="off" className={styles.slot}>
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
    </span>
  );
}
