import assert from 'node:assert/strict';
import test from 'node:test';
import { cast } from '../lib/accounting/cast';
import { hdfcBank } from '../lib/accounting/cast/hdfc-bank';
import { ongc } from '../lib/accounting/cast/ongc';
import { tataSteel } from '../lib/accounting/cast/tata-steel';
import { trent } from '../lib/accounting/cast/trent';
import { swiggy } from '../lib/accounting/cast/swiggy';
import { getCastProfit } from '../lib/accounting/profit-cast';

test('Swiggy shows the estimated cost of sales and worked-out gross profit', () => {
  const view = getCastProfit(swiggy, 'gross');
  assert.deepEqual(view.steps, [
    { label: 'Sales', value: 23_053, kind: 'total' },
    { label: 'Estimated cost of sales', value: -15_916, kind: 'change' },
    { label: 'Worked-out gross profit', value: 7_137, kind: 'total' },
  ]);
  assert.match(view.explanation, /delivery/);
  assert.equal(view.citations[0].href, `${swiggy.report.url}#page=118`);
});

test('Trent keeps its worked-out subtotals and identifies the rounding difference', () => {
  const view = getCastProfit(trent, 'operating');
  assert.deepEqual(view.steps, [
    { label: 'Worked-out gross profit', value: 8_810, kind: 'total' },
    { label: 'Other operating costs', value: -6_497, kind: 'change' },
    { label: 'Rounding to whole crore', value: -1, kind: 'change' },
    { label: 'Worked-out operating profit', value: 2_312, kind: 'total' },
  ]);
});

test('Tata Steel’s net ladder deducts finance costs and tax from the worked-out operating result', () => {
  const view = getCastProfit(tataSteel, 'net');
  assert.deepEqual(view.steps, [
    { label: 'Worked-out operating profit', value: 22_398, kind: 'total' },
    { label: 'Other income', value: 1_402, kind: 'change' },
    { label: 'Finance costs', value: -7_167, kind: 'change' },
    { label: 'Other profit adjustments', value: -664, kind: 'change' },
    { label: 'Tax', value: -5_083, kind: 'change' },
    { label: 'Reported net profit', value: 10_886, kind: 'total' },
  ]);
});

test('HDFC Bank starts with net interest and reconciles net profit to the group share', () => {
  const grossView = getCastProfit(hdfcBank, 'gross');
  assert.deepEqual(grossView.result, { label: 'Net interest income', value: 163_124 });
  assert.match(grossView.explanation, /has no gross profit/);
  assert.equal(getCastProfit(hdfcBank, 'operating').result.value, 128_798);

  const view = getCastProfit(hdfcBank, 'one-off');
  assert.deepEqual(view.steps, [
    { label: 'Interest earned', value: 348_615, kind: 'total' },
    { label: 'Interest expense', value: -185_491, kind: 'change' },
    { label: 'Net interest income', value: 163_124, kind: 'total' },
    { label: 'Other income', value: 146_848, kind: 'change' },
    { label: 'Operating expenses', value: -181_174, kind: 'change' },
    { label: 'Income before provisions and tax', value: 128_798, kind: 'total' },
    { label: 'Provisions excluding tax', value: -26_656, kind: 'change' },
    { label: 'Income tax', value: -22_922, kind: 'change' },
    { label: 'Rounding to whole crore', value: -1, kind: 'change' },
    { label: 'Reported net profit', value: 79_219, kind: 'total' },
    { label: 'Minority interest', value: -3_193, kind: 'change' },
    { label: 'Profit attributable to the group', value: 76_026, kind: 'total' },
  ]);
  const netView = getCastProfit(hdfcBank, 'net');
  assert.equal(netView.steps.find(({ label }) => label === 'Net interest income')?.value, 163_124);
  assert.equal(netView.steps.at(-1)?.value, 76_026);
  assert.deepEqual(view.citations.map(({ href }) => href.split('#page=')[1]), ['472', '532', '473']);
  assert.equal(view.comparison, undefined);
});

test('Swiggy places its adjusted EBITDA beside its distinct reported loss', () => {
  const view = getCastProfit(swiggy, 'one-off');
  assert.ok(view.comparison);
  assert.deepEqual(view.comparison.reported, { label: 'Reported net loss', value: -4_154 });
  assert.deepEqual(view.comparison.adjusted, { label: 'Consolidated Adjusted EBITDA', value: -2_871 });
  assert.match(view.comparison.explanation, /pay in shares/);
  assert.match(view.comparison.explanation, /rent.*Ind AS 116/);
  assert.deepEqual(view.citations.map(({ href }) => href.split('#page=')[1]), ['118', '35', '28']);
  assert.equal(view.steps[0]?.label, 'Sales');
  assert.equal(view.steps.at(-1)?.value, -4_154);
});

test('the Cast pairs supplementary profit measures with their stated basis', () => {
  const values = cast
    .filter(({ kind }) => kind !== 'bank')
    .map((company) => {
      const view = getCastProfit(company, 'one-off');
      assert.ok(view.comparison, company.name);
      return [company.id, view.result.value, view.comparison.reported.value, view.comparison.adjusted.value];
    });

  assert.deepEqual(values, [
    ['swiggy', -4_154, -4_154, -2_871],
    ['trent', 1_721, 2_236, 2_259],
    ['hindustan-unilever', 15_059, 13_812, 14_047],
    ['tata-steel', 10_886, 10_886, 34_848],
    ['ongc', 49_793, 49_793, 115_476],
    ['sun-pharma', 11_509, 11_479, 12_400],
  ]);
});

test('Tata Steel and ONGC identify supplemental EBITDA separately from their reported net profit', () => {
  for (const company of [tataSteel, ongc]) {
    const { comparison } = getCastProfit(company, 'one-off');
    assert.ok(comparison);
    assert.equal(comparison.reported.label, 'Reported net profit');
    assert.equal(comparison.adjusted.label, 'Consolidated EBITDA');
    assert.match(comparison.explanation, /Reported net profit includes/);
  }
});
