import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TRENT_BALANCE_SHEET_CONSOLIDATED,
  TRENT_CASH_FLOW_CONSOLIDATED,
  TRENT_INCOME_STATEMENT_CONSOLIDATED,
  formatCrore,
  getTrentStatement,
} from '../lib/pilot/trent-accounts';

test('Trent consolidated balance sheet reconciles assets = liabilities + equity for FY2025-26 and FY2024-25 from exact inputs', () => {
  const bs2026 = getTrentStatement('balance', '2026');
  const bs2025 = getTrentStatement('balance', '2025');

  assert.equal(bs2026.issuer, 'Trent Limited');
  assert.equal(bs2026.scope, 'Consolidated · Audited');
  assert.equal(bs2026.unit, '₹ crore');
  assert.equal(bs2026.periodLabel, 'As at 31 March 2026');
  assert.equal(bs2026.sourceUrl, 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213');

  assert.equal(bs2026.totals.assets, 1172858);
  assert.equal(bs2026.totals.liabilities, 462062);
  assert.equal(bs2026.totals.equity, 710796);
  assert.equal(bs2026.totals.liabilities + bs2026.totals.equity, bs2026.totals.assets);
  assert.equal(bs2026.totals.otherAssets, 1172858 - 228901 - 28136);

  assert.equal(bs2025.periodLabel, 'As at 31 March 2025');
  assert.equal(bs2025.totals.assets, 941964);
  assert.equal(bs2025.totals.liabilities, 383628);
  assert.equal(bs2025.totals.equity, 558336);
  assert.equal(bs2025.totals.liabilities + bs2025.totals.equity, bs2025.totals.assets);

  const inventoryRow = bs2026.rows.find((row) => row.key === 'inventory');
  const liabilitiesRow = bs2026.rows.find((row) => row.key === 'total-liabilities');
  assert.equal(inventoryRow?.kind, 'reported');
  assert.equal(inventoryRow?.values['2026'], 228901);
  assert.equal(liabilitiesRow?.kind, 'derived');
  assert.equal(TRENT_BALANCE_SHEET_CONSOLIDATED.equationCheck['2026'], '11,728.58 = 4,620.62 + 7,107.96');
  assert.equal(TRENT_BALANCE_SHEET_CONSOLIDATED.equationCheck['2025'], '9,419.64 = 3,836.28 + 5,583.36');
});

test('formatCrore preserves exact decimals by default and rounds only for display', () => {
  assert.equal(formatCrore(1172858), '₹11,728.58 crore');
  assert.equal(formatCrore(-5711, { signed: true }), '−₹57.11 crore');
  assert.equal(formatCrore(266762, { signed: true }), '+₹2,667.62 crore');
  assert.equal(formatCrore(40, { signed: true }), '+₹0.40 crore');
  assert.equal(formatCrore(28136, { decimals: 0 }), '₹281 crore');
  assert.equal(formatCrore(1172858, { decimals: 0 }), '₹11,729 crore');
});

test('Trent consolidated income statement gives exact FY2025-26 and FY2024-25 revenue and profit over the period', () => {
  const pl2026 = getTrentStatement('income', '2026');
  const pl2025 = getTrentStatement('income', '2025');

  assert.equal(pl2026.issuer, 'Trent Limited');
  assert.equal(pl2026.scope, 'Consolidated · Audited');
  assert.equal(pl2026.unit, '₹ crore');
  assert.equal(pl2026.periodType, 'period');
  assert.equal(pl2026.periodLabel, 'Year ended 31 March 2026');
  assert.equal(pl2025.periodLabel, 'Year ended 31 March 2025');
  assert.equal(pl2026.sourceUrl, 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213');

  assert.equal(pl2026.totals.revenue, 2007421);
  assert.equal(pl2026.totals.totalProfit, 172133);
  assert.equal(pl2025.totals.revenue, 1713461);
  assert.equal(pl2025.totals.totalProfit, 153441);

  assert.equal(TRENT_INCOME_STATEMENT_CONSOLIDATED.rows.find((row) => row.key === 'revenue')?.kind, 'reported');
  assert.equal(TRENT_INCOME_STATEMENT_CONSOLIDATED.rows.find((row) => row.key === 'total-profit')?.kind, 'reported');
});

test('Trent consolidated cash flow bridges opening to closing cash for both years including the 2025 acquisition adjustment', () => {
  const cf2026 = getTrentStatement('cash', '2026');
  const cf2025 = getTrentStatement('cash', '2025');
  const bs2026 = getTrentStatement('balance', '2026');
  const bs2025 = getTrentStatement('balance', '2025');

  assert.equal(cf2026.issuer, 'Trent Limited');
  assert.equal(cf2026.scope, 'Consolidated · Audited');
  assert.equal(cf2026.unit, '₹ crore');
  assert.equal(cf2026.periodType, 'period');
  assert.equal(cf2026.periodLabel, 'Year ended 31 March 2026');
  assert.equal(cf2025.periodLabel, 'Year ended 31 March 2025');
  assert.equal(cf2026.sourceUrl, 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=215');

  assert.equal(cf2026.totals.operating, 266762);
  assert.equal(cf2026.totals.investing, -157836);
  assert.equal(cf2026.totals.financing, -114761);
  assert.equal(cf2026.totals.fxEffect, 124);
  assert.equal(cf2026.totals.netChangeFromFourLines, -5711);
  assert.equal(cf2026.totals.acquisitionCash, null);
  assert.equal(cf2026.totals.openingCash, 33847);
  assert.equal(cf2026.totals.closingCash, 28136);
  assert.equal(cf2026.totals.closingCash, bs2026.totals.cash);

  assert.equal(cf2025.totals.operating, 166090);
  assert.equal(cf2025.totals.investing, -92367);
  assert.equal(cf2025.totals.financing, -69367);
  assert.equal(cf2025.totals.fxEffect, -4);
  assert.equal(cf2025.totals.netChangeFromFourLines, 4352);
  assert.equal(cf2025.totals.acquisitionCash, 40);
  assert.equal(cf2025.totals.openingCash, 29455);
  assert.equal(cf2025.totals.closingCash, 33847);
  assert.equal(cf2025.totals.closingCash, bs2025.totals.cash);
  assert.equal(cf2025.totals.closingCash, cf2026.totals.openingCash);

  assert.equal(TRENT_CASH_FLOW_CONSOLIDATED.rows.find((row) => row.key === 'net-change')?.kind, 'derived');
  assert.equal(TRENT_CASH_FLOW_CONSOLIDATED.rows.find((row) => row.key === 'closing-cash')?.kind, 'derived');
  assert.equal(TRENT_CASH_FLOW_CONSOLIDATED.rows.find((row) => row.key === 'acquisition-cash')?.kind, 'reported');
});
