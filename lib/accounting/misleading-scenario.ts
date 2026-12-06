import { kiranBakes } from '../kiran-bakes';
import { indianCorporateTaxBenchmark } from './cast';
import { moneyInRupees, moneyInCrore } from './margin-scenario';
import { formatRatio } from './ratios';
import { getKiranLease, getKiranResearch, getKiranSharePay, getKiranTax, type LeaseBasis, type SharePayTreatment } from './misleading-maths';
import { getSunResearch, getTrentLease, sunResearchYears, swiggySharePay, taxBenchmarkPercent, taxRows, sunResearchSource, trentLeaseSource } from './misleading-cast';

type Variant = 'tax' | 'pay' | 'lease' | 'research';
type Money = (amount: number) => string;

const researchNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
/** Calculations keep full precision; only display of derived research amounts is rounded. */
export const researchCroreAmount = (amount: number) => researchNumber.format(amount);
const researchCroreMoney = (amount: number) => `₹${researchCroreAmount(amount)} cr`;

export type CompareRow = { label: string; before: string; after: string };
const compare = (label: string, before: string, after: string): CompareRow => ({ label, before, after });
const percent = (amount: number | null) => formatRatio(amount, 'percent');
const multiple = (amount: number | null) => formatRatio(amount, 'multiple');

export function leaseRows(baseline: ReturnType<typeof getKiranLease>, alternative: ReturnType<typeof getKiranLease>, money: Money): CompareRow[] {
  return [
    compare('Debt counted', money(baseline.debt), money(alternative.debt)),
    compare('Gross debt to capital', percent(baseline.debtShare), percent(alternative.debtShare)),
    compare('Debt to EBITDA', multiple(baseline.debtToEbitda), multiple(alternative.debtToEbitda)),
    compare('Interest cover', multiple(baseline.interestCover), multiple(alternative.interestCover)),
    compare('Current ratio', multiple(baseline.currentRatio), multiple(alternative.currentRatio)),
    compare('Quick ratio', multiple(baseline.quickRatio), multiple(alternative.quickRatio)),
  ];
}

export function researchRows(baseline: ReturnType<typeof getKiranResearch>, alternative: ReturnType<typeof getKiranResearch>, money: Money): CompareRow[] {
  return [
    compare('Year’s research charge', money(baseline.amortisation), money(alternative.amortisation)),
    compare('Additional research asset', money(baseline.researchAsset), money(alternative.researchAsset)),
    compare('Operating profit', money(baseline.operatingProfit), money(alternative.operatingProfit)),
    compare('Closing total assets', money(baseline.assets), money(alternative.assets)),
    compare('Closing gross capital', money(baseline.capital), money(alternative.capital)),
    compare('Operating margin', percent(baseline.margin), percent(alternative.margin)),
    compare('All-capital return', percent(baseline.allCapitalReturn), percent(alternative.allCapitalReturn)),
  ];
}

export function taxExplanation(tax: ReturnType<typeof getKiranTax>) {
  const money = moneyInRupees;
  return `Tax expense is now ${money(tax.taxExpense)} on the same ${money(tax.profitBeforeTax)} of profit before tax. The effective rate is ${percent(tax.effectiveRate)} and net profit becomes ${money(tax.netProfit)}. The bakery's 20% recorded rate and the historical Indian concessional company benchmark of ${taxBenchmarkPercent} stay fixed. This changes the assumed accounting tax expense, not a statutory rate or an amount paid in cash.`;
}

export function payExplanation(pay: ReturnType<typeof getKiranSharePay>, treatment: SharePayTreatment) {
  const money = moneyInRupees;
  return `The baker earns ${money(pay.totalPay)}: ${money(pay.cashPay)} in cash and ${money(pay.sharePay)} in shares. Full pay is still an expense, so operating profit remains ${money(pay.operatingProfit)}. ${treatment === 'add-back' ? `The illustrative adjusted measure adds back ${money(pay.addBack)} to show ${money(pay.displayedOperatingProfit)}, even though the work still costs the owners that compensation.` : 'The displayed operating profit keeps the full expense.'} Changing only the payment mix changes cash paid to the baker; changing only the calculation does not change either payment or expense.`;
}

export function leaseExplanation(lease: ReturnType<typeof getKiranLease>, basis: LeaseBasis) {
  const money = moneyInRupees;
  return `The bank loan is ${money(lease.borrowings)} and the shop lease liability is ${money(lease.leaseDebt)}. ${basis === 'included' ? 'Both count as debt.' : 'Leaving out the lease makes the debt measure smaller.'} The selected debt is ${money(lease.debt)} and gross debt to capital is ${percent(lease.debtShare)}. Debt to EBITDA is ${multiple(lease.debtToEbitda)}. Total recorded obligations ${money(lease.obligations)}, cash ${money(lease.cash)} and interest expense ${money(lease.interest)} stay fixed. Interest cover (${multiple(lease.interestCover)}), current ratio (${multiple(lease.currentRatio)}) and quick ratio (${multiple(lease.quickRatio)}) stay fixed because their inputs are unchanged.`;
}

export function researchExplanation(research: ReturnType<typeof getKiranResearch>, years: number, money: Money) {
  const change = research.spending - research.amortisation;
  const movement = change > 0 ? `rises by ${money(change)}` : change < 0 ? `falls by ${money(-change)}` : 'stays the same';
  return `This year’s research spending stays ${money(research.spending)}. Spread each year’s spending over ${years} ${years === 1 ? 'year' : 'years'}, starting in its spending year, with no leftover value. This year’s total charge is ${money(research.amortisation)} and the additional research asset is ${money(research.researchAsset)}. Operating profit ${movement}, to ${money(research.operatingProfit)}; sales and cash spending stay fixed. The uncharged asset raises closing gross capital to ${money(research.capital)}, and operating margin is ${percent(research.margin)}. After applying the same illustrative 20% operating tax, all-capital return is ${percent(research.allCapitalReturn)}. A higher margin does not guarantee a higher return on the invested money.`;
}

export function describeKiranMisleading(variant: Variant, inputs: Readonly<Record<string, string | number>>): string {
  const prefix = `Kiran Bakes, FY ${kiranBakes.financialYear} (rupees). `;
  switch (variant) {
    case 'tax': return prefix + taxExplanation(getKiranTax(Number(inputs.tax)));
    case 'pay': {
      const treatment: SharePayTreatment = inputs.treatment === 'add-back' ? 'add-back' : 'expense';
      return prefix + payExplanation(getKiranSharePay(Number(inputs.share), treatment), treatment);
    }
    case 'lease': {
      const basis: LeaseBasis = inputs.basis === 'excluded' ? 'excluded' : 'included';
      return prefix + leaseExplanation(getKiranLease(basis), basis);
    }
    case 'research': return prefix + researchExplanation(getKiranResearch(Number(inputs.years)), Number(inputs.years), moneyInRupees);
  }
}

function describeRows(rows: CompareRow[], from: string, to: string) {
  return rows.map(({ label, before, after }) => `${label}: ${from} ${before}; ${to} ${after}.`).join(' ');
}

export function describeCastMisleading(variant: Variant, inputs: Readonly<Record<string, string | number>>): string {
  const scope = 'The Cast FY 2025–26, consolidated, ₹ crore. ';
  switch (variant) {
    case 'tax':
      return scope + `${indianCorporateTaxBenchmark.label}: ${taxBenchmarkPercent}. ` +
        [...indianCorporateTaxBenchmark.sources, ...indianCorporateTaxBenchmark.corroboratingSources].map(({ note, page }) => `${note} (PDF p. ${page}).`).join(' ') +
        ' The reported accounting tax divided by matched profit before tax is not a cash tax rate. ' +
        taxRows.map(({ name, numerator, denominator, note, source }) =>
          `${name}: tax ${moneyInCrore(numerator)} / profit before tax ${moneyInCrore(denominator)} = ${denominator > 0 ? percent(numerator / denominator) : 'Not comparable'}. ${note} PDF pp. ${source?.pages.join(', ')}.`).join(' ');
    case 'pay':
      return scope + `${swiggySharePay.name}: share-based pay ${moneyInCrore(swiggySharePay.sharePay)}, net loss ${moneyInCrore(swiggySharePay.netProfit)}, ${swiggySharePay.adjustedLabel} ${moneyInCrore(swiggySharePay.adjustedProfit)}. ${swiggySharePay.note} PDF pp. ${swiggySharePay.source.pages.join(', ')}.`;
    case 'lease': {
      const included = getTrentLease('included'), excluded = getTrentLease('excluded');
      return scope + `Trent: borrowings ${moneyInCrore(included.borrowings)}, leases ${moneyInCrore(included.leaseDebt)}. ` +
        describeRows(leaseRows(excluded, included, moneyInCrore), 'without leases', 'with leases') +
        ` Same reported cash, obligations, profit and interest. PDF p. ${trentLeaseSource.pages.join(', ')}.`;
    }
    case 'research': {
      const years = Number(inputs.years);
      const before = getSunResearch(1), after = getSunResearch(years);
      return scope + 'Sun Pharma: expense-only revenue research excluding depreciation, not total R&D spending. ' +
        after.cohorts.map(({ spending }, i) => `FY ${sunResearchYears[i]} ${moneyInCrore(spending)}`).join('; ') + '. ' +
        researchExplanation(after, years, researchCroreMoney) + ' ' +
        describeRows(researchRows(before, after, researchCroreMoney), 'reported basis', `illustrative ${years}-year life`) +
        ` PDF pp. ${sunResearchSource.pages.join(', ')}.`;
    }
  }
}
