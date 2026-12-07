// The workbench state module is driven only through events and read only
// through selectors, the way the React adapter uses it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectEvidence,
  selectFeedback,
  selectOffer,
  selectPinActionLabel,
  selectPinnedView,
  selectRequestOutcome,
  selectTutorWidgetInputs,
  selectWidgetPane,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const quiet = { answering: null, failure: null, retryQuestion: null, offer: null };
const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });
const sale = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset });
const eventOrder = { kind: 'event-order', input: 'scenarioId', action: 'select-scenario' };
const composed = (preset: string, ...blocks: unknown[]) => ({ ...sale(preset), kind: 'composed', blocks: [eventOrder, ...blocks] });
const receivable = { kind: 'readout', output: 'receivable', unit: '₹' };
const inventory = (year: string) => ({ kind: 'annotation', statement: 'balance', line: 'inventory', year });
const rendered: WorkbenchEvent = { type: 'rendered' };
const renderFailed: WorkbenchEvent = { type: 'renderFailed' };
const couldNotLoad = 'Widget suggestion could not be loaded. Your existing work is unchanged.';

/** The Tutor's reply to a question asked while `asked` was on screen. */
function reply(lessonId: string, asked: WorkbenchState, turnId: string, widgetRequest: unknown, question = 'Why?'): WorkbenchEvent {
  const event = tutorRequestEvent(lessonId, { widgetRequest, evidence: { turnId } }, { question, widgetInputs: selectTutorWidgetInputs(asked) });
  assert.ok(event, 'the reply carries a Widget request');
  return event;
}
const lesson1 = (asked: WorkbenchState, turnId: string, widgetRequest: unknown, question?: string) =>
  reply(TUTOR_LESSON_ID, asked, turnId, widgetRequest, question);
const lesson2 = (asked: WorkbenchState, turnId: string, widgetRequest: unknown, question?: string) =>
  reply(TUTOR_LESSON2_ID, asked, turnId, widgetRequest, question);

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}

test('each pilot Lesson opens one untouched Widget pane on its opening Widget', () => {
  const accounts = initialWorkbenchState(TUTOR_LESSON_ID);
  assert.deepEqual(selectWidgetPane(accounts).inputs, { statement: 'balance', compareYears: false });
  assert.deepEqual(selectWidgetPane(accounts).selection, {
    kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset: 'balance',
  });
  assert.equal(selectWidgetPane(accounts).closed, false);
  assert.equal(selectWidgetPane(accounts).annotation, null);

  const saleTiming = initialWorkbenchState(TUTOR_LESSON2_ID);
  assert.deepEqual(selectWidgetPane(saleTiming).inputs, { scenarioId: 'delivery-31-mar-payment-2-apr' });
  assert.equal(selectWidgetPane(saleTiming).selection.widgetId, 'trent-sale-cutoff-order');

  for (const state of [accounts, saleTiming]) {
    assert.equal(selectOffer(state), null);
    assert.equal(selectPinnedView(state), null);
    assert.equal(selectPinActionLabel(state), 'Pin this view');
    assert.deepEqual(selectTutorWidgetInputs(state), selectWidgetPane(state).inputs);
    assert.deepEqual(selectFeedback(state, { sending: false }), quiet);
  }
});

test('a Tutor request replaces an untouched Widget and is recorded as displayed once it renders', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const requested = play(opening, lesson1(opening, 'turn-1', statement('cash')));
  assert.deepEqual(selectWidgetPane(requested).inputs, { statement: 'cash', compareYears: false });
  assert.deepEqual(selectWidgetPane(requested).selection, statement('cash'));
  assert.equal(selectRequestOutcome(requested), 'displayed');
  assert.equal(selectOffer(requested), null);
  assert.deepEqual(selectEvidence(requested), []);
  assert.notEqual(selectWidgetPane(requested).renderKey, selectWidgetPane(opening).renderKey);

  const shown = play(requested, rendered);
  assert.deepEqual(selectEvidence(shown), [{ turnId: 'turn-1', request: statement('cash'), outcome: 'displayed' }]);
  assert.deepEqual(selectFeedback(shown, { sending: false }), quiet);
  assert.equal(play(shown, rendered), shown, 'a later render has nothing more to record');
});

test('a request for a Widget the learner changed becomes an offer, and accepting it opens the suggestion', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: true } });
  const offered = play(edited, lesson1(edited, 'turn-1', statement('cash')));
  assert.deepEqual(selectWidgetPane(offered).inputs, { statement: 'income', compareYears: true });
  assert.deepEqual(selectOffer(offered), statement('cash'));
  assert.equal(selectRequestOutcome(offered), 'offered');
  assert.deepEqual(selectEvidence(offered), [{ turnId: 'turn-1', request: statement('cash'), outcome: 'offered' }]);
  assert.equal(
    selectFeedback(offered, { sending: false }).offer,
    'The Tutor suggests cash. Keep your current work or open the suggestion.',
  );

  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(selectWidgetPane(accepted).inputs, { statement: 'cash', compareYears: false });
  assert.equal(selectOffer(accepted), null);
  assert.deepEqual(selectEvidence(accepted), [{ turnId: 'turn-1', outcome: 'accepted' }]);
  const shown = play(accepted, rendered);
  assert.deepEqual(selectEvidence(shown), [{ turnId: 'turn-1', request: statement('cash'), outcome: 'displayed' }]);
  assert.deepEqual(selectFeedback(shown, { sending: false }), quiet);

  const replaced = play(shown, lesson1(shown, 'turn-2', statement('balance')));
  assert.deepEqual(selectWidgetPane(replaced).inputs, { statement: 'balance', compareYears: false }, 'the accepted Widget is untouched again');
});

test("declining an offer keeps the learner's work, and the Widget still counts as changed", () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: true } });
  const offered = play(edited, lesson1(edited, 'turn-1', statement('cash')));

  const declined = play(offered, { type: 'declineOffer' });
  assert.equal(selectOffer(declined), null);
  assert.deepEqual(selectWidgetPane(declined).inputs, { statement: 'income', compareYears: true });
  assert.equal(selectRequestOutcome(declined), 'idle');
  assert.deepEqual(selectEvidence(declined), [{ turnId: 'turn-1', outcome: 'declined' }]);
  assert.deepEqual(selectFeedback(declined, { sending: false }), quiet);
  assert.equal(play(declined, { type: 'declineOffer' }), declined, 'there is nothing left to decline');
  assert.equal(play(declined, { type: 'acceptOffer' }), declined, 'or to accept');

  const again = play(declined, lesson1(declined, 'turn-2', statement('cash')));
  assert.deepEqual(selectOffer(again), statement('cash'));
});

test("a request for the view already showing leaves the learner's inputs alone and withdraws any offer", () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'cash', compareYears: true } });
  const offered = play(edited, lesson1(edited, 'turn-1', statement('income')));
  const reordered = { preset: 'balance', scenarioId: 'trent-fy26-fy25', widgetId: 'trent-accounts-statement', kind: 'prepared' };

  const repeated = play(offered, lesson1(offered, 'turn-2', reordered));
  assert.deepEqual(selectWidgetPane(repeated).inputs, { statement: 'cash', compareYears: true });
  assert.equal(selectWidgetPane(repeated).renderKey, selectWidgetPane(edited).renderKey);
  assert.equal(selectOffer(repeated), null);
  assert.equal(selectRequestOutcome(repeated), 'displayed');
  assert.deepEqual(selectEvidence(play(repeated, rendered)), [{ turnId: 'turn-2', request: statement('balance'), outcome: 'displayed' }]);
});

test('learner actions are recorded against the Tutor turn whose Widget is on screen', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edit: WorkbenchEvent = { type: 'edit', inputs: { statement: 'income', compareYears: false } };
  assert.deepEqual(selectEvidence(play(opening, edit)), [], 'no Tutor turn has shown a Widget yet');
  assert.deepEqual(selectEvidence(play(opening, { type: 'close' })), []);

  const staged = play(opening, lesson1(opening, 'turn-1', statement('cash')));
  assert.deepEqual(selectEvidence(play(staged, edit)), [], 'the request has not rendered yet');

  const shown = play(staged, rendered);
  assert.deepEqual(selectEvidence(play(shown, edit)), [{ turnId: 'turn-1', outcome: 'interaction' }]);
  const closed = play(shown, { type: 'close' });
  assert.deepEqual(selectEvidence(closed), [{ turnId: 'turn-1', outcome: 'closed' }]);
  assert.deepEqual(selectEvidence(play(closed, { type: 'reopen' })), [{ turnId: 'turn-1', outcome: 'reopened' }]);
  assert.equal(play(closed, { type: 'close' }), closed, 'a closed Widget cannot be closed again');
  assert.equal(play(shown, { type: 'reopen' }), shown, 'nor an open one reopened');

  const offered = play(shown, edit, lesson1(shown, 'turn-2', statement('balance')));
  assert.deepEqual(selectEvidence(play(offered, edit)), [{ turnId: 'turn-1', outcome: 'interaction' }], 'an offer is not on screen');
});

test('after a learner close the Tutor is sent no Widget inputs and its next request becomes an offer', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: true } });
  const closed = play(edited, { type: 'close' });
  assert.equal(selectWidgetPane(closed).closed, true);
  assert.equal(selectTutorWidgetInputs(closed), undefined);
  assert.equal(selectFeedback(closed, { sending: true }).answering, 'Tutor is answering. Your Widget remains closed.');
  assert.equal(selectFeedback(edited, { sending: true }).answering, 'Tutor is answering. Keep exploring your confirmed Widget.');

  const offered = play(closed, lesson1(closed, 'turn-1', statement('balance')));
  assert.equal(selectWidgetPane(offered).closed, true, 'even the Widget the learner closed comes back only as an offer');
  assert.deepEqual(selectOffer(offered), statement('balance'));

  const accepted = play(offered, { type: 'acceptOffer' });
  assert.equal(selectWidgetPane(accepted).closed, false);
  assert.deepEqual(selectWidgetPane(accepted).inputs, { statement: 'income', compareYears: true }, 'the same Widget reopens as the learner left it');
  assert.deepEqual(selectTutorWidgetInputs(accepted), { statement: 'income', compareYears: true });
});

test('a Widget the learner closed and reopened without editing still counts as changed', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const reopened = play(opening, { type: 'close' }, { type: 'reopen' });
  assert.equal(selectWidgetPane(reopened).closed, false);
  assert.deepEqual(selectWidgetPane(reopened).inputs, { statement: 'balance', compareYears: false });

  const offered = play(reopened, lesson1(reopened, 'turn-1', statement('cash')));
  assert.deepEqual(selectOffer(offered), statement('cash'));
  assert.deepEqual(selectWidgetPane(offered).inputs, { statement: 'balance', compareYears: false });
});

test('pinning keeps a frozen copy of the view, and replacing it is explicit once the live view moves on', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const pinned = play(opening, { type: 'pin' });
  assert.deepEqual(selectPinnedView(pinned), { inputs: { statement: 'balance', compareYears: false }, selection: statement('balance') });
  assert.equal(selectPinActionLabel(pinned), 'Pin this view', 'the Pinned view is the live view');
  assert.deepEqual(selectEvidence(pinned), []);

  const moved = play(pinned, { type: 'edit', inputs: { statement: 'cash', compareYears: false } });
  assert.deepEqual(selectPinnedView(moved)?.inputs, { statement: 'balance', compareYears: false });
  assert.ok(Object.isFrozen(selectPinnedView(moved)?.inputs));
  assert.equal(selectPinActionLabel(moved), 'Replace pinned view');

  const replaced = play(moved, { type: 'pin' });
  assert.deepEqual(selectPinnedView(replaced)?.inputs, { statement: 'cash', compareYears: false });
  assert.equal(selectPinActionLabel(replaced), 'Pin this view');

  const removed = play(replaced, { type: 'removePinnedView' });
  assert.equal(selectPinnedView(removed), null);
  assert.equal(selectPinActionLabel(removed), 'Pin this view');
});

test('pinning does not count as changing the Widget, and the Pinned view outlasts a Tutor replacement', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const pinned = play(opening, { type: 'pin' });
  const replaced = play(pinned, lesson1(pinned, 'turn-1', statement('cash')));
  assert.equal(selectOffer(replaced), null);
  assert.deepEqual(selectWidgetPane(replaced).inputs, { statement: 'cash', compareYears: false });
  assert.deepEqual(selectPinnedView(replaced), { inputs: { statement: 'balance', compareYears: false }, selection: statement('balance') });
  assert.equal(selectPinActionLabel(replaced), 'Replace pinned view');
});

test('an invalid request changes nothing, says so, and keeps the question for a retry', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: true } });
  const invalidRequests = [
    { ...statement('cash'), amount: 10 },
    statement('profit'),
    sale('delivery-31-mar-payment-30-mar'),
    'cash',
    null,
  ];
  for (const widgetRequest of invalidRequests) {
    const invalid = play(edited, lesson1(edited, 'turn-1', widgetRequest, 'Show me cash'));
    assert.deepEqual(selectWidgetPane(invalid), selectWidgetPane(edited));
    assert.equal(selectOffer(invalid), null);
    assert.equal(selectRequestOutcome(invalid), 'invalid');
    assert.deepEqual(selectEvidence(invalid), [{ turnId: 'turn-1', request: null, outcome: 'invalid' }]);
    assert.deepEqual(selectFeedback(invalid, { sending: false }), {
      answering: null,
      failure: couldNotLoad,
      retryQuestion: 'Show me cash',
      offer: null,
    });
  }
});

test('the invalid-request message stays through edits and renders until a later request is handled', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const invalid = play(opening, lesson1(opening, 'turn-1', { kind: 'unknown' }, 'Show me cash'));
  const later = play(invalid, rendered, { type: 'edit', inputs: { statement: 'income', compareYears: false } }, rendered);
  assert.equal(selectFeedback(later, { sending: false }).retryQuestion, 'Show me cash');

  const retried = play(later, lesson1(later, 'turn-2', statement('cash'), 'Show me cash'));
  assert.deepEqual(selectFeedback(retried, { sending: false }), {
    answering: null,
    failure: null,
    retryQuestion: null,
    offer: 'The Tutor suggests cash. Keep your current work or open the suggestion.',
  });
});

test('a reply that carries no Widget request is not an event', () => {
  const asked = { question: 'Why?' };
  const evidence = { turnId: 'turn-1' };
  assert.equal(tutorRequestEvent(TUTOR_LESSON_ID, { evidence }, asked), null);
  assert.notEqual(tutorRequestEvent(TUTOR_LESSON_ID, { widgetRequest: null, evidence }, asked), null);

  // Nothing else in such a reply is read, so a reply that carries only an answer is fine too.
  const answerOnly = { answer: 'Consider when the statement measures the event.' } as unknown as Parameters<typeof tutorRequestEvent>[1];
  assert.equal(tutorRequestEvent(TUTOR_LESSON_ID, answerOnly, asked), null);
});

test('a requested Widget that fails to render rolls the pane back to the prior view', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered, { type: 'pin' });
  const staged = play(opening, lesson1(opening, 'turn-1', statement('cash'), 'Show me cash'));

  const failed = play(staged, renderFailed);
  assert.deepEqual(selectWidgetPane(failed).inputs, { statement: 'balance', compareYears: false });
  assert.deepEqual(selectWidgetPane(failed).selection, statement('balance'));
  assert.notEqual(selectWidgetPane(failed).renderKey, selectWidgetPane(staged).renderKey);
  assert.notEqual(selectWidgetPane(failed).renderKey, selectWidgetPane(opening).renderKey, 'the prior view is mounted afresh');
  assert.equal(selectRequestOutcome(failed), 'invalid');
  assert.deepEqual(selectEvidence(failed), [{ turnId: 'turn-1', request: statement('cash'), outcome: 'render_failed' }]);
  assert.deepEqual(selectFeedback(failed, { sending: false }), { answering: null, failure: couldNotLoad, retryQuestion: 'Show me cash', offer: null });
  assert.deepEqual(selectPinnedView(failed), selectPinnedView(opening));

  assert.equal(play(failed, rendered), failed, 'rendering the prior view records nothing and keeps the message');
  const edited = play(failed, rendered, { type: 'edit', inputs: { statement: 'income', compareYears: false } });
  assert.deepEqual(selectEvidence(edited), [], 'the failed turn never put a Widget on screen');
});

test('an accepted offer that fails to render gives the learner their own view back', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: true } });
  const accepted = play(edited, lesson1(edited, 'turn-1', statement('cash'), 'Show me cash'), { type: 'acceptOffer' });

  const failed = play(accepted, renderFailed);
  assert.deepEqual(selectWidgetPane(failed).inputs, { statement: 'income', compareYears: true });
  assert.equal(selectOffer(failed), null, 'the failed suggestion is not offered again');
  assert.deepEqual(selectEvidence(failed), [{ turnId: 'turn-1', request: statement('cash'), outcome: 'render_failed' }]);
  assert.equal(selectFeedback(failed, { sending: false }).retryQuestion, 'Show me cash');

  const retried = play(failed, rendered, lesson1(failed, 'turn-2', statement('cash'), 'Show me cash'));
  assert.deepEqual(selectOffer(retried), statement('cash'), 'the restored view still counts as changed');
});

test('when the first Widget fails to render the pane says so until a render succeeds', () => {
  const opening = initialWorkbenchState(TUTOR_LESSON_ID);
  const failed = play(opening, renderFailed);
  assert.deepEqual(selectWidgetPane(failed), selectWidgetPane(opening));
  assert.deepEqual(selectEvidence(failed), []);
  assert.deepEqual(selectFeedback(failed, { sending: false }), {
    answering: null, failure: 'The first Widget could not be loaded.', retryQuestion: null, offer: null,
  });

  const recovered = play(failed, rendered);
  assert.equal(selectRequestOutcome(recovered), 'idle');
  assert.deepEqual(selectFeedback(recovered, { sending: false }), quiet);
});

test('a Widget that fails after it has rendered is reported as a failed update', () => {
  const shown = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const failed = play(shown, renderFailed);
  assert.deepEqual(selectFeedback(failed, { sending: false }), { answering: null, failure: couldNotLoad, retryQuestion: null, offer: null });
  assert.deepEqual(selectFeedback(play(failed, rendered), { sending: false }), quiet);
});

test('a Tutor request mounts the Widget afresh when nothing has rendered yet', () => {
  const failed = play(initialWorkbenchState(TUTOR_LESSON_ID), renderFailed);
  const requested = play(failed, lesson1(failed, 'turn-1', statement('balance')));
  assert.notEqual(selectWidgetPane(requested).renderKey, selectWidgetPane(failed).renderKey);
  assert.deepEqual(selectFeedback(requested, { sending: false }), quiet);
  assert.deepEqual(selectEvidence(play(requested, rendered)), [{ turnId: 'turn-1', request: statement('balance'), outcome: 'displayed' }]);
});

test('an invalid request is reported as the first Widget failing only while nothing has rendered', () => {
  const unrendered = initialWorkbenchState(TUTOR_LESSON_ID);
  const early = play(unrendered, lesson1(unrendered, 'turn-1', { kind: 'unknown' }));
  assert.equal(selectFeedback(early, { sending: false }).failure, 'The first Widget could not be loaded.');

  const recovered = play(unrendered, renderFailed, rendered);
  const late = play(recovered, lesson1(recovered, 'turn-1', { kind: 'unknown' }));
  assert.equal(selectFeedback(late, { sending: false }).failure, couldNotLoad);
});

test('the Tutor can point at a figure the learner can see, without that counting as a change', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const marked = play(opening, lesson1(opening, 'turn-1', inventory('2026')));
  assert.deepEqual(selectWidgetPane(marked).annotation, inventory('2026'));
  assert.deepEqual(selectWidgetPane(marked).inputs, { statement: 'balance', compareYears: false });
  assert.equal(selectWidgetPane(marked).renderKey, selectWidgetPane(opening).renderKey);
  assert.equal(selectRequestOutcome(marked), 'displayed');

  const shown = play(marked, rendered);
  assert.deepEqual(selectEvidence(shown), [{ turnId: 'turn-1', request: inventory('2026'), outcome: 'displayed' }]);
  const compared = play(shown, { type: 'edit', inputs: { statement: 'balance', compareYears: true } });
  assert.deepEqual(selectEvidence(compared), [], 'an annotation is not a Widget the Tutor put on screen');

  const replaced = play(shown, lesson1(shown, 'turn-2', statement('cash')));
  assert.deepEqual(selectWidgetPane(replaced).inputs, { statement: 'cash', compareYears: false });
  assert.equal(selectWidgetPane(replaced).annotation, null);
});

test('an annotation stays while its figure is visible and goes when the learner hides it or closes the Widget', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const marked = play(opening, lesson1(opening, 'turn-1', inventory('2026')), rendered);

  const compared = play(marked, { type: 'edit', inputs: { statement: 'balance', compareYears: true } });
  assert.deepEqual(selectWidgetPane(compared).annotation, inventory('2026'));
  const switched = play(compared, { type: 'edit', inputs: { statement: 'cash', compareYears: true } });
  assert.equal(selectWidgetPane(switched).annotation, null);

  const closed = play(marked, { type: 'close' });
  assert.equal(selectWidgetPane(closed).annotation, null);
  assert.equal(selectWidgetPane(play(closed, { type: 'reopen' })).annotation, null);
});

test('an annotation is ignored unless its figure was visible when the learner asked and still is', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const comparing = play(opening, { type: 'edit', inputs: { statement: 'balance', compareYears: true } });
  const onCash = play(opening, { type: 'edit', inputs: { statement: 'cash', compareYears: false } });
  const closed = play(opening, { type: 'close' });
  const ignored = [
    ['the year is not shown', play(opening, lesson1(opening, 'turn-1', inventory('2025')))],
    ['hidden by an edit after the question', play(onCash, lesson1(comparing, 'turn-1', inventory('2025')))],
    ['hidden when the question was asked', play(comparing, lesson1(onCash, 'turn-1', inventory('2025')))],
    ['closed when the question was asked', play(closed, { type: 'reopen' }, lesson1(closed, 'turn-1', inventory('2026')))],
    ['closed after the question', play(closed, lesson1(opening, 'turn-1', inventory('2026')))],
  ] as const;
  for (const [why, state] of ignored) {
    assert.equal(selectWidgetPane(state).annotation, null, why);
    assert.equal(selectRequestOutcome(state), 'ignored', why);
    assert.equal(selectEvidence(state).length, 1, why);
    assert.equal(selectEvidence(state)[0].outcome, 'ignored', why);
    assert.deepEqual(selectFeedback(state, { sending: false }), quiet, why);
  }
  assert.deepEqual(selectEvidence(ignored[0][1]), [{ turnId: 'turn-1', request: inventory('2025'), outcome: 'ignored' }]);

  const seen = play(comparing, lesson1(comparing, 'turn-1', inventory('2025')));
  assert.deepEqual(selectWidgetPane(seen).annotation, inventory('2025'));
});

test('an annotation naming a line the statement does not have is an invalid request', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const invalid = play(opening, lesson1(opening, 'turn-1', { kind: 'annotation', statement: 'balance', line: 'revenue', year: '2026' }));
  assert.equal(selectRequestOutcome(invalid), 'invalid');
  assert.equal(selectWidgetPane(invalid).annotation, null);
});

test('a Composed Widget replaces the Prepared Widget of the same scenario as a different view', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON2_ID), rendered, { type: 'pin' });
  const request = composed('delivery-31-mar-payment-2-apr', { kind: 'group', children: [{ kind: 'timeline' }, receivable] });

  const shown = play(opening, lesson2(opening, 'turn-1', request));
  assert.deepEqual(selectWidgetPane(shown).selection, request);
  assert.deepEqual(selectWidgetPane(shown).inputs, { scenarioId: 'delivery-31-mar-payment-2-apr' });
  assert.notEqual(selectWidgetPane(shown).renderKey, selectWidgetPane(opening).renderKey);
  assert.equal(selectPinActionLabel(shown), 'Replace pinned view', 'the Pinned view is the Prepared Widget, not this composition');

  const repeated = play(shown, rendered, lesson2(shown, 'turn-2', structuredClone(request)));
  assert.equal(selectWidgetPane(repeated).renderKey, selectWidgetPane(shown).renderKey);

  const reordered = composed('delivery-31-mar-payment-2-apr', receivable, { kind: 'timeline' });
  const other = play(repeated, rendered, lesson2(repeated, 'turn-3', reordered));
  assert.deepEqual(selectWidgetPane(other).selection, reordered, 'a different arrangement is a different view');
});

test('a Composed Widget is offered, not opened, over a Widget the learner changed', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON2_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { scenarioId: 'delivery-31-mar-payment-30-mar' } });
  const request = composed('delivery-2-apr-payment-30-mar', { kind: 'timeline' }, receivable);

  const offered = play(edited, lesson2(edited, 'turn-1', request));
  assert.deepEqual(selectWidgetPane(offered).inputs, { scenarioId: 'delivery-31-mar-payment-30-mar' });
  assert.equal(
    selectFeedback(offered, { sending: false }).offer,
    'The Tutor suggests a composed view of delivery 2 apr payment 30 mar. Keep your current work or open the suggestion.',
  );

  const accepted = play(offered, { type: 'acceptOffer' });
  assert.deepEqual(selectWidgetPane(accepted).selection, request);
  assert.deepEqual(selectWidgetPane(accepted).inputs, { scenarioId: 'delivery-2-apr-payment-30-mar' });
});

test('each Lesson accepts only its own Widget requests', () => {
  const sales = play(initialWorkbenchState(TUTOR_LESSON2_ID), rendered);
  const unapproved = [
    statement('cash'),
    inventory('2026'),
    composed('delivery-31-mar-payment-2-apr', eventOrder),
    composed('delivery-31-mar-payment-2-apr', { kind: 'readout', output: 'profit', unit: '₹' }),
    { ...composed('delivery-31-mar-payment-2-apr', receivable), amount: 100 },
  ];
  for (const widgetRequest of unapproved) {
    const invalid = play(sales, lesson2(sales, 'turn-1', widgetRequest));
    assert.equal(selectRequestOutcome(invalid), 'invalid');
    assert.deepEqual(selectWidgetPane(invalid), selectWidgetPane(sales));
  }
  const accounts = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const composedInLesson1 = play(accounts, lesson1(accounts, 'turn-1', composed('delivery-31-mar-payment-2-apr', receivable)));
  assert.equal(selectRequestOutcome(composedInLesson1), 'invalid');
});

test('a request that arrives after the learner acted is applied to the Widget as it is then', () => {
  const asked = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const request = lesson1(asked, 'turn-1', statement('cash'));

  const editedMeanwhile = play(asked, { type: 'edit', inputs: { statement: 'income', compareYears: false } }, request);
  assert.deepEqual(selectOffer(editedMeanwhile), statement('cash'));
  assert.deepEqual(selectWidgetPane(editedMeanwhile).inputs, { statement: 'income', compareYears: false });

  const closedMeanwhile = play(asked, { type: 'close' }, request);
  assert.deepEqual(selectOffer(closedMeanwhile), statement('cash'));
  assert.equal(selectWidgetPane(closedMeanwhile).closed, true);

  const pinnedMeanwhile = play(asked, { type: 'pin' }, request);
  assert.equal(selectOffer(pinnedMeanwhile), null, 'pinning is not a change to the Widget');
  assert.deepEqual(selectWidgetPane(pinnedMeanwhile).inputs, { statement: 'cash', compareYears: false });
});

test('a newer offer replaces the one before it and is answered against its own turn', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'balance', compareYears: true } });
  const offered = play(edited, lesson1(edited, 'turn-1', statement('cash')), lesson1(edited, 'turn-2', statement('income')));
  assert.deepEqual(selectOffer(offered), statement('income'));
  assert.deepEqual(selectEvidence(play(offered, { type: 'declineOffer' })), [{ turnId: 'turn-2', outcome: 'declined' }]);
  assert.deepEqual(selectEvidence(play(offered, { type: 'acceptOffer' })), [{ turnId: 'turn-2', outcome: 'accepted' }]);
});

test('an offer stays open when a later request is invalid or ignored', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const edited = play(opening, { type: 'edit', inputs: { statement: 'income', compareYears: false } });
  const offered = play(edited, lesson1(edited, 'turn-1', statement('cash'), 'Show me cash'));

  const thenInvalid = play(offered, lesson1(offered, 'turn-2', { kind: 'unknown' }, 'And now?'));
  assert.deepEqual(selectFeedback(thenInvalid, { sending: true }), {
    answering: 'Tutor is answering. Keep exploring your confirmed Widget.',
    failure: couldNotLoad,
    retryQuestion: 'And now?',
    offer: 'The Tutor suggests cash. Keep your current work or open the suggestion.',
  });
  assert.deepEqual(selectEvidence(play(thenInvalid, { type: 'acceptOffer' })), [{ turnId: 'turn-1', outcome: 'accepted' }]);

  const thenIgnored = play(offered, lesson1(offered, 'turn-2', inventory('2026')));
  assert.equal(selectRequestOutcome(thenIgnored), 'ignored');
  assert.deepEqual(selectOffer(thenIgnored), statement('cash'));
});

test('once the Tutor has made a request, a later render failure offers its question again until it is answered', () => {
  const opening = play(initialWorkbenchState(TUTOR_LESSON_ID), rendered);
  const afterRequest = [
    play(opening, lesson1(opening, 'turn-1', statement('cash'), 'Show me cash'), rendered),
    play(opening, lesson1(opening, 'turn-1', inventory('2025'), 'Show me cash')),
    play(opening, { type: 'close' }, { type: 'reopen' }, lesson1(opening, 'turn-1', statement('cash'), 'Show me cash'), { type: 'declineOffer' }),
  ];
  for (const state of afterRequest) {
    const failed = play(state, renderFailed);
    assert.deepEqual(selectFeedback(failed, { sending: false }), { answering: null, failure: couldNotLoad, retryQuestion: 'Show me cash', offer: null });
    assert.equal(play(failed, rendered), failed, 'a later render does not clear a failure the learner can still retry');
  }
});
