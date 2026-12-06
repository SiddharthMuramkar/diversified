import assert from 'node:assert/strict';
import test from 'node:test';
import { accountsAt, contractByPeriod, financedOven, flourByPeriod, recordCafeSale, saleByPeriod, spreadOvenCost, statementEffects } from '../lib/accounting/widget-maths';
import { kiranBakes, kiranBakesEvents } from '../lib/kiran-bakes';
import { whenASaleCountsLesson } from '../lib/accounting/when-a-sale-counts';
import { companyAccountsLesson } from '../lib/accounting/company-accounts';
import type { LessonDefinition } from '../lib/lesson-engine';

test('the timeline includes only completed events and reconciles cash and sales at year-end', () => {
  const opening = kiranBakes.balance.opening.cash;
  const events = kiranBakesEvents.timeline;
  assert.deepEqual(accountsAt(opening, events, 0), { cash: 100_000, sales: 0 });
  const ovenDate = events.findIndex(({ date }) => date === kiranBakesEvents.ovenPurchase.date) + 1;
  assert.ok(ovenDate > 0);
  assert.equal(accountsAt(opening, events, ovenDate).cash - accountsAt(opening, events, ovenDate - 1).cash, -100_000);
  assert.deepEqual(accountsAt(opening, events, events.length), { cash: 130_000, sales: 600_000 });
});

test('the oven stays at its purchase price even when a loan finances some or all of it', () => {
  assert.deepEqual(financedOven(100_000, 60_000), { assets: 100_000, liabilities: 60_000, equity: 40_000 });
  assert.equal(financedOven(100_000, 0).equity, 100_000);
  assert.equal(financedOven(100_000, 100_000).equity, 0);
});

test('a loan reaches the balance sheet and cash flow statement', () => {
  const loan = { 'Balance sheet': 'Cash and loan rise', 'Income statement': null, 'Cash flow statement': 'Cash comes in' };
  assert.deepEqual(statementEffects(loan), ['Balance sheet', 'Cash flow statement']);
  assert.deepEqual(statementEffects({ ...loan, 'Income statement': 'Revenue rises' }), [
    'Balance sheet', 'Income statement', 'Cash flow statement',
  ]);
});

test('a part-paid café sale adds profit, cash and an unpaid amount', () => {
  assert.deepEqual(recordCafeSale(20_000, 25, 8_000), { profit: 12_000, receivables: 15_000, cash: 5_000 });
  assert.deepEqual(recordCafeSale(20_000, 0, 8_000), { profit: 12_000, receivables: 20_000, cash: 0 });
  assert.deepEqual(recordCafeSale(40_000, 100, 8_000), { profit: 32_000, receivables: 0, cash: 40_000 });
});

test('changing when the café pays moves cash between months and keeps March sales fixed', () => {
  assert.deepEqual(saleByPeriod(20_000, 75), { marchSales: 20_000, marchCash: 5_000, aprilCash: 15_000 });
  assert.deepEqual(saleByPeriod(20_000, 100), { marchSales: 20_000, marchCash: 0, aprilCash: 20_000 });
  assert.deepEqual(saleByPeriod(20_000, 0), { marchSales: 20_000, marchCash: 20_000, aprilCash: 0 });
});

test('flour stays in stock until the bread that uses it is sold', () => {
  assert.deepEqual(flourByPeriod(12_000, 8_000), { marchCost: 8_000, aprilCost: 4_000, marchCash: -12_000 });
  assert.deepEqual(flourByPeriod(12_000, 0), { marchCost: 0, aprilCost: 12_000, marchCash: -12_000 });
  assert.deepEqual(flourByPeriod(12_000, 12_000), { marchCost: 12_000, aprilCost: 0, marchCash: -12_000 });
});

test('equal yearly deliveries earn equal sales at any advance', () => {
  assert.deepEqual(contractByPeriod(90_000, 3, 30_000), { annualSales: 30_000, cash: [30_000, 30_000, 30_000] });
  assert.deepEqual(contractByPeriod(90_000, 3, 60_000), { annualSales: 30_000, cash: [60_000, 15_000, 15_000] });
  assert.deepEqual(contractByPeriod(90_000, 3, 0), { annualSales: 30_000, cash: [0, 45_000, 45_000] });
  assert.deepEqual(contractByPeriod(90_000, 3, 90_000), { annualSales: 30_000, cash: [90_000, 0, 0] });
});

test('oven use spreads the purchase price and leaves the day-one cash payment unchanged', () => {
  assert.deepEqual(spreadOvenCost(100_000, 5), { annualCharge: 20_000, paidOnPurchase: -100_000 });
  assert.deepEqual(spreadOvenCost(100_000, 2), { annualCharge: 50_000, paidOnPurchase: -100_000 });
  assert.deepEqual(spreadOvenCost(100_000, 10), { annualCharge: 10_000, paidOnPurchase: -100_000 });
  assert.equal(spreadOvenCost(100_000, 3).annualCharge.toFixed(2), '33333.33');
});


test('each first-Lesson Widget follows the bakery with a page-cited Cast example', () => {
  const lesson: LessonDefinition = companyAccountsLesson;
  for (const idea of lesson.ideas) {
    assert.equal(idea.cast?.placement, 'workspace');
    assert.ok(idea.cast.companies.every(({ source }) => /#page=\d+$/.test(source)));
  }
  assert.equal(lesson.ideas[2].cast?.companies.length, 7);
});

test('the long-contract Widget cites Swiggy’s services recognised over time and year-end contract liabilities', () => {
  const lesson: LessonDefinition = whenASaleCountsLesson;
  const example = lesson.ideas.find(({ id }) => id === 'earn-contract-by-delivery')?.cast;
  assert.equal(example?.companies[0].name, 'Swiggy');
  assert.match(example?.companies[0].figures ?? '', /₹1,788.*₹40/);
  assert.match(example?.companies[0].source ?? '', /#page=137$/);
});
