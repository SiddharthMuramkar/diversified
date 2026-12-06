import { readFile } from 'node:fs/promises';
import { Client } from '@neondatabase/serverless';
import { engineLessons } from '../lib/engine-lessons';
import { lessonDefinition } from '../lib/lesson';

type Query = (statement: string, params?: (string | number)[]) => Promise<{ rowCount: number | null }>;
type Definition = { readonly id: string; readonly version: number };

class VersionConflict extends Error {}

export async function migrateDatabase(query: Query) {
  const migrations = await Promise.all([
    readFile('db/001_pilot.sql', 'utf8'),
    readFile('db/002_lesson_engine.sql', 'utf8'),
  ]);

  async function publish(definition: Definition, ignoreHistoricalSources = false) {
    const params = [definition.id, definition.version, JSON.stringify(definition)];
    await query(
      'INSERT INTO lesson_versions (lesson_id, version, content) VALUES ($1, $2, $3::jsonb) ON CONFLICT DO NOTHING',
      params,
    );
    const contentMatches = ignoreHistoricalSources
      ? "content - 'sources'::text = $3::jsonb - 'sources'::text"
      : 'content = $3::jsonb';
    const sameVersion = await query(
      `SELECT 1 FROM lesson_versions WHERE lesson_id = $1 AND version = $2 AND ${contentMatches}`,
      params,
    );
    if (sameVersion.rowCount !== 1) {
      throw new VersionConflict(`Published Lesson ${definition.id} v${definition.version} changed without a version bump.`);
    }
  }

  await query('BEGIN');
  try {
    await query('SELECT pg_advisory_xact_lock(184196, 0)');
    for (const migration of migrations) await query(migration);

    // The present-value Tutor's sources were trimmed after version 1 was published.
    await publish(lessonDefinition, true);
    for (const lesson of engineLessons) await publish(lesson);
    await query('COMMIT');
  } catch (error) {
    await query('ROLLBACK');
    throw error;
  }
}

async function migrate() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED;
  if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED is required to migrate');

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await migrateDatabase((statement, params) => client.query(statement, params));
    console.info('Database ready with published Lesson definitions.');
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  void migrate().catch((error: unknown) => {
    console.error(error instanceof VersionConflict
      ? error.message
      : 'Database migration failed. Verify connectivity, permissions, and the published Lesson versions.');
    process.exitCode = 1;
  });
}
