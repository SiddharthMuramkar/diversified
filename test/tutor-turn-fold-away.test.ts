// The fold-away workspace request through a whole Tutor turn, with the model
// stubbed: what the Tutor is told, and what the server accepts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import { runTutorTurn, type GenerateResult, type TutorTurnDeps } from '../lib/tutor/tutor-turn';
import { workspaceRequestInstructions } from '../lib/pilot/widget-contract';

const INVENTORY_2026 = {
  id: 'trent-inventories-2026',
  revision: TUTOR_CORPUS_REVISION,
  lessonId: 'company-accounts',
  company: 'Trent',
  issuer: 'Trent Limited',
  filingUrl: 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213',
  filingLocator: 'Balance sheet · PDF p. 213',
  period: 'As at 31 March 2026',
  year: '2026',
  scope: 'consolidated' as const,
  units: '₹ crore',
  status: 'reported' as const,
  figureCentiCrore: 228901,
  text: 'Trent Limited held inventories of ₹2,289.01 crore at 31 March 2026.',
  permissions: { link: true, index: true, sendToProvider: true, display: true },
};
const ADVANCES = TUTOR_CORPUS.find((passage) => passage.id === 'trent-advances-2026')!;
const lesson1Answer = 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.';
const lesson2Answer = 'Trent’s consolidated income received in advance at 31 March 2026 was ₹6.69 crore. Delivery releases the advance into revenue.';

const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset });
const sale = { kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset: 'delivery-31-mar-payment-2-apr' };
const statementPane = (pane: string, view = 'live') => ({
  pane, view, selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, changed: false, annotation: null,
});
const salePane = (pane: string) => ({ pane, view: 'live', selection: sale, inputs: { scenarioId: sale.preset }, changed: false, annotation: null });
const summaryOf = (...panes: unknown[]) => ({ panes, closed: [] });

/** One completed turn whose stubbed model sends `workspaceRequest`, with the evidence it logged. */
async function turnWith(lessonId: string, workspaceRequest: unknown, paneSummary: unknown) {
  const lesson2 = lessonId === 'when-a-sale-counts';
  let logged: Record<string, unknown> | undefined;
  const deps: TutorTurnDeps = {
    getUserId: async () => 'user_123',
    reserveQuota: async () => ({ allowed: true, release: async () => {} }),
    getActiveRevision: async () => TUTOR_CORPUS_REVISION,
    embedQuery: async () => new Array(EMBEDDING_DIMENSIONS).fill(0.01),
    retrieve: async () => [lesson2 ? ADVANCES : INVENTORY_2026],
    generate: async (): Promise<GenerateResult> => ({
      status: 'completed', id: 'resp_fold', model: 'gpt-6.2-sol',
      answer: lesson2 ? lesson2Answer : lesson1Answer,
      citedPassageIds: [lesson2 ? ADVANCES.id : INVENTORY_2026.id],
      workspaceRequest,
    }),
    newTurnId: () => 'turn-fold-1',
    logEvidence: (entry) => { logged = entry as Record<string, unknown>; },
  };
  const result = await runTutorTurn(deps, { lessonId, question: lesson2 ? 'What if the customer pays first?' : 'What inventory did Trent hold in 2026?', paneSummary });
  assert.equal(result.status, 'completed');
  if (result.status !== 'completed') throw new Error('not completed');
  return { result, logged };
}

test('fold-away naming an open pane is accepted in both Lessons and recorded with its pane', async () => {
  const accepted: [string, unknown, unknown][] = [
    ['company-accounts', { action: 'fold-away', pane: 'bottom' }, summaryOf(statementPane('top'), statementPane('bottom', 'pinned'))],
    ['company-accounts', { action: 'fold-away', pane: 'top' }, summaryOf(statementPane('top'), statementPane('bottom'))],
    ['when-a-sale-counts', { action: 'fold-away', pane: 'bottom' }, summaryOf(salePane('top'), salePane('bottom'))],
  ];
  for (const [lessonId, request, paneSummary] of accepted) {
    const { result, logged } = await turnWith(lessonId, request, paneSummary);
    assert.deepEqual(result.workspaceRequest, request, JSON.stringify(request));
    assert.equal(result.evidence.workspaceValidation, 'accepted');
    assert.equal(logged?.turnId, 'turn-fold-1');
    assert.deepEqual(logged?.workspaceRequest, request, 'the evidence names the action and the pane');
  }
});

test('fold-away of a pane that does not exist, or with anything but its pane, is invalid and the teaching stands', async () => {
  const two = summaryOf(statementPane('top'), statementPane('bottom'));
  const rejected: [string, unknown, unknown][] = [
    ['company-accounts', { action: 'fold-away', pane: 'bottom' }, summaryOf(statementPane('top'))],
    ['company-accounts', { action: 'fold-away', pane: 'top' }, summaryOf()],
    ['company-accounts', { action: 'fold-away' }, two],
    ['company-accounts', { action: 'fold-away', pane: 'middle' }, two],
    ['company-accounts', { action: 'fold-away', pane: 'bottom', selection: statement('cash') }, two],
    ['company-accounts', { action: 'fold-away', pane: 'bottom', delay: 987654321 }, two],
    ['company-accounts', { action: 'fold-away', pane: ['top', 'bottom'] }, two],
    ['company-accounts', { action: 'fold', pane: 'bottom' }, two],
    ['when-a-sale-counts', { action: 'fold-away', pane: 'bottom' }, summaryOf(salePane('top'))],
  ];
  for (const [lessonId, request, paneSummary] of rejected) {
    const { result, logged } = await turnWith(lessonId, request, paneSummary);
    assert.match(result.answer, /₹/, 'the teaching is kept');
    assert.equal(result.workspaceRequest, null, JSON.stringify(request));
    assert.equal(result.evidence.workspaceValidation, 'invalid');
    assert.ok(!JSON.stringify(logged).includes('987654321'), 'the raw request is never logged');
  }
});

test('the Tutor is told to fold away a helper pane once the learner has moved on, and never to claim it closed', () => {
  for (const saleLesson of [false, true]) {
    const text = workspaceRequestInstructions(saleLesson);
    assert.ok(text.includes('{"action":"fold-away","pane":"top" or "bottom"}'), 'the action and its pane');
    assert.match(text, /moved on[^.]*fold[^.]*helper pane[^.]*away/i);
    assert.match(text, /Never claim that a pane opened, changed or closed/);
  }
});

test('the model can send fold-away as its workspace request string', async (t) => {
  const { generateAnswer } = await import('../lib/tutor/provider');
  const key = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'fixture-key-not-a-credential';
  t.after(() => {
    if (key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = key;
  });
  let instructions = '';
  t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
    instructions = String(JSON.parse(String(options.body)).instructions);
    return Response.json({
      status: 'completed', id: 'resp_fold', model: 'gpt-6.2-sol',
      output_text: JSON.stringify({ kind: 'teaching', answer: lesson1Answer, citedPassageIds: [INVENTORY_2026.id], workspaceRequest: JSON.stringify({ action: 'fold-away', pane: 'bottom' }) }),
    });
  });
  const generated = await generateAnswer({
    lessonId: 'company-accounts', question: 'Thanks, I get it now.', passages: [INVENTORY_2026], history: [],
    model: 'gpt-6.2-sol', reasoningEffort: 'xhigh', maxOutputTokens: 1000,
  });
  assert.deepEqual(generated.workspaceRequest, { action: 'fold-away', pane: 'bottom' });
  assert.ok(instructions.includes('"action":"fold-away"'));
});
