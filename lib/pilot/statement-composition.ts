/** Lesson 1 Composed Widgets: the blocks the Tutor may compose from Trent's
 * reviewed FY 2025-26 / FY 2024-25 consolidated figures, and the maths behind
 * each block. A block names only reviewed line keys and years; every value is
 * computed here from `trent-accounts.ts`, never taken from the model. */

import {
  TRENT_BALANCE_SHEET_CONSOLIDATED,
  TRENT_CASH_FLOW_CONSOLIDATED,
  TRENT_SCOPE,
  TRENT_UNIT,
  formatCroreNumber,
  type CentiCrore,
  type LineKind,
  type TrentStatementKey,
  type TrentStatementRow,
  type TrentYear,
} from './trent-accounts';
import { reviewedStatements } from './widget-contract';

// ---- What each block shows, computed from the reviewed data ----

/** One reviewed figure as a block shows it. */
export type BlockFigure = {
  readonly key: string;
  readonly label: string;
  readonly kind: LineKind;
  readonly valueCentiCrore: CentiCrore;
  readonly display: string;
};

export type BlockSource = { readonly label: string; readonly url: string };

function rowOf(rows: readonly TrentStatementRow[], key: string): TrentStatementRow {
  const row = rows.find((entry) => entry.key === key);
  if (!row) throw new Error(`Missing reviewed line ${key}.`);
  return row;
}

function figure(rows: readonly TrentStatementRow[], key: string, year: TrentYear): BlockFigure {
  const row = rowOf(rows, key);
  const value = row.values[year];
  if (value === null) throw new Error(`Reviewed line ${key} has no value for ${year}.`);
  return { key, label: row.label, kind: row.kind, valueCentiCrore: value, display: formatCroreNumber(value) };
}

export type BalanceCheckView = {
  readonly year: TrentYear;
  readonly periodLabel: string;
  readonly assets: BlockFigure;
  readonly liabilities: BlockFigure;
  readonly equity: BlockFigure;
  /** Computed here from the two figures above. */
  readonly liabilitiesPlusEquity: BlockFigure;
  readonly equation: string;
  readonly balances: boolean;
  readonly scope: string;
  readonly unit: string;
  readonly source: BlockSource;
};

/** Assets = liabilities + equity at the close of one reviewed year. */
export function resolveBalanceCheck(year: TrentYear): BalanceCheckView {
  const sheet = TRENT_BALANCE_SHEET_CONSOLIDATED;
  const assets = figure(sheet.rows, 'total-assets', year);
  const liabilities = figure(sheet.rows, 'total-liabilities', year);
  const equity = figure(sheet.rows, 'total-equity', year);
  const sum = liabilities.valueCentiCrore + equity.valueCentiCrore;
  return {
    year,
    periodLabel: sheet.periodLabels[year],
    assets,
    liabilities,
    equity,
    liabilitiesPlusEquity: { key: 'liabilities-plus-equity', label: 'Liabilities + equity', kind: 'derived', valueCentiCrore: sum, display: formatCroreNumber(sum) },
    equation: `${assets.display} = ${liabilities.display} + ${equity.display}`,
    balances: assets.valueCentiCrore === sum,
    scope: TRENT_SCOPE,
    unit: TRENT_UNIT,
    source: { label: sheet.sourceLabel, url: sheet.sourceUrl },
  };
}

/** One step of the cash walk: a total starts from zero, a change from where the walk stands. */
export type CashWalkStep = {
  readonly key: string;
  readonly label: string;
  readonly kind: 'total' | 'change';
  readonly valueCentiCrore: CentiCrore;
  readonly display: string;
};

export type CashWalkView = {
  readonly year: TrentYear;
  readonly periodLabel: string;
  readonly steps: readonly CashWalkStep[];
  /** Opening cash plus every reported movement, computed here. */
  readonly closing: BlockFigure;
  /** Cash and cash equivalents on the balance sheet at the same close. */
  readonly balanceSheetCash: BlockFigure;
  /** The balance sheet's date for that close, as in "As at 31 March 2026". */
  readonly balanceSheetPeriodLabel: string;
  readonly reconciles: boolean;
  readonly scope: string;
  readonly unit: string;
  readonly sources: { readonly cashFlow: BlockSource; readonly balanceSheet: BlockSource };
};

const cashWalkMovements = [
  ['operating-cash', 'Operating activities'],
  ['investing-cash', 'Investing activities'],
  ['financing-cash', 'Financing activities'],
  ['fx-effect', 'Exchange effect'],
  ['acquisition-cash', 'Cash taken over on acquisition'],
] as const;

/** Opening cash, each signed movement the cash flow statement reports for the
 * year, then closing cash. A movement with no reported value is left out. */
export function resolveCashWalk(year: TrentYear): CashWalkView {
  const cash = TRENT_CASH_FLOW_CONSOLIDATED;
  const sheet = TRENT_BALANCE_SHEET_CONSOLIDATED;
  const opening = figure(cash.rows, 'opening-cash', year);
  const steps: CashWalkStep[] = [{ key: opening.key, label: 'Opening cash', kind: 'total', valueCentiCrore: opening.valueCentiCrore, display: opening.display }];
  let closingValue = opening.valueCentiCrore;
  for (const [key, label] of cashWalkMovements) {
    const value = rowOf(cash.rows, key).values[year];
    if (value === null) continue;
    closingValue += value;
    steps.push({ key, label, kind: 'change', valueCentiCrore: value, display: formatCroreNumber(value, { signed: true }) });
  }
  const closing: BlockFigure = { key: 'closing-cash', label: 'Closing cash', kind: 'derived', valueCentiCrore: closingValue, display: formatCroreNumber(closingValue) };
  steps.push({ key: closing.key, label: closing.label, kind: 'total', valueCentiCrore: closingValue, display: closing.display });
  const balanceSheetCash = figure(sheet.rows, 'cash-and-equivalents', year);
  return {
    year,
    periodLabel: cash.periodLabels[year],
    steps,
    closing,
    balanceSheetCash,
    balanceSheetPeriodLabel: sheet.periodLabels[year],
    reconciles: closingValue === balanceSheetCash.valueCentiCrore,
    scope: TRENT_SCOPE,
    unit: TRENT_UNIT,
    sources: {
      cashFlow: { label: cash.sourceLabel, url: cash.sourceUrl },
      balanceSheet: { label: sheet.sourceLabel, url: sheet.sourceUrl },
    },
  };
}

/** Column and period wording per statement: a balance sheet is a date, the others a year. */
const statementWording = {
  balance: {
    years: { '2025': '31 March 2025', '2026': '31 March 2026' },
    both: 'As at 31 March 2025 and 31 March 2026',
  },
  income: {
    years: { '2025': 'FY 2024–25', '2026': 'FY 2025–26' },
    both: 'Years ended 31 March 2025 and 31 March 2026',
  },
  cash: {
    years: { '2025': 'FY 2024–25', '2026': 'FY 2025–26' },
    both: 'Years ended 31 March 2025 and 31 March 2026',
  },
} as const satisfies Record<TrentStatementKey, { years: Record<TrentYear, string>; both: string }>;

/** Years always read left to right in time. */
const chronological = (years: readonly TrentYear[]): TrentYear[] =>
  (['2025', '2026'] as const).filter((year) => years.includes(year));

export type BlockCell = {
  readonly year: TrentYear;
  readonly valueCentiCrore: CentiCrore | null;
  readonly display: string;
  readonly negative: boolean;
};

export type BlockRow = {
  readonly key: string;
  readonly label: string;
  readonly kind: LineKind;
  readonly kindLabel: 'Reported' | 'Derived';
  readonly cells: readonly BlockCell[];
};

export type StatementLinesView = {
  readonly statement: TrentStatementKey;
  readonly title: string;
  readonly years: readonly TrentYear[];
  readonly columns: readonly { readonly key: string; readonly label: string }[];
  readonly rows: readonly BlockRow[];
  readonly periodLabel: string;
  readonly caption: string;
  readonly scope: string;
  readonly unit: string;
  readonly source: BlockSource;
};

function resolveRows(statement: TrentStatementKey, lines: readonly string[], years: readonly TrentYear[]): BlockRow[] {
  const { rows } = reviewedStatements[statement];
  return lines.map((key) => {
    const row: TrentStatementRow = rowOf(rows, key);
    return {
      key,
      label: row.label,
      kind: row.kind,
      kindLabel: row.kind === 'reported' ? 'Reported' : 'Derived',
      cells: years.map((year) => {
        const value = row.values[year];
        return value === null
          ? { year, valueCentiCrore: null, display: '—', negative: false }
          : { year, valueCentiCrore: value, display: formatCroreNumber(value, { signed: row.signed }), negative: value < 0 };
      }),
    };
  });
}

function statementFrame(statement: TrentStatementKey, years: readonly TrentYear[]) {
  const data = reviewedStatements[statement];
  const periodLabel = years.length === 2 ? statementWording[statement].both : data.periodLabels[years[0]];
  return {
    statement,
    title: data.title,
    periodLabel,
    caption: `${data.title} · ${periodLabel} · ${data.issuer} · ${data.scope} · ${data.unit}`,
    scope: data.scope,
    unit: data.unit,
    source: { label: data.sourceLabel, url: data.sourceUrl },
  };
}

/** Chosen reviewed lines of one statement, for one year or both. */
export function resolveStatementLines(block: { statement: TrentStatementKey; lines: readonly string[]; years: readonly TrentYear[] }): StatementLinesView {
  const years = chronological(block.years);
  return {
    ...statementFrame(block.statement, years),
    years,
    columns: years.map((year) => ({ key: year, label: statementWording[block.statement].years[year] })),
    rows: resolveRows(block.statement, block.lines, years),
  };
}

export type YearCompareRow = BlockRow & {
  /** 2026 less 2025; none when either year has no value. */
  readonly change: { readonly valueCentiCrore: CentiCrore | null; readonly display: string; readonly negative: boolean };
};

export type YearCompareView = Omit<StatementLinesView, 'rows'> & { readonly rows: readonly YearCompareRow[] };

/** Chosen reviewed lines of one statement in two columns, with the change between them. */
export function resolveYearCompare(block: { statement: TrentStatementKey; lines: readonly string[] }): YearCompareView {
  const years: TrentYear[] = ['2025', '2026'];
  return {
    ...statementFrame(block.statement, years),
    years,
    columns: [...years.map((year) => ({ key: year, label: statementWording[block.statement].years[year] })), { key: 'change', label: 'Change' }],
    rows: resolveRows(block.statement, block.lines, years).map((row) => {
      const [earlier, later] = row.cells.map((cell) => cell.valueCentiCrore);
      const change = earlier === null || later === null ? null : later - earlier;
      return {
        ...row,
        change: change === null
          ? { valueCentiCrore: null, display: '—', negative: false }
          : { valueCentiCrore: change, display: formatCroreNumber(change, { signed: true }), negative: change < 0 },
      };
    }),
  };
}
