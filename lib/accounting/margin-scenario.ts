import { kiranBakes } from '../kiran-bakes';
import { formatRupees } from '../lesson';
import { kiranProfitLadder } from './profit-ladder';
import { formatRatio, ratioValue, type RatioLabels, type RatioOperands } from './ratios';

export const marginPeriods = ['current', 'prior'] as const;
export const marginBases = ['rupees', 'per-hundred'] as const;
export type MarginVariant = 'ratio' | 'gross' | 'operating' | 'net';

export const moneyInRupees = (amount: number) => formatRupees(amount * 100);
const crore = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 7 });
export const moneyInCrore = (amount: number) => `${amount < 0 ? '−' : ''}₹${crore.format(Math.abs(amount))} cr`;
export const rupeesPerCrore = 10_000_000;

const { income, extras, financialYear } = kiranBakes;
const percent = (profit: number, sales: number) => formatRatio(ratioValue(profit, sales), 'percent');
const labels = {
  ratio: { numerator: 'Net profit', denominator: 'Sales', result: 'Net margin' },
  gross: { numerator: 'Gross profit', denominator: 'Sales', result: 'Gross margin' },
  operating: { numerator: 'Operating profit', denominator: 'Sales', result: 'Operating margin' },
  net: { numerator: 'Net profit', denominator: 'Sales', result: 'Net margin' },
} satisfies Record<MarginVariant, RatioLabels>;

type MarginScenario = RatioOperands & {
  labels: RatioLabels;
  financialYear: string;
  explanation: string;
  reference?: { label: string; value: string };
  display: 'amount' | 'ratio';
};

export function getKiranMargin(variant: MarginVariant, inputs: Readonly<Record<string, string | number>>): MarginScenario {
  const shared = { labels: labels[variant], financialYear, display: 'ratio' as const };
  switch (variant) {
    case 'ratio': {
      const period = inputs.period === 'prior' ? extras.previousYear : { ...income, financialYear };
      const display = inputs.basis === 'rupees' ? 'amount' : 'ratio';
      const reference = period.financialYear === financialYear ? extras.previousYear : { ...income, financialYear };
      return {
        ...shared,
        financialYear: period.financialYear,
        numerator: period.netProfit,
        denominator: period.sales,
        display,
        reference: {
          label: `FY ${reference.financialYear}`,
          value: display === 'amount' ? moneyInRupees(reference.netProfit) : percent(reference.netProfit, reference.sales),
        },
        explanation: display === 'amount'
          ? `The bakery made ${moneyInRupees(period.netProfit)} for the year. Rupees show the size of the profit. Switch to per ₹100 of sales to see how much it kept from each sale. Each year keeps its own sales and profit figures.`
          : `Each year divides its own profit by its own sales. In FY ${period.financialYear}, the bakery kept ${moneyInRupees(period.netProfit)} out of ${moneyInRupees(period.sales)}. Express both years per ₹100 to compare them on the same basis.`,
      };
    }
    case 'gross': {
      const { result, explanation } = kiranProfitLadder('gross', inputs);
      return {
        ...shared,
        numerator: result.value,
        denominator: income.sales,
        reference: { label: 'Recorded gross margin', value: percent(income.grossProfit, income.sales) },
        explanation,
      };
    }
    case 'operating': {
      const sales = Number(inputs.sales);
      const productionShare = income.costOfSales / income.sales;
      const productionCosts = Math.round(sales * productionShare);
      const grossProfit = sales - productionCosts;
      const operatingProfit = grossProfit - income.otherOperatingCosts;
      return {
        ...shared,
        numerator: operatingProfit,
        denominator: sales,
        reference: { label: 'Gross margin', value: percent(grossProfit, sales) },
        explanation: `At ${moneyInRupees(sales)} in sales, baking costs ${moneyInRupees(productionCosts)}. Baking still costs ${formatRatio(productionShare, 'percent')} of sales, so gross margin holds. Shop salaries, depreciation on the leased shop and other running costs stay at ${moneyInRupees(income.otherOperatingCosts)} altogether. More sales spread those costs over a larger base.`,
      };
    }
    case 'net': {
      const { result, explanation } = kiranProfitLadder('net', inputs);
      const bankRate = percent(income.bankInterest, kiranBakes.balance.closing.bankLoan);
      return {
        ...shared,
        numerator: result.value,
        denominator: income.sales,
        reference: { label: 'Operating margin', value: percent(income.operatingProfit, income.sales) },
        explanation: `Sales stay at ${moneyInRupees(income.sales)}. The example uses a fixed ${bankRate} bank interest rate. ${explanation}`,
      };
    }
  }
}
