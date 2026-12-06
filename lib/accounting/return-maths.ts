import { ratioValue } from './ratios';

export const investedCapitalTiming = 'closing';
export const illustrativeOperatingTaxRate = 0.20;

/** Use amounts in the same units. Gross capital leaves cash in the business. */
export function investedCapital({ equity, borrowings, leaseDebt }: {
  equity: number;
  borrowings: number;
  leaseDebt: number;
}): number {
  return equity + borrowings + leaseDebt;
}

export function afterTaxOperatingProfit(operatingProfit: number, taxRate: number): number {
  return operatingProfit * (1 - taxRate);
}

export function returnOnEquity(netProfit: number, equity: number): number | null {
  return ratioValue(netProfit, equity);
}

export function allCapitalReturn(operatingProfit: number, capital: number, taxRate: number): number | null {
  return ratioValue(afterTaxOperatingProfit(operatingProfit, taxRate), capital);
}

export function capitalTurnover(sales: number, capital: number): number | null {
  return ratioValue(sales, capital);
}

export function capitalForAdditionalSales(additionalSales: number, turnover: number | null): number | null {
  return turnover === null ? null : ratioValue(additionalSales, turnover);
}
