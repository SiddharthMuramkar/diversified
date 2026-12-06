import { statements } from '../lesson-engine';
import type { EventWidget, TimelineWidget } from '../lesson-engine';

export function accountsAt(openingCash: number, events: TimelineWidget['events'], date: number) {
  let cash = openingCash;
  let sales = 0;
  for (const event of events.slice(0, date)) {
    cash += event.cash;
    sales += event.sales;
  }
  return { cash, sales };
}

export function financedOven(cost: number, loan: number) {
  return { assets: cost, liabilities: loan, equity: cost - loan };
}

export function statementEffects(effects: EventWidget['events'][number]['effects']) {
  return statements.filter((statement) => effects[statement] !== null);
}

function splitPayment(sale: number, paidPercent: number) {
  const cash = sale * paidPercent / 100;
  return { receivables: sale - cash, cash };
}

export function recordCafeSale(sale: number, paidPercent: number, ingredientCost: number) {
  return { profit: sale - ingredientCost, ...splitPayment(sale, paidPercent) };
}

export function saleByPeriod(sale: number, latePercent: number) {
  const { cash, receivables } = splitPayment(sale, 100 - latePercent);
  return { marchSales: sale, marchCash: cash, aprilCash: receivables };
}

export function flourByPeriod(cost: number, soldInMarch: number) {
  return { marchCost: soldInMarch, aprilCost: cost - soldInMarch, marchCash: -cost };
}

export function contractByPeriod(value: number, years: number, advance: number) {
  const laterPayment = (value - advance) / (years - 1);
  return {
    annualSales: value / years,
    cash: Array.from({ length: years }, (_, index) => index === 0 ? advance : laterPayment),
  };
}

export function spreadOvenCost(cost: number, years: number) {
  return { annualCharge: cost / years, paidOnPurchase: -cost };
}
