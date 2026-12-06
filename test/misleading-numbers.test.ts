import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveTaxRate, getKiranLease, getKiranResearch, getKiranSharePay, getKiranTax, researchComparison } from '../lib/accounting/misleading-maths';
import { formatRatio } from '../lib/accounting/ratios';

import { getSunResearch, getTrentLease, sunResearchSource, swiggySharePay, taxRows } from '../lib/accounting/misleading-cast';
import { findEngineLesson } from '../lib/engine-lessons';
import { initialEngineProgress, applyEngineWrite, initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';
import { prepareEngineTutorQuestion } from '../lib/server/engine-tutor';

test('the effective rate uses matching profit before tax and is unavailable in loss years', () => {
  assert.equal(effectiveTaxRate(20_000, 100_000), 0.2);
  assert.equal(effectiveTaxRate(0, -4_154), null);
  assert.equal(effectiveTaxRate(0, 0), null);
  assert.deepEqual(getKiranTax(35_000), { taxExpense: 35_000, profitBeforeTax: 100_000, effectiveRate: 0.35, netProfit: 65_000 });
});

test('changing how the baker is paid leaves full compensation expense and profit fixed', () => {
  assert.deepEqual(getKiranSharePay(20, 'expense'), {
    totalPay: 50_000, cashPay: 40_000, sharePay: 10_000, expense: 50_000,
    operatingProfit: 120_000, displayedOperatingProfit: 120_000, addBack: 0,
  });
  assert.deepEqual(getKiranSharePay(80, 'add-back'), {
    totalPay: 50_000, cashPay: 10_000, sharePay: 40_000, expense: 50_000,
    operatingProfit: 120_000, displayedOperatingProfit: 160_000, addBack: 40_000,
  });
  assert.equal(getKiranSharePay(0, 'add-back').displayedOperatingProfit, 120_000);
  assert.equal(getKiranSharePay(100, 'expense').cashPay, 0);
});

test('classifying leases as debt moves leverage while reported obligations and coverage hold', () => {
  const included = getKiranLease('included');
  const excluded = getKiranLease('excluded');
  assert.equal(included.debt, 220_000);
  assert.equal(excluded.debt, 120_000);
  assert.equal(included.obligations, excluded.obligations);
  assert.equal(included.obligations, 270_000);
  assert.equal(included.cash, excluded.cash);
  assert.equal(formatRatio(included.debtShare, 'percent'), '48.89%');
  assert.equal(formatRatio(excluded.debtShare, 'percent'), '34.29%');
  assert.equal(formatRatio(included.debtToEbitda, 'multiple'), '1.22×');
  assert.equal(formatRatio(excluded.debtToEbitda, 'multiple'), '0.67×');
  assert.equal(included.interestCover, excluded.interestCover);
  assert.equal(included.interestCover, 4);
  assert.equal(included.currentRatio, excluded.currentRatio);
  assert.equal(included.currentRatio, 2.2);
  assert.equal(included.quickRatio, excluded.quickRatio);
  assert.equal(included.quickRatio, 1.8);
});

test('immediate straight-line amortisation from five cohorts changes profit, assets and ratios without a cash movement', () => {
  const baseline = getKiranResearch(1);
  const alternative = getKiranResearch(5);
  assert.equal(baseline.amortisation, 30_000);
  assert.equal(baseline.researchAsset, 0);
  assert.equal(baseline.operatingProfit, 120_000);
  assert.equal(baseline.capital, 450_000);
  assert.equal(alternative.spending, 30_000);
  assert.deepEqual(alternative.cohorts.map(({ amortisation, closingAsset }) => [amortisation, closingAsset]), [
    [2000, 0], [2000, 2000], [4000, 8000], [4000, 12000], [6000, 24000],
  ]);
  assert.equal(alternative.amortisation, 18_000);
  assert.equal(alternative.researchAsset, 46_000);
  assert.equal(alternative.operatingProfit, 132_000);
  assert.equal(alternative.assets, 546_000);
  assert.equal(alternative.capital, 496_000);
  assert.equal(formatRatio(baseline.margin, 'percent'), '20%');
  assert.equal(formatRatio(alternative.margin, 'percent'), '22%');
  assert.equal(formatRatio(baseline.allCapitalReturn, 'percent'), '21.33%');
  assert.equal(formatRatio(alternative.allCapitalReturn, 'percent'), '21.29%');
  assert.equal(baseline.spending, alternative.spending);
});

test('life one reproduces expensing and cannot double-capitalize the already capitalized portion', () => {
  const scenario = researchComparison({
    history: [2132.5, 2307.7, 3127.7, 3154.2, 3474.1], operatingProfit: 14794,
    assets: 108785, sales: 58462, capital: 88508,
  }, 5);
  assert.ok(Math.abs(scenario.amortisation - 2839.24) < 1e-8);
  assert.ok(Math.abs(scenario.researchAsset - 6384.42) < 1e-8);
  assert.ok(Math.abs(scenario.operatingProfit - 15428.86) < 1e-8);
});

test('life one matches the original Sun figures and life five uses the exact expensed research series', () => {
  const before = getSunResearch(1);
  const after = getSunResearch(5);
  assert.deepEqual([before.operatingProfit, before.assets, before.capital, before.researchAsset], [14794, 108785, 88508, 0]);
  assert.ok(Math.abs(after.researchAsset - 6384.42) < 1e-8);
  assert.ok(Math.abs(after.amortisation - 2839.24) < 1e-8);
  assert.equal(formatRatio(after.margin, 'percent'), '26.39%');
  assert.equal(formatRatio(after.allCapitalReturn, 'percent'), '13.01%');
  assert.ok(sunResearchSource.pages.includes(7));
  assert.deepEqual(taxRows.map(({ numerator, denominator }) => formatRatio(effectiveTaxRate(numerator, denominator), 'percent')),
    ['Unavailable', '23.03%', '22.88%', '31.83%', '22.44%', '26.37%', '23.51%']);
  assert.deepEqual(getTrentLease('included').debt, 2561);
  assert.deepEqual(getTrentLease('excluded').debt, 500);
  assert.equal(getTrentLease('included').interestCover, getTrentLease('excluded').interestCover);
  assert.deepEqual(swiggySharePay.source.pages, [28, 35, 118, 119]);
});

test('the engine accepts all four authored scenarios, saves inputs and completes all checkpoints', () => {
  const lesson = findEngineLesson('misleading-numbers');
  assert.ok(lesson);
  assert.equal(lesson.ideas.length, 4);
  let progress = initialEngineProgress(lesson);
  for (const { id, widget, checkpoint } of lesson.ideas) {
    const inputs = initialWidgetInputs(widget);
    assert.deepEqual(parseWidgetInputs(widget, inputs), inputs);
    assert.equal(parseWidgetInputs(widget, { ...inputs, unexpected: 1 }), null);
    const wrong = checkpoint.answers.find(({ id }) => id !== checkpoint.correct.answer);
    assert.ok(wrong);
    const retry = applyEngineWrite(lesson, progress, { ideaId: id, inputs, answer: wrong.id, reason: checkpoint.correct.reason });
    assert.ok(retry);
    assert.equal(retry.currentIdeaId, id);
    const completed = applyEngineWrite(lesson, retry, { ideaId: id, inputs, ...checkpoint.correct });
    assert.ok(completed);
    progress = completed;
  }
  assert.equal(progress.currentIdeaId, null);
  assert.equal(parseWidgetInputs(lesson.ideas[0].widget, { tax: 19_999 }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[1].widget, { share: 80 }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[1].widget, { share: 80, treatment: 'add-back' })?.share, 80);
  assert.equal(parseWidgetInputs(lesson.ideas[1].widget, { share: 80, treatment: 'remove-cash' }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[2].widget, { basis: 'net' }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[3].widget, { years: 6 }), null);
});

test('Tutor uses the actual selected scenario, matched Cast rates and sources', () => {
  const requests = [
    { ideaId: 'tax-rates', widgetValues: { tax: 15_000 }, answer: /effective rate is 15%/, cast: /HDFC Bank: tax ₹22,921\.99 cr \/ profit before tax ₹1,02,141\.45 cr = 22\.44%/ },
    { ideaId: 'share-pay', widgetValues: { share: 80, treatment: 'add-back' }, answer: /₹40,000 to show ₹1,60,000/, cast: /Swiggy: share-based pay ₹966 cr, net loss −₹4,154 cr/ },
    { ideaId: 'leases-as-debt', widgetValues: { basis: 'excluded' }, answer: /selected debt is ₹1,20,000 and gross debt to capital is 34\.29%/, cast: /Trent: borrowings ₹500 cr, leases ₹2,061 cr/ },
    { ideaId: 'research-as-investment', widgetValues: { years: 5 }, answer: /charge is ₹18,000 and the additional research asset is ₹46,000/, cast: /illustrative 5-year life ₹6,384\.42 cr/ },
    { ideaId: 'research-as-investment', widgetValues: { years: 2 }, answer: /charge is ₹25,000 and the additional research asset is ₹15,000/, cast: /illustrative 2-year life ₹1,737\.05 cr/ },
  ];
  for (const { ideaId, widgetValues, answer, cast } of requests) {
    const tutor = prepareEngineTutorQuestion({
      lessonId: 'misleading-numbers', version: 1, questionId: 'f9311b3a-0ed2-4f2d-b6a5-b579744e82ca',
      ideaId, widgetValues, question: 'What does this number mean?',
    });
    assert.ok(tutor);
    assert.match(tutor.fallback, answer);
    assert.match(tutor.instructions, cast);
  }
});
