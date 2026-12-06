import assert from 'node:assert/strict';
import test from 'node:test';
import { waterfallCoordinates } from '../lib/waterfall';

test('a waterfall floats changes from the current amount and anchors totals at zero across a loss', () => {
  const { bars, zero } = waterfallCoordinates([
    { label: 'Opening cash', value: 60, kind: 'total' },
    { label: 'Cash spent', value: -80, kind: 'change' },
    { label: 'Cash received', value: 10, kind: 'change' },
    { label: 'Closing cash', value: -10, kind: 'total' },
  ]);
  assert.equal(zero, 25);
  assert.deepEqual(bars, [
    { start: 25, end: 100 },
    { start: 100, end: 0 },
    { start: 0, end: 12.5 },
    { start: 25, end: 12.5 },
  ]);
});
