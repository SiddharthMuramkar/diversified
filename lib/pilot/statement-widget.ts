import { defineCatalog, type Spec } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';
import {
  TRENT_BALANCE_SHEET_CONSOLIDATED,
  TRENT_CASH_FLOW_CONSOLIDATED,
  TRENT_INCOME_STATEMENT_CONSOLIDATED,
  formatCrore,
  formatCroreNumber,
  type LineKind,
  type TrentStatementKey,
  type TrentStatementRow,
  type TrentYear,
} from './trent-accounts';

import { statementWidgetId, statementScenarioId, statementPresets, statementLines, statementYears, maxBlockLines } from './widget-contract';
export const PREPARED_TRENT_STATEMENT_WIDGET_ID = statementWidgetId;
export const TRENT_STATEMENT_SCENARIO_ID = statementScenarioId;

export const statementWidgetInputsSchema = z.strictObject({
  statement: z.enum(statementPresets),
  compareYears: z.boolean(),
});

export type StatementWidgetInputs = z.infer<typeof statementWidgetInputsSchema>;

export const DEFAULT_STATEMENT_WIDGET_INPUTS: StatementWidgetInputs = {
  statement: 'balance',
  compareYears: false,
};

export const statementOptions: readonly { value: TrentStatementKey; label: string }[] = [
  { value: 'balance', label: 'Balance sheet' },
  { value: 'income', label: 'Income statement' },
  { value: 'cash', label: 'Cash flow statement' },
];

const blockLines = z.array(z.enum(statementLines)).min(1).max(maxBlockLines);
const blockYear = z.enum(statementYears);

const catalog = defineCatalog(schema, {
  components: {
    Group: { props: z.strictObject({}), description: 'Group reviewed Lesson 1 blocks' },
    StatementLines: {
      props: z.strictObject({ statement: z.enum(statementPresets), lines: blockLines, years: z.array(blockYear).min(1).max(2) }),
      description: 'Chosen reviewed lines of one Trent statement, for one year or both',
    },
    BalanceCheck: { props: z.strictObject({ year: blockYear }), description: 'Assets = liabilities + equity at one reviewed close' },
    CashWalk: { props: z.strictObject({ year: blockYear }), description: 'Signed walk from opening to closing cash, reconciled to balance-sheet cash' },
    YearCompare: {
      props: z.strictObject({ statement: z.enum(statementPresets), lines: blockLines }),
      description: 'Chosen reviewed lines in two year columns with the change between them',
    },
    TrentAccountsStatement: {
      props: z.strictObject({
        scenario: z.literal(TRENT_STATEMENT_SCENARIO_ID),
        statement: z.enum(statementPresets),
        compareYears: z.boolean(),
      }),
      description:
        'Explore Trent Limited’s audited consolidated financial statements (Balance sheet, Income statement, or Cash flow statement) in One year or Compare years mode.',
    },
  },
  actions: {},
});

// The library's multi-component spec validator unions props independently of
// the selected type. Check the exact selected component schema as well.
const validateCatalogSpec = catalog.validate.bind(catalog);
catalog.validate = function (spec: unknown): ReturnType<typeof catalog.validate> {
  const result = validateCatalogSpec(spec);
  if (!result.success) return result;
  const checked = z.object({
    elements: z.record(z.string(), z.object({
      type: z.enum(['Group', 'StatementLines', 'BalanceCheck', 'CashWalk', 'YearCompare', 'TrentAccountsStatement']),
      props: z.unknown(),
    }).superRefine((value, ctx) => {
      if (!catalog.data.components[value.type].props.safeParse(value.props).success)
        ctx.addIssue({ code: 'custom', message: 'Invalid props for selected component' });
    })),
  }).safeParse(spec);
  return checked.success ? result : { success: false, error: checked.error };
};
export const pilotLesson1Catalog = catalog;

/** Validate learner or caller inputs for the prepared Trent statement Widget. */
export function parseStatementWidgetInputs(input: unknown): StatementWidgetInputs | null {
  const parsed = statementWidgetInputsSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

/** Build a validated @json-render Spec for the prepared Trent statement Widget. */
export function buildTrentStatementSpec(inputs: StatementWidgetInputs): Spec {
  const valid = parseStatementWidgetInputs(inputs);
  if (!valid) {
    throw new Error('Invalid statement Widget inputs.');
  }
  const spec: Spec = {
    root: 'statement',
    elements: {
      statement: {
        type: 'TrentAccountsStatement',
        props: {
          scenario: TRENT_STATEMENT_SCENARIO_ID,
          statement: valid.statement,
          compareYears: valid.compareYears,
        },
        children: [],
      },
    },
  };
  const checked = pilotLesson1Catalog.validate(spec);
  if (!checked.success) {
    throw new Error(`Invalid json-render spec: ${checked.error?.message ?? 'validation failed'}`);
  }
  return spec;
}

export type ResolvedStatementCell = {
  readonly year: TrentYear;
  readonly display: string;
  readonly negative: boolean;
};

export type ResolvedStatementRow = {
  readonly key: string;
  readonly label: string;
  readonly kind: LineKind;
  readonly kindLabel: 'Reported' | 'Derived';
  readonly emphasis?: 'total' | 'key';
  readonly note?: string;
  readonly cells: readonly ResolvedStatementCell[];
};

export type ResolvedStatementGroup = {
  readonly group: string;
  readonly rows: readonly ResolvedStatementRow[];
};

export type ResolvedStatementView = {
  readonly statementKey: TrentStatementKey;
  readonly title: string;
  readonly issuer: string;
  readonly scope: string;
  readonly unit: string;
  readonly years: readonly TrentYear[];
  readonly columnHeaders: readonly { year: TrentYear; label: string }[];
  readonly caption: string;
  readonly periodLabel: string;
  readonly headline: string;
  readonly summaryItems: readonly { year: TrentYear; label: string; value: string }[];
  readonly groups: readonly ResolvedStatementGroup[];
  readonly note: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
};

const statementDescriptors = {
  balance: {
    statement: TRENT_BALANCE_SHEET_CONSOLIDATED,
    periodCaption: (compareYears: boolean) =>
      compareYears ? 'As at 31 March 2025 and 31 March 2026' : 'As at 31 March 2026',
    yearLabels: { '2025': '31 March 2025', '2026': '31 March 2026' } as Record<TrentYear, string>,
  },
  income: {
    statement: TRENT_INCOME_STATEMENT_CONSOLIDATED,
    periodCaption: (compareYears: boolean) =>
      compareYears ? 'Years ended 31 March 2025 and 31 March 2026' : 'Year ended 31 March 2026',
    yearLabels: { '2025': 'FY 2024–25', '2026': 'FY 2025–26' } as Record<TrentYear, string>,
  },
  cash: {
    statement: TRENT_CASH_FLOW_CONSOLIDATED,
    periodCaption: (compareYears: boolean) =>
      compareYears ? 'Years ended 31 March 2025 and 31 March 2026' : 'Year ended 31 March 2026',
    yearLabels: { '2025': 'FY 2024–25', '2026': 'FY 2025–26' } as Record<TrentYear, string>,
  },
} as const;

function resolveRow(row: TrentStatementRow, years: readonly TrentYear[]): ResolvedStatementRow {
  return {
    key: row.key,
    label: row.label,
    kind: row.kind,
    kindLabel: row.kind === 'reported' ? 'Reported' : 'Derived',
    emphasis: row.emphasis,
    note: row.note,
    cells: years.map((year) => {
      const value = row.values[year];
      if (value === null) {
        return { year, display: '—', negative: false };
      }
      return {
        year,
        display: formatCroreNumber(value, { signed: row.signed }),
        negative: value < 0,
      };
    }),
  };
}

function groupRows(rows: readonly TrentStatementRow[], years: readonly TrentYear[]): readonly ResolvedStatementGroup[] {
  const groups: { group: string; rows: ResolvedStatementRow[] }[] = [];
  for (const row of rows) {
    const resolved = resolveRow(row, years);
    const existing = groups.find((entry) => entry.group === row.group);
    if (existing) {
      existing.rows.push(resolved);
    } else {
      groups.push({ group: row.group, rows: [resolved] });
    }
  }
  return groups;
}

const headlineRowKeys = {
  balance: 'total-assets',
  income: 'total-profit',
  cash: 'net-change',
} as const satisfies Record<TrentStatementKey, string>;

export type StatementHeadlineFigure = {
  readonly label: string;
  readonly valueCentiCrore: number;
  readonly formatted: string;
};

/** The one 2026 headline figure used to compare a live view with a pinned snapshot. */
export function statementHeadlineFigure(inputs: StatementWidgetInputs): StatementHeadlineFigure {
  const { statement } = statementDescriptors[inputs.statement];
  const found = statement.rows.find((entry) => entry.key === headlineRowKeys[inputs.statement]);
  const row: TrentStatementRow | undefined = found;
  const value = row?.values['2026'];
  if (!row || value === null || value === undefined) {
    throw new Error(`Missing headline figure for ${inputs.statement}.`);
  }
  const yearLabel = statementDescriptors[inputs.statement].yearLabels['2026'];
  return {
    label: `${row.label} · ${yearLabel}`,
    valueCentiCrore: value,
    formatted: formatCrore(value, { signed: true }),
  };
}

export type StatementComparison = {
  readonly liveLabel: string;
  readonly pinnedLabel: string;
  readonly liveFigure: StatementHeadlineFigure;
  readonly pinnedFigure: StatementHeadlineFigure;
  readonly direction: 'higher' | 'lower' | 'same' | 'different-statement';
  readonly deltaFormatted: string | null;
  readonly summary: string;
};

function statementViewLabel(inputs: StatementWidgetInputs): string {
  const view = resolveTrentStatementView(inputs);
  return `${view.title} · ${inputs.compareYears ? 'Compare years' : 'One year'}`;
}

/** Compare the live statement with a fixed pinned snapshot, with a signed direction when comparable. */
export function describeStatementComparison(
  live: StatementWidgetInputs,
  pinned: StatementWidgetInputs,
): StatementComparison {
  const liveFigure = statementHeadlineFigure(live);
  const pinnedFigure = statementHeadlineFigure(pinned);
  const liveLabel = statementViewLabel(live);
  const pinnedLabel = statementViewLabel(pinned);
  if (live.statement !== pinned.statement) {
    return {
      liveLabel,
      pinnedLabel,
      liveFigure,
      pinnedFigure,
      direction: 'different-statement',
      deltaFormatted: null,
      summary: `Live is ${liveLabel} (${liveFigure.formatted}) while the pinned view is fixed on ${pinnedLabel} (${pinnedFigure.formatted}) — different statements, so there is no single signed change; compare their dates, periods and units.`,
    };
  }
  const delta = liveFigure.valueCentiCrore - pinnedFigure.valueCentiCrore;
  const direction = delta > 0 ? 'higher' : delta < 0 ? 'lower' : 'same';
  const deltaFormatted = formatCrore(delta, { signed: true });
  const summary =
    direction === 'same'
      ? `Live ${liveFigure.label} is the same headline figure as the pinned view (${pinnedFigure.formatted}).`
      : `Live ${liveFigure.label} is ${deltaFormatted} ${direction} than the pinned view (${pinnedFigure.formatted} → ${liveFigure.formatted}).`;
  return { liveLabel, pinnedLabel, liveFigure, pinnedFigure, direction, deltaFormatted, summary };
}

/** Resolve the full app-owned statement view model from validated Widget inputs. */
export function resolveTrentStatementView(inputs: StatementWidgetInputs): ResolvedStatementView {
  const descriptor = statementDescriptors[inputs.statement];
  const { statement } = descriptor;
  const years: readonly TrentYear[] = inputs.compareYears ? ['2025', '2026'] : ['2026'];
  const periodCaption = descriptor.periodCaption(inputs.compareYears);

  return {
    statementKey: statement.key,
    title: statement.title,
    issuer: statement.issuer,
    scope: statement.scope,
    unit: statement.unit,
    years,
    columnHeaders: years.map((year) => ({ year, label: descriptor.yearLabels[year] })),
    caption: `${statement.title} · ${periodCaption} · ${statement.issuer} · ${statement.scope} · ${statement.unit}`,
    periodLabel: periodCaption,
    headline: statement.headline,
    summaryItems: years.map((year) => ({
      year,
      label: descriptor.yearLabels[year],
      value: statement.summaryValues[year],
    })),
    groups: groupRows(statement.rows, years),
    note: statement.note,
    sourceUrl: statement.sourceUrl,
    sourceLabel: statement.sourceLabel,
  };
}
