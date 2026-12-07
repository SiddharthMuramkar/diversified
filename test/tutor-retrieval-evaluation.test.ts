import assert from 'node:assert/strict';
import test from 'node:test';
import { TUTOR_CORPUS, TUTOR_CORPUS_REVISION, TUTOR_LESSON_ID } from '../lib/tutor/corpus';
import { evaluateLesson1Retrieval, LESSON1_HELD_OUT_CASES } from '../lib/tutor/lesson1-retrieval-evaluation';
import { eligiblePassages, parseExplicitFilters, rankPassages } from '../lib/tutor/retrieval';
import { fixtureEmbedding } from './fixtures/tutor-embeddings';

test('held-out retrieval comparison measures both passage coverage and correct abstention', async () => {
  const corpusIds = new Set(TUTOR_CORPUS.map(({ id }) => id));
  for (const entry of LESSON1_HELD_OUT_CASES) {
    assert.ok(entry.expectedPassageIds.every((id) => corpusIds.has(id)), entry.id);
  }
  const report = await evaluateLesson1Retrieval(async (question, mode) => {
    const filters = { ...parseExplicitFilters(question, TUTOR_LESSON_ID), revision: TUTOR_CORPUS_REVISION };
    const pool = eligiblePassages(TUTOR_CORPUS, filters).map((passage) => ({ passage, embedding: fixtureEmbedding(passage.text) }));
    return rankPassages(question, fixtureEmbedding(question), pool, 3, mode).map(({ passage }) => passage.id);
  });
  assert.ok(report.supportedCaseCount >= 6);
  assert.ok(report.unsupportedCaseCount >= 5);
  assert.equal(report.keyword.correctAbstentions, report.unsupportedCaseCount);
  assert.equal(report.hybrid.correctAbstentions, report.unsupportedCaseCount);
  // This checks the benchmark is working with known deterministic vectors.
  // It is not evidence of production OpenAI embedding quality.
  assert.ok(report.hybrid.coveredPassages > 0);
  assert.ok(report.keyword.coveredPassages > 0);
  assert.equal(report.cases.length, LESSON1_HELD_OUT_CASES.length);
  assert.ok(report.cases.every((row) => !('question' in row)));
});

test('Lesson 2 held-out benchmark filters before ranking in both modes', async () => {
  const { LESSON2_HELD_OUT_CASES } = await import('../lib/tutor/lesson1-retrieval-evaluation');
  const report = await evaluateLesson1Retrieval(async (question, mode) => {
    const filters = { ...parseExplicitFilters(question, 'when-a-sale-counts'), revision: TUTOR_CORPUS_REVISION };
    const pool = eligiblePassages(TUTOR_CORPUS, filters).map(passage => ({ passage, embedding: fixtureEmbedding(passage.text) }));
    assert.ok(pool.every(({ passage }) => passage.lessonId === 'when-a-sale-counts'));
    return rankPassages(question, fixtureEmbedding(question), pool, 3, mode).map(({ passage }) => passage.id);
  }, LESSON2_HELD_OUT_CASES);
  assert.equal(report.keyword.correctAbstentions, report.unsupportedCaseCount);
  assert.equal(report.hybrid.correctAbstentions, report.unsupportedCaseCount);
  assert.ok(report.keyword.coveredPassages > 0);
  assert.ok(report.hybrid.coveredPassages > 0);
});
