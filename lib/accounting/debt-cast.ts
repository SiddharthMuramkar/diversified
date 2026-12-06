import { cast, type CastCompany, type CastFigure } from './cast';
import { debtCapitalOperands, debtToCapital, grossDebt } from './debt-maths';
import { moneyInCrore } from './margin-scenario';
import { formatRatio, ratioValue, type RatioComparisonRow, type RatioSource } from './ratios';
import { debtFormat, debtLabels, type DebtVariant } from './debt-scenario';

function sourcePages(company: CastCompany, ...figures: readonly CastFigure[]): RatioSource {
  return {
    url: company.report.url,
    pages: [...new Set(figures.flatMap(({ page, additionalPages }) => [page, ...(additionalPages ?? [])]))].sort((a, b) => a - b),
  };
}

export const castDebtFigures = cast.flatMap((company) => {
  if (company.kind === 'bank') return [];
  const { borrowings, leaseDebt, cash, equity, currentAssets, currentLiabilities, inventory } = company.balance.closing;
  const { operatingProfit, interest } = company.income;
  const da = company.extras.operatingDepreciationAndAmortisation ?? company.extras.depreciation;
  const marketValue = company.extras.marketValue;

  if (!da) throw new Error(`Missing operating depreciation and amortisation for ${company.name}`);

  return [{
    id: company.id, name: company.name,
    borrowings: borrowings.crore, leaseDebt: leaseDebt.crore,
    debt: grossDebt({ borrowings: borrowings.crore, leaseDebt: leaseDebt.crore }),
    cash: cash.crore, equity: equity.crore,
    operatingProfit: operatingProfit.crore, interest: interest.crore,
    da: da.exactCrore ?? da.crore,
    currentAssets: currentAssets.crore, currentLiabilities: currentLiabilities.crore, inventory: inventory.crore,
    capitalSource: sourcePages(company, borrowings, leaseDebt, equity),
    netCapitalSource: sourcePages(company, borrowings, leaseDebt, cash, equity),
    earningsSource: sourcePages(company, borrowings, leaseDebt, operatingProfit, da),
    coverSource: sourcePages(company, operatingProfit, interest),
    liquiditySource: sourcePages(company, currentAssets, currentLiabilities, inventory),
    ...(marketValue && { marketValue: marketValue.crore, marketSource: sourcePages(company, borrowings, leaseDebt, equity, marketValue) }),
  }];
});


export const bankDebtScope = 'HDFC Bank is omitted because funding through deposits and borrowing is a raw material for its lending business. The same debt and operating measures do not describe a bank’s ability to pay.';

export function getCastDebtRows(variant: DebtVariant, basis: string): readonly RatioComparisonRow[] {
  return castDebtFigures.map((company) => {
    const { name, debt, cash, equity, operatingProfit, da, interest, currentAssets, currentLiabilities, inventory } = company;
    switch (variant) {
      case 'capital': {
        const net = basis === 'net';
        const note = net
          ? `Gross debt ${moneyInCrore(debt)} less cash ${moneyInCrore(cash)}. ${cash > debt ? 'Cash exceeds debt (net cash).' : ''}`
          : `Borrowings ${moneyInCrore(company.borrowings)} + leases ${moneyInCrore(company.leaseDebt)}.`;
        return { name, ...debtCapitalOperands(debt, equity, net ? cash : 0),
          source: net ? company.netCapitalSource : company.capitalSource, note };
      }
      case 'earnings': {
        const earnings = operatingProfit + da;
        const scope = company.id === 'ongc' ? ' D&A includes depletion and excludes impairment.'
          : company.id === 'hindustan-unilever' ? ' D&A and operating profit cover continuing operations.' : '';
        return { name, numerator: debt, denominator: earnings, source: company.earningsSource,
          note: `Operating profit ${moneyInCrore(operatingProfit)} + D&A ${moneyInCrore(da)}.${scope}${earnings <= 0 ? ' No positive EBITDA; the multiple is unavailable.' : ''}` };
      }
      case 'cover':
        return { name, numerator: operatingProfit, denominator: interest, source: company.coverSource,
          note: interest <= 0 ? 'No positive reported interest expense; the multiple is unavailable.'
            : operatingProfit <= 0 ? 'No positive operating profit to cover interest.' : undefined };
      case 'liquidity':
        return {
          name, numerator: currentAssets - (basis === 'quick' ? inventory : 0),
          denominator: currentLiabilities, source: company.liquiditySource,
          note: `Current assets ${moneyInCrore(currentAssets)}, stock ${moneyInCrore(inventory)}.`,
        };
    }
  });
}

export const castDebtExplanations: Record<DebtVariant, string> = {
  capital: 'Gross debt adds total borrowings and lease debt, including their current parts once. Net debt also deducts cash. Both use the same closing book equity basis.',
  earnings: 'Annual EBITDA adds back depreciation and amortisation to operating profit on the same scope. Debt includes leases. The multiple is a size comparison, distinct from cash flow or a repayment schedule.',
  cover: 'Operating profit is divided by the reported interest or finance expense for the year. Negative cover signals an operating loss. Interest expense differs from cash interest paid.',
  liquidity: 'Year-end current assets are compared with current liabilities. The simplified quick ratio subtracts stock; other remaining assets may still take time to turn into cash.',
};

const hul = castDebtFigures.find(({ id }) => id === 'hindustan-unilever');
export const debtMarketExample = hul && hul.marketValue !== undefined && hul.marketSource ? {
  name: hul.name, debt: hul.debt, equity: hul.equity, marketValue: hul.marketValue,
  bookRatio: debtToCapital(hul.debt, hul.equity), marketRatio: debtToCapital(hul.debt, hul.marketValue),
  source: hul.marketSource,
} : null;

export function describeDebtComparison(variant: DebtVariant, basis: string): string {
  const labels = debtLabels(variant, basis);
  const rows = getCastDebtRows(variant, basis).map(({ name, numerator, denominator, source, note }) =>
    `${name}: ${labels.numerator} ${moneyInCrore(numerator)}, ${labels.denominator} ${moneyInCrore(denominator)}, ${labels.result} ${formatRatio(ratioValue(numerator, denominator), debtFormat(variant))}. ${note ?? ''} PDF pp. ${source?.pages.join(', ')}.`);
  const market = variant === 'capital' && debtMarketExample
    ? ` ${debtMarketExample.name}: gross debt ${moneyInCrore(debtMarketExample.debt)}, group book equity ${moneyInCrore(debtMarketExample.equity)} yields ${formatRatio(debtMarketExample.bookRatio, 'percent')}; listed parent market capitalisation ${moneyInCrore(debtMarketExample.marketValue)} yields an approximate hybrid share ${formatRatio(debtMarketExample.marketRatio, 'percent')} retaining book debt. PDF pp. ${debtMarketExample.source.pages.join(', ')}.`
    : '';
  return `The Cast's FY 2025–26 simplified consolidated comparisons (₹ crore). ${bankDebtScope} ${castDebtExplanations[variant]} ${rows.join(' ')}${market}`;
}
