import { kiranBakes, kiranBakesEvents, kiranBakesScenarios } from '../kiran-bakes';
import { financedOven } from './widget-maths';

export function ovenBalance(loan: number) {
  const opening = kiranBakes.balance.opening;
  const { ovenPurchase, vanSale } = kiranBakesEvents;
  const funding = financedOven(ovenPurchase.cost, loan);
  // The van is sold before the oven purchase. Its gain is already in equity.
  const before = {
    cash: opening.cash + vanSale.proceeds,
    ovens: opening.ovens,
    otherAssets: opening.totalAssets - opening.cash - opening.ovens - vanSale.bookValue,
    assets: opening.totalAssets + vanSale.gain,
    liabilities: opening.totalLiabilities,
    equity: opening.equity + vanSale.gain,
  };
  const afterLoan = {
    ...before,
    cash: before.cash + funding.liabilities,
    assets: before.assets + funding.liabilities,
    liabilities: before.liabilities + funding.liabilities,
  };
  return {
    fromCash: funding.equity,
    cost: funding.assets,
    loan: funding.liabilities,
    before,
    afterLoan,
    after: {
      ...afterLoan,
      cash: afterLoan.cash - funding.assets,
      ovens: afterLoan.ovens + funding.assets,
    },
  };
}

const closing = kiranBakes.balance.closing;

export const sortableAssets = [
  { id: 'cash', label: 'Cash', group: 'current', why: 'Cash is already available to spend.' },
  { id: 'inventory', label: 'Flour in stock', group: 'current', why: 'The bakery expects to use the flour in bread it will sell soon.' },
  { id: 'receivables', label: 'Unpaid café bills', group: 'current', why: 'The cafés are expected to pay for their orders soon.' },
  { id: 'ovens', label: 'Ovens', group: 'longer-lived', why: 'The ovens bake for years and the bakery expects to keep using them.' },
  { id: 'shopFittings', label: 'Shop fittings', group: 'longer-lived', why: 'The fittings serve the shop for several years.' },
] as const;

export function assetSort(inputs: Record<string, number | string>) {
  const selected = sortableAssets.find(({ id }) => id === inputs.asset) ?? sortableAssets[0];
  return {
    selected: { ...selected, value: closing[selected.id] },
    correct: sortableAssets.filter(({ id, group }) => inputs[id] === group).length,
    current: closing.currentAssets,
    longerLived: closing.totalAssets - closing.currentAssets,
  };
}

export function bookValues(ovenToday: number, landToday: number) {
  const { ovenPurchase } = kiranBakesEvents;
  const { olderOvenCost } = kiranBakes.extras;
  const ovenBook = closing.ovens - (ovenPurchase.cost - ovenPurchase.depreciationThisYear);
  return {
    oven: { cost: olderOvenCost, depreciation: olderOvenCost - ovenBook, book: ovenBook, today: ovenToday },
    land: { cost: closing.land, depreciation: 0, book: closing.land, today: landToday },
  };
}


export function goodwillPurchase(price: number) {
  const { identifiableAssets: assets, liabilities } = kiranBakesScenarios.rivalPurchase;
  const netAssets = assets - liabilities;
  return { price, assets, liabilities, netAssets, goodwill: price - netAssets };
}
