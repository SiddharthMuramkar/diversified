/**
 * Live, credentialed keyword-only versus hybrid benchmark.
 * Run only against an isolated evaluation DB containing the active approved
 * revision seeded with actual text-embedding-3-large vectors.
 */
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS, TUTOR_CORPUS_REVISION, TUTOR_LESSON_ID } from '../lib/tutor/corpus';
import { closeTutorDatabase, getActiveRevision, retrievePassages } from '../lib/tutor/db';
import { evaluateLesson1Retrieval } from '../lib/tutor/lesson1-retrieval-evaluation';
import { embedText } from '../lib/tutor/provider';
import { eligiblePassages, parseExplicitFilters } from '../lib/tutor/retrieval';

async function main() {
  if (!process.env.DATABASE_URL || !process.env.OPENAI_API_KEY) {
    throw new Error('Set DATABASE_URL and OPENAI_API_KEY for the isolated live evaluation.');
  }
  const revision = await getActiveRevision();
  if (revision !== TUTOR_CORPUS_REVISION) throw new Error('Seed the approved corpus revision before evaluation.');
  const vectors = new Map<string, number[]>();
  const result = await evaluateLesson1Retrieval(async (question, mode) => {
    const filters = parseExplicitFilters(question, TUTOR_LESSON_ID);
    let queryEmbedding: number[] = [];
    if (mode === 'hybrid') {
      // Unsupported requests do not incur embedding work.
      const eligible = eligiblePassages(TUTOR_CORPUS, { ...filters, revision });
      if (eligible.length) {
        if (!vectors.has(question)) vectors.set(question, await embedText(question));
        queryEmbedding = vectors.get(question)!;
      } else {
        queryEmbedding = Array<number>(EMBEDDING_DIMENSIONS).fill(0);
      }
    }
    const passages = await retrievePassages({ lessonId: TUTOR_LESSON_ID, revision, question, queryEmbedding, filters, mode });
    return passages.map(({ id }) => id);
  });
  console.log(JSON.stringify({ revision, mode: 'live-embedding-query-and-postgres', ...result }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Evaluation failed.');
  process.exitCode = 1;
}).finally(closeTutorDatabase);
