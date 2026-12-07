/** Lesson 1 Composed Widgets: the blocks the Tutor may compose from Trent's
 * reviewed FY 2025-26 / FY 2024-25 consolidated figures, and the maths behind
 * each block. A block names only reviewed line keys and years; every value is
 * computed here from `trent-accounts.ts`, never taken from the model. */

import type { Spec } from '@json-render/core';
import { z } from 'zod';
import { pilotLesson1Catalog } from './statement-widget';
import {
  TRENT_BALANCE_SHEET_CONSOLIDATED,
  TRENT_CASH_FLOW_CONSOLIDATED,
  TRENT_SCOPE,
  TRENT_UNIT,
  formatCroreNumber,
  fiscalYearLabels,
  shortStatementNames,
  type CentiCrore,
  type LineKind,
  type TrentStatementKey,
  type TrentStatementRow,
  type TrentYear,
} from './trent-accounts';
import {
  maxBlockLines,
  maxCompositionLeaves,
  reviewedStatements,
  statementLines,
  statementPresets,
  statementScenarioId,
  statementWidgetId,
  statementYears,
} from './widget-contract';

// ---- What the Tutor may request ----

const statement = z.enum(statementPresets);
const year = z.enum(statementYears);
const lines = z.array(z.enum(statementLines)).min(1).max(maxBlockLines);
const leaf = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('statement-lines'), statement, lines, years: z.array(year).min(1).max(2) }),
  z.strictObject({ kind: z.literal('balance-check') }),
  z.strictObject({ kind: z.literal('cash-walk') }),
  z.strictObject({ kind: z.literal('year-compare'), statement, lines }),
]);
export type StatementCompositionLeaf = z.infer<typeof leaf>;
const block = z.union([leaf, z.strictObject({ kind: z.literal('group'), children: z.array(leaf).min(1).max(maxCompositionLeaves) })]);
export type StatementCompositionBlock = z.infer<typeof block>;

type LeafOf<K extends StatementCompositionLeaf['kind']> = Extract<StatementCompositionLeaf, { readonly kind: K }>;
/** What one block kind is: its plain words, the catalog component that draws it, whether it
 * shows the Widget's year (which the learner can switch), and the statements and years it
 * reads at that year. */
type BlockKind<Leaf> = {
  readonly words: (leaf: Leaf) => string;
  readonly component: 'StatementLines' | 'BalanceCheck' | 'CashWalk' | 'YearCompare';
  readonly showsYear: boolean;
  readonly reads: (leaf: Leaf, year: TrentYear | null) => { statements: TrentStatementKey[]; years: TrentYear[] };
};
const blockKinds: { readonly [K in StatementCompositionLeaf['kind']]: BlockKind<LeafOf<K>> } = {
  'statement-lines': {
    words: (leaf) => `${shortStatementNames[leaf.statement]} lines`,
    component: 'StatementLines',
    showsYear: false,
    reads: (leaf) => ({ statements: [leaf.statement], years: [...leaf.years] }),
  },
  'balance-check': {
    words: () => 'balance check',
    component: 'BalanceCheck',
    showsYear: true,
    reads: (_, shown) => ({ statements: ['balance'], years: shown ? [shown] : [] }),
  },
  'cash-walk': {
    words: () => 'cash walk',
    component: 'CashWalk',
    showsYear: true,
    reads: (_, shown) => ({ statements: ['cash', 'balance'], years: shown ? [shown] : [] }),
  },
  'year-compare': {
    words: (leaf) => `${shortStatementNames[leaf.statement]} year compare`,
    component: 'YearCompare',
    showsYear: false,
    reads: (leaf) => ({ statements: [leaf.statement], years: ['2025', '2026'] }),
  },
};
/** The table entry for a block's own kind. */
const kindOf = <Leaf extends StatementCompositionLeaf>(leaf: Leaf) => blockKinds[leaf.kind] as unknown as BlockKind<Leaf>;
const showsYear = (leaf: StatementCompositionLeaf) => blockKinds[leaf.kind].showsYear;
/** The blocks of a composition with each group's children in its place. */
export const leavesOf = (blocks: readonly StatementCompositionBlock[]) => blocks.flatMap((entry) => (entry.kind === 'group' ? entry.children : [entry]));
/** The statements a block reads, and the years it shows at the learner's year. */
export const statementBlockReads = (leaf: StatementCompositionLeaf, shown: TrentYear | null) => kindOf(leaf).reads(leaf, shown);

/** Same type and parameters, whatever order the lines or years were named in. */
function leafIdentity(leaf: StatementCompositionLeaf): string {
  const sorted = (values: readonly string[]) => [...values].sort().join('+');
  return [leaf.kind, 'statement' in leaf ? leaf.statement : '', 'lines' in leaf ? sorted(leaf.lines) : '', 'years' in leaf ? sorted(leaf.years) : ''].join(':');
}

function linesAreReviewed(leaf: StatementCompositionLeaf): boolean {
  if (!('lines' in leaf)) return true;
  const rows = reviewedStatements[leaf.statement].rows;
  const years: readonly TrentYear[] = 'years' in leaf ? leaf.years : ['2025', '2026'];
  return new Set(leaf.lines).size === leaf.lines.length &&
    (!('years' in leaf) || new Set(leaf.years).size === leaf.years.length) &&
    leaf.lines.every((key) => rows.some((row) => row.key === key && years.some((shown) => row.values[shown] !== null)));
}

export const statementCompositionRequest = z.strictObject({
  kind: z.literal('composed'),
  widgetId: z.literal(statementWidgetId),
  scenarioId: z.literal(statementScenarioId),
  /** Required exactly when a balance check or cash walk is present: the year they open on. */
  year: year.optional(),
  blocks: z.array(block).min(1).max(maxCompositionLeaves),
}).refine(({ blocks, year: openingYear }) => {
  const leaves = leavesOf(blocks);
  const identities = leaves.map(leafIdentity);
  return leaves.length <= maxCompositionLeaves &&
    new Set(identities).size === identities.length &&
    leaves.every(linesAreReviewed) &&
    (openingYear !== undefined) === leaves.some(showsYear);
});
export type StatementComposedSelection = z.infer<typeof statementCompositionRequest>;

/** A Lesson 1 Composed Widget, told apart from Lesson 2's by its Widget. */
export function isStatementComposition(request: { readonly kind: string }): request is StatementComposedSelection {
  return request.kind === 'composed' && 'widgetId' in request && request.widgetId === statementWidgetId;
}

/** The learner's committed input: the year the balance check and cash walk show,
 * or null when the composition has neither. Switching it marks the Widget changed. */
export type ComposedStatementInputs = { readonly year: TrentYear | null };

export function composedStatementInputs(selection: StatementComposedSelection): ComposedStatementInputs {
  return { year: selection.year ?? null };
}

/** Whether the composition has a year for the learner to switch. */
export function compositionShowsYear(selection: StatementComposedSelection): boolean {
  return leavesOf(selection.blocks).some(showsYear);
}

/** Exact identity: the same blocks in the same order with the same opening year. */
export function statementCompositionKey(selection: StatementComposedSelection): string {
  const leafKey = (leaf: StatementCompositionLeaf) =>
    [leaf.kind, 'statement' in leaf ? leaf.statement : '', 'lines' in leaf ? leaf.lines.join('+') : '', 'years' in leaf ? leaf.years.join('+') : ''].join(':');
  const blockKey = (entry: StatementCompositionBlock) => (entry.kind === 'group' ? `group(${entry.children.map(leafKey).join(',')})` : leafKey(entry));
  return [selection.kind, selection.widgetId, selection.scenarioId, selection.year ?? '', ...selection.blocks.map(blockKey)].join('|');
}


/** Plain words for the blocks, as in "a Composed Widget of balance check and cash walk". */
export function describeStatementComposition(selection: StatementComposedSelection): string {
  const names = leavesOf(selection.blocks).map((leaf) => kindOf(leaf).words(leaf));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
}

/** Compile only the validated arrangement, at the learner's year, into app-owned renderer elements. */
export function buildComposedStatementSpec(selection: StatementComposedSelection, inputs: ComposedStatementInputs): Spec {
  const elements: Spec['elements'] = { root: { type: 'Group', props: {}, children: [] } };
  let count = 0;
  function add(entry: StatementCompositionBlock, parent: string) {
    const id = `block-${++count}`;
    elements[parent].children!.push(id);
    if (entry.kind === 'group') {
      elements[id] = { type: 'Group', props: {}, children: [] };
      entry.children.forEach((child) => add(child, id));
      return;
    }
    const { kind, ...parameters } = entry;
    if (showsYear(entry) && !inputs.year) throw new Error('A balance check or cash walk needs a year.');
    elements[id] = { type: blockKinds[kind].component, props: showsYear(entry) ? { year: inputs.year } : parameters, children: [] };
  }
  selection.blocks.forEach((entry) => add(entry, 'root'));
  const spec: Spec = { root: 'root', elements };
  if (!pilotLesson1Catalog.validate(spec).success) throw new Error('Invalid composed Widget.');
  return spec;
}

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
    years: fiscalYearLabels,
    both: 'Years ended 31 March 2025 and 31 March 2026',
  },
  cash: {
    years: fiscalYearLabels,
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
