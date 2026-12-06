import type { StackedBarRow } from '../../app/stacked-bar';
import { formatRupees } from '../lesson';
import type { CastCompany, CastFigure } from './cast';

type Segment = StackedBarRow['segments'][number];
type Source = { label: string; href: string };
type CastLiabilityView = {
  stacks: readonly StackedBarRow[];
  caption: string;
  explanation: string;
  sources: readonly Source[];
};

const crore = (value: number) => `${formatRupees(value * 100)} crore`;
const segment = (label: string, value: number, tone: Segment['tone']): Segment => ({ label, value, tone });
const bar = (label: string, value: number, tone: Segment['tone']): StackedBarRow => ({
  label, segments: [segment(label, value, tone)],
});

function reportPage(company: CastCompany, label: string, figure: CastFigure): Source {
  const url = (figure.source ?? company.report).url;
  return { label: `${label} · PDF p. ${figure.page}`, href: `${url}#page=${figure.page}` };
}

function sortView(company: CastCompany): CastLiabilityView {
  if (company.kind === 'bank') {
    const { deposits, borrowings, otherLiabilities, policyholdersFunds } = company.balance.closing;
    return {
      caption: 'Liabilities in the consolidated balance sheet',
      stacks: [
        bar('Customer deposits', deposits.crore, 'primary'),
        bar('Reported borrowings', borrowings.crore, 'reference'),
        bar('Other liabilities and policyholders’ funds', otherLiabilities.crore + policyholdersFunds.crore, 'neutral'),
      ],
      explanation: 'Customers can withdraw or reclaim their deposits under their account terms. Those deposits fund the bank’s lending and investments. The bank reports them separately from its borrowings.',
      sources: [reportPage(company, 'Consolidated balance sheet', deposits)],
    };
  }

  const { borrowings, leaseDebt, payables, otherLiabilities } = company.balance.closing;
  return {
    caption: 'Financing obligations and other liabilities',
    stacks: [
      {
        label: 'Borrowings including leases',
        segments: [segment('Reported borrowings', borrowings.crore, 'primary'), segment('Lease liabilities', leaseDebt.crore, 'reference')],
      },
      {
        label: 'Remaining liabilities',
        segments: [segment('Trade payables', payables.crore, 'reference'), segment('Other liabilities', otherLiabilities.crore, 'neutral')],
      },
    ],
    explanation: 'Add reported borrowings and lease liabilities for the financing total used in this Lesson. Trade payables arise from buying goods and services. Other liabilities is a wider group that can include tax, provisions and other commitments.',
    sources: [reportPage(company, 'Consolidated balance sheet', borrowings)],
  };
}

function maturityView(company: CastCompany): CastLiabilityView {
  const { borrowingMaturities } = company.extras;
  if (company.kind === 'company' && borrowingMaturities) {
    const { periods, capitalisedTransactionCosts } = borrowingMaturities;
    const { borrowings, leaseDebt } = company.balance.closing;
    return {
      caption: 'Borrowings principal by maturity',
      stacks: periods.map(({ label, principal }) => bar(label, principal.crore, 'primary')),
      explanation: `These maturity bands show principal on borrowings before deducting ${crore(capitalisedTransactionCosts.crore)} of capitalised transaction costs. The consolidated balance sheet reports ${crore(borrowings.crore)} for borrowings and ${crore(leaseDebt.crore)} for lease liabilities separately. Rounding the amounts can leave a ${crore(1)} difference.`,
      sources: [
        reportPage(company, 'Borrowings maturity note', capitalisedTransactionCosts),
        reportPage(company, 'Consolidated balance sheet', borrowings),
      ],
    };
  }

  const view = sortView(company);
  return {
    ...view,
    explanation: `The Cast figures for this company show balances as of year-end. Choose Tata Steel to see principal repayments grouped by due date. ${view.explanation}`,
  };
}

function historyView(company: CastCompany): CastLiabilityView {
  const { opening, closing } = company.balance;
  const { netProfit } = company.income;
  const { dividendsPaid, equityRaised } = company.extras;
  const financingMovement = dividendsPaid ?? equityRaised;
  const stacks = [
    bar('Opening book equity', opening.equity.crore, 'reference'),
    bar(netProfit.crore < 0 ? 'Net loss' : 'Net profit', netProfit.crore, netProfit.crore < 0 ? 'loss' : 'gain'),
    ...(equityRaised ? [bar('Cash from new shares', equityRaised.crore, 'gain')] : []),
    ...(dividendsPaid ? [bar('Dividends paid', -dividendsPaid.crore, 'loss')] : []),
    bar('Closing book equity', closing.equity.crore, 'primary'),
  ];
  const sources = [
    reportPage(company, 'Consolidated balance sheet', closing.equity),
    reportPage(company, 'Consolidated income statement', netProfit),
    ...(financingMovement
      ? [reportPage(company, 'Consolidated cash flow statement', financingMovement)]
      : []),
  ];
  const explanation = equityRaised
    ? 'Issuing shares brings money into equity while the year’s loss reduces it. Together they help explain the change in book equity. Other movements appear in the statement of changes in equity.'
    : 'Profit adds to equity and payouts to shareholders draw it down. The chart shows selected movements. For the full change from opening to closing equity, read the statement of changes in equity.';

  return { caption: 'Reported equity and selected movements', stacks, explanation, sources };
}

function marketView(company: CastCompany): CastLiabilityView {
  const { equity } = company.balance.closing;
  const { marketValue } = company.extras;
  const sources = [reportPage(company, 'Consolidated balance sheet', equity)];
  const stacks = [bar('Consolidated book equity', equity.crore, 'reference')];
  if (!marketValue) {
    return {
      caption: 'Book equity at year-end',
      stacks,
      sources,
      explanation: 'A frozen year-end market capitalisation is unavailable for this company in the Cast.',
    };
  }

  const prices = marketValue.supportingSource;
  stacks.push(bar('Listed parent market capitalisation', marketValue.crore, 'primary'));
  sources.push(reportPage(company, prices ? 'Share count' : 'Reported market capitalisation', marketValue));
  if (prices) sources.push({ label: 'NSE closing price · 30 March 2026', href: prices.url });

  const priceDate = prices
    ? 'The market figure uses the 30 March closing price, the last NSE close of the financial year.'
    : 'The market figure is the company’s reported year-end market capitalisation.';
  return {
    caption: 'Book equity and market capitalisation at year-end',
    stacks,
    sources,
    explanation: `Consolidated book equity can include stakes in subsidiaries held by outside investors. Market capitalisation values the shares of the listed parent alone. ${priceDate}`,
  };
}

export function getCastLiabilities(company: CastCompany, variant: 'sort' | 'maturity' | 'history' | 'market'): CastLiabilityView {
  switch (variant) {
    case 'sort': return sortView(company);
    case 'maturity': return maturityView(company);
    case 'history': return historyView(company);
    case 'market': return marketView(company);
  }
}
