-- First live Tutor slice: corpus, full-text search and shared quota storage.
-- One hosted Postgres database with pgvector serves the whole pilot.
-- Quota rows key on a hashed WorkOS user id: no emails, no transcripts.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS corpus_revisions (
  revision text PRIMARY KEY,
  is_active boolean NOT NULL DEFAULT false,
  passage_count integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Only one revision is active at a time; seed activates atomically.
CREATE UNIQUE INDEX IF NOT EXISTS corpus_revisions_single_active
  ON corpus_revisions (is_active) WHERE is_active;

CREATE TABLE IF NOT EXISTS corpus_passages (
  id text NOT NULL,
  revision text NOT NULL REFERENCES corpus_revisions (revision) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  company text NOT NULL,
  issuer text NOT NULL,
  filing_url text NOT NULL,
  filing_locator text NOT NULL,
  period text NOT NULL,
  year text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('consolidated', 'standalone')),
  units text NOT NULL,
  status text NOT NULL CHECK (status IN ('reported', 'derived')),
  calculation_inputs jsonb NOT NULL DEFAULT '[]'::jsonb,
  figure_centi_crore integer,
  can_link boolean NOT NULL,
  can_index boolean NOT NULL,
  can_send_to_provider boolean NOT NULL,
  can_display boolean NOT NULL,
  body text NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', body)) STORED,
  embedding vector(3072) NOT NULL,
  PRIMARY KEY (revision, id)
);

CREATE INDEX IF NOT EXISTS corpus_passages_filter_idx
  ON corpus_passages (lesson_id, revision, company, year, scope);
CREATE INDEX IF NOT EXISTS corpus_passages_search_idx
  ON corpus_passages USING GIN (search_vector);

-- Shared per-account and global quota counters plus concurrency leases.
CREATE TABLE IF NOT EXISTS tutor_quota_counters (
  scope text NOT NULL CHECK (scope IN ('account', 'global')),
  key_hash text NOT NULL,
  window_start date NOT NULL,
  turns integer NOT NULL DEFAULT 0,
  PRIMARY KEY (scope, key_hash, window_start)
);

CREATE TABLE IF NOT EXISTS tutor_quota_leases (
  scope text NOT NULL CHECK (scope IN ('account', 'global')),
  key_hash text NOT NULL,
  lease_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (scope, key_hash, lease_id)
);

CREATE INDEX IF NOT EXISTS tutor_quota_leases_expiry_idx
  ON tutor_quota_leases (expires_at);
