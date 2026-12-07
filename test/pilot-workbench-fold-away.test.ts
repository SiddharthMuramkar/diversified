// The Tutor folds a Widget pane away, and asks before closing the learner's work.
// Driven through the workbench state module's events and read through its selectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectCloseQuestion,
  selectEvidence,
  selectOffer,
  selectPanes,
  selectPinnedViews,
  selectQuestionContext,
  selectRequestOutcome,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { PILOT_LESSON1, PILOT_LESSON2 } from '../lib/pilot/lesson-data';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });
const open = (selection: unknown) => ({ action: 'open', selection });
const foldAway = (pane: string) => ({ action: 'fold-away', pane });

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
/** What each pane shows, top first. */
const shown = (state: WorkbenchState) => selectPanes(state).map(({ position, view, selection, inputs }) => ({ position, view, selection, inputs }));
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};
/** The learner's own events, naming a pane by where it is now. */
const edit = (state: WorkbenchState, position: 'top' | 'bottom', inputs: object): WorkbenchEvent => ({ type: 'edit', pane: keyAt(state, position), inputs } as WorkbenchEvent);
const pin = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'pin', pane: keyAt(state, position) });
const close = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'close', pane: keyAt(state, position) });

/** The Tutor's reply to a question asked while `asked` was on screen. */
function lesson1(asked: WorkbenchState, turnId: string, workspaceRequest: unknown): WorkbenchEvent {
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
const opened1 = () => renderAll(initialWorkbenchState(PILOT_LESSON1));
/** Lesson 1 with the Tutor's cash flow statement open below the learner's Balance sheet. */
const twoPanes = () => renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));

test('fold-away on an untouched bottom pane folds it away and the top pane is left alone', () => {
  const two = twoPanes();
  const folded = play(two, lesson1(two, 'turn-2', foldAway('bottom')));
  assert.deepEqual(shown(folded), [
    { position: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false } },
  ]);
  assert.equal(selectPanes(folded)[0].key, selectPanes(two)[0].key, 'the top pane is the same pane');
  assert.equal(selectPanes(folded)[0].renderKey, selectPanes(two)[0].renderKey, 'and is not mounted afresh');
  assert.equal(selectRequestOutcome(folded), 'folded');
  assert.equal(selectAnnouncement(folded)?.text, 'The Tutor folded away the bottom Widget pane.');
  assert.deepEqual(selectEvidence(folded), [
    { turnId: 'turn-2', action: 'fold-away', pane: 'bottom', request: { action: 'fold-away', pane: 'bottom' }, outcome: 'folded' },
  ]);
});

test('fold-away on an untouched top pane folds it away and the bottom pane moves up', () => {
  const two = twoPanes();
  const folded = play(two, lesson1(two, 'turn-2', foldAway('top')));
  assert.deepEqual(shown(folded), [
    { position: 'top', view: 'live', selection: statement('cash'), inputs: { statement: 'cash', compareYears: false } },
  ]);
  assert.equal(selectPanes(folded)[0].key, selectPanes(two)[1].key, 'the same pane, moved up');
  assert.equal(selectPanes(folded)[0].renderKey, selectPanes(two)[1].renderKey, 'and not mounted afresh');
  assert.equal(selectAnnouncement(folded)?.text, 'The Tutor folded away the top Widget pane. The bottom pane moved up.');
  assert.deepEqual(selectEvidence(folded), [
    { turnId: 'turn-2', action: 'fold-away', pane: 'top', request: { action: 'fold-away', pane: 'top' }, outcome: 'folded' },
  ]);
  assert.deepEqual(selectQuestionContext(folded).paneSummary.closed, [], 'a pane the Tutor folded away is not one the learner closed');
});

test('fold-away on a Widget the learner changed asks a close question under that Tutor message and changes nothing', () => {
  const two = twoPanes();
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const asked = play(changed, lesson1(changed, 'turn-2', foldAway('bottom')));
  assert.deepEqual(shown(asked), shown(changed));
  assert.equal(selectRequestOutcome(asked), 'asked');
  assert.deepEqual(selectEvidence(asked), [
    { turnId: 'turn-2', action: 'fold-away', pane: 'bottom', request: { action: 'fold-away', pane: 'bottom' }, outcome: 'asked' },
  ]);
  assert.equal(selectAnnouncement(asked)?.text, 'The Tutor asks whether to close the bottom Widget pane. Answer under its reply.');
  assert.deepEqual(selectCloseQuestion(asked, 'turn-2'), {
    status: 'pending', at: 'bottom', view: 'live',
    text: 'Close the bottom Widget pane?',
    detail: 'You have worked in this Widget, so the Tutor asks first.',
  });
  assert.equal(selectCloseQuestion(asked, 'turn-1'), null, 'only under the message that asked');
});

test('"Close it" on a Pinned view closes its pane, and the Pinned view is kept', () => {
  const opening = opened1();
  const pinned = renderAll(play(opening, pin(opening, 'top')));
  const kept = selectPinnedViews(pinned);
  assert.equal(kept.length, 1);
  const asked = play(pinned, lesson1(pinned, 'turn-1', foldAway('bottom')));
  assert.deepEqual(shown(asked), shown(pinned), 'a Pinned view is never folded away without asking');
  assert.deepEqual(selectCloseQuestion(asked, 'turn-1'), {
    status: 'pending', at: 'bottom', view: 'pinned',
    text: 'Close the bottom Widget pane?',
    detail: 'It shows your Pinned view, which is kept either way.',
  });

  const closed = play(asked, { type: 'closeIt', turnId: 'turn-1' });
  assert.deepEqual(shown(closed), shown(opening));
  assert.equal(selectPanes(closed)[0].renderKey, selectPanes(pinned)[0].renderKey, 'the top pane is not mounted afresh');
  assert.deepEqual(selectPinnedViews(closed), kept);
  assert.equal(selectAnnouncement(closed)?.text, 'Bottom Widget pane closed.');
  assert.deepEqual(selectEvidence(closed), [
    { turnId: 'turn-1', pane: 'bottom', outcome: 'accepted' },
    { turnId: 'turn-1', action: 'fold-away', pane: 'bottom', request: { action: 'fold-away', pane: 'bottom' }, outcome: 'folded' },
  ]);
  assert.deepEqual(selectCloseQuestion(closed, 'turn-1'), {
    status: 'closed', at: 'bottom', view: 'pinned', text: 'You closed the bottom Widget pane. Your Pinned view is kept.', detail: null,
  });
  assert.equal(play(closed, { type: 'closeIt', turnId: 'turn-1' }), closed, 'a question is answered once');
});

test('"Keep it" leaves every pane as it was, and the Pinned view is kept', () => {
  const two = twoPanes();
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const pinned = play(changed, pin(changed, 'bottom'));
  const asked = play(pinned, lesson1(pinned, 'turn-2', foldAway('bottom')));
  const kept = play(asked, { type: 'keepIt', turnId: 'turn-2' });
  assert.deepEqual(shown(kept), shown(pinned));
  assert.deepEqual(selectPanes(kept).map((pane) => pane.renderKey), selectPanes(pinned).map((pane) => pane.renderKey), 'nothing is mounted afresh');
  assert.equal(selectPanes(kept)[1].changed, true);
  assert.deepEqual(selectPinnedViews(kept), selectPinnedViews(pinned));
  assert.equal(selectAnnouncement(kept)?.text, 'You kept the bottom Widget pane.');
  assert.deepEqual(selectEvidence(kept), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'declined' }]);
  assert.deepEqual(selectCloseQuestion(kept, 'turn-2'), {
    status: 'kept', at: 'bottom', view: 'live', text: 'You kept the bottom Widget pane.', detail: null,
  });
  assert.equal(play(kept, { type: 'closeIt', turnId: 'turn-2' }), kept, 'a question is answered once');
  assert.equal(play(kept, { type: 'keepIt', turnId: 'turn-2' }), kept);
});

test('a late fold-away of a pane the learner acted on after the Tutor turn started becomes a close question', () => {
  const two = twoPanes();
  const request = lesson1(two, 'turn-2', foldAway('bottom'));

  for (const [action, meanwhile] of [
    ['an edit', play(two, edit(two, 'bottom', { statement: 'income', compareYears: false }))],
    ['a pin', play(two, pin(two, 'bottom'))],
  ] as const) {
    const late = play(meanwhile, request);
    assert.deepEqual(shown(late), shown(meanwhile), action);
    assert.equal(selectCloseQuestion(late, 'turn-2')?.status, 'pending', action);
    assert.equal(selectEvidence(late)[0].outcome, 'asked', action);
  }

  const otherPane = play(two, edit(two, 'top', { statement: 'income', compareYears: false }), request);
  assert.equal(selectPanes(otherPane).length, 1, 'acting on the other pane does not hold this one back');
  const pinnedBefore = play(two, pin(two, 'bottom'));
  const afterPin = play(pinnedBefore, lesson1(pinnedBefore, 'turn-2', foldAway('bottom')));
  assert.equal(selectPanes(afterPin).length, 1, 'a pin before the question does not count');

  // The bottom Widget is untouched; the learner only pinned it after asking, so turn 2 asks first.
  const asked = play(two, pin(two, 'bottom'), request);
  const nextQuestion = lesson1(asked, 'turn-3', foldAway('bottom'));
  assert.equal(selectPanes(play(asked, nextQuestion)).length, 1, 'a later turn folds the untouched pane away');
  const keptMeanwhile = play(asked, { type: 'keepIt', turnId: 'turn-2' }, nextQuestion);
  assert.equal(selectPanes(keptMeanwhile).length, 2);
  assert.equal(selectCloseQuestion(keptMeanwhile, 'turn-3')?.status, 'pending', '"Keep it" after the question counts as acting on the pane');
});

test('fold-away is ignored when its pane has gone or is the only Widget pane left', () => {
  const two = twoPanes();
  const bottom = lesson1(two, 'turn-2', foldAway('bottom'));
  const ignored = { turnId: 'turn-2', action: 'fold-away', pane: 'bottom', request: { action: 'fold-away', pane: 'bottom' }, outcome: 'ignored' };

  const closedMeanwhile = play(two, close(two, 'bottom'));
  const gone = play(closedMeanwhile, bottom);
  assert.deepEqual(shown(gone), shown(closedMeanwhile));
  assert.equal(selectRequestOutcome(gone), 'ignored');
  assert.deepEqual(selectEvidence(gone), [ignored]);
  assert.equal(selectCloseQuestion(gone, 'turn-2'), null);
  assert.deepEqual(selectAnnouncement(gone), selectAnnouncement(closedMeanwhile), 'nothing to announce');

  const movedUp = play(two, close(two, 'top'));
  const last = play(movedUp, bottom);
  assert.deepEqual(shown(last), shown(movedUp), 'the pane the Tutor named moved up and is the only one left');
  assert.deepEqual(selectEvidence(last), [ignored]);

  const pinnedAfterMove = play(movedUp, pin(movedUp, 'top'));
  assert.deepEqual(shown(pinnedAfterMove).map((pane) => pane.view), ['live', 'pinned']);
  const aboutTheMovedPane = play(pinnedAfterMove, bottom);
  assert.deepEqual(shown(aboutTheMovedPane), shown(pinnedAfterMove));
  assert.equal(selectCloseQuestion(aboutTheMovedPane, 'turn-2')?.at, 'top', 'the question is about the pane the Tutor saw, now on top, not the new Pinned view below');

  const opening = opened1();
  const only = play(opening, lesson1(opening, 'turn-1', foldAway('top')));
  assert.deepEqual(shown(only), shown(opening), 'the Lesson workspace keeps its one Widget pane');
  assert.equal(selectRequestOutcome(only), 'ignored');
});

test('a close question no longer applies once its pane closes or shows something else, or the Tutor asks again', () => {
  const opening = opened1();
  const pinned = renderAll(play(opening, pin(opening, 'top')));
  const asked = play(pinned, lesson1(pinned, 'turn-1', foldAway('bottom')));
  const withdrawn = { status: 'withdrawn', at: null, view: 'pinned', text: 'This question no longer applies: the Widget pane has changed.', detail: null };

  const closedByHand = play(asked, close(asked, 'bottom'));
  assert.deepEqual(selectCloseQuestion(closedByHand, 'turn-1'), withdrawn);
  assert.equal(play(closedByHand, { type: 'closeIt', turnId: 'turn-1' }), closedByHand);
  assert.equal(play(closedByHand, { type: 'keepIt', turnId: 'turn-1' }), closedByHand);

  const moved = play(asked, edit(asked, 'top', { statement: 'cash', compareYears: false }));
  const repinned = play(moved, pin(moved, 'top'));
  assert.deepEqual(selectCloseQuestion(repinned, 'turn-1'), withdrawn, 'a different Pinned view now shows below');
  assert.equal(play(repinned, { type: 'closeIt', turnId: 'turn-1' }), repinned);

  const askedAgain = play(asked, lesson1(asked, 'turn-2', foldAway('bottom')));
  assert.deepEqual(selectCloseQuestion(askedAgain, 'turn-1'), withdrawn);
  assert.equal(selectCloseQuestion(askedAgain, 'turn-2')?.status, 'pending', 'only the newest question about a pane is answered');
});

test('folding a pane away withdraws an offer aimed at it and leaves the other pane\'s offer', () => {
  const two = twoPanes();
  // The learner pinned the bottom Widget after asking, so turn 2's replace of it is offered.
  const offeredBelow = play(two, pin(two, 'bottom'), lesson1(two, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('income') }));
  assert.equal(selectOffer(offeredBelow)?.at, 'bottom');
  assert.equal(selectOffer(play(offeredBelow, lesson1(offeredBelow, 'turn-3', foldAway('bottom')))), null);

  const changedTop = play(two, edit(two, 'top', { statement: 'income', compareYears: false }));
  const offeredAbove = play(changedTop, lesson1(changedTop, 'turn-2', { action: 'replace', pane: 'top', selection: statement('income') }));
  const folded = play(offeredAbove, lesson1(offeredAbove, 'turn-3', foldAway('bottom')));
  assert.equal(selectPanes(folded).length, 1);
  assert.deepEqual(selectOffer(folded), selectOffer(offeredAbove));
});

test('"Close it" on a changed Widget is the learner\'s close: the Tutor can bring that Widget back only as an offer', () => {
  const two = twoPanes();
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const asked = play(changed, lesson1(changed, 'turn-2', foldAway('bottom')));
  const closed = play(asked, { type: 'closeIt', turnId: 'turn-2' });
  assert.deepEqual(selectCloseQuestion(closed, 'turn-2')?.text, 'You closed the bottom Widget pane.');
  assert.deepEqual(selectQuestionContext(closed).paneSummary.closed, [statement('cash')]);
  const back = play(closed, lesson1(closed, 'turn-3', open(statement('cash'))));
  assert.deepEqual(selectOffer(back), { at: 'new', view: 'live', selection: statement('cash') });
});

test('Lesson 2 folds away an untouched Composed Widget pane', () => {
  const opening = renderAll(initialWorkbenchState(PILOT_LESSON2));
  const lesson2 = (asked: WorkbenchState, turnId: string, workspaceRequest: unknown) =>
    tutorRequestEvent(TUTOR_LESSON2_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) })!;
  const breakdown = {
    kind: 'composed', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset: 'delivery-31-mar-payment-2-apr',
    blocks: [{ kind: 'event-order', input: 'scenarioId', action: 'select-scenario' }, { kind: 'timeline' }, { kind: 'readout', output: 'receivable', unit: '₹' }],
  };
  const two = renderAll(play(opening, lesson2(opening, 'turn-1', open(breakdown))));
  assert.equal(selectPanes(two).length, 2);
  const folded = play(two, lesson2(two, 'turn-2', foldAway('bottom')));
  assert.deepEqual(shown(folded), shown(opening));
  assert.equal(selectEvidence(folded)[0].outcome, 'folded');
});
