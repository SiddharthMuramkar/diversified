// Which Widget pane change gets which transition: a pane that arrives grows out of
// the marker of the message that brought it, a pane that leaves folds back into a
// marker, and a pane whose Widget changes in place is replaced. Planned from two
// workbench states, so any event that adds or removes a pane gets its motion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectPanes,
  selectQuestionContext,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { motionView, planPaneMotion } from '../lib/pilot/pane-motion';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};
function reply(asked: WorkbenchState, turnId: string, workspaceRequest: unknown): WorkbenchEvent {
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
/** The motion for one event applied to `state`, and the state it leads to. */
function step(state: WorkbenchState, event: WorkbenchEvent) {
  const next = play(state, event);
  return { next, motion: planPaneMotion(motionView(state), motionView(next)) };
}
const opened = () => renderAll(initialWorkbenchState(PILOT_LESSON1));

test('a pane the Tutor opens grows out of that message\'s marker, and the other pane stays', () => {
  const one = opened();
  const { next, motion } = step(one, reply(one, 'turn-1', { action: 'open', selection: statement('cash') }));
  assert.deepEqual(motion, {
    timing: 'open',
    entering: [{ key: keyAt(next, 'bottom'), from: 'turn-1' }],
    replaced: [],
    leaving: [],
    staying: [keyAt(one, 'top')],
    inPlace: false,
  });
});

/** Lesson 1 with the Tutor's cash flow statement open below the Balance sheet (turn-1). */
const twoPanes = () => {
  const one = opened();
  return renderAll(play(one, reply(one, 'turn-1', { action: 'open', selection: statement('cash') })));
};

test('a Widget the Tutor replaces in place grows out of the replacing message\'s marker', () => {
  const two = twoPanes();
  const { motion } = step(two, reply(two, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('income') }));
  assert.deepEqual(motion, { timing: 'open', entering: [], replaced: [{ key: keyAt(two, 'bottom'), from: 'turn-2' }], leaving: [], staying: [keyAt(two, 'top'), keyAt(two, 'bottom')], inPlace: false });
});

test('a pane the Tutor folds away folds into the "Folded away" marker, with the close timing', () => {
  const two = twoPanes();
  const { motion } = step(two, reply(two, 'turn-2', { action: 'fold-away', pane: 'bottom' }));
  assert.deepEqual(motion, { timing: 'close', entering: [], replaced: [], leaving: [{ key: keyAt(two, 'bottom'), into: 'turn-2' }], staying: [keyAt(two, 'top')], inPlace: false });
});

test('a pane the learner closes folds back into the marker that led to it, or into nothing', () => {
  const two = twoPanes();
  const bottom = step(two, { type: 'close', pane: keyAt(two, 'bottom') }).motion;
  assert.deepEqual(bottom?.leaving, [{ key: keyAt(two, 'bottom'), into: 'turn-1' }], 'the Tutor opened it');
  const top = step(two, { type: 'close', pane: keyAt(two, 'top') }).motion;
  assert.deepEqual(top, { timing: 'close', entering: [], replaced: [], leaving: [{ key: keyAt(two, 'top'), into: null }], staying: [keyAt(two, 'bottom')], inPlace: false }, 'the Lesson opened it; the bottom pane stays and moves up');
});

test('"Close it" folds the pane into the marker of the message that asked', () => {
  const two = twoPanes();
  const changed = play(two, { type: 'edit', pane: keyAt(two, 'bottom'), inputs: { statement: 'income', compareYears: false } } as WorkbenchEvent);
  const asked = play(changed, reply(changed, 'turn-2', { action: 'fold-away', pane: 'bottom' }));
  assert.deepEqual(step(asked, { type: 'closeIt', turnId: 'turn-2' }).motion?.leaving, [{ key: keyAt(two, 'bottom'), into: 'turn-2' }]);
});

test('a pane that arrives without a new marker enters on its own', () => {
  const one = opened();
  const pinned = step(one, { type: 'pin', pane: keyAt(one, 'top') });
  assert.deepEqual(pinned.motion?.entering, [{ key: keyAt(pinned.next, 'bottom'), from: null }], 'the learner pinned the top pane');

  const two = twoPanes();
  const closed = play(two, { type: 'close', pane: keyAt(two, 'bottom') }, { type: 'close', pane: keyAt(two, 'top') });
  const reopened = step(closed, { type: 'reopen' });
  assert.deepEqual(reopened.motion?.entering, [{ key: keyAt(reopened.next, 'top'), from: null }], 'an old marker does not lend its place to "Reopen Widget"');
});

test('a Widget that changes in place with no new marker swaps in place; anything else moves', () => {
  const two = twoPanes();
  const bottom = keyAt(two, 'bottom');
  const changed = play(two, { type: 'edit', pane: bottom, inputs: { statement: 'cash', compareYears: true } } as WorkbenchEvent);
  const offered = play(changed, reply(changed, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('income') }));
  const accepted = step(offered, { type: 'acceptOffer' }).motion;
  assert.deepEqual(accepted, { timing: 'open', entering: [], replaced: [{ key: bottom, from: null }], leaving: [], staying: [keyAt(two, 'top'), bottom], inPlace: true }, 'the learner accepted the offer in the pane');
  assert.equal(step(two, { type: 'pin', pane: keyAt(two, 'top') }).motion?.inPlace, true, 'a Pinned view shown over the untouched Widget below');

  assert.equal(step(two, reply(two, 'turn-3', { action: 'replace', pane: 'bottom', selection: statement('income') })).motion?.inPlace, false, 'the Tutor\'s replace grows out of its marker');
  assert.equal(step(two, { type: 'close', pane: bottom }).motion?.inPlace, false);
  const one = opened();
  assert.equal(step(one, { type: 'pin', pane: keyAt(one, 'top') }).motion?.inPlace, false, 'a pane that arrives');
});

test('changes that add, remove or replace no pane have no motion', () => {
  const two = twoPanes();
  const bottom = keyAt(two, 'bottom');
  const edited = { type: 'edit', pane: bottom, inputs: { statement: 'income', compareYears: false } } as WorkbenchEvent;
  assert.equal(step(two, edited).motion, null, 'an edit');
  assert.equal(step(two, { type: 'rendered', pane: bottom }).motion, null, 'a render');
  const changed = play(two, edited);
  assert.equal(step(changed, reply(changed, 'turn-2', { action: 'fold-away', pane: 'bottom' })).motion, null, 'a close question');
  const annotate = { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } };
  assert.equal(step(two, reply(two, 'turn-3', annotate)).motion, null, 'an annotation');
});
