// Maths and number formats for the Widgets. This module imports nothing, so a client
// Widget can use it without pulling the catalogue or zod into the browser bundle.
// Results keep full precision; only the format functions round. The one exception is
// compound growth, which drops float noise below a millionth of a rupee (see `settle`).

// signDisplay 'negative' keeps an amount that rounds to zero from showing as "−₹0".
const rupees0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0, signDisplay: 'negative' });
// 'exceptZero' signs a gain as well as a loss, and leaves a change that rounds to zero bare.
const signedRupees0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
const growthFactor = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const percentFormats = new Map<number, Intl.NumberFormat>();
const signedPointFormats = new Map<number, Intl.NumberFormat>();
const correlation1 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// The value today of a payment due in one year. Lives here so the Widgets can use it
// without zod; `lib/lesson.ts` re-exports it for the Lesson.
export function presentValuePaise(futurePaise: number, rateBps: number) {
  return Math.round((futurePaise * 10_000) / (10_000 + rateBps));
}

// Rounds an amount to a millionth of a rupee. A power is not exact in floating point:
// ₹1,00,000 at 15% for 3 years is ₹1,52,087.50, but comes out as 152087.49999999997 and
// would print as ₹1,52,087. Settled, it is 152087.5 and prints as ₹1,52,088.
const settle = (rupees: number) => Math.round(rupees * 1e6) / 1e6;

// A sum invested today, grown at an annual rate (in basis points) compounded once a year.
export function compoundGrowth(principalRupees: number, rateBps: number, years: number) {
  return settle(principalRupees * ((10_000 + rateBps) / 10_000) ** years);
}

// The part of compound growth that is growth on earlier growth: the compound amount less
// the principal and simple yearly growth. Both terms are written so that after one year,
// or at 0%, they are the same double and the result is exactly 0.
export function growthOnGrowth(principalRupees: number, rateBps: number, years: number) {
  return settle(principalRupees * (((10_000 + rateBps) / 10_000) ** years - (10_000 + rateBps * years) / 10_000));
}

// Simple yearly growth: the same slice of the starting sum every year, never of the growth
// already added. Principal + simpleGrowth + growthOnGrowth is compoundGrowth.
export function simpleGrowth(principalRupees: number, rateBps: number, years: number) {
  return (principalRupees * rateBps * years) / 10_000;
}

// The smallest band a stacked bar draws, as a share of the chart's height. The compound
// growth chart is 9rem tall, so 2% is about 3px: the 2px gap under the band and 1px of colour.
export const MIN_BAND_SHARE = 0.02;

// One bar of the compound-growth chart, as it is drawn: what was put in (`base`), growth on
// that sum (`onSum`) and growth on earlier growth (`onGrowth`), after `year` of `years`. The
// three always add up to `total`, so a bar is exactly as tall as its value.
//
// A band needs MIN_BAND_SHARE of the chart, whose top is the last bar, to be drawn with its
// gap. Growth too thin for that is drawn as part of the band under it: the two kinds of
// growth as one `onSum` band until each has room, and growth thinner still as part of
// `base`. At this share `onSum` always has room before `onGrowth` does, so a band never
// stands in for a larger one.
export function growthBands(principalRupees: number, rateBps: number, year: number, years: number) {
  const room = MIN_BAND_SHARE * compoundGrowth(principalRupees, rateBps, years);
  const total = compoundGrowth(principalRupees, rateBps, year);
  let base = principalRupees;
  let onSum = simpleGrowth(principalRupees, rateBps, year);
  let onGrowth = growthOnGrowth(principalRupees, rateBps, year);
  if (onSum < room || onGrowth < room) {
    onSum += onGrowth;
    onGrowth = 0;
  }
  if (onSum < room) {
    base += onSum;
    onSum = 0;
  }
  return { total, base, onSum, onGrowth };
}

// True when a result is already a whole number of the unit it is shown in, so a formula can
// say "=" and must otherwise say "≈". The tolerance absorbs float noise (1.1² × 1,00,000 is
// 121000.00000000001) and is far below any real fraction these Widgets produce.
export function isWholeNumber(value: number) {
  return Math.abs(value - Math.round(value)) < 1e-6;
}

// The change between two amounts as they are shown, in whole rupees. Each is rounded first
// and then they are subtracted, so the numbers on screen agree: ₹85,938 against ₹1,00,000
// is −₹14,062. Rounding the exact change, −₹14,062.50, would print −₹14,063.
export function changeInWholeRupees(fromRupees: number, toRupees: number) {
  return Math.round(toRupees) - Math.round(fromRupees);
}

// A rate in basis points, rounded to what formatPercent shows with that many decimals, still
// in basis points. Round each rate with this before subtracting one from another, and the
// numbers on screen add up: 15.0% − 1.8 points = 13.2%.
export function roundBpsToPercent(bps: number, fractionDigits: number) {
  const step = 10 ** (2 - fractionDigits);
  return Math.round(bps / step) * step;
}

// One basis point is a hundredth of a percent: 25 bps = 0.25%.
export function bpsToPercent(bps: number) {
  return bps / 100;
}

// Rounds to whole basis points, which also removes float noise (0.29 * 100 is 28.999…).
export function percentToBps(percent: number) {
  return Math.round(percent * 100);
}

// Interest for one year on a whole loan at a rate given in basis points. Used for the
// extra interest a rate change costs: 25 bps on ₹50,00,000 is ₹12,500 a year.
export function interestForBps(principalRupees: number, bps: number) {
  return (principalRupees * bps) / 10_000;
}

export type TwoAssetMix = {
  weightAPercent: number; // whole percent in the first asset, 0 to 100; the rest is in the second
  volABps: number; // yearly volatility of each asset, in whole basis points
  volBBps: number;
  correlationHundredths: number; // −100 to 100, so 0.3 is 30
};

// Volatility of a two-asset portfolio, in basis points:
// sqrt(wA²σA² + wB²σB² + 2 wA wB ρ σA σB).
// The sum is done in whole units and divided once at the end. Every product stays below
// 2^53, so it is exact, and at correlation −1 it equals 100(wAσA − wBσB)² ≥ 0. In fractions,
// float error can make that variance slightly negative and the square root NaN.
export function portfolioVolatilityBps({ weightAPercent, volABps, volBBps, correlationHundredths }: TwoAssetMix) {
  const weightBPercent = 100 - weightAPercent;
  const a = weightAPercent * volABps;
  const b = weightBPercent * volBBps;
  const variance = 100 * (a * a + b * b) + 2 * correlationHundredths * a * b;
  // variance is in units of (1% × 1 bp)² × 100, so its root is the answer × 1,000.
  return Math.sqrt(Math.max(0, variance)) / 1000;
}

// Whole rupees with Indian grouping (₹2,15,892) and a true minus sign (−₹75).
export function formatRupees0(rupees: number) {
  return rupees0.format(rupees).replace('-', '−');
}

// A change in whole rupees, always signed: "+₹1,15,892", "−₹8,333", and "₹0" for a change
// that rounds to nothing.
export function formatSignedRupees0(rupees: number) {
  return signedRupees0.format(rupees).replace('-', '−');
}

// What a sum is multiplied by in one year at a rate in basis points: 8% → "1.08".
export function formatGrowthFactor(rateBps: number) {
  return growthFactor.format((10_000 + rateBps) / 10_000);
}

// A rate in basis points as a percent with a fixed number of decimals: 25 bps → "0.25%".
export function formatPercent(bps: number, fractionDigits: number) {
  let format = percentFormats.get(fractionDigits);
  if (!format) {
    format = new Intl.NumberFormat('en-IN', { style: 'percent', minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
    percentFormats.set(fractionDigits, format);
  }
  return format.format(bps / 10_000).replace('-', '−');
}

// A difference between two rates, given in basis points, as signed percentage points with a
// fixed number of decimals: −177.12 → "−1.8". No sign on a difference that rounds to zero.
export function formatSignedPoints(bps: number, fractionDigits: number) {
  let format = signedPointFormats.get(fractionDigits);
  if (!format) {
    format = new Intl.NumberFormat('en-IN', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits, signDisplay: 'exceptZero' });
    signedPointFormats.set(fractionDigits, format);
  }
  return format.format(bps / 100).replace('-', '−');
}

// A correlation given in hundredths, to one decimal with a true minus sign: −50 → "−0.5".
export function formatCorrelation(hundredths: number) {
  return correlation1.format(hundredths / 100).replace('-', '−');
}
