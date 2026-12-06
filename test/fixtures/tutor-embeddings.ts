import { EMBEDDING_DIMENSIONS } from '../../lib/tutor/corpus';

// Deterministic concept features for offline rank/SQL wiring tests, never an
// assertion about actual model embeddings. Both notes and questions use this
// same mapping; it does not read the benchmark's expected IDs.
const features = [
  /\b(?:inventor\w*|stock|shel\w*|merchandise|photograph|unsold)\b/i,
  /\b(?:balance sheet|position|snapshot|assets?|liabilit\w*|equity|own\w*|owe\w*)\b/i,
  /\b(?:profit\w*|earn\w*|revenue|expenses?|tax|income statement)\b/i,
  /\b(?:cash flow|cash movement|operating|investing|financing|exchange effect|cash change|closing cash|opening cash|less in the bank|beginning cash|money generated|running)\b/i,
  /\b(?:shopper|delivery|shirt|customer|pays?|receipt|take[s]? (?:it )?home)\b/i,
  /\b(?:historical|past earnings|market value|guarantee|future|forecast|individual|recommend\w*)\b/i,
  /\b(?:2025)\b/,
  /\b(?:2026)\b/,
];
export function fixtureEmbedding(text: string): number[] {
  const result = Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  features.forEach((pattern, i) => { result[i] = pattern.test(text) ? 1 : 0; });
  // pgvector cosine needs nonzero norms, even when no concept fires.
  result[features.length] = 0.01;
  return result;
}
