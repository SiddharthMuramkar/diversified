"use client";

import { useId, useLayoutEffect, useRef } from "react";
import type { CloseQuestionView } from "@/lib/pilot/workbench-state";
import workbench from "./pilot-workbench.module.css";
import styles from "./pilot-close-question.module.css";

/** The Tutor's close question under its message: "Close it" or "Keep it". Once answered,
 * or once it no longer applies, a quiet line stays in its place. */
export default function PilotCloseQuestion({
  question,
  onCloseIt,
  onKeepIt,
}: {
  question: CloseQuestionView;
  onCloseIt: () => void;
  onKeepIt: () => void;
}) {
  const id = useId();
  const promptId = `${id}-prompt`;
  const detailId = `${id}-detail`;
  const lineRef = useRef<HTMLParagraphElement>(null);
  /** Whether focus was on one of its buttons; cleared when the learner moves focus elsewhere. */
  const focused = useRef(false);
  const pending = question.status === "pending";

  // Focus never moves on its own. Only when the button the learner pressed has gone and
  // focus fell to the page does it go to the line that replaced the buttons.
  useLayoutEffect(() => {
    if (!focused.current || pending) return;
    focused.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) lineRef.current?.focus({ preventScroll: true });
  }, [pending]);

  return (
    <div
      className={styles.closeQuestion}
      data-status={question.status}
      // The transcript is a log; the Widget pane announcements already say what changed.
      aria-live="off"
      {...(pending ? { role: "group", "aria-labelledby": promptId } : {})}
      onFocus={() => { focused.current = true; }}
      onBlur={(event) => {
        // A removed button keeps the flag for the effect above; the learner moving focus away clears it.
        const { target, currentTarget: wrapper } = event;
        queueMicrotask(() => {
          if (target.isConnected && !wrapper.contains(document.activeElement)) focused.current = false;
        });
      }}
    >
      {pending ? (
        <>
          <p id={promptId} className={styles.prompt}>{question.text}</p>
          <p id={detailId} className={styles.detail}>{question.detail}</p>
          <div className={styles.actions}>
            <button type="button" className={workbench.toggleButton} aria-describedby={`${promptId} ${detailId}`} onClick={onCloseIt}>Close it</button>
            <button type="button" className={workbench.toggleButton} aria-describedby={`${promptId} ${detailId}`} onClick={onKeepIt}>Keep it</button>
          </div>
        </>
      ) : (
        <p ref={lineRef} className={styles.answered} tabIndex={-1}>{question.text}</p>
      )}
    </div>
  );
}
