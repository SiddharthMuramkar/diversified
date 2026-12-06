import type { Pool } from 'pg';
import { EMBEDDING_DIMENSIONS, TUTOR_CORPUS, TUTOR_CORPUS_REVISION, validateCorpus } from './corpus';

/** Store and activate the reviewed revision atomically, after every embedding
 * has been acquired and validated. A failed seed leaves prior evidence live. */
export async function seedTutorCorpus(
  pool: Pool,
  embed: (text: string) => Promise<number[]>,
  onEmbedded: (id: string) => void = () => {},
): Promise<void> {
  const validation = validateCorpus(TUTOR_CORPUS);
  if (!validation.ok) throw new Error(`Corpus validation failed: ${validation.errors.join('; ')}`);

  const embeddings: number[][] = [];
  for (const passage of TUTOR_CORPUS) {
    const embedding = await embed(passage.text);
    if (embedding.length !== EMBEDDING_DIMENSIONS || embedding.some((number) => !Number.isFinite(number))) {
      throw new Error('Corpus embedding has invalid dimensions or values.');
    }
    embeddings.push(embedding);
    onEmbedded(passage.id);
  }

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
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
