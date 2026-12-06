import { kiranBakes } from '../kiran-bakes';
import { formatRupees } from '../lesson';
import type { CashUsesWidget, WidgetInputs } from '../lesson-engine';
import type { WaterfallStep } from '../waterfall';

type CashUseRow = { label: string; value: number; unit?: 'shares' | 'percent' };
type CashUsesView = {
  result: { label: string; value: number };
  steps: readonly WaterfallStep[];
  rows: readonly CashUseRow[];
  explanation: string;
};

const { balance, cashFlow, income } = kiranBakes;
const rupees = (amount: number) => formatRupees(amount * 100);

const change = (label: string, value: number): WaterfallStep => ({ label, value: value || 0, kind: 'change' });
const total = (label: string, value: number): WaterfallStep => ({ label, value, kind: 'total' });

function reinvest(shop: number) {
  const depreciation = shop / 5 / 4;
  const profit = income.netProfit - depreciation;
  const closingCash = cashFlow.closingCash - shop;

  return {
    result: { label: 'Closing cash', value: closingCash },
    steps: [
      total('Cash before second shop', cashFlow.closingCash),
      change('Paid for second-shop fittings', -shop),
      total('Closing cash', closingCash),
    ],
    rows: [
      { label: 'Added depreciation this year', value: depreciation },
      { label: 'Net profit this year', value: profit },
    ],
    explanation: `The bakery pays ${rupees(shop)} for fittings and uses them for the final quarter. Spreading their cost over five years gives ${rupees(depreciation)} of depreciation this year. Cash falls by the full amount paid, while net profit of ${rupees(income.netProfit)} before the shop falls to ${rupees(profit)}. Sales, other costs and tax stay fixed.`,
  };
}

function debt(borrowing: number, repayment: number) {
  const cashBeforeBankPrincipal = cashFlow.closingCash - cashFlow.newBankLoan + cashFlow.bankPrincipalPaid;
  const closingCash = cashBeforeBankPrincipal + borrowing - repayment;
  const closingLoan = balance.opening.bankLoan + borrowing - repayment;

  return {
    result: { label: 'Closing cash', value: closingCash },
    steps: [
      total('Cash before bank principal flows', cashBeforeBankPrincipal),
      change('New bank borrowing', borrowing),
      change('Bank principal repaid', -repayment),
      total('Closing cash', closingCash),
    ],
    rows: [
      { label: 'Closing bank loan', value: closingLoan },
      { label: 'Closing lease principal', value: balance.closing.leaseDebt },
    ],
    explanation: `New borrowing brings in ${rupees(borrowing)} and bank principal payments use ${rupees(repayment)}. This same net movement takes the bank loan from ${rupees(balance.opening.bankLoan)} to ${rupees(closingLoan)}. Lease principal and the ${rupees(cashFlow.paidInterest)} of interest paid stay fixed. The cash before bank principal flows already includes those payments and the other recorded cash movements.`,
  };
}

export const payoutMethods = [
  { id: 'dividend', label: 'Dividend' },
  { id: 'buyback', label: 'Buyback' },
] as const;

const ownershipPercentage = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

function payout(method: WidgetInputs[string]): CashUsesView {
  const buyback = method === 'buyback';
  const paid = cashFlow.dividendsPaid;
  const startingShares = 120;
  const ownerShares = 30;
  const pricePerShare = 1_000;
  const shares = buyback ? startingShares - paid / pricePerShare : startingShares;
  const ownerCash = buyback ? 0 : paid * ownerShares / startingShares;
  const stake = ownerShares * 100 / shares;
  const beforePayout = cashFlow.closingCash + paid;

  return {
    result: { label: 'Closing cash', value: cashFlow.closingCash },
    steps: [
      total('Cash before owner payout', beforePayout),
      change(buyback ? 'Cash paid to selling owners' : 'Cash paid to all owners', -paid),
      total('Closing cash', cashFlow.closingCash),
    ],
    rows: [
      { label: 'Closing book equity', value: balance.closing.equity },
      { label: 'Asha receives', value: ownerCash },
      { label: 'Shares still outstanding', value: shares, unit: 'shares' },
      { label: 'Asha’s stake', value: stake, unit: 'percent' },
    ],
    explanation: `Cash and total book equity each fall by ${rupees(paid)} under either method. ${buyback
      ? `The bakery retires the 30 shares it buys from other owners. Asha keeps her 30 shares, receives no cash and owns ${ownershipPercentage.format(stake)}% of the smaller total.`
      : `The bakery pays each share ${rupees(paid / startingShares)}. Asha keeps her 30 shares, receives ${rupees(ownerCash)} and still owns 25% of the bakery.`}`,
  };
}

function payoutCapacity(shop: number): CashUsesView {
  const { operating, ovenPurchase, vanProceeds, newBankLoan, bankPrincipalPaid, leasePrincipalPaid, paidInterest, dividendsPaid } = cashFlow;
  const repaid = bankPrincipalPaid + leasePrincipalPaid;
  const left = operating - ovenPurchase + vanProceeds - shop + newBankLoan - repaid - paidInterest;
  const changeInCash = left - dividendsPaid;
  const headroom = left < 0
    ? `The year’s activities use ${rupees(-left)} more than they bring in, even before a payout.`
    : `The year’s activities leave ${rupees(left)} before any payout to owners.`;
  const afterDividend = `Keeping the original dividend would move the cash balance from ${rupees(cashFlow.openingCash)} to ${rupees(cashFlow.openingCash + changeInCash)}.`;

  return {
    result: { label: 'Cash left before owner payouts', value: left },
    steps: [
      total('Cash from running the business', operating),
      change('Oven purchase', -ovenPurchase),
      change('Van sale proceeds', vanProceeds),
      change('Second-shop fittings', -shop),
      change('New bank borrowing', newBankLoan),
      change('Bank and lease principal paid', -repaid),
      change('Interest paid in financing', -paidInterest),
      total('Cash left before owner payouts', left),
    ],
    rows: [
      { label: 'Original dividend paid', value: -dividendsPaid },
      { label: 'Change in cash after that dividend', value: changeInCash },
    ],
    explanation: `Extra shop spending uses ${rupees(shop)} while operating cash, van proceeds, bank and lease principal flows and interest hold. ${headroom} ${afterDividend}`,
  };
}

export function formatCashUseRow({ value, unit }: CashUseRow): string {
  switch (unit) {
    case 'shares': return String(value);
    case 'percent': return `${ownershipPercentage.format(value)}%`;
    default: return rupees(value);
  }
}

export function getKiranCashUses(variant: CashUsesWidget['variant'], inputs: WidgetInputs): CashUsesView {
  switch (variant) {
    case 'reinvest': return reinvest(Number(inputs.shop));
    case 'debt': return debt(Number(inputs.borrowing), Number(inputs.repayment));
    case 'payout': return payout(inputs.method);
    case 'payout-capacity': return payoutCapacity(Number(inputs.shop));
  }
}
