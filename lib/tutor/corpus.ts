import { listTopics } from '../catalogue';

/**
 * Approved Tutor corpus for the first live slice: Lesson 1, Trent Limited.
 * Short original Diversify notes only. Private study material, copied filing
 * excerpts, external textbooks/standards, SEC excerpts and assessment keys
 * never enter this list, the index or model requests.
 */

/** The one Lesson this slice serves, resolved from the catalogue. */
export const TUTOR_LESSON_ID = (() => {
  const lesson = listTopics()
    .flatMap((topic) => topic.lessons)
    .find(({ slug }) => slug === 'company-accounts');
  if (!lesson) throw new Error('Tutor Lesson is not in the Topic catalogue.');
  return lesson.id;
})();

export const EMBEDDING_MODEL = 'text-embedding-3-large' as const;
export const EMBEDDING_DIMENSIONS = 3072 as const;
export const TUTOR_MODEL = 'gpt-6.2-sol' as const;
export const TUTOR_REASONING_EFFORT = 'xhigh' as const;
export const TUTOR_CORPUS_REVISION = 'pilot-lesson1-2026-12-06.1' as const;

export type PassagePermissions = {
  readonly link: boolean;
  readonly index: boolean;
  readonly sendToProvider: boolean;
  readonly display: boolean;
};

/** A passage cleared to be sent to the provider for one turn. */
export type SentPassage = CorpusPassage & { permissions: PassagePermissions };

export type CorpusPassage = {
  readonly id: string;
  readonly revision: string;
  readonly lessonId: string;
  readonly company: string;
  readonly issuer: string;
  readonly filingUrl: string;
  readonly filingLocator: string;
  readonly period: string;
  /** Four-digit year the passage reports on, e.g. '2026' for 31 March 2026. */
  readonly year: string;
  readonly scope: 'consolidated' | 'standalone';
  readonly units: string;
  readonly status: 'reported' | 'derived';
  readonly calculationInputs?: readonly string[];
  /** Exact supported figure in hundredths of a crore, when the note states one. */
  readonly figureCentiCrore?: number;
  readonly text: string;
};

const ALL_CLEARED: PassagePermissions = { link: true, index: true, sendToProvider: true, display: true };
const TRENT_AR = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf';

const BASE = {
  revision: TUTOR_CORPUS_REVISION,
  lessonId: TUTOR_LESSON_ID,
  company: 'Trent',
  issuer: 'Trent Limited',
  scope: 'consolidated' as const,
  units: '₹ crore',
  permissions: ALL_CLEARED,
};

export const TUTOR_CORPUS: readonly (CorpusPassage & { permissions: PassagePermissions })[] = [
  {
    ...BASE,
    id: 'trent-inventories-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 228901,
    text: 'Trent Limited held inventories of ₹2,289.01 crore at 31 March 2026. Inventories (merchandise stock) are the unsold goods on shelves and in warehouses on that date, shown on the consolidated balance sheet in ₹ crore.',
  },
  {
    ...BASE,
    id: 'trent-inventories-2025',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2025',
    year: '2025',
    status: 'reported',
    figureCentiCrore: 204505,
    text: 'Trent Limited held inventories of ₹2,045.05 crore at 31 March 2025. Inventories (merchandise stock) are the unsold goods held on that date, shown on the consolidated balance sheet in ₹ crore.',
  },
  {
    ...BASE,
    id: 'trent-balance-sheet-snapshot-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed pp. 330–331)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'derived',
    calculationInputs: ['Total liabilities ₹4,620.62 crore', 'Total equity ₹7,107.96 crore'],
    text: 'A balance sheet is a snapshot on one date: what a company owned and owed at close. At 31 March 2026 Trent reported total assets of ₹11,728.58 crore, equal to total liabilities of ₹4,620.62 crore plus total equity of ₹7,107.96 crore (consolidated, ₹ crore).',
  },
  {
    ...BASE,
    id: 'trent-cash-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 28136,
    text: 'Trent Limited held cash and cash equivalents of ₹281.36 crore at 31 March 2026, shown on the consolidated balance sheet in ₹ crore. Cash is money available on that date, separate from merchandise stock.',
  },
  {
    ...BASE,
    id: 'trent-profit-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Statement of profit and loss · PDF p. 213 (printed p. 331)',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 172133,
    text: 'Trent Limited earned total profit of ₹1,721.33 crore for the year ended 31 March 2026 (consolidated, ₹ crore). Profit measures performance over the whole year, unlike a balance-sheet figure on one date.',
  },
];

export type CorpusValidation = { ok: true } | { ok: false; errors: string[] };

/** A seed may activate only a complete, fully cleared, single-revision corpus. */
export function validateCorpus(
  passages: readonly (CorpusPassage & { permissions: PassagePermissions })[],
): CorpusValidation {
  const errors: string[] = [];
  if (passages.length === 0) errors.push('corpus is empty');
  const ids = new Set<string>();
  for (const passage of passages) {
    if (ids.has(passage.id)) errors.push(`duplicate passage id: ${passage.id}`);
    ids.add(passage.id);
    if (passage.revision !== TUTOR_CORPUS_REVISION) errors.push(`${passage.id}: revision mismatch`);
    if (!passage.text.trim()) errors.push(`${passage.id}: empty text`);
    if (passage.text.length > 1200) errors.push(`${passage.id}: text too long`);
    if (!/^https:\/\/.+#page=\d+$/.test(passage.filingUrl)) errors.push(`${passage.id}: filing URL needs an exact page link`);
    if (!passage.filingLocator || !passage.period || !passage.units) errors.push(`${passage.id}: missing filing metadata`);
    const p = passage.permissions;
    if (!p.link || !p.index || !p.sendToProvider || !p.display) {
      errors.push(`${passage.id}: permissions not fully cleared for seeding`);
    }
    if (passage.status === 'derived' && !(passage.calculationInputs?.length)) {
      errors.push(`${passage.id}: derived passage needs calculation inputs`);
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}
