import { kiranBakes } from '../kiran-bakes';

const closing = kiranBakes.balance.closing;
const bookedMaturities = kiranBakes.extras.debtPrincipalDue;
export const bookedLoanTerm = bookedMaturities.filter(({ bankLoan }) => bankLoan > 0).length;

export const sortableLiabilities = [
  { id: 'payables', label: 'Unpaid supplier bills', group: 'dues', why: 'The bakery received flour before paying its suppliers.' },
  { id: 'wagesDue', label: 'Wages due', group: 'dues', why: 'The bakery owes staff for work they already did.' },
  { id: 'taxDue', label: 'Tax due', group: 'dues', why: 'The bakery has incurred tax it still needs to pay.' },
  { id: 'bankLoan', label: 'Bank loan', group: 'borrowing', why: 'The bank provided money the bakery must repay. This balance already includes next year’s principal.' },
  { id: 'leaseDebt', label: 'Shop lease debt', group: 'borrowing', why: 'The lease grants use of the shop in return for promised payments. This balance already includes next year’s principal.' },
] as const;

export function sortLiabilities(inputs: Record<string, number | string>) {
  const selected = sortableLiabilities.find(({ id }) => id === inputs.liability) ?? sortableLiabilities[0];
  const amounts = { borrowing: 0, dues: 0, unsorted: 0 };
  let correct = 0;
  for (const { id, group } of sortableLiabilities) {
    const assignment = inputs[id];
    const bucket = assignment === 'borrowing' || assignment === 'dues' ? assignment : 'unsorted';
    amounts[bucket] += closing[id];
    if (bucket === group) correct++;
  }
  return { selected: { ...selected, value: closing[selected.id] }, amounts, correct };
}

export function debtMaturity(term: number) {
  const firstYear = Number(kiranBakes.closesOn.slice(0, 4));
  const length = Math.max(bookedMaturities.length, term);
  const annualPrincipal = Math.floor(closing.bankLoan / term);
  const extraRupees = closing.bankLoan % term;

  return Array.from({ length }, (_, index) => {
    const year = firstYear + index;
    const booked = bookedMaturities[index];
    const bank = term === bookedLoanTerm
      ? booked?.bankLoan ?? 0
      : index < term ? annualPrincipal + Number(index < extraRupees) : 0;
    return {
      label: `${year}–${String(year + 1).slice(-2)}`,
      bank,
      lease: booked?.leaseDebt ?? 0,
    };
  });
}

export function equityHistory(profit: number, payout: number, nextProfit: number, nextPayout: number) {
  const opening = kiranBakes.balance.opening.equity;
  const shares = kiranBakes.extras.headBakerPay.shares;
  const retained = profit - payout;
  const first = { opening, shares, profit, payout, retained, closing: opening + shares + retained };
  const nextRetained = nextProfit - nextPayout;
  const next = {
    opening: first.closing, shares: 0, profit: nextProfit, payout: nextPayout,
    retained: nextRetained, closing: first.closing + nextRetained,
  };
  return [first, next] as const;
}

export function bookEquityAfterLoss(loss: number) {
  const assets = closing.totalAssets - loss;
  const liabilities = closing.totalLiabilities;
  return { assets, liabilities, equity: assets - liabilities };
}
