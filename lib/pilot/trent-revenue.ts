import {
  TRENT_ISSUER,
  TRENT_SCOPE,
  TRENT_UNIT,
  formatCrore,
  type CentiCrore,
  type LineKind,
} from './trent-accounts';

export type TrentRevenueDisclosure = {
  readonly key: string;
  readonly label: string;
  readonly kind: LineKind;
  readonly periodOrDate: string;
  readonly amountCentiCrore: CentiCrore;
  readonly formatted: string;
  readonly role: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
  readonly note?: string;
};

const TRENT_POLICY_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=217';
const TRENT_NOTES_10_12_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=225';
const TRENT_NOTE_26_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=228';
const TRENT_PL_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213';

const purchasesCentiCrore: CentiCrore = 1149689;
const inventoryAdjustmentCentiCrore: CentiCrore = 23218;
const derivedSubtotalCentiCrore: CentiCrore = purchasesCentiCrore - inventoryAdjustmentCentiCrore;

if (derivedSubtotalCentiCrore !== 1126471) {
  throw new Error('Trent derived merchandise-cost subtotal mismatch.');
}

const netTradeReceivablesCentiCrore: CentiCrore = 5114;
const incomeReceivedInAdvanceCentiCrore: CentiCrore = 669;
const closingInventoryCentiCrore: CentiCrore = 228901;

export const TRENT_REVENUE_FILING = {
  issuer: TRENT_ISSUER,
  scope: TRENT_SCOPE,
  unit: TRENT_UNIT,
  sources: {
    policy: {
      label: 'Trent Annual Report FY 2025–26 · Consolidated accounting policies · PDF p. 217 (printed pp. 338–339)',
      url: TRENT_POLICY_URL,
    },
    receivablesAndAdvances: {
      label: 'Trent Annual Report FY 2025–26 · Notes 10 and 12 · PDF p. 225 (printed pp. 354–355)',
      url: TRENT_NOTES_10_12_URL,
    },
    merchandiseCostNote: {
      label: 'Trent Annual Report FY 2025–26 · Note 26 · PDF p. 228 (printed pp. 360–361)',
      url: TRENT_NOTE_26_URL,
    },
    profitAndLoss: {
      label: 'Trent Annual Report FY 2025–26 · Statement of profit and loss · PDF p. 213 (printed p. 331)',
      url: TRENT_PL_URL,
    },
  },
  merchandiseCostCalculation: {
    purchasesCentiCrore,
    inventoryAdjustmentCentiCrore,
    derivedSubtotalCentiCrore,
  },
  disclosures: [
    {
      key: 'net-trade-receivables',
      label: 'Net trade receivables',
      kind: 'reported',
      periodOrDate: 'As at 31 March 2026',
      amountCentiCrore: netTradeReceivablesCentiCrore,
      formatted: formatCrore(netTradeReceivablesCentiCrore),
      role: 'Asset — unpaid amounts customers owe after goods transfer',
      sourceUrl: TRENT_NOTES_10_12_URL,
      sourceLabel: 'Note 10 · PDF p. 225 (printed p. 354)',
      note: 'Group closing balance; does not identify individual invoices or collection dates.',
    },
    {
      key: 'income-received-in-advance',
      label: 'Income received in advance',
      kind: 'reported',
      periodOrDate: 'As at 31 March 2026',
      amountCentiCrore: incomeReceivedInAdvanceCentiCrore,
      formatted: formatCrore(incomeReceivedInAdvanceCentiCrore),
      role: 'Liability — customer cash collected before Trent delivers goods',
      sourceUrl: TRENT_NOTES_10_12_URL,
      sourceLabel: 'Note 12 · PDF p. 225 (printed p. 355)',
      note: 'Group closing obligation; not an individual customer order advance.',
    },
    {
      key: 'purchases-stock-in-trade',
      label: 'Purchases of stock-in-trade',
      kind: 'reported',
      periodOrDate: 'Year ended 31 March 2026',
      amountCentiCrore: purchasesCentiCrore,
      formatted: formatCrore(purchasesCentiCrore),
      role: 'Merchandise acquired for resale during the year',
      sourceUrl: TRENT_PL_URL,
      sourceLabel: 'Statement of profit and loss · PDF p. 213 (printed p. 331)',
    },
    {
      key: 'inventory-adjustment',
      label: 'Inventory adjustment (deducted)',
      kind: 'reported',
      periodOrDate: 'Year ended 31 March 2026',
      amountCentiCrore: inventoryAdjustmentCentiCrore,
      formatted: formatCrore(inventoryAdjustmentCentiCrore),
      role: 'Reported inventory-change adjustment deducted from purchases',
      sourceUrl: TRENT_NOTE_26_URL,
      sourceLabel: 'Note 26 & Statement of profit and loss · PDF p. 228 / p. 213',
      note: 'Unsold merchandise stays in inventory rather than entering this year’s cost of goods sold.',
    },
    {
      key: 'derived-merchandise-cost',
      label: 'Derived merchandise-cost subtotal',
      kind: 'derived',
      periodOrDate: 'Year ended 31 March 2026',
      amountCentiCrore: derivedSubtotalCentiCrore,
      formatted: formatCrore(derivedSubtotalCentiCrore),
      role: 'Derived subtotal: ₹11,496.89 crore purchases less ₹232.18 crore inventory adjustment',
      sourceUrl: TRENT_NOTE_26_URL,
      sourceLabel: 'Derived from Statement of profit and loss & Note 26 · PDF pp. 213, 228',
      note: 'Derived calculation, not a separate reported subtotal line, not cash paid to suppliers, and not a single order’s cost.',
    },
    {
      key: 'closing-inventory',
      label: 'Inventories held at close',
      kind: 'reported',
      periodOrDate: 'As at 31 March 2026',
      amountCentiCrore: closingInventoryCentiCrore,
      formatted: formatCrore(closingInventoryCentiCrore),
      role: 'Asset — unsold merchandise still held on 31 March 2026',
      sourceUrl: TRENT_PL_URL,
      sourceLabel: 'Balance sheet · PDF p. 213 (printed p. 330)',
    },
  ] satisfies readonly TrentRevenueDisclosure[],
  limits: [
    'Trent’s ₹51.14 crore net trade receivables and ₹6.69 crore income received in advance are consolidated closing balances on 31 March 2026; neither identifies a particular customer order or payment date.',
    'The ₹11,264.71 crore figure is a derived merchandise-cost subtotal (₹11,496.89 crore purchases of stock-in-trade less ₹232.18 crore inventory adjustment), not cash paid to suppliers or an individual item’s cost.',
    'Paying a supplier does not by itself create cost of sales: unsold goods remain inventory on the balance sheet until delivered to customers in a sale, when related cost is recognized with revenue.',
    'Ordinary retail goods recognize revenue at a point in time when control passes; some service or long-term contracts recognize revenue over time instead.',
  ],
} as const;

export const HYPOTHETICAL_ORDER_AMOUNT_RUPEES = 100 as const;
export const HYPOTHETICAL_ORDER_UNIT = '₹ (rupees)' as const;
export const HYPOTHETICAL_CUTOFF_LABEL = 'Close of 31 March' as const;

export type SaleCutoffScenarioId =
  | 'delivery-31-mar-payment-2-apr'
  | 'delivery-31-mar-payment-30-mar'
  | 'delivery-2-apr-payment-30-mar';

export type OrderTimelineStep = {
  readonly date: string;
  readonly eventType: 'delivery' | 'payment' | 'cutoff';
  readonly title: string;
  readonly detail: string;
};

export type HypotheticalSaleScenario = {
  readonly id: SaleCutoffScenarioId;
  readonly label: string;
  readonly deliveryDate: '31 March' | '2 April';
  readonly paymentDate: '30 March' | '2 April';
  readonly cutoffLabel: typeof HYPOTHETICAL_CUTOFF_LABEL;
  readonly amountRupees: typeof HYPOTHETICAL_ORDER_AMOUNT_RUPEES;
  readonly unit: typeof HYPOTHETICAL_ORDER_UNIT;
  readonly isHypothetical: true;
  readonly revenueAtCutoffRupees: number;
  readonly receivableAtCutoffRupees: number;
  readonly receiptAtCutoffRupees: number;
  readonly advanceAtCutoffRupees: number;
  readonly initialAdvanceBeforeDeliveryRupees: number;
  readonly relatedCostRecognizedAtCutoff: boolean;
  readonly goodsHeldAtCutoff: boolean;
  readonly relatedCostAmountRupees: null;
  readonly relatedCostTiming: string;
  readonly inventoryStatusAtCutoff: string;
  readonly laterEvent: string;
  readonly comparisonInsight: string;
  readonly timeline: readonly OrderTimelineStep[];
};

const rupeesFormat = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Format whole-rupee hypothetical order amounts cleanly, never using ₹ crore. */
export function formatRupees(amount: number): string {
  const sign = amount < 0 ? '−' : '';
  return `${sign}₹${rupeesFormat.format(Math.abs(amount))}`;
}

type ScenarioConfig = {
  readonly id: SaleCutoffScenarioId;
  readonly label: string;
  readonly deliveryDate: '31 March' | '2 April';
  readonly paymentDate: '30 March' | '2 April';
};

const scenarioConfigs: readonly ScenarioConfig[] = [
  {
    id: 'delivery-31-mar-payment-2-apr',
    label: '31 March delivery / 2 April payment',
    deliveryDate: '31 March',
    paymentDate: '2 April',
  },
  {
    id: 'delivery-31-mar-payment-30-mar',
    label: '31 March delivery / 30 March payment',
    deliveryDate: '31 March',
    paymentDate: '30 March',
  },
  {
    id: 'delivery-2-apr-payment-30-mar',
    label: '2 April delivery / 30 March payment',
    deliveryDate: '2 April',
    paymentDate: '30 March',
  },
];

function computeScenario(config: ScenarioConfig): HypotheticalSaleScenario {
  const amount = HYPOTHETICAL_ORDER_AMOUNT_RUPEES;
  const deliveryOnOrBeforeCutoff = config.deliveryDate === '31 March';
  const paymentOnOrBeforeCutoff = config.paymentDate === '30 March';

  const receiptAtCutoffRupees = paymentOnOrBeforeCutoff ? amount : 0;
  const revenueAtCutoffRupees = deliveryOnOrBeforeCutoff ? amount : 0;
  const receivableAtCutoffRupees =
    deliveryOnOrBeforeCutoff && !paymentOnOrBeforeCutoff ? amount : 0;
  const advanceAtCutoffRupees =
    !deliveryOnOrBeforeCutoff && paymentOnOrBeforeCutoff ? amount : 0;
  const initialAdvanceBeforeDeliveryRupees = paymentOnOrBeforeCutoff ? amount : 0;
  const relatedCostRecognizedAtCutoff = deliveryOnOrBeforeCutoff;
  const goodsHeldAtCutoff = !deliveryOnOrBeforeCutoff;

  if (deliveryOnOrBeforeCutoff && !paymentOnOrBeforeCutoff) {
    return {
      ...config,
      cutoffLabel: HYPOTHETICAL_CUTOFF_LABEL,
      amountRupees: amount,
      unit: HYPOTHETICAL_ORDER_UNIT,
      isHypothetical: true,
      revenueAtCutoffRupees,
      receivableAtCutoffRupees,
      receiptAtCutoffRupees,
      advanceAtCutoffRupees,
      initialAdvanceBeforeDeliveryRupees,
      relatedCostRecognizedAtCutoff,
      goodsHeldAtCutoff,
      relatedCostAmountRupees: null,
      relatedCostTiming: 'Related cost recognized in March (on delivery; no cost rupee amount invented)',
      inventoryStatusAtCutoff: 'Delivered to customer on 31 March (removed from inventory)',
      laterEvent:
        'April collection clears the ₹100 receivable and adds ₹100 cash, with no second sale.',
      comparisonInsight:
        'Delivery fixes revenue and related cost in March; the 2 April payment settles the trade receivable rather than moving the sale into April.',
      timeline: [
        {
          date: '31 March',
          eventType: 'delivery',
          title: 'Delivery transfers control',
          detail:
            'Goods transfer to the customer: recognize ₹100 March revenue, record a ₹100 trade receivable, and recognize related merchandise cost.',
        },
        {
          date: '31 March',
          eventType: 'cutoff',
          title: 'Close of 31 March cutoff',
          detail:
            'Incremental position: ₹100 revenue, ₹100 receivable, ₹0 cash receipt, ₹0 advance liability, related cost recognized in March.',
        },
        {
          date: '2 April',
          eventType: 'payment',
          title: 'Later April settlement',
          detail:
            'Customer pays ₹100: April collection clears the ₹100 receivable and adds ₹100 cash without creating a second sale.',
        },
      ],
    };
  }

  if (deliveryOnOrBeforeCutoff && paymentOnOrBeforeCutoff) {
    return {
      ...config,
      cutoffLabel: HYPOTHETICAL_CUTOFF_LABEL,
      amountRupees: amount,
      unit: HYPOTHETICAL_ORDER_UNIT,
      isHypothetical: true,
      revenueAtCutoffRupees,
      receivableAtCutoffRupees,
      receiptAtCutoffRupees,
      advanceAtCutoffRupees,
      initialAdvanceBeforeDeliveryRupees,
      relatedCostRecognizedAtCutoff,
      goodsHeldAtCutoff,
      relatedCostAmountRupees: null,
      relatedCostTiming: 'Related cost recognized in March (on delivery; no cost rupee amount invented)',
      inventoryStatusAtCutoff: 'Delivered to customer on 31 March (removed from inventory)',
      laterEvent:
        'On 30 March the ₹100 receipt creates an advance; 31 March delivery settles it into ₹100 revenue, leaving ₹0 receivable and ₹0 remaining advance at cutoff.',
      comparisonInsight:
        'Moving payment alone (from 2 April to 30 March while keeping 31 March delivery fixed) shifts cash into March and briefly creates a 30 March advance, while revenue and related cost remain in March.',
      timeline: [
        {
          date: '30 March',
          eventType: 'payment',
          title: 'Customer pays before delivery',
          detail:
            'Company receives ₹100 cash and records a ₹100 customer advance liability while it still owes the goods.',
        },
        {
          date: '31 March',
          eventType: 'delivery',
          title: 'Delivery settles the obligation',
          detail:
            'Goods transfer on 31 March: releases the ₹100 advance into ₹100 March revenue and recognizes related merchandise cost.',
        },
        {
          date: '31 March',
          eventType: 'cutoff',
          title: 'Close of 31 March cutoff',
          detail:
            'Incremental position: ₹100 cash received, ₹100 revenue, ₹0 receivable, ₹0 remaining advance, related cost recognized in March.',
        },
      ],
    };
  }

  return {
    ...config,
    cutoffLabel: HYPOTHETICAL_CUTOFF_LABEL,
    amountRupees: amount,
    unit: HYPOTHETICAL_ORDER_UNIT,
    isHypothetical: true,
    revenueAtCutoffRupees,
    receivableAtCutoffRupees,
    receiptAtCutoffRupees,
    advanceAtCutoffRupees,
    initialAdvanceBeforeDeliveryRupees,
    relatedCostRecognizedAtCutoff,
    goodsHeldAtCutoff,
    relatedCostAmountRupees: null,
    relatedCostTiming:
      '₹0 recognized in March — goods stay in inventory until 2 April delivery',
    inventoryStatusAtCutoff: 'Unsold goods still held in inventory on 31 March',
    laterEvent:
      '2 April delivery releases the ₹100 advance liability and recognizes the ₹100 sale and related cost in April.',
    comparisonInsight:
      'Moving delivery beyond cutoff (to 2 April while keeping payment on 30 March) leaves a ₹100 advance liability and goods held in inventory at 31 March.',
    timeline: [
      {
        date: '30 March',
        eventType: 'payment',
        title: 'Customer pays before cutoff',
        detail:
          'Company receives ₹100 cash and records a ₹100 customer advance liability because goods have not been delivered yet.',
      },
      {
        date: '31 March',
        eventType: 'cutoff',
        title: 'Close of 31 March cutoff',
        detail:
          'Incremental position: ₹100 cash receipt, ₹100 advance liability, ₹0 revenue, ₹0 related cost; goods remain held in inventory.',
      },
      {
        date: '2 April',
        eventType: 'delivery',
        title: 'Later April delivery',
        detail:
          'Control transfers on 2 April: releases the ₹100 advance and recognizes the ₹100 sale and related merchandise cost in April.',
      },
    ],
  };
}

const computedScenarios = scenarioConfigs.map(computeScenario);

export function listHypotheticalSaleScenarios(): readonly HypotheticalSaleScenario[] {
  return computedScenarios;
}

export function getHypotheticalSaleScenario(id: SaleCutoffScenarioId): HypotheticalSaleScenario {
  const found = computedScenarios.find((scenario) => scenario.id === id);
  if (!found) {
    throw new Error(`Unknown hypothetical sale scenario: ${id}`);
  }
  return found;
}
