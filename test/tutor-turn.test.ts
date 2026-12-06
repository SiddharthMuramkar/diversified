import assert from 'node:assert/strict';
import test from 'node:test';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import { runTutorTurn, type TutorTurnDeps } from '../lib/tutor/tutor-turn';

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

function fakeDeps(overrides: Partial<TutorTurnDeps> = {}) {
  const calls: string[] = [];
  const deps: TutorTurnDeps = {
    getUserId: async () => { calls.push('auth'); return 'user_123'; },
    reserveQuota: async () => { calls.push('quota'); return { allowed: true, release: async () => {} }; },
    getActiveRevision: async () => TUTOR_CORPUS_REVISION,
    embedQuery: async () => { calls.push('embed'); return new Array(EMBEDDING_DIMENSIONS).fill(0.01); },
    retrieve: async () => { calls.push('retrieve'); return [INVENTORY_2026]; },
    generate: async () => {
      calls.push('generate');
      return {
        status: 'completed',
        id: 'resp_test_123',
        model: 'gpt-6.2-sol',
        answer: 'Trent held ₹2,289.01 crore of inventories at 31 March 2026. Stock is what sits unsold on that date.',
        citedPassageIds: ['trent-inventories-2026'],
      };
    },
    newTurnId: () => 'turn-test-1',
    logEvidence: () => {},
    ...overrides,
  };
  return { deps, calls };
}

test('missing session stops before quota, search or any paid call', async () => {
  const { deps, calls } = fakeDeps({ getUserId: async () => null });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold on 31 March?' });
  assert.equal(result.status, 'sign_in_required');
  assert.deepEqual(calls, []);
});

test('quota exhaustion pauses the turn before embeddings or generation', async () => {
  const { deps, calls } = fakeDeps({
    reserveQuota: async () => { calls.push('quota'); return { allowed: false, reason: 'account_daily' }; },
  });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold on 31 March?' });
  assert.equal(result.status, 'quota_exhausted');
  assert.ok(!calls.includes('embed') && !calls.includes('generate'));
});

test('completed inventory turn resolves citations and logs redacted evidence only', async () => {
  let evidence: unknown;
  const { deps } = fakeDeps({ logEvidence: (entry) => { evidence = entry; } });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold on 31 March?' });
  assert.equal(result.status, 'completed');
  if (result.status !== 'completed') return;
  assert.equal(result.citations[0].passageId, 'trent-inventories-2026');
  assert.match(result.citations[0].filingUrl, /#page=213$/);
  assert.equal(result.evidence.turnId, 'turn-test-1');
  assert.equal(result.evidence.revision, TUTOR_CORPUS_REVISION);
  assert.deepEqual(result.evidence.passageIdsSent, ['trent-inventories-2026']);
  assert.equal(result.evidence.providerResponseId, 'resp_test_123');
  assert.equal(result.evidence.model, 'gpt-6.2-sol');
  const logged = JSON.stringify(evidence);
  assert.ok(!logged.includes('What stock'), 'raw chat must not be logged');
  assert.ok(!logged.includes('2,289.01'), 'full passages/figures must not be logged as evidence payload');
});

test('retrieval outage and incomplete provider output fail without a partial answer', async () => {
  const outage = fakeDeps({ retrieve: async () => { throw new Error('db down'); } });
  const outageResult = await runTutorTurn(outage.deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold?' });
  assert.equal(outageResult.status, 'retrieval_unavailable');
  assert.ok(!('answer' in outageResult));

  const incomplete = fakeDeps({
    generate: async () => ({ status: 'incomplete', id: 'resp_x', model: 'gpt-6.2-sol', answer: 'Trent held…', citedPassageIds: ['trent-inventories-2026'] }),
  });
  const incompleteResult = await runTutorTurn(incomplete.deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold?' });
  assert.equal(incompleteResult.status, 'incomplete_response');
  assert.ok(!('answer' in incompleteResult));
});

test('a citation the turn never sent invalidates the turn instead of borrowing support', async () => {
  const { deps } = fakeDeps({
    generate: async () => ({
      status: 'completed',
      id: 'resp_y',
      model: 'gpt-6.2-sol',
      answer: 'Trent held ₹2,289.01 crore of inventories.',
      citedPassageIds: ['trent-profit-2026'],
    }),
  });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What stock did Trent hold?' });
  assert.equal(result.status, 'citation_invalid');
  assert.ok(!('answer' in result));
});

test('no eligible passage explains the limit without calling the provider', async () => {
  const { deps, calls } = fakeDeps({ retrieve: async () => { calls.push('retrieve'); return []; } });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What stock did DMart hold?' });
  assert.equal(result.status, 'no_evidence');
  assert.ok(!calls.includes('generate'));
});

test('validated Widget inputs reach the model; invalid inputs stop before paid work', async () => {
  let seenWidget: unknown;
  const ok = fakeDeps({
    generate: async (request) => {
      seenWidget = request.widgetInputs;
      return {
        status: 'completed',
        id: 'resp_w',
        model: 'gpt-6.2-sol',
        answer: 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.',
        citedPassageIds: ['trent-inventories-2026'],
      };
    },
  });
  const completed = await runTutorTurn(ok.deps, {
    lessonId: 'company-accounts',
    question: 'What stock did Trent hold on 31 March?',
    widgetInputs: { statement: 'balance', compareYears: false },
  });
  assert.equal(completed.status, 'completed');
  assert.deepEqual(seenWidget, { statement: 'balance', compareYears: false });

  const bad = fakeDeps();
  const invalid = await runTutorTurn(bad.deps, {
    lessonId: 'company-accounts',
    question: 'What stock did Trent hold on 31 March?',
    widgetInputs: { statement: 'balance', compareYears: 'yes' },
  });
  assert.equal(invalid.status, 'invalid_request');
  assert.deepEqual(bad.calls.filter((c) => c === 'embed' || c === 'generate'), []);
});

test('oversized or off-Lesson requests are rejected before paid work', async () => {
  const { deps, calls } = fakeDeps();
  const big = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'x'.repeat(5000) });
  assert.equal(big.status, 'invalid_request');
  const other = await runTutorTurn(deps, { lessonId: 'when-a-sale-counts', question: 'What stock did Trent hold?' });
  assert.equal(other.status, 'unsupported_lesson');
  assert.deepEqual(calls.filter((c) => c === 'embed' || c === 'generate'), []);
});
