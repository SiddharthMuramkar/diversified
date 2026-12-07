import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSelection, selectionsEqual } from '../lib/pilot/prepared-request';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../lib/tutor/corpus';

const cash = { kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset: 'cash' };

test('a Prepared selection is strict and scoped to its Lesson', () => {
  assert.deepEqual(parseSelection(TUTOR_LESSON_ID, cash), cash);
  assert.equal(parseSelection(TUTOR_LESSON_ID, { ...cash, amount: 10 }), null);
  assert.equal(parseSelection(TUTOR_LESSON_ID, { ...cash, preset: 'profit' }), null);
  assert.equal(parseSelection(TUTOR_LESSON_ID, { ...cash, scenarioId: 'trent-fy25-fy24' }), null, 'a stale scenario');
  assert.equal(parseSelection(TUTOR_LESSON2_ID, cash), null);
  assert.equal(parseSelection('another-lesson', cash), null);
});

test('equivalent selections ignore object property order', () => {
  const reordered = { preset: 'cash', scenarioId: 'trent-fy26-fy25', widgetId: 'trent-accounts-statement', kind: 'prepared' };
  const [a, b] = [parseSelection(TUTOR_LESSON_ID, cash), parseSelection(TUTOR_LESSON_ID, reordered)];
  assert.ok(a && b);
  assert.ok(selectionsEqual(a, b));
});
