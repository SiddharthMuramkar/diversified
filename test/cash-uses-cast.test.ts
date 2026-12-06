import assert from 'node:assert/strict';
import test from 'node:test';
import { describeCashUsesCast, getCashUsesCast } from '../lib/accounting/cash-uses-cast';

test('Trent shows capital spending separately from its investing cash total', () => {
  const { examples } = getCashUsesCast('reinvest');
  assert.equal(examples[0].companyName, 'Trent');
  assert.deepEqual(examples[0].rows.map(({ value }) => value), [-1_763, -1_578]);
  assert.match(examples[0].sources[0].href, /Annual_Report_FY_2025-26\.pdf#page=215$/);
  assert.match(describeCashUsesCast('reinvest'), /Trent.*₹1,763 crore.*PDF p\. 215/);
});

test('Tata Steel shows movements of principal and interest separately', () => {
  const { examples } = getCashUsesCast('debt');
  assert.equal(examples[0]?.companyName, 'Tata Steel');
  assert.deepEqual(examples[0].rows.map(({ value }) => value), [12_092, -23_897, 3_861, -1_162, -9_105, -8_066]);
  assert.match(examples[0].explanation, /rounded after adding/);
  assert.match(examples[0].sources[0].href, /tatasteel-iar-2025-26\.pdf#page=427$/);
});

test('the Cast distinguishes listed company dividends from a subsidiary share repurchase', () => {
  const { examples } = getCashUsesCast('payout');
  assert.equal(examples[0]?.companyName, 'Hindustan Unilever');
  assert.deepEqual(examples[0].rows.map(({ value }) => value), [-10_124, -10_810]);
  assert.match(examples[0].sources[0].href, /annual-report-2025-26\.pdf#page=186$/);
  assert.equal(examples[1].companyName, 'Sun Pharmaceutical Industries');
  assert.deepEqual(examples[1].rows.map(({ value }) => value), [-3_938, -4]);
  assert.match(examples[1].rows[1].label, /subsidiar/i);
  assert.match(examples[1].sources[0].href, /Sun-Pharma_AR-2025-26\.pdf#page=246$/);
});

test('the cash activity comparison uses all seven Cast reports and cites the bank’s interest treatment', () => {
  const { comparison, examples } = getCashUsesCast('payout-capacity');
  assert.ok(comparison);
  assert.equal(comparison.financialYear, '2025–26');
  assert.deepEqual(comparison.rows.map(({ companyName, operating, investing, financing }) => [
    companyName, operating, investing, financing,
  ]), [
    ['Swiggy', -2_898, -4_983, 9_397],
    ['Trent', 2_668, -1_578, -1_148],
    ['Hindustan Unilever', 10_999, -3_684, -10_810],
    ['Tata Steel', 35_064, -14_905, -21_387],
    ['HDFC Bank', 113_506, 6_363, -59_005],
    ['Oil and Natural Gas Corporation', 112_719, -57_676, -56_331],
    ['Sun Pharmaceutical Industries', 12_419, -11_344, -2_513],
  ]);
  assert.ok(comparison.rows.every(({ sources }) => sources.length && sources.every(({ href }) => /#page=\d+$/.test(href))));
  assert.deepEqual(comparison.rows[4].sources.map(({ href }) => new URL(href).hash), ['#page=473', '#page=474', '#page=472']);
  assert.equal(examples[0].rows[0].value, 10_000);

  const tutor = describeCashUsesCast('payout-capacity');
  assert.match(tutor, /HDFC Bank.*interest expended.*accrual/i);
  assert.match(tutor, /six other companies.*interest.*financing/i);
  assert.match(tutor, /Tata Steel.*₹35,064 crore.*PDF p\. 426.*PDF p\. 427/);
});
