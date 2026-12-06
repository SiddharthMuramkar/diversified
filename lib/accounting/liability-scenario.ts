import type { StackedBarRow } from '../../app/stacked-bar';
import { kiranBakes } from '../kiran-bakes';
import { formatRupees } from '../lesson';
import type { CompanyLiabilitiesWidget, WidgetInputs } from '../lesson-engine';
import type { WaterfallStep } from '../waterfall';
import { bookEquityAfterLoss, bookedLoanTerm, debtMaturity, equityHistory, sortableLiabilities, sortLiabilities } from './liability-maths';

const rupees = (value: number) => formatRupees(value * 100);
const closing = kiranBakes.balance.closing;
const closeDate = '31 March 2026';
const part = (label: string, value: number, tone: StackedBarRow['segments'][number]['tone']) => ({ label, value, tone });
const stack = (label: string, ...segments: StackedBarRow['segments']): StackedBarRow => ({ label, segments });
const bar = (label: string, value: number, tone: StackedBarRow['segments'][number]['tone']) => stack(label, part(label, value, tone));

export const equityYears = [
  { id: 'recorded', label: '2025–26' },
  { id: 'following', label: '2026–27' },
] as const;

type LiabilityScenario = {
  label: string;
  result: string;
  caption: string;
  explanation: string;
  formula?: string;
} & ({ stacks: readonly StackedBarRow[]; max?: number } | { steps: readonly WaterfallStep[] });

export function getKiranLiabilities(widget: CompanyLiabilitiesWidget, inputs: WidgetInputs): LiabilityScenario {
  switch (widget.variant) {
    case 'sort': {
      const { selected, amounts, correct } = sortLiabilities(inputs);
      const assignment = inputs[selected.id];
      const feedback = assignment === 'unsorted'
        ? 'Think about why this amount is owed.'
        : `${assignment === selected.group ? 'Correct.' : 'Try the other group.'} ${selected.why}`;
      return {
        label: 'Borrowings in your sorting',
        result: rupees(amounts.borrowing),
        caption: `Kiran Bakes · liabilities at ${closeDate}`,
        stacks: [
          stack('Liabilities',
            part('Borrowings', amounts.borrowing, 'primary'),
            part('Everyday dues', amounts.dues, 'reference'),
            part('Still to sort', amounts.unsorted, 'neutral')),
        ],
        explanation: `${selected.label} is ${rupees(selected.value)}. ${feedback} You’ve sorted ${correct} of ${sortableLiabilities.length} correctly. Each choice moves a line between groups. Total liabilities stay at ${rupees(closing.totalLiabilities)}.`,
      };
    }
    case 'maturity': {
      const term = Number(inputs.term);
      const schedule = debtMaturity(term);
      const first = schedule[0];
      const basis = term === bookedLoanTerm ? 'Recorded schedule' : 'What if · equal bank instalments';
      const bank = term === bookedLoanTerm
        ? 'The booked bank instalments vary by year.'
        : `The ${term}-year alternative spreads the same bank principal into instalments of ${rupees(first.bank)}.`;
      return {
        label: 'Principal due in the first year',
        result: rupees(first.bank + first.lease),
        caption: `${basis} · Kiran Bakes principal by year`,
        max: Math.ceil(closing.bankLoan / widget.term.min) + first.lease,
        stacks: schedule.map(({ label, bank, lease }) =>
          stack(label, part('Bank principal', bank, 'primary'), part('Lease principal', lease, 'reference'))),
        explanation: `In ${first.label} the bakery repays ${rupees(first.bank)} on the bank loan and ${rupees(first.lease)} on the lease. ${bank} Total bank principal stays at ${rupees(closing.bankLoan)} and every lease instalment stays fixed. Interest is separate.`,
      };
    }
    case 'history': {
      const periods = equityHistory(Number(inputs.profit), Number(inputs.payout), Number(inputs.nextProfit), Number(inputs.nextPayout));
      const index = inputs.year === equityYears[1].id ? 1 : 0;
      const { opening, shares, profit, payout, retained, closing: equity } = periods[index];
      const year = equityYears[index].label;
      const start = index === 0
        ? `Opening equity and the ${rupees(shares)} of shares issued for pay stay fixed. The next year starts at ${rupees(equity)} in this scenario.`
        : `This year opens with ${rupees(opening)} from the previous year. The bakery issues no new shares in this example.`;
      return {
        label: 'Closing owners’ equity',
        result: rupees(equity),
        caption: `Kiran Bakes · ${year} equity${index === 1 ? ' (example)' : ''}`,
        steps: [
          { label: 'Opening equity', value: opening, kind: 'total' },
          ...(index === 0 ? [{ label: 'Shares issued', value: shares, kind: 'change' } as const] : []),
          { label: profit < 0 ? 'Net loss' : 'Net profit', value: profit, kind: 'change' },
          { label: 'Payout', value: -payout, kind: 'change' },
          { label: 'Closing equity', value: equity, kind: 'total' },
        ],
        explanation: `In ${year}, net profit of ${rupees(profit)} and a payout of ${rupees(payout)} change retained profit by ${rupees(retained)}. Closing equity is ${rupees(equity)}. ${start}`,
      };
    }
    case 'market': {
      const loss = Number(inputs.loss);
      const { assets, liabilities, equity } = bookEquityAfterLoss(loss);
      const comparison = equity < 0 ? 'Recorded liabilities now exceed recorded assets.'
        : equity === 0 ? 'Recorded liabilities now equal recorded assets.'
        : 'Recorded assets still exceed recorded liabilities.';
      return {
        label: 'Book equity after the loss',
        result: rupees(equity),
        caption: `Kiran Bakes · ${closeDate} balance sheet with a what-if loss`,
        formula: `${rupees(assets)} − ${rupees(liabilities)} = ${rupees(equity)}`,
        max: closing.totalAssets,
        stacks: [
          bar('Recorded assets', assets, 'primary'),
          bar('Recorded liabilities', liabilities, 'reference'),
          bar('Book equity', equity, equity < 0 ? 'loss' : 'primary'),
        ],
        explanation: `The ${rupees(loss)} loss lowers recorded assets and leaves liabilities fixed at ${rupees(liabilities)}. Book equity is ${rupees(equity)}. ${comparison} Kiran Bakes has no quoted share price.`,
      };
    }
  }
}
