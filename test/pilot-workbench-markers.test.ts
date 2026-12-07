// Each Tutor message that changed the Widget panes, or asked about one, carries a
// small marker naming what happened. Driven through the workbench state module's
// events and read through its selectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectMarker,
  selectPanes,
  selectQuestionContext,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });
const open = (selection: unknown, pane?: string) => ({ action: 'open', selection, ...(pane ? { pane } : {}) });

function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}
const renderAll = (state: WorkbenchState) => play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
const keyAt = (state: WorkbenchState, position: 'top' | 'bottom') => {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
};

/** The Tutor's reply to a question asked while `asked` was on screen. */
function reply(asked: WorkbenchState, turnId: string, workspaceRequest: unknown): WorkbenchEvent {
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
/** The Tutor replies to a question asked on `state`, and every pane renders. */
const tutor = (state: WorkbenchState, turnId: string, workspaceRequest: unknown) => renderAll(play(state, reply(state, turnId, workspaceRequest)));
const opened = () => renderAll(initialWorkbenchState(PILOT_LESSON1));

test('a Tutor message that opens a pane below carries "Opened below", which leads to that pane', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  assert.deepEqual(selectMarker(two, 'turn-1'), {
    turnId: 'turn-1',
    kind: 'opened',
    text: 'Opened below',
    paneKey: bottom,
    pane: { key: bottom, at: 'bottom' },
    undo: null,
  });
});

test('a replacing message carries "Replaced above", "Replaced below" or "Replaced"; the earlier marker no longer leads to that pane', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  const below = tutor(two, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('income') });
  assert.deepEqual(selectMarker(below, 'turn-2'), {
    turnId: 'turn-2', kind: 'replaced', text: 'Replaced below', paneKey: bottom, pane: { key: bottom, at: 'bottom' },
    undo: { status: 'available', text: 'Undo', detail: 'Brings back the Widget this reply replaced in the bottom pane, as you had it.' },
  });
  assert.deepEqual(selectMarker(below, 'turn-1'), { turnId: 'turn-1', kind: 'opened', text: 'Opened below', paneKey: bottom, pane: null, undo: null }, 'the pane now shows another Widget');

  const above = tutor(two, 'turn-3', { action: 'replace', pane: 'top', selection: statement('income') });
  assert.equal(selectMarker(above, 'turn-3')?.text, 'Replaced above');
  assert.deepEqual(selectMarker(above, 'turn-3')?.pane, { key: keyAt(two, 'top'), at: 'top' });

  const one = tutor(opened(), 'turn-4', { action: 'replace', pane: 'top', selection: statement('income') });
  assert.equal(selectMarker(one, 'turn-4')?.text, 'Replaced');
});

test('a message that folds a pane away carries "Folded away", naming the pane that went', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  const folded = tutor(two, 'turn-2', { action: 'fold-away', pane: 'bottom' });
  assert.deepEqual(selectMarker(folded, 'turn-2'), {
    turnId: 'turn-2', kind: 'folded', text: 'Folded away', paneKey: bottom, pane: null,
    undo: { status: 'available', text: 'Undo', detail: 'Brings back the bottom Widget pane this reply folded away, as you had it.' },
  });
  assert.equal(selectMarker(folded, 'turn-1')?.pane, null, 'the pane it opened has gone');
});

test('a message that asks before closing carries "Asked before closing" and leads to that pane until it closes', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  const changed = play(two, { type: 'edit', pane: bottom, inputs: { statement: 'income', compareYears: false } } as WorkbenchEvent);
  const asked = tutor(changed, 'turn-2', { action: 'fold-away', pane: 'bottom' });
  assert.deepEqual(selectMarker(asked, 'turn-2'), { turnId: 'turn-2', kind: 'asked', text: 'Asked before closing', paneKey: bottom, pane: { key: bottom, at: 'bottom' }, undo: null });
  assert.deepEqual(selectMarker(asked, 'turn-1')?.pane, { key: bottom, at: 'bottom' }, 'the message that opened it still leads there');
  assert.deepEqual(selectMarker(play(asked, { type: 'keepIt', turnId: 'turn-2' }), 'turn-2')?.pane, { key: bottom, at: 'bottom' });
  assert.equal(selectMarker(play(asked, { type: 'closeIt', turnId: 'turn-2' }), 'turn-2')?.pane, null);
});

test('a message whose change arrives as an offer carries "Offered"; once accepted it leads to the pane that shows it', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  const changed = play(two, { type: 'edit', pane: bottom, inputs: { statement: 'cash', compareYears: true } } as WorkbenchEvent);
  const offered = tutor(changed, 'turn-2', { action: 'replace', pane: 'bottom', selection: statement('income') });
  assert.deepEqual(selectMarker(offered, 'turn-2'), { turnId: 'turn-2', kind: 'offered', text: 'Offered below', paneKey: bottom, pane: { key: bottom, at: 'bottom' }, undo: null });
  const accepted = renderAll(play(offered, { type: 'acceptOffer' }));
  assert.deepEqual(selectMarker(accepted, 'turn-2')?.pane, { key: bottom, at: 'bottom' });
  assert.equal(selectMarker(accepted, 'turn-1')?.pane, null, 'the bottom pane shows the offered Widget now');

  // The learner closed the cash flow statement, so the Tutor's open is offered for a new pane below.
  const closed = play(two, { type: 'close', pane: bottom });
  const offeredNew = tutor(closed, 'turn-3', open(statement('cash')));
  assert.deepEqual(selectMarker(offeredNew, 'turn-3'), { turnId: 'turn-3', kind: 'offered', text: 'Offered below', paneKey: null, pane: null, undo: null });
  const acceptedNew = renderAll(play(offeredNew, { type: 'acceptOffer' }));
  const reopened = keyAt(acceptedNew, 'bottom');
  assert.deepEqual(selectMarker(acceptedNew, 'turn-3'), { turnId: 'turn-3', kind: 'offered', text: 'Offered below', paneKey: reopened, pane: { key: reopened, at: 'bottom' }, undo: null });
});

test('a suggestion to pin and an annotation carry "Suggested a pin" and "Marked a figure"', () => {
  const one = opened();
  const top = keyAt(one, 'top');
  const suggested = tutor(one, 'turn-1', { action: 'suggest-pin', pane: 'top' });
  assert.deepEqual(selectMarker(suggested, 'turn-1'), { turnId: 'turn-1', kind: 'suggested', text: 'Suggested a pin', paneKey: top, pane: { key: top, at: 'top' }, undo: null });
  const annotated = tutor(one, 'turn-2', { action: 'annotate', pane: 'top', target: { statement: 'balance', line: 'inventory', year: '2026' } });
  assert.deepEqual(selectMarker(annotated, 'turn-2'), { turnId: 'turn-2', kind: 'annotated', text: 'Marked a figure', paneKey: top, pane: { key: top, at: 'top' }, undo: null });
});

test('a message that changed nothing carries no marker', () => {
  const one = opened();
  assert.equal(selectMarker(tutor(one, 'turn-1', open(statement('balance'), 'top')), 'turn-1'), null, 'the Widget was already showing');
  assert.equal(selectMarker(tutor(one, 'turn-2', { action: 'fold-away', pane: 'top' }), 'turn-2'), null, 'the only pane is not folded away');
  assert.equal(selectMarker(tutor(one, 'turn-3', { action: 'replace', pane: 'bottom', selection: statement('cash') }), 'turn-3'), null, 'an invalid request');
  assert.equal(selectMarker(one, undefined), null, 'a reply without a turn ID');
});

test('a Tutor pane that fails to render leaves its message without a marker', () => {
  const one = opened();
  const staged = play(one, reply(one, 'turn-1', open(statement('cash'))));
  assert.equal(selectMarker(staged, 'turn-1')?.text, 'Opened below');
  const failed = play(staged, { type: 'renderFailed', pane: keyAt(staged, 'bottom') });
  assert.equal(selectMarker(failed, 'turn-1'), null);
});

test('when the top pane goes, a marker on the bottom pane leads to it where it moved up', () => {
  const two = tutor(opened(), 'turn-1', open(statement('cash')));
  const bottom = keyAt(two, 'bottom');
  const closedTop = play(two, { type: 'close', pane: keyAt(two, 'top') });
  assert.deepEqual(selectMarker(closedTop, 'turn-1')?.pane, { key: bottom, at: 'top' });
});
