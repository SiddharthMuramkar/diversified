import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initialTutorState,
  retryPending,
  submitQuestion,
  turnFailed,
  turnSucceeded,
} from '../lib/tutor/client-state';

const TURN = {
  question: 'What stock did Trent hold on 31 March?',
  answer: 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.',
  citations: [{ passageId: 'trent-inventories-2026', filingUrl: 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213', label: 'Balance sheet · PDF p. 213' }],
};

test('a failed turn preserves the pending message and prior confirmed conversation', () => {
  let state = initialTutorState();
  state = submitQuestion(state, TURN.question).state;
  state = turnSucceeded(state, TURN);
  state = submitQuestion(state, 'And in 2025?').state;
  const failed = turnFailed(state, 'The Tutor is unavailable. Your message is kept — retry when ready.');
  assert.equal(failed.pendingQuestion, 'And in 2025?');
  assert.equal(failed.confirmed.length, 1);
  assert.equal(failed.confirmed[0].answer, TURN.answer);
  assert.match(failed.notice ?? '', /kept/);
});

test('retry resends the same pending message; success clears it', () => {
  let state = submitQuestion(initialTutorState(), TURN.question).state;
  state = turnFailed(state, 'Provider failed.');
  const retry = retryPending(state);
  assert.equal(retry.questionToSend, TURN.question);
  const done = turnSucceeded(retry.state, TURN);
  assert.equal(done.pendingQuestion, null);
  assert.equal(done.confirmed.length, 1);
});

test('a fresh conversation starts empty: reload restores assessment, not chat', () => {
  const state = initialTutorState();
  assert.deepEqual(state.confirmed, []);
  assert.equal(state.pendingQuestion, null);
});
