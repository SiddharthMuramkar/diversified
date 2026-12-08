export type CentiCrore = number;
export type TrentYear = '2026' | '2025';
export type TrentStatementKey = 'balance' | 'income' | 'cash';
export type LineKind = 'reported' | 'derived';

/** Each reviewed year as the fiscal year it closes. */
export const fiscalYearLabels: Readonly<Record<TrentYear, string>> = { '2025': 'FY 2024–25', '2026': 'FY 2025–26' };
/** Each statement's name, as a title, and in a sentence. */
export const statementNames: Readonly<Record<TrentStatementKey, string>> = { balance: 'Balance sheet', income: 'Income statement', cash: 'Cash flow statement' };
export const shortStatementNames: Readonly<Record<TrentStatementKey, string>> = { balance: 'balance sheet', income: 'income statement', cash: 'cash flow' };

export type TrentStatementRow = {
  readonly key: string;
  readonly group: string;
  readonly label: string;
  readonly kind: LineKind;
  readonly values: Readonly<Record<TrentYear, CentiCrore | null>>;
  readonly signed?: boolean;
  readonly emphasis?: 'total' | 'key';
  readonly note?: string;
};

type BalanceInputs = {
  readonly assets: CentiCrore;
  readonly inventory: CentiCrore;
  readonly cash: CentiCrore;
  readonly liabilities: CentiCrore;
  readonly equity: CentiCrore;
};

type IncomeInputs = {
  readonly revenue: CentiCrore;
  readonly totalProfit: CentiCrore;
};

type CashFlowInputs = {
  readonly operating: CentiCrore;
  readonly investing: CentiCrore;
  readonly financing: CentiCrore;
  readonly fxEffect: CentiCrore;
  readonly acquisitionCash: CentiCrore | null;
  readonly openingCash: CentiCrore;
};

export const TRENT_ISSUER = 'Trent Limited' as const;
export const TRENT_SCOPE = 'Consolidated · Audited' as const;
export const TRENT_UNIT = '₹ crore' as const;
const TRENT_BS_PL_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213';
const TRENT_CF_URL = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=215';

const balanceInputs: Readonly<Record<TrentYear, BalanceInputs>> = {
  '2026': {
    assets: 1172858,
    inventory: 228901,
    cash: 28136,
    liabilities: 462062,
    equity: 710796,
  },
  '2025': {
    assets: 941964,
    inventory: 204505,
    cash: 33847,
    liabilities: 383628,
    equity: 558336,
  },
};

const incomeInputs: Readonly<Record<TrentYear, IncomeInputs>> = {
  '2026': {
    revenue: 2007421,
    totalProfit: 172133,
  },
  '2025': {
    revenue: 1713461,
    totalProfit: 153441,
  },
};

const cashFlowInputs: Readonly<Record<TrentYear, CashFlowInputs>> = {
  '2026': {
    operating: 266762,
    investing: -157836,
    financing: -114761,
    fxEffect: 124,
    acquisitionCash: null,
    openingCash: 33847,
  },
  '2025': {
    operating: 166090,
    investing: -92367,
    financing: -69367,
    fxEffect: -4,
    acquisitionCash: 40,
    openingCash: 29455,
  },
};

function computeBalanceTotals(input: BalanceInputs) {
  const otherAssets = input.assets - input.inventory - input.cash;
  const liabilitiesAndEquity = input.liabilities + input.equity;
  if (liabilitiesAndEquity !== input.assets) {
    throw new Error(`Trent balance sheet does not reconcile: ${input.assets} !== ${liabilitiesAndEquity}`);
  }
  return {
    assets: input.assets,
    inventory: input.inventory,
    cash: input.cash,
    otherAssets,
    liabilities: input.liabilities,
    equity: input.equity,
    liabilitiesAndEquity,
  };
}

function computeCashFlowTotals(input: CashFlowInputs, expectedClosingCash: CentiCrore) {
  const netChangeFromFourLines = input.operating + input.investing + input.financing + input.fxEffect;
  const closingCash = input.openingCash + netChangeFromFourLines + (input.acquisitionCash ?? 0);
  if (closingCash !== expectedClosingCash) {
    throw new Error(`Trent closing cash ${closingCash} does not match balance sheet ${expectedClosingCash}`);
  }
  return {
    ...input,
    netChangeFromFourLines,
    closingCash,
  };
}

const numberFormat2 = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const numberFormat0 = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function formatCroreParts(
  value: CentiCrore,
  options: { decimals?: 0 | 2; signed?: boolean } = {},
): { sign: string; magnitude: string } {
  const { decimals = 2, signed = false } = options;
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  const abs = Math.abs(value);
  const magnitude =
    decimals === 0
      ? numberFormat0.format(Math.round(abs / 100))
      : numberFormat2.format(abs / 100);
  return { sign, magnitude };
}

/** Format exact hundredths-of-a-crore as plain tabular text (without currency/unit). */
export function formatCroreNumber(
  value: CentiCrore,
  options?: { decimals?: 0 | 2; signed?: boolean },
): string {
  const { sign, magnitude } = formatCroreParts(value, options);
  return `${sign}${magnitude}`;
}

/** Format exact hundredths-of-a-crore as ₹X crore, rounding only when requested for display. */
export function formatCrore(
  value: CentiCrore,
  options?: { decimals?: 0 | 2; signed?: boolean },
): string {
  const { sign, magnitude } = formatCroreParts(value, options);
  return `${sign}₹${magnitude} crore`;
}

const balanceTotals = {
  '2026': computeBalanceTotals(balanceInputs['2026']),
  '2025': computeBalanceTotals(balanceInputs['2025']),
} as const;

const incomeTotals = incomeInputs;

const cashFlowTotals = {
  '2026': computeCashFlowTotals(cashFlowInputs['2026'], balanceTotals['2026'].cash),
  '2025': computeCashFlowTotals(cashFlowInputs['2025'], balanceTotals['2025'].cash),
} as const;

if (cashFlowTotals['2025'].closingCash !== cashFlowTotals['2026'].openingCash) {
  throw new Error('Trent 2025 closing cash must equal 2026 opening cash.');
}

export const TRENT_BALANCE_SHEET_CONSOLIDATED = {
  key: 'balance' as const,
  title: 'Balance sheet',
  issuer: TRENT_ISSUER,
  scope: TRENT_SCOPE,
  unit: TRENT_UNIT,
  periodType: 'date' as const,
  periodLabels: {
    '2026': 'As at 31 March 2026',
    '2025': 'As at 31 March 2025',
  },
  sourceUrl: TRENT_BS_PL_URL,
  sourceLabel: 'Trent Annual Report FY 2025–26 · PDF p. 213 (printed pp. 330–331)',
  headline: 'Assets = Liabilities + Equity',
  equationCheck: {
    '2026': `${formatCroreNumber(balanceTotals['2026'].assets)} = ${formatCroreNumber(balanceTotals['2026'].liabilities)} + ${formatCroreNumber(balanceTotals['2026'].equity)}`,
    '2025': `${formatCroreNumber(balanceTotals['2025'].assets)} = ${formatCroreNumber(balanceTotals['2025'].liabilities)} + ${formatCroreNumber(balanceTotals['2025'].equity)}`,
  },
  summaryValues: {
    '2026': `${formatCroreNumber(balanceTotals['2026'].assets)} = ${formatCroreNumber(balanceTotals['2026'].liabilities)} + ${formatCroreNumber(balanceTotals['2026'].equity)}`,
    '2025': `${formatCroreNumber(balanceTotals['2025'].assets)} = ${formatCroreNumber(balanceTotals['2025'].liabilities)} + ${formatCroreNumber(balanceTotals['2025'].equity)}`,
  },
  note: 'A balance sheet is a snapshot on one date: what Trent owned, what it owed, and owners’ equity at close.',
  rows: [
    {
      key: 'inventory',
      group: 'Assets',
      label: 'Inventories',
      kind: 'reported',
      values: { '2026': balanceTotals['2026'].inventory, '2025': balanceTotals['2025'].inventory },
    },
    {
      key: 'cash-and-equivalents',
      group: 'Assets',
      label: 'Cash and cash equivalents',
      kind: 'reported',
      values: { '2026': balanceTotals['2026'].cash, '2025': balanceTotals['2025'].cash },
    },
    {
      key: 'other-assets',
      group: 'Assets',
      label: 'Other assets (remaining non-current and current)',
      kind: 'derived',
      values: { '2026': balanceTotals['2026'].otherAssets, '2025': balanceTotals['2025'].otherAssets },
      note: 'Derived from Total assets minus Inventories and Cash and cash equivalents.',
    },
    {
      key: 'total-assets',
      group: 'Assets',
      label: 'Total assets',
      kind: 'reported',
      emphasis: 'total',
      values: { '2026': balanceTotals['2026'].assets, '2025': balanceTotals['2025'].assets },
    },
    {
      key: 'total-liabilities',
      group: 'Liabilities and equity',
      label: 'Total liabilities (non-current + current)',
      kind: 'derived',
      values: { '2026': balanceTotals['2026'].liabilities, '2025': balanceTotals['2025'].liabilities },
      note: 'Derived subtotal summing non-current and current liabilities (equals Total assets minus Total equity).',
    },
    {
      key: 'total-equity',
      group: 'Liabilities and equity',
      label: 'Total equity',
      kind: 'reported',
      values: { '2026': balanceTotals['2026'].equity, '2025': balanceTotals['2025'].equity },
    },
    {
      key: 'total-liabilities-and-equity',
      group: 'Liabilities and equity',
      label: 'Total liabilities and equity',
      kind: 'derived',
      emphasis: 'key',
      values: {
        '2026': balanceTotals['2026'].liabilitiesAndEquity,
        '2025': balanceTotals['2025'].liabilitiesAndEquity,
      },
      note: 'Derived check: Total liabilities + Total equity equals Total assets.',
    },
  ] satisfies readonly TrentStatementRow[],
};

export const TRENT_INCOME_STATEMENT_CONSOLIDATED = {
  key: 'income' as const,
  title: 'Income statement',
  issuer: TRENT_ISSUER,
  scope: TRENT_SCOPE,
  unit: TRENT_UNIT,
  periodType: 'period' as const,
  periodLabels: {
    '2026': 'Year ended 31 March 2026',
    '2025': 'Year ended 31 March 2025',
  },
  sourceUrl: TRENT_BS_PL_URL,
  sourceLabel: 'Trent Annual Report FY 2025–26 · PDF p. 213 (printed pp. 330–331)',
  headline: 'Total profit for the year',
  summaryValues: {
    '2026': formatCrore(incomeTotals['2026'].totalProfit),
    '2025': formatCrore(incomeTotals['2025'].totalProfit),
  },
  note: 'An income statement adds up sales, costs, other income, and tax over a full year. Revenue is not profit, and profit is not a count of cash collected.',
  rows: [
    {
      key: 'revenue',
      group: 'Performance over the year',
      label: 'Revenue from operations',
      kind: 'reported',
      values: { '2026': incomeTotals['2026'].revenue, '2025': incomeTotals['2025'].revenue },
    },
    {
      key: 'total-profit',
      group: 'Performance over the year',
      label: 'Total profit for the year',
      kind: 'reported',
      emphasis: 'key',
      values: { '2026': incomeTotals['2026'].totalProfit, '2025': incomeTotals['2025'].totalProfit },
    },
  ] satisfies readonly TrentStatementRow[],
};

export const TRENT_CASH_FLOW_CONSOLIDATED = {
  key: 'cash' as const,
  title: 'Cash flow statement',
  issuer: TRENT_ISSUER,
  scope: TRENT_SCOPE,
  unit: TRENT_UNIT,
  periodType: 'period' as const,
  periodLabels: {
    '2026': 'Year ended 31 March 2026',
    '2025': 'Year ended 31 March 2025',
  },
  sourceUrl: TRENT_CF_URL,
  sourceLabel: 'Trent Annual Report FY 2025–26 · PDF p. 215 (printed pp. 334–335)',
  headline: 'Net change in cash from the four lines',
  summaryValues: {
    '2026': formatCrore(cashFlowTotals['2026'].netChangeFromFourLines, { signed: true }),
    '2025': formatCrore(cashFlowTotals['2025'].netChangeFromFourLines, { signed: true }),
  },
  note: 'Cash flows cover the year. In FY 2025–26, operations generated +₹2,667.62 crore, while investing, financing, and exchange movements left a −₹57.11 crore net change, bringing ₹338.47 crore opening cash (FY 2024–25 closing cash) down to ₹281.36 crore.',
  rows: [
    {
      key: 'operating-cash',
      group: 'Cash movements over the year',
      label: 'Net cash from operating activities',
      kind: 'reported',
      signed: true,
      values: { '2026': cashFlowTotals['2026'].operating, '2025': cashFlowTotals['2025'].operating },
    },
    {
      key: 'investing-cash',
      group: 'Cash movements over the year',
      label: 'Net cash used in investing activities',
      kind: 'reported',
      signed: true,
      values: { '2026': cashFlowTotals['2026'].investing, '2025': cashFlowTotals['2025'].investing },
    },
    {
      key: 'financing-cash',
      group: 'Cash movements over the year',
      label: 'Net cash used in financing activities',
      kind: 'reported',
      signed: true,
      values: { '2026': cashFlowTotals['2026'].financing, '2025': cashFlowTotals['2025'].financing },
    },
    {
      key: 'fx-effect',
      group: 'Cash movements over the year',
      label: 'Effect of exchange fluctuation on translation reserve',
      kind: 'reported',
      signed: true,
      values: { '2026': cashFlowTotals['2026'].fxEffect, '2025': cashFlowTotals['2025'].fxEffect },
    },
    {
      key: 'net-change',
      group: 'Cash reconciliation',
      label: 'Net change from the four lines above',
      kind: 'derived',
      signed: true,
      emphasis: 'total',
      values: {
        '2026': cashFlowTotals['2026'].netChangeFromFourLines,
        '2025': cashFlowTotals['2025'].netChangeFromFourLines,
      },
      note: 'Derived sum of operating, investing, financing, and exchange fluctuation.',
    },
    {
      key: 'acquisition-cash',
      group: 'Cash reconciliation',
      label: 'Additional cash taken over on acquisition',
      kind: 'reported',
      signed: true,
      values: {
        '2026': cashFlowTotals['2026'].acquisitionCash,
        '2025': cashFlowTotals['2025'].acquisitionCash,
      },
    },
    {
      key: 'opening-cash',
      group: 'Cash reconciliation',
      label: 'Opening cash and cash equivalents',
      kind: 'reported',
      values: {
        '2026': cashFlowTotals['2026'].openingCash,
        '2025': cashFlowTotals['2025'].openingCash,
      },
    },
    {
      key: 'closing-cash',
      group: 'Cash reconciliation',
      label: 'Closing cash and cash equivalents',
      kind: 'derived',
      emphasis: 'key',
      values: {
        '2026': cashFlowTotals['2026'].closingCash,
        '2025': cashFlowTotals['2025'].closingCash,
      },
      note: 'Derived sum of opening cash, net change, and acquisition cash; matches the Balance sheet closing cash.',
    },
  ] satisfies readonly TrentStatementRow[],
};

export function getTrentStatement(key: 'balance', year?: TrentYear): typeof TRENT_BALANCE_SHEET_CONSOLIDATED & {
  periodLabel: string;
  totals: (typeof balanceTotals)[TrentYear];
};
export function getTrentStatement(key: 'income', year?: TrentYear): typeof TRENT_INCOME_STATEMENT_CONSOLIDATED & {
  periodLabel: string;
  totals: (typeof incomeTotals)[TrentYear];
};
export function getTrentStatement(key: 'cash', year?: TrentYear): typeof TRENT_CASH_FLOW_CONSOLIDATED & {
  periodLabel: string;
  totals: (typeof cashFlowTotals)[TrentYear];
};
export function getTrentStatement(key: TrentStatementKey, year: TrentYear = '2026') {
  switch (key) {
    case 'balance':
      return {
        ...TRENT_BALANCE_SHEET_CONSOLIDATED,
        periodLabel: TRENT_BALANCE_SHEET_CONSOLIDATED.periodLabels[year],
        totals: balanceTotals[year],
      };
    case 'income':
      return {
        ...TRENT_INCOME_STATEMENT_CONSOLIDATED,
        periodLabel: TRENT_INCOME_STATEMENT_CONSOLIDATED.periodLabels[year],
        totals: incomeTotals[year],
      };
    case 'cash':
      return {
        ...TRENT_CASH_FLOW_CONSOLIDATED,
        periodLabel: TRENT_CASH_FLOW_CONSOLIDATED.periodLabels[year],
        totals: cashFlowTotals[year],
      };
  }
}
