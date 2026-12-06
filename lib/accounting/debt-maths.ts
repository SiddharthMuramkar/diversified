import { ratioValue } from './ratios';

export function grossDebt({ borrowings, leaseDebt }: { borrowings: number; leaseDebt: number }, includeLeases = true): number {
  return borrowings + (includeLeases ? leaseDebt : 0);
}

export function debtCapitalOperands(debt: number, equity: number, cash = 0) {
  const net = debt - cash;
  return { numerator: net, denominator: net + equity };
}

export function debtToCapital(debt: number, equity: number, cash = 0): number | null {
  const { numerator, denominator } = debtCapitalOperands(debt, equity, cash);
  return ratioValue(numerator, denominator);
}

export function debtToEarnings(debt: number, operatingProfit: number, depreciationAndAmortisation: number): number | null {
  return ratioValue(debt, operatingProfit + depreciationAndAmortisation);
}

export function interestCover(operatingProfit: number, interest: number): number | null {
  return ratioValue(operatingProfit, interest);
}

/** Simplified quick ratio when inventory is supplied; the ordinary current ratio otherwise. */
export function liquidityRatio(currentAssets: number, currentLiabilities: number, inventory = 0): number | null {
  return ratioValue(currentAssets - inventory, currentLiabilities);
}
