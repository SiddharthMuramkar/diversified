import assert from 'node:assert/strict';
import test from 'node:test';
import { TUTOR_CORPUS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import {
  eligiblePassages,
  parseExplicitFilters,
  rankPassages,
  type RankedCandidate,
} from '../lib/tutor/retrieval';

function candidates(): RankedCandidate[] {
  // Deterministic stand-in embeddings: inventory passages sit near the query vector.
  return TUTOR_CORPUS.map((passage) => ({
    passage,
    embedding: passage.id.startsWith('trent-inventories') ? [1, 0] : [0, 1],
  }));
}

test('filters apply before ranking: wrong Lesson, revision, year or scope never rank', () => {
  const eligible = eligiblePassages(TUTOR_CORPUS, {
    lessonId: 'company-accounts',
    revision: TUTOR_CORPUS_REVISION,
    year: '2025',
  });
  assert.ok(eligible.some((p) => p.id === 'trent-inventories-2025'));
  assert.ok(eligible.every((p) => p.year === '2025'));

  assert.equal(
    eligiblePassages(TUTOR_CORPUS, { lessonId: 'when-a-sale-counts', revision: TUTOR_CORPUS_REVISION }).length,
    0,
  );
  assert.equal(
    eligiblePassages(TUTOR_CORPUS, { lessonId: 'company-accounts', revision: 'stale-revision' }).length,
    0,
  );
  assert.equal(
    eligiblePassages(TUTOR_CORPUS, {
      lessonId: 'company-accounts',
      revision: TUTOR_CORPUS_REVISION,
      scope: 'standalone',
    }).length,
    0,
  );
});

test('explicit company, year and scope are read from the question', () => {
  assert.deepEqual(parseExplicitFilters('What stock did Trent hold on 31 March 2025?', 'company-accounts'), {
    lessonId: 'company-accounts',
    company: 'Trent',
    year: '2025',
  });
  const standalone = parseExplicitFilters('Show Trent standalone inventory', 'company-accounts');
  assert.equal(standalone.scope, 'standalone');
  const plain = parseExplicitFilters('What stock did Trent hold on 31 March?', 'company-accounts');
  assert.equal(plain.year, undefined);
  assert.equal(plain.company, 'Trent');
});

test('hybrid ranking puts the closing-inventory passage first for the supported question', () => {
  const filters = parseExplicitFilters('What stock did Trent hold on 31 March?', 'company-accounts');
  const eligible = new Set(
    eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }).map((p) => p.id),
  );
  const pool = candidates().filter((c) => eligible.has(c.passage.id));
  const ranked = rankPassages('What stock did Trent hold on 31 March?', [1, 0], pool, 3);
  assert.equal(ranked[0].passage.id, 'trent-inventories-2026');
  assert.ok(ranked.length <= 3);
});

test('a year-scoped question retrieves only that year even when the other year matches keywords', () => {
  const filters = { ...parseExplicitFilters('What stock did Trent hold on 31 March 2025?', 'company-accounts'), revision: TUTOR_CORPUS_REVISION };
  const pool = candidates().filter((c) =>
    eligiblePassages(TUTOR_CORPUS, filters).some((p) => p.id === c.passage.id),
  );
  const ranked = rankPassages('What stock did Trent hold on 31 March 2025?', [1, 0], pool, 3);
  assert.equal(ranked[0].passage.id, 'trent-inventories-2025');
  assert.ok(ranked.every((r) => r.passage.year === '2025'));
});


test('fiscal-year ranges name their ending year and explicit comparisons keep both reporting years', () => {
  assert.deepEqual(parseExplicitFilters('Show Trent’s cash in FY 2024–25', 'company-accounts'), {
    lessonId: 'company-accounts', company: 'Trent', year: '2025',
  });
  assert.deepEqual(parseExplicitFilters('Compare Avenue Supermarts and Trent for FY 2024-25 and FY 2025-2026', 'company-accounts'), {
    lessonId: 'company-accounts', companies: ['DMart', 'Trent'], years: ['2025', '2026'],
  });
  assert.deepEqual(parseExplicitFilters('Compare Trent inventory for 2025–2026', 'company-accounts'), {
    lessonId: 'company-accounts', company: 'Trent', years: ['2025', '2026'],
  });
  assert.equal(parseExplicitFilters('Show Trent parent-only inventory for FY 2025–2026', 'company-accounts').scope, 'standalone');
  assert.equal(parseExplicitFilters('Show the Trent group accounts in FY 2025–26', 'company-accounts').scope, 'consolidated');
  const filters = parseExplicitFilters('Show Trent 2019 inventory', 'company-accounts');
  assert.deepEqual(eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }), []);
});

test('unsupported names, scopes, units and individual or investment requests do not rank nearby filing passages', () => {
  const cases = [
    'What is Reliance’s consolidated inventory for 2026?',
    'Show profit for Apple Inc. in 2026',
    'What is Trent’s inventory in millions of dollars?',
    'Compare Trent standalone and consolidated cash in 2026',
    'When did an individual customer pay Trent?',
    'Should I buy Trent shares?',
    'Can you tell me tomorrow’s weather?',
  ];
  for (const question of cases) {
    const filters = parseExplicitFilters(question, 'company-accounts');
    assert.deepEqual(eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }), [], question);
  }
  const hypothetical = parseExplicitFilters('Imagine a shopper pays for a shirt at Trent. What happens to cash and inventory?', 'company-accounts');
  assert.ok(eligiblePassages(TUTOR_CORPUS, { ...hypothetical, revision: TUTOR_CORPUS_REVISION }).length > 0);
});

test('hypothetical detours are permitted, while explicit alternate filing periods and rupee-unit requests are not', () => {
  for (const question of [
    'Can you explain this using Kiran Bakes?',
    'What if I have a thousand rupees of stock at my shop?',
    'Suppose I collected ten dollars from a customer today. Is that profit?',
  ]) {
    assert.ok(eligiblePassages(TUTOR_CORPUS, { ...parseExplicitFilters(question, 'company-accounts'), revision: TUTOR_CORPUS_REVISION }).length, question);
  }
  for (const question of [
    'Show Trent inventory in rupees',
    'What did Trent report in the quarter ending June 2026?',
    'Show Trent’s inventory at 30 September 2026',
    'What is the profit for Acme in 2026?',
  ]) {
    assert.equal(eligiblePassages(TUTOR_CORPUS, { ...parseExplicitFilters(question, 'company-accounts'), revision: TUTOR_CORPUS_REVISION }).length, 0, question);
  }
});

test('title-case accounting concepts are not treated as unsupported company names', () => {
  for (const question of [
    'What does Operating Cash Flow mean?',
    'What does Profit mean?',
    'What does Net Income mean?',
    'How does Gross Profit differ from Cash Flow?',
    'What does Stock Versus Flow mean?',
    'What is the difference between Assets and Liabilities?',
    'What does Profit And Loss mean?',
    'What does Cash Flow Statement show?',
    'What does Balance Sheet show?',
    'What does Income Statement show?',
  ]) {
    const filters = parseExplicitFilters(question, 'company-accounts');
    assert.ok(eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }).length, question);
  }
  assert.equal(
    parseExplicitFilters('What is Operating Cash Flow for Acme?', 'company-accounts').unsupportedCompany,
    true,
  );
});

test('questions about a non-closing date get no annual filing passage, but month words alone do not block teaching', () => {
  for (const question of [
    'How much inventory did Trent have on 15 March 2026?',
    'What was Trent inventory on March 15, 2026?',
    'What was Trent inventory as at 30 Mar?',
    'Show Trent inventory at 2026-03-15',
    'Show Trent inventory at 15/03/2026',
    'Show Trent stock in May 2026',
  ]) {
    const filters = parseExplicitFilters(question, 'company-accounts');
    assert.equal(eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }).length, 0, question);
  }
  for (const question of [
    'What did Trent have on 31 Mar 2026?',
    'What did Trent have on March 31, 2026?',
    'Show Trent stock at 2026-03-31',
    'Why may Profit differ from Operating Cash Flow?',
    'Imagine the shop opens on March 15 and closes on March 31. How does that affect cash?',
  ]) {
    const filters = parseExplicitFilters(question, 'company-accounts');
    assert.ok(eligiblePassages(TUTOR_CORPUS, { ...filters, revision: TUTOR_CORPUS_REVISION }).length, question);
  }
});
