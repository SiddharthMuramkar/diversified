"use client";

import { useRef, useState } from "react";
import type { PilotLessonData } from "@/lib/pilot/lesson-data";
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectCloseQuestion,
  selectEvidence,
  selectFeedback,
  selectPanes,
  selectQuestionContext,
  tutorRequestEvent,
  type PaneKey,
  type PanePosition,
  type WidgetInputs,
  type WorkbenchEvent,
} from "@/lib/pilot/workbench-state";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import PilotCloseQuestion from "./pilot-close-question";
import styles from "./pilot-workbench.module.css";

/** React adapter for the pilot workbench state module. It dispatches events,
 * reads selectors and performs the side effects; every Widget pane rule lives
 * in `lib/pilot/workbench-state.ts`. */
export function usePreparedWidget<T extends WidgetInputs>(lesson: PilotLessonData) {
  const [state, setState] = useState(() => initialWorkbenchState<T>(lesson));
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
    const event = tutorRequestEvent(lesson.lessonId, payload, request);
    if (event) dispatch(event);
  }

  /** The messages for one pane; `top` also serves the "Widget closed" card. */
  function feedback(pane: PanePosition, retry: (question: string) => boolean, sending: boolean) {
    const { answering, failure, retryQuestion, offer } = selectFeedback(state, { sending, pane });
    if (!answering && !failure && !offer) return null;
    const pinnedView = offer?.of === "pinned-view";
    return (
      <div className={styles.widgetActions}>
        {answering && <p role="status">{answering}</p>}
        {failure && <p role="status">{failure}</p>}
        {retryQuestion && <button type="button" className={styles.toggleButton} disabled={sending} onClick={() => retry(retryQuestion)}>Retry Widget suggestion</button>}
        {offer && <>
          <p role="status">{offer.text}</p>
          <button type="button" className={styles.toggleButton} onClick={() => dispatch({ type: "acceptOffer" })}>{pinnedView ? "Show Pinned view" : "Accept suggested Widget"}</button>
          <button type="button" className={styles.toggleButton} onClick={() => dispatch({ type: "declineOffer" })}>{pinnedView ? "Keep this Widget" : "Decline suggestion"}</button>
        </>}
      </div>
    );
  }

  /** The close question under the Tutor message of `turnId`, if that message asked one. */
  function closeQuestion(turnId: string | undefined) {
    const question = selectCloseQuestion(state, turnId);
    if (!question || turnId === undefined) return null;
    return (
      <PilotCloseQuestion
        question={question}
        onCloseIt={() => dispatch({ type: "closeIt", turnId })}
        onKeepIt={() => dispatch({ type: "keepIt", turnId })}
      />
    );
  }

  return {
    panes: selectPanes(state),
    /** Sent with each question; the mark stays in the browser. */
    questionContext: selectQuestionContext(state),
    announcement: selectAnnouncement(state),
    receive,
    feedback,
    closeQuestion,
    edit: (pane: PaneKey, inputs: T) => dispatch({ type: "edit", pane, inputs }),
    close: (pane: PaneKey) => dispatch({ type: "close", pane }),
    reopen: () => dispatch({ type: "reopen" }),
    pin: (pane: PaneKey) => dispatch({ type: "pin", pane }),
    rendered: (pane: PaneKey) => dispatch({ type: "rendered", pane }),
    renderFailed: (pane: PaneKey) => dispatch({ type: "renderFailed", pane }),
  };
}
