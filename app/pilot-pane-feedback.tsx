"use client";

import type { PanePosition, PinFeedback, WorkbenchFeedback } from "@/lib/pilot/workbench-state";
import notesStyles from "./pilot-saved-notes.module.css";
import styles from "./pilot-workbench.module.css";

/** The messages stick to the top of their pane while it scrolls. The pane keeps a scroll
 * padding of their height, so a control that takes focus is never scrolled under them. */
function keepFocusClear(messages: HTMLDivElement | null) {
  const pane = messages?.parentElement;
  if (!messages || !pane) return;
  const measured = new ResizeObserver(() => pane.style.setProperty("--pane-feedback-size", `${messages.offsetHeight}px`));
  measured.observe(messages);
  return () => {
    measured.disconnect();
    pane.style.removeProperty("--pane-feedback-size");
  };
}

/** What one Widget pane says about the Tutor's requests: that the Tutor is answering,
 * that a suggested Widget did not load (with a retry), the Tutor's offer, its suggestion
 * to pin, and why a pin saved nothing. An offer and the pin prompt are each a group of
 * quiet buttons labelled by their own words. They stay in sight while the learner
 * scrolls the pane. `top` also serves the "Widget closed" card. */
export default function PilotPaneFeedback({
  position,
  feedback,
  pinning,
  sending,
  onRetry,
  onAcceptOffer,
  onDeclineOffer,
  onPin,
  onNotNow,
}: {
  position: PanePosition;
  feedback: WorkbenchFeedback;
  pinning: PinFeedback;
  sending: boolean;
  onRetry: (question: string) => void;
  onAcceptOffer: () => void;
  onDeclineOffer: () => void;
  /** Pins this pane's view; without it the pin prompt is not shown. */
  onPin?: () => void;
  onNotNow: () => void;
}) {
  const { answering, failure, retryQuestion, offer } = feedback;
  const suggestion = onPin ? pinning.suggestion : null;
  if (!answering && !failure && !offer && !suggestion && !pinning.full) return null;
  const offerId = `${position}-pane-offer`;
  const promptId = `${position}-pane-pin-prompt`;
  const pinnedView = offer?.of === "pinned-view";
  return (
    <div className={`${styles.widgetActions} ${styles.paneFeedback}`} ref={keepFocusClear}>
      {answering && <p role="status">{answering}</p>}
      {failure && <p role="status">{failure}</p>}
      {retryQuestion && <button type="button" className={styles.quietButton} disabled={sending} onClick={() => onRetry(retryQuestion)}>Retry Widget suggestion</button>}
      {offer && (
        <div role="group" aria-labelledby={offerId} className={styles.offer}>
          <p role="status" id={offerId}>{offer.text}</p>
          <button type="button" className={styles.quietButton} onClick={onAcceptOffer}>{pinnedView ? "Show Pinned view" : "Accept suggested Widget"}</button>
          <button type="button" className={styles.quietButton} onClick={onDeclineOffer}>{pinnedView ? "Keep this Widget" : "Decline suggestion"}</button>
        </div>
      )}
      {suggestion && (
        <div className={notesStyles.pinPrompt} role="group" aria-labelledby={promptId} data-pin-prompt="">
          <p id={promptId}>{suggestion}</p>
          {/* The title bar's pin is "Pin this view"; this one says whose suggestion it answers. */}
          <button type="button" className={styles.quietButton} aria-label="Pin this view, as the Tutor suggests" onClick={onPin}>Pin this view</button>
          <button type="button" className={styles.quietButton} onClick={onNotNow}>Not now</button>
        </div>
      )}
      {pinning.full && <p className={notesStyles.notesFull} data-notes-full="">{pinning.full}</p>}
    </div>
  );
}
