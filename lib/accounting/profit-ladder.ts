import { kiranBakes, kiranBakesEvents } from '../kiran-bakes';
import { formatRupees } from '../lesson';
import type { ProfitLadderWidget } from '../lesson-engine';
import type { WaterfallStep } from '../waterfall';

const { income } = kiranBakes;
const { vanSale } = kiranBakesEvents;
export const closingBankDebt = kiranBakes.balance.closing.bankLoan;
const rupees = (value: number) => formatRupees(value * 100);

const total = (label: string, value: number): WaterfallStep => ({ label, value, kind: 'total' });
const change = (label: string, value: number): WaterfallStep => ({ label, value: value || 0, kind: 'change' });

function ladder(steps: readonly WaterfallStep[], explanation: string) {
  const { label, value } = steps[steps.length - 1];
  return { steps, result: { label, value }, explanation };
}

function afterOperatingProfit(bankInterest: number, includeVan: boolean) {
  const vanGain = includeVan ? vanSale.proceeds - vanSale.bookValue : 0;
  const otherIncome = income.otherIncome - vanSale.gain;
  const beforeTax = income.operatingProfit + otherIncome + vanGain - bankInterest - income.leaseInterest;
  const steps = [
    total('Operating profit', income.operatingProfit),
    change('Van gain', vanGain),
    ...(otherIncome === 0 ? [] : [change('Other income', otherIncome)]),
    change('Bank interest', -bankInterest),
    change('Lease interest', -income.leaseInterest),
    total('Profit before tax', beforeTax),
    change('Tax', -income.tax),
    total('Net profit', beforeTax - income.tax),
  ];
  return { steps, vanGain };
}

export type ProfitFocus = ProfitLadderWidget['variant'];

export function kiranProfitLadder(focus: ProfitFocus, inputs: Readonly<Record<string, number | string>>) {
  switch (focus) {
    case 'gross': {
      const flour = Number(inputs.flour);
      const gross = income.sales - flour - income.productionWages;
      return ladder([
        total('Sales', income.sales),
        change('Flour used', -flour),
        change('Production wages', -income.productionWages),
        total('Gross profit', gross),
      ], `Sales stay at ${rupees(income.sales)} and production wages at ${rupees(income.productionWages)}. At ${rupees(flour)} for the same flour used, the cost of making the bread sold is ${rupees(flour + income.productionWages)}. A change in the flour bill moves gross profit by the same amount in the opposite direction.`);
    }
    case 'operating': {
      const staff = Number(inputs.staff);
      const marketing = Number(inputs.marketing);
      const otherCosts = income.otherOperatingCosts - income.shopWages - income.marketing;
      const operating = income.grossProfit - staff - marketing - otherCosts;
      return ladder([
        total('Gross profit', income.grossProfit),
        change('Shop staff', -staff),
        change('Marketing', -marketing),
        change('Other running costs', -otherCosts),
        total('Operating profit', operating),
      ], `Gross profit stays at ${rupees(income.grossProfit)} because sales and baking costs are fixed. Shop staff cost ${rupees(staff)} and marketing costs ${rupees(marketing)}. Together with ${rupees(otherCosts)} of other running costs, they leave ${rupees(operating)} from operations.`);
    }
    case 'net': {
      const loan = Number(inputs.loan);
      const bankInterest = Math.round(loan * income.bankInterest / closingBankDebt);
      const { steps } = afterOperatingProfit(bankInterest, true);
      return ladder(steps, `Operating profit stays at ${rupees(income.operatingProfit)}. On a ${rupees(loan)} loan, the bank interest is ${rupees(bankInterest)} at the same rate. The van gain stays in the accounts, lease interest stays at ${rupees(income.leaseInterest)}, and tax is held at ${rupees(income.tax)} for this example. Bank interest changes what is left for the owners.`);
    }
    case 'one-off': {
      const includeVan = inputs.van === 'included';
      const { steps, vanGain } = afterOperatingProfit(income.bankInterest, includeVan);
      const adjustment = includeVan
        ? `The buyer paid ${rupees(vanSale.proceeds)} in cash. After removing the van’s ${rupees(vanSale.bookValue)} book amount, ${rupees(vanGain)} counts as a gain below operating profit.`
        : `Setting aside the van sale removes ${rupees(vanSale.gain)} of gain from this view of the year. The recorded cash from the buyer was ${rupees(vanSale.proceeds)}.`;
      return ladder(steps, `${adjustment} Operating profit stays at ${rupees(income.operatingProfit)}. Interest and tax stay fixed so you can see what the gain alone adds to net profit.`);
    }
  }
}
