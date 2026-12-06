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
  assert.deepEqual(eligible.map((p) => p.id), ['trent-inventories-2025']);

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
  assert.deepEqual(ranked.map((r) => r.passage.id), ['trent-inventories-2025']);
});
