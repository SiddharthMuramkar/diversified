import assert from 'node:assert/strict';
import test from 'node:test';
import { getKiranCashUses } from '../lib/accounting/cash-uses';

test('paying for a second shop uses cash immediately and depreciation reduces this year’s profit gradually', () => {
  const recorded = getKiranCashUses('reinvest', { shop: 0 });
  assert.equal(recorded.result.value, 130_000);
  assert.deepEqual(recorded.rows.map(({ value }) => value), [0, 80_000]);

  const newShop = getKiranCashUses('reinvest', { shop: 100_000 });
  assert.deepEqual(newShop.steps.map(({ value }) => value), [130_000, -100_000, 30_000]);
  assert.deepEqual(newShop.rows.map(({ value }) => value), [5_000, 75_000]);
});

test('bank borrowing and principal payments move both closing cash and the outstanding bank loan', () => {
  const recorded = getKiranCashUses('debt', { borrowing: 60_000, repayment: 30_000 });
  assert.equal(recorded.result.value, 130_000);
  assert.deepEqual(recorded.rows.map(({ value }) => value), [120_000, 100_000]);

  const refinancing = getKiranCashUses('debt', { borrowing: 45_000, repayment: 45_000 });
  assert.deepEqual(refinancing.steps.map(({ value }) => value), [100_000, 45_000, -45_000, 100_000]);
  assert.deepEqual(refinancing.rows.map(({ value }) => value), [90_000, 100_000]);

  const payDown = getKiranCashUses('debt', { borrowing: 0, repayment: 90_000 });
  assert.equal(payDown.result.value, 10_000);
  assert.deepEqual(payDown.rows.map(({ value }) => value), [0, 100_000]);
});

test('an equal dividend and buyback leave company cash and equity equal but change owner receipts and stake', () => {
  const dividend = getKiranCashUses('payout', { method: 'dividend' });
  const buyback = getKiranCashUses('payout', { method: 'buyback' });

  assert.equal(dividend.result.value, 130_000);
  assert.equal(buyback.result.value, 130_000);
  assert.deepEqual(dividend.steps.map(({ value }) => value), [160_000, -30_000, 130_000]);
  assert.deepEqual(buyback.steps.map(({ value }) => value), [160_000, -30_000, 130_000]);
  assert.deepEqual(dividend.rows.map(({ value }) => value), [230_000, 7_500, 120, 25]);
  assert.deepEqual(buyback.rows.map(({ value }) => value), [230_000, 0, 90, 100 / 3]);
});

test('cash left for payouts includes net reinvestment, signed debt movements and financing interest once', () => {
  const recorded = getKiranCashUses('payout-capacity', { shop: 0 });
  assert.equal(recorded.result.value, 60_000);
  assert.deepEqual(recorded.steps.map(({ value }) => value), [
    150_000, -100_000, 30_000, 0, 60_000, -50_000, -30_000, 60_000,
  ]);
  assert.deepEqual(recorded.rows.map(({ value }) => value), [-30_000, 30_000]);

  const expansion = getKiranCashUses('payout-capacity', { shop: 100_000 });
  assert.equal(expansion.result.value, -40_000);
  assert.deepEqual(expansion.rows.map(({ value }) => value), [-30_000, -70_000]);
});
