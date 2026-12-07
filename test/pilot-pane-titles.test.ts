import assert from 'node:assert/strict';
import test from 'node:test';
import { paneTitles, widgetTitle } from '../lib/pilot/pane-titles';
import { PILOT_LESSON1, PILOT_LESSON2 } from '../lib/pilot/lesson-data';
import type { PreparedSelection } from '../lib/pilot/prepared-request';

const statementComposition = (blocks: unknown[], year?: string) =>
  ({ kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', ...(year ? { year } : {}), blocks }) as PreparedSelection;

test('a Widget pane is titled by the Widget it holds', () => {
  assert.equal(widgetTitle(PILOT_LESSON1.openingPanes[0]), 'Trent’s statements');
  assert.equal(widgetTitle(PILOT_LESSON2.openingPanes[0]), 'Sale timing');
  assert.equal(widgetTitle({
    kind: 'composed', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset: 'delivery-31-mar-payment-2-apr',
    blocks: [{ kind: 'event-order', input: 'scenarioId', action: 'select-scenario' }, { kind: 'timeline' }],
  } as PreparedSelection), 'Sale timing breakdown');
});

test('a Lesson 1 Composed Widget is titled by its blocks, or as a composition when it has many', () => {
  assert.equal(widgetTitle(statementComposition([{ kind: 'balance-check' }], '2026')), 'Balance check');
  assert.equal(widgetTitle(statementComposition([{ kind: 'statement-lines', statement: 'balance', lines: ['inventory'], years: ['2026'] }])), 'Balance sheet lines');
  assert.equal(widgetTitle(statementComposition([{ kind: 'balance-check' }, { kind: 'cash-walk' }], '2026')), 'Balance check and cash walk');
  assert.equal(widgetTitle(statementComposition([
    { kind: 'balance-check' },
    { kind: 'group', children: [{ kind: 'cash-walk' }, { kind: 'year-compare', statement: 'income', lines: ['revenue'] }] },
  ], '2026')), 'Composed from Trent’s accounts');
});

test('a Pinned view pane is titled Pinned view, and a second pane with the same title says it is below', () => {
  const live = { view: 'live', widgetTitle: 'Trent’s statements' } as const;
  const pinned = { view: 'pinned', widgetTitle: 'Trent’s statements' } as const;
  assert.deepEqual(paneTitles([live]), ['Trent’s statements']);
  assert.deepEqual(paneTitles([live, pinned]), ['Trent’s statements', 'Pinned view']);
  assert.deepEqual(paneTitles([pinned, live]), ['Pinned view', 'Trent’s statements']);
  assert.deepEqual(paneTitles([live, { view: 'live', widgetTitle: 'Balance check' }]), ['Trent’s statements', 'Balance check']);
  assert.deepEqual(paneTitles([live, live]), ['Trent’s statements', 'Trent’s statements below']);
  assert.deepEqual(paneTitles([]), []);
});
