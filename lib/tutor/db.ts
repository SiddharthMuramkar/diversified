import { Pool } from 'pg';
import type { CorpusPassage, PassagePermissions, SentPassage } from './corpus';
import { checkQuota, hashUserId } from './quota';
import { hasUnsupportedFilter, parseExplicitFilters, type PassageFilters, type RetrievalMode } from './retrieval';

/** Hosted Postgres + pgvector adapter. One pool for the app. */

let pool: Pool | null = null;

export function tutorDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return pool;
}

/** Release the CLI/test pool; the web application's pool lives for its process. */
export async function closeTutorDatabase(): Promise<void> {
  const current = pool;
  pool = null;
  await current?.end();
}

export async function getActiveRevision(): Promise<string | null> {
  const { rows } = await getPool().query<{ revision: string }>(
    'SELECT revision FROM corpus_revisions WHERE is_active LIMIT 1',
  );
  return rows[0]?.revision ?? null;
}

type PassageRow = {
  id: string;
  revision: string;
  lesson_id: string;
  company: string;
  issuer: string;
  filing_url: string;
  filing_locator: string;
  period: string;
  year: string;
  scope: 'consolidated' | 'standalone';
  units: string;
  status: 'reported' | 'derived';
  calculation_inputs: string[];
  figure_centi_crore: number | null;
  can_link: boolean;
  can_index: boolean;
  can_send_to_provider: boolean;
  can_display: boolean;
  body: string;
};

function toPassage(row: PassageRow): SentPassage {
  const permissions: PassagePermissions = {
    link: row.can_link,
    index: row.can_index,
    sendToProvider: row.can_send_to_provider,
    display: row.can_display,
  };
  const passage: CorpusPassage = {
    id: row.id,
    revision: row.revision,
    lessonId: row.lesson_id,
    company: row.company,
    issuer: row.issuer,
    filingUrl: row.filing_url,
    filingLocator: row.filing_locator,
    period: row.period,
    year: row.year,
    scope: row.scope,
    units: row.units,
    status: row.status,
    calculationInputs: row.calculation_inputs ?? [],
    figureCentiCrore: row.figure_centi_crore ?? undefined,
    text: row.body,
  };
  return { ...passage, permissions };
}

/**
 * Filters (Lesson, active revision, explicit company/year/scope) apply in SQL
 * before keyword + exact vector ranking over the small eligible set.
 */
export async function retrievePassages(input: {
  lessonId: string;
  revision: string;
  question: string;
  queryEmbedding: readonly number[];
  filters?: PassageFilters;
  mode?: RetrievalMode;
}): Promise<SentPassage[]> {
  const filters = input.filters ?? parseExplicitFilters(input.question, input.lessonId);
  if (hasUnsupportedFilter(filters) || filters.lessonId !== input.lessonId) return [];
  const clauses = ['lesson_id = $1', 'revision = $2', 'can_link', 'can_index', 'can_send_to_provider', 'can_display'];
  const values: unknown[] = [input.lessonId, input.revision];
  if (filters.company) { values.push(filters.company); clauses.push(`company = $${values.length}`); }
  if (filters.companies) { values.push(filters.companies); clauses.push(`company = ANY($${values.length}::text[])`); }
  if (filters.year) { values.push(filters.year); clauses.push(`year = $${values.length}`); }
  if (filters.years) { values.push(filters.years); clauses.push(`year = ANY($${values.length}::text[])`); }
  if (filters.scope) { values.push(filters.scope); clauses.push(`scope = $${values.length}`); }

  // A learner's full sentence is rarely an exact keyword conjunction.
  // Native FTS ranks documents matching any of its stemmed terms; the same
  // keyword score is used in both modes for a fair comparison.
  values.push(input.question.trim().split(/\s+/).join(' OR '));
  const keyword = `ts_rank(search_vector, websearch_to_tsquery('english', $${values.length}))`;
  let vectorScore = '0::double precision';
  if (input.mode !== 'keyword') {
    values.push(`[${input.queryEmbedding.join(',')}]`);
    vectorScore = `GREATEST(0, 1 - (embedding <=> $${values.length}::vector))`;
  }

  // Scale FTS's small raw ranks to the eligible pool's maximum (0–1),
  // putting lexical and cosine scores on comparable ranges.
  const partitions = [
    ...(filters.companies?.length ? ['company'] : []),
    ...(filters.years?.length ? ['year'] : []),
  ];
  // Both requested companies/years need evidence. Keep a bounded set while
  // preventing a comparison from being crowded out by one requested group.
  const partitionBy = partitions.length ? `PARTITION BY ${partitions.join(', ')} ` : '';
  const limit = partitions.length ? 6 : 3;
  const { rows } = await getPool().query<PassageRow>(
    `WITH eligible AS MATERIALIZED (
       SELECT * FROM corpus_passages WHERE ${clauses.join(' AND ')}
     ), scored AS (
       SELECT *, ${keyword} AS keyword_score, ${vectorScore} AS vector_score FROM eligible
     ), ranked AS (
       SELECT *, COALESCE(keyword_score / NULLIF(max(keyword_score) OVER (), 0), 0) + vector_score AS score
       FROM scored
     ), covered AS (
       SELECT *, row_number() OVER (${partitionBy}ORDER BY score DESC, year DESC, id ASC) AS group_rank
       FROM ranked WHERE score > 0
     )
     SELECT id, revision, lesson_id, company, issuer, filing_url, filing_locator, period, year,
            scope, units, status, calculation_inputs, figure_centi_crore,
            can_link, can_index, can_send_to_provider, can_display, body
       FROM covered
      ORDER BY group_rank ASC, score DESC, year DESC, id ASC
      LIMIT ${limit}`,
    values,
  );
  return rows.map(toPassage);
}

export type QuotaReservation =
  | { allowed: true; release: () => Promise<void> }
  | { allowed: false; reason: string };

/** Reserve one turn against shared per-account/global counters and leases. */
export async function reserveQuota(userId: string): Promise<QuotaReservation> {
  const client = await getPool().connect();
  const keyHash = hashUserId(userId);
  const leaseId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    await client.query('BEGIN');
    // Serialize reservations so parallel turns cannot both pass the caps.
    await client.query('SELECT pg_advisory_xact_lock(727271)');
    await client.query(`DELETE FROM tutor_quota_leases WHERE expires_at < now()`);
    const today = new Date().toISOString().slice(0, 10);
    const counters = await client.query<{ scope: string; turns: number }>(
      'SELECT scope, turns FROM tutor_quota_counters WHERE window_start = $1 AND (key_hash = $2 OR scope = $3)',
      [today, keyHash, 'global'],
    );
    const leases = await client.query<{ scope: string; count: string }>(
      `SELECT scope, count(*)::text AS count FROM tutor_quota_leases
        WHERE key_hash = $1 OR scope = 'global' GROUP BY scope`,
      [keyHash],
    );
    const turnOf = (scope: string) => counters.rows.find((r) => r.scope === scope)?.turns ?? 0;
    const activeOf = (scope: string) =>
      leases.rows.filter((r) => r.scope === scope).reduce((sum, r) => sum + Number(r.count), 0);
    const decision = checkQuota({
      accountToday: turnOf('account'),
      globalToday: turnOf('global'),
      accountActive: activeOf('account'),
      globalActive: activeOf('global'),
    });
    if (!decision.allowed) {
      await client.query('ROLLBACK');
      return { allowed: false, reason: decision.reason };
    }
    await client.query(
      `INSERT INTO tutor_quota_counters (scope, key_hash, window_start, turns) VALUES ('account', $1, $2, 1), ('global', 'global', $2, 1)
       ON CONFLICT (scope, key_hash, window_start) DO UPDATE SET turns = tutor_quota_counters.turns + 1`,
      [keyHash, today],
    );
    await client.query(
      `INSERT INTO tutor_quota_leases (scope, key_hash, lease_id, expires_at)
       VALUES ('account', $1, $2, now() + interval '10 minutes'), ('global', 'global', $2, now() + interval '10 minutes')`,
      [keyHash, leaseId],
    );
    await client.query('COMMIT');
    return {
      allowed: true,
      release: async () => {
        await getPool().query('DELETE FROM tutor_quota_leases WHERE lease_id = $1', [leaseId]);
      },
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
