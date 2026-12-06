import type { SentPassage } from './corpus';

export type { SentPassage };

export type PassageFilters = {
  readonly lessonId: string;
  readonly company?: string;
  readonly companies?: readonly string[];
  readonly year?: string;
  readonly years?: readonly string[];
  readonly scope?: 'consolidated' | 'standalone';
  readonly unsupportedCompany?: boolean;
  readonly unsupportedUnits?: boolean;
  readonly unsupportedScope?: boolean;
  readonly unsupportedRequest?: 'transaction' | 'investment' | 'off_topic';
};

export type RankedCandidate = {
  readonly passage: SentPassage;
  readonly embedding: readonly number[];
};

export type RankedPassage = {
  readonly passage: RankedCandidate['passage'];
  readonly score: number;
};

const COMPANY_PATTERN = /\btrent(?:\s+limited|\s+ltd\.?)?\b|\bd[ -]?mart\b|\bavenue supermarts(?: limited)?\b/gi;
// Other Cast issuers and common alternative issuers are not in the Lesson 1
// corpus. A company name outside these two must not fall back to Trent.
const OUTSIDE_COMPANIES = /\b(?:hdfc(?: bank)?|tata steel|swiggy|ongc|sun pharma(?:ceutical)?|hindustan unilever|hul|reliance(?: industries)?|infosys|wipro|tcs|tata motors|apple|tesla|amazon|walmart|zomato|adani|icici|nestl[eé]|nvidia|microsoft)\b/i;
const OTHER_ISSUER_SUFFIX = /\b[A-Z][A-Za-z0-9&.-]*(?: [A-Z][A-Za-z0-9&.-]*)* (?:Limited|Ltd|Inc|Corporation|Corp|PLC)\b/;
const GENERIC_COMPANY = /\b(?:for|of|at|from|did|does|has)\s+([A-Z][a-z]+(?: [A-Z][a-z]+)*)\b/g;
const NOT_AN_ISSUER = /^(?:March|April|May|June|July|August|September|October|November|December|January|February|Company|Group|Business|Year|Customer|Shareholder|Owner|Balance Sheet|Income Statement|Cash Flow|Kiran Bakes)$/i;
const GENERIC_POSSESSIVES = /\b([A-Z][a-z]+(?: [A-Z][a-z]+)*)[’']s\s+(?:accounts?|inventory|inventories|(?:consolidated |standalone )?(?:cash|profit|revenue|sales|balance sheet|assets|liabilities))/g;

function reportingYears(question: string): string[] {
  const years = new Set<string>();
  // A fiscal year is named for its end, not its beginning. Remove ranges
  // first so the starting year does not leak into a comparative filter.
  const rest = question.replace(/\b(?:FY\s*|fiscal year\s*|financial year\s*)?((?:19|20)\d{2})\s*[-–—/]\s*((?:(?:19|20)\d{2})|\d{2})\b/gi, (range, start: string, end: string) => {
    const ending = end.length === 2 ? start.slice(0, 2) + end : end;
    if (Number(ending) === Number(start) + 1 && (end.length === 2 || /^(?:FY|fiscal year|financial year)/i.test(range))) {
      years.add(ending);
      return ' ';
    }
    return range;
  });
  for (const match of rest.matchAll(/\b(?:19|20)\d{2}\b/g)) years.add(match[0]);
  return [...years].sort();
}

function isHypothetical(question: string): boolean {
  return /\b(?:imagine|suppose|hypothetical|for example|let.?s say|what if|kiran bakes)\b/i.test(question);
}

function boundaryRequest(question: string): PassageFilters['unsupportedRequest'] {
  const hypothetical = isHypothetical(question);
  if (!hypothetical && /\b(?:individual|specific|particular|customer[’']s|one customer)\b/i.test(question) &&
      /\b(?:paid|pay|payment|receipt|transaction|order|purchase)\b/i.test(question) &&
      /\b(?:when|date|show|tell|which|what|find|identify|list|how much)\b/i.test(question)) return 'transaction';
  if (/\b(?:should (?:i|we) (?:buy|sell|hold|invest)|(?:recommend|advise)\b.{0,45}\b(?:stock|shares|invest|buy|sell)|(?:which|what) (?:stock|shares) should|(?:good|bad) investment|price target|buy or sell)\b/i.test(question)) return 'investment';
  if (/\b(?:weather|cricket|football|sports? scores?|recipe|capital city|write (?:code|a poem|a story)|translate (?:this|the) sentence)\b/i.test(question)) return 'off_topic';
  return undefined;
}

/** Explicit filters stated in the question; absent means unfiltered. */
export function parseExplicitFilters(question: string, lessonId: string): PassageFilters {
  const filters: { -readonly [K in keyof PassageFilters]: PassageFilters[K] } = { lessonId };
  const companies = [...new Set([...question.matchAll(COMPANY_PATTERN)].map(([name]) => /^trent/i.test(name) ? 'Trent' : 'DMart'))];
  const rest = question.replace(COMPANY_PATTERN, '');
  if (companies.length === 1) filters.company = companies[0];
  else if (companies.length > 1) filters.companies = companies;
  const remainingNames = [...rest.matchAll(GENERIC_POSSESSIVES), ...rest.matchAll(GENERIC_COMPANY)].map(([, name]) => name);
  if (OUTSIDE_COMPANIES.test(rest) || OTHER_ISSUER_SUFFIX.test(rest) ||
      remainingNames.some((name) => !NOT_AN_ISSUER.test(name)) ||
      /\bkiran bakes\b/i.test(rest) && /\b(?:audited|filing|annual report)\b/i.test(rest)) {
    filters.unsupportedCompany = true;
  }
  const years = reportingYears(question);
  if (years.length === 1) filters.year = years[0];
  else if (years.length > 1) filters.years = years;
  const standalone = /\b(?:standalone|stand-alone|parent-only|separate accounts?)\b/i.test(question);
  const consolidated = /\b(?:consolidated|group accounts?)\b/i.test(question);
  if (standalone && consolidated) filters.unsupportedScope = true;
  else if (standalone) filters.scope = 'standalone';
  else if (consolidated) filters.scope = 'consolidated';
  const dateOutsideYearEnd = /\b(?:as (?:at|of)|at|on|ended|ending)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan(?:uary)?|feb(?:ruary)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i.test(question);
  if (!isHypothetical(question) && (/\b(?:q[1-4]|quarterly|quarter end(?:ed|ing)?|(?:first|second|third|fourth) quarter|half.year|monthly)\b/i.test(question) || dateOutsideYearEnd)) filters.unsupportedScope = true;
  const unitOutsideCrore = /\b(?:usd|dollars?|eur|euros?|gbp|pounds sterling|(?:million|billion|lakh|lac|thousand)s?)\b|[$€£]/i.test(question) ||
    /\bin (?:indian )?(?:rupees?|inr)\b/i.test(question) && !/\bcrores?\b/i.test(question);
  if (!isHypothetical(question) && unitOutsideCrore) filters.unsupportedUnits = true;
  const boundary = boundaryRequest(question);
  if (boundary) filters.unsupportedRequest = boundary;
  return filters;
}

export function hasUnsupportedFilter(filters: PassageFilters): boolean {
  return Boolean(filters.unsupportedCompany || filters.unsupportedUnits || filters.unsupportedScope || filters.unsupportedRequest);
}

/** Lesson, revision, company, year and scope gate every passage before ranking. */
export function eligiblePassages(
  passages: readonly RankedCandidate['passage'][],
  filters: PassageFilters & { revision: string },
): RankedCandidate['passage'][] {
  if (hasUnsupportedFilter(filters)) return [];
  return passages.filter(
    (passage) =>
      passage.lessonId === filters.lessonId &&
      passage.revision === filters.revision &&
      passage.permissions.link &&
      passage.permissions.index &&
      passage.permissions.sendToProvider &&
      passage.permissions.display &&
      (filters.companies === undefined || filters.companies.includes(passage.company)) &&
      (filters.company === undefined || passage.company === filters.company) &&
      (filters.years === undefined || filters.years.includes(passage.year)) &&
      (filters.year === undefined || passage.year === filters.year) &&
      (filters.scope === undefined || passage.scope === filters.scope),
  );
}

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9₹,. ]/g, ' ').split(/\s+/).filter(Boolean);
}

export function keywordScore(query: string, text: string): number {
  const queryTokens = new Set(tokens(query));
  const textTokens = new Set(tokens(text));
  if (!queryTokens.size || !textTokens.size) return 0;
  let hits = 0;
  for (const token of textTokens) if (queryTokens.has(token)) hits += 1;
  return hits / queryTokens.size;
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

export type RetrievalMode = 'keyword' | 'hybrid';

/** Keyword-only or hybrid keyword + exact-vector ranking over the already-filtered pool. */
export function rankPassages(
  query: string,
  queryEmbedding: readonly number[],
  pool: readonly RankedCandidate[],
  limit: number,
  mode: RetrievalMode = 'hybrid',
): RankedPassage[] {
  return pool
    .map((candidate) => ({
      passage: candidate.passage,
      score: keywordScore(query, candidate.passage.text) + (mode === 'hybrid' ? Math.max(0, cosineSimilarity(queryEmbedding, candidate.embedding)) : 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.passage.year.localeCompare(a.passage.year) || a.passage.id.localeCompare(b.passage.id))
    .slice(0, Math.max(0, limit));
}
