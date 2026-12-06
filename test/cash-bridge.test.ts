import assert from 'node:assert/strict';
import test from 'node:test';
import { getKiranCashBridge } from '../lib/accounting/cash-bridge';

test('opening cash and three activities reconcile to the bakery’s closing cash', () => {
  const fullYear = getKiranCashBridge('cash-change', { activity: 'all' });
  assert.equal(fullYear.result.value, 30_000);
  assert.deepEqual(fullYear.steps.map(({ value }) => value), [100_000, 150_000, -70_000, -50_000, 130_000]);

  const investing = getKiranCashBridge('cash-change', { activity: 'investing' });
  assert.equal(investing.result.value, -70_000);
  assert.deepEqual(investing.steps.map(({ value }) => value), [30_000, -100_000, -70_000]);
});

test('the reported profit bridge reconciles every adjustment and a higher oven charge leaves cash fixed', () => {
  const recorded = getKiranCashBridge('noncash-costs', { depreciation: 35_000 });
  assert.deepEqual(recorded.steps.map(({ value }) => value),
    [80_000, 60_000, 10_000, -10_000, 30_000, -30_000, -10_000, 10_000, 5_000, 5_000, 150_000]);

  const higher = getKiranCashBridge('noncash-costs', { depreciation: 60_000 });
  assert.equal(higher.steps[0].value, 55_000);
  assert.equal(higher.steps[1].value, 85_000);
  assert.equal(higher.result.value, 150_000);
});

test('later café collections and more unsold stock consume cash at unchanged profit', () => {
  const recorded = getKiranCashBridge('cash-tied-up', { customerDays: 50, inventory: 40_000 });
  assert.equal(recorded.result.value, 150_000);
  const slower = getKiranCashBridge('cash-tied-up', { customerDays: 65, inventory: 50_000 });
  assert.deepEqual(slower.steps.map(({ value }) => value), [190_000, -45_000, -20_000, 125_000]);
  assert.match(slower.explanation, /net profit stays at ₹80,000/i);

  const promptPayment = getKiranCashBridge('cash-tied-up', { customerDays: 0, inventory: 0 });
  assert.deepEqual(promptPayment.steps.map(({ value }) => value), [190_000, 20_000, 30_000, 240_000]);
});

test('faster sales can use cash despite earning more, and supplier credit frees cash', () => {
  const recorded = getKiranCashBridge('funding-growth', { growth: 0, supplierDays: 112 });
  assert.deepEqual(recorded.steps.map(({ value }) => value), [150_000, 0, 0, 0, 0, 150_000]);
  const faster = getKiranCashBridge('funding-growth', { growth: 50, supplierDays: 112 });
  assert.deepEqual(faster.steps.map(({ value }) => value), [150_000, 15_000, -25_000, -20_000, 24_615, 144_615]);
  assert.match(faster.explanation, /₹95,000/);

  const supplierCredit = getKiranCashBridge('funding-growth', { growth: 50, supplierDays: 140 });
  assert.equal(supplierCredit.result.value, 160_769);
  const onDelivery = getKiranCashBridge('funding-growth', { growth: 50, supplierDays: 0 });
  assert.equal(onDelivery.result.value, 80_000);
});
