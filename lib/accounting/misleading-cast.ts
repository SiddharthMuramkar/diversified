import { cast, indianCorporateTaxBenchmark, type CastCompany, type CastFigure } from './cast';
import { trent } from './cast/trent';
import { swiggy } from './cast/swiggy';
import { sunPharma } from './cast/sun-pharma';
import { castDebtFigures } from './debt-cast';
import { investedCapital } from './return-maths';
import { effectiveTaxRate, leaseComparison, researchComparison, type LeaseBasis } from './misleading-maths';
import type { RatioComparisonRow, RatioSource } from './ratios';

const exact = (figure: CastFigure) => figure.exactCrore ?? figure.crore;

function sourcePages(company: CastCompany, ...figures: readonly CastFigure[]): RatioSource {
  return {
    url: company.report.url,
    pages: [...new Set(figures.flatMap(({ page, additionalPages }) => [page, ...(additionalPages ?? [])]))].sort((a, b) => a - b),
  };
}

export const taxLabels = {
  numerator: 'Tax expense', denominator: 'Profit before tax', result: 'Effective tax rate',
};

export const taxRows: readonly RatioComparisonRow[] = cast.map((company) => {
  const { profitBeforeTax, taxExpense, scope } = company.extras.effectiveTax;
  const denominator = exact(profitBeforeTax);
  return {
    name: company.name, numerator: exact(taxExpense), denominator,
    note: scope + (effectiveTaxRate(exact(taxExpense), denominator) === null ? ' Not comparable in a loss year; zero tax is not a zero statutory rate.' : ''),
    source: sourcePages(company, profitBeforeTax, taxExpense),
  };
});

export const taxBenchmarkPercent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 3 }).format(indianCorporateTaxBenchmark.rate);

export const swiggySharePay = {
  name: swiggy.name,
  sharePay: swiggy.extras.shareBasedPay.crore,
  netProfit: swiggy.income.netProfit.crore,
  adjustedProfit: swiggy.extras.adjustedProfit.figure.crore,
  adjustedLabel: swiggy.extras.adjustedProfit.label,
  source: sourcePages(swiggy, swiggy.extras.shareBasedPay, swiggy.extras.adjustedProfit.figure, swiggy.income.netProfit),
  note: 'The cash-flow statement adds back share-based pay because it is noncash. The company’s Adjusted EBITDA adjusts EBITDA for other income, exceptional items, associate losses, share pay and lease rental expense. Net loss and Adjusted EBITDA are not the same profit layer; adding only share pay to net loss cannot reconstruct Adjusted EBITDA.',
};

const trentDebt = (() => {
  const figures = castDebtFigures.find(({ id }) => id === trent.id);
  if (!figures) throw new Error('Missing Trent debt figures.');
  return figures;
})();

export function getTrentLease(basis: LeaseBasis) {
  const book = trent.balance.closing;
  return leaseComparison({ ...trentDebt, obligations: book.totalAssets.crore - book.equity.crore }, basis);
}

export const trentLeaseSource = {
  url: trent.report.url,
  pages: [213],
};

const researchHistory = sunPharma.extras.expensedResearchHistory;

export const sunResearchYears = researchHistory.map(({ financialYear }) => financialYear);

export function getSunResearch(years: number) {
  const { income, balance: { closing } } = sunPharma;
  return researchComparison({
    history: researchHistory.map(({ figure }) => exact(figure)),
    operatingProfit: income.operatingProfit.crore, assets: closing.totalAssets.crore, sales: income.sales.crore,
    capital: investedCapital({ equity: closing.equity.crore, borrowings: closing.borrowings.crore, leaseDebt: closing.leaseDebt.crore }),
  }, years);
}

export const sunResearchSource = sourcePages(sunPharma, ...researchHistory.map(({ figure }) => figure),
  sunPharma.income.operatingProfit, sunPharma.income.sales, sunPharma.balance.closing.totalAssets,
  sunPharma.balance.closing.equity, sunPharma.balance.closing.borrowings, sunPharma.balance.closing.leaseDebt);
