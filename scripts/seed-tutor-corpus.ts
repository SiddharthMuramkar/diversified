/**
 * Repeatable validated seed: embed the approved notes at full size and
 * atomically activate the revision only when every passage is stored.
 * A failed seed leaves the previous active revision working.
 * Run: npm run seed:tutor  (needs DATABASE_URL and OPENAI_API_KEY)
 */
import { Pool } from 'pg';
import { TUTOR_CORPUS, TUTOR_CORPUS_REVISION, validateCorpus } from '../lib/tutor/corpus';
import { embedText } from '../lib/tutor/provider';

async function main() {
  const validation = validateCorpus(TUTOR_CORPUS);
  if (!validation.ok) throw new Error(`Corpus validation failed: ${validation.errors.join('; ')}`);
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');

  const embeddings: number[][] = [];
  for (const passage of TUTOR_CORPUS) {
    embeddings.push(await embedText(passage.text));
    console.log(`embedded ${passage.id}`);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO corpus_revisions (revision, is_active, passage_count) VALUES ($1, false, $2) ON CONFLICT (revision) DO UPDATE SET passage_count = EXCLUDED.passage_count', [TUTOR_CORPUS_REVISION, TUTOR_CORPUS.length]);
    await client.query('DELETE FROM corpus_passages WHERE revision = $1', [TUTOR_CORPUS_REVISION]);
    for (const [index, passage] of TUTOR_CORPUS.entries()) {
      await client.query(
        `INSERT INTO corpus_passages (id, revision, lesson_id, company, issuer, filing_url, filing_locator,
           period, year, scope, units, status, calculation_inputs, figure_centi_crore,
           can_link, can_index, can_send_to_provider, can_display, body, embedding)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::vector)`,
        [
          passage.id, passage.revision, passage.lessonId, passage.company, passage.issuer,
          passage.filingUrl, passage.filingLocator, passage.period, passage.year, passage.scope,
          passage.units, passage.status, JSON.stringify(passage.calculationInputs ?? []),
          passage.figureCentiCrore ?? null,
          passage.permissions.link, passage.permissions.index,
          passage.permissions.sendToProvider, passage.permissions.display,
          passage.text, `[${embeddings[index].join(',')}]`,
        ],
      );
    }
    const { rows } = await client.query<{ count: string }>('SELECT count(*)::text AS count FROM corpus_passages WHERE revision = $1', [TUTOR_CORPUS_REVISION]);
    if (Number(rows[0].count) !== TUTOR_CORPUS.length) throw new Error('Seeded passage count mismatch; not activating.');
    await client.query('UPDATE corpus_revisions SET is_active = false WHERE is_active');
    await client.query('UPDATE corpus_revisions SET is_active = true WHERE revision = $1', [TUTOR_CORPUS_REVISION]);
    await client.query('COMMIT');
    console.log(`activated revision ${TUTOR_CORPUS_REVISION} with ${TUTOR_CORPUS.length} passages`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
