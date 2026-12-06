import { kiranBakes } from '../kiran-bakes';
import { debtCapitalOperands, debtToCapital, debtToEarnings, grossDebt, interestCover, liquidityRatio } from './debt-maths';
import { moneyInRupees } from './margin-scenario';
import { formatRatio, type RatioFormat, type RatioLabels, type RatioOperands } from './ratios';

const { balance: { closing }, income, extras } = kiranBakes;
const money = moneyInRupees;
const recordedDebt = grossDebt({ borrowings: closing.bankLoan, leaseDebt: closing.leaseDebt });

export const debtBases = ['gross', 'net'] as const;
export const liquidityBases = ['current', 'quick'] as const;
export type DebtVariant = 'capital' | 'earnings' | 'cover' | 'liquidity';

const grossCapitalLabels = { numerator: 'Gross debt', denominator: 'Debt + book equity', result: 'Gross debt to capital' };
const netCapitalLabels = { numerator: 'Net debt', denominator: 'Net debt + book equity', result: 'Net debt to capital' };
const earningsLabels = { numerator: 'Gross debt', denominator: 'Annual EBITDA', result: 'Debt to EBITDA' };
const coverLabels = { numerator: 'Operating profit', denominator: 'Interest expense', result: 'Interest cover' };
const currentLabels = { numerator: 'Current assets', denominator: 'Current liabilities', result: 'Current ratio' };
const quickLabels = { numerator: 'Assets less inventory', denominator: 'Current liabilities', result: 'Quick ratio' };

export function debtLabels(variant: DebtVariant, basis: string): RatioLabels {
  switch (variant) {
    case 'capital': return basis === 'net' ? netCapitalLabels : grossCapitalLabels;
    case 'earnings': return earningsLabels;
    case 'cover': return coverLabels;
    case 'liquidity': return basis === 'quick' ? quickLabels : currentLabels;
  }
}

export function debtFormat(variant: DebtVariant): RatioFormat {
  return variant === 'capital' ? 'percent' : 'multiple';
}

type DebtScenario = RatioOperands & {
  labels: RatioLabels;
  explanation: string;
  reference: { label: string; value: string };
  tone?: 'risk' | 'loss';
};

export function getKiranDebt(variant: DebtVariant, inputs: Readonly<Record<string, string | number>>): DebtScenario {
  const labels = debtLabels(variant, String(inputs.basis));
  switch (variant) {
    case 'capital': {
      const loan = Number(inputs.loan);
      const cash = Number(inputs.cash);
      const debt = grossDebt({ borrowings: loan, leaseDebt: closing.leaseDebt });
      const net = inputs.basis === 'net';
      const operands = debtCapitalOperands(debt, closing.equity, net ? cash : 0);
      const netPosition = cash > debt ? ` Net cash of ${money(cash - debt)} means the cash exceeds borrowing plus lease debt.` : '';
      const denominatorNote = operands.denominator <= 0 ? ' This definition gives zero or negative net capital, so a percentage share is unavailable.' : '';
      return {
        ...operands, labels,
        reference: net
          ? { label: 'Gross debt to capital', value: formatRatio(debtToCapital(debt, closing.equity), 'percent') }
          : { label: 'Net debt to capital', value: formatRatio(debtToCapital(debt, closing.equity, cash), 'percent') },
        explanation: `The loan is ${money(loan)} and lease debt stays ${money(closing.leaseDebt)}, giving ${money(debt)} of gross debt. Cash is ${money(cash)} and book equity stays ${money(closing.equity)}. Other assets adjust to keep the illustrative closing balances in balance. ${net ? 'Subtract cash from gross debt in both places in the formula.' : 'The gross formula leaves cash out, so changing cash alone does not move it.'}${netPosition}${denominatorNote}`,
      };
    }
    case 'earnings': {
      const loan = Number(inputs.loan);
      const debt = grossDebt({ borrowings: loan, leaseDebt: closing.leaseDebt });
      const earnings = income.operatingProfit + extras.depreciation;
      return {
        numerator: debt, denominator: earnings, labels,
        reference: { label: 'Debt to EBITDA in the books', value: formatRatio(debtToEarnings(recordedDebt, income.operatingProfit, extras.depreciation), 'multiple') },
        explanation: `The loan is ${money(loan)} and the lease stays ${money(closing.leaseDebt)}. Annual operating profit of ${money(income.operatingProfit)} plus ${money(extras.depreciation)} of depreciation gives fixed EBITDA of ${money(earnings)}. Each extra loan rupee raises debt while the yearly earnings stay the same. The multiple compares amounts. Actual repayment also depends on taxes, spending on assets, stock and customer payments, interest and when principal is due.`,
      };
    }
    case 'cover': {
      const profit = Number(inputs.profit);
      const interest = income.interest;
      const cover = interestCover(profit, interest);
      const consequence = profit < 0 ? 'An operating loss leaves no positive interest cover.'
        : profit < interest ? 'Operating profit falls short of the interest bill.'
          : profit === interest ? 'Operating profit just equals the interest bill. There is no spare operating profit.'
            : `Operating profit exceeds interest by ${money(profit - interest)} before other income and tax.`;
      return {
        numerator: profit, denominator: interest, labels,
        reference: { label: 'Interest cover in the books', value: formatRatio(interestCover(income.operatingProfit, interest), 'multiple') },
        tone: cover !== null && cover < 0 ? 'loss' : cover !== null && cover <= 1 ? 'risk' : undefined,
        explanation: `Annual operating profit moves to ${money(profit)}; the bank interest of ${money(income.bankInterest)} and lease interest of ${money(income.leaseInterest)} hold at ${money(interest)} in total. ${consequence} This compares profit with the interest expense for the year, before principal repayments.`,
      };
    }
    case 'liquidity': {
      const inventory = Number(inputs.inventory);
      const quick = inputs.basis === 'quick';
      const receivables = closing.currentAssets - closing.cash - inventory;
      return {
        numerator: closing.currentAssets - (quick ? inventory : 0), denominator: closing.currentLiabilities, labels,
        reference: quick
          ? { label: 'Current ratio at this mix', value: formatRatio(liquidityRatio(closing.currentAssets, closing.currentLiabilities), 'multiple') }
          : { label: 'Quick ratio at this mix', value: formatRatio(liquidityRatio(closing.currentAssets, closing.currentLiabilities, inventory), 'multiple') },
        explanation: `Cash holds at ${money(closing.cash)}. Flour in stock is now ${money(inventory)} and unpaid customer bills are ${money(receivables)}. The mix moves while total current assets of ${money(closing.currentAssets)} and current liabilities of ${money(closing.currentLiabilities)} stay fixed. ${quick ? 'The quick ratio leaves out the flour, so more stock leaves less in the numerator.' : 'The current ratio includes all of today’s current assets, so changing their mix does not move it.'} Customers still have to pay when their bills fall due.`,
      };
    }
  }
}
