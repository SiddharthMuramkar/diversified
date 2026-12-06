import assert from 'node:assert/strict';
import test from 'node:test';
import { formatRatio } from '../lib/accounting/ratios';
import { debtToCapital, debtToEarnings, grossDebt, interestCover, liquidityRatio } from '../lib/accounting/debt-maths';

test('bakery debt and liquidity use closing balances and one year of earnings', () => {
  const debt = grossDebt({ borrowings: 120_000, leaseDebt: 100_000 });
  assert.equal(debt, 220_000);
  assert.equal(formatRatio(debtToCapital(debt, 230_000), 'percent'), '48.89%');
  assert.equal(formatRatio(debtToCapital(debt, 230_000, 130_000), 'percent'), '28.13%');
  assert.equal(formatRatio(debtToEarnings(debt, 120_000, 60_000), 'multiple'), '1.22×');
  assert.equal(interestCover(120_000, 30_000), 4);
  assert.equal(liquidityRatio(220_000, 100_000), 2.2);
  assert.equal(liquidityRatio(220_000, 100_000, 40_000), 1.8);
});

test('net cash, unavailable debt to earnings, and operating loss retain their meanings', () => {
  assert.equal(grossDebt({ borrowings: 500, leaseDebt: 2061 }, false), 500);
  assert.equal(grossDebt({ borrowings: 500, leaseDebt: 2061 }), 2561);
  assert.equal(formatRatio(debtToCapital(2551, 18_314, 2747), 'percent'), '−1.08%');
  assert.equal(debtToCapital(100, 50, 150), null);
  assert.equal(debtToEarnings(220_000, -60_000, 60_000), null);
  assert.equal(debtToEarnings(220_000, -65_000, 60_000), null);
  assert.equal(interestCover(-15_000, 30_000), -0.5);
  assert.equal(interestCover(0, 30_000), 0);
  assert.equal(interestCover(120_000, 0), null);
  assert.equal(liquidityRatio(220_000, 0), null);
});

import { castDebtFigures } from '../lib/accounting/debt-cast';

test('the six nonbank Cast companies use the same debt and matched operating earnings definitions', () => {
  assert.equal(castDebtFigures.length, 6);
  assert.ok(!castDebtFigures.some(({ id }) => id === 'hdfc-bank'));
  const tata = castDebtFigures.find(({ id }) => id === 'tata-steel');
  const hul = castDebtFigures.find(({ id }) => id === 'hindustan-unilever');
  const swiggy = castDebtFigures.find(({ id }) => id === 'swiggy');
  const ongc = castDebtFigures.find(({ id }) => id === 'ongc');
  const trent = castDebtFigures.find(({ id }) => id === 'trent');
  assert.ok(tata && hul && swiggy && ongc && trent);
  assert.equal(tata.debt, 92_381);
  assert.equal(tata.operatingProfit + tata.da, 34_353);
  assert.equal(formatRatio(debtToEarnings(tata.debt, tata.operatingProfit, tata.da), 'multiple'), '2.69×');
  assert.equal(formatRatio(interestCover(tata.operatingProfit, tata.interest), 'multiple'), '3.13×');
  assert.deepEqual([hul.debt, hul.da, hul.earningsSource.pages], [1478, 1333, [183, 184]]);
  assert.equal(formatRatio(debtToEarnings(hul.debt, hul.operatingProfit, hul.da), 'multiple'), '0.1×');
  assert.deepEqual([swiggy.debt, swiggy.cash, swiggy.operatingProfit + swiggy.da], [2551, 2747, -3231]);
  assert.equal(debtToEarnings(swiggy.debt, swiggy.operatingProfit, swiggy.da), null);
  assert.equal(ongc.da, 37_262.544);
  assert.ok(ongc.earningsSource.pages.includes(570));
  assert.equal(formatRatio(debtToEarnings(ongc.debt, ongc.operatingProfit, ongc.da), 'multiple'), '1.69×');
  assert.equal(formatRatio(liquidityRatio(trent.currentAssets, trent.currentLiabilities), 'multiple'), '1.26×');
  assert.equal(formatRatio(liquidityRatio(trent.currentAssets, trent.currentLiabilities, trent.inventory), 'multiple'), '0.55×');
});

import { findEngineLesson } from '../lib/engine-lessons';
import { initialWidgetInputs, parseWidgetInputs } from '../lib/lesson-engine';
import { prepareEngineTutorQuestion } from '../lib/server/engine-tutor';
import { getKiranDebt } from '../lib/accounting/debt-scenario';
import { debtMarketExample, getCastDebtRows } from '../lib/accounting/debt-cast';

test('live loan and cash alter net capital, while gross capital ignores cash', () => {
  const gross = getKiranDebt('capital', { loan: 120_000, cash: 260_000, basis: 'gross' });
  assert.deepEqual([gross.numerator, gross.denominator], [220_000, 450_000]);
  const net = getKiranDebt('capital', { loan: 120_000, cash: 260_000, basis: 'net' });
  assert.deepEqual([net.numerator, net.denominator], [-40_000, 190_000]);
  assert.match(net.explanation, /Net cash of ₹40,000/);
  assert.equal(debtMarketExample?.marketValue, 483_029);
  assert.equal(formatRatio(debtMarketExample?.marketRatio ?? null, 'percent'), '0.31%');
});

test('a bad year keeps interest fixed; changing the mix of current assets isolates the quick ratio', () => {
  const atOne = getKiranDebt('cover', { profit: 30_000 });
  assert.deepEqual([atOne.numerator, atOne.denominator, atOne.tone], [30_000, 30_000, 'risk']);
  const loss = getKiranDebt('cover', { profit: -15_000 });
  assert.deepEqual([loss.numerator, loss.denominator, loss.tone], [-15_000, 30_000, 'loss']);
  const current = getKiranDebt('liquidity', { inventory: 90_000, basis: 'current' });
  const quick = getKiranDebt('liquidity', { inventory: 90_000, basis: 'quick' });
  assert.deepEqual([current.numerator, quick.numerator, quick.denominator], [220_000, 130_000, 100_000]);
  assert.match(quick.explanation, /unpaid customer bills are ₹0/);
});

test('the engine exposes all four debt Widgets and validates only supported scenarios', () => {
  const lesson = findEngineLesson('carrying-debt');
  assert.ok(lesson);
  assert.equal(lesson.ideas.length, 4);
  for (const { widget } of lesson.ideas) {
    const inputs = initialWidgetInputs(widget);
    assert.deepEqual(parseWidgetInputs(widget, inputs), inputs);
    assert.equal(parseWidgetInputs(widget, { ...inputs, unexpected: 1 }), null);
  }
  assert.equal(parseWidgetInputs(lesson.ideas[0].widget, { loan: 120_000, cash: 260_000, basis: 'market' }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[2].widget, { profit: 29999 }), null);
  assert.equal(parseWidgetInputs(lesson.ideas[3].widget, { inventory: 100000, basis: 'quick' }), null);
});

test('every Tutor question captures the current bakery state and grounded Cast comparison', () => {
  const requests = [
    { ideaId: 'debt-share', widgetValues: { loan: 120_000, cash: 260_000, basis: 'net' }, answer: /Net cash of ₹40,000/, cast: /Swiggy: Net debt −₹196 cr/ },
    { ideaId: 'debt-to-earnings', widgetValues: { loan: 240_000 }, answer: /1\.89×/, cast: /Tata Steel: Gross debt ₹92,381 cr, Annual EBITDA ₹34,353 cr, Debt to EBITDA 2\.69×/ },
    { ideaId: 'interest-cover', widgetValues: { profit: -15_000 }, answer: /−0\.5×.*no positive interest cover/, cast: /Hindustan Unilever: Operating profit ₹13,721 cr, Interest expense ₹410 cr, Interest cover 33\.47×/ },
    { ideaId: 'short-term-cushion', widgetValues: { inventory: 90_000, basis: 'quick' }, answer: /1\.3×/, cast: /Trent: Assets less inventory ₹1,769 cr, Current liabilities ₹3,211 cr, Quick ratio 0\.55×/ },
  ];
  for (const { ideaId, widgetValues, answer, cast } of requests) {
    const tutor = prepareEngineTutorQuestion({
      lessonId: 'carrying-debt', version: 2, questionId: 'f9311b3a-0ed2-4f2d-b6a5-b579744e82ca',
      ideaId, widgetValues, question: 'What does this number mean?',
    });
    assert.ok(tutor);
    assert.match(tutor.fallback, answer);
    assert.match(tutor.instructions, cast);
    assert.match(tutor.instructions, /HDFC Bank is omitted/);
  }
  assert.match(getCastDebtRows('earnings', '').find(({ name }) => name === 'Swiggy')?.note ?? '', /multiple is unavailable/);
});
