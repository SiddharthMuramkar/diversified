// Saved notes in the workbench state module: pin to note to bottom pane, the
// three pin rules, the 50-note limit, notes from storage, and the Tutor's
// suggest-pin. Driven only through events and read only through selectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectEvidence,
  selectOffer,
  selectPanes,
  selectPinFeedback,
  selectQuestionContext,
  selectRequestOutcome,
  selectSavedNotes,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { PILOT_LESSON1, PILOT_LESSON2 } from '../lib/pilot/lesson-data';
import { MAX_SAVED_NOTES, savedNote, type SavedNote } from '../lib/pilot/saved-notes';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const statement = (preset: 'balance' | 'income' | 'cash') => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset }) as const;
const sale = (preset: 'delivery-31-mar-payment-2-apr') => ({ kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset }) as const;
const open = (selection: unknown, pane?: string) => ({ action: 'open', ...(pane ? { pane } : {}), selection });
const replace = (pane: string, selection: unknown) => ({ action: 'replace', pane, selection });
const suggestPin = (pane: string) => ({ action: 'suggest-pin', pane });

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
const shown = (state: WorkbenchState) => selectPanes(state).map(({ position, view, selection, inputs }) => ({ position, view, selection, inputs }));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};
const edit = (state: WorkbenchState, position: 'top' | 'bottom', inputs: object): WorkbenchEvent => ({ type: 'edit', pane: keyAt(state, position), inputs } as WorkbenchEvent);
const close = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'close', pane: keyAt(state, position) });
const pin = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'pin', pane: keyAt(state, position) });
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
function reply(lessonId: string, asked: WorkbenchState, turnId: string, workspaceRequest: unknown): WorkbenchEvent {
  const event = tutorRequestEvent(lessonId, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
const lesson1 = (asked: WorkbenchState, turnId: string, request: unknown) => reply(TUTOR_LESSON_ID, asked, turnId, request);
const lesson2 = (asked: WorkbenchState, turnId: string, request: unknown) => reply(TUTOR_LESSON2_ID, asked, turnId, request);
const opened1 = (notes: readonly SavedNote[] = []) => renderAll(initialWorkbenchState(PILOT_LESSON1, notes));
const opened2 = () => renderAll(initialWorkbenchState(PILOT_LESSON2));
/** A note as the side panel lists it. */
const listed = (state: WorkbenchState) => selectSavedNotes(state).map(({ caption, line }) => ({ caption, line }));
/** Lesson 1 with two panes: the learner's Balance sheet on top and the Tutor's Cash flow statement below. */
const twoPanes = () => {
  const opening = opened1();
  return renderAll(play(opening, lesson1(opening, 'turn-1', open(statement('cash')))));
};

test('pinning the top pane saves a note and shows it as a Pinned view in the bottom pane', () => {
  const opening = opened1();
  assert.deepEqual(selectSavedNotes(opening), []);
  const moved = play(opening, edit(opening, 'top', { statement: 'cash', compareYears: true }));
  const pinned = play(moved, pin(moved, 'top'));
  assert.deepEqual(listed(pinned), [{ caption: 'Trent Limited · Cash flow statement · FY 2024–25 and FY 2025–26 · PDF p. 215', line: '' }]);
  const [note] = selectSavedNotes(pinned);
  assert.deepEqual([note.selection, note.inputs], [statement('balance'), { statement: 'cash', compareYears: true }], 'the frozen selection and its committed inputs');
  assert.ok(Object.isFrozen(note.inputs));
  assert.deepEqual(shown(pinned)[1], { position: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'cash', compareYears: true } });

  const later = play(pinned, edit(pinned, 'top', { statement: 'income', compareYears: false }));
  assert.deepEqual(selectSavedNotes(later), selectSavedNotes(pinned), 'later edits never change a note');
  const closed = play(later, close(later, 'bottom'));
  assert.deepEqual(selectSavedNotes(closed), selectSavedNotes(pinned), 'the note outlives the pane that showed it');
});

test('notes are listed newest first', () => {
  const opening = opened1();
  const first = play(opening, pin(opening, 'top'));
  const moved = play(first, edit(first, 'top', { statement: 'income', compareYears: false }));
  const second = play(moved, pin(moved, 'top'));
  assert.deepEqual(listed(second).map((note) => note.caption), [
    'Trent Limited · Income statement · FY 2025–26 · PDF p. 213',
    'Trent Limited · Balance sheet · 31 March 2026 · PDF p. 213',
  ]);
});

test('pinning over a Widget the learner changed in the bottom pane saves the note and offers it there', () => {
  const two = twoPanes();
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const offered = play(changed, pin(changed, 'top'));
  assert.deepEqual(shown(offered), shown(changed), 'the changed Widget is never silently replaced');
  assert.deepEqual(listed(offered), [{ caption: 'Trent Limited · Balance sheet · 31 March 2026 · PDF p. 213', line: '' }], 'the note is saved anyway');
  assert.deepEqual(selectOffer(offered), { at: 'bottom', view: 'pinned', selection: statement('balance') });
  const declined = play(offered, { type: 'declineOffer' });
  assert.deepEqual(shown(declined), shown(changed));
  assert.equal(selectSavedNotes(declined).length, 1, 'keeping the Widget keeps the note');
});

test("pinning the bottom pane's live Widget saves a note without moving anything", () => {
  const two = twoPanes();
  const kept = play(two, pin(two, 'bottom'));
  assert.deepEqual(shown(kept), shown(two));
  assert.deepEqual(listed(kept), [{ caption: 'Trent Limited · Cash flow statement · FY 2025–26 · PDF p. 215', line: '' }]);
  assert.equal(selectOffer(kept), null);
});

test('pinning a view already in Saved notes keeps one note and still shows the Pinned view below', () => {
  const saved = savedNote(statement('balance'), { statement: 'balance', compareYears: false }, 'Assets equal liabilities plus equity');
  const opening = opened1([saved]);
  const pinned = play(opening, pin(opening, 'top'));
  assert.deepEqual(selectSavedNotes(pinned), [saved], 'the note and its line are unchanged');
  assert.equal(shown(pinned)[1].view, 'pinned');
  assert.equal(play(pinned, pin(pinned, 'top')), pinned, 'pinning the view shown below again changes nothing');
});

test("the workbench starts from the Lesson's opening panes and its Saved notes", () => {
  const notes = [
    savedNote(statement('balance'), { statement: 'cash', compareYears: true }, 'Cash fell'),
    savedNote(statement('balance'), { statement: 'income', compareYears: false }),
  ];
  const opening = initialWorkbenchState(PILOT_LESSON1, notes);
  assert.deepEqual(shown(opening), shown(initialWorkbenchState(PILOT_LESSON1)), 'notes do not open panes');
  assert.deepEqual(selectSavedNotes(opening), notes);
  assert.deepEqual(selectEvidence(opening), []);
});

/** Fifty distinct Lesson 1 views: Composed Widgets of two balance sheet lines. */
function fiftyNotes(): SavedNote[] {
  const lines = ['inventory', 'cash-and-equivalents', 'other-assets', 'total-assets', 'total-liabilities', 'total-equity', 'total-liabilities-and-equity'];
  return lines.flatMap((first, index) => lines.slice(index + 1).flatMap((second) => [['2026'], ['2025'], ['2025', '2026']].map((years) =>
    savedNote({ kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', blocks: [{ kind: 'statement-lines', statement: 'balance', lines: [first, second], years }] } as never, { year: null }),
  ))).slice(0, MAX_SAVED_NOTES);
}

test('at fifty notes pinning saves nothing, drops nothing, and asks the learner to delete a note first', () => {
  const full = fiftyNotes();
  assert.equal(full.length, 50);
  const opening = opened1(full);
  const refused = play(opening, pin(opening, 'top'));
  assert.deepEqual(selectSavedNotes(refused), full, 'no note is added or dropped');
  assert.deepEqual(shown(refused), shown(opening), 'and no Pinned view appears without its note');
  assert.deepEqual(selectPinFeedback(refused, 'top'), {
    suggestion: null,
    full: 'Saved notes already holds 50 notes for this Lesson. Delete one to pin this view.',
  });
  assert.equal(selectAnnouncement(refused)?.text, 'Saved notes is full. Nothing was pinned.');
  assert.equal(selectPinFeedback(refused, 'bottom').full, null, 'the message stays on the pane the learner pinned');
  const moved = play(refused, edit(refused, 'top', { statement: 'cash', compareYears: false }));
  assert.equal(selectPinFeedback(moved, 'top').full, null, 'and goes with their next action');

  const alreadySaved = opened1([...full.slice(1), savedNote(statement('balance'), { statement: 'balance', compareYears: false })]);
  const shownAgain = play(alreadySaved, pin(alreadySaved, 'top'));
  assert.equal(shown(shownAgain)[1]?.view, 'pinned', 'a view already saved still shows below at the limit');
  assert.equal(selectSavedNotes(shownAgain).length, 50);
});

test('notes read from storage after the page opens join any pinned before they arrived', () => {
  const stored = [savedNote(statement('balance'), { statement: 'cash', compareYears: true }, 'Cash fell')];
  const opening = opened1();
  const loaded = play(opening, { type: 'savedNotesLoaded', notes: stored });
  assert.deepEqual(selectSavedNotes(loaded), selectSavedNotes(initialWorkbenchState(PILOT_LESSON1, stored)), 'the same as starting with them');
  assert.equal(selectSavedNotes(loaded), stored, 'nothing new to keep, so nothing to write back');
  assert.deepEqual(shown(loaded), shown(opening));

  const pinnedOnce = play(opening, pin(opening, 'top'));
  const moved = play(pinnedOnce, edit(pinnedOnce, 'top', { statement: 'income', compareYears: false }));
  const early = play(moved, pin(moved, 'top'));
  const merged = play(early, { type: 'savedNotesLoaded', notes: [...stored, savedNote(statement('balance'), { statement: 'balance', compareYears: false }, 'From another tab')] });
  assert.deepEqual(listed(merged), [
    { caption: 'Trent Limited · Income statement · FY 2025–26 · PDF p. 213', line: '' },
    { caption: 'Trent Limited · Cash flow statement · FY 2024–25 and FY 2025–26 · PDF p. 215', line: 'Cash fell' },
    { caption: 'Trent Limited · Balance sheet · 31 March 2026 · PDF p. 213', line: 'From another tab' },
  ], 'a note only pinned here is kept, a stored note wins over the same view pinned here, and nothing is dropped');
});

test('the pane summary carries what the panes show and never the Saved notes list', () => {
  const notes = [
    savedNote(statement('cash'), { statement: 'cash', compareYears: true }, 'A private line 4711'),
    savedNote(statement('income'), { statement: 'income', compareYears: false }, 'Another private line 4712'),
  ];
  const opening = opened1(notes);
  const pinned = renderAll(play(opening, pin(opening, 'top')));
  const { paneSummary } = selectQuestionContext(pinned);
  assert.deepEqual(paneSummary, {
    panes: [
      { pane: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null },
      { pane: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null },
    ],
    closed: [],
  });
  assert.ok(!/4711|4712|income|cash/.test(JSON.stringify(paneSummary)));
});

test("the Tutor's suggest-pin shows a quiet prompt on that pane, and pinning there answers it", () => {
  const two = twoPanes();
  const suggested = play(two, lesson1(two, 'turn-2', suggestPin('bottom')));
  assert.deepEqual(shown(suggested), shown(two), 'nothing is pinned for the learner');
  assert.deepEqual(selectSavedNotes(suggested), []);
  assert.deepEqual(selectPinFeedback(suggested, 'bottom'), { suggestion: 'The Tutor suggests pinning this view to Saved notes.', full: null });
  assert.equal(selectPinFeedback(suggested, 'top').suggestion, null);
  assert.equal(selectAnnouncement(suggested)?.text, 'The Tutor suggests pinning the bottom Widget pane.');
  assert.equal(selectRequestOutcome(suggested), 'displayed');
  assert.deepEqual(selectEvidence(suggested), [
    { turnId: 'turn-2', action: 'suggest-pin', pane: 'bottom', request: { action: 'suggest-pin', pane: 'bottom' }, outcome: 'displayed' },
  ]);

  const edited = play(suggested, edit(suggested, 'bottom', { statement: 'cash', compareYears: true }));
  assert.ok(selectPinFeedback(edited, 'bottom').suggestion, 'the prompt pins whatever the pane shows now');
  const pinned = play(edited, pin(edited, 'bottom'));
  assert.deepEqual(listed(pinned), [{ caption: 'Trent Limited · Cash flow statement · FY 2024–25 and FY 2025–26 · PDF p. 215', line: '' }]);
  assert.equal(selectPinFeedback(pinned, 'bottom').suggestion, null);
  assert.deepEqual(selectEvidence(pinned), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'accepted' }]);

  const dismissed = play(suggested, { type: 'dismissPinPrompt' });
  assert.equal(selectPinFeedback(dismissed, 'bottom').suggestion, null);
  assert.deepEqual(selectSavedNotes(dismissed), []);
  assert.deepEqual(selectEvidence(dismissed), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'declined' }]);
});

test('a suggest-pin with nothing to pin is ignored', () => {
  const opening = opened1();
  const pinnedBelow = renderAll(play(opening, pin(opening, 'top')));
  const two = twoPanes();
  const closedSince = play(two, close(two, 'bottom'));
  const cases: [string, WorkbenchState, WorkbenchEvent][] = [
    ['a Pinned view', pinnedBelow, lesson1(pinnedBelow, 'turn-2', suggestPin('bottom'))],
    ['a view already in Saved notes', pinnedBelow, lesson1(pinnedBelow, 'turn-2', suggestPin('top'))],
    ['a pane the learner closed since asking', closedSince, lesson1(two, 'turn-2', suggestPin('bottom'))],
    ['a full Saved notes', opened1(fiftyNotes()), lesson1(opened1(fiftyNotes()), 'turn-2', suggestPin('top'))],
  ];
  for (const [label, state, event] of cases) {
    const next = play(state, event);
    assert.deepEqual(shown(next), shown(state), label);
    assert.deepEqual(selectPanes(next).map((pane) => selectPinFeedback(next, pane.position).suggestion), selectPanes(next).map(() => null), label);
    assert.equal(selectRequestOutcome(next), 'ignored', label);
    assert.equal(selectEvidence(next)[0]?.outcome, 'ignored', label);
  }
});

test('the prompt goes when its pane closes or shows another Widget', () => {
  const two = twoPanes();
  const suggested = play(two, lesson1(two, 'turn-2', suggestPin('bottom')));
  const closed = play(suggested, close(suggested, 'bottom'));
  assert.equal(selectPinFeedback(closed, 'top').suggestion, null, 'it never moves to another pane');
  const single = opened1();
  const suggestedOnly = play(single, lesson1(single, 'turn-2', suggestPin('top')));
  const reopened = play(suggestedOnly, close(suggestedOnly, 'top'), { type: 'reopen' });
  assert.equal(selectPanes(reopened).length, 1);
  assert.equal(selectPinFeedback(reopened, 'top').suggestion, null, 'nor comes back with a reopened pane');
  const replaced = renderAll(play(suggested, lesson1(suggested, 'turn-3', replace('bottom', statement('income')))));
  assert.deepEqual(shown(replaced)[1].inputs, { statement: 'income', compareYears: false });
  assert.equal(selectPinFeedback(replaced, 'bottom').suggestion, null);
});

test("a Pinned view's note survives the Tutor folding its pane away and the learner's \"Close it\"", () => {
  const opening = opened1();
  const pinned = renderAll(play(opening, pin(opening, 'top')));
  const notes = selectSavedNotes(pinned);
  assert.equal(notes.length, 1);
  const asked = play(pinned, lesson1(pinned, 'turn-2', { action: 'fold-away', pane: 'bottom' }));
  assert.equal(selectRequestOutcome(asked), 'asked', 'the Tutor never closes a Pinned view silently');
  const closed = play(asked, { type: 'closeIt', turnId: 'turn-2' });
  assert.equal(selectPanes(closed).length, 1);
  assert.equal(selectSavedNotes(closed), notes, 'the note is untouched');

  const suggested = play(pinned, lesson1(pinned, 'turn-3', replace('top', statement('cash'))));
  const two = renderAll(suggested);
  const prompted = play(two, lesson1(two, 'turn-4', suggestPin('top')));
  const folded = play(prompted, lesson1(prompted, 'turn-5', { action: 'fold-away', pane: 'top' }));
  assert.equal(selectRequestOutcome(folded), 'folded');
  assert.deepEqual(selectPanes(folded).map((pane) => pane.view), ['pinned'], 'the Pinned view moved up');
  assert.equal(selectPinFeedback(folded, 'top').suggestion, null, 'a folded pane takes its pin prompt with it');
  assert.equal(selectSavedNotes(folded), notes);
});

test('Lesson 2 can suggest pinning too', () => {
  const opening = opened2();
  const suggested = play(opening, lesson2(opening, 'turn-1', suggestPin('top')));
  assert.ok(selectPinFeedback(suggested, 'top').suggestion);
  const pinned = play(suggested, pin(suggested, 'top'));
  assert.deepEqual(listed(pinned), [{ caption: 'Trent Limited · Hypothetical ₹100 order: 31 March delivery / 2 April payment · FY 2025–26 · PDF p. 217', line: '' }]);
  assert.deepEqual(shown(pinned)[1], { position: 'bottom', view: 'pinned', selection: sale('delivery-31-mar-payment-2-apr'), inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' } });
});
