/**
 * Repeatable validated seed: embed the approved notes at full size and
 * atomically activate the revision only when every passage is stored.
 * A failed seed leaves the previous active revision working.
 * Run: npm run seed:tutor  (needs DATABASE_URL and OPENAI_API_KEY)
 */
import { Pool } from 'pg';
import { TUTOR_CORPUS, TUTOR_CORPUS_REVISION } from '../lib/tutor/corpus';
import { embedText } from '../lib/tutor/provider';
import { seedTutorCorpus } from '../lib/tutor/seed';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await seedTutorCorpus(pool, embedText, (id) => console.log(`embedded ${id}`));
    console.log(`activated revision ${TUTOR_CORPUS_REVISION} with ${TUTOR_CORPUS.length} passages`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Seed failed.');
  process.exit(1);
});
