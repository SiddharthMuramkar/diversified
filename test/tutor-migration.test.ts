import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const migration = readFileSync(join(root, 'db/migrations/0001_tutor_corpus.sql'), 'utf8');
const compose = readFileSync(join(root, 'docker-compose.yml'), 'utf8');

test('migration enables pgvector, corpus with full-text search and shared quota storage', () => {
  assert.match(migration, /CREATE EXTENSION IF NOT EXISTS vector/);
  assert.match(migration, /vector\(3072\)/);
  assert.match(migration, /tsvector/);
  assert.match(migration, /corpus_revisions/);
  assert.match(migration, /corpus_passages/);
  assert.match(migration, /tutor_quota_counters/);
  assert.match(migration, /is_active/);
});

test('quota storage holds no emails, transcripts or chat text', () => {
  const quotaTable = migration.slice(migration.indexOf('tutor_quota_counters'));
  assert.ok(!/email/i.test(quotaTable));
  assert.ok(!/transcript|question|answer|chat/i.test(quotaTable));
});

test('local Postgres version is pinned with pgvector', () => {
  assert.match(compose, /pgvector\/pgvector:/);
  assert.match(compose, /pg17/);
});
