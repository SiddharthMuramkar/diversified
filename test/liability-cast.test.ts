import assert from 'node:assert/strict';
import test from 'node:test';
import { tataSteel } from '../lib/accounting/cast/tata-steel';
import { getCastLiabilities } from '../lib/accounting/liability-cast';

test('Tata Steel’s borrowings maturity bands exclude its separately reported lease liabilities', () => {
  const view = getCastLiabilities(tataSteel, 'maturity');

  assert.deepEqual(view.stacks.map(({ segments }) => segments.map(({ value }) => value)), [
    [21_205], [18_237], [4_064], [9_146], [7_571], [24_809],
  ]);
  assert.match(view.explanation, /₹84,956 crore.*₹7,425 crore/);
  assert.deepEqual(view.sources.map(({ href }) => href.split('#page=')[1]), ['488', '421']);
});
