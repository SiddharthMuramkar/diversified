import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatRatio, ratioValue } from '../lib/accounting/ratios';

test('compare percentages and multiples with a matching positive denominator', () => {
  assert.equal(formatRatio(ratioValue(80_000, 600_000), 'percent'), '13.33%');
  assert.equal(formatRatio(ratioValue(-75, 500), 'percent'), '−15%');
  assert.equal(formatRatio(ratioValue(0, 500), 'percent'), '0%');
  assert.equal(formatRatio(ratioValue(24, 8), 'multiple'), '3×');
  assert.equal(formatRatio(ratioValue(24, 0), 'multiple'), 'Unavailable');
  assert.equal(ratioValue(24, -8), null);
});
