// What the Saved notes panel asks of the workbench state module: open a note
// beside the live Widget, edit a note's line, delete a note, and keep two tabs
// of a Lesson in step. Driven only through events and read only through selectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectNotePane,
  selectPanes,
  selectPinFeedback,
  selectQuestionContext,
  selectSavedNotes,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import { savedNote, type SavedNote } from '../lib/pilot/saved-notes';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const statement = (preset: 'balance' | 'income' | 'cash') => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset }) as const;

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
const shown = (state: WorkbenchState) => selectPanes(state).map(({ position, view, selection, inputs }) => ({ position, view, selection, inputs }));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};
const close = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'close', pane: keyAt(state, position) });
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
const openBeside = (note: SavedNote): WorkbenchEvent => ({ type: 'openNoteBeside', note: note.id });

/** Three notes, newest first, none of them on screen. */
const cashNote = savedNote(statement('balance'), { statement: 'cash', compareYears: true }, 'Cash fell while profit rose');
const incomeNote = savedNote(statement('balance'), { statement: 'income', compareYears: false });
const balanceNote = savedNote(statement('balance'), { statement: 'balance', compareYears: true }, 'Both years');
const notes = [cashNote, incomeNote, balanceNote];
const opened = (saved: readonly SavedNote[] = notes) => renderAll(initialWorkbenchState(PILOT_LESSON1, saved));

test('"Open beside" shows a note as a Pinned view in a new bottom pane beside the live Widget', () => {
  const opening = opened();
  const beside = play(opening, openBeside(cashNote));
  assert.deepEqual(shown(beside), [
    shown(opening)[0],
    { position: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'cash', compareYears: true } },
  ]);
  assert.equal(selectAnnouncement(beside)?.text, 'Pinned view shown in the bottom Widget pane.');
  assert.equal(selectSavedNotes(beside), selectSavedNotes(opening), 'the notes are unchanged');
  assert.equal(selectNotePane(beside, cashNote.id), keyAt(beside, 'bottom'));
  assert.equal(selectNotePane(beside, incomeNote.id), null);
});

function reply(asked: WorkbenchState, turnId: string, workspaceRequest: unknown): WorkbenchEvent {
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
/** The learner's Balance sheet on top and the Tutor's Income statement below, untouched. */
const twoPanes = () => {
  const opening = opened();
  return renderAll(play(opening, reply(opening, 'turn-1', { action: 'open', selection: statement('income') })));
};

test('"Open beside" replaces an untouched live Widget or another Pinned view in the bottom pane', () => {
  const two = twoPanes();
  const overLive = renderAll(play(two, openBeside(cashNote)));
  assert.deepEqual(shown(overLive)[1], { position: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'cash', compareYears: true } });
  assert.deepEqual(shown(overLive)[0], shown(two)[0], 'the top pane is untouched');

  const overPinned = play(overLive, openBeside(balanceNote));
  assert.deepEqual(shown(overPinned)[1].inputs, { statement: 'balance', compareYears: true });
  assert.equal(selectNotePane(overPinned, balanceNote.id), keyAt(overPinned, 'bottom'));
  assert.equal(selectNotePane(overPinned, cashNote.id), null, 'the note it replaced is still listed, just not shown');
  assert.equal(selectSavedNotes(overPinned).length, 3);
});

test('"Open beside" over a Widget the learner changed offers the note there instead', () => {
  const two = twoPanes();
  const changed = play(two, { type: 'edit', pane: keyAt(two, 'bottom'), inputs: { statement: 'cash', compareYears: false } } as WorkbenchEvent);
  const offered = play(changed, openBeside(cashNote));
  assert.deepEqual(shown(offered), shown(changed), 'the changed Widget is never silently replaced');
  assert.equal(selectNotePane(offered, cashNote.id), keyAt(offered, 'bottom'), 'the offer waits in the bottom pane');
  const accepted = renderAll(play(offered, { type: 'acceptOffer' }));
  assert.deepEqual(shown(accepted)[1], { position: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'cash', compareYears: true } });
});

test('with no Widget pane open, "Open beside" opens the note in the top pane', () => {
  const opening = opened();
  const none = play(opening, close(opening, 'top'));
  assert.equal(selectPanes(none).length, 0);
  const beside = play(none, openBeside(incomeNote));
  assert.deepEqual(shown(beside), [{ position: 'top', view: 'pinned', selection: statement('balance'), inputs: { statement: 'income', compareYears: false } }]);
  assert.equal(selectAnnouncement(beside)?.text, 'Pinned view shown in the top Widget pane.');
});

test('"Open beside" for a note already on screen, or one that is gone, changes nothing', () => {
  const beside = renderAll(play(opened(), openBeside(cashNote)));
  assert.equal(play(beside, openBeside(cashNote)), beside);
  const onTop = renderAll(play(beside, close(beside, 'top')));
  assert.equal(play(onTop, openBeside(cashNote)), onTop, 'it stays in the pane that shows it, even on top');
  assert.equal(selectNotePane(onTop, cashNote.id), keyAt(onTop, 'top'));
  assert.equal(play(beside, { type: 'openNoteBeside', note: 'no-such-note' }), beside);
});

test('a late Tutor change to the bottom pane never replaces a note opened beside', () => {
  const two = twoPanes();
  const beside = renderAll(play(two, openBeside(cashNote), openBeside(incomeNote)));
  const late = play(beside, reply(two, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('cash') }));
  assert.deepEqual(shown(late), shown(beside), 'the Pinned view stays');
  assert.equal(selectNotePane(late, incomeNote.id), keyAt(late, 'bottom'));
});

const lines = (state: WorkbenchState) => selectSavedNotes(state).map(({ caption, line }) => ({ caption, line }));
const editLine = (note: SavedNote, line: string): WorkbenchEvent => ({ type: 'editNoteLine', note: note.id, line });

test("editing a note's line keeps the note, its caption and its place in the list", () => {
  const opening = opened();
  const edited = play(opening, editLine(incomeNote, 'Revenue from operations, not total income'));
  assert.deepEqual(lines(edited), [
    { caption: cashNote.caption, line: 'Cash fell while profit rose' },
    { caption: 'Trent Limited · Income statement · FY 2025–26 · PDF p. 213', line: 'Revenue from operations, not total income' },
    { caption: balanceNote.caption, line: 'Both years' },
  ]);
  assert.deepEqual(selectSavedNotes(edited).map((note) => note.id), notes.map((note) => note.id));
  assert.ok(Object.isFrozen(selectSavedNotes(edited)[1]));
  assert.deepEqual(shown(edited), shown(opening), 'no pane changes');

  const cleared = play(edited, editLine(incomeNote, ''));
  assert.equal(selectSavedNotes(cleared)[1].line, '');
  assert.equal(play(cleared, editLine(incomeNote, '')), cleared, 'the same line changes nothing');
  assert.equal(play(cleared, editLine(savedNote(statement('cash'), { statement: 'cash', compareYears: false }), 'Not saved')), cleared, 'nor does a note that is not saved');
});

test('a line longer than 140 characters is cut to 140, never splitting a character', () => {
  const long = `${'a'.repeat(139)}€ and more`;
  const cut = play(opened(), editLine(cashNote, long));
  assert.equal(selectSavedNotes(cut)[0].line, `${'a'.repeat(139)}€`);
  const emoji = `${'a'.repeat(139)}📈`;
  assert.equal(emoji.length, 141);
  const kept = play(opened(), editLine(cashNote, emoji));
  assert.equal(selectSavedNotes(kept)[0].line, 'a'.repeat(139), 'a character that does not fit is left out whole');
});

const remove = (note: SavedNote): WorkbenchEvent => ({ type: 'deleteNote', note: note.id });

test('"Delete" removes the note from Saved notes and nothing else', () => {
  const opening = opened();
  const deleted = play(opening, remove(incomeNote));
  assert.deepEqual(selectSavedNotes(deleted), [cashNote, balanceNote]);
  assert.deepEqual(shown(deleted), shown(opening));
  assert.equal(selectAnnouncement(deleted)?.text, 'Note deleted from Saved notes.');
  assert.equal(play(deleted, remove(incomeNote)), deleted, 'deleting it again changes nothing');
});

test('deleting a note shown in the bottom pane closes that pane and the top pane takes the column', () => {
  const beside = renderAll(play(twoPanes(), openBeside(cashNote)));
  const deleted = play(beside, remove(cashNote));
  assert.deepEqual(shown(deleted), [shown(beside)[0]]);
  assert.equal(selectAnnouncement(deleted)?.text, 'Note deleted. The bottom Widget pane that showed it closed.');
  assert.deepEqual(selectSavedNotes(deleted), [incomeNote, balanceNote]);
  assert.equal(selectNotePane(deleted, cashNote.id), null);
});

test('deleting a note shown in the top pane closes it and the bottom pane moves up; deleting the only pane leaves the closed card', () => {
  const beside = renderAll(play(opened(), openBeside(cashNote)));
  const onTop = renderAll(play(beside, close(beside, 'top'), openBeside(incomeNote)));
  assert.deepEqual(shown(onTop).map(({ inputs }) => inputs), [{ statement: 'cash', compareYears: true }, { statement: 'income', compareYears: false }]);
  const movedUp = play(onTop, remove(cashNote));
  assert.deepEqual(shown(movedUp), [{ ...shown(onTop)[1], position: 'top' }]);
  assert.equal(selectPanes(movedUp)[0].key, selectPanes(onTop)[1].key, 'the pane that moved up keeps its Widget');
  assert.equal(selectAnnouncement(movedUp)?.text, 'Note deleted. The top Widget pane that showed it closed. The bottom pane moved up.');

  const none = play(movedUp, remove(incomeNote));
  assert.deepEqual(shown(none), []);
  assert.equal(selectAnnouncement(none)?.text, 'Note deleted. The Widget pane that showed it closed.');
  const reopened = play(none, { type: 'reopen' });
  assert.deepEqual(shown(reopened).map(({ view, inputs }) => ({ view, inputs })), [{ view: 'live', inputs: { statement: 'balance', compareYears: false } }],
    '"Reopen Widget" brings back the live Widget the learner closed');
});

test('deleting a note withdraws its offer and any close question about the pane that showed it', () => {
  const two = twoPanes();
  const changed = play(two, { type: 'edit', pane: keyAt(two, 'bottom'), inputs: { statement: 'cash', compareYears: false } } as WorkbenchEvent);
  const offered = play(changed, openBeside(cashNote));
  const withdrawn = play(offered, remove(cashNote));
  assert.equal(selectNotePane(withdrawn, cashNote.id), null);
  assert.deepEqual(shown(withdrawn), shown(changed), 'the changed Widget stays');
  assert.equal(play(withdrawn, { type: 'acceptOffer' }), withdrawn, 'there is nothing left to accept');

  const beside = renderAll(play(two, openBeside(balanceNote)));
  const asked = play(beside, reply(beside, 'turn-2', { action: 'fold-away', pane: 'bottom' }));
  const deleted = play(asked, remove(balanceNote));
  assert.equal(selectPanes(deleted).length, 1);
  assert.equal(play(deleted, { type: 'closeIt', turnId: 'turn-2' }), deleted, 'the close question no longer applies');
});

// Two tabs of one Lesson share its notes in browser storage. Each tab keeps the list
// it last read or wrote (`base`) and sends it with what it reads now.
const sharePin = savedNote(statement('cash'), { statement: 'cash', compareYears: false }, 'Pinned in the other tab');
const loaded = (stored: readonly SavedNote[], base: readonly SavedNote[] | null): WorkbenchEvent => ({ type: 'savedNotesLoaded', notes: stored, base });

test('a note deleted in another tab stays deleted here, and a note pinned there a moment earlier is kept', () => {
  const here = opened();
  const synced = play(here, loaded([sharePin, cashNote, balanceNote], notes));
  assert.deepEqual(selectSavedNotes(synced), [sharePin, cashNote, balanceNote]);
});

test('a note deleted here does not come back from storage that still holds it', () => {
  const deletedHere = play(opened(), remove(incomeNote));
  const synced = play(deletedHere, loaded([sharePin, ...notes], notes));
  assert.deepEqual(selectSavedNotes(synced), [sharePin, cashNote, balanceNote]);
});

test('a note pinned here and not yet stored is kept, and nothing here is lost when storage was never read', () => {
  const opening = opened();
  const pinned = play(opening, { type: 'pin', pane: keyAt(opening, 'top') });
  const [fresh] = selectSavedNotes(pinned);
  const synced = play(pinned, loaded(notes, notes));
  assert.deepEqual(selectSavedNotes(synced), [fresh, ...notes]);

  const firstRead = play(pinned, loaded([sharePin], null));
  assert.deepEqual(selectSavedNotes(firstRead), [fresh, ...notes, sharePin], 'before the first read, nothing counts as deleted');
});

test("a line edited in one tab is kept by the other, and storage wins when both edited it", () => {
  const editedHere = play(opened(), editLine(cashNote, 'Edited here'));
  const elsewhereEdit = savedNote(balanceNote.selection, balanceNote.inputs, 'Edited in the other tab');
  const synced = play(editedHere, loaded([cashNote, incomeNote, elsewhereEdit], notes));
  assert.deepEqual(selectSavedNotes(synced).map((note) => note.line), ['Edited here', '', 'Edited in the other tab']);

  const bothEdited = play(editedHere, loaded([savedNote(cashNote.selection, cashNote.inputs, 'Edited there too'), incomeNote, balanceNote], notes));
  assert.equal(selectSavedNotes(bothEdited)[0].line, 'Edited there too');
});

test('storage that holds exactly what this tab holds is taken as it is, so nothing is written back', () => {
  const stored = [cashNote, incomeNote, savedNote(balanceNote.selection, balanceNote.inputs, 'Both years')];
  const synced = play(opened(), loaded(stored, notes));
  assert.equal(selectSavedNotes(synced), stored);
});

/** Forty-nine distinct Lesson 1 views: Composed Widgets of two balance sheet lines. */
function fortyNineNotes(): SavedNote[] {
  const keys = ['inventory', 'cash-and-equivalents', 'other-assets', 'total-assets', 'total-liabilities', 'total-equity', 'total-liabilities-and-equity'];
  return keys.flatMap((first, index) => keys.slice(index + 1).flatMap((second) => [['2026'], ['2025'], ['2025', '2026']].map((years) =>
    savedNote({ kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', blocks: [{ kind: 'statement-lines', statement: 'balance', lines: [first, second], years }] } as never, { year: null }),
  ))).slice(0, 49);
}

test('two tabs pinning at once keep both notes, even past fifty, and the next pin is refused until the learner deletes', () => {
  const many = fortyNineNotes();
  const opening = renderAll(initialWorkbenchState(PILOT_LESSON1, many));
  const here = play(opening, { type: 'pin', pane: keyAt(opening, 'top') });
  assert.equal(selectSavedNotes(here).length, 50);
  const synced = play(here, loaded([sharePin, ...many], many));
  assert.deepEqual(selectSavedNotes(synced), [selectSavedNotes(here)[0], sharePin, ...many], 'no note is silently dropped');

  const moved = play(synced, { type: 'edit', pane: keyAt(synced, 'top'), inputs: { statement: 'income', compareYears: false } });
  const refused = play(moved, { type: 'pin', pane: keyAt(moved, 'top') });
  assert.deepEqual(selectSavedNotes(refused), selectSavedNotes(synced), 'at fifty-one notes a new pin saves nothing');
  assert.equal(selectPinFeedback(refused, 'top').full, 'Saved notes already holds 51 notes for this Lesson. Delete 2 to pin this view.');
});
