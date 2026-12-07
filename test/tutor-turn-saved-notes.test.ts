// Saved notes and the Tutor, through whole Tutor turns with the model stubbed:
// the Tutor learns what a Pinned view shows, may suggest pinning, and never
// receives the Saved notes list.
import assert from 'node:assert/strict';
import test from 'node:test';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import { runTutorTurn, type GenerateRequest, type GenerateResult, type TutorTurnDeps } from '../lib/tutor/tutor-turn';
import { workspaceRequestInstructions } from '../lib/pilot/widget-contract';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import { savedNote } from '../lib/pilot/saved-notes';
import { applyWorkbenchEvent, initialWorkbenchState, selectPanes, selectQuestionContext } from '../lib/pilot/workbench-state';

const inventory = TUTOR_CORPUS.find((passage) => passage.id === 'trent-inventories-2026')!;
const advances = TUTOR_CORPUS.find((passage) => passage.id === 'trent-advances-2026')!;
const lesson1 = { lessonId: 'company-accounts', question: 'What inventory did Trent hold in 2026?' };
const lesson2 = { lessonId: 'when-a-sale-counts', question: 'What if the customer pays first?' };

/** A completed turn whose model reply carries `workspaceRequest`; records what the model was sent and what was logged. */
function turnDeps(lessonId: string, workspaceRequest?: unknown) {
  const sent: GenerateRequest[] = [];
  const logged: Record<string, unknown>[] = [];
  const calls: string[] = [];
  const passage = lessonId === 'when-a-sale-counts' ? advances : inventory;
  const deps: TutorTurnDeps = {
    getUserId: async () => { calls.push('auth'); return 'user_123'; },
    reserveQuota: async () => ({ allowed: true, release: async () => {} }),
    getActiveRevision: async () => TUTOR_CORPUS_REVISION,
    embedQuery: async () => new Array(EMBEDDING_DIMENSIONS).fill(0.01),
    retrieve: async () => [passage],
    generate: async (request): Promise<GenerateResult> => {
      calls.push('generate');
      sent.push(request);
      return {
        status: 'completed', id: 'resp_notes', model: 'gpt-6.2-sol',
        answer: lessonId === 'when-a-sale-counts'
          ? 'Trent’s consolidated income received in advance at 31 March 2026 was ₹6.69 crore. Delivery releases the advance into revenue.'
          : 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.',
        citedPassageIds: [passage.id],
        workspaceRequest,
      };
    },
    newTurnId: () => 'turn-notes-1',
    logEvidence: (entry) => { logged.push(entry as Record<string, unknown>); },
  };
  return { deps, sent, logged, calls };
}

const statement = (preset: 'balance' | 'income' | 'cash') => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset }) as const;
const sale = { kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset: 'delivery-31-mar-payment-2-apr' } as const;
const pane = (position: string, view: string, selection: unknown, inputs: unknown) => ({ pane: position, view, selection, inputs, changed: false, annotation: null });

test('the model sees what a Pinned view shows: its statement or scenario and its year or years', async () => {
  const statements = turnDeps('company-accounts');
  const result = await runTutorTurn(statements.deps, {
    ...lesson1,
    paneSummary: { panes: [pane('top', 'live', statement('balance'), { statement: 'cash', compareYears: false }), pane('bottom', 'pinned', statement('balance'), { statement: 'cash', compareYears: true })], closed: [] },
  });
  assert.equal(result.status, 'completed');
  const [top, bottom] = statements.sent[0].workspace?.panes ?? [];
  assert.deepEqual(bottom.pinnedView, { shows: 'Cash flow statement', years: ['FY 2024–25', 'FY 2025–26'] });
  assert.equal(top.pinnedView, undefined, 'a live Widget is described by its inputs alone');

  const sales = turnDeps('when-a-sale-counts');
  await runTutorTurn(sales.deps, {
    ...lesson2,
    paneSummary: { panes: [pane('top', 'live', sale, { scenarioId: 'delivery-2-apr-payment-30-mar' }), pane('bottom', 'pinned', sale, { scenarioId: 'delivery-31-mar-payment-30-mar' })], closed: [] },
  });
  assert.deepEqual(sales.sent[0].workspace?.panes[1].pinnedView, { shows: 'Hypothetical ₹100 order: 31 March delivery / 30 March payment', years: ['FY 2025–26'] });
});

test('the Saved notes list never reaches the model, and a summary that tries to carry notes is refused before paid work', async () => {
  const notes = [
    savedNote(statement('income'), { statement: 'income', compareYears: true }, 'Private line 4711'),
    savedNote(statement('cash'), { statement: 'cash', compareYears: false }, 'Private line 4712'),
  ];
  const opening = initialWorkbenchState(PILOT_LESSON1, notes);
  const pinned = applyWorkbenchEvent(opening, { type: 'pin', pane: selectPanes(opening)[0].key });
  const { paneSummary } = selectQuestionContext(pinned);

  const turn = turnDeps('company-accounts');
  const result = await runTutorTurn(turn.deps, { ...lesson1, paneSummary: JSON.parse(JSON.stringify(paneSummary)) });
  assert.equal(result.status, 'completed');
  assert.deepEqual(turn.sent[0].workspace, {
    panes: [
      { pane: 'top', view: 'live', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null },
      { pane: 'bottom', view: 'pinned', selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null, pinnedView: { shows: 'Balance sheet', years: ['31 March 2026'] } },
    ],
    closed: [],
  }, 'only what the panes show');
  const everything = JSON.stringify([turn.sent, turn.logged]);
  for (const line of ['4711', '4712']) assert.ok(!everything.includes(line), 'no learner line reaches the model or the logs');

  const smuggled = [
    { ...paneSummary, savedNotes: notes.map(({ selection, inputs, line }) => ({ selection, inputs, line })) },
    { ...paneSummary, panes: paneSummary.panes.map((entry) => ({ ...entry, line: 'Private line 4711' })) },
    { ...paneSummary, panes: paneSummary.panes.map((entry) => ({ ...entry, caption: notes[0].caption })) },
    { ...paneSummary, closed: notes.map((note) => ({ ...note.selection, line: note.line })) },
  ];
  for (const summary of smuggled) {
    const refused = turnDeps('company-accounts');
    const outcome = await runTutorTurn(refused.deps, { ...lesson1, paneSummary: JSON.parse(JSON.stringify(summary)) });
    assert.equal(outcome.status, 'invalid_request');
    assert.deepEqual(refused.calls, [], 'refused before sign-in, search or the model');
    assert.ok(!JSON.stringify(refused.logged).includes('4711'));
  }
});

test('suggest-pin names an open pane and is recorded with it', async () => {
  const onePane = { panes: [pane('top', 'live', statement('balance'), { statement: 'balance', compareYears: false })], closed: [] };
  const twoPanes = { panes: [...onePane.panes, pane('bottom', 'pinned', statement('balance'), { statement: 'balance', compareYears: false })], closed: [] };
  const salePane = { panes: [pane('top', 'live', sale, { scenarioId: 'delivery-31-mar-payment-2-apr' })], closed: [] };
  const accepted: [typeof lesson1, unknown, unknown][] = [
    [lesson1, { action: 'suggest-pin', pane: 'top' }, onePane],
    [lesson1, { action: 'suggest-pin', pane: 'bottom' }, twoPanes],
    [lesson2, { action: 'suggest-pin', pane: 'top' }, salePane],
  ];
  for (const [input, request, paneSummary] of accepted) {
    const turn = turnDeps(input.lessonId, request);
    const result = await runTutorTurn(turn.deps, { ...input, paneSummary });
    assert.equal(result.status, 'completed');
    if (result.status !== 'completed') continue;
    assert.deepEqual(result.workspaceRequest, request);
    assert.equal(result.evidence.workspaceValidation, 'accepted');
    assert.deepEqual(turn.logged.at(-1)?.workspaceRequest, request, 'the evidence names the action and the pane');
  }

  const rejected: [typeof lesson1, unknown, unknown][] = [
    [lesson1, { action: 'suggest-pin', pane: 'bottom' }, onePane],
    [lesson1, { action: 'suggest-pin', pane: 'top' }, { panes: [], closed: [] }],
    [lesson1, { action: 'suggest-pin' }, onePane],
    [lesson1, { action: 'suggest-pin', pane: 'middle' }, onePane],
    [lesson1, { action: 'suggest-pin', pane: 'top', line: 'Pinned for you 987654321' }, onePane],
    [lesson1, { action: 'suggest-pin', pane: 'top', selection: statement('cash') }, onePane],
    [lesson1, { action: 'save-note', pane: 'top' }, onePane],
    [lesson1, { action: 'delete-note', pane: 'top' }, onePane],
    [lesson2, { action: 'suggest-pin', pane: 'bottom' }, salePane],
  ];
  for (const [input, request, paneSummary] of rejected) {
    const turn = turnDeps(input.lessonId, request);
    const result = await runTutorTurn(turn.deps, { ...input, paneSummary });
    assert.equal(result.status, 'completed', 'the teaching stands');
    if (result.status !== 'completed') continue;
    assert.equal(result.workspaceRequest, null, JSON.stringify(request));
    assert.equal(result.evidence.workspaceValidation, 'invalid');
    assert.ok(!JSON.stringify(turn.logged).includes('987654321'), 'the raw request is never logged');
  }
});

test('the Tutor is told it may suggest pinning and can never save or delete a note', () => {
  for (const saleLesson of [false, true]) {
    const text = workspaceRequestInstructions(saleLesson);
    assert.match(text, /\{"action":"suggest-pin","pane":"top" or "bottom"\}/);
    assert.match(text, /suggest-pin[^.]*Pin this view/);
    assert.match(text, /never save or delete a note/i);
  }
});
