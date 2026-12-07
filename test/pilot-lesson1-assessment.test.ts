import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DMART_ASSESSMENT_SOURCE,
  PILOT_LESSON1_PROGRESS_KEY,
  getLesson1AssessmentItems,
  initialLesson1Progress,
  isLesson1Complete,
  parseLesson1Progress,
  startLesson1Assessment,
  submitLesson1Assessment,
} from '../lib/pilot/lesson1-assessment';

test('DMart Final assessment starts with zero Checkpoints and exposes no answer keys in public items', () => {
  assert.equal(
    DMART_ASSESSMENT_SOURCE.url,
    'https://nsearchives.nseindia.com/corporate/DMART_02052026170224_ASLOutcomeofBoardMeeting02052026.pdf#page=14',
  );
  assert.equal(DMART_ASSESSMENT_SOURCE.issuer, 'Avenue Supermarts Limited (DMart)');
  assert.equal(DMART_ASSESSMENT_SOURCE.unit, '₹ crore');

  const initial = initialLesson1Progress();
  assert.equal(initial.assessmentStarted, false);
  assert.equal(isLesson1Complete(initial), false);

  const started = startLesson1Assessment(initial);
  assert.equal(started.assessmentStarted, true);
  assert.equal(started.activeOutcomeId, 'select-and-read');

  const items = getLesson1AssessmentItems();
  assert.equal(items.length, 2);
  const serializedItems = JSON.stringify(items);
  assert.doesNotMatch(serializedItems, /"correct"|"answerKey"|"expected"/);
});

test('Outcome 1 requires statement, line, time, scope, unit and stock-versus-flow reason, with penalty-free retry', () => {
  const progress = startLesson1Assessment(initialLesson1Progress());

  // Right locators, scope and unit, but wrong reasoning must fail.
  const wrongReason = submitLesson1Assessment(progress, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reason: 'all-year-flows',
  });
  assert.equal(wrongReason.passed, false);
  assert.equal(wrongReason.progress.outcomes['select-and-read'].independentCredit, false);
  assert.equal(wrongReason.progress.outcomes['select-and-read'].attempts, 1);
  assert.equal(
    wrongReason.progress.outcomes['select-and-read'].itemEligibility['select-and-read-v1-a'],
    'eligible',
  );

  // Wrong unit must also fail.
  const wrongUnit = submitLesson1Assessment(wrongReason.progress, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-lakhs',
    reason: 'stock-vs-flow',
  });
  assert.equal(wrongUnit.passed, false);
  assert.equal(wrongUnit.progress.outcomes['select-and-read'].attempts, 2);

  // Penalty-free retry with all criteria succeeds, but Lesson is not complete until Outcome 2 also passes.
  const passed = submitLesson1Assessment(wrongUnit.progress, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reason: 'stock-vs-flow',
  });
  assert.equal(passed.passed, true);
  assert.equal(passed.progress.outcomes['select-and-read'].independentCredit, true);
  assert.equal(isLesson1Complete(passed.progress), false);
});

test('Outcome 2 requires answer, locators, scope, unit, and both measure and limits reasons; both outcomes complete the Lesson', () => {
  let progress = startLesson1Assessment(initialLesson1Progress());
  progress = submitLesson1Assessment(progress, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reason: 'stock-vs-flow',
  }).progress;

  // Correct answer and locators, but wrong limits reason fails.
  const badLimits = submitLesson1Assessment(progress, 'interpret-and-limits', {
    kind: 'interpret-and-limits',
    answer: 'neither-interchangeable-nor-valuation-forecast',
    revenueAndProfitStatement: 'profit-and-loss-year',
    operatingAndReconcilingStatement: 'cash-flow-year',
    closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    measuresReason: 'distinct-measures-and-reconciling-flows',
    limitsReason: 'market-value-equals-equity',
  });
  assert.equal(badLimits.passed, false);
  assert.equal(badLimits.progress.outcomes['select-and-read'].independentCredit, true);
  assert.equal(isLesson1Complete(badLimits.progress), false);

  const completed = submitLesson1Assessment(badLimits.progress, 'interpret-and-limits', {
    kind: 'interpret-and-limits',
    answer: 'neither-interchangeable-nor-valuation-forecast',
    revenueAndProfitStatement: 'profit-and-loss-year',
    operatingAndReconcilingStatement: 'cash-flow-year',
    closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    measuresReason: 'distinct-measures-and-reconciling-flows',
    limitsReason: 'historical-aggregates-only',
  });
  assert.equal(completed.passed, true);
  assert.equal(completed.progress.outcomes['interpret-and-limits'].independentCredit, true);
  assert.equal(isLesson1Complete(completed.progress), true);
});

test('replacement items expose distinct authored forms and grade against their own keys', () => {
  const base = startLesson1Assessment(initialLesson1Progress());
  const withReplacement = {
    ...base,
    outcomes: {
      'select-and-read': {
        activeItemId: 'select-and-read-v1-b',
        itemEligibility: {
          'select-and-read-v1-a': 'coached-practice' as const,
          'select-and-read-v1-b': 'eligible' as const,
        },
        independentCredit: false,
        attempts: 0,
      },
      'interpret-and-limits': {
        activeItemId: 'interpret-and-limits-v1-b',
        itemEligibility: {
          'interpret-and-limits-v1-a': 'coached-practice' as const,
          'interpret-and-limits-v1-b': 'eligible' as const,
        },
        independentCredit: false,
        attempts: 0,
      },
    },
  };
  const items = getLesson1AssessmentItems(withReplacement);
  assert.equal(items[0].variant, 'replacement');
  assert.match(items[0].prompt, /colleague labels/i);
  assert.equal(items[1].variant, 'replacement');
  assert.match(items[1].prompt, /investor calls/i);

  const out1 = submitLesson1Assessment(withReplacement, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reason: 'correct-captions-and-stock-vs-flow',
  });
  assert.equal(out1.passed, true);
  assert.equal(out1.earnedCredit, true);

  const out2 = submitLesson1Assessment(out1.progress, 'interpret-and-limits', {
    kind: 'interpret-and-limits',
    answer: 'correct-all-three-investor-claims',
    revenueAndProfitStatement: 'profit-and-loss-year',
    operatingAndReconcilingStatement: 'cash-flow-year',
    closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    measuresReason: 'sales-operating-cash-and-reconciling-flows-differ',
    limitsReason: 'last-year-profit-neither-values-nor-forecasts',
  });
  assert.equal(out2.passed, true);
  assert.equal(out2.earnedCredit, true);
  assert.equal(isLesson1Complete(out2.progress), true);
});

test('versioned browser progress restores valid state, isolates legacy keys, omits chats/Widgets, and enforces item eligibility', () => {
  assert.equal(PILOT_LESSON1_PROGRESS_KEY, 'diversify-pilot-progress:company-accounts:v1');

  let progress = startLesson1Assessment(initialLesson1Progress());
  progress = submitLesson1Assessment(progress, 'select-and-read', {
    kind: 'select-and-read',
    inventory: { statement: 'balance-sheet', line: 'inventories', time: 'as-at-31-march-2026' },
    profit: { statement: 'profit-and-loss', line: 'total-profit', time: 'year-ended-31-march-2026' },
    operatingCash: { statement: 'cash-flow', line: 'operating-cash', time: 'year-ended-31-march-2026' },
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    reason: 'stock-vs-flow',
  }).progress;

  const restored = parseLesson1Progress(JSON.parse(JSON.stringify(progress)));
  assert.deepEqual(restored, progress);

  assert.equal(
    parseLesson1Progress({
      revision: 2,
      currentIdeaId: 'record-the-past',
      ideas: {},
    }),
    null,
  );
  assert.equal(
    parseLesson1Progress({
      ...progress,
      chatHistory: ['hello'],
    }),
    null,
  );

  const coachedProgress = {
    ...progress,
    outcomes: {
      ...progress.outcomes,
      'interpret-and-limits': {
        ...progress.outcomes['interpret-and-limits'],
        activeItemId: 'interpret-and-limits-v1-a',
        itemEligibility: {
          ...progress.outcomes['interpret-and-limits'].itemEligibility,
          'interpret-and-limits-v1-a': 'coached-practice' as const,
        },
      },
    },
  };
  const attemptOnCoached = submitLesson1Assessment(coachedProgress, 'interpret-and-limits', {
    kind: 'interpret-and-limits',
    answer: 'neither-interchangeable-nor-valuation-forecast',
    revenueAndProfitStatement: 'profit-and-loss-year',
    operatingAndReconcilingStatement: 'cash-flow-year',
    closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    measuresReason: 'distinct-measures-and-reconciling-flows',
    limitsReason: 'historical-aggregates-only',
  });
  assert.equal(attemptOnCoached.passed, true);
  assert.equal(attemptOnCoached.earnedCredit, false);
  assert.equal(attemptOnCoached.progress.outcomes['interpret-and-limits'].independentCredit, false);
});

test('completed coaching replaces the exact active item without recycling coached items', async () => {
  const { coachLesson1Item } = await import('../lib/pilot/lesson1-assessment');
  const initial = startLesson1Assessment(initialLesson1Progress());
  const first = coachLesson1Item(initial, 'interpret-and-limits', 'interpret-and-limits-v1-a');
  assert.equal(first.outcomes['interpret-and-limits'].activeItemId, 'interpret-and-limits-v1-b');
  assert.equal(first.outcomes['interpret-and-limits'].itemEligibility['interpret-and-limits-v1-a'], 'coached-practice');
  assert.deepEqual(first.outcomes['select-and-read'], initial.outcomes['select-and-read']);
  assert.deepEqual(coachLesson1Item(first, 'interpret-and-limits', 'interpret-and-limits-v1-a'), first);
  const second = coachLesson1Item(first, 'interpret-and-limits', 'interpret-and-limits-v1-b');
  assert.equal(second.outcomes['interpret-and-limits'].activeItemId, 'interpret-and-limits-v1-c');
  assert.deepEqual(parseLesson1Progress(JSON.parse(JSON.stringify(second))), second);
});

test('repeat coaching reserves a final independent item, whose answer differs from the first replacement', async () => {
  const { coachLesson1Item, canCoachLesson1Item, selectLesson1Outcome } = await import('../lib/pilot/lesson1-assessment');
  let progress = selectLesson1Outcome(startLesson1Assessment(initialLesson1Progress()), 'interpret-and-limits');
  progress = coachLesson1Item(progress, 'interpret-and-limits', 'interpret-and-limits-v1-a');
  progress = coachLesson1Item(progress, 'interpret-and-limits', 'interpret-and-limits-v1-b');
  assert.equal(canCoachLesson1Item(progress), false);
  const response = {
    kind: 'interpret-and-limits' as const,
    answer: 'correct-board-briefing',
    revenueAndProfitStatement: 'profit-and-loss-year',
    operatingAndReconcilingStatement: 'cash-flow-year',
    closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
    scope: 'consolidated-audited',
    unit: 'inr-crore',
    measuresReason: 'sales-earnings-and-cash-reconciliation',
    limitsReason: 'past-figures-not-market-or-forecast',
  };
  assert.equal(submitLesson1Assessment(progress, 'interpret-and-limits', { ...response, answer: 'correct-all-three-investor-claims' }).passed, false);
  assert.equal(submitLesson1Assessment(progress, 'interpret-and-limits', response).earnedCredit, true);
});
