"use client";

import { useRef, useState, type ReactNode } from "react";
import type { PilotLessonData } from "@/lib/pilot/lesson-data";
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectCloseQuestion,
  selectEvidence,
  selectFeedback,
  selectMarker,
  selectNotePane,
  selectPanes,
  selectPinFeedback,
  selectQuestionContext,
  selectSavedNotes,
  tutorRequestEvent,
  type PaneKey,
  type PanePosition,
  type WidgetInputs,
  type WidgetPaneView,
  type WorkbenchEvent,
} from "@/lib/pilot/workbench-state";
import { widgetTitle } from "@/lib/pilot/pane-titles";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import PilotCloseQuestion from "./pilot-close-question";
import PilotPaneFeedback from "./pilot-pane-feedback";
import PilotPaneMarker from "./pilot-pane-marker";
import type { SavedNotesPanelProps } from "./pilot-saved-notes-panel";
import type { ShellWidgetPane } from "./pilot-workbench-shell";
import styles from "./pilot-workbench.module.css";
import { usePaneMotion } from "./use-pane-motion";
import { useSavedNotesStorage } from "./use-saved-notes-storage";
import { focusPane } from "./widget-pane-motion";

/** React adapter for the pilot workbench state module. It dispatches events,
 * reads selectors and performs the side effects; every Widget pane rule lives
 * in `lib/pilot/workbench-state.ts`. The panes follow the latest state through the
 * pane motion (`usePaneMotion`), and Saved notes are kept in browser storage
 * (`useSavedNotesStorage`). */
export function usePilotWorkbench<T extends WidgetInputs>(lesson: PilotLessonData) {
  const [initial] = useState(() => initialWorkbenchState<T>(lesson));
  /** What the Tutor conversation and Saved notes show: always the latest state, so a
   * message's marker is on screen before its pane moves. */
  const [transcript, setTranscript] = useState(initial);
  // A Tutor reply arrives in the closure of an older render, so events apply to this ref, never to `state`.
  const latest = useRef(initial);
  /** What the Widget panes show. A change that adds, removes or replaces a pane reaches it inside a View Transition. */
  const panes = usePaneMotion(initial, latest);
  const { state } = panes;
  const notes = useSavedNotesStorage(lesson.lessonId, latest, (event) => dispatch(event));
  const { notesStorage } = notes;

  /** The one place an event is applied, committed to React and recorded: the
   * conversation shows it at once, the panes follow through the motion, Saved notes
   * are stored, and the evidence is written to the console. */
  function dispatch(event: WorkbenchEvent<T>) {
    const next = applyWorkbenchEvent(latest.current, event);
    if (next === latest.current) return;
    latest.current = next;
    setTranscript(next);
    panes.commit(next);
    notes.persist(next);
    for (const record of selectEvidence(next)) console.info("tutor_widget", record);
  }

  function receive(payload: Extract<TutorTurnResult, { status: "completed" }>, request: TutorRequest) {
    dispatch(tutorRequestEvent(lesson.lessonId, payload, request));
  }

  /** The messages for one pane; `top` also serves the "Widget closed" card. */
  function feedback(pane: PanePosition, retry: (question: string) => boolean, sending: boolean) {
    const paneKey = selectPanes(state).find((candidate) => candidate.position === pane)?.key;
    return (
      <PilotPaneFeedback
        position={pane}
        feedback={selectFeedback(state, { sending, pane })}
        pinning={selectPinFeedback(state, pane)}
        sending={sending}
        onRetry={retry}
        onAcceptOffer={() => dispatch({ type: "acceptOffer" })}
        onDeclineOffer={() => dispatch({ type: "declineOffer" })}
        onPin={paneKey ? () => dispatch({ type: "pin", pane: paneKey }) : undefined}
        onNotNow={() => dispatch({ type: "dismissPinPrompt" })}
      />
    );
  }

  /** The open panes as the shell renders them. Each Lesson says how a pane's region is
   * named, which Widget draws a pane, and what shows under a Pinned view beside a live
   * pane (the live-versus-pinned comparison, when the two can be compared). */
  function shellPanes({ retry, sending, regionLabel, widget, comparison }: {
    retry: (question: string) => boolean;
    sending: boolean;
    regionLabel: (pane: WidgetPaneView<T>) => string;
    widget: (pane: WidgetPaneView<T>) => ReactNode;
    comparison: (pinned: WidgetPaneView<T>, live: WidgetPaneView<T>) => ReactNode;
  }): ShellWidgetPane[] {
    const panes = selectPanes(state);
    return panes.map((pane) => {
      const other = panes.find((candidate) => candidate.key !== pane.key);
      return {
        key: pane.key,
        position: pane.position,
        view: pane.view,
        widgetTitle: widgetTitle(pane.selection),
        regionLabel: regionLabel(pane),
        feedback: feedback(pane.position, retry, sending),
        renderKey: pane.renderKey,
        ...(pane.view === "live" && { onPin: () => dispatch({ type: "pin", pane: pane.key }), pinLabel: pane.pinActionLabel }),
        onClose: () => dispatch({ type: "close", pane: pane.key }),
        onRendered: () => dispatch({ type: "rendered", pane: pane.key }),
        onRenderFailure: () => dispatch({ type: "renderFailed", pane: pane.key }),
        children: pane.view === "live" ? widget(pane) : (
          <div className={styles.pinnedStack}>
            {widget(pane)}
            {other?.view === "live" && comparison(pane, other)}
          </div>
        ),
      };
    });
  }

  /** The marker beside the Tutor message of `turnId`, if that message changed a pane or
   * asked about one, with Undo when it replaced or folded away a pane by itself. */
  function marker(turnId: string | undefined) {
    const view = selectMarker(transcript, turnId);
    return view && <PilotPaneMarker marker={view} onGo={focusPane} onUndo={() => dispatch({ type: "undo", turnId: view.turnId })} />;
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
    /** `memory-only` when browser storage is unavailable: notes last for this visit only. */
    notesStorage,
    /** The Saved notes button and panel in the Lesson bar. The notes, newest first, show the
     * latest state at once, like the conversation; only the panes follow inside a View Transition. */
    notesPanel: {
      notes: selectSavedNotes(transcript),
      storage: notesStorage,
      onOpenBeside: (note) => {
        dispatch({ type: "openNoteBeside", note });
        return selectNotePane(latest.current, note);
      },
      onEditLine: (note, line) => dispatch({ type: "editNoteLine", note, line }),
      onDelete: (note) => dispatch({ type: "deleteNote", note }),
    } satisfies SavedNotesPanelProps,
    receive,
    feedback,
    shellPanes,
    marker,
    closeQuestion,
    edit: (pane: PaneKey, inputs: T) => dispatch({ type: "edit", pane, inputs }),
    close: (pane: PaneKey) => dispatch({ type: "close", pane }),
    reopen: () => dispatch({ type: "reopen" }),
    pin: (pane: PaneKey) => dispatch({ type: "pin", pane }),
    rendered: (pane: PaneKey) => dispatch({ type: "rendered", pane }),
    renderFailed: (pane: PaneKey) => dispatch({ type: "renderFailed", pane }),
  };
}
