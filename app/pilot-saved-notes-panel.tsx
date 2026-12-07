"use client";

import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { MAX_NOTE_LINE_LENGTH, MAX_SAVED_NOTES } from "@/lib/pilot/saved-notes";
import { IconButton, PaneIcon } from "./pilot-icon-button";
import type { PilotStorageStatus } from "./pilot-workbench-shell";
import panelStyles from "./pilot-saved-notes-panel.module.css";
import styles from "./pilot-workbench.module.css";

/** What the Saved notes button and its panel need from the workbench. Every change
 * is a workbench event, so it goes through the hook's one commit point. */
export type SavedNotesPanelProps = {
  /** The Lesson's Saved notes, newest first. */
  notes: readonly { readonly id: string; readonly caption: string; readonly line: string }[];
  /** `loading` until browser storage has been read: the count is not known before then. */
  storage: PilotStorageStatus;
  /** Shows the note as a Pinned view beside the live Widget, and returns the key of the
   * Widget pane that shows it or offers it, or null when the note has gone. */
  onOpenBeside: (note: string) => string | null;
  onEditLine: (note: string, line: string) => void;
  onDelete: (note: string) => void;
};

const PANEL_ID = "saved-notes";
const TITLE_ID = "saved-notes-title";

/** How the panel was closed, which decides where focus goes. */
type Closing = "escape" | "close-button" | "toggle" | "scrim" | "open-beside";

/** The Saved notes button for the Lesson bar and the panel it opens over the Widget
 * column. The shell places both and makes the Widget panes inert while the panel
 * covers them; the Tutor is never covered. `paneRegion` finds a Widget pane's
 * scroll region by its key. */
export function useSavedNotesPanel(savedNotes: SavedNotesPanelProps | undefined, paneRegion: (pane: string) => HTMLElement | null) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  if (!savedNotes) return { open: false, button: null, panel: null };

  function close(how: Closing) {
    setOpen(false);
    // Escape and the panel's own close button return focus to the button that opened
    // it. A click on the dimmed Widget column returns it without scrolling the page;
    // "Open beside" sends it to the pane instead (see SavedNotesPanel).
    if (how === "escape" || how === "close-button") buttonRef.current?.focus();
    if (how === "scrim") buttonRef.current?.focus({ preventScroll: true });
  }

  return {
    open,
    button: (
      <SavedNotesButton
        buttonRef={buttonRef}
        count={savedNotes.notes.length}
        ready={savedNotes.storage !== "loading"}
        expanded={open}
        onToggle={() => (open ? close("toggle") : setOpen(true))}
        onEscape={() => close("escape")}
      />
    ),
    panel: <SavedNotesPanel {...savedNotes} open={open} onClose={close} paneRegion={paneRegion} buttonRef={buttonRef} />,
  };
}

/** "Saved notes · N". N is shown once the notes have been read from this browser. */
function SavedNotesButton({ buttonRef, count, ready, expanded, onToggle, onEscape }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  count: number;
  ready: boolean;
  expanded: boolean;
  onToggle: () => void;
  onEscape: () => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`${styles.quietButton} ${panelStyles.barButton}`}
      aria-expanded={expanded}
      aria-controls={PANEL_ID}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !expanded) return;
        event.preventDefault();
        onEscape();
      }}
    >
      <PaneIcon kind="notes" />
      <span>Saved notes</span>
      {/* Until storage is read the count is unknown; its space is kept so the bar does not shift. */}
      <span className={panelStyles.count} data-ready={ready || undefined} aria-hidden={ready ? undefined : true}>
        {` · ${ready ? count : 0}`}
      </span>
    </button>
  );
}

/** Where focus goes once the learner's own action in the panel has re-rendered it. */
type FocusAfter = { readonly to: "pane"; readonly pane: string } | { readonly to: "note"; readonly index: number };

/** A labelled, non-modal dialog over the Widget column (decision 19). It is not in the
 * top layer (`show()`, not `showModal()` or a popover): it belongs to the Widget column,
 * under the site and Lesson bars, sized by the column, and the Tutor beside it stays usable. */
function SavedNotesPanel({ notes, storage, onOpenBeside, onEditLine, onDelete, open, onClose, paneRegion, buttonRef }: SavedNotesPanelProps & {
  open: boolean;
  onClose: (how: Closing) => void;
  paneRegion: (pane: string) => HTMLElement | null;
  buttonRef: RefObject<HTMLButtonElement | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const after = useRef<FocusAfter | null>(null);
  /** A press that started on the dimmed Widget column, not in the panel. */
  const pressedOutside = useRef(false);

  // The native dialog follows the learner's choice. Opening moves focus into it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      after.current = null;
      dialog.show();
      if (!dialog.contains(document.activeElement)) dialog.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
      // In the stacked layout the Widget column is further down the page: bring the
      // panel's top into view. Side by side the page does not scroll, so nothing moves.
      dialog.scrollIntoView({ block: "start" });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Focus never moves on its own. After "Open beside" it goes to the pane that shows
  // the note, once that pane is on screen; after "Delete" to the next note, the one
  // before, or the empty message. Only while it is still where the learner left it.
  useLayoutEffect(() => {
    const next = after.current;
    const dialog = dialogRef.current;
    if (!next || !dialog) return;
    const active = document.activeElement;
    const untouched = !active || active === document.body || dialog.contains(active) || active === buttonRef.current;
    if (!untouched) {
      after.current = null;
      return;
    }
    if (next.to === "pane") {
      const region = paneRegion(next.pane);
      if (!region || region.closest("[inert]")) return;
      after.current = null;
      region.focus();
      return;
    }
    after.current = null;
    const captions = dialog.querySelectorAll<HTMLElement>("[data-note-caption]");
    (captions[next.index] ?? captions[next.index - 1] ?? dialog.querySelector<HTMLElement>("[data-notes-empty]"))?.focus();
  });

  const count = notes.length === 0 ? "" : `${notes.length} of ${MAX_SAVED_NOTES} notes, newest first. `;
  const kept = storage === "loading" ? "Reading your Saved notes from this browser…"
    : storage === "memory-only" ? `${count}Browser storage is unavailable, so notes last for this visit only.`
    : `${count}Notes stay in this browser for this Lesson. Only you save or delete a note.`;

  return (
    <dialog
      ref={dialogRef}
      id={PANEL_ID}
      className={panelStyles.panel}
      aria-labelledby={TITLE_ID}
      onClose={() => {
        if (open) onClose("toggle");
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing || event.defaultPrevented) return;
        event.preventDefault();
        onClose("escape");
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Only a press and release both on the dimmed Widget column close the panel,
        // so selecting text that ends outside the panel does not.
        if (pressedOutside.current && event.target === event.currentTarget) onClose("scrim");
        pressedOutside.current = false;
      }}
    >
      <div className={panelStyles.sheet}>
        <header className={panelStyles.head}>
          <h2 id={TITLE_ID}>Saved notes</h2>
          <IconButton icon="close" label="Close Saved notes" onClick={() => onClose("close-button")} />
        </header>
        <div className={panelStyles.body}>
          <p className={panelStyles.meta}>{kept}</p>
          {notes.length === 0 ? (
            <p className={panelStyles.empty} tabIndex={-1} data-notes-empty="">
              No notes yet. Pin a view with the pin in a Widget pane’s title bar and it is saved here, with its
              company, statement or scenario, year and source page.
            </p>
          ) : (
            <ol className={panelStyles.list}>
              {notes.map((note, index) => (
                <SavedNoteItem
                  key={note.id}
                  note={note}
                  onEditLine={(line) => onEditLine(note.id, line)}
                  onOpenBeside={() => {
                    const pane = onOpenBeside(note.id);
                    if (pane === null) return;
                    after.current = { to: "pane", pane };
                    onClose("open-beside");
                  }}
                  onDelete={() => {
                    after.current = { to: "note", index };
                    onDelete(note.id);
                  }}
                />
              ))}
            </ol>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** One note: its caption, the learner's own line, and what they can do with it. */
function SavedNoteItem({ note, onEditLine, onOpenBeside, onDelete }: {
  note: SavedNotesPanelProps["notes"][number];
  onEditLine: (line: string) => void;
  onOpenBeside: () => void;
  onDelete: () => void;
}) {
  const id = useId();
  const captionId = `${id}-caption`;
  const limitId = `${id}-limit`;
  // While the learner types, the field shows their draft; otherwise the saved line,
  // which may have been edited in another tab. Every keystroke is saved.
  const [draft, setDraft] = useState<string | null>(null);
  const line = draft ?? note.line;

  return (
    <li className={panelStyles.note} data-note={note.id}>
      <h3 id={captionId} className={panelStyles.caption} tabIndex={-1} data-note-caption="">{note.caption}</h3>
      <label className={panelStyles.lineField}>
        <span className={panelStyles.lineLabel}>
          Your line
          <span className={panelStyles.lineCount} aria-hidden="true">{line.length}/{MAX_NOTE_LINE_LENGTH}</span>
        </span>
        <input
          type="text"
          className={panelStyles.lineInput}
          value={line}
          maxLength={MAX_NOTE_LINE_LENGTH}
          autoComplete="off"
          placeholder="Why you saved this view"
          aria-describedby={`${captionId} ${limitId}`}
          onFocus={() => setDraft(note.line)}
          onBlur={() => setDraft(null)}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            onEditLine(event.currentTarget.value);
          }}
        />
      </label>
      <span id={limitId} className={styles.visuallyHidden}>Up to {MAX_NOTE_LINE_LENGTH} characters, saved as you type.</span>
      <div className={panelStyles.actions}>
        <button type="button" className={styles.quietButton} aria-describedby={captionId} onClick={onOpenBeside}>Open beside</button>
        <button type="button" className={styles.quietButton} aria-describedby={captionId} onClick={onDelete}>Delete</button>
      </div>
    </li>
  );
}
