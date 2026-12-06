import { z } from 'zod';
import {
  gradeLesson1Submission,
  type InterpretAndLimitsSubmission,
  type SelectAndReadSubmission,
} from './lesson1-assessment-keys';

export type { InterpretAndLimitsSubmission, SelectAndReadSubmission };

export const PILOT_LESSON1_ID = 'company-accounts' as const;
export const PILOT_LESSON1_ASSESSMENT_VERSION = 1 as const;
export const PILOT_LESSON1_PROGRESS_KEY = `diversify-pilot-progress:${PILOT_LESSON1_ID}:v${PILOT_LESSON1_ASSESSMENT_VERSION}`;

export const DMART_ASSESSMENT_SOURCE = {
  issuer: 'Avenue Supermarts Limited (DMart)',
  title: 'DMart audited consolidated financial results, FY 2025–26 (PDF pp. 14–16)',
  scope: 'Consolidated · Audited',
  unit: '₹ crore',
  url: 'https://nsearchives.nseindia.com/corporate/DMART_02052026170224_ASLOutcomeofBoardMeeting02052026.pdf#page=14',
} as const;

export type Lesson1OutcomeId = 'select-and-read' | 'interpret-and-limits';
export type ItemEligibility = 'eligible' | 'coached-practice';

export type ChoiceOption = {
  readonly id: string;
  readonly label: string;
};

export type PublicAssessmentItem = {
  readonly id: string;
  readonly outcomeId: Lesson1OutcomeId;
  readonly outcomeTitle: string;
  readonly prompt: string;
  readonly variant: 'initial' | 'replacement';
};

export type Lesson1OutcomeProgress = {
  readonly activeItemId: string;
  readonly itemEligibility: Readonly<Record<string, ItemEligibility>>;
  readonly independentCredit: boolean;
  readonly attempts: number;
};

export type Lesson1Progress = {
  readonly version: typeof PILOT_LESSON1_ASSESSMENT_VERSION;
  readonly assessmentStarted: boolean;
  readonly activeOutcomeId: Lesson1OutcomeId;
  readonly outcomes: Readonly<Record<Lesson1OutcomeId, Lesson1OutcomeProgress>>;
};

const itemCatalog: Readonly<Record<Lesson1OutcomeId, readonly PublicAssessmentItem[]>> = {
  'select-and-read': [
    {
      id: 'select-and-read-v1-a',
      outcomeId: 'select-and-read',
      outcomeTitle: 'Select and read a statement',
      prompt:
        'Show me how much merchandise DMart held, the profit it earned and the cash its operations generated. For each, identify the statement, line, time and unit.',
      variant: 'initial',
    },
    {
      id: 'select-and-read-v1-b',
      outcomeId: 'select-and-read',
      outcomeTitle: 'Select and read a statement',
      prompt:
        'A colleague labels those three filing lines ‘inventory bought this year’, ‘cash on hand’ and ‘profit’. Correct each caption and show where to verify it.',
      variant: 'replacement',
    },
  ],
  'interpret-and-limits': [
    {
      id: 'interpret-and-limits-v1-a',
      outcomeId: 'interpret-and-limits',
      outcomeTitle: 'Interpret the measures and their limits',
      prompt:
        'Can I use DMart’s revenue, total profit, operating cash or closing cash interchangeably? Can these statements tell me today’s market value or guarantee next year’s earnings?',
      variant: 'initial',
    },
    {
      id: 'interpret-and-limits-v1-b',
      outcomeId: 'interpret-and-limits',
      outcomeTitle: 'Interpret the measures and their limits',
      prompt:
        'An investor calls DMart’s sales ‘earnings’, treats operating cash as the whole change in cash and uses last year’s profit as a valuation and forecast. Use the filing to correct those claims.',
      variant: 'replacement',
    },
  ],
};

export const outcomeOrder: readonly Lesson1OutcomeId[] = [
  'select-and-read',
  'interpret-and-limits',
];

export const selectAndReadFieldOptions = {
  statements: [
    { id: 'balance-sheet', label: 'Consolidated balance sheet' },
    { id: 'profit-and-loss', label: 'Consolidated statement of profit and loss' },
    { id: 'cash-flow', label: 'Consolidated cash flow statement' },
  ],
  lines: [
    { id: 'inventories', label: 'Inventories' },
    { id: 'revenue', label: 'Revenue from operations' },
    { id: 'total-profit', label: 'Total profit for the year' },
    { id: 'operating-cash', label: 'Net cash generated from operating activities' },
    { id: 'cash-and-equivalents', label: 'Cash and cash equivalents' },
    { id: 'trade-payables', label: 'Trade payables' },
  ],
  times: [
    { id: 'as-at-31-march-2026', label: 'As at 31 March 2026 (one date)' },
    { id: 'year-ended-31-march-2026', label: 'Year ended 31 March 2026 (full year)' },
  ],
  scopes: [
    { id: 'consolidated-audited', label: 'Consolidated · Audited' },
    { id: 'standalone-unaudited', label: 'Standalone · Unaudited' },
    { id: 'single-store', label: 'Single store estimate' },
  ],
  units: [
    { id: 'inr-crore', label: '₹ crore' },
    { id: 'inr-lakhs', label: '₹ lakh' },
    { id: 'inr-rupees', label: '₹ (exact rupees)' },
  ],
  reasons: [
    {
      id: 'stock-vs-flow',
      label:
        'Inventories are a balance held on 31 March 2026 (a snapshot on a date), whereas total profit and net operating cash flow measure flows earned or generated over the year ended 31 March 2026.',
    },
    {
      id: 'all-year-flows',
      label:
        'All three lines add up totals over the year ended 31 March 2026, including the cost of inventory bought during the year.',
    },
    {
      id: 'all-closing-balances',
      label:
        'All three lines are closing balances sitting in DMart’s stores or bank accounts on 31 March 2026.',
    },
    {
      id: 'cash-and-profit-identical',
      label:
        'Total profit and net operating cash flow measure the same cash inflows over the year, while inventories come from the cash flow statement.',
    },
  ],
} as const satisfies Record<string, readonly ChoiceOption[]>;

export const interpretAndLimitsFieldOptions = {
  answers: [
    {
      id: 'neither-interchangeable-nor-valuation-forecast',
      label:
        'No — the four figures measure different things, and historical statements alone neither establish today’s market value nor guarantee next year’s earnings.',
    },
    {
      id: 'profit-equals-operating-cash',
      label:
        'No on market value, except total profit and operating cash flow measure the same cash result and can be swapped.',
    },
    {
      id: 'predicts-value-and-earnings',
      label:
        'No — the four figures differ, yet audited historical profit establishes today’s market value and guarantees next year’s earnings.',
    },
    {
      id: 'interchangeable-all',
      label:
        'Yes — revenue, profit, operating cash, and closing cash are different names for cash earned by the business.',
    },
  ],
  revenueAndProfitStatements: [
    { id: 'profit-and-loss-year', label: 'Consolidated statement of profit and loss · Year ended 31 March 2026' },
    { id: 'balance-sheet-date', label: 'Consolidated balance sheet · As at 31 March 2026' },
    { id: 'cash-flow-year', label: 'Consolidated cash flow statement · Year ended 31 March 2026' },
  ],
  operatingAndReconcilingStatements: [
    { id: 'cash-flow-year', label: 'Consolidated cash flow statement · Year ended 31 March 2026' },
    { id: 'profit-and-loss-year', label: 'Consolidated statement of profit and loss · Year ended 31 March 2026' },
    { id: 'balance-sheet-date', label: 'Consolidated balance sheet · As at 31 March 2026' },
  ],
  closingCashStatements: [
    {
      id: 'balance-sheet-and-cash-flow-31-march',
      label: 'Consolidated balance sheet at 31 March 2026 and closing cash in the consolidated cash flow statement',
    },
    { id: 'profit-and-loss-only', label: 'Consolidated statement of profit and loss only' },
    { id: 'notes-forecast-table', label: 'A market valuation table in the notes' },
  ],
  scopes: selectAndReadFieldOptions.scopes,
  units: [
    { id: 'inr-crore', label: '₹ crore' },
    { id: 'inr-lakhs', label: '₹ lakh' },
    { id: 'share-price-rupees', label: '₹ per share' },
  ],
  measuresReasons: [
    {
      id: 'distinct-measures-and-reconciling-flows',
      label:
        'Revenue comes before related expenses; profit measures earnings for the period; operating cash reflects operating receipts and payments; and investing, financing, and other reconciling effects also move closing cash.',
    },
    {
      id: 'operating-cash-is-total-change',
      label:
        'Revenue precedes expenses and profit measures earnings, while operating cash flow alone equals the entire change in closing cash.',
    },
    {
      id: 'sales-equal-earnings',
      label:
        'Revenue and total profit both measure earnings after costs, while closing cash equals operating cash.',
    },
  ],
  limitsReasons: [
    {
      id: 'historical-aggregates-only',
      label:
        'Historical audited statements record past consolidated balances and flows; alone, they cannot establish today’s market value or guarantee future performance.',
    },
    {
      id: 'market-value-equals-equity',
      label:
        'Book equity and last year’s profit directly determine today’s share price and guarantee next year’s profit.',
    },
    {
      id: 'cash-flow-forecasts-future',
      label:
        'Positive operating cash flow in FY 2025–26 proves future earnings will match or exceed this year.',
    },
  ],
} as const satisfies Record<string, readonly ChoiceOption[]>;

/** Public descriptors for the active (or initial) items — contains no answer keys. */
export function getLesson1AssessmentItems(progress?: Lesson1Progress): readonly PublicAssessmentItem[] {
  return outcomeOrder.map((outcomeId) => {
    const candidates = itemCatalog[outcomeId];
    const activeId = progress?.outcomes[outcomeId].activeItemId;
    return candidates.find((item) => item.id === activeId) ?? candidates[0];
  });
}

export function initialLesson1Progress(): Lesson1Progress {
  return {
    version: PILOT_LESSON1_ASSESSMENT_VERSION,
    assessmentStarted: false,
    activeOutcomeId: 'select-and-read',
    outcomes: {
      'select-and-read': {
        activeItemId: itemCatalog['select-and-read'][0].id,
        itemEligibility: { [itemCatalog['select-and-read'][0].id]: 'eligible' },
        independentCredit: false,
        attempts: 0,
      },
      'interpret-and-limits': {
        activeItemId: itemCatalog['interpret-and-limits'][0].id,
        itemEligibility: { [itemCatalog['interpret-and-limits'][0].id]: 'eligible' },
        independentCredit: false,
        attempts: 0,
      },
    },
  };
}

const eligibilitySchema = z.enum(['eligible', 'coached-practice']);

function outcomeProgressSchema(outcomeId: Lesson1OutcomeId) {
  const validItemIds = itemCatalog[outcomeId].map((item) => item.id);
  const itemIdEnum = z.enum(validItemIds as [string, ...string[]]);
  return z
    .strictObject({
      activeItemId: itemIdEnum,
      itemEligibility: z.record(z.string(), eligibilitySchema),
      independentCredit: z.boolean(),
      attempts: z.number().int().nonnegative(),
    })
    .refine(
      (entry) =>
        entry.activeItemId in entry.itemEligibility &&
        Object.keys(entry.itemEligibility).every((id) => validItemIds.includes(id)),
      'Item eligibility keys must be valid authored items for this outcome.',
    );
}

const lesson1ProgressSchema = z.strictObject({
  version: z.literal(PILOT_LESSON1_ASSESSMENT_VERSION),
  assessmentStarted: z.boolean(),
  activeOutcomeId: z.enum(['select-and-read', 'interpret-and-limits']),
  outcomes: z.strictObject({
    'select-and-read': outcomeProgressSchema('select-and-read'),
    'interpret-and-limits': outcomeProgressSchema('interpret-and-limits'),
  }),
});

/** Validate and restore browser-saved pilot progress; returns null for legacy or malformed input. */
export function parseLesson1Progress(input: unknown): Lesson1Progress | null {
  const parsed = lesson1ProgressSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export function isLesson1Complete(progress: Lesson1Progress): boolean {
  return (
    progress.outcomes['select-and-read'].independentCredit &&
    progress.outcomes['interpret-and-limits'].independentCredit
  );
}

export function startLesson1Assessment(
  progress: Lesson1Progress,
  outcomeId: Lesson1OutcomeId = progress.activeOutcomeId,
): Lesson1Progress {
  return {
    ...progress,
    assessmentStarted: true,
    activeOutcomeId: outcomeId,
  };
}

export function selectLesson1Outcome(
  progress: Lesson1Progress,
  outcomeId: Lesson1OutcomeId,
): Lesson1Progress {
  return {
    ...progress,
    activeOutcomeId: outcomeId,
  };
}

export type AssessmentAttemptOutcome = {
  readonly passed: boolean;
  readonly earnedCredit: boolean;
  readonly feedback: string;
  readonly progress: Lesson1Progress;
};

export function submitLesson1Assessment(
  progress: Lesson1Progress,
  outcomeId: 'select-and-read',
  submission: SelectAndReadSubmission,
): AssessmentAttemptOutcome;
export function submitLesson1Assessment(
  progress: Lesson1Progress,
  outcomeId: 'interpret-and-limits',
  submission: InterpretAndLimitsSubmission,
): AssessmentAttemptOutcome;
export function submitLesson1Assessment(
  progress: Lesson1Progress,
  outcomeId: Lesson1OutcomeId,
  submission: SelectAndReadSubmission | InterpretAndLimitsSubmission,
): AssessmentAttemptOutcome {
  const current = progress.outcomes[outcomeId];
  const eligibility = current.itemEligibility[current.activeItemId] ?? 'coached-practice';
  const result = gradeLesson1Submission(current.activeItemId, submission);
  const canEarnCredit = eligibility === 'eligible';
  const earnedCredit = result.passed && canEarnCredit;
  const independentCredit = current.independentCredit || earnedCredit;

  const feedback =
    result.passed && !canEarnCredit
      ? `${result.feedback} This item was already marked as practice, so complete an uncoached replacement item to earn independent credit.`
      : result.feedback;

  const nextProgress: Lesson1Progress = {
    ...progress,
    assessmentStarted: true,
    activeOutcomeId: outcomeId,
    outcomes: {
      ...progress.outcomes,
      [outcomeId]: {
        ...current,
        independentCredit,
        attempts: current.attempts + 1,
      },
    },
  };

  return {
    passed: result.passed,
    earnedCredit,
    feedback,
    progress: nextProgress,
  };
}
