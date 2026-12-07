import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TUTOR_HANDOFF_TTL_MS,
  awaitSignIn,
  initialTutorState,
  restoreTutorHandoff,
  retryPending,
  submitQuestion,
  tutorRequestBody,
  turnFailed,
  turnSucceeded,
  tutorHandoff,
  tutorHandoffKey,
} from '../lib/tutor/client-state';
import { applyWorkbenchEvent, initialWorkbenchState, selectPanes, selectQuestionContext } from '../lib/pilot/workbench-state';
import { PILOT_LESSON1, PILOT_LESSON2 } from '../lib/pilot/lesson-data';

const TURN = {
  question: 'What stock did Trent hold on 31 March?',
  answer: 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.',
  citations: [{ passageId: 'trent-inventories-2026', filingUrl: 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213', label: 'Balance sheet · PDF p. 213', period: 'As at 31 March 2026', scope: 'consolidated' as const, units: '₹ crore' }],
};

test('a failed turn preserves the pending message and prior confirmed conversation', () => {
  let state = initialTutorState();
  state = submitQuestion(state, TURN.question).state;
  state = turnSucceeded(state, TURN);
  state = submitQuestion(state, 'And in 2025?').state;
  const failed = turnFailed(state, 'The Tutor is unavailable. Your message is kept — retry when ready.');
  assert.equal(failed.pending?.question, 'And in 2025?');
  assert.equal(failed.confirmed.length, 1);
  assert.equal(failed.confirmed[0].answer, TURN.answer);
  assert.match(failed.notice ?? '', /kept/);
});

test('retry resends the same pending message; success clears it', () => {
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnFailed(state, 'Provider failed.');
  const retry = retryPending(state);
  assert.equal(retry.requestToSend?.question, TURN.question);
  const done = turnSucceeded(retry.state, TURN);
  assert.equal(done.pending, null);
  assert.equal(done.confirmed.length, 1);
});

test('a fresh conversation starts empty: reload restores assessment, not chat', () => {
  const state = initialTutorState();
  assert.deepEqual(state.confirmed, []);
  assert.equal(state.pending, null);
});

test('a follow-up includes only confirmed questions and answers as context', () => {
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnSucceeded(state, TURN);

  const submission = submitQuestion(state, 'Why is inventory on one date?');
  assert.deepEqual(submission.requestToSend.history, [{ question: TURN.question, answer: TURN.answer }]);
});

test('history sends at most the four most recent confirmed turns with bounded text', () => {
  let state = initialTutorState();
  for (const question of ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']) {
    state = submitQuestion(state, question).state;
    state = turnSucceeded(state, { question, answer: 'a'.repeat(5000), citations: [] });
  }
  const submission = submitQuestion(state, 'Follow-up');
  assert.deepEqual(submission.requestToSend.history.map(({ question }) => question), ['Third', 'Fourth', 'Fifth', 'Sixth']);
  assert.ok(submission.requestToSend.history.every(({ answer }) => answer.length <= 4000));
  assert.equal(submission.state.confirmed.length, 6);
});

test('retry uses the exact pane summary captured for the pending question despite later Widget changes', () => {
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnSucceeded(state, TURN);

  const opening = initialWorkbenchState(PILOT_LESSON1);
  const context = selectQuestionContext(opening);
  const submitted = submitQuestion(state, 'Why is this number on one date?', context);
  const key = selectPanes(opening)[0].key;
  const edited = applyWorkbenchEvent(opening, { type: 'edit', pane: key, inputs: { statement: 'cash', compareYears: true } });
  assert.notDeepEqual(selectQuestionContext(edited).paneSummary, context.paneSummary);

  const retry = retryPending(turnFailed(submitted.state, 'Provider failed.'));
  assert.equal(retry.requestToSend, submitted.state.pending);
  assert.deepEqual(retry.requestToSend, {
    question: 'Why is this number on one date?',
    history: [{ question: TURN.question, answer: TURN.answer }],
    paneSummary: context.paneSummary,
    askedAt: context.askedAt,
  });
  assert.deepEqual(retry.requestToSend?.paneSummary.panes[0].inputs, { statement: 'balance', compareYears: false });
});

test('the posted body carries the pane summary but never the browser-only mark', () => {
  const context = selectQuestionContext(initialWorkbenchState(PILOT_LESSON2));
  const { requestToSend } = submitQuestion(initialTutorState(), 'What if the customer pays first?', context);
  assert.deepEqual(tutorRequestBody('when-a-sale-counts', requestToSend), {
    lessonId: 'when-a-sale-counts',
    question: 'What if the customer pays first?',
    history: [],
    paneSummary: context.paneSummary,
  });
  const plain = submitQuestion(initialTutorState(), 'Why?').requestToSend;
  assert.deepEqual(tutorRequestBody('company-accounts', plain), { lessonId: 'company-accounts', question: 'Why?', history: [] });
});

test('a signed-out question waits for sign-in and then sends unchanged', () => {
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnSucceeded(state, TURN);
  const { requestToSend } = submitQuestion(state, 'And in 2025?');
  const waiting = awaitSignIn(state, requestToSend);
  assert.equal(waiting.awaitingSignIn, true);
  assert.equal(waiting.sending, false);
  assert.equal(waiting.pending, requestToSend);

  const retry = retryPending(waiting);
  assert.equal(retry.requestToSend, requestToSend);
  assert.equal(retry.state.awaitingSignIn, false);
  assert.equal(retry.state.sending, true);
});

test('a refused send (401) keeps the pending question and waits for sign-in', () => {
  const sent = submitQuestion(initialTutorState(), TURN.question).state;
  const waiting = awaitSignIn(sent);
  assert.equal(waiting.pending?.question, TURN.question);
  assert.equal(waiting.awaitingSignIn, true);
  assert.equal(turnFailed(waiting, 'Provider failed.').awaitingSignIn, false);
});

test('a signed-out question keeps the panes it was asked about when it sends on the same page', () => {
  const opening = initialWorkbenchState(PILOT_LESSON1);
  const asked = selectQuestionContext(opening);
  const { state, requestToSend } = submitQuestion(initialTutorState(), 'Why is cash different?', asked);
  const waiting = awaitSignIn(state, requestToSend);
  const key = selectPanes(opening)[0].key;
  const now = selectQuestionContext(applyWorkbenchEvent(opening, { type: 'edit', pane: key, inputs: { statement: 'cash', compareYears: true } }));

  const retry = retryPending(waiting, now);
  assert.equal(retry.requestToSend, requestToSend);
  assert.equal(retry.requestToSend?.paneSummary, asked.paneSummary);
  assert.equal(retry.requestToSend?.askedAt, asked.askedAt);
});

test('a sign-in redirect hands over the conversation, pending question and draft once', () => {
  const now = Date.parse('2026-12-07T10:00:00Z');
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnSucceeded(state, TURN);
  const asked = selectQuestionContext(initialWorkbenchState(PILOT_LESSON1));
  const { requestToSend } = submitQuestion(state, 'Why is cash different?', asked);
  state = awaitSignIn(state, requestToSend);

  const raw = tutorHandoff(state, 'Draft follow-up', now);
  assert.ok(raw);
  const restored = restoreTutorHandoff(raw, now + 60_000);
  // The panes start afresh with the page: their summary and mark stay behind.
  assert.deepEqual(restored?.state, { ...state, pending: { question: requestToSend.question, history: requestToSend.history } });
  assert.equal(restored?.draft, 'Draft follow-up');
  assert.equal(restored?.state.sending, false, 'nothing sends itself after a page load');
  assert.equal(tutorHandoffKey('company-accounts'), 'dv-tutor-handoff:company-accounts');
});

test('a question handed across a redirect sends with the panes on screen and retries with them', () => {
  const now = Date.parse('2026-12-07T10:00:00Z');
  const asked = selectQuestionContext(initialWorkbenchState(PILOT_LESSON1));
  const { state, requestToSend } = submitQuestion(initialTutorState(), 'Why is cash different?', asked);
  const restored = restoreTutorHandoff(tutorHandoff(awaitSignIn(state, requestToSend), '', now), now)!;
  assert.equal(restored.state.awaitingSignIn, true);

  const reloaded = initialWorkbenchState(PILOT_LESSON1);
  const shown = selectQuestionContext(reloaded);
  const sent = retryPending(restored.state, shown);
  assert.deepEqual(sent.requestToSend, {
    question: 'Why is cash different?',
    history: [],
    paneSummary: shown.paneSummary,
    askedAt: shown.askedAt,
  });
  assert.equal(sent.state.pending, sent.requestToSend);

  const key = selectPanes(reloaded)[0].key;
  const later = selectQuestionContext(applyWorkbenchEvent(reloaded, { type: 'edit', pane: key, inputs: { statement: 'cash', compareYears: true } }));
  assert.equal(retryPending(turnFailed(sent.state, 'Provider failed.'), later).requestToSend, sent.requestToSend);
});

test('an empty conversation is not handed over', () => {
  assert.equal(tutorHandoff(initialTutorState(), '   ', 0), null);
});

test('a stale, future, malformed or tampered handoff is ignored', () => {
  const now = Date.parse('2026-12-07T10:00:00Z');
  const raw = tutorHandoff(turnSucceeded(submitQuestion(initialTutorState(), TURN.question).state, TURN), '', now)!;
  assert.ok(restoreTutorHandoff(raw, now));
  assert.equal(restoreTutorHandoff(raw, now + TUTOR_HANDOFF_TTL_MS + 1), null);
  assert.equal(restoreTutorHandoff(raw, now - 1), null);
  assert.equal(restoreTutorHandoff('{', now), null);
  assert.equal(restoreTutorHandoff(null, now), null);
  const tampered = JSON.parse(raw);
  tampered.confirmed[0].citations[0].filingUrl = 'javascript:alert(1)';
  assert.equal(restoreTutorHandoff(JSON.stringify(tampered), now), null);
  const oversized = JSON.parse(raw);
  oversized.draft = 'x'.repeat(5000);
  assert.equal(restoreTutorHandoff(JSON.stringify(oversized), now), null);
});
