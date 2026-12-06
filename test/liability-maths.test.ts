import assert from 'node:assert/strict';
import test from 'node:test';
import { bookEquityAfterLoss, debtMaturity, equityHistory, sortLiabilities } from '../lib/accounting/liability-maths';

test('changing the bank loan term moves principal between years and keeps the booked lease and total bank principal', () => {
  const booked = debtMaturity(3);
  const shorter = debtMaturity(2);
  const longer = debtMaturity(6);
  assert.deepEqual(booked.map(({ bank }) => bank), [30_000, 40_000, 50_000, 0, 0]);
  assert.deepEqual(shorter.map(({ bank }) => bank), [60_000, 60_000, 0, 0, 0]);
  assert.deepEqual(longer.map(({ bank }) => bank), [20_000, 20_000, 20_000, 20_000, 20_000, 20_000]);
  assert.deepEqual(booked.map(({ lease }) => lease), [20_000, 20_000, 20_000, 20_000, 20_000]);
  assert.deepEqual(shorter.map(({ lease }) => lease), [20_000, 20_000, 20_000, 20_000, 20_000]);
  assert.deepEqual(longer.map(({ lease }) => lease), [20_000, 20_000, 20_000, 20_000, 20_000, 0]);
  assert.equal(longer.at(-1)?.label, '2031–32');
});

test('the next year opens at the prior closing equity and payouts reduce profit kept once', () => {
  const recorded = equityHistory(80_000, 30_000, 80_000, 30_000);
  assert.deepEqual(recorded.map(({ opening, shares, retained, closing }) => [opening, shares, retained, closing]), [
    [170_000, 10_000, 50_000, 230_000],
    [230_000, 0, 50_000, 280_000],
  ]);
  const edited = equityHistory(70_000, 40_000, -20_000, 10_000);
  assert.deepEqual(edited.map(({ retained, closing }) => [retained, closing]), [
    [30_000, 210_000],
    [-30_000, 180_000],
  ]);
});

test('an asset write-down can take book equity through zero while all liabilities stay due', () => {
  assert.deepEqual(bookEquityAfterLoss(230_000), { assets: 270_000, liabilities: 270_000, equity: 0 });
  assert.deepEqual(bookEquityAfterLoss(250_000), { assets: 250_000, liabilities: 270_000, equity: -20_000 });
});

test('sorting places the full bank and lease balances in borrowings and excludes bills', () => {
  const result = sortLiabilities({
    liability: 'bankLoan', bankLoan: 'borrowing', leaseDebt: 'borrowing',
    payables: 'dues', wagesDue: 'dues', taxDue: 'dues',
  });
  assert.deepEqual(result.amounts, { borrowing: 220_000, dues: 50_000, unsorted: 0 });
  assert.equal(result.correct, 5);
  assert.equal(sortLiabilities({ liability: 'payables', payables: 'borrowing' }).amounts.borrowing, 40_000);
});
