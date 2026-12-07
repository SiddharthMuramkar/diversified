"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { PilotLessonData } from "@/lib/pilot/lesson-data";
import { motionView, planPaneMotion } from "@/lib/pilot/pane-motion";
import { readSavedNotes, savedNotesKey, storeSavedNotes, withSavedNotesLock, type NotesStorage } from "@/lib/pilot/saved-notes";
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
  type SavedNote,
  type WidgetInputs,
  type WorkbenchEvent,
  type WorkbenchState,
} from "@/lib/pilot/workbench-state";
import type { TutorRequest } from "@/lib/tutor/client-state";
import type { TutorTurnResult } from "@/lib/tutor/tutor-turn";
import PilotCloseQuestion from "./pilot-close-question";
import PilotPaneMarker from "./pilot-pane-marker";
import type { SavedNotesPanelProps } from "./pilot-saved-notes-panel";
import type { PilotStorageStatus } from "./pilot-workbench-shell";
import notesStyles from "./pilot-saved-notes.module.css";
import styles from "./pilot-workbench.module.css";
import { focusPane, markPaneMotionFallback, paneTransitionsAvailable, paneUpdatePending, runPaneTransition, swapInPlace } from "./widget-pane-motion";

const browserStorage = (): NotesStorage => window.localStorage;

/** React adapter for the pilot workbench state module. It dispatches events,
 * reads selectors and performs the side effects; every Widget pane rule lives
 * in `lib/pilot/workbench-state.ts`. Saved notes are read from browser storage
 * after the page opens (so server and first client render match) and written
 * whenever they change; without storage they last for the visit. Two tabs of a
 * Lesson stay in step: each write is a turn under the Lesson's Web Lock in which
 * what another tab wrote is merged in first, and another tab's write is merged in
 * as soon as it happens, so a pin or a deletion in either tab is kept. */
export function usePreparedWidget<T extends WidgetInputs>(lesson: PilotLessonData) {
  /** What the Widget panes show. A change that adds, removes or replaces a pane reaches it inside a View Transition. */
  const [state, setState] = useState(() => initialWorkbenchState<T>(lesson));
  /** What the Tutor conversation and Saved notes show: always the latest state, so a
   * message's marker is on screen before its pane moves. */
  const [transcript, setTranscript] = useState(state);
  // A Tutor reply arrives in the closure of an older render, so events apply to this ref, never to `state`.
  const latest = useRef(state);
  /** The state last given to the panes. */
  const shown = useRef(state);
  /** A pane change waits for the conversation to render, then moves in a View Transition. */
  const motionWanted = useRef(false);
  const [notesStorage, setNotesStorage] = useState<PilotStorageStatus>("loading");
  /** Notes are written only after a successful read, so a write never replaces notes this page has not seen. */
  const notesStorageRef = useRef<PilotStorageStatus>("loading");
  /** The notes as last read from or written to storage: the base for merging another tab's changes. */
  const storedNotes = useRef<readonly SavedNote[] | null>(null);
  /** Set while this tab takes its turn at storage, which writes the latest notes itself. */
  const storing = useRef(false);

  function storageStatus(status: PilotStorageStatus) {
    notesStorageRef.current = status;
    setNotesStorage(status);
  }

  /** Brings in the notes storage holds now, judged against what this tab last read or wrote. */
  function sync(stored: readonly SavedNote[]) {
    const base = storedNotes.current;
    storedNotes.current = stored;
    dispatch({ type: "savedNotesLoaded", notes: stored, base });
  }

  function persist(next: WorkbenchState<T>) {
    if (notesStorageRef.current !== "local" || storing.current || selectSavedNotes(next) === storedNotes.current) return;
    withSavedNotesLock(lesson.lessonId, store, navigator.locks);
  }

  /** This tab's turn at storage, holding the Lesson's lock: another tab's write since this
   * tab last read or wrote is merged in first, then the latest notes are written, so a
   * note pinned or deleted in either tab is kept. */
  function store() {
    if (notesStorageRef.current !== "local") return;
    storing.current = true;
    try {
      const turn = storeSavedNotes(lesson.lessonId, {
        base: storedNotes.current,
        notes: () => selectSavedNotes(latest.current),
        merge: (stored, base) => dispatch({ type: "savedNotesLoaded", notes: stored, base }),
      }, browserStorage);
      storedNotes.current = turn.base;
      if (turn.status === "memory-only") storageStatus("memory-only");
    } finally {
      storing.current = false;
    }
  }

  function showPanes(next: WorkbenchState<T>) {
    shown.current = next;
    setState(next);
  }

  /** The one place an event is applied, committed to React and recorded. Any change
   * that adds, removes or replaces a pane, whatever the event, is planned from what the
   * panes show to the new state: a Widget that only changes in place is committed at
   * once and fades in; anything else moves inside a View Transition (see below). */
  function dispatch(event: WorkbenchEvent<T>) {
    const next = applyWorkbenchEvent(latest.current, event);
    if (next === latest.current) return;
    latest.current = next;
    setTranscript(next);
    if (motionWanted.current || paneUpdatePending()) motionWanted.current = true;
    else {
      const plan = planPaneMotion(motionView(shown.current), motionView(next));
      if (plan?.inPlace) swapInPlace(plan.replaced.map(({ key }) => key));
      if (plan && !plan.inPlace && paneTransitionsAvailable()) motionWanted.current = true;
      else showPanes(next);
    }
    persist(next);
    for (const record of selectEvidence(next)) console.info("tutor_widget", record);
  }

  // Once the conversation shows the change (and the marker a pane grows out of), the
  // panes follow inside one View Transition. A transition that has not committed yet
  // commits the latest state when it does, so nothing is planned until it has.
  useLayoutEffect(() => {
    if (!motionWanted.current || paneUpdatePending()) return;
    motionWanted.current = false;
    const plan = planPaneMotion(motionView(shown.current), motionView(latest.current));
    if (!plan || plan.inPlace) {
      if (plan) swapInPlace(plan.replaced.map(({ key }) => key));
      if (shown.current !== latest.current) showPanes(latest.current);
      return;
    }
    runPaneTransition(plan, () => flushSync(() => showPanes(latest.current)));
  });

  // Without View Transitions, the CSS fallback animates the Widget column.
  useEffect(() => markPaneMotionFallback(document.getElementById("widget-workspace")), []);

  // Read the Lesson's notes once the page is interactive, and again whenever another tab writes them.
  const lessonId = lesson.lessonId;
  useEffect(() => {
    function load() {
      const read = readSavedNotes(lessonId, browserStorage);
      if (read.status === "memory-only") {
        if (notesStorageRef.current === "loading") storageStatus("memory-only");
        return;
      }
      if (notesStorageRef.current === "loading") storageStatus("local");
      sync(read.notes);
    }
    const frame = window.requestAnimationFrame(load);
    function written(event: StorageEvent) {
      if (notesStorageRef.current === "local" && (event.key === null || event.key === savedNotesKey(lessonId))) load();
    }
    window.addEventListener("storage", written);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", written);
    };
    // `dispatch` only reads refs, so the first render's copy stays correct.
  }, [lessonId]);

  function receive(payload: Extract<TutorTurnResult, { status: "completed" }>, request: TutorRequest) {
    const event = tutorRequestEvent(lesson.lessonId, payload, request);
    if (event) dispatch(event);
  }

  /** The messages for one pane; `top` also serves the "Widget closed" card. */
  function feedback(pane: PanePosition, retry: (question: string) => boolean, sending: boolean) {
    const { answering, failure, retryQuestion, offer } = selectFeedback(state, { sending, pane });
    const pinning = selectPinFeedback(state, pane);
    const paneKey = selectPanes(state).find((candidate) => candidate.position === pane)?.key;
    if (!answering && !failure && !offer && !pinning.suggestion && !pinning.full) return null;
    const pinnedView = offer?.of === "pinned-view";
    return (
      <div className={styles.widgetActions}>
        {answering && <p role="status">{answering}</p>}
        {failure && <p role="status">{failure}</p>}
        {retryQuestion && <button type="button" className={styles.quietButton} disabled={sending} onClick={() => retry(retryQuestion)}>Retry Widget suggestion</button>}
        {offer && <>
          <p role="status">{offer.text}</p>
          <button type="button" className={styles.quietButton} onClick={() => dispatch({ type: "acceptOffer" })}>{pinnedView ? "Show Pinned view" : "Accept suggested Widget"}</button>
          <button type="button" className={styles.quietButton} onClick={() => dispatch({ type: "declineOffer" })}>{pinnedView ? "Keep this Widget" : "Decline suggestion"}</button>
        </>}
        {pinning.suggestion && paneKey && (
          <div className={notesStyles.pinPrompt} data-pin-prompt="">
            <p>{pinning.suggestion}</p>
            <button type="button" className={styles.quietButton} onClick={() => dispatch({ type: "pin", pane: paneKey })}>Pin this view</button>
            <button type="button" className={styles.quietButton} onClick={() => dispatch({ type: "dismissPinPrompt" })}>Not now</button>
          </div>
        )}
        {pinning.full && <p className={notesStyles.notesFull} data-notes-full="">{pinning.full}</p>}
      </div>
    );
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
    /** The Lesson's Saved notes, newest first. Like the conversation, they show the
     * latest state at once; only the panes follow inside a View Transition. */
    savedNotes: selectSavedNotes(transcript),
    /** `memory-only` when browser storage is unavailable: notes last for this visit only. */
    notesStorage,
    /** The Saved notes button and panel in the Lesson bar. */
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
