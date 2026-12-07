// Lesson 1 Composed Widget requests: what the Tutor may ask for, checked
// through the Lesson-scoped selection schema the server and the browser share.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSelection } from '../lib/pilot/widget-selection';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectEvidence,
  selectFeedback,
  selectPanes,
  selectQuestionContext,
  selectRequestOutcome,
  tutorRequestEvent,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../lib/pilot/workbench-state';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../lib/tutor/corpus';

/** The Tutor's Lesson 1 reply to a question asked while `asked` was on screen: a selection for the top pane, or an annotation target. */
function reply(asked: WorkbenchState, turnId: string, request: Record<string, unknown>): WorkbenchEvent {
  const { kind, ...target } = request;
  const workspaceRequest = kind === 'annotation' ? { action: 'annotate', pane: 'top', target } : { action: 'replace', pane: 'top', selection: request };
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest, evidence: { turnId } }, { question: 'Why?', ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
const play = (state: WorkbenchState, ...events: WorkbenchEvent[]) => events.reduce(applyWorkbenchEvent, state);
/** The top pane, which these tests change. */
const top = (state: WorkbenchState) => selectPanes(state)[0];
const rendered = (state: WorkbenchState): WorkbenchEvent => ({ type: 'rendered', pane: top(state).key });
const opening = () => { const state = initialWorkbenchState(PILOT_LESSON1); return play(state, rendered(state)); };

const composed = (blocks: unknown[], extra: Record<string, unknown> = {}) => ({
  kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', ...extra, blocks,
});
const statementLines = { kind: 'statement-lines', statement: 'balance', lines: ['inventory', 'cash-and-equivalents'], years: ['2026'] };
const yearCompare = { kind: 'year-compare', statement: 'cash', lines: ['opening-cash', 'closing-cash'] };
const balanceCheck = { kind: 'balance-check' };
const cashWalk = { kind: 'cash-walk' };

test('the Tutor can request each of the four Lesson 1 blocks, alone or grouped', () => {
  for (const request of [
    composed([statementLines]),
    composed([balanceCheck], { year: '2026' }),
    composed([cashWalk], { year: '2025' }),
    composed([yearCompare]),
    composed([balanceCheck, { kind: 'group', children: [cashWalk, yearCompare] }, statementLines], { year: '2026' }),
  ]) {
    const parsed = parseSelection(TUTOR_LESSON_ID, request);
    assert.deepEqual(parsed, request, JSON.stringify(request));
  }
  assert.equal(parseSelection(TUTOR_LESSON2_ID, composed([statementLines])), null, 'Lesson 2 never accepts Lesson 1 blocks');
});

test('unknown blocks, lines and years, and anything past the limits, are an invalid request', () => {
  const invalid: [string, unknown][] = [
    ['unknown block', composed([{ kind: 'profit-bridge' }])],
    ['unknown line', composed([{ ...statementLines, lines: ['inventory', 'borrowings'] }])],
    ['line from another statement', composed([{ ...statementLines, lines: ['inventory', 'revenue'] }])],
    ['unknown year in a block', composed([{ ...statementLines, years: ['2024'] }])],
    ['unknown Widget year', composed([balanceCheck], { year: '2027' })],
    ['a number from the model', composed([{ ...balanceCheck, value: 1172858 }], { year: '2026' })],
    ['an unknown field on the request', composed([statementLines], { title: 'Cash' })],
    ['another Widget', { ...composed([statementLines]), widgetId: 'trent-sale-cutoff-order' }],
    ['another scenario', { ...composed([statementLines]), scenarioId: 'trent-fy25-fy24' }],
    ['no blocks', composed([])],
    ['eight leaves', composed([
      statementLines, yearCompare, balanceCheck, cashWalk,
      { kind: 'group', children: [{ ...yearCompare, statement: 'income', lines: ['revenue'] }, { ...yearCompare, statement: 'balance', lines: ['inventory'] }, { ...statementLines, years: ['2025'] }, { ...statementLines, years: ['2025', '2026'] }] },
    ], { year: '2026' })],
    ['eight lines in one block', composed([{ kind: 'year-compare', statement: 'cash', lines: ['operating-cash', 'investing-cash', 'financing-cash', 'fx-effect', 'net-change', 'acquisition-cash', 'opening-cash', 'closing-cash'] }])],
    ['a repeated line', composed([{ ...yearCompare, lines: ['opening-cash', 'opening-cash'] }])],
    ['a repeated year', composed([{ ...statementLines, years: ['2026', '2026'] }])],
    ['the same block twice', composed([balanceCheck, { kind: 'group', children: [balanceCheck] }], { year: '2026' })],
    ['the same lines in another order', composed([yearCompare, { ...yearCompare, lines: ['closing-cash', 'opening-cash'] }])],
    ['a group inside a group', composed([{ kind: 'group', children: [{ kind: 'group', children: [statementLines] }] }])],
    ['an empty group', composed([{ kind: 'group', children: [] }])],
    ['a balance check with no year', composed([balanceCheck])],
    ['a cash walk with no year', composed([cashWalk])],
    ['a year nothing shows', composed([statementLines], { year: '2026' })],
    ['a line with no value in the years shown', composed([{ kind: 'statement-lines', statement: 'cash', lines: ['acquisition-cash'], years: ['2026'] }])],
  ];
  for (const [reason, request] of invalid) assert.equal(parseSelection(TUTOR_LESSON_ID, request), null, reason);
  assert.ok(parseSelection(TUTOR_LESSON_ID, composed([
    statementLines, yearCompare, balanceCheck, cashWalk,
    { kind: 'group', children: [{ ...yearCompare, statement: 'income', lines: ['revenue'] }, { ...yearCompare, statement: 'balance', lines: ['inventory'] }, { ...statementLines, years: ['2025'] }] },
  ], { year: '2026' })), 'seven leaves are allowed');
});

test('a composition replaces the untouched Widget, opens on its year, and a year switch counts as a change', () => {
  const walk = composed([balanceCheck, cashWalk], { year: '2025' });
  let state = opening();
  state = play(state, reply(state, 'turn-1', walk));
  state = play(state, rendered(state));
  assert.deepEqual(top(state).selection, walk);
  assert.deepEqual(top(state).inputs, { year: '2025' });
  assert.deepEqual(selectEvidence(state), [{ turnId: 'turn-1', action: 'replace', pane: 'top', request: { action: 'replace', pane: 'top', selection: walk }, outcome: 'displayed' }]);
  assert.deepEqual(selectQuestionContext(state).paneSummary.panes, [
    { pane: 'top', view: 'live', selection: walk, inputs: { year: '2025' }, changed: false, annotation: null },
  ], 'the pane summary tells the Tutor which composition shows and its year');

  state = applyWorkbenchEvent(state, { type: 'edit', pane: top(state).key, inputs: { year: '2026' } });
  assert.deepEqual(top(state).inputs, { year: '2026' });
  assert.deepEqual(selectEvidence(state), [{ turnId: 'turn-1', pane: 'top', outcome: 'interaction' }]);

  const compare = composed([yearCompare]);
  state = applyWorkbenchEvent(state, reply(state, 'turn-2', compare));
  assert.equal(selectRequestOutcome(state), 'offered', 'the learner changed the year, so the next composition waits');
  assert.deepEqual(top(state).inputs, { year: '2026' });
  assert.equal(
    selectFeedback(state, { sending: false }).offer?.text,
    'The Tutor suggests a Composed Widget of cash flow year compare. Keep your current work or open the suggestion.',
  );
  state = play(state, { type: 'acceptOffer' });
  state = play(state, rendered(state));
  assert.deepEqual(top(state).selection, compare);
  assert.deepEqual(top(state).inputs, { year: null }, 'a composition with no balance check or cash walk has no year to switch');
});

test('a Prepared Widget request replaces an untouched composition, and annotations never land on one', () => {
  const check = composed([balanceCheck], { year: '2026' });
  let state = opening();
  state = play(state, reply(state, 'turn-1', check));
  state = play(state, rendered(state));
  const annotation = { kind: 'annotation', statement: 'balance', line: 'total-assets', year: '2026' };
  state = applyWorkbenchEvent(state, reply(state, 'turn-2', annotation));
  assert.equal(selectRequestOutcome(state), 'ignored');

  const cash = { kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset: 'cash' };
  state = play(state, reply(state, 'turn-3', cash));
  state = play(state, rendered(state));
  assert.deepEqual(top(state).selection, cash);
  assert.deepEqual(top(state).inputs, { statement: 'cash', compareYears: false });
  assert.deepEqual(selectQuestionContext(state).paneSummary.panes[0].inputs, { statement: 'cash', compareYears: false });
});

test('the same composition again leaves the pane alone, and the render key changes with the composition', () => {
  const check = composed([balanceCheck], { year: '2026' });
  let state = opening();
  const prepared = top(state).renderKey;
  state = play(state, reply(state, 'turn-1', check));
  state = play(state, rendered(state));
  const first = top(state).renderKey;
  assert.notEqual(first, prepared);
  state = applyWorkbenchEvent(state, reply(state, 'turn-2', { ...check }));
  assert.equal(selectRequestOutcome(state), 'ignored');
  assert.equal(top(state).renderKey, first);
  state = play(state, rendered(state), reply(state, 'turn-3', composed([balanceCheck], { year: '2025' })));
  assert.notEqual(top(state).renderKey, first, 'another opening year is another composition');
});

test('a Lesson 1 Composed Widget can open in the bottom pane beside the Prepared statements Widget', () => {
  const walk = composed([cashWalk], { year: '2026' });
  let state = opening();
  const event = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest: { action: 'open', selection: walk }, evidence: { turnId: 'turn-1' } }, { question: 'Why did cash fall?', ...selectQuestionContext(state) });
  assert.ok(event);
  state = applyWorkbenchEvent(state, event);
  assert.deepEqual(selectPanes(state).map((pane) => [pane.position, pane.selection.kind, pane.inputs]), [
    ['top', 'prepared', { statement: 'balance', compareYears: false }],
    ['bottom', 'composed', { year: '2026' }],
  ]);
  assert.deepEqual(selectPanes(state)[1].resetInputs, { year: '2026' });
});
