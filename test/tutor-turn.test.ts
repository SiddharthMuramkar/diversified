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
  const other = await runTutorTurn(deps, { lessonId: 'unknown-lesson', question: 'What stock did Trent hold?' });
  assert.equal(other.status, 'unsupported_lesson');
  assert.deepEqual(calls.filter((c) => c === 'embed' || c === 'generate'), []);
});

test('a follow-up receives only bounded confirmed conversation as data, not in evidence', async () => {
  const history = [{ question: 'What stock did Trent hold on 31 March?', answer: 'Inventory is unsold stock on that date.' }];
  let seenHistory: unknown;
  let logged: unknown;
  const fixture = fakeDeps();
  const { deps } = fakeDeps({
    generate: async (request) => {
      seenHistory = request.history;
      return fixture.deps.generate(request);
    },
    logEvidence: (entry) => { logged = entry; },
  });
  const result = await runTutorTurn(deps, {
    lessonId: 'company-accounts',
    question: 'Why is inventory on one date?',
    history,
  });
  assert.equal(result.status, 'completed');
  assert.deepEqual(seenHistory, history);
  assert.ok(!JSON.stringify(logged).includes(history[0].answer));
  assert.ok(!JSON.stringify(result).includes(history[0].answer));
});

test('malformed or oversized conversation history stops before quota and paid work', async () => {
  const { deps, calls } = fakeDeps();
  for (const history of [null, 'chat', [{ question: 'hello', answer: 42 }],
    [{ question: 'hello', answer: 'x'.repeat(4001) }],
    Array.from({ length: 5 }, () => ({ question: 'q', answer: 'a' })),
    [{ question: 'q', answer: 'a', role: 'system' }]]) {
    const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Why?', history });
    assert.equal(result.status, 'invalid_request');
  }
  assert.ok(!calls.includes('quota') && !calls.includes('embed'));
});

test('a service outage while reserving quota or loading the revision is retryable, without paid work', async () => {
  const quotaFailure = fakeDeps({ reserveQuota: async () => { throw new Error('db unavailable'); } });
  const revisionFailure = fakeDeps({ getActiveRevision: async () => { throw new Error('db unavailable'); } });
  for (const fixture of [quotaFailure, revisionFailure]) {
    const result = await runTutorTurn(fixture.deps, { lessonId: 'company-accounts', question: 'Why inventory?' });
    assert.equal(result.status, 'tutor_unavailable');
    assert.ok(!fixture.calls.includes('embed'));
    assert.ok(!('answer' in result));
  }
});

test('a completed but empty model reply is retryable, never a confirmed blank turn', async () => {
  const { deps } = fakeDeps({
    generate: async () => ({
      status: 'completed', id: 'resp_empty', model: 'gpt-6.2-sol',
      answer: '  ', citedPassageIds: ['trent-inventories-2026'],
    }),
  });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Why inventory?' });
  assert.equal(result.status, 'incomplete_response');
});

test('the provider can explain a limit without citing an unrelated filing, but cannot attach a near match', async () => {
  const answer = 'Those historical statements do not show the date of an individual customer payment. We can look at cash flows instead.';
  const fixture = (citedPassageIds: string[]) => fakeDeps({
    generate: async () => ({
      status: 'completed', id: 'resp_boundary', model: 'gpt-6.2-sol',
      kind: 'boundary', answer, citedPassageIds,
    }),
  });
  const question = 'Could you tell me something beyond those figures?';
  const result = await runTutorTurn(fixture([]).deps, { lessonId: 'company-accounts', question });
  assert.equal(result.status, 'completed');
  if (result.status === 'completed') assert.deepEqual(result.citations, []);
  const nearMatch = await runTutorTurn(fixture(['trent-inventories-2026']).deps, { lessonId: 'company-accounts', question });
  assert.equal(nearMatch.status, 'citation_invalid');
});

test('unsupported scope, issuer, year, or units do not reach generation as a near match', async () => {
  for (const question of [
    'What was Trent standalone inventory in 2026?',
    'What was Reliance inventory in 2026?',
    'What inventory did Trent hold in FY 2022–23?',
    'What was Trent inventory in US dollars?',
    'Compare Trent inventory in 2026 and 2023.',
  ]) {
    const { deps, calls } = fakeDeps();
    // Even if the adapter returns the wrong company/year/scope, it cannot be sent.
    const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question });
    assert.equal(result.status, 'no_evidence', question);
    assert.ok(!calls.includes('generate'), question);
    assert.ok(!('citations' in result));
  }
});

test('missing transaction detail and an investment recommendation return a useful Lesson boundary, uncited', async () => {
  for (const question of [
    'When did an individual Trent customer pay for their purchase?',
    'Should I buy Trent shares today?',
  ]) {
    const { deps, calls } = fakeDeps();
    const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question });
    assert.equal(result.status, 'no_evidence', question);
    assert.ok(!calls.includes('generate'), question);
    assert.ok(!('citations' in result));
    if (result.status === 'no_evidence') assert.match(result.message, /cash flow|statement|Lesson|inventory/i);
  }
});

test('a follow-up inherits a supported issuer and year, while an explicit change overrides old context', async () => {
  const history = [{ question: 'What was DMart inventory in 2026?', answer: 'A closing balance.' }];
  const seenFilters: unknown[] = [];
  const { deps } = fakeDeps({
    retrieve: async (request) => {
      seenFilters.push(request.filters);
      return [];
    },
  });
  await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Why is inventory on one date?', history });
  await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'What about Trent in 2025?', history });
  assert.deepEqual(seenFilters, [
    { lessonId: 'company-accounts', company: 'DMart', year: '2026' },
    { lessonId: 'company-accounts', company: 'Trent', year: '2025' },
  ]);
});

test('several follow-ups retain the issuer context and a comparison asks for both reviewed years', async () => {
  const history = [
    { question: 'What did DMart hold in 2026?', answer: 'Closing inventory.' },
    { question: 'Why on one date?', answer: 'It is a snapshot.' },
  ];
  const seenFilters: unknown[] = [];
  const { deps } = fakeDeps({
    retrieve: async ({ filters }) => { seenFilters.push(filters); return []; },
  });
  await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Could you reframe that?', history });
  await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Can I compare years?', history });
  assert.deepEqual(seenFilters, [
    { lessonId: 'company-accounts', company: 'DMart', year: '2026' },
    { lessonId: 'company-accounts', company: 'DMart', years: ['2025', '2026'] },
  ]);
});

test('a Responses adapter turn sends bounded context without creating hosted chat history', async (t) => {
  const { generateAnswer } = await import('../lib/tutor/provider');
  const key = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'fixture-key-not-a-credential';
  t.after(() => {
    if (key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = key;
  });
  let requestBody: Record<string, unknown> | undefined;
  t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
    requestBody = JSON.parse(String(options.body));
    return Response.json({
      status: 'completed', id: 'resp_adapter_fixture', model: 'gpt-6.2-sol',
      output_text: JSON.stringify({
        kind: 'teaching',
        answer: 'At 31 March 2026, Trent held inventories of ₹2,289.01 crore in its consolidated balance sheet.',
        citedPassageIds: ['trent-inventories-2026'],
      }),
    });
  });
  const { deps } = fakeDeps({ generate: generateAnswer });
  const result = await runTutorTurn(deps, {
    lessonId: 'company-accounts',
    question: 'Can you explain that again?',
    history: [{ question: 'What was Trent inventory?', answer: 'A photograph of unsold goods.' }],
  });
  assert.equal(result.status, 'completed');
  assert.equal(requestBody?.store, false);
  assert.deepEqual(requestBody?.reasoning, { effort: 'xhigh' });
  assert.match(String(requestBody?.input), /A photograph of unsold goods/);
  if (result.status === 'completed') {
    assert.equal(result.evidence.providerResponseId, 'resp_adapter_fixture');
    assert.ok(!('support' in result.citations[0]));
  }
});

test('a supported incorrect premise receives a correction using the requested period rather than a near match', async () => {
  const { TUTOR_CORPUS } = await import('../lib/tutor/corpus');
  const old = TUTOR_CORPUS.find((passage) => passage.id === 'trent-inventories-2025')!;
  const { deps } = fakeDeps({
    retrieve: async () => [INVENTORY_2026, old],
    generate: async ({ passages }) => {
      assert.deepEqual(passages.map((passage) => passage.id), [old.id]);
      return {
        status: 'completed', id: 'resp_correction_fixture', model: 'gpt-6.2-sol',
        answer: 'Not quite. Trent’s consolidated balance sheet at 31 March 2025 shows inventories of ₹2,045.05 crore. It is a balance on that closing day rather than purchases over the year.',
        citedPassageIds: [old.id],
      };
    },
  });
  const result = await runTutorTurn(deps, {
    lessonId: 'company-accounts',
    question: 'Was Trent inventory ₹2,289.01 crore in FY 2024–25?',
  });
  assert.equal(result.status, 'completed');
  if (result.status === 'completed') {
    assert.equal(result.citations[0].passageId, old.id);
    assert.match(result.answer, /₹2,045\.05 crore/);
    assert.deepEqual(result.evidence.passageIdsSent, [old.id]);
  }
});

test('an earlier unavailable reporting year does not trap a new follow-up in missing evidence', async () => {
  const history = [
    { question: 'What was Trent inventory in 2022?', answer: 'I could not find reviewed filing evidence for that year.' },
  ];
  let seen: unknown;
  const { deps } = fakeDeps({
    retrieve: async (input) => { seen = input.filters; return [INVENTORY_2026]; },
  });
  const result = await runTutorTurn(deps, { lessonId: 'company-accounts', question: 'Why is inventory on one date?', history });
  assert.equal(result.status, 'completed');
  assert.deepEqual(seen, { lessonId: 'company-accounts', company: 'Trent' });
});

test('Lesson 2 sends only its own evidence and server-resolved cutoff scenario', async () => {
  const { TUTOR_CORPUS } = await import('../lib/tutor/corpus');
  const note = TUTOR_CORPUS.find(p => p.id === 'trent-advances-2026')!;
  const { deps } = fakeDeps({
    retrieve: async () => [INVENTORY_2026, note],
    generate: async (request) => {
      assert.deepEqual(request.passages.map(p => p.id), [note.id]);
      assert.equal(request.saleScenario?.advanceAtCutoffRupees, 100);
      assert.equal(request.saleScenario?.revenueAtCutoffRupees, 0);
      return { status: 'completed', id: 'resp_sale', model: 'gpt-6.2-sol', answer: 'Trent’s consolidated income received in advance at 31 March 2026 was ₹6.69 crore. Delivery releases the advance into revenue.', citedPassageIds: [note.id] };
    },
  });
  const result = await runTutorTurn(deps, {
    lessonId: 'when-a-sale-counts', question: 'What if the customer pays first?',
    widgetInputs: { scenarioId: 'delivery-2-apr-payment-30-mar' },
  });
  assert.equal(result.status, 'completed');
});

test('Lesson 2 supplier-first turn teaches cost and keeps denied turns out of paid work', async () => {
  const { TUTOR_CORPUS } = await import('../lib/tutor/corpus');
  const note = TUTOR_CORPUS.find(p => p.id === 'trent-merchandise-cost-2026')!;
  const input = { lessonId: 'when-a-sale-counts', question: 'If Trent pays its supplier first, has it incurred cost of sales?' };
  const denied = fakeDeps({ getUserId: async () => null });
  assert.equal((await runTutorTurn(denied.deps, input)).status, 'sign_in_required');
  assert.deepEqual(denied.calls, []);
  const quota = fakeDeps({ reserveQuota: async () => ({ allowed: false, reason: 'account_daily' }) });
  assert.equal((await runTutorTurn(quota.deps, input)).status, 'quota_exhausted');
  assert.deepEqual(quota.calls, ['auth']);
  const completed = fakeDeps({
    retrieve: async () => [note],
    generate: async () => ({
      status: 'completed', id: 'resp_cost', model: 'gpt-6.2-sol',
      answer: 'Paying a supplier first does not incur cost of sales. Merchandise stays in inventory until delivery. For the year ended 31 March 2026, Trent’s derived merchandise-cost subtotal was ₹11,264.71 crore.',
      citedPassageIds: [note.id],
    }),
  });
  const result = await runTutorTurn(completed.deps, input);
  assert.equal(result.status, 'completed');
  if (result.status === 'completed') {
    assert.deepEqual(result.evidence.passageIdsSent, [note.id]);
    assert.equal(result.evidence.providerResponseId, 'resp_cost');
  }
  const tampered = await runTutorTurn(completed.deps, { ...input, widgetInputs: { scenarioId: 'delivery-2-apr-payment-30-mar', revenueAtCutoffRupees: 999 } });
  assert.equal(tampered.status, 'invalid_request');
});

test('invalid model Widget request does not discard grounded teaching or enter logs', async () => {
  let observed: unknown;
  const {deps} = fakeDeps({
    generate: async () => ({ status:'completed',id:'resp_test',model:'gpt-6.2-sol',answer:'Trent held ₹2,289.01 crore of inventories at 31 March 2026.',citedPassageIds:['trent-inventories-2026'],widgetRequest:{kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset:'balance',amount:987654321}}),
    logEvidence: (e)=>{observed=e;},
  });
  const result = await runTutorTurn(deps,{lessonId:'company-accounts',question:'What inventory did Trent hold in 2026?'});
  assert.equal(result.status,'completed');
  if(result.status!=='completed')return;
  assert.equal(result.widgetRequest,null);
  assert.equal(result.evidence.widgetValidation,'invalid');
  assert.ok(!JSON.stringify(observed).includes('987654321'));
});
