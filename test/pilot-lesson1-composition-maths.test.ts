// Lesson 1 Composed Widget maths, checked against the reviewed golden table in
// issue #16 (Walkthrough 1). Every expected value here is a literal from that
// table, never recomputed from the reviewed data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveBalanceCheck, resolveCashWalk, resolveStatementLines, resolveYearCompare } from '../lib/pilot/statement-composition';

const balanceSheetPage = /Annual_Report_FY_2025-26\.pdf#page=213$/;

test('the balance check shows assets = liabilities + equity for each reviewed year', () => {
  const golden = {
    '2026': { assets: '11,728.58', liabilities: '4,620.62', equity: '7,107.96', period: 'As at 31 March 2026' },
    '2025': { assets: '9,419.64', liabilities: '3,836.28', equity: '5,583.36', period: 'As at 31 March 2025' },
  } as const;
  for (const year of ['2026', '2025'] as const) {
    const check = resolveBalanceCheck(year);
    const expected = golden[year];
    assert.equal(check.assets.display, expected.assets);
    assert.equal(check.liabilities.display, expected.liabilities);
    assert.equal(check.equity.display, expected.equity);
    assert.equal(check.liabilitiesPlusEquity.display, expected.assets);
    assert.equal(check.equation, `${expected.assets} = ${expected.liabilities} + ${expected.equity}`);
    assert.equal(check.balances, true);
    assert.equal(check.periodLabel, expected.period);
    assert.equal(check.liabilities.kind, 'derived', 'total liabilities is a derived line');
    assert.equal(check.assets.kind, 'reported');
    assert.equal(check.scope, 'Consolidated · Audited');
    assert.equal(check.unit, '₹ crore');
    assert.match(check.source.url, balanceSheetPage);
    assert.match(check.source.label, /PDF p\. 213/);
  }
  assert.equal(resolveBalanceCheck('2026').assets.valueCentiCrore, 1172858);
  assert.equal(resolveBalanceCheck('2025').liabilitiesPlusEquity.valueCentiCrore, 941964);
});

test('the cash walk steps from opening to closing cash and reconciles to balance-sheet cash in both years', () => {
  const walk2026 = resolveCashWalk('2026');
  assert.deepEqual(
    walk2026.steps.map(({ label, kind, display }) => [label, kind, display]),
    [
      ['Opening cash', 'total', '338.47'],
      ['Operating activities', 'change', '+2,667.62'],
      ['Investing activities', 'change', '−1,578.36'],
      ['Financing activities', 'change', '−1,147.61'],
      ['Exchange effect', 'change', '+1.24'],
      ['Closing cash', 'total', '281.36'],
    ],
    'FY 2025-26 reports no cash taken over on acquisition, so the walk has no such step',
  );
  assert.equal(walk2026.closing.valueCentiCrore, 28136);
  assert.equal(walk2026.balanceSheetCash.display, '281.36');
  assert.equal(walk2026.reconciles, true);
  assert.equal(walk2026.periodLabel, 'Year ended 31 March 2026');

  const walk2025 = resolveCashWalk('2025');
  assert.deepEqual(
    walk2025.steps.map(({ label, kind, display }) => [label, kind, display]),
    [
      ['Opening cash', 'total', '294.55'],
      ['Operating activities', 'change', '+1,660.90'],
      ['Investing activities', 'change', '−923.67'],
      ['Financing activities', 'change', '−693.67'],
      ['Exchange effect', 'change', '−0.04'],
      ['Cash taken over on acquisition', 'change', '+0.40'],
      ['Closing cash', 'total', '338.47'],
    ],
  );
  assert.equal(walk2025.closing.valueCentiCrore, 33847, 'the acquisition step closes the 0.40 gap left by the four-line net change');
  assert.equal(walk2025.balanceSheetCash.display, '338.47');
  assert.equal(walk2025.reconciles, true);

  for (const walk of [walk2026, walk2025]) {
    assert.match(walk.sources.cashFlow.url, /#page=215$/);
    assert.match(walk.sources.balanceSheet.url, /#page=213$/);
    assert.equal(walk.balanceSheetCash.label, 'Cash and cash equivalents');
    assert.equal(walk.unit, '₹ crore');
  }
  assert.equal(walk2025.closing.valueCentiCrore, resolveCashWalk('2026').steps[0].valueCentiCrore, 'FY 2024-25 closing cash is FY 2025-26 opening cash');
});

const cells = (rows: readonly { label: string; kindLabel: string; cells: readonly { display: string }[] }[]) =>
  rows.map(({ label, kindLabel, cells }) => [label, kindLabel, ...cells.map(({ display }) => display)]);

test('statement lines show only the chosen reviewed lines, for one year or both', () => {
  const oneYear = resolveStatementLines({ statement: 'balance', lines: ['inventory', 'cash-and-equivalents'], years: ['2026'] });
  assert.deepEqual(oneYear.columns.map(({ label }) => label), ['31 March 2026']);
  assert.deepEqual(cells(oneYear.rows), [
    ['Inventories', 'Reported', '2,289.01'],
    ['Cash and cash equivalents', 'Reported', '281.36'],
  ]);
  assert.equal(oneYear.title, 'Balance sheet');
  assert.equal(oneYear.periodLabel, 'As at 31 March 2026');
  assert.match(oneYear.caption, /Balance sheet · As at 31 March 2026 · Trent Limited · Consolidated · Audited · ₹ crore/);
  assert.match(oneYear.source.url, /#page=213$/);

  const bothYears = resolveStatementLines({ statement: 'cash', lines: ['opening-cash', 'acquisition-cash', 'closing-cash'], years: ['2026', '2025'] });
  assert.deepEqual(bothYears.columns.map(({ label }) => label), ['FY 2024–25', 'FY 2025–26'], 'years read left to right in time');
  assert.deepEqual(cells(bothYears.rows), [
    ['Opening cash and cash equivalents', 'Reported', '294.55', '338.47'],
    ['Additional cash taken over on acquisition', 'Reported', '+0.40', '—'],
    ['Closing cash and cash equivalents', 'Derived', '338.47', '281.36'],
  ]);
  assert.equal(bothYears.periodLabel, 'Years ended 31 March 2025 and 31 March 2026');
  assert.match(bothYears.source.url, /#page=215$/);

  const income = resolveStatementLines({ statement: 'income', lines: ['revenue', 'total-profit'], years: ['2025', '2026'] });
  assert.deepEqual(cells(income.rows), [
    ['Revenue from operations', 'Reported', '17,134.61', '20,074.21'],
    ['Total profit for the year', 'Reported', '1,534.41', '1,721.33'],
  ]);
  assert.match(income.source.url, /#page=213$/);
});

test('year compare puts chosen lines in two columns with the change between them', () => {
  const balance = resolveYearCompare({ statement: 'balance', lines: ['inventory', 'cash-and-equivalents', 'total-liabilities'] });
  assert.deepEqual(balance.columns.map(({ label }) => label), ['31 March 2025', '31 March 2026', 'Change']);
  assert.deepEqual(
    balance.rows.map(({ label, kindLabel, cells, change }) => [label, kindLabel, ...cells.map(({ display }) => display), change.display]),
    [
      ['Inventories', 'Reported', '2,045.05', '2,289.01', '+243.96'],
      ['Cash and cash equivalents', 'Reported', '338.47', '281.36', '−57.11'],
      ['Total liabilities (non-current + current)', 'Derived', '3,836.28', '4,620.62', '+784.34'],
    ],
  );
  assert.equal(balance.periodLabel, 'As at 31 March 2025 and 31 March 2026');

  const cash = resolveYearCompare({ statement: 'cash', lines: ['opening-cash', 'closing-cash', 'acquisition-cash'] });
  assert.deepEqual(
    cash.rows.map(({ cells, change }) => [...cells.map(({ display }) => display), change.display]),
    [
      ['294.55', '338.47', '+43.92'],
      ['338.47', '281.36', '−57.11'],
      ['+0.40', '—', '—'],
    ],
    'a line with no value in one year has no change',
  );
  assert.equal(cash.rows[2].change.valueCentiCrore, null);

  const income = resolveYearCompare({ statement: 'income', lines: ['revenue', 'total-profit'] });
  assert.deepEqual(income.rows.map(({ change }) => change.display), ['+2,939.60', '+186.92']);
  assert.equal(income.rows[0].change.valueCentiCrore, 293960);
});
