"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { readSavedNotes, savedNotesKey, storeSavedNotes, withSavedNotesLock, type NotesStorage } from "@/lib/pilot/saved-notes";
import { selectSavedNotes, type SavedNote, type WidgetInputs, type WorkbenchEvent, type WorkbenchState } from "@/lib/pilot/workbench-state";
import type { PilotStorageStatus } from "./pilot-workbench-shell";

const browserStorage = (): NotesStorage => window.localStorage;

/** A Lesson's Saved notes in browser storage. They are read after the page opens (so
 * server and first client render match) and brought in with `savedNotesLoaded`; they are
 * written whenever they change (`persist`, called with each new state); without storage
 * they last for the visit. Two tabs of a Lesson stay in step: each write is a turn under
 * the Lesson's Web Lock in which what another tab wrote is merged in first, and another
 * tab's write is merged in as soon as it happens, so a pin or a deletion in either tab is kept. */
export function useSavedNotesStorage<T extends WidgetInputs>(
  lessonId: string,
  latest: RefObject<WorkbenchState<T>>,
  dispatch: (event: WorkbenchEvent<T>) => void,
) {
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
    withSavedNotesLock(lessonId, store, navigator.locks);
  }

  /** This tab's turn at storage, holding the Lesson's lock: another tab's write since this
   * tab last read or wrote is merged in first, then the latest notes are written, so a
   * note pinned or deleted in either tab is kept. */
  function store() {
    if (notesStorageRef.current !== "local") return;
    storing.current = true;
    try {
      const turn = storeSavedNotes(lessonId, {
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

  // Read the Lesson's notes once the page is interactive, and again whenever another tab writes them.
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

  return { notesStorage, persist };
}
