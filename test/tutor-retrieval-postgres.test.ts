import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { Pool } from 'pg';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS_REVISION, TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from '../lib/tutor/corpus';
import { closeTutorDatabase, getActiveRevision, retrievePassages } from '../lib/tutor/db';
import { evaluateLesson1Retrieval, LESSON1_EXPLORATORY_CASES, LESSON2_HELD_OUT_CASES } from '../lib/tutor/lesson1-retrieval-evaluation';
import { seedTutorCorpus } from '../lib/tutor/seed';
import { fixtureEmbedding } from './fixtures/tutor-embeddings';

const isolatedUrl = process.env.TUTOR_RETRIEVAL_TEST_DATABASE_URL;

test('isolated Postgres seed, eligibility and held-out rank comparison with fixture embeddings', { skip: !isolatedUrl }, async (t) => {
  // Opt in only on a disposable, empty loopback database of this exact name.
  const url = new URL(isolatedUrl!);
  assert.equal(url.hostname, '127.0.0.1');
  assert.equal(url.pathname, '/diversify_issue22');
  process.env.DATABASE_URL = isolatedUrl;
  const pool = new Pool({ connectionString: isolatedUrl });
  try {
    const existing = await pool.query<{ table: string | null }>("SELECT to_regclass('corpus_revisions') AS table");
    assert.equal(existing.rows[0].table, null, 'fixture test must start with an empty database');
    await pool.query(readFileSync(join(import.meta.dirname, '../db/migrations/0001_tutor_corpus.sql'), 'utf8'));
    await pool.query("INSERT INTO corpus_revisions (revision, is_active, passage_count) VALUES ('previous-fixture', true, 0)");
    await assert.rejects(seedTutorCorpus(pool, async () => Array<number>(EMBEDDING_DIMENSIONS - 1).fill(0)), /invalid dimensions/);
    assert.equal(await getActiveRevision(), 'previous-fixture');
    await seedTutorCorpus(pool, async (body) => fixtureEmbedding(body));
    assert.equal(await getActiveRevision(), TUTOR_CORPUS_REVISION);
    const retrieve = async (question: string, mode: 'keyword' | 'hybrid') => {
      const passages = await retrievePassages({
        lessonId: TUTOR_LESSON_ID,
        revision: TUTOR_CORPUS_REVISION,
        question,
        queryEmbedding: fixtureEmbedding(question),
        mode,
      });
      return passages.map(({ id }) => id);
    };
    const exploratory = await evaluateLesson1Retrieval(retrieve, LESSON1_EXPLORATORY_CASES);
    const report = await evaluateLesson1Retrieval(retrieve);
    assert.equal(report.keyword.correctAbstentions, report.unsupportedCaseCount);
    assert.equal(report.hybrid.correctAbstentions, report.unsupportedCaseCount);
    assert.equal(report.hybrid.coveredPassages, report.requiredPassageCount);
    assert.equal(report.keyword.coveredPassages, report.requiredPassageCount);
    assert.equal(report.hybrid.fullySupportedCases, report.supportedCaseCount);
    assert.equal(report.keyword.fullySupportedCases, report.supportedCaseCount);
    const compare = exploratory.cases.find(({ id }) => id === 'two-year-comparison')!;
    assert.ok(compare.expectedPassageIds.every((id) => compare.hybridPassageIds.includes(id)), 'comparison retrieves both reviewed years');
    const walkthrough = [];
    for (const [question, expected] of [
      ['Why is inventory on one date?', ['trent-inventories-2026']],
      ['How can cash fall while profit is positive?', ['trent-cash-bridge-2026', 'trent-profit-2026']],
    ] as const) {
      const passages = await retrievePassages({
        lessonId: TUTOR_LESSON_ID,
        revision: TUTOR_CORPUS_REVISION,
        question,
        filters: { lessonId: TUTOR_LESSON_ID, company: 'Trent' },
        queryEmbedding: fixtureEmbedding(question),
      });
      const ids = passages.map(({ id }) => id);
      assert.ok(expected.every((id) => ids.includes(id)));
      walkthrough.push({ expected, actual: ids });
    }
    const lesson2 = await evaluateLesson1Retrieval(async (question, mode) => {
      const passages = await retrievePassages({
        lessonId: TUTOR_LESSON2_ID, revision: TUTOR_CORPUS_REVISION,
        question, queryEmbedding: fixtureEmbedding(question), mode,
      });
      assert.ok(passages.every(p => p.lessonId === TUTOR_LESSON2_ID));
      return passages.map(p => p.id);
    }, LESSON2_HELD_OUT_CASES);
    assert.equal(lesson2.keyword.correctAbstentions, lesson2.unsupportedCaseCount);
    assert.equal(lesson2.hybrid.correctAbstentions, lesson2.unsupportedCaseCount);
    assert.equal(lesson2.keyword.coveredPassages, lesson2.requiredPassageCount);
    assert.equal(lesson2.hybrid.coveredPassages, lesson2.requiredPassageCount);
    t.diagnostic(JSON.stringify({ lesson2 }));
    t.diagnostic(JSON.stringify({ mode: 'fixture-embedding-postgres', revision: TUTOR_CORPUS_REVISION,
      exploratory: { keyword: exploratory.keyword, hybrid: exploratory.hybrid },
      walkthrough,
      heldOut: report,
    }));
  } finally {
    await closeTutorDatabase();
    await pool.end();
  }
});
