"use client";

import { useRef, useState } from "react";
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectEvidence,
  selectFeedback,
  selectPinActionLabel,
  selectPinnedView,
  selectTutorWidgetInputs,
  selectWidgetPane,
  tutorRequestEvent,
  type WidgetInputs,
  type WorkbenchEvent,
} from "@/lib/pilot/workbench-state";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import styles from "./pilot-workbench.module.css";

/** React adapter for the pilot workbench state module. It dispatches events,
 * reads selectors and performs the side effects; every Widget pane rule lives
 * in `lib/pilot/workbench-state.ts`. */
export function usePreparedWidget<T extends WidgetInputs>(lessonId: string) {
  const [state, setState] = useState(() => initialWorkbenchState<T>(lessonId));
  // A Tutor reply arrives in the closure of an older render, so events apply to this ref, never to `state`.
  const latest = useRef(state);

  /** The one place an event is applied, committed to React and recorded. */
  function dispatch(event: WorkbenchEvent<T>) {
    const next = applyWorkbenchEvent(latest.current, event);
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
    for (const record of selectEvidence(next)) console.info("tutor_widget", record);
  }

  function receive(payload: Extract<TutorTurnResult, { status: "completed" }>, request: TutorRequest) {
    const event = tutorRequestEvent(lessonId, payload, request);
    if (event) dispatch(event);
  }

  function feedback(retry: (question: string) => boolean, sending: boolean) {
    const { answering, failure, retryQuestion, offer } = selectFeedback(state, { sending });
    return (
      <div className={styles.widgetActions}>
        {answering && <p role="status">{answering}</p>}
        {failure && <p role="status">{failure}</p>}
        {retryQuestion && <button type="button" className={styles.toggleButton} disabled={sending} onClick={() => retry(retryQuestion)}>Retry Widget suggestion</button>}
        {offer && <>
          <p role="status">{offer}</p>
          <button type="button" className={styles.toggleButton} onClick={() => dispatch({ type: "acceptOffer" })}>Accept suggested Widget</button>
          <button type="button" className={styles.toggleButton} onClick={() => dispatch({ type: "declineOffer" })}>Decline suggestion</button>
        </>}
      </div>
    );
  }

  return {
    pane: selectWidgetPane(state),
    pinnedView: selectPinnedView(state),
    pinActionLabel: selectPinActionLabel(state),
    tutorWidgetInputs: selectTutorWidgetInputs(state),
    receive,
    feedback,
    edit: (inputs: T) => dispatch({ type: "edit", inputs }),
    setClosed: (closed: boolean) => dispatch({ type: closed ? "close" : "reopen" }),
    pin: () => dispatch({ type: "pin" }),
    removePinnedView: () => dispatch({ type: "removePinnedView" }),
    rendered: () => dispatch({ type: "rendered" }),
    renderFailed: () => dispatch({ type: "renderFailed" }),
  };
}
