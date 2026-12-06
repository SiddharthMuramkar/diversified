import assert from 'node:assert/strict';
import test from 'node:test';
import { readingProfitLesson } from '../lib/accounting/reading-profit';
import { kiranProfitLadder } from '../lib/accounting/profit-ladder';
import { initialWidgetInputs } from '../lib/lesson-engine';

test('the recorded flour cost reconciles to gross profit and a dearer batch reduces gross profit', () => {
  assert.deepEqual(kiranProfitLadder('gross', { flour: 120_000 }).result, { label: 'Gross profit', value: 360_000 });
  const higherCost = kiranProfitLadder('gross', { flour: 160_000 });
  assert.deepEqual(higherCost.result, { label: 'Gross profit', value: 320_000 });
  assert.deepEqual(higherCost.steps, [
    { label: 'Sales', value: 600_000, kind: 'total' },
    { label: 'Flour used', value: -160_000, kind: 'change' },
    { label: 'Production wages', value: -120_000, kind: 'change' },
    { label: 'Gross profit', value: 320_000, kind: 'total' },
  ]);
});

test('shop staff and marketing move operating profit while gross profit stays fixed, including through a loss', () => {
  assert.equal(kiranProfitLadder('operating', { staff: 100_000, marketing: 30_000 }).result.value, 120_000);
  assert.equal(kiranProfitLadder('operating', { staff: 125_000, marketing: 45_000 }).result.value, 80_000);
  const costly = kiranProfitLadder('operating', { staff: 250_000, marketing: 100_000 });
  assert.deepEqual(costly.steps[0], { label: 'Gross profit', value: 360_000, kind: 'total' });
  assert.equal(costly.result.value, -100_000);
});

test('the loan changes bank interest, preserving operating profit, lease interest, and tax', () => {
  const inputs = initialWidgetInputs(readingProfitLesson.ideas[2].widget);
  assert.equal(inputs.loan, 120_000);
  assert.equal(kiranProfitLadder('net', inputs).result.value, 80_000);
  assert.equal(kiranProfitLadder('net', { loan: 0 }).result.value, 90_000);
  const biggerLoan = kiranProfitLadder('net', { loan: 360_000 });
  assert.equal(biggerLoan.steps[0].value, 120_000);
  assert.deepEqual(biggerLoan.steps.filter(({ label }) => /interest|^Tax$/.test(label)), [
    { label: 'Bank interest', value: -30_000, kind: 'change' },
    { label: 'Lease interest', value: -20_000, kind: 'change' },
    { label: 'Tax', value: -20_000, kind: 'change' },
  ]);
  assert.equal(biggerLoan.result.value, 60_000);
});

test('excluding the van removes the gain only while holding the tax assumption fixed', () => {
  const reported = kiranProfitLadder('one-off', { van: 'included' });
  const withoutSale = kiranProfitLadder('one-off', { van: 'excluded' });
  assert.equal(reported.steps[1].value, 10_000);
  assert.equal(reported.result.value, 80_000);
  assert.equal(withoutSale.steps[0].value, 120_000);
  assert.equal(withoutSale.steps.find(({ label }) => label === 'Tax')?.value, -20_000);
  assert.equal(withoutSale.result.value, 70_000);
});
