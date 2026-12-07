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
  gradeLesson2Submission,
  type AccountForBothOrdersSubmission,
  type DisclosureLocator,
  type Lesson2Submission,
  type MatchCostToSaleSubmission,
} from './lesson2-assessment-keys';

export type {
  AccountForBothOrdersSubmission,
  ChoiceOption,
  DisclosureLocator,
  ItemEligibility,
  Lesson2Submission,
  MatchCostToSaleSubmission,
};

export const PILOT_LESSON2_ID = 'when-a-sale-counts' as const;
export const PILOT_LESSON2_ASSESSMENT_VERSION = 1 as const;
export const PILOT_LESSON2_PROGRESS_KEY = `diversify-pilot-progress:${PILOT_LESSON2_ID}:v${PILOT_LESSON2_ASSESSMENT_VERSION}`;

const DMART_ANNUAL_REPORT_BASE =
  'https://api.dmartindia.com/corporate/content/file/v1/6/rvLE0R717OBzm1QTDEgeGFRi1784796038/Annual%20Report%202025-26.pdf';

export const DMART_LESSON2_SOURCES = {
  issuer: 'Avenue Supermarts Limited (DMart)',
  scope: 'Consolidated · Audited',
  unit: '₹ crore',
  links: {
    note54: {
      id: 'note-54',
      label: 'DMart Annual Report FY 2025–26 · Consolidated Note 54 (PDF p. 248)',
      url: `${DMART_ANNUAL_REPORT_BASE}#page=248`,
    },
    note25: {
      id: 'note-25',
      label: 'DMart Annual Report FY 2025–26 · Consolidated Note 25 (PDF p. 226)',
      url: `${DMART_ANNUAL_REPORT_BASE}#page=226`,
    },
    note29: {
      id: 'note-29',
      label: 'DMart Annual Report FY 2025–26 · Consolidated Note 29 (PDF p. 227)',
      url: `${DMART_ANNUAL_REPORT_BASE}#page=227`,
    },
  },
} as const;

export type Lesson2OutcomeId = 'account-for-both-orders' | 'match-cost-to-sale';
export type Lesson2ItemEligibility = ItemEligibility;
export type Lesson2ChoiceOption = ChoiceOption;

export type PublicAccountForBothOrdersItem = {
  readonly id: string;
  readonly outcomeId: 'account-for-both-orders';
  readonly outcomeTitle: string;
  readonly prompt: string;
  readonly variant: 'initial' | 'replacement';
  readonly cutoffLegend: string;
  readonly cutoffOptions: readonly Lesson2ChoiceOption[];
  readonly rowLabels: readonly [string, string, string];
  readonly reasonLegend: string;
  readonly reasonOptions: readonly Lesson2ChoiceOption[];
};

export type PublicMatchCostToSaleItem = {
  readonly id: string;
  readonly outcomeId: 'match-cost-to-sale';
  readonly outcomeTitle: string;
  readonly prompt: string;
  readonly variant: 'initial' | 'replacement';
  readonly costAnswerLegend: string;
  readonly costAnswerOptions: readonly Lesson2ChoiceOption[];
  readonly disclosureRowLabel: string;
  readonly reasonLegend: string;
  readonly reasonOptions: readonly Lesson2ChoiceOption[];
};

export type PublicLesson2AssessmentItem =
  | PublicAccountForBothOrdersItem
  | PublicMatchCostToSaleItem;

export type Lesson2OutcomeProgress = PilotOutcomeProgress;

export type Lesson2Progress = PilotAssessmentProgress<
  Lesson2OutcomeId,
  typeof PILOT_LESSON2_ASSESSMENT_VERSION
>;

export const lesson2FieldOptions = {
  notes: [
    { id: 'note-54', label: 'Consolidated Note 54 (Revenue from contracts with customers)' },
    { id: 'note-25', label: 'Consolidated Note 25 (Trade receivables)' },
    { id: 'note-29', label: 'Consolidated Note 29 (Changes in inventories of stock-in-trade)' },
    { id: 'cash-flow', label: 'Consolidated cash flow statement' },
  ],
  lines: [
    { id: 'goods-revenue-point-in-time', label: 'Goods revenue recognized at a point in time' },
    { id: 'trade-receivables', label: 'Trade receivables' },
    { id: 'customer-advances', label: 'Customer advances' },
    { id: 'inventory-change-adjustment', label: 'Changes in inventories of stock-in-trade (inventory-change disclosure)' },
    { id: 'operating-cash', label: 'Net cash generated from operating activities' },
  ],
  times: [
    { id: 'as-at-31-march-2026', label: 'As at 31 March 2026 (closing balance)' },
    { id: 'year-ended-31-march-2026', label: 'Year ended 31 March 2026 (full year)' },
  ],
  scopes: commonPilotScopes,
  units: commonPilotUnits,
} as const satisfies Record<string, readonly Lesson2ChoiceOption[]>;

const itemCatalog: Readonly<{
  'account-for-both-orders': readonly PublicAccountForBothOrdersItem[];
  'match-cost-to-sale': readonly PublicMatchCostToSaleItem[];
}> = {
  'account-for-both-orders': [
    {
      id: 'account-for-both-orders-v1-a',
      outcomeId: 'account-for-both-orders',
      outcomeTitle: 'Account for both event orders',
      prompt:
        'Hypothetically, DMart delivers one order on 31 March, paid 2 April, and takes payment on 31 March for a second order delivered 2 April. What is outstanding at cutoff and what does April settle? Which disclosures support your reasoning?',
      variant: 'initial',
      cutoffLegend: '1. What is outstanding at 31 March cutoff and what does April settle?',
      cutoffOptions: [
        {
          id: 'march-delivery-receivable-and-march-receipt-advance',
          label:
            'Order 1 leaves a trade receivable at 31 March alongside March revenue, and 2 April collection converts it to cash with no second sale. Order 2 leaves cash received and a customer advance liability at 31 March, and 2 April delivery releases the advance into April revenue.',
        },
        {
          id: 'both-count-in-march-revenue',
          label:
            'Both orders count as March revenue because DMart either delivered or collected cash by 31 March; April collection records a second sale.',
        },
        {
          id: 'cash-basis-counts-only-march-receipt',
          label:
            'Order 1 waits for April revenue when cash arrives, while Order 2 counts as March revenue as soon as the 31 March payment arrives.',
        },
        {
          id: 'march-delivery-creates-advance',
          label:
            'Order 1 creates a customer advance at 31 March because payment is pending, while Order 2 creates a trade receivable until delivered.',
        },
      ],
      rowLabels: [
        '2a. Goods revenue recognized at a point in time',
        '2b. Customer balance owed after delivery',
        '2c. Customer payment received before delivery',
      ],
      reasonLegend: '4. Why does control decide revenue timing, and what can these disclosures not show?',
      reasonOptions: [
        {
          id: 'control-sets-revenue-and-disclosures-are-aggregates',
          label:
            'Control passing first creates revenue and a receivable (later cleared to cash on collection); payment first creates cash and an advance obligation (released into revenue when control passes). These consolidated disclosures report group totals and cannot establish an individual receipt date or total customer cash collections.',
        },
        {
          id: 'cash-collection-sets-revenue',
          label:
            'Cash receipt always sets the revenue period, and Note 54 lists the exact receipt date and cash total collected from every customer order.',
        },
        {
          id: 'receivables-equal-customer-advances',
          label:
            'Trade receivables and customer advances are interchangeable year-end assets, and Note 25 shows total annual customer cash collections.',
        },
      ],
    },
    {
      id: 'account-for-both-orders-v1-b',
      outcomeId: 'account-for-both-orders',
      outcomeTitle: 'Account for both event orders',
      prompt:
        'At a hypothetical 30 June close, match a 29 June receipt for 3 July delivery and a 29 June delivery collected 3 July to the right balances and revenue periods. Relate them to DMart’s disclosures.',
      variant: 'replacement',
      cutoffLegend: '1. Which 30 June balances and revenue periods match both orders?',
      cutoffOptions: [
        {
          id: 'june-receipt-advance-july-revenue-and-june-delivery-receivable',
          label:
            'The 29 June receipt for 3 July delivery sits in cash and customer advances at 30 June and becomes July revenue on delivery; the 29 June delivery collected 3 July earns June revenue with a 30 June trade receivable cleared to cash on 3 July.',
        },
        {
          id: 'both-orders-earn-june-revenue',
          label:
            'Both orders earn June revenue at 30 June because both involve cash or goods moving before month-end, leaving no advance or receivable.',
        },
        {
          id: 'receipt-first-earns-june-delivery-first-earns-july',
          label:
            'The 29 June receipt earns June revenue immediately, while the 29 June delivery waits until 3 July collection to count as July revenue.',
        },
      ],
      rowLabels: [
        '2a. Goods revenue recognized at a point in time',
        '2b. Customer balance owed after delivery',
        '2c. Customer payment received before delivery',
      ],
      reasonLegend: '4. How do DMart’s disclosures support this classification and what are their limits?',
      reasonOptions: [
        {
          id: 'control-at-june-vs-july-and-aggregate-limits',
          label:
            'Delivery transfers control to earn revenue and create a receivable until collected, whereas early payment creates a customer advance obligation released when control passes in July. Consolidated notes report annual revenue and year-end balances only—never individual receipt dates or total customer cash collections.',
        },
        {
          id: 'cash-collection-sets-revenue',
          label:
            'Revenue always follows cash collection, and Note 54 provides individual order receipt dates and total cash collected.',
        },
      ],
    },
    {
      id: 'account-for-both-orders-v1-c',
      outcomeId: 'account-for-both-orders',
      outcomeTitle: 'Account for both event orders',
      prompt:
        'At a hypothetical 30 September close, match a 29 September receipt for 3 October delivery and a 29 September delivery collected 3 October to the right balances and revenue periods. Relate them to DMart’s disclosures.',
      variant: 'replacement',
      cutoffLegend: '1. Which 30 September balances and revenue periods match both orders?',
      cutoffOptions: [
        {
          id: 'both-orders-earn-september-revenue',
          label:
            'Both orders earn September revenue at 30 September because both involve cash or goods moving before month-end, leaving no advance or receivable.',
        },
        {
          id: 'receipt-first-earns-september-delivery-first-earns-october',
          label:
            'The 29 September receipt earns September revenue immediately, while the 29 September delivery waits until 3 October collection to count as October revenue.',
        },
        {
          id: 'september-receipt-advance-october-revenue-and-september-delivery-receivable',
          label:
            'The 29 September receipt for 3 October delivery sits in cash and customer advances at 30 September and becomes October revenue on delivery; the 29 September delivery collected 3 October earns September revenue with a 30 September trade receivable cleared to cash on 3 October.',
        },
      ],
      rowLabels: [
        '2a. Goods revenue recognized at a point in time',
        '2b. Customer balance owed after delivery',
        '2c. Customer payment received before delivery',
      ],
      reasonLegend: '4. How do DMart’s disclosures support this classification and what are their limits?',
      reasonOptions: [
        {
          id: 'cash-collection-sets-revenue',
          label:
            'Revenue always follows cash collection, and Note 54 provides individual order receipt dates and total cash collected.',
        },
        {
          id: 'control-at-september-vs-october-and-aggregate-limits',
          label:
            'Delivery transfers control to earn revenue and create a receivable until collected, whereas early payment creates a customer advance obligation released when control passes in October. Consolidated notes report annual revenue and year-end balances only—never individual receipt dates or total customer cash collections.',
        },
      ],
    },
  ],
  'match-cost-to-sale': [
    {
      id: 'match-cost-to-sale-v1-a',
      outcomeId: 'match-cost-to-sale',
      outcomeTitle: 'Match merchandise cost to the sale',
      prompt:
        'Hypothetically, DMart pays its supplier in March and delivers the goods to its customer in April. At March end, where are those goods? When does their cost affect profit, and can you find this particular order’s cost in Note 29?',
      variant: 'initial',
      costAnswerLegend:
        '1. Where are the goods on 31 March, when does cost hit profit, and can Note 29 isolate this order?',
      costAnswerOptions: [
        {
          id: 'held-in-inventory-at-march-cost-in-april-note29-aggregate',
          label:
            'At 31 March, the goods remain in inventory on the balance sheet; their cost affects April profit alongside the April sale; and Note 29 reports aggregate consolidated inventory changes, not this individual order’s cost.',
        },
        {
          id: 'cost-in-march-when-supplier-paid',
          label:
            'Because DMart paid the supplier in March, the goods leave inventory in March and their cost lowers March profit; Note 29 lists the order cost.',
        },
        {
          id: 'no-cost-ever-recorded-after-payment',
          label:
            'The goods stay in inventory in April too, and Note 29 tracks each individual customer order cost separately.',
        },
      ],
      disclosureRowLabel: '2. Supporting DMart consolidated inventory-change disclosure',
      reasonLegend:
        '4. How do supplier payment timing, the reported inventory adjustment, rounding, and aggregate limits fit together?',
      reasonOptions: [
        {
          id: 'cost-matches-revenue-accept-reported-adjustment-and-rounding',
          label:
            'Merchandise still held remains inventory; cost enters profit only in the period of the related revenue, regardless of supplier payment timing. Accept Note 29’s reported inventory adjustment and allow rounding of displayed balances—aggregate disclosures do not establish individual item costs or payment dates.',
        },
        {
          id: 'supplier-payment-creates-cost',
          label:
            'Paying a supplier immediately creates cost of sales, and subtracting rounded balance-sheet lines must match Note 29 to the exact paisa.',
        },
        {
          id: 'note29-tracks-individual-supplier-payments',
          label:
            'Note 29 records individual supplier payment dates and item-level unit costs alongside closing stock.',
        },
      ],
    },
    {
      id: 'match-cost-to-sale-v1-b',
      outcomeId: 'match-cost-to-sale',
      outcomeTitle: 'Match merchandise cost to the sale',
      prompt:
        'Suppose two batches bought on supplier credit are paid for in July. One transfers to customers in June and one remains on the shelf at 30 June. Use the inventory disclosure to place both batches at cutoff and explain what can be inferred about either order.',
      variant: 'replacement',
      costAnswerLegend: '1. Where does each batch belong at 30 June, and what can the disclosure tell you?',
      costAnswerOptions: [
        {
          id: 'june-batch-cost-in-june-shelf-batch-in-inventory-note29-aggregate',
          label:
            'At 30 June, the batch delivered in June has entered June cost of sales alongside June revenue even though paid in July; the shelf batch remains in inventory until sold later. Aggregate disclosures cannot isolate either batch’s exact cost or supplier payment date.',
        },
        {
          id: 'both-wait-for-july-supplier-payment',
          label:
            'Both batches stay in inventory on 30 June and hit July cost of sales when the supplier is paid in July; Note 29 shows each batch’s cost.',
        },
        {
          id: 'both-hit-june-profit-when-bought',
          label:
            'Both batches become June cost of sales as soon as purchased on credit, regardless of whether they are still on the shelf.',
        },
      ],
      disclosureRowLabel: '2. Supporting DMart consolidated inventory-change disclosure',
      reasonLegend:
        '4. Why does supplier payment timing not drive cost, and how should reported adjustments and rounding be read?',
      reasonOptions: [
        {
          id: 'june-delivery-matches-cost-july-payment-separate-and-rounding',
          label:
            'Unsold merchandise remains inventory while cost for delivered goods enters the period of the related sale, independent of July supplier settlement. Accept the reported inventory adjustment and stated rounding of displayed balances; aggregate notes do not reveal item costs or individual payment dates.',
        },
        {
          id: 'supplier-payment-creates-cost',
          label:
            'Supplier credit delays cost recognition until cash leaves in July, and displayed rounded balances must tie without any rounding gap.',
        },
      ],
    },
    {
      id: 'match-cost-to-sale-v1-c',
      outcomeId: 'match-cost-to-sale',
      outcomeTitle: 'Match merchandise cost to the sale',
      prompt:
        'Suppose two batches bought on supplier credit are paid for in October. One transfers to customers in September and one remains on the shelf at 30 September. Use the inventory disclosure to place both batches at cutoff and explain what can be inferred about either order.',
      variant: 'replacement',
      costAnswerLegend: '1. Where does each batch belong at 30 September, and what can the disclosure tell you?',
      costAnswerOptions: [
        {
          id: 'both-wait-for-october-supplier-payment',
          label:
            'Both batches stay in inventory on 30 September and hit October cost of sales when the supplier is paid in October; Note 29 shows each batch’s cost.',
        },
        {
          id: 'both-hit-september-profit-when-bought',
          label:
            'Both batches become September cost of sales as soon as purchased on credit, regardless of whether they are still on the shelf.',
        },
        {
          id: 'september-batch-cost-and-shelf-inventory-note29-aggregate',
          label:
            'At 30 September, the batch delivered in September has entered September cost of sales alongside September revenue even though paid in October; the shelf batch remains in inventory until sold later. Aggregate disclosures cannot isolate either batch’s exact cost or supplier payment date.',
        },
      ],
      disclosureRowLabel: '2. Supporting DMart consolidated inventory-change disclosure',
      reasonLegend:
        '4. Why does supplier payment timing not drive cost, and how should reported adjustments and rounding be read?',
      reasonOptions: [
        {
          id: 'supplier-payment-creates-cost',
          label:
            'Supplier credit delays cost recognition until cash leaves in October, and displayed rounded balances must tie without any rounding gap.',
        },
        {
          id: 'september-sale-october-payment-and-rounding',
          label:
            'Unsold merchandise remains inventory while cost for delivered goods enters the period of the related sale, independent of October supplier settlement. Accept the reported inventory adjustment and stated rounding of displayed balances; aggregate notes do not reveal item costs or individual payment dates.',
        },
      ],
    },
  ],
};

export const lesson2OutcomeOrder: readonly Lesson2OutcomeId[] = [
  'account-for-both-orders',
  'match-cost-to-sale',
];

/** Public descriptors for the active (or initial) items — contains no answer keys. */
export function getLesson2AssessmentItems(
  progress?: Lesson2Progress,
): readonly PublicLesson2AssessmentItem[] {
  return lesson2OutcomeOrder.map((outcomeId) => {
    const candidates = itemCatalog[outcomeId];
    const activeId = progress?.outcomes[outcomeId].activeItemId;
    return candidates.find((item) => item.id === activeId) ?? candidates[0];
  });
}

export function initialLesson2Progress(): Lesson2Progress {
  return {
    version: PILOT_LESSON2_ASSESSMENT_VERSION,
    assessmentStarted: false,
    activeOutcomeId: 'account-for-both-orders',
    outcomes: {
      'account-for-both-orders': initialOutcomeProgress(itemCatalog['account-for-both-orders'][0].id),
      'match-cost-to-sale': initialOutcomeProgress(itemCatalog['match-cost-to-sale'][0].id),
    },
  };
}

const lesson2ProgressSchema = z.strictObject({
  version: z.literal(PILOT_LESSON2_ASSESSMENT_VERSION),
  assessmentStarted: z.boolean(),
  activeOutcomeId: z.enum(['account-for-both-orders', 'match-cost-to-sale']),
  outcomes: z.strictObject({
    'account-for-both-orders': buildOutcomeProgressSchema(
      itemCatalog['account-for-both-orders'].map((item) => item.id),
    ),
    'match-cost-to-sale': buildOutcomeProgressSchema(
      itemCatalog['match-cost-to-sale'].map((item) => item.id),
    ),
  }),
});

/** Validate and restore browser-saved pilot progress; returns null for legacy or malformed input. */
export function parseLesson2Progress(input: unknown): Lesson2Progress | null {
  const parsed = lesson2ProgressSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export function isLesson2Complete(progress: Lesson2Progress): boolean {
  return (
    progress.outcomes['account-for-both-orders'].independentCredit &&
    progress.outcomes['match-cost-to-sale'].independentCredit
  );
}

export function startLesson2Assessment(
  progress: Lesson2Progress,
  outcomeId: Lesson2OutcomeId = progress.activeOutcomeId,
): Lesson2Progress {
  return {
    ...progress,
    assessmentStarted: true,
    activeOutcomeId: outcomeId,
  };
}

export function selectLesson2Outcome(
  progress: Lesson2Progress,
  outcomeId: Lesson2OutcomeId,
): Lesson2Progress {
  return {
    ...progress,
    activeOutcomeId: outcomeId,
  };
}

export type Lesson2AttemptOutcome = PilotAttemptOutcome<Lesson2Progress>;

export function submitLesson2Assessment(
  progress: Lesson2Progress,
  outcomeId: Lesson2OutcomeId,
  submission: Lesson2Submission,
): Lesson2AttemptOutcome {
  return applyOutcomeSubmission(progress, outcomeId, (activeItemId) =>
    gradeLesson2Submission(activeItemId, submission),
  );
}

export function coachLesson2Item(
  progress: Lesson2Progress,
  outcomeId: Lesson2OutcomeId,
  itemId: string,
): Lesson2Progress {
  return applyCompletedCoaching(progress, outcomeId, itemId, itemCatalog[outcomeId].map((item) => item.id));
}

export function canCoachLesson2Item(progress: Lesson2Progress): boolean {
  const outcomeId = progress.activeOutcomeId;
  return progress.assessmentStarted &&
    canCoachOutcome(progress.outcomes[outcomeId], itemCatalog[outcomeId].map((item) => item.id));
}
