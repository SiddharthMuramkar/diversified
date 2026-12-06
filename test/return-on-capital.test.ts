import assert from 'node:assert/strict';
import test from 'node:test';
import { formatRatio } from '../lib/accounting/ratios';
import { castCompanyReturns } from '../lib/accounting/return-cast';
import { kiranEquityYear, refinanceKiranBakes } from '../lib/accounting/return-scenario';
import {
  allCapitalReturn, capitalForAdditionalSales, capitalTurnover, investedCapital,
  investedCapitalTiming, returnOnEquity,
} from '../lib/accounting/return-maths';
import { findEngineLesson } from '../lib/engine-lessons';
import { initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';

test('annual bakery figures use closing book equity and closing gross invested capital', () => {
  assert.equal(investedCapitalTiming, 'closing');
  const capital = investedCapital({ equity: 230_000, borrowings: 120_000, leaseDebt: 100_000 });
  assert.equal(capital, 450_000);
  assert.equal(formatRatio(returnOnEquity(80_000, 230_000), 'percent'), '34.78%');
  assert.equal(formatRatio(allCapitalReturn(120_000, capital, 0.20), 'percent'), '21.33%');
  const turnover = capitalTurnover(600_000, capital);
  assert.equal(formatRatio(turnover, 'multiple'), '1.33×');
  assert.equal(capitalForAdditionalSales(120_000, turnover), 90_000);
});

test('funding the same bakery with another ₹1,20,000 of debt leaves all-capital return flat', () => {
  const result = refinanceKiranBakes(240_000);
  assert.deepEqual(
    [result.bankInterest, result.netProfit, result.equity, result.capital, result.operatingProfit],
    [20_000, 70_000, 110_000, 450_000, 120_000],
  );
  assert.equal(formatRatio(returnOnEquity(result.netProfit, result.equity), 'percent'), '63.64%');
  assert.equal(formatRatio(allCapitalReturn(result.operatingProfit, result.capital, 0.20), 'percent'), '21.33%');
});

test('the Cast uses closing report figures and applies the operating formulas to the six nonbanks', () => {
  const hdfc = castCompanyReturns.find(({ id }) => id === 'hdfc-bank');
  assert.ok(hdfc?.kind === 'bank');
  assert.deepEqual([hdfc.netProfit, hdfc.equity, hdfc.equitySource.pages], [79_219, 608_444, [471, 472]]);
  assert.equal(formatRatio(returnOnEquity(hdfc.netProfit, hdfc.equity), 'percent'), '13.02%');

  const companies = castCompanyReturns.filter((company) => company.kind === 'company');
  assert.equal(companies.length, 6);
  const trent = companies.find(({ id }) => id === 'trent');
  assert.ok(trent);
  assert.deepEqual([trent.capital, trent.operatingProfit, trent.sales], [9669, 2312, 20074]);
  assert.equal(formatRatio(allCapitalReturn(trent.operatingProfit, trent.capital, 0.20), 'percent'), '19.13%');
  assert.equal(capitalForAdditionalSales(100, capitalTurnover(trent.sales, trent.capital))?.toFixed(2), '48.17');
});

test('prior-year profit is paired with prior closing equity, carried forward as this year’s opening equity', () => {
  const prior = kiranEquityYear('prior');
  assert.deepEqual(prior, { financialYear: '2024–25', netProfit: 50_000, equity: 170_000 });
  assert.equal(formatRatio(returnOnEquity(prior.netProfit, prior.equity), 'percent'), '29.41%');
});

test('unusable denominators give no ratio, while an operating loss remains signed', () => {
  assert.equal(returnOnEquity(80_000, 0), null);
  assert.equal(allCapitalReturn(120_000, -1, 0.20), null);
  assert.equal(capitalTurnover(600_000, 0), null);
  assert.equal(capitalForAdditionalSales(100, 0), null);
  assert.equal(capitalForAdditionalSales(100, null), null);
  assert.equal(capitalForAdditionalSales(0, 4 / 3), 0);
  assert.equal(formatRatio(allCapitalReturn(-4_448, 20_865, 0.20), 'percent'), '−17.05%');
});

test('the engine publishes valid starting inputs for the four capital Widgets', () => {
  const lesson = findEngineLesson('return-on-capital');
  assert.ok(lesson);
  assert.equal(lesson.ideas.length, 4);
  for (const { widget } of lesson.ideas) {
    const inputs = initialWidgetInputs(widget);
    assert.deepEqual(parseWidgetInputs(widget, inputs), inputs);
    assert.equal(parseWidgetInputs(widget, { ...inputs, unexpected: 1 }), null);
  }
});
