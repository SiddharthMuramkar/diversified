import { cast, type CastCompany, type CastFigure } from './cast';
import type { RatioSource } from './ratios';
import { investedCapital, investedCapitalTiming } from './return-maths';

function sourcePages(company: CastCompany, ...figures: CastFigure[]): RatioSource {
  const pages = figures.flatMap(({ page, additionalPages }) => [page, ...(additionalPages ?? [])]);
  return { url: company.report.url, pages: [...new Set(pages)].sort((a, b) => a - b) };
}

export const castCompanyReturns = cast.map((company) => {
  const equity = company.balance[investedCapitalTiming].equity;
  const { netProfit } = company.income;
  const shared = {
    id: company.id,
    name: company.name,
    netProfit: netProfit.crore,
    equity: equity.crore,
    equitySource: sourcePages(company, equity, netProfit),
  };

  if (company.kind === 'bank') return { ...shared, kind: company.kind };

  const { borrowings, leaseDebt } = company.balance[investedCapitalTiming];
  const { operatingProfit, sales } = company.income;
  return {
    ...shared,
    kind: company.kind,
    operatingProfit: operatingProfit.crore,
    sales: sales.crore,
    capital: investedCapital({ equity: equity.crore, borrowings: borrowings.crore, leaseDebt: leaseDebt.crore }),
    capitalSource: sourcePages(company, equity, borrowings, leaseDebt, operatingProfit),
    turnoverSource: sourcePages(company, equity, borrowings, leaseDebt, sales),
  };
});
