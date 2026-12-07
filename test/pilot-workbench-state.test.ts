// The workbench state module is driven only through events and read only
// through selectors, the way the React adapter uses it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectAnnouncement,
  selectEvidence,
  selectFeedback,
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

const quiet = { answering: null, failure: null, retryQuestion: null, offer: null };
const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });
const sale = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset });
const eventOrder = { kind: 'event-order', input: 'scenarioId', action: 'select-scenario' };
const composed = (preset: string, ...blocks: unknown[]) => ({ ...sale(preset), kind: 'composed', blocks: [eventOrder, ...blocks] });
const receivable = { kind: 'readout', output: 'receivable', unit: '₹' };
const open = (selection: unknown, pane?: string) => ({ action: 'open', ...(pane ? { pane } : {}), selection });
const replace = (pane: string, selection: unknown) => ({ action: 'replace', pane, selection });

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
/** What each pane shows, top first. */
const shown = (state: WorkbenchState) => selectPanes(state).map(({ position, view, selection, inputs }) => ({ position, view, selection, inputs }));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};
/** The learner's own events, naming a pane by where it is now. */
const edit = (state: WorkbenchState, position: 'top' | 'bottom', inputs: object): WorkbenchEvent => ({ type: 'edit', pane: keyAt(state, position), inputs } as WorkbenchEvent);
const close = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'close', pane: keyAt(state, position) });
const pin = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'pin', pane: keyAt(state, position) });
/** Every open pane confirms its render, as the React boundaries do after each commit. */
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
const failRender = (state: WorkbenchState, position: 'top' | 'bottom'): WorkbenchEvent => ({ type: 'renderFailed', pane: keyAt(state, position) });

/** The Tutor's reply to a question asked while `asked` was on screen. */
function reply(lessonId: string, asked: WorkbenchState, turnId: string, workspaceRequest: unknown, question = 'Why?'): WorkbenchEvent {
  const event = tutorRequestEvent(lessonId, { workspaceRequest, evidence: { turnId } }, { question, ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
const lesson1 = (asked: WorkbenchState, turnId: string, request: unknown, question?: string) => reply(TUTOR_LESSON_ID, asked, turnId, request, question);
const lesson2 = (asked: WorkbenchState, turnId: string, request: unknown, question?: string) => reply(TUTOR_LESSON2_ID, asked, turnId, request, question);
const opened1 = () => renderAll(initialWorkbenchState(PILOT_LESSON1));
const opened2 = () => renderAll(initialWorkbenchState(PILOT_LESSON2));

test('Lesson 1 opens one untouched pane: the Trent statements Widget on Balance sheet, One year', () => {
  const opening = initialWorkbenchState(PILOT_LESSON1);
  assert.deepEqual(shown(opening), [
    { position: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false } },
  ]);
  assert.equal(selectPanes(opening)[0].changed, false);
  assert.equal(selectPanes(opening)[0].annotation, null);
  assert.equal(selectOffer(opening), null);
  assert.deepEqual(selectPinnedViews(opening), []);
  assert.deepEqual(selectEvidence(opening), []);
  assert.deepEqual(selectFeedback(opening, { sending: false }), quiet);
});

test('Lesson 2 opens one untouched pane: the sale-timing Widget on its default scenario', () => {
  const opening = initialWorkbenchState(PILOT_LESSON2);
  assert.deepEqual(shown(opening), [
    { position: 'top', view: 'live', selection: sale('delivery-31-mar-payment-2-apr'), inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' } },
  ]);
});

test('Lesson data can name two opening panes', () => {
  const opening = initialWorkbenchState({ lessonId: TUTOR_LESSON_ID, openingPanes: [statement('balance'), statement('cash')] as never });
  assert.deepEqual(shown(opening).map(({ position, inputs }) => ({ position, inputs })), [
    { position: 'top', inputs: { statement: 'balance', compareYears: false } },
    { position: 'bottom', inputs: { statement: 'cash', compareYears: false } },
  ]);
  assert.notEqual(selectPanes(opening)[0].key, selectPanes(opening)[1].key);
});

test("the Tutor's open adds a bottom pane below the learner's Widget, which stays in the top pane", () => {
  const opening = play(opened1(), edit(opened1(), 'top', { statement: 'income', compareYears: true }));
  const folded = play(opening, lesson1(opening, 'turn-1', open(statement('cash'))));
  assert.deepEqual(shown(folded), [
    { position: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'income', compareYears: true } },
    { position: 'bottom', view: 'live', selection: statement('cash'), inputs: { statement: 'cash', compareYears: false } },
  ]);
  assert.equal(selectPanes(folded)[0].key, selectPanes(opening)[0].key, 'the top pane is the same pane');
  assert.equal(selectPanes(folded)[0].renderKey, selectPanes(opening)[0].renderKey, 'and is not mounted afresh');
  assert.equal(selectPanes(folded)[1].changed, false);
  assert.equal(selectRequestOutcome(folded), 'displayed');
  assert.equal(selectAnnouncement(folded)?.text, 'The Tutor opened a Widget pane below.');
  assert.deepEqual(selectEvidence(folded), [], 'recorded once the new pane renders');

  const confirmed = renderAll(folded);
  assert.deepEqual(selectEvidence(confirmed), [
    { turnId: 'turn-1', action: 'open', pane: 'bottom', request: { action: 'open', pane: 'bottom', selection: statement('cash') }, outcome: 'displayed' },
  ]);
  assert.equal(renderAll(confirmed), confirmed, 'a later render has nothing more to record');
});

test("each pane's reset inputs are the view its Widget opened with", () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const edited = play(two, edit(two, 'bottom', { statement: 'income', compareYears: true }));
  assert.deepEqual(selectPanes(edited).map((pane) => pane.resetInputs), [
    { statement: 'balance', compareYears: false },
    { statement: 'cash', compareYears: false },
  ]);
});

test('with one pane open, open adds the bottom pane whichever pane it names', () => {
  const opening = opened1();
  const namedTop = play(opening, lesson1(opening, 'turn-1', open(statement('income'), 'top')));
  assert.deepEqual(shown(namedTop).map((pane) => pane.selection), [statement('balance'), statement('income')]);
});

test('with two panes open, open replaces the pane the Tutor names, the bottom one by default', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const byDefault = play(two, lesson1(two, 'turn-2', open(statement('income'))));
  assert.deepEqual(shown(byDefault).map((pane) => pane.selection), [statement('balance'), statement('income')]);
  assert.equal(selectAnnouncement(byDefault)?.text, 'The Tutor replaced the bottom Widget pane.');

  const namedTop = play(two, lesson1(two, 'turn-2', open(statement('income'), 'top')));
  assert.deepEqual(shown(namedTop).map((pane) => pane.selection), [statement('income'), statement('cash')]);
  assert.deepEqual(selectEvidence(renderAll(namedTop)), [
    { turnId: 'turn-2', action: 'open', pane: 'top', request: { action: 'open', pane: 'top', selection: statement('income') }, outcome: 'displayed' },
  ]);
});

test("Lesson 2's Composed Widgets can open in either pane", () => {
  const breakdown = composed('delivery-31-mar-payment-2-apr', { kind: 'group', children: [{ kind: 'timeline' }, receivable] });
  const opening = opened2();
  const below = renderAll(play(opening, lesson2(opening, 'turn-1', open(breakdown))));
  assert.deepEqual(shown(below)[1].selection, breakdown);
  assert.deepEqual(shown(below)[1].inputs, { scenarioId: 'delivery-31-mar-payment-2-apr' });

  const above = play(below, lesson2(below, 'turn-2', replace('top', composed('delivery-2-apr-payment-30-mar', { kind: 'timeline' }, receivable))));
  assert.deepEqual(shown(above).map((pane) => pane.selection.kind), ['composed', 'composed']);
});

test('replace swaps an untouched live Widget in either pane', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const top = play(two, lesson1(two, 'turn-2', replace('top', statement('income'))));
  assert.deepEqual(shown(top).map((pane) => pane.inputs), [{ statement: 'income', compareYears: false }, { statement: 'cash', compareYears: false }]);
  assert.notEqual(selectPanes(top)[0].renderKey, selectPanes(two)[0].renderKey, 'the new Widget mounts afresh');
  assert.equal(selectPanes(top)[1].renderKey, selectPanes(two)[1].renderKey, 'the other pane is left alone');
  assert.equal(selectAnnouncement(top)?.text, 'The Tutor replaced the top Widget pane.');
  assert.deepEqual(selectEvidence(renderAll(top)), [
    { turnId: 'turn-2', action: 'replace', pane: 'top', request: replace('top', statement('income')), outcome: 'displayed' },
  ]);

  const bottom = play(two, lesson1(two, 'turn-2', replace('bottom', statement('balance'))));
  assert.deepEqual(shown(bottom).map((pane) => pane.selection), [statement('balance'), statement('balance')]);
});

test('replace on a Widget the learner changed becomes an offer in that pane, and accepting opens it', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const offered = play(changed, lesson1(changed, 'turn-2', replace('bottom', statement('income'))));
  assert.deepEqual(shown(offered), shown(changed), 'nothing moves');
  assert.deepEqual(selectOffer(offered), { at: 'bottom', view: 'live', selection: statement('income') });
  assert.equal(selectRequestOutcome(offered), 'offered');
  assert.deepEqual(selectEvidence(offered), [
    { turnId: 'turn-2', action: 'replace', pane: 'bottom', request: replace('bottom', statement('income')), outcome: 'offered' },
  ]);
  const suggestion = { text: 'The Tutor suggests income. Keep your current work or open the suggestion.', of: 'suggestion' };
  assert.deepEqual(selectFeedback(offered, { sending: false, pane: 'bottom' }), { ...quiet, offer: suggestion });
  assert.deepEqual(selectFeedback(offered, { sending: false, pane: 'top' }), quiet, 'the offer sits in the pane it would change');

  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(shown(accepted)[1].inputs, { statement: 'income', compareYears: false });
  assert.equal(selectPanes(accepted)[1].changed, false, 'the accepted Widget is untouched again');
  assert.equal(selectOffer(accepted), null);
  assert.deepEqual(selectEvidence(accepted), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'accepted' }]);
  assert.equal(selectAnnouncement(accepted)?.text, 'The suggested Widget is now in the bottom Widget pane.');
  assert.deepEqual(selectEvidence(renderAll(accepted)), [
    { turnId: 'turn-2', action: 'replace', pane: 'bottom', request: replace('bottom', statement('income')), outcome: 'displayed' },
  ]);
});

test("declining an offer keeps the learner's work, which still counts as changed", () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }));
  const offered = play(changed, lesson1(changed, 'turn-1', replace('top', statement('cash'))));
  const declined = play(offered, { type: 'declineOffer' });
  assert.equal(selectOffer(declined), null);
  assert.deepEqual(shown(declined), shown(changed));
  assert.equal(selectRequestOutcome(declined), 'idle');
  assert.deepEqual(selectEvidence(declined), [{ turnId: 'turn-1', pane: 'top', outcome: 'declined' }]);
  assert.deepEqual(selectFeedback(declined, { sending: false }), quiet);
  assert.equal(play(declined, { type: 'declineOffer' }), declined, 'there is nothing left to decline');
  assert.equal(play(declined, { type: 'acceptOffer' }), declined, 'or to accept');

  const again = play(declined, lesson1(declined, 'turn-2', replace('top', statement('cash'))));
  assert.deepEqual(selectOffer(again)?.selection, statement('cash'));
});

test('closing the pane an offer would change withdraws the offer', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const offered = play(changed, lesson1(changed, 'turn-2', replace('bottom', statement('income'))));
  assert.equal(selectOffer(play(offered, close(offered, 'bottom'))), null);
  assert.notEqual(selectOffer(play(offered, close(offered, 'top'))), null, 'closing the other pane leaves it');
});

test('replace on a Pinned view becomes an offer', () => {
  const pinned = renderAll(play(opened1(), pin(opened1(), 'top')));
  assert.equal(shown(pinned)[1].view, 'pinned');
  const offered = play(pinned, lesson1(pinned, 'turn-1', replace('bottom', statement('cash'))));
  assert.deepEqual(shown(offered), shown(pinned));
  assert.deepEqual(selectOffer(offered), { at: 'bottom', view: 'live', selection: statement('cash') });

  const byOpen = play(pinned, lesson1(pinned, 'turn-1', open(statement('cash'))));
  assert.deepEqual(selectOffer(byOpen)?.at, 'bottom', 'open with two panes is a replace of the bottom pane');

  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(shown(accepted)[1], { position: 'bottom', view: 'live', selection: statement('cash'), inputs: { statement: 'cash', compareYears: false } });
  assert.equal(selectPinnedViews(accepted).length, 1, 'the Pinned view is still kept');
});

test("a request for the view already showing does nothing: the learner's inputs and the waiting offer stay, and it is recorded as ignored", () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'cash', compareYears: true }));
  const offered = play(changed, lesson1(changed, 'turn-1', replace('top', statement('income'))));
  const reordered = { preset: 'balance', scenarioId: 'trent-fy26-fy25', widgetId: 'trent-accounts-statement', kind: 'prepared' };

  for (const request of [replace('top', reordered), open(reordered)]) {
    const repeated = play(offered, lesson1(offered, 'turn-2', request));
    assert.deepEqual(shown(repeated), shown(changed));
    assert.equal(selectPanes(repeated)[0].renderKey, selectPanes(changed)[0].renderKey, 'nothing is mounted afresh');
    assert.deepEqual(selectOffer(repeated), selectOffer(offered), "the Tutor's earlier offer still waits");
    assert.equal(selectRequestOutcome(repeated), 'ignored');
    assert.deepEqual(selectAnnouncement(repeated), selectAnnouncement(changed), 'nothing to announce');
    const parsed = request.action === 'open' ? { ...request, pane: 'bottom' } : request;
    assert.deepEqual(selectEvidence(repeated), [
      { turnId: 'turn-2', action: request.action, pane: 'top', request: parsed, outcome: 'ignored' },
    ], 'recorded at once, where the view shows');
    assert.equal(renderAll(repeated), repeated, 'nothing is staged, so there is no render to wait for');
  }

  // With two panes, a replace naming the pane that already shows the view does nothing either.
  const two = renderAll(play(opening, lesson1(opening, 'turn-1', open(statement('cash')))));
  const same = play(two, lesson1(two, 'turn-2', replace('bottom', statement('cash'))));
  assert.deepEqual(shown(same), shown(two));
  assert.equal(selectRequestOutcome(same), 'ignored');
  assert.deepEqual(selectEvidence(same).map((record) => [record.pane, record.outcome]), [['bottom', 'ignored']]);
});

test('a newer offer replaces the one before it and is answered against its own turn', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'balance', compareYears: true }));
  const offered = play(changed, lesson1(changed, 'turn-1', replace('top', statement('cash'))), lesson1(changed, 'turn-2', replace('top', statement('income'))));
  assert.deepEqual(selectOffer(offered)?.selection, statement('income'));
  assert.deepEqual(selectEvidence(play(offered, { type: 'declineOffer' })), [{ turnId: 'turn-2', pane: 'top', outcome: 'declined' }]);
  assert.deepEqual(selectEvidence(play(offered, { type: 'acceptOffer' })), [{ turnId: 'turn-2', pane: 'top', outcome: 'accepted' }]);
});

test('a Widget the learner closed comes back only as an offer, and accepting brings it back as they left it', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const closedTop = play(two, close(two, 'top'));
  const offered = play(closedTop, lesson1(closedTop, 'turn-2', open(statement('balance'), 'top')));
  assert.deepEqual(selectOffer(offered), { at: 'new', view: 'live', selection: statement('balance') }, 'the learner closed it');
  const reopened = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(shown(reopened).map((pane) => pane.selection), [statement('cash'), statement('balance')]);
  assert.equal(selectPanes(reopened)[1].changed, true, 'a closed and reopened Widget stays changed');
});

test('the learner can close either pane, and the other takes the column; closing the top pane moves the bottom one up', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const bottomKey = keyAt(two, 'bottom');

  const withoutBottom = play(two, close(two, 'bottom'));
  assert.deepEqual(shown(withoutBottom).map((pane) => pane.position), ['top']);
  assert.equal(selectAnnouncement(withoutBottom)?.text, 'Bottom Widget pane closed.');
  assert.deepEqual(selectEvidence(withoutBottom), [{ turnId: 'turn-1', pane: 'bottom', outcome: 'closed' }]);

  const withoutTop = play(two, close(two, 'top'));
  assert.deepEqual(shown(withoutTop), [{ position: 'top', view: 'live', selection: statement('cash'), inputs: { statement: 'cash', compareYears: false } }]);
  assert.equal(selectPanes(withoutTop)[0].key, bottomKey, 'the same pane, moved up');
  assert.equal(selectPanes(withoutTop)[0].renderKey, selectPanes(two)[1].renderKey, 'and not mounted afresh');
  assert.equal(selectAnnouncement(withoutTop)?.text, 'Top Widget pane closed. The bottom pane moved up.');
  assert.deepEqual(selectEvidence(withoutTop), [], 'no Tutor turn put the opening Widget on screen');

  const none = play(withoutTop, close(withoutTop, 'top'));
  assert.deepEqual(selectPanes(none), []);
  assert.equal(selectAnnouncement(none)?.text, 'Widget pane closed.');
  assert.equal(play(none, { type: 'close', pane: bottomKey }), none, 'a closed pane cannot be closed again');
  assert.equal(selectFeedback(play(none), { sending: true }).answering, 'Tutor is answering. Your Widget remains closed.');
  assert.equal(selectFeedback(two, { sending: true }).answering, 'Tutor is answering. Keep exploring your confirmed Widget.');
  assert.equal(selectFeedback(two, { sending: true, pane: 'bottom' }).answering, null, 'said once, in the top pane');
});

test('with every pane closed the learner reopens the last Widget they closed, as they left it', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }));
  const none = play(changed, close(changed, 'top'));
  const reopened = play(none, { type: 'reopen' });
  assert.deepEqual(shown(reopened), [{ position: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'income', compareYears: true } }]);
  assert.equal(selectPanes(reopened)[0].changed, true);
  assert.equal(selectAnnouncement(reopened)?.text, 'Widget pane reopened.');
  assert.equal(play(reopened, { type: 'reopen' }), reopened, 'an open pane cannot be reopened');

  const untouched = play(opening, close(opening, 'top'), { type: 'reopen' });
  const offered = play(untouched, lesson1(untouched, 'turn-1', replace('top', statement('cash'))));
  assert.deepEqual(selectOffer(offered)?.at, 'top', 'closing and reopening counts as a change');
});

test('"Reopen Widget" always reopens something: with no Widget the learner closed, the Lesson\'s opening pane', () => {
  // The Tutor folds away the untouched top pane while a Pinned view is below; the learner then closes the Pinned view.
  const opening = opened1();
  const pinned = renderAll(play(opening, pin(opening, 'top')));
  const folded = play(pinned, lesson1(pinned, 'turn-1', { action: 'fold-away', pane: 'top' }));
  assert.deepEqual(shown(folded).map((pane) => pane.view), ['pinned']);
  const none = play(folded, close(folded, 'top'));
  assert.deepEqual(selectPanes(none), []);
  assert.deepEqual(selectQuestionContext(none).paneSummary.closed, [], 'nothing the learner closed is a live Widget');

  const reopened = play(none, { type: 'reopen' });
  assert.deepEqual(shown(reopened), shown(opening), "the Lesson's opening pane, as the Lesson opens it");
  assert.equal(selectPanes(reopened)[0].changed, false);
  assert.equal(selectAnnouncement(reopened)?.text, 'Widget pane reopened.');
  const late = play(reopened, lesson1(none, 'turn-2', open(statement('cash'))));
  assert.deepEqual(shown(late).map((pane) => pane.selection), [statement('balance'), statement('cash')], 'a reply asked with no pane open adds its pane below');
  const asked = play(reopened, lesson1(reopened, 'turn-2', replace('top', statement('cash'))));
  assert.deepEqual(shown(asked).map((pane) => pane.selection), [statement('cash')], 'the reopened pane is untouched, so a later replace swaps it');
});

test('after a learner close, a later Tutor request for the same Widget becomes an offer', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }));
  const none = play(changed, close(changed, 'top'));
  assert.deepEqual(selectQuestionContext(none).paneSummary, { panes: [], closed: [statement('balance')] });

  const offered = play(none, lesson1(none, 'turn-1', open(statement('balance'))));
  assert.deepEqual(selectPanes(offered), []);
  assert.deepEqual(selectOffer(offered), { at: 'new', view: 'live', selection: statement('balance') });
  assert.deepEqual(selectFeedback(offered, { sending: false }).offer, {
    text: 'The Tutor suggests balance. Keep your current work or open the suggestion.', of: 'suggestion',
  });
  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(shown(accepted)[0].inputs, { statement: 'income', compareYears: true }, 'the same Widget reopens as the learner left it');
  assert.deepEqual(selectQuestionContext(accepted).paneSummary.closed, [], 'the learner has it back');

  const other = play(none, lesson1(none, 'turn-1', open(statement('cash'))));
  assert.deepEqual(shown(other), [{ position: 'top', view: 'live', selection: statement('cash'), inputs: { statement: 'cash', compareYears: false } }]);
  assert.equal(selectAnnouncement(other)?.text, 'The Tutor opened a Widget pane.');

  const two = renderAll(play(opening, lesson1(opening, 'turn-1', open(statement('cash')))));
  const closedBelow = play(two, close(two, 'bottom'));
  const backBelow = play(closedBelow, lesson1(closedBelow, 'turn-2', open(statement('cash'))));
  assert.deepEqual(selectOffer(backBelow), { at: 'new', view: 'live', selection: statement('cash') });
  assert.equal(
    selectFeedback(backBelow, { sending: false }).offer?.text,
    'The Tutor suggests cash in a Widget pane below. Keep your current work or open the suggestion.',
  );
  const reopenedBelow = play(two, lesson1(two, 'turn-2', open(statement('income'))), close(two, 'bottom'));
  assert.deepEqual(shown(play(reopenedBelow, lesson1(reopenedBelow, 'turn-3', replace('top', statement('income'))))), shown(reopenedBelow),
    'nor does a replace bring it back');
});

test('a late Tutor reply never undoes a learner action: a change to a pane the learner acted on becomes an offer', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const request = lesson1(two, 'turn-2', replace('bottom', statement('income')));

  const editedMeanwhile = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }), request);
  assert.deepEqual(selectOffer(editedMeanwhile)?.at, 'bottom');
  const pinnedMeanwhile = play(two, pin(two, 'bottom'), request);
  assert.deepEqual(selectOffer(pinnedMeanwhile)?.at, 'bottom', 'pinning is a learner action on that pane');
  assert.equal(selectPanes(pinnedMeanwhile)[1].changed, false, 'but not a change to the Widget');
  const otherPane = play(two, edit(two, 'top', { statement: 'cash', compareYears: false }), request);
  assert.deepEqual(shown(otherPane)[1].selection, statement('income'), 'acting on the other pane does not hold this one back');

  const asked = selectQuestionContext(two);
  const pinnedBefore = play(two, pin(two, 'bottom'));
  const afterPin = play(pinnedBefore, lesson1(pinnedBefore, 'turn-2', replace('bottom', statement('income'))));
  assert.deepEqual(shown(afterPin)[1].selection, statement('income'), 'a pin before the question does not count');
  assert.notDeepEqual(selectQuestionContext(pinnedBefore).askedAt, asked.askedAt);
});

test('a late replace whose pane the learner closed is treated as open, as an offer', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const top = lesson1(two, 'turn-2', replace('top', statement('income')));
  const bottom = lesson1(two, 'turn-2', replace('bottom', statement('income')));

  const topClosed = play(two, close(two, 'top'), top);
  assert.deepEqual(shown(topClosed).map((pane) => pane.selection), [statement('cash')], 'the pane that moved up is not the one the Tutor named');
  assert.deepEqual(selectOffer(topClosed), { at: 'new', view: 'live', selection: statement('income') });
  const accepted = play(topClosed, { type: 'acceptOffer' });
  assert.deepEqual(shown(accepted).map((pane) => pane.selection), [statement('cash'), statement('income')]);

  const bottomMovedUp = play(two, close(two, 'top'), bottom);
  assert.deepEqual(shown(bottomMovedUp).map((pane) => pane.selection), [statement('income')], 'the named pane is still open, now on top');

  const allClosed = play(two, close(two, 'bottom'), close(two, 'top'), bottom);
  assert.deepEqual(selectOffer(allClosed), { at: 'new', view: 'live', selection: statement('income') });
});

test('a late open whose pane the learner closed after asking is offered, never filled in again', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));

  // The learner closes the bottom pane after asking; the late open names it.
  const bottomClosed = play(two, close(two, 'bottom'), lesson1(two, 'turn-2', open(statement('income'), 'bottom')));
  assert.deepEqual(shown(bottomClosed).map((pane) => pane.selection), [statement('balance')], 'the closed pane stays closed');
  assert.deepEqual(selectOffer(bottomClosed), { at: 'new', view: 'live', selection: statement('income') });
  assert.equal(selectRequestOutcome(bottomClosed), 'offered');
  assert.deepEqual(selectEvidence(bottomClosed), [
    { turnId: 'turn-2', action: 'open', pane: 'bottom', request: { action: 'open', pane: 'bottom', selection: statement('income') }, outcome: 'offered' },
  ]);

  // The learner closes the top pane after asking: the pane that moved up is not the one the Tutor named.
  const topClosed = play(two, close(two, 'top'), lesson1(two, 'turn-2', open(statement('income'), 'top')));
  assert.deepEqual(shown(topClosed).map((pane) => pane.selection), [statement('cash')]);
  assert.deepEqual(selectOffer(topClosed), { at: 'new', view: 'live', selection: statement('income') });

  // Asked with one pane; the learner closes it: the offer waits in the closed card.
  const opening = opened1();
  const allClosed = play(opening, close(opening, 'top'), lesson1(opening, 'turn-2', open(statement('income'))));
  assert.deepEqual(selectPanes(allClosed), []);
  assert.deepEqual(selectOffer(allClosed), { at: 'new', view: 'live', selection: statement('income') });
  assert.deepEqual(selectFeedback(allClosed, { sending: false }).offer?.of, 'suggestion', 'shown in the "Widget closed" card');

  // Asked with two panes; the learner closes both.
  const bothClosed = play(two, close(two, 'bottom'), close(two, 'top'), lesson1(two, 'turn-2', open(statement('income'))));
  assert.deepEqual(selectPanes(bothClosed), []);
  assert.deepEqual(selectOffer(bothClosed), { at: 'new', view: 'live', selection: statement('income') });
});

test('a late open still folds in below a pane the learner only worked in, and is offered over a pane they opened since', () => {
  const opening = opened1();
  const request = lesson1(opening, 'turn-1', open(statement('cash')));
  const edited = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }), request);
  assert.deepEqual(shown(edited).map((pane) => pane.selection), [statement('balance'), statement('cash')],
    'exploring the Widget while the Tutor answers does not hold the new pane back');

  // Pinning after asking put a Pinned view in the bottom pane: the late open is offered over it.
  const pinned = play(opening, pin(opening, 'top'), request);
  assert.deepEqual(shown(pinned).map((pane) => pane.view), ['live', 'pinned']);
  assert.deepEqual(selectOffer(pinned), { at: 'bottom', view: 'live', selection: statement('cash') });
  const namedTop = play(opening, pin(opening, 'top'), lesson1(opening, 'turn-1', open(statement('cash'), 'top')));
  assert.deepEqual(selectOffer(namedTop)?.at, 'bottom', 'with one pane asked about, open always meant the pane below');
});

test('annotations apply in either pane only when the pane is open and the figure visible', () => {
  const inventory = (year: string) => ({ statement: 'balance', line: 'inventory', year });
  const annotate = (pane: string, year: string) => ({ action: 'annotate', pane, target: inventory(year) });
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('balance')))));
  assert.equal(selectPanes(two).length, 1, 'the view already showing');
  const below = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const both = renderAll(play(below, lesson1(below, 'turn-2', replace('bottom', statement('balance')))));

  const marked = play(both, lesson1(both, 'turn-3', annotate('bottom', '2026')));
  assert.deepEqual(selectPanes(marked).map((pane) => pane.annotation), [null, inventory('2026')]);
  assert.equal(selectPanes(marked)[1].renderKey, selectPanes(both)[1].renderKey, 'an annotation is not a new Widget');
  assert.equal(selectPanes(marked)[1].changed, false);
  assert.deepEqual(selectAnnouncement(marked), selectAnnouncement(both), 'nothing to announce');
  const confirmed = renderAll(marked);
  assert.deepEqual(selectEvidence(confirmed), [
    { turnId: 'turn-3', action: 'annotate', pane: 'bottom', request: annotate('bottom', '2026'), outcome: 'displayed' },
  ]);
  assert.deepEqual(selectEvidence(play(confirmed, edit(confirmed, 'bottom', { statement: 'balance', compareYears: true }))),
    [{ turnId: 'turn-2', pane: 'bottom', outcome: 'interaction' }], 'learner actions stay with the turn that opened the Widget');
  assert.deepEqual(selectQuestionContext(confirmed).paneSummary.panes[1].annotation, inventory('2026'));

  const comparing = play(both, edit(both, 'top', { statement: 'balance', compareYears: true }));
  const onCash = play(both, edit(both, 'top', { statement: 'cash', compareYears: false }));
  const pinned = renderAll(play(opened1(), pin(opened1(), 'top')));
  const ignored = [
    ['the year is not shown', play(both, lesson1(both, 'turn-3', annotate('top', '2025')))],
    ['hidden by an edit after the question', play(onCash, lesson1(comparing, 'turn-3', annotate('top', '2025')))],
    ['hidden when the question was asked', play(comparing, lesson1(onCash, 'turn-3', annotate('top', '2025')))],
    ['the pane was closed after the question', play(both, close(both, 'bottom'), lesson1(both, 'turn-3', annotate('bottom', '2026')))],
    ['a Pinned view', play(pinned, lesson1(pinned, 'turn-3', annotate('bottom', '2026')))],
    ['the pane shows another statement', play(below, lesson1(below, 'turn-3', annotate('bottom', '2026')))],
  ] as const;
  for (const [why, state] of ignored) {
    assert.ok(selectPanes(state).every((pane) => pane.annotation === null), why);
    assert.equal(selectRequestOutcome(state), 'ignored', why);
    assert.equal(selectEvidence(state).length, 1, why);
    assert.equal(selectEvidence(state)[0].outcome, 'ignored', why);
    assert.deepEqual(selectFeedback(state, { sending: false }), quiet, why);
  }
  const seen = play(comparing, lesson1(comparing, 'turn-3', annotate('top', '2025')));
  assert.deepEqual(selectPanes(seen)[0].annotation, inventory('2025'));
});

test('an annotation stays while its figure is visible and goes when the learner hides it or closes the pane', () => {
  const opening = opened1();
  const marked = renderAll(play(opening, lesson1(opening, 'turn-1', { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } })));
  const compared = play(marked, edit(marked, 'top', { statement: 'balance', compareYears: true }));
  assert.notEqual(selectPanes(compared)[0].annotation, null);
  const switched = play(compared, edit(compared, 'top', { statement: 'cash', compareYears: true }));
  assert.equal(selectPanes(switched)[0].annotation, null);
  const reopened = play(marked, close(marked, 'top'), { type: 'reopen' });
  assert.equal(selectPanes(reopened)[0].annotation, null);
});

test('a render failure rolls back only that pane and tells the learner the new Widget did not load', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const staged = play(two, lesson1(two, 'turn-2', replace('bottom', statement('income'), ), 'Show me income'));
  const failed = play(staged, failRender(staged, 'bottom'));
  assert.deepEqual(shown(failed), shown(two));
  assert.notEqual(selectPanes(failed)[1].renderKey, selectPanes(two)[1].renderKey, 'the prior view is mounted afresh');
  assert.equal(selectPanes(failed)[0].renderKey, selectPanes(two)[0].renderKey, 'the other pane is untouched');
  assert.equal(selectRequestOutcome(failed), 'invalid');
  assert.deepEqual(selectEvidence(failed), [
    { turnId: 'turn-2', action: 'replace', pane: 'bottom', request: replace('bottom', statement('income')), outcome: 'render_failed' },
  ]);
  const couldNotLoad = 'Widget suggestion could not be loaded. Your existing work is unchanged.';
  assert.deepEqual(selectFeedback(failed, { sending: false, pane: 'bottom' }), { ...quiet, failure: couldNotLoad, retryQuestion: 'Show me income' });
  assert.deepEqual(selectFeedback(failed, { sending: false, pane: 'top' }), quiet);
  assert.equal(renderAll(failed), failed, 'rendering the prior view records nothing and keeps the message');

  const newPane = play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash'))));
  const newFailed = play(newPane, failRender(newPane, 'bottom'));
  assert.deepEqual(shown(newFailed), shown(opened1()), 'a pane that failed as it opened goes away');
  assert.equal(selectFeedback(newFailed, { sending: false, pane: 'top' }).failure, couldNotLoad);
});

test("a render failure in one pane leaves the offer waiting in the other pane", () => {
  const opening = opened1();
  const changedTop = play(opening, edit(opening, 'top', { statement: 'income', compareYears: false }));
  const two = renderAll(play(changedTop, lesson1(changedTop, 'turn-1', open(statement('cash')))));
  const offered = play(two, lesson1(two, 'turn-2', replace('top', statement('cash'))));
  assert.deepEqual(selectOffer(offered)?.at, 'top', 'the learner changed the top pane, so the replace is offered there');

  // Pinning the top pane stages the Pinned view over the untouched bottom pane, and that render fails.
  const pinned = play(offered, pin(offered, 'top'));
  assert.deepEqual(shown(pinned).map((pane) => pane.view), ['live', 'pinned']);
  const failed = play(pinned, failRender(pinned, 'bottom'));
  assert.deepEqual(shown(failed).map((pane) => pane.selection), [statement('balance'), statement('cash')], 'the bottom pane rolls back');
  assert.deepEqual(selectOffer(failed), selectOffer(offered), "the top pane's offer still waits");
  assert.equal(selectFeedback(failed, { sending: false, pane: 'top' }).offer?.of, 'suggestion');

  // An offer aimed at the pane that failed goes, with the change it was made against.
  const fresh = renderAll(play(opening, lesson1(opening, 'turn-1', open(statement('cash')))));
  const staged = play(fresh, lesson1(fresh, 'turn-2', replace('bottom', statement('income'))));
  const editedStaged = play(staged, edit(staged, 'bottom', { statement: 'income', compareYears: true }));
  const offeredBelow = play(editedStaged, lesson1(editedStaged, 'turn-3', replace('bottom', statement('balance'))));
  assert.deepEqual(selectOffer(offeredBelow)?.at, 'bottom');
  assert.equal(selectOffer(play(offeredBelow, failRender(offeredBelow, 'bottom'))), null);
});

test('when the first Widget fails to render the pane says so until a render succeeds', () => {
  const opening = initialWorkbenchState(PILOT_LESSON1);
  const failed = play(opening, failRender(opening, 'top'));
  assert.deepEqual(shown(failed), shown(opening));
  assert.deepEqual(selectEvidence(failed), []);
  assert.deepEqual(selectFeedback(failed, { sending: false }), { ...quiet, failure: 'The first Widget could not be loaded.' });
  const recovered = renderAll(failed);
  assert.equal(selectRequestOutcome(recovered), 'idle');
  assert.deepEqual(selectFeedback(recovered, { sending: false }), quiet);

  const early = play(opening, lesson1(opening, 'turn-1', { action: 'unknown' }));
  assert.equal(selectFeedback(early, { sending: false }).failure, 'The first Widget could not be loaded.');
});

test('an accepted offer that fails to render gives the learner their own view back', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }));
  const accepted = play(changed, lesson1(changed, 'turn-1', replace('top', statement('cash')), 'Show me cash'), { type: 'acceptOffer' });
  const failed = play(accepted, failRender(accepted, 'top'));
  assert.deepEqual(shown(failed), shown(changed));
  assert.equal(selectOffer(failed), null, 'the failed suggestion is not offered again');
  assert.equal(selectFeedback(failed, { sending: false }).retryQuestion, 'Show me cash');
  const retried = play(renderAll(failed), lesson1(failed, 'turn-2', replace('top', statement('cash')), 'Show me cash'));
  assert.deepEqual(selectOffer(retried)?.at, 'top', 'the restored view still counts as changed');
});

test('pinning the top pane shows the Pinned view in the bottom pane and keeps it for the session', () => {
  const opening = opened1();
  const pinned = play(opening, pin(opening, 'top'));
  assert.deepEqual(shown(pinned), [
    { position: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false } },
    { position: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false } },
  ]);
  assert.deepEqual(selectPinnedViews(pinned), [{ inputs: { statement: 'balance', compareYears: false }, selection: statement('balance') }]);
  assert.ok(Object.isFrozen(selectPinnedViews(pinned)[0].inputs));
  assert.equal(selectPanes(pinned)[0].changed, false, 'pinning is not a change to the Widget');
  assert.equal(selectAnnouncement(pinned)?.text, 'Pinned view shown in the bottom Widget pane.');
  assert.deepEqual(selectEvidence(renderAll(pinned)), []);
  assert.equal(selectPanes(pinned)[0].pinActionLabel, 'Pin this view', 'the Pinned view is the live view');
  assert.equal(play(pinned, pin(pinned, 'top')), pinned, 'pinning the same view again changes nothing');

  const moved = play(pinned, edit(pinned, 'top', { statement: 'cash', compareYears: false }));
  assert.deepEqual(shown(moved)[1].inputs, { statement: 'balance', compareYears: false }, 'the Pinned view stays fixed');
  assert.equal(selectPanes(moved)[0].pinActionLabel, 'Replace pinned view');

  const again = play(moved, pin(moved, 'top'));
  assert.deepEqual(shown(again)[1].inputs, { statement: 'cash', compareYears: false }, 'pinning again replaces the Pinned view shown');
  assert.equal(selectPinnedViews(again).length, 2, 'and never the list entries');
  const back = play(again, edit(again, 'top', { statement: 'balance', compareYears: false }));
  const repinned = play(back, pin(back, 'top'));
  assert.deepEqual(shown(repinned)[1].inputs, { statement: 'balance', compareYears: false });
  assert.equal(selectPinnedViews(repinned).length, 2, 'a view already kept is not kept twice');

  const closed = play(again, close(again, 'bottom'));
  assert.equal(selectPanes(closed).length, 1);
  assert.equal(selectPinnedViews(closed).length, 2, "closing a Pinned view's pane keeps it in the list");
  assert.deepEqual(selectQuestionContext(closed).paneSummary.closed, [], 'a Pinned view is not a Widget the learner closed');
});

test('pinning from the top replaces an untouched live Widget below, and is offered over a changed one', () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const untouched = play(two, pin(two, 'top'));
  assert.deepEqual(shown(untouched).map((pane) => pane.view), ['live', 'pinned']);

  const changed = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const offered = play(changed, pin(changed, 'top'));
  assert.deepEqual(shown(offered), shown(changed), 'the changed Widget stays');
  assert.equal(selectPinnedViews(offered).length, 1, 'the Pinned view is kept anyway');
  assert.deepEqual(selectOffer(offered), { at: 'bottom', view: 'pinned', selection: statement('balance') });
  assert.deepEqual(selectFeedback(offered, { sending: false, pane: 'bottom' }).offer, {
    text: 'Your Pinned view is kept. Show it here in place of this changed Widget, or keep the Widget.', of: 'pinned-view',
  });
  assert.deepEqual(selectEvidence(offered), []);
  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(shown(accepted)[1].view, 'pinned');
  assert.deepEqual(selectEvidence(accepted), []);
  assert.deepEqual(shown(play(offered, { type: 'declineOffer' })), shown(changed));
});

test("pinning the bottom pane's live Widget keeps it without moving anything", () => {
  const two = renderAll(play(opened1(), lesson1(opened1(), 'turn-1', open(statement('cash')))));
  const kept = play(two, pin(two, 'bottom'));
  assert.deepEqual(shown(kept), shown(two));
  assert.deepEqual(selectPinnedViews(kept), [{ inputs: { statement: 'cash', compareYears: false }, selection: statement('cash') }]);
  assert.deepEqual(selectAnnouncement(kept), selectAnnouncement(two));
});

test('a Pinned view outlasts a Tutor replacement of the live Widget', () => {
  const pinned = renderAll(play(opened1(), pin(opened1(), 'top')));
  const replaced = play(pinned, lesson1(pinned, 'turn-1', replace('top', statement('cash'))));
  assert.deepEqual(shown(replaced).map((pane) => [pane.view, pane.inputs]), [
    ['live', { statement: 'cash', compareYears: false }],
    ['pinned', { statement: 'balance', compareYears: false }],
  ]);
  assert.equal(selectPanes(replaced)[0].pinActionLabel, 'Replace pinned view');
});

test('the pane summary gives each pane, live or pinned, with its Widget, inputs, change and annotation', () => {
  const opening = opened1();
  const asked = renderAll(play(opening,
    lesson1(opening, 'turn-1', { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } }),
  ));
  const two = renderAll(play(asked, pin(asked, 'top'), edit(asked, 'top', { statement: 'balance', compareYears: true })));
  assert.deepEqual(selectQuestionContext(two).paneSummary, {
    panes: [
      { pane: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: true }, changed: true, annotation: { statement: 'balance', line: 'inventory', year: '2026' } },
      { pane: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null },
    ],
    closed: [],
  });
  const sales = opened2();
  assert.deepEqual(selectQuestionContext(sales).paneSummary, {
    panes: [{ pane: 'top', view: 'live', selection: sale('delivery-31-mar-payment-2-apr'), inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' }, changed: false, annotation: null }],
    closed: [],
  });
});

test('an invalid request changes nothing, says so, and keeps the question for a retry', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: true }));
  const invalidRequests = [
    { ...open(statement('cash')), amount: 10 },
    open({ ...statement('cash'), amount: 10 }),
    open(statement('profit')),
    open({ ...statement('cash'), scenarioId: 'trent-fy25-fy24' }),
    open(sale('delivery-31-mar-payment-30-mar')),
    open(statement('cash'), 'middle'),
    replace('bottom', statement('cash')),
    { action: 'annotate', pane: 'bottom', target: { statement: 'balance', line: 'inventory', year: '2026' } },
    { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'revenue', year: '2026' } },
    { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2024' } },
    { action: 'fold-away', pane: 'bottom' },
    { kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset: 'cash' },
    'cash',
    null,
  ];
  for (const request of invalidRequests) {
    const invalid = play(changed, lesson1(changed, 'turn-1', request, 'Show me cash'));
    assert.deepEqual(shown(invalid), shown(changed), JSON.stringify(request));
    assert.equal(selectOffer(invalid), null);
    assert.equal(selectRequestOutcome(invalid), 'invalid');
    assert.deepEqual(selectEvidence(invalid), [{ turnId: 'turn-1', request: null, outcome: 'invalid' }]);
    assert.deepEqual(selectFeedback(invalid, { sending: false }), {
      ...quiet, failure: 'Widget suggestion could not be loaded. Your existing work is unchanged.', retryQuestion: 'Show me cash',
    });
  }
});

test('each Lesson accepts only its own workspace requests', () => {
  const sales = opened2();
  const unapproved = [
    open(statement('cash')),
    { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } },
    open(composed('delivery-31-mar-payment-2-apr', eventOrder)),
    open(composed('delivery-31-mar-payment-2-apr', { kind: 'readout', output: 'profit', unit: '₹' })),
    open({ ...composed('delivery-31-mar-payment-2-apr', receivable), amount: 100 }),
  ];
  for (const request of unapproved) {
    const invalid = play(sales, lesson2(sales, 'turn-1', request));
    assert.equal(selectRequestOutcome(invalid), 'invalid', JSON.stringify(request));
    assert.deepEqual(shown(invalid), shown(sales));
  }
  const accounts = opened1();
  assert.equal(selectRequestOutcome(play(accounts, lesson1(accounts, 'turn-1', open(composed('delivery-31-mar-payment-2-apr', receivable))))), 'invalid');
});

test('a reply that carries no workspace request changes no pane', () => {
  const opening = opened1();
  const asked = { question: 'Why?', ...selectQuestionContext(opening) };
  const evidence = { turnId: 'turn-1' };
  const answered = tutorRequestEvent(TUTOR_LESSON_ID, { evidence }, asked);
  assert.equal(answered?.type, 'answered');
  assert.equal(play(opening, answered!), opening, 'nothing changes');
  const answerOnly = { answer: 'Consider when the statement measures the event.' } as unknown as Parameters<typeof tutorRequestEvent>[1];
  assert.deepEqual(tutorRequestEvent(TUTOR_LESSON_ID, answerOnly, asked), { type: 'answered' }, 'nothing else in the reply is read');
  assert.equal(tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest: null, evidence }, asked)?.type, 'invalid', 'a request the server could not accept');
});

test('the invalid-request message stays through edits and renders until a later turn completes', () => {
  const opening = opened1();
  const invalid = play(opening, lesson1(opening, 'turn-1', { action: 'unknown' }, 'Show me cash'));
  const later = renderAll(play(renderAll(invalid), edit(invalid, 'top', { statement: 'income', compareYears: false })));
  assert.equal(selectFeedback(later, { sending: false }).retryQuestion, 'Show me cash');
  const retried = play(later, lesson1(later, 'turn-2', replace('top', statement('cash')), 'Show me cash'));
  assert.deepEqual(selectFeedback(retried, { sending: false }), {
    ...quiet, offer: { text: 'The Tutor suggests cash. Keep your current work or open the suggestion.', of: 'suggestion' },
  });

  // A later reply with no workspace request ends the turn too: the stale notice and its retry go.
  const noRequest = tutorRequestEvent(TUTOR_LESSON_ID, { evidence: { turnId: 'turn-2' } }, { question: 'Show me cash', ...selectQuestionContext(later) });
  assert.ok(noRequest);
  const answered = play(later, noRequest);
  assert.deepEqual(selectFeedback(answered, { sending: false }), quiet);
  assert.equal(selectRequestOutcome(answered), 'idle');
  assert.deepEqual(selectEvidence(answered), [], 'an answer alone records nothing');
  assert.deepEqual(shown(answered), shown(later));

  // Before any Widget has rendered, that notice is about the first Widget, which an answer does not fix.
  const unrendered = initialWorkbenchState(PILOT_LESSON1);
  const firstFailed = play(unrendered, failRender(unrendered, 'top'));
  assert.equal(play(firstFailed, noRequest), firstFailed);
});

test('an offer stays open when a later request is invalid or ignored', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: false }));
  const offered = play(changed, lesson1(changed, 'turn-1', replace('top', statement('cash')), 'Show me cash'));
  const thenInvalid = play(offered, lesson1(offered, 'turn-2', { action: 'unknown' }, 'And now?'));
  assert.deepEqual(selectFeedback(thenInvalid, { sending: true }), {
    answering: 'Tutor is answering. Keep exploring your confirmed Widget.',
    failure: 'Widget suggestion could not be loaded. Your existing work is unchanged.',
    retryQuestion: 'And now?',
    offer: { text: 'The Tutor suggests cash. Keep your current work or open the suggestion.', of: 'suggestion' },
  });
  assert.deepEqual(selectEvidence(play(thenInvalid, { type: 'acceptOffer' })), [{ turnId: 'turn-1', pane: 'top', outcome: 'accepted' }]);
  const thenIgnored = play(offered, lesson1(offered, 'turn-2', { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } }));
  assert.equal(selectRequestOutcome(thenIgnored), 'ignored');
  assert.deepEqual(selectOffer(thenIgnored)?.selection, statement('cash'));
});

test('once the Tutor has made a request, a later render failure offers its question again until it is answered', () => {
  const opening = opened1();
  const afterRequest = [
    renderAll(play(opening, lesson1(opening, 'turn-1', open(statement('cash')), 'Show me cash'))),
    play(opening, lesson1(opening, 'turn-1', { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2025' } }, 'Show me cash')),
  ];
  for (const state of afterRequest) {
    const failed = play(state, failRender(state, 'top'));
    assert.deepEqual(selectFeedback(failed, { sending: false }), {
      ...quiet, failure: 'Widget suggestion could not be loaded. Your existing work is unchanged.', retryQuestion: 'Show me cash',
    });
    assert.equal(renderAll(failed), failed, 'a later render does not clear a failure the learner can still retry');
  }
});

test('learner actions are recorded against the Tutor turn whose Widget is on screen in that pane', () => {
  const opening = opened1();
  assert.deepEqual(selectEvidence(play(opening, edit(opening, 'top', { statement: 'income', compareYears: false }))), [], 'no Tutor turn has shown a Widget yet');
  const staged = play(opening, lesson1(opening, 'turn-1', open(statement('cash'))));
  assert.deepEqual(selectEvidence(play(staged, edit(staged, 'bottom', { statement: 'income', compareYears: false }))), [], 'the request has not rendered yet');

  const two = renderAll(staged);
  assert.deepEqual(selectEvidence(play(two, edit(two, 'bottom', { statement: 'income', compareYears: false }))), [{ turnId: 'turn-1', pane: 'bottom', outcome: 'interaction' }]);
  assert.deepEqual(selectEvidence(play(two, edit(two, 'top', { statement: 'income', compareYears: false }))), []);
  const closedTop = play(two, close(two, 'top'));
  assert.deepEqual(selectEvidence(play(closedTop, edit(closedTop, 'top', { statement: 'income', compareYears: false }))),
    [{ turnId: 'turn-1', pane: 'top', outcome: 'interaction' }], 'recorded where the pane is now');
  const none = play(closedTop, close(closedTop, 'top'));
  assert.deepEqual(selectEvidence(none), [{ turnId: 'turn-1', pane: 'top', outcome: 'closed' }]);
  assert.deepEqual(selectEvidence(play(none, { type: 'reopen' })), [{ turnId: 'turn-1', pane: 'top', outcome: 'reopened' }]);
});

test('a Tutor request mounts the Widget afresh when nothing has rendered yet', () => {
  const opening = initialWorkbenchState(PILOT_LESSON1);
  const failed = play(opening, failRender(opening, 'top'));
  const requested = play(failed, lesson1(failed, 'turn-1', replace('top', statement('balance'))));
  assert.deepEqual(shown(requested), shown(failed), 'the view already showing');
  assert.notEqual(selectPanes(requested)[0].renderKey, selectPanes(failed)[0].renderKey);
  assert.deepEqual(selectFeedback(requested, { sending: false }), quiet);
  assert.equal(selectEvidence(renderAll(requested))[0].outcome, 'displayed');
});
