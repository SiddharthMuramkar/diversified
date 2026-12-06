import { kiranBakes } from '../kiran-bakes';
import { ratioValue } from './ratios';
import { debtToCapital, debtToEarnings, grossDebt, interestCover, liquidityRatio } from './debt-maths';
import { allCapitalReturn, illustrativeOperatingTaxRate, investedCapital } from './return-maths';

const { income, extras, balance: { closing } } = kiranBakes;

export const effectiveTaxRate = ratioValue;

export function getKiranTax(taxExpense: number) {
  return {
    taxExpense, profitBeforeTax: income.profitBeforeTax,
    effectiveRate: effectiveTaxRate(taxExpense, income.profitBeforeTax),
    netProfit: income.profitBeforeTax - taxExpense,
  };
}

export const sharePayTreatments = ['expense', 'add-back'] as const;
export type SharePayTreatment = typeof sharePayTreatments[number];

export function getKiranSharePay(sharePercent: number, treatment: SharePayTreatment) {
  const totalPay = extras.headBakerPay.cash + extras.headBakerPay.shares;
  const sharePay = totalPay * sharePercent / 100;
  const addBack = treatment === 'add-back' ? sharePay : 0;
  return {
    totalPay, cashPay: totalPay - sharePay, sharePay, expense: totalPay,
    operatingProfit: income.operatingProfit, displayedOperatingProfit: income.operatingProfit + addBack, addBack,
  };
}

export const leaseBases = ['included', 'excluded'] as const;
export type LeaseBasis = typeof leaseBases[number];

type LeaseInputs = {
  borrowings: number; leaseDebt: number; equity: number; cash: number; obligations: number;
  operatingProfit: number; da: number; interest: number; currentAssets: number; currentLiabilities: number; inventory: number;
};

export function leaseComparison(book: LeaseInputs, basis: LeaseBasis) {
  const debt = grossDebt(book, basis === 'included');
  return {
    ...book, debt,
    debtShare: debtToCapital(debt, book.equity),
    debtToEbitda: debtToEarnings(debt, book.operatingProfit, book.da),
    interestCover: interestCover(book.operatingProfit, book.interest),
    currentRatio: liquidityRatio(book.currentAssets, book.currentLiabilities),
    quickRatio: liquidityRatio(book.currentAssets, book.currentLiabilities, book.inventory),
  };
}

export function getKiranLease(basis: LeaseBasis) {
  return leaseComparison({
    borrowings: closing.bankLoan, leaseDebt: closing.leaseDebt, equity: closing.equity,
    cash: closing.cash, obligations: closing.totalLiabilities, operatingProfit: income.operatingProfit,
    da: extras.depreciation, interest: income.interest, currentAssets: closing.currentAssets,
    currentLiabilities: closing.currentLiabilities, inventory: closing.inventory,
  }, basis);
}

type ResearchInputs = {
  /** Expense-only annual spending, oldest first, ending in the current year. */
  history: readonly number[]; operatingProfit: number; assets: number; sales: number; capital: number;
};

export function researchComparison(book: ResearchInputs, years: number) {
  if (!Number.isInteger(years) || years < 1 || years > book.history.length) {
    throw new RangeError('Research life must fit the supplied spending history.');
  }
  const cohorts = book.history.map((spending, index) => {
    const age = book.history.length - index;
    return {
      spending, age,
      amortisation: age <= years ? spending / years : 0,
      closingAsset: age < years ? spending * (years - age) / years : 0,
    };
  });
  const spending = book.history[book.history.length - 1];
  const amortisation = cohorts.reduce((sum, cohort) => sum + cohort.amortisation, 0);
  const researchAsset = cohorts.reduce((sum, cohort) => sum + cohort.closingAsset, 0);
  const operatingProfit = book.operatingProfit + (spending - amortisation);
  const capital = book.capital + researchAsset;
  return {
    cohorts, spending, amortisation, researchAsset, operatingProfit, capital,
    assets: book.assets + researchAsset, sales: book.sales,
    margin: ratioValue(operatingProfit, book.sales),
    allCapitalReturn: allCapitalReturn(operatingProfit, capital, illustrativeOperatingTaxRate),
  };
}

export function getKiranResearch(years: number) {
  return researchComparison({
    history: extras.recipeDevelopmentHistory.map(({ spending }) => spending),
    operatingProfit: income.operatingProfit, assets: closing.totalAssets, sales: income.sales,
    capital: investedCapital({ equity: closing.equity, borrowings: closing.bankLoan, leaseDebt: closing.leaseDebt }),
  }, years);
}
