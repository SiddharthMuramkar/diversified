import { formatRupees } from '../lesson';
import type { CompanyAssetsWidget, WidgetInputs } from '../lesson-engine';
import { assetSort, bookValues, goodwillPurchase, ovenBalance, sortableAssets } from './asset-maths';

const rupees = (value: number) => formatRupees(value * 100);
const part = (label: string, value: number, tone: 'primary' | 'reference' | 'neutral') => ({ label, value, tone });
const stack = (label: string, ...segments: ReturnType<typeof part>[]) => ({ label, segments });
const single = (label: string, value: number, tone: ReturnType<typeof part>['tone']) => stack(label, part(label, value, tone));

export function getKiranAssets(widget: CompanyAssetsWidget, inputs: WidgetInputs) {
  switch (widget.variant) {
    case 'snapshot': {
      const { before, afterLoan, after, cost, loan } = ovenBalance(Number(inputs.loan));
      return {
        caption: 'Kiran Bakes · 15 May 2025, after buying the oven',
        label: 'Total assets after buying the oven',
        result: rupees(after.assets),
        formula: `${rupees(after.assets)} = ${rupees(after.liabilities)} + ${rupees(after.equity)}`,
        stacks: [
          stack('Assets', part('Cash', after.cash, 'primary'), part('Ovens', after.ovens, 'reference'),
            part('Other assets', after.otherAssets, 'neutral')),
          stack('Liabilities and equity', part('Liabilities', after.liabilities, 'primary'), part('Owners’ equity', after.equity, 'reference')),
        ],
        max: before.assets + cost,
        explanation: `Before borrowing on 14 May: assets ${rupees(before.assets)}, liabilities ${rupees(before.liabilities)}. After borrowing on 14 May: both rise by ${rupees(loan)} to ${rupees(afterLoan.assets)} and ${rupees(afterLoan.liabilities)}. On 15 May, ${rupees(cost)} moves from cash into ovens; both totals stay the same. Equity stays at ${rupees(after.equity)} throughout.`,
      };
    }
    case 'sort': {
      const { selected, correct, current, longerLived } = assetSort(inputs);
      const assignment = inputs[selected.id];
      const feedback = assignment === selected.group
        ? `Correct. ${selected.why}`
        : assignment === 'unsorted'
          ? 'Think about when this asset becomes cash or how long the bakery expects to use it.'
          : 'Try the other group. Think about when this asset becomes cash or how long the bakery expects to use it.';
      return {
        caption: 'Kiran Bakes · 31 March 2026',
        label: 'Assets sorted correctly',
        result: `${correct} of ${sortableAssets.length}`,
        stacks: [stack('Total assets',
          part('Current assets', current, 'primary'), part('Longer-lived assets', longerLived, 'reference'))],
        explanation: `${selected.label} is recorded at ${rupees(selected.value)}. ${feedback} Your sorting leaves the bakery’s recorded amounts fixed.`,
      };
    }
    case 'book': {
      const { oven, land } = bookValues(Number(inputs.oven), Number(inputs.land));
      return {
        caption: 'Kiran Bakes · 31 March 2026',
        label: 'Combined carrying amount',
        result: rupees(oven.book + land.book),
        formula: `Older oven: ${rupees(oven.cost)} − ${rupees(oven.depreciation)} = ${rupees(oven.book)}`,
        stacks: [
          single('Older oven in the books', oven.book, 'reference'),
          single('Offer for the older oven', oven.today, 'primary'),
          single('Land in the books', land.book, 'reference'),
          single('Offer for the land', land.today, 'primary'),
        ],
        max: Math.max(widget.oven.max, widget.land.max),
        explanation: `Today’s offers are ${rupees(oven.today)} for the oven and ${rupees(land.today)} for the land. The oven is carried at its cost less depreciation to date. The land has no depreciation in this example, so its carrying amount stays at ${rupees(land.book)}.`,
      };
    }
    case 'goodwill': {
      const { price, assets, liabilities, netAssets, goodwill } = goodwillPurchase(Number(inputs.price));
      return {
        caption: 'Kiran Bakes · proposed purchase',
        label: 'Goodwill on the purchase',
        result: rupees(goodwill),
        formula: `${rupees(price)} − ${rupees(netAssets)} = ${rupees(goodwill)}`,
        stacks: [stack('Price for the rival bakery',
          part('Identifiable net assets', netAssets, 'reference'), part('Goodwill', goodwill, 'primary'))],
        max: widget.price.max,
        explanation: `The rival brings ${rupees(assets)} in identifiable assets and ${rupees(liabilities)} in liabilities. That leaves ${rupees(netAssets)} of identifiable net assets at every price. The part of the ${rupees(price)} price above that amount becomes goodwill.`,
      };
    }
  }
}
