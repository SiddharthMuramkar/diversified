import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DMART_LESSON2_SOURCES,
  PILOT_LESSON2_PROGRESS_KEY,
  getLesson2AssessmentItems,
  initialLesson2Progress,
  isLesson2Complete,
  parseLesson2Progress,
  startLesson2Assessment,
  submitLesson2Assessment,
} from '../lib/pilot/lesson2-assessment';
import { PILOT_LESSON1_PROGRESS_KEY } from '../lib/pilot/lesson1-assessment';

test('DMart Lesson 2 Final assessment exposes exact filing links, starts with zero Checkpoints, and leaks no keys', () => {
  assert.equal(DMART_LESSON2_SOURCES.issuer, 'Avenue Supermarts Limited (DMart)');
  assert.equal(DMART_LESSON2_SOURCES.scope, 'Consolidated · Audited');
  assert.equal(DMART_LESSON2_SOURCES.unit, '₹ crore');
  assert.equal(
    DMART_LESSON2_SOURCES.links.note54.url,
    'https://api.dmartindia.com/corporate/content/file/v1/6/rvLE0R717OBzm1QTDEgeGFRi1784796038/Annual%20Report%202025-26.pdf#page=248',
  );
  assert.equal(
    DMART_LESSON2_SOURCES.links.note25.url,
    'https://api.dmartindia.com/corporate/content/file/v1/6/rvLE0R717OBzm1QTDEgeGFRi1784796038/Annual%20Report%202025-26.pdf#page=226',
  );
  assert.equal(
    DMART_LESSON2_SOURCES.links.note29.url,
    'https://api.dmartindia.com/corporate/content/file/v1/6/rvLE0R717OBzm1QTDEgeGFRi1784796038/Annual%20Report%202025-26.pdf#page=227',
  );

  const initial = initialLesson2Progress();
  assert.equal(initial.assessmentStarted, false);
  assert.equal(isLesson2Complete(initial), false);

  const started = startLesson2Assessment(initial);
  assert.equal(started.assessmentStarted, true);
  assert.equal(started.activeOutcomeId, 'account-for-both-orders');

  const items = getLesson2AssessmentItems();
  assert.equal(items.length, 2);
  const serialized = JSON.stringify(items);
  assert.doesNotMatch(serialized, /"correct"|"answerKey"|"expected"/);
});

test('Outcome 1 (account for both event orders) requires answer, disclosures, time, scope, unit, and limits reasoning with penalty-free retry', () => {
  const progress = startLesson2Assessment(initialLesson2Progress());

  // Right disclosures/answer, wrong reason/limits must fail.
  const wrongReason = submitLesson2Assessment(progress, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndLimits: 'cash-collection-sets-revenue',
  });
  assert.equal(wrongReason.passed, false);
  assert.equal(wrongReason.progress.outcomes['account-for-both-orders'].independentCredit, false);
  assert.equal(wrongReason.progress.outcomes['account-for-both-orders'].attempts, 1);
  assert.equal(
    wrongReason.progress.outcomes['account-for-both-orders'].itemEligibility['account-for-both-orders-v1-a'],
    'eligible',
  );

  // Wrong unit must also fail.
  const wrongUnit = submitLesson2Assessment(wrongReason.progress, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-rupees',
    reasonAndLimits: 'control-sets-revenue-and-disclosures-are-aggregates',
  });
  assert.equal(wrongUnit.passed, false);
  assert.equal(wrongUnit.progress.outcomes['account-for-both-orders'].attempts, 2);

  // Penalty-free retry succeeds, but Lesson 2 is incomplete until Outcome 2 also passes.
  const passed = submitLesson2Assessment(wrongUnit.progress, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndLimits: 'control-sets-revenue-and-disclosures-are-aggregates',
  });
  assert.equal(passed.passed, true);
  assert.equal(passed.progress.outcomes['account-for-both-orders'].independentCredit, true);
  assert.equal(isLesson2Complete(passed.progress), false);
});

test('Outcome 2 (match merchandise cost to the sale) requires Note 29 disclosure, period, scope, unit, and rounding/limits reasoning; both complete Lesson 2', () => {
  let progress = startLesson2Assessment(initialLesson2Progress());
  progress = submitLesson2Assessment(progress, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndLimits: 'control-sets-revenue-and-disclosures-are-aggregates',
  }).progress;

  // Rejects incorrect reason that claims Note 29 tracks individual order cost or supplier payment sets cost.
  const wrongReason = submitLesson2Assessment(progress, 'match-cost-to-sale', {
    kind: 'match-cost-to-sale',
    costAndInventoryAnswer: 'held-in-inventory-at-march-cost-in-april-note29-aggregate',
    inventoryDisclosure: { note: 'note-29', line: 'inventory-change-adjustment', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndRounding: 'supplier-payment-creates-cost',
  });
  assert.equal(wrongReason.passed, false);
  assert.equal(wrongReason.progress.outcomes['account-for-both-orders'].independentCredit, true);
  assert.equal(isLesson2Complete(wrongReason.progress), false);

  const completed = submitLesson2Assessment(wrongReason.progress, 'match-cost-to-sale', {
    kind: 'match-cost-to-sale',
    costAndInventoryAnswer: 'held-in-inventory-at-march-cost-in-april-note29-aggregate',
    inventoryDisclosure: { note: 'note-29', line: 'inventory-change-adjustment', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndRounding: 'cost-matches-revenue-accept-reported-adjustment-and-rounding',
  });
  assert.equal(completed.passed, true);
  assert.equal(completed.progress.outcomes['match-cost-to-sale'].independentCredit, true);
  assert.equal(isLesson2Complete(completed.progress), true);
});

test('Lesson 2 replacement items expose distinct 30 June / July authored contexts and grade against their own keys', () => {
  const base = startLesson2Assessment(initialLesson2Progress());
  const withReplacement = {
    ...base,
    outcomes: {
      'account-for-both-orders': {
        activeItemId: 'account-for-both-orders-v1-b',
        itemEligibility: {
          'account-for-both-orders-v1-a': 'coached-practice' as const,
          'account-for-both-orders-v1-b': 'eligible' as const,
        },
        independentCredit: false,
        attempts: 0,
      },
      'match-cost-to-sale': {
        activeItemId: 'match-cost-to-sale-v1-b',
        itemEligibility: {
          'match-cost-to-sale-v1-a': 'coached-practice' as const,
          'match-cost-to-sale-v1-b': 'eligible' as const,
        },
        independentCredit: false,
        attempts: 0,
      },
    },
  };

  const items = getLesson2AssessmentItems(withReplacement);
  assert.equal(items[0].variant, 'replacement');
  assert.match(items[0].prompt, /30 June close/i);
  assert.equal(items[1].variant, 'replacement');
  assert.match(items[1].prompt, /paid for in July/i);

  const out1 = submitLesson2Assessment(withReplacement, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'june-receipt-advance-july-revenue-and-june-delivery-receivable',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndLimits: 'control-at-june-vs-july-and-aggregate-limits',
  });
  assert.equal(out1.passed, true);
  assert.equal(out1.earnedCredit, true);

  const out2 = submitLesson2Assessment(out1.progress, 'match-cost-to-sale', {
    kind: 'match-cost-to-sale',
    costAndInventoryAnswer: 'june-batch-cost-in-june-shelf-batch-in-inventory-note29-aggregate',
    inventoryDisclosure: { note: 'note-29', line: 'inventory-change-adjustment', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndRounding: 'june-delivery-matches-cost-july-payment-separate-and-rounding',
  });
  assert.equal(out2.passed, true);
  assert.equal(out2.earnedCredit, true);
  assert.equal(isLesson2Complete(out2.progress), true);
});

test('Lesson 2 versioned browser progress restores valid state, isolates Lesson 1 and legacy keys, omits chats, and enforces item eligibility', () => {
  assert.equal(PILOT_LESSON2_PROGRESS_KEY, 'diversify-pilot-progress:when-a-sale-counts:v1');
  assert.notEqual(PILOT_LESSON2_PROGRESS_KEY, PILOT_LESSON1_PROGRESS_KEY);

  let progress = startLesson2Assessment(initialLesson2Progress());
  progress = submitLesson2Assessment(progress, 'account-for-both-orders', {
    kind: 'account-for-both-orders',
    cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
    goodsRevenue: { note: 'note-54', line: 'goods-revenue-point-in-time', time: 'year-ended-31-march-2026' },
    tradeReceivables: { note: 'note-25', line: 'trade-receivables', time: 'as-at-31-march-2026' },
    customerAdvances: { note: 'note-54', line: 'customer-advances', time: 'as-at-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndLimits: 'control-sets-revenue-and-disclosures-are-aggregates',
  }).progress;

  const restored = parseLesson2Progress(JSON.parse(JSON.stringify(progress)));
  assert.deepEqual(restored, progress);

  assert.equal(
    parseLesson2Progress({
      revision: 2,
      currentIdeaId: 'delivery-earns-sale',
      ideas: {},
    }),
    null,
  );
  assert.equal(
    parseLesson2Progress({
      ...progress,
      chatHistory: ['hello'],
    }),
    null,
  );

  const coachedProgress = {
    ...progress,
    outcomes: {
      ...progress.outcomes,
      'match-cost-to-sale': {
        ...progress.outcomes['match-cost-to-sale'],
        activeItemId: 'match-cost-to-sale-v1-a',
        itemEligibility: {
          ...progress.outcomes['match-cost-to-sale'].itemEligibility,
          'match-cost-to-sale-v1-a': 'coached-practice' as const,
        },
      },
    },
  };

  const attemptOnCoached = submitLesson2Assessment(coachedProgress, 'match-cost-to-sale', {
    kind: 'match-cost-to-sale',
    costAndInventoryAnswer: 'held-in-inventory-at-march-cost-in-april-note29-aggregate',
    inventoryDisclosure: { note: 'note-29', line: 'inventory-change-adjustment', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndRounding: 'cost-matches-revenue-accept-reported-adjustment-and-rounding',
  });
  assert.equal(attemptOnCoached.passed, true);
  assert.equal(attemptOnCoached.earnedCredit, false);
  assert.equal(attemptOnCoached.progress.outcomes['match-cost-to-sale'].independentCredit, false);
});

test('repeat item coaching preserves the last independent cost-matching item with its own authored key', async () => {
  const { coachLesson2Item, canCoachLesson2Item, selectLesson2Outcome } = await import('../lib/pilot/lesson2-assessment');
  let progress = selectLesson2Outcome(startLesson2Assessment(initialLesson2Progress()), 'match-cost-to-sale');
  progress = coachLesson2Item(progress, 'match-cost-to-sale', 'match-cost-to-sale-v1-a');
  progress = coachLesson2Item(progress, 'match-cost-to-sale', 'match-cost-to-sale-v1-b');
  assert.equal(progress.outcomes['match-cost-to-sale'].activeItemId, 'match-cost-to-sale-v1-c');
  assert.equal(canCoachLesson2Item(progress), false);
  assert.deepEqual(parseLesson2Progress(JSON.parse(JSON.stringify(progress))), progress);
  const response = {
    kind: 'match-cost-to-sale' as const,
    costAndInventoryAnswer: 'september-batch-cost-and-shelf-inventory-note29-aggregate',
    inventoryDisclosure: { note: 'note-29', line: 'inventory-change-adjustment', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reasonAndRounding: 'september-sale-october-payment-and-rounding',
  };
  assert.equal(submitLesson2Assessment(progress, 'match-cost-to-sale', {...response, reasonAndRounding: 'june-delivery-matches-cost-july-payment-separate-and-rounding'}).passed, false);
  assert.equal(submitLesson2Assessment(progress, 'match-cost-to-sale', response).earnedCredit, true);
});
