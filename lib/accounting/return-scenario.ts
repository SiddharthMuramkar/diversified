import { kiranBakes } from '../kiran-bakes';
import { investedCapital, investedCapitalTiming } from './return-maths';

const { balance, income, extras, financialYear } = kiranBakes;
const closing = balance[investedCapitalTiming];

export const returnYears = ['current', 'prior'] as const;
export const returnYearOptions = [
  { id: 'current', label: `FY ${financialYear}` },
  { id: 'prior', label: `FY ${extras.previousYear.financialYear}` },
];
export const recordedKiranCapital = investedCapital({
  equity: closing.equity,
  borrowings: closing.bankLoan,
  leaseDebt: closing.leaseDebt,
});

export function kiranEquityYear(year: string) {
  return year === 'prior'
    ? { financialYear: extras.previousYear.financialYear, netProfit: extras.previousYear.netProfit, equity: balance.opening.equity }
    : { financialYear, netProfit: income.netProfit, equity: closing.equity };
}

export const kiranIllustrativeBankRate = income.bankInterest / closing.bankLoan;

export function refinanceKiranBakes(bankLoan: number) {
  const equity = closing.equity + (closing.bankLoan - bankLoan);
  const bankInterest = bankLoan * kiranIllustrativeBankRate;
  return {
    bankInterest,
    equity,
    leaseDebt: closing.leaseDebt,
    netProfit: income.netProfit + (income.bankInterest - bankInterest),
    operatingProfit: income.operatingProfit,
    capital: investedCapital({ equity, borrowings: bankLoan, leaseDebt: closing.leaseDebt }),
  };
}
