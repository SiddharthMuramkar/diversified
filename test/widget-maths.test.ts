import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bpsToPercent, changeInWholeRupees, compoundGrowth, growthBands, growthOnGrowth, formatCorrelation, formatGrowthFactor, formatPercent,
  formatRupees0, formatSignedPoints, formatSignedRupees0, interestForBps, isWholeNumber, MIN_BAND_SHARE, percentToBps,
  portfolioVolatilityBps, presentValuePaise, roundBpsToPercent, simpleGrowth,
} from '../lib/widget-maths';

// A rupee amount as printed, back as a number: "−₹8,333" → −8333.
const rupeesShown = (text: string) => Number(text.replace('−', '-').replace(/[₹,+]/g, ''));

// Weight of the first asset in whole percent, volatilities in basis points, correlation in hundredths.
const volatility = (weightA: number, volABps: number, volBBps: number, correlation: number) =>
  portfolioVolatilityBps({ weightAPercent: weightA, volABps, volBBps, correlationHundredths: correlation });

test('compound growth matches the time-value golden value', () => {
  const amount = compoundGrowth(1_00_000, 800, 10);
  assert.equal(Math.round(amount * 100), 2_15_89_250);
  assert.equal(formatRupees0(amount), '₹2,15,892');
});

test('compound growth leaves the sum unchanged at 0% or after 0 years, and grows it every year', () => {
  assert.equal(compoundGrowth(1_00_000, 0, 30), 1_00_000);
  assert.equal(compoundGrowth(1_00_000, 1200, 0), 1_00_000);
  assert.deepEqual([1, 2, 3].map((years) => compoundGrowth(1_00_000, 1000, years).toFixed(2)), ['110000.00', '121000.00', '133100.00']);
});

test('growth on growth is what compounding adds beyond simple yearly growth', () => {
  const extra = growthOnGrowth(1_00_000, 800, 10);
  assert.equal(Math.round(extra * 100), 35_89_250);
  assert.equal(formatRupees0(extra), '₹35,892');
  assert.equal(growthOnGrowth(1_00_000, 800, 1), 0);
  assert.equal(growthOnGrowth(1_00_000, 0, 30), 0);
  assert.equal(growthOnGrowth(1_00_000, 1000, 2).toFixed(2), '1000.00');
});

test('basis points convert to percent and back exactly', () => {
  assert.deepEqual([0, 1, 7, 25, 35, 100, 850].map(bpsToPercent), [0, 0.01, 0.07, 0.25, 0.35, 1, 8.5]);
  assert.deepEqual([0, 0.01, 0.07, 0.25, 0.35, 0.29, 1, 8.5].map(percentToBps), [0, 1, 7, 25, 35, 29, 100, 850]);
});

test('a change in basis points changes a year of interest on a sample loan', () => {
  assert.deepEqual([0, 1, 25, 35, 100].map((bps) => interestForBps(50_00_000, bps)), [0, 500, 12_500, 17_500, 50_000]);
  assert.equal(formatRupees0(interestForBps(50_00_000, 25)), '₹12,500');
});

test('with all the money in one asset, the portfolio has that asset’s volatility', () => {
  for (const correlation of [-100, 0, 100]) {
    assert.equal(volatility(100, 2000, 1000, correlation), 2000);
    assert.equal(volatility(0, 2000, 1000, correlation), 1000);
  }
});

test('at correlation 1 the volatility is the weighted average, so mixing removes no risk', () => {
  assert.equal(volatility(50, 2000, 3000, 100), 2500);
  assert.equal(volatility(50, 2000, 2000, 100), 2000);
});

test('at correlation 0 a 50/50 mix is less volatile than either asset', () => {
  assert.equal(volatility(50, 2000, 2000, 0).toFixed(4), '1414.2136');
  assert.equal(volatility(50, 2000, 1000, 0).toFixed(4), '1118.0340');
});

test('at correlation −1 the right mix cancels the risk to exactly zero, never NaN or below zero', () => {
  assert.equal(volatility(50, 2000, 2000, -100), 0);
  assert.equal(volatility(75, 1000, 3000, -100), 0);
  assert.equal(volatility(25, 1000, 3000, -100), 2000);
  for (let weight = 0; weight <= 100; weight += 5) {
    for (const [volA, volB] of [[1000, 3000], [2000, 2000], [500, 4500], [1800, 1200]]) {
      const result = volatility(weight, volA, volB, -100);
      assert.ok(result >= 0, `weight ${weight}, ${volA}/${volB}: ${result}`);
    }
  }
});

test('display formats round only at the end: rupees, percent and correlation', () => {
  assert.deepEqual([0, 75, 1_00_000, 2_15_892.4997, 91_666.67].map(formatRupees0), ['₹0', '₹75', '₹1,00,000', '₹2,15,892', '₹91,667']);
  assert.equal(formatRupees0(-75), '−₹75');
  assert.deepEqual([-0, -0.0001, -0.4].map(formatRupees0), ['₹0', '₹0', '₹0']);
  assert.deepEqual([[25, 2], [7, 2], [100, 2], [800, 0], [1250, 0]].map(([bps, digits]) => formatPercent(bps, digits)), ['0.25%', '0.07%', '1.00%', '8%', '13%']);
  assert.deepEqual([1118.034, 1414.2136, 2000, 0].map((bps) => formatPercent(bps, 1)), ['11.2%', '14.1%', '20.0%', '0.0%']);
  assert.deepEqual([-100, -50, 0, 30, 100].map(formatCorrelation), ['−1.0', '−0.5', '0.0', '0.3', '1.0']);
});

test('the landing present value reuses the Lesson maths: ₹1,10,000 in one year', () => {
  assert.deepEqual([1000, 2000, 0].map((rate) => formatRupees0(presentValuePaise(1_10_00_000, rate) / 100)), ['₹1,00,000', '₹91,667', '₹1,10,000']);
});

test('the landing present value shows a change that agrees with the two values it compares', () => {
  const start = presentValuePaise(1_10_00_000, 1000) / 100;
  for (let rate = 0; rate <= 3000; rate += 100) {
    const today = presentValuePaise(1_10_00_000, rate) / 100;
    const change = formatSignedRupees0(changeInWholeRupees(start, today));
    assert.equal(rupeesShown(formatRupees0(today)) - rupeesShown(formatRupees0(start)), rupeesShown(change), `${rate} bps: ${change}`);
  }
  assert.deepEqual([2000, 1000, 0].map((rate) => formatSignedRupees0(changeInWholeRupees(start, presentValuePaise(1_10_00_000, rate) / 100))), ['−₹8,333', '₹0', '+₹10,000']);
  // At 28% today's value is ₹85,937.50: shown as ₹85,938, so the change shown is −₹14,062.
  assert.equal(formatRupees0(presentValuePaise(1_10_00_000, 2800) / 100), '₹85,938');
  assert.equal(formatSignedRupees0(changeInWholeRupees(start, presentValuePaise(1_10_00_000, 2800) / 100)), '−₹14,062');
});

test('lower correlation always means lower portfolio volatility for a mix', () => {
  const results = [100, 50, 0, -50, -100].map((correlation) => volatility(60, 2000, 1500, correlation));
  for (let index = 1; index < results.length; index += 1) assert.ok(results[index] < results[index - 1]);
});

test('simple growth is the same slice of the starting sum each year, and the three parts make the compound amount', () => {
  assert.equal(simpleGrowth(1_00_000, 800, 10), 80_000);
  assert.equal(simpleGrowth(1_00_000, 0, 30), 0);
  assert.equal(simpleGrowth(1_00_000, 1500, 0), 0);
  for (let rate = 0; rate <= 1500; rate += 100) {
    for (let years = 0; years <= 30; years += 1) {
      const parts = 1_00_000 + simpleGrowth(1_00_000, rate, years) + growthOnGrowth(1_00_000, rate, years);
      const whole = compoundGrowth(1_00_000, rate, years);
      assert.ok(Math.abs(parts - whole) < 1e-6, `${rate} bps, ${years} years: ${parts} against ${whole}`);
      assert.ok(growthOnGrowth(1_00_000, rate, years) >= 0, `${rate} bps, ${years} years`);
      // And as printed: the three amounts in the key add up to the key number, and the growth beside it too.
      const shown = [simpleGrowth(1_00_000, rate, years), growthOnGrowth(1_00_000, rate, years), whole].map((amount) => rupeesShown(formatRupees0(amount)));
      assert.equal(1_00_000 + shown[0] + shown[1], shown[2], `${rate} bps, ${years} years`);
      assert.equal(rupeesShown(formatSignedRupees0(whole - 1_00_000)), shown[2] - 1_00_000, `${rate} bps, ${years} years`);
      // The amount printed is the exact amount rounded half up, worked out in whole numbers.
      const den = BigInt(100) ** BigInt(years);
      const num = BigInt(1_00_000) * BigInt(100 + rate / 100) ** BigInt(years);
      assert.equal(BigInt(rupeesShown(formatRupees0(whole))), (BigInt(2) * num + den) / (BigInt(2) * den), `${rate} bps, ${years} years`);
    }
  }
});

test('compound growth drops float noise, so an exact half rupee rounds up', () => {
  // ₹1,00,000 × 1.15³ is ₹1,52,087.50 exactly; as a raw double it is 152087.49999999997.
  assert.equal(compoundGrowth(1_00_000, 1500, 3), 152_087.5);
  assert.equal(growthOnGrowth(1_00_000, 1500, 3), 7_087.5);
  assert.deepEqual([compoundGrowth(1_00_000, 1500, 3), growthOnGrowth(1_00_000, 1500, 3)].map(formatRupees0), ['₹1,52,088', '₹7,088']);
  assert.equal(formatRupees0(compoundGrowth(1_00_000, 500, 3)), '₹1,15,763'); // ₹1,15,762.50, the other exact half
});

test('a bar of the compound-growth chart is as tall as its value, and no band in it is too thin to draw', () => {
  // The start state, 8% for 10 years. Year 4 has ₹4,049 of growth on growth, under 2% of the
  // chart, so it is drawn with the growth under it. By year 5 it has room for a band of its own.
  assert.deepEqual(growthBands(1_00_000, 800, 0, 10), { total: 1_00_000, base: 1_00_000, onSum: 0, onGrowth: 0 });
  assert.deepEqual(growthBands(1_00_000, 800, 4, 10), { total: 136_048.896, base: 1_00_000, onSum: 36_048.896, onGrowth: 0 });
  assert.deepEqual(growthBands(1_00_000, 800, 5, 10), { total: 146_932.80768, base: 1_00_000, onSum: 40_000, onGrowth: 6_932.80768 });
  // At 15% for 30 years the last bar is 66 times the first: a year's ₹15,000 is far too thin, and is drawn in the bar.
  assert.deepEqual(growthBands(1_00_000, 1500, 1, 30), { total: 1_15_000, base: 1_15_000, onSum: 0, onGrowth: 0 });

  for (let rate = 0; rate <= 1500; rate += 100) {
    for (let years = 1; years <= 30; years += 1) {
      const room = MIN_BAND_SHARE * compoundGrowth(1_00_000, rate, years);
      for (let year = 0; year <= years; year += 1) {
        const state = `${rate} bps, year ${year} of ${years}`;
        const bar = growthBands(1_00_000, rate, year, years);
        const [onSum, onGrowth] = [simpleGrowth(1_00_000, rate, year), growthOnGrowth(1_00_000, rate, year)];
        assert.equal(bar.total, compoundGrowth(1_00_000, rate, year), state);
        assert.ok(Math.abs(bar.base + bar.onSum + bar.onGrowth - bar.total) < 1e-6, state);
        for (const band of [bar.onSum, bar.onGrowth]) assert.ok(band === 0 || band >= room, `${state}: a band of ${band}`);
        // What was put in is drawn at its own height wherever growth is drawn over it.
        assert.ok(bar.onSum > 0 ? bar.base === 1_00_000 : bar.onGrowth === 0, state);
        // Two growth bands are the two true amounts. Growth on the sum always has room first.
        if (bar.onGrowth > 0) assert.deepEqual([bar.onSum, bar.onGrowth], [onSum, onGrowth], state);
        if (onGrowth >= room) assert.ok(onSum >= room, state);
      }
    }
  }
});

test('a change in rupees always carries its sign, and none when it rounds to zero', () => {
  assert.deepEqual([1_15_892.4997, -8_333.33, 75].map(formatSignedRupees0), ['+₹1,15,892', '−₹8,333', '+₹75']);
  assert.deepEqual([0, -0, -0.4, 0.4].map(formatSignedRupees0), ['₹0', '₹0', '₹0', '₹0']);
});

test('the growth factor is one plus the rate, to at least two decimals', () => {
  assert.deepEqual([1000, 800, 0, 1500, 2000, 1025].map(formatGrowthFactor), ['1.10', '1.08', '1.00', '1.15', '1.20', '1.1025']);
});

test('a difference between two rates reads in signed percentage points', () => {
  assert.deepEqual([-177.12, 0, -4, 4, 250, -1000].map((bps) => formatSignedPoints(bps, 1)), ['−1.8', '0.0', '0.0', '0.0', '+2.5', '−10.0']);
});

test('a formula says "=" only when its result is a whole number of the unit shown', () => {
  assert.equal(isWholeNumber(compoundGrowth(1_00_000, 800, 10)), false); // ₹2,15,892.50
  assert.equal(isWholeNumber(compoundGrowth(1_00_000, 1000, 2)), true); // 121000.00000000001 as a double
  assert.equal(isWholeNumber(compoundGrowth(1_00_000, 0, 30)), true);
  assert.equal(isWholeNumber((1_10_000 * 10_000) / (10_000 + 1000)), true); // ₹1,10,000 ÷ 1.10
  assert.equal(isWholeNumber((1_10_000 * 10_000) / (10_000 + 2000)), false); // ₹91,666.67
  // Every state the compound-growth Widget can show, against exact whole-number arithmetic.
  for (let percent = 0; percent <= 15; percent += 1) {
    for (let years = 1; years <= 30; years += 1) {
      const exact = (BigInt(1_00_000) * BigInt(100 + percent) ** BigInt(years)) % BigInt(100) ** BigInt(years) === BigInt(0);
      assert.equal(isWholeNumber(compoundGrowth(1_00_000, percent * 100, years)), exact, `${percent}%, ${years} years`);
    }
  }
});

test('the diversification numbers on screen add up: in step, less the gap, is the mix', () => {
  assert.deepEqual([1322.88, 1500, 1118.034, 0].map((bps) => roundBpsToPercent(bps, 1)), [1320, 1500, 1120, 0]);
  assert.deepEqual([25.4, 849.6].map((bps) => roundBpsToPercent(bps, 2)), [25, 850]);
  const tenths = (text: string) => Math.round(Number(text.replace('−', '-').replace('%', '')) * 10);
  for (let weight = 0; weight <= 100; weight += 5) {
    for (let correlation = -100; correlation <= 100; correlation += 10) {
      const mix = roundBpsToPercent(volatility(weight, 2000, 1000, correlation), 1);
      const inStep = roundBpsToPercent(volatility(weight, 2000, 1000, 100), 1);
      const [mixText, inStepText, gapText] = [formatPercent(mix, 1), formatPercent(inStep, 1), formatSignedPoints(mix - inStep, 1)];
      assert.equal(tenths(inStepText) + tenths(gapText), tenths(mixText), `${weight}% in A at ${correlation}: ${inStepText} ${gapText} = ${mixText}`);
      // Rounding first never changes what the mix itself reads as.
      assert.equal(mixText, formatPercent(volatility(weight, 2000, 1000, correlation), 1), `${weight}% in A at ${correlation}`);
      assert.ok(mix <= inStep, `${weight}% in A at ${correlation}`);
    }
  }
  assert.equal(formatSignedPoints(roundBpsToPercent(volatility(50, 2000, 1000, 50), 1) - 1500, 1), '−1.8');
});
