// Lesson 1 Composed Widget requests through a whole Tutor turn, with the
// model stubbed: what the Tutor is told, and what the server accepts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import { runTutorTurn, type GenerateResult, type TutorTurnDeps } from '../lib/tutor/tutor-turn';
import { workspaceRequestInstructions } from '../lib/pilot/widget-contract';

const CASH_2026 = {
  id: 'trent-cash-2026',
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
  figureCentiCrore: 28136,
  text: 'Trent Limited held cash and cash equivalents of ₹281.36 crore at 31 March 2026.',
  permissions: { link: true, index: true, sendToProvider: true, display: true },
};
const answer = 'Trent held cash and cash equivalents of ₹281.36 crore at 31 March 2026.';

function deps(generate: TutorTurnDeps['generate'], logged: unknown[] = []): TutorTurnDeps {
  return {
    getUserId: async () => 'user_123',
    reserveQuota: async () => ({ allowed: true, release: async () => {} }),
    getActiveRevision: async () => TUTOR_CORPUS_REVISION,
    embedQuery: async () => new Array(EMBEDDING_DIMENSIONS).fill(0.01),
    retrieve: async () => [CASH_2026],
    generate,
    newTurnId: () => 'turn-composed-1',
    logEvidence: (evidence) => { logged.push(evidence); },
  };
}
/** The model asks to open a pane below holding `selection`. */
const stubbed = (selection: unknown) => async (): Promise<GenerateResult> => ({
  status: 'completed', id: 'resp_composed', model: 'gpt-6.2-sol', answer, citedPassageIds: [CASH_2026.id], workspaceRequest: { action: 'open', selection },
});
const question = { lessonId: 'company-accounts', question: 'I have no idea why cash fell. Can you make it simpler?' };
const walk = {
  kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', year: '2026',
  blocks: [{ kind: 'cash-walk' }, { kind: 'statement-lines', statement: 'balance', lines: ['cash-and-equivalents'], years: ['2026'] }],
};
const openWalk = { action: 'open', pane: 'bottom', selection: walk };

test('the Tutor is told the Lesson 1 blocks, when to zoom in or out, and that simpler means fewer real figures', async (t) => {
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
      status: 'completed', id: 'resp_composed', model: 'gpt-6.2-sol',
      output_text: JSON.stringify({ kind: 'teaching', answer, citedPassageIds: [CASH_2026.id], workspaceRequest: JSON.stringify({ action: 'open', selection: walk }) }),
    });
  });
  const logged: unknown[] = [];
  const result = await runTutorTurn(deps(generateAnswer, logged), question);

  for (const block of ['statement-lines', 'balance-check', 'cash-walk', 'year-compare']) assert.ok(instructions.includes(block), block);
  assert.match(instructions, /zoom in/i);
  assert.match(instructions, /zoom out/i);
  assert.match(instructions, /simpler means fewer real Trent figures/i);
  assert.match(instructions, /never an invented company/i);
  assert.match(instructions, /cash: operating-cash, investing-cash, financing-cash, fx-effect, net-change, acquisition-cash, opening-cash, closing-cash/);

  assert.equal(result.status, 'completed');
  if (result.status !== 'completed') return;
  assert.deepEqual(result.workspaceRequest, openWalk);
  assert.equal(result.evidence.workspaceValidation, 'accepted');
  assert.deepEqual(result.evidence.workspaceRequest, openWalk);
  assert.deepEqual((logged.at(-1) as { workspaceRequest?: unknown }).workspaceRequest, openWalk);
});

test('a Lesson 1 composition with an unknown block, line or year, or a model number, is invalid and the teaching stands', async () => {
  for (const [reason, request] of [
    ['unknown block', { ...walk, blocks: [{ kind: 'profit-bridge' }] }],
    ['unknown line', { ...walk, blocks: [{ kind: 'statement-lines', statement: 'balance', lines: ['borrowings'], years: ['2026'] }], year: undefined }],
    ['unknown year', { ...walk, year: '2024' }],
    ['a number from the model', { ...walk, blocks: [{ kind: 'cash-walk', closing: 987654321 }] }],
    ['eight leaves', { ...walk, blocks: Array.from({ length: 8 }, (_, index) => ({ kind: 'year-compare', statement: 'cash', lines: [['opening-cash', 'closing-cash', 'operating-cash', 'investing-cash', 'financing-cash', 'fx-effect', 'net-change', 'acquisition-cash'][index]] })), year: undefined }],
  ] as const) {
    const logged: unknown[] = [];
    const result = await runTutorTurn(deps(stubbed(JSON.parse(JSON.stringify(request))), logged), question);
    assert.equal(result.status, 'completed', reason);
    if (result.status !== 'completed') continue;
    assert.equal(result.answer, answer, reason);
    assert.equal(result.workspaceRequest, null, reason);
    assert.equal(result.evidence.workspaceValidation, 'invalid', reason);
    assert.ok(!JSON.stringify(logged).includes('987654321'), reason);
  }
});

test('the example composition the Tutor is shown is itself a valid Lesson 1 request', async () => {
  const { parseSelection } = await import('../lib/pilot/widget-selection');
  const example = workspaceRequestInstructions(false).match(/use kind composed with the same widgetId and scenarioId plus blocks, e\.g\. (\{.*?\})\. Blocks:/)?.[1];
  assert.ok(example);
  assert.ok(parseSelection('company-accounts', JSON.parse(example)));
});

test('Lesson 2 is not told about Lesson 1 blocks', () => {
  const sale = workspaceRequestInstructions(true);
  for (const block of ['statement-lines', 'balance-check', 'cash-walk', 'year-compare']) assert.ok(!sale.includes(block), block);
});
