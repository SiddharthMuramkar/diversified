import type { CorpusPassage, PassagePermissions } from './corpus';

export type PassageFilters = {
  readonly lessonId: string;
  readonly company?: string;
  readonly year?: string;
  readonly scope?: 'consolidated' | 'standalone';
};

export type RankedCandidate = {
  readonly passage: CorpusPassage & { permissions: PassagePermissions };
  readonly embedding: readonly number[];
};

export type RankedPassage = {
  readonly passage: RankedCandidate['passage'];
  readonly score: number;
};

/** Explicit filters stated in the question; absent means unfiltered. */
export function parseExplicitFilters(question: string, lessonId: string): PassageFilters {
  const filters: { -readonly [K in keyof PassageFilters]: PassageFilters[K] } = { lessonId };
  if (/\btrent\b/i.test(question)) filters.company = 'Trent';
  if (/\bdmart\b|avenue supermarts/i.test(question)) filters.company = 'DMart';
  const year = question.match(/\b(202[0-9]|203[0-9])\b/);
  if (year) filters.year = year[1];
  if (/\bstandalone\b/i.test(question)) filters.scope = 'standalone';
  else if (/\bconsolidated\b/i.test(question)) filters.scope = 'consolidated';
  return filters;
}

/** Lesson, revision, company, year and scope gate every passage before ranking. */
export function eligiblePassages(
  passages: readonly RankedCandidate['passage'][],
  filters: PassageFilters & { revision: string },
): RankedCandidate['passage'][] {
  return passages.filter(
    (passage) =>
      passage.lessonId === filters.lessonId &&
      passage.revision === filters.revision &&
      passage.permissions.index &&
      passage.permissions.sendToProvider &&
      (filters.company === undefined || passage.company === filters.company) &&
      (filters.year === undefined || passage.year === filters.year) &&
      (filters.scope === undefined || passage.scope === filters.scope),
  );
}

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9₹,. ]/g, ' ').split(/\s+/).filter(Boolean);
}

export function keywordScore(query: string, text: string): number {
  const queryTokens = new Set(tokens(query));
  const textTokens = tokens(text);
  if (!queryTokens.size || !textTokens.length) return 0;
  let hits = 0;
  for (const token of textTokens) if (queryTokens.has(token)) hits += 1;
  return hits / Math.sqrt(textTokens.length);
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Hybrid keyword + exact-vector ranking over the already-filtered pool. */
export function rankPassages(
  query: string,
  queryEmbedding: readonly number[],
  pool: readonly RankedCandidate[],
  limit: number,
): RankedPassage[] {
  return pool
    .map((candidate) => ({
      passage: candidate.passage,
      score: keywordScore(query, candidate.passage.text) + Math.max(0, cosineSimilarity(queryEmbedding, candidate.embedding)),
    }))
    .sort((a, b) => b.score - a.score || b.passage.year.localeCompare(a.passage.year) || a.passage.id.localeCompare(b.passage.id))
    .slice(0, Math.max(0, limit));
}
