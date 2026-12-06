import assert from 'node:assert/strict';
import test from 'node:test';
import { assetSort, bookValues, goodwillPurchase, ovenBalance } from '../lib/accounting/asset-maths';
import { getCastAssets } from '../lib/accounting/asset-cast';
import { swiggy } from '../lib/accounting/cast/swiggy';
import { trent } from '../lib/accounting/cast/trent';

test('funding the oven with more borrowing raises total assets and total liabilities by the same amount', () => {
  const noLoan = ovenBalance(0);
  const recorded = ovenBalance(60_000);
  const fullLoan = ovenBalance(100_000);

  assert.deepEqual(noLoan.after, { cash: 30_000, ovens: 160_000, otherAssets: 230_000, assets: 420_000, liabilities: 240_000, equity: 180_000 });
  assert.deepEqual(recorded.before, { cash: 130_000, ovens: 60_000, otherAssets: 230_000, assets: 420_000, liabilities: 240_000, equity: 180_000 });
  assert.deepEqual(recorded.after, { cash: 90_000, ovens: 160_000, otherAssets: 230_000, assets: 480_000, liabilities: 300_000, equity: 180_000 });
  assert.deepEqual(fullLoan.after, { cash: 130_000, ovens: 160_000, otherAssets: 230_000, assets: 520_000, liabilities: 340_000, equity: 180_000 });
});


test('the sorter counts right placements and leaves the reported current and longer-lived amounts fixed', () => {
  const partial = assetSort({ asset: 'receivables', cash: 'current', receivables: 'longer-lived' });
  assert.equal(partial.correct, 1);
  assert.equal(partial.selected.value, 50_000);
  assert.equal(partial.selected.group, 'current');
  assert.equal(partial.current, 220_000);
  assert.equal(partial.longerLived, 280_000);
  const sorted = assetSort({ asset: 'ovens', cash: 'current', receivables: 'current', inventory: 'current', ovens: 'longer-lived', shopFittings: 'longer-lived' });
  assert.equal(sorted.correct, 5);
  assert.equal(sorted.selected.value, 125_000);
});


test('changing market estimates leaves the older oven’s carrying amount and undepreciated land cost fixed', () => {
  const starting = bookValues(35_000, 70_000);
  assert.deepEqual(starting.oven, { cost: 80_000, depreciation: 40_000, book: 40_000, today: 35_000 });
  assert.deepEqual(starting.land, { cost: 30_000, depreciation: 0, book: 30_000, today: 70_000 });
  const changed = bookValues(0, 120_000);
  assert.equal(changed.oven.book, 40_000);
  assert.equal(changed.land.book, 30_000);
  assert.equal(changed.oven.today, 0);
  assert.equal(changed.land.today, 120_000);
});


test('the acquisition premium is what remains after the rival’s liabilities are deducted from its identifiable assets', () => {
  assert.deepEqual(goodwillPurchase(100_000), {
    price: 100_000, assets: 110_000, liabilities: 30_000, netAssets: 80_000, goodwill: 20_000,
  });
  assert.equal(goodwillPurchase(80_000).goodwill, 0);
  assert.equal(goodwillPurchase(140_000).goodwill, 60_000);
});

test('the oven loan increases the balance sheet on 14 May; buying the oven on 15 May only exchanges assets', () => {
  const { before, afterLoan, after } = ovenBalance(60_000);
  assert.deepEqual(afterLoan, { cash: 190_000, ovens: 60_000, otherAssets: 230_000, assets: 480_000, liabilities: 300_000, equity: 180_000 });
  assert.equal(after.assets, afterLoan.assets);
  assert.equal(after.liabilities, afterLoan.liabilities);
  assert.equal(after.equity, before.equity);
});

test('Trent’s investment property shows price, recorded amount and a separately estimated fair value', () => {
  const view = getCastAssets(trent, 'book');
  assert.deepEqual(view.stacks.map(({ segments }) => segments.map(({ value }) => value)), [[36.30], [6.19], [30.11], [80.28]]);
  assert.match(view.source.href, /#page=223$/);
  assert.match(view.explanation, /estimate/i);
});

test('Swiggy’s equipment cost less accumulated depreciation and impairment matches its book value', () => {
  const view = getCastAssets(swiggy, 'book');
  assert.deepEqual(view.stacks.map(({ segments }) => segments.map(({ value }) => value)), [[2_447], [1_143], [1_304]]);
  assert.match(view.source.href, /#page=130$/);
  assert.match(view.explanation, /no estimated sale price/i);
});
