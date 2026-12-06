import type { CastCompany, CastFigure } from './cast';
import type { CompanyAssetsWidget } from '../lesson-engine';

const line = (label: string, value: number, tone: 'primary' | 'reference' | 'neutral') => ({ label, value, tone });
const chart = (label: string, ...segments: ReturnType<typeof line>[]) => ({ label, segments });
const single = (label: string, value: number, tone: Parameters<typeof line>[2]) => chart(label, line(label, value, tone));
const exact = (figure: CastFigure) => figure.exactCrore ?? figure.crore;

export function getCastAssets(company: CastCompany, focus: CompanyAssetsWidget['variant']) {
  const sheet = company.balance.closing;
  const assets = sheet.totalAssets.crore;
  const equity = sheet.equity.crore;
  const source = { label: `Balance sheet · PDF p. ${sheet.totalAssets.page}`, href: `${company.report.url}#page=${sheet.totalAssets.page}` };

  if (focus === 'snapshot') {
    return {
      source,
      stacks: [
        chart('Total assets', line('Total assets', assets, 'reference')),
        chart('Liabilities and equity',
          line('Liabilities', sheet.totalLiabilitiesAndEquity.crore - equity, 'primary'),
          line('Equity', equity, 'neutral')),
      ],
      explanation: 'Both sides of the consolidated balance sheet describe the same group on 31 March 2026. Liabilities are the part of the total left after equity.',
    };
  }

  if (focus === 'book' && company.extras.assetBookValues) {
    const { label, grossCost, accumulatedCharge, chargeLabel, carryingAmount, fairValue } = company.extras.assetBookValues;
    return {
      source: { label: `${label} note · PDF p. ${grossCost.page}`, href: `${company.report.url}#page=${grossCost.page}` },
      stacks: [
        single('Gross cost', exact(grossCost), 'reference'),
        single(chargeLabel, exact(accumulatedCharge), 'reference'),
        single('Carrying amount', exact(carryingAmount), 'reference'),
        ...(fairValue ? [single('Estimated fair value', exact(fairValue), 'primary')] : []),
      ],
      explanation: `${company.name} reports ${label.toLowerCase()} at gross cost less the accumulated charge. ${fairValue
        ? 'The separately disclosed fair value is an approximate estimate based on the ready reckoner; it does not replace the carrying amount.'
        : 'This example has no estimated sale price. The carrying amount comes from the accounts, not a buyer’s offer.'}`,
    };
  }

  if (company.kind === 'bank') {
    const { cash, investments, loans, fixedAssets, otherAssets } = company.balance.closing;
    const rounding = assets - cash.crore - investments.crore - loans.crore - fixedAssets.crore - otherAssets.crore;
    switch (focus) {
      case 'sort': return {
        source,
        stacks: [chart('Bank assets',
          line('Cash and bank balances', cash.crore, 'reference'),
          line('Investments', investments.crore, 'neutral'),
          line('Advances (loans)', loans.crore, 'primary'),
          line('Fixed assets', fixedAssets.crore, 'reference'),
          line('Other assets', otherAssets.crore, 'neutral'),
          ...(rounding ? [line('Difference from rounding', rounding, 'neutral')] : []))],
        explanation: 'Banks present assets differently. HDFC Bank lists advances, which are loans customers owe the bank. Its balance sheet uses these categories without a current-assets subtotal.',
      };
      case 'book': return {
        source,
        stacks: [single('Fixed assets in the books', fixedAssets.crore, 'reference')],
        explanation: 'HDFC Bank reports fixed assets on its balance sheet. This example does not include separate cost or estimated selling prices. Buyers’ offers for individual branches or equipment are separate information.',
      };
      case 'goodwill': return {
        source: { label: 'Capital reserve note · PDF p. 530', href: `${company.report.url}#page=530` },
        stacks: [],
        explanation: 'HDFC Bank groups goodwill with capital reserve in the accounts. That combined amount gives a different measure, so this comparison uses the standalone goodwill lines of the other Cast companies.',
      };
    }
  }

  const { currentAssets, propertyPlantEquipment, goodwill } = company.balance.closing;
  switch (focus) {
    case 'sort': return {
      source,
      stacks: [chart('Total assets',
        line('Current assets', currentAssets.crore, 'primary'),
        line('Non-current assets', assets - currentAssets.crore, 'reference'))],
      explanation: 'The current assets subtotal comes from the report. The rest is total assets less current assets. Pick another Cast company to compare the shares at the same year-end.',
    };
    case 'book': return {
      source,
      stacks: [single(company.id === 'ongc' ? 'Tangible oil and gas assets plus other property, plant and equipment' : 'Property, plant and equipment',
        propertyPlantEquipment.crore, 'reference')],
      explanation: 'This is the reported carrying amount. This example does not include its separate cost or estimated sale price. Compare with Swiggy’s cost-to-book figures or Trent’s separately estimated property value.',
    };
    case 'goodwill': return {
      source,
      stacks: [chart('Total assets',
        line('Goodwill', goodwill.crore, 'primary'),
        line('Remaining assets', assets - goodwill.crore, 'reference'))],
      explanation: company.id === 'hindustan-unilever'
        ? 'Hindustan Unilever has the largest separately shown goodwill balance in the Cast. The amount reflects past purchases. Judging their success takes evidence about what the businesses went on to earn.'
        : 'Goodwill comes from past purchases. Hindustan Unilever has the largest separately shown goodwill balance in the Cast.',
    };
  }
}
