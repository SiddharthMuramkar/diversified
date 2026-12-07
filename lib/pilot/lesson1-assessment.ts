import { z } from 'zod';
import {
  applyOutcomeSubmission,
  applyCompletedCoaching,
  canCoachOutcome,
  buildOutcomeProgressSchema,
  commonPilotScopes,
  commonPilotUnits,
  initialOutcomeProgress,
  type ChoiceOption,
  type ItemEligibility,
  type PilotAssessmentProgress,
  type PilotAttemptOutcome,
  type PilotOutcomeProgress,
} from './assessment-core';
import {
  gradeLesson1Submission,
  type InterpretAndLimitsSubmission,
  type Lesson1Submission,
  type SelectAndReadSubmission,
} from './lesson1-assessment-keys';

export type {
  ChoiceOption,
  InterpretAndLimitsSubmission,
  ItemEligibility,
  Lesson1Submission,
  SelectAndReadSubmission,
};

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

export type PublicSelectAndReadItem = {
  readonly id: string;
  readonly outcomeId: 'select-and-read';
  readonly outcomeTitle: string;
  readonly prompt: string;
  readonly variant: 'initial' | 'replacement';
  readonly rowLabels: readonly [string, string, string];
  readonly reasonLegend: string;
  readonly reasons: readonly ChoiceOption[];
};

export type PublicInterpretAndLimitsItem = {
  readonly id: string;
  readonly outcomeId: 'interpret-and-limits';
  readonly outcomeTitle: string;
  readonly prompt: string;
  readonly variant: 'initial' | 'replacement';
  readonly answerLegend: string;
  readonly answers: readonly ChoiceOption[];
  readonly measuresLegend: string;
  readonly measuresReasons: readonly ChoiceOption[];
  readonly limitsLegend: string;
  readonly limitsReasons: readonly ChoiceOption[];
};

export type PublicAssessmentItem = PublicSelectAndReadItem | PublicInterpretAndLimitsItem;

export type Lesson1OutcomeProgress = PilotOutcomeProgress;

export type Lesson1Progress = PilotAssessmentProgress<
  Lesson1OutcomeId,
  typeof PILOT_LESSON1_ASSESSMENT_VERSION
>;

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
  scopes: commonPilotScopes,
  units: commonPilotUnits,
} as const satisfies Record<string, readonly ChoiceOption[]>;

export const interpretAndLimitsFieldOptions = {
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
} as const satisfies Record<string, readonly ChoiceOption[]>;

const itemCatalog: Readonly<{
  'select-and-read': readonly PublicSelectAndReadItem[];
  'interpret-and-limits': readonly PublicInterpretAndLimitsItem[];
}> = {
  'select-and-read': [
    {
      id: 'select-and-read-v1-a',
      outcomeId: 'select-and-read',
      outcomeTitle: 'Select and read a statement',
      prompt:
        'Show me how much merchandise DMart held, the profit it earned and the cash its operations generated. For each, identify the statement, line, time and unit.',
      variant: 'initial',
      rowLabels: [
        '1. Merchandise DMart held',
        '2. Profit DMart earned',
        '3. Cash DMart’s operations generated',
      ],
      reasonLegend: '5. Why do their dates and periods differ?',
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
    },
    {
      id: 'select-and-read-v1-b',
      outcomeId: 'select-and-read',
      outcomeTitle: 'Select and read a statement',
      prompt:
        'A colleague labels those three filing lines ‘inventory bought this year’, ‘cash on hand’ and ‘profit’. Correct each caption and show where to verify it.',
      variant: 'replacement',
      rowLabels: [
        '1. Line mislabelled ‘inventory bought this year’',
        '2. Line mislabelled ‘profit’',
        '3. Line mislabelled ‘cash on hand’',
      ],
      reasonLegend: '5. How do those three captions confuse stock and flow?',
      reasons: [
        {
          id: 'correct-captions-and-stock-vs-flow',
          label:
            'Inventories are merchandise still held on 31 March 2026 (not goods bought during the year), net operating cash flow is cash generated over the year (not cash held on 31 March), and total profit measures period earnings.',
        },
        {
          id: 'all-year-flows',
          label:
            'Only ‘profit’ needs changing because inventories and cash on hand are both period flows from the year ended 31 March 2026.',
        },
        {
          id: 'cash-and-profit-identical',
          label:
            '‘Cash on hand’ and ‘profit’ mean the same cash earned during the year, while inventories measure purchases over the year.',
        },
      ],
    },
    {
      id: 'select-and-read-v1-c',
      outcomeId: 'select-and-read',
      outcomeTitle: 'Select and read a statement',
      prompt:
        'A dashboard labels DMart merchandise as annual purchases, earnings as cash, and operating cash as money in the bank. Correct the three captions using the filing.',
      variant: 'replacement',
      rowLabels: [
        '1. Merchandise labelled annual purchases',
        '2. Earnings labelled cash',
        '3. Operating cash labelled money in the bank',
      ],
      reasonLegend: '5. Why does the dashboard confuse balances and flows?',
      reasons: [
        {
          id: 'all-year-flows',
          label:
            'Annual purchases and merchandise held are both full-year flows, so the dashboard needs no correction.',
        },
        {
          id: 'cash-and-profit-identical',
          label:
            'Earnings and operating cash are both cash on hand at year-end, and merchandise held measures how much was purchased.',
        },
        {
          id: 'dashboard-snapshot-and-flows',
          label:
            'Inventories are merchandise still held on 31 March 2026 (not goods bought during the year), net operating cash flow is cash generated over the year (not cash held on 31 March), and total profit measures period earnings.',
        },
      ],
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
      answerLegend: '1. Conclusion on interchangeability, market value, and forecasts',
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
      measuresLegend: '3. Why can’t revenue, profit, operating cash, and closing cash be swapped?',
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
      limitsLegend: '4. Why don’t historical statements establish market value or guarantee future profit?',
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
    },
    {
      id: 'interpret-and-limits-v1-b',
      outcomeId: 'interpret-and-limits',
      outcomeTitle: 'Interpret the measures and their limits',
      prompt:
        'An investor calls DMart’s sales ‘earnings’, treats operating cash as the whole change in cash and uses last year’s profit as a valuation and forecast. Use the filing to correct those claims.',
      variant: 'replacement',
      answerLegend: '1. Which correction addresses all three claims?',
      answers: [
        {
          id: 'correct-all-three-investor-claims',
          label:
            'All three claims fail: sales come before expenses, operating cash omits investing/financing/other reconciling cash flows, and historical profit alone gives neither market value nor a forecast.',
        },
        {
          id: 'profit-equals-operating-cash',
          label:
            'Sales differ from earnings, but operating cash is the whole change in cash and historical profit values the company.',
        },
        {
          id: 'predicts-value-and-earnings',
          label:
            'Sales and operating cash differ from total cash change, yet last year’s profit establishes today’s valuation and next year’s earnings.',
        },
      ],
      measuresLegend: '3. How do sales, operating cash, and the total change in cash differ in DMart’s filing?',
      measuresReasons: [
        {
          id: 'sales-operating-cash-and-reconciling-flows-differ',
          label:
            'Revenue precedes related expenses and profit measures period earnings, while operating cash covers operating receipts and payments only—investing, financing, and other reconciling flows also affect closing cash.',
        },
        {
          id: 'operating-cash-is-total-change',
          label:
            'Sales equal profit after expenses, and operating cash equals the whole change in closing cash.',
        },
      ],
      limitsLegend: '4. Why can’t last year’s profit serve as a valuation and forecast?',
      limitsReasons: [
        {
          id: 'last-year-profit-neither-values-nor-forecasts',
          label:
            'Audited consolidated results report historical aggregates; alone they establish neither today’s market value nor future earnings.',
        },
        {
          id: 'market-value-equals-equity',
          label:
            'Audited profit multiplied by ten directly gives market value and next year’s guaranteed earnings.',
        },
      ],
    },
    {
      id: 'interpret-and-limits-v1-c',
      outcomeId: 'interpret-and-limits',
      outcomeTitle: 'Interpret the measures and their limits',
      prompt:
        'A board briefing uses sales as net earnings, operating receipts less payments as the entire cash movement, and a past profit figure as proof of share value and future earnings. Correct the briefing using DMart’s statements.',
      variant: 'replacement',
      answerLegend: '1. Which correction addresses all three claims?',
      answers: [
        {
          id: 'profit-equals-operating-cash',
          label:
            'Sales differ from earnings, but operating cash is the whole change in cash and historical profit values the company.',
        },
        {
          id: 'predicts-value-and-earnings',
          label:
            'Sales and operating cash differ from total cash change, yet last year’s profit establishes today’s valuation and next year’s earnings.',
        },
        {
          id: 'correct-board-briefing',
          label:
            'All three claims fail: sales come before expenses, operating cash omits investing/financing/other reconciling cash flows, and historical profit alone gives neither market value nor a forecast.',
        },
      ],
      measuresLegend: '3. How do sales, operating cash, and the total change in cash differ in DMart’s filing?',
      measuresReasons: [
        {
          id: 'operating-cash-is-total-change',
          label:
            'Sales equal profit after expenses, and operating cash equals the whole change in closing cash.',
        },
        {
          id: 'sales-earnings-and-cash-reconciliation',
          label:
            'Revenue precedes related expenses and profit measures period earnings, while operating cash covers operating receipts and payments only—investing, financing, and other reconciling flows also affect closing cash.',
        },
      ],
      limitsLegend: '4. Why can’t last year’s profit serve as a valuation and forecast?',
      limitsReasons: [
        {
          id: 'market-value-equals-equity',
          label:
            'Audited profit multiplied by ten directly gives market value and next year’s guaranteed earnings.',
        },
        {
          id: 'past-figures-not-market-or-forecast',
          label:
            'Audited consolidated results report historical aggregates; alone they establish neither today’s market value nor future earnings.',
        },
      ],
    },
  ],
};

export const outcomeOrder: readonly Lesson1OutcomeId[] = [
  'select-and-read',
  'interpret-and-limits',
];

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
      'select-and-read': initialOutcomeProgress(itemCatalog['select-and-read'][0].id),
      'interpret-and-limits': initialOutcomeProgress(itemCatalog['interpret-and-limits'][0].id),
    },
  };
}

const lesson1ProgressSchema = z.strictObject({
  version: z.literal(PILOT_LESSON1_ASSESSMENT_VERSION),
  assessmentStarted: z.boolean(),
  activeOutcomeId: z.enum(['select-and-read', 'interpret-and-limits']),
  outcomes: z.strictObject({
    'select-and-read': buildOutcomeProgressSchema(itemCatalog['select-and-read'].map((item) => item.id)),
    'interpret-and-limits': buildOutcomeProgressSchema(itemCatalog['interpret-and-limits'].map((item) => item.id)),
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

export type AssessmentAttemptOutcome = PilotAttemptOutcome<Lesson1Progress>;

export function submitLesson1Assessment(
  progress: Lesson1Progress,
  outcomeId: Lesson1OutcomeId,
  submission: Lesson1Submission,
): AssessmentAttemptOutcome {
  return applyOutcomeSubmission(progress, outcomeId, (activeItemId) =>
    gradeLesson1Submission(activeItemId, submission),
  );
}

export function coachLesson1Item(
  progress: Lesson1Progress,
  outcomeId: Lesson1OutcomeId,
  itemId: string,
): Lesson1Progress {
  return applyCompletedCoaching(progress, outcomeId, itemId, itemCatalog[outcomeId].map((item) => item.id));
}

export function canCoachLesson1Item(progress: Lesson1Progress): boolean {
  const outcomeId = progress.activeOutcomeId;
  return progress.assessmentStarted &&
    canCoachOutcome(progress.outcomes[outcomeId], itemCatalog[outcomeId].map((item) => item.id));
}
