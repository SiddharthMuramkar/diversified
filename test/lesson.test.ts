import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHECKPOINT_FUTURE_CASH_FLOW_PAISE, FUTURE_CASH_FLOW_PAISE, formatRate, formatRupees,
  gradeCheckpoint, presentValuePaise, rateSchema,
} from '../lib/lesson';

test('the displayed cash flow stays fixed as the live present value changes', () => {
  assert.deepEqual([1000, 2000, 2500].map((rate) => presentValuePaise(FUTURE_CASH_FLOW_PAISE, rate)), [10000, 9167, 8800]);
  assert.equal(formatRupees(9167), '₹91.67');
  assert.equal(formatRate(1025), '10.25%');
});

test('the fresh checkpoint passes only with both the direction and reason', () => {
  assert.deepEqual([1000, 2000].map((rate) => presentValuePaise(CHECKPOINT_FUTURE_CASH_FLOW_PAISE, rate)), [21818, 20000]);
  assert.equal(gradeCheckpoint('falls', 'less-needed').passed, true);
  assert.ok(gradeCheckpoint('rises', 'less-needed').hint);
  assert.ok(gradeCheckpoint('falls', 'payment-changes').hint);
});

test('every accepted rate is representable by the native slider', () => {
  assert.equal(rateSchema.safeParse(4000).success, true);
  for (const invalidRate of [-25, 12.5, 1001, 4025]) {
    assert.equal(rateSchema.safeParse(invalidRate).success, false);
  }
});
