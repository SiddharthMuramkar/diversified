import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initialTutorState,
  retryPending,
  submitQuestion,
  tutorRequestBody,
  turnFailed,
  turnSucceeded,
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
