"use client";

import { useEffect, useRef, useState } from "react";
import type { PilotLessonData } from "@/lib/pilot/lesson-data";
import { readSavedNotes, sameSavedNotes, savedNotesKey, writeSavedNotes, type NotesStorage } from "@/lib/pilot/saved-notes";
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectCloseQuestion,
  selectEvidence,
  selectFeedback,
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
import type { SavedNotesPanelProps } from "./pilot-saved-notes-panel";
import type { PilotStorageStatus } from "./pilot-workbench-shell";
import notesStyles from "./pilot-saved-notes.module.css";
import styles from "./pilot-workbench.module.css";

const browserStorage = (): NotesStorage => window.localStorage;

/** React adapter for the pilot workbench state module. It dispatches events,
 * reads selectors and performs the side effects; every Widget pane rule lives
 * in `lib/pilot/workbench-state.ts`. Saved notes are read from browser storage
 * after the page opens (so server and first client render match) and written
 * whenever they change; without storage they last for the visit. Two tabs of a
 * Lesson stay in step: what another tab wrote is merged in before each write
 * and whenever it writes, so a pin or a deletion in either tab is kept. */
export function usePreparedWidget<T extends WidgetInputs>(lesson: PilotLessonData) {
  const [state, setState] = useState(() => initialWorkbenchState<T>(lesson));
  // A Tutor reply arrives in the closure of an older render, so events apply to this ref, never to `state`.
  const latest = useRef(state);
  const [notesStorage, setNotesStorage] = useState<PilotStorageStatus>("loading");
  /** Notes are written only after a successful read, so a write never replaces notes this page has not seen. */
  const notesStorageRef = useRef<PilotStorageStatus>("loading");
  /** The notes as last read from or written to storage: the base for merging another tab's changes. */
  const storedNotes = useRef<readonly SavedNote[] | null>(null);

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
    const notes = selectSavedNotes(next);
    if (notesStorageRef.current !== "local" || notes === storedNotes.current) return;
    // Another tab may have written since this one last read or wrote. Merge that in
    // first (its own commit then writes the result), so neither tab's change is lost.
    const read = readSavedNotes(lesson.lessonId, browserStorage);
    if (read.status === "local" && storedNotes.current && !sameSavedNotes(read.notes, storedNotes.current)) {
      queueMicrotask(() => sync(read.notes));
      return;
    }
    storedNotes.current = notes;
    if (writeSavedNotes(lesson.lessonId, notes, browserStorage) === "memory-only") storageStatus("memory-only");
  }

  /** The one place an event is applied, committed to React and recorded. */
  function dispatch(event: WorkbenchEvent<T>) {
    const next = applyWorkbenchEvent(latest.current, event);
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
    persist(next);
    for (const record of selectEvidence(next)) console.info("tutor_widget", record);
  }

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
    /** The Lesson's Saved notes, newest first. */
    savedNotes: selectSavedNotes(state),
    /** `memory-only` when browser storage is unavailable: notes last for this visit only. */
    notesStorage,
    /** The Saved notes button and panel in the Lesson bar. */
    notesPanel: {
      notes: selectSavedNotes(state),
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
    closeQuestion,
    edit: (pane: PaneKey, inputs: T) => dispatch({ type: "edit", pane, inputs }),
    close: (pane: PaneKey) => dispatch({ type: "close", pane }),
    reopen: () => dispatch({ type: "reopen" }),
    pin: (pane: PaneKey) => dispatch({ type: "pin", pane }),
    rendered: (pane: PaneKey) => dispatch({ type: "rendered", pane }),
    renderFailed: (pane: PaneKey) => dispatch({ type: "renderFailed", pane }),
  };
}
