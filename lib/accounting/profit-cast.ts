import type { ProfitFocus } from './profit-ladder';
import type { WaterfallStep } from '../waterfall';
import type { CastCompany, CastFigure } from './cast';

type TradingCompany = Extract<CastCompany, { kind: 'company' }>;
type Bank = Extract<CastCompany, { kind: 'bank' }>;
type ProfitLine = { label: string; value: number };
type Citation = { label: string; href: string };
type Comparison = { reported: ProfitLine; adjusted: ProfitLine; explanation: string };

interface CastProfitView {
  readonly steps: readonly WaterfallStep[];
  readonly citations: readonly Citation[];
  readonly result: ProfitLine;
  readonly explanation: string;
  readonly comparison?: Comparison;
}

function reportLink(company: CastCompany, page: number, label: string): Citation {
  return { label: `${label} · PDF p. ${page}`, href: `${company.report.url}#page=${page}` };
}

function incomeSources(company: CastCompany, figure: CastFigure): Citation[] {
  const url = (figure.source ?? company.report).url;
  return [
    { label: `Income statement · PDF p. ${figure.page}`, href: `${url}#page=${figure.page}` },
    ...(figure.additionalPages ?? []).map((page) => ({
      label: `Cost note · PDF p. ${page}`,
      href: `${url}#page=${page}`,
    })),
  ];
}

const total = (label: string, value: number): WaterfallStep => ({ label, value, kind: 'total' });
const change = (label: string, value: number): WaterfallStep => ({ label, value: value === 0 ? 0 : value, kind: 'change' });

function close(start: WaterfallStep, changes: readonly WaterfallStep[], end: WaterfallStep): WaterfallStep[] {
  const rounding = end.value - changes.reduce((running, entry) => running + entry.value, start.value);
  return [
    start,
    ...changes,
    ...(rounding === 0 ? [] : [change('Rounding to whole crore', rounding)]),
    end,
  ];
}

const costOfSalesDescriptions: Record<string, string> = {
  swiggy: 'The estimate counts materials, stock bought for resale and delivery costs, with an adjustment for stock still on hand.',
  trent: 'The estimate starts with stock bought for resale and subtracts the increase in stock still on hand.',
  'hindustan-unilever': 'The estimate uses materials and purchases for resale, with an adjustment for stock still on hand.',
  'tata-steel': 'The estimate includes inputs such as materials, fuel, processing charges and mining royalties, using the report’s cost note.',
  ongc: 'The estimate uses materials, stores, spares and goods bought for resale, with an adjustment for stock still on hand.',
  'sun-pharma': 'The estimate includes materials, stock bought for resale and manufacturing charges, with an adjustment for the change in stock.',
};

function grossView(company: TradingCompany): CastProfitView {
  const { sales, costOfSales, grossProfit } = company.income;
  const gross = total('Worked-out gross profit', grossProfit.crore);
  const steps = close(total('Sales', sales.crore), [change('Estimated cost of sales', -costOfSales.crore)], gross);
  return {
    result: { label: gross.label, value: gross.value },
    steps,
    citations: incomeSources(company, costOfSales),
    explanation: `${costOfSalesDescriptions[company.id] ?? 'The estimate groups the report’s direct costs.'} Sales less those estimated direct costs gives the worked-out gross profit.`,
  };
}

function operatingView(company: TradingCompany): CastProfitView {
  const { grossProfit, otherOperatingCosts, operatingProfit } = company.income;
  const operating = total('Worked-out operating profit', operatingProfit.crore);
  const steps = close(
    total('Worked-out gross profit', grossProfit.crore),
    [change('Other operating costs', -otherOperatingCosts.crore)],
    operating,
  );
  return {
    result: { label: operating.label, value: operating.value },
    steps,
    citations: incomeSources(company, otherOperatingCosts),
    explanation: 'Taking away the remaining costs of running the business gives the worked-out operating profit. These costs include staff and equipment charges left outside the cost of sales.',
  };
}

const adjustmentDescriptions: Record<string, string> = {
  swiggy: 'The other profit adjustments combine an exceptional charge and Swiggy’s share of a loss at a business it partly owns.',
  trent: 'A share of profit from businesses Trent partly owns offsets some of its exceptional charge in the other profit adjustments.',
  'hindustan-unilever': 'Sales and the worked-out operating profit cover continuing operations. The reported net profit also includes discontinued operations, including a ₹4,471 crore exceptional credit shown within other profit adjustments.',
  'tata-steel': 'Tata Steel’s share of profit from businesses it partly owns offsets some of its exceptional charge in the other profit adjustments.',
  ongc: 'The group’s share of profit from businesses it partly owns is larger than its exceptional charge. Their combined effect adds to profit.',
  'sun-pharma': 'Exceptional expenses and the group’s share of losses from businesses it partly owns both reduce net profit.',
};

function netView(company: TradingCompany): CastProfitView {
  const { operatingProfit, otherIncome, otherProfitAdjustments, interest, tax, netProfit } = company.income;
  const net = total(netProfit.crore < 0 ? 'Reported net loss' : 'Reported net profit', netProfit.crore);
  const adjustments = otherProfitAdjustments ? [change('Other profit adjustments', otherProfitAdjustments.crore)] : [];
  const steps = close(
    total('Worked-out operating profit', operatingProfit.crore),
    [
      change('Other income', otherIncome.crore),
      change('Finance costs', -interest.crore),
      ...adjustments,
      change('Tax', -tax.crore),
    ],
    net,
  );
  return {
    result: { label: net.label, value: net.value },
    steps,
    citations: incomeSources(company, netProfit),
    explanation: `The bridge starts at worked-out operating profit. Other income and the signed adjustments follow, along with deductions for finance costs and tax. ${adjustmentDescriptions[company.id] ?? ''}`,
  };
}

const publishedMeasures: Record<string, {
  reported?: ProfitLine;
  explanation: string;
  definition?: { page: number; label: string };
}> = {
  swiggy: {
    explanation: 'EBITDA starts before finance costs, income tax, depreciation and amortisation. For adjusted EBITDA, Swiggy also removes other income, exceptional items, its share of an associate’s loss, pay in shares and rent on leases covered by Ind AS 116. Its adjusted EBITDA and its reported net loss measure different things.',
    definition: { page: 28, label: 'Adjusted EBITDA definition' },
  },
  trent: {
    // Consolidated statement, PDF p. 213. Rounded from ₹2,236.48 crore.
    reported: { label: 'Reported profit before tax', value: 2_236 },
    explanation: 'Both amounts are before tax. The earlier subtotal leaves out the exceptional charge and Trent’s share of profit from associates and joint ventures. Both enter reported profit before tax.',
  },
  'hindustan-unilever': {
    // Consolidated statement, PDF p. 184.
    reported: { label: 'Reported profit before tax from continuing operations', value: 13_812 },
    explanation: 'Both totals cover continuing operations and are before tax. The ₹235 crore exceptional charge on continuing operations explains the difference. The ladder ends at net profit after tax for continuing and discontinued operations together.',
  },
  'tata-steel': {
    explanation: 'Tata Steel starts its EBITDA calculation with profit before tax. It backs out exceptional items, net finance charges, depreciation, amortisation and the share of results from equity-accounted investments. Reported net profit includes the effect of those items and tax.',
    definition: { page: 281, label: 'EBITDA calculation' },
  },
  ongc: {
    explanation: 'ONGC starts its EBITDA calculation with revenue plus other income. The costs it deducts leave out finance costs, tax, depletion of oil and gas reserves, depreciation, amortisation and impairment. Reported net profit includes the effect of those charges.',
  },
  'sun-pharma': {
    // Consolidated statement, PDF p. 242. Rounded from ₹114,794.2 million.
    reported: { label: 'Reported net profit attributable to the parent’s owners', value: 11_479 },
    explanation: 'Both numbers are after minority interests, so both show the parent company’s owners’ share. The adjusted figure leaves out the effects of exceptional items. The ladder uses consolidated net profit, which also includes the share due to other owners of subsidiaries.',
  },
};

function oneOffView(company: TradingCompany): CastProfitView {
  const gross = grossView(company);
  const operating = operatingView(company);
  const net = netView(company);
  const metric = company.extras.adjustedProfit;
  const measure = publishedMeasures[company.id];
  const comparison = metric && measure ? {
    reported: measure.reported ?? net.result,
    adjusted: { label: metric.label, value: metric.figure.crore },
    explanation: measure.explanation,
  } : undefined;
  const citations = [
    ...gross.citations,
    ...(metric && measure ? [reportLink(company, metric.figure.page, 'Published measure')] : []),
    ...(measure?.definition ? [reportLink(company, measure.definition.page, measure.definition.label)] : []),
  ];
  const uniqueCitations = citations.filter(({ href }, index) =>
    citations.findIndex((citation) => citation.href === href) === index,
  );
  return {
    result: net.result,
    steps: [...gross.steps, ...operating.steps.slice(1), ...net.steps.slice(1)],
    citations: uniqueCitations,
    explanation: adjustmentDescriptions[company.id] ?? net.explanation,
    comparison,
  };
}

function bankView(bank: Bank, focus: ProfitFocus): CastProfitView {
  const income = bank.income;
  const netInterest = total('Net interest income', income.netInterestIncome.crore);
  const interestSteps = close(
    total('Interest earned', income.interestEarned.crore),
    [change('Interest expense', -income.interestPaid.crore)],
    netInterest,
  );
  const sources = incomeSources(bank, income.netProfit);
  if (focus === 'gross') {
    return {
      result: { label: netInterest.label, value: netInterest.value },
      steps: interestSteps,
      citations: sources,
      explanation: 'HDFC Bank has no gross profit. Its banking statement starts with interest earned. Subtracting interest expense gives net interest income.',
    };
  }

  const beforeProvisions = total(
    'Income before provisions and tax',
    netInterest.value + income.otherIncome.crore - income.operatingExpenses.crore,
  );
  const operatingSteps = [
    netInterest,
    change('Other income', income.otherIncome.crore),
    change('Operating expenses', -income.operatingExpenses.crore),
    beforeProvisions,
  ];
  if (focus === 'operating') {
    return {
      result: { label: beforeProvisions.label, value: beforeProvisions.value },
      steps: operatingSteps,
      citations: sources,
      explanation: 'Add other income to net interest income, then take away the bank’s operating expenses. The result still has to cover provisions for potential losses and income tax.',
    };
  }

  const net = total('Reported net profit', income.netProfit.crore);
  const attributable = total('Profit attributable to the group', income.profitAttributableToGroup.crore);
  const netSteps = [
    ...close(beforeProvisions, [
      change('Provisions excluding tax', -income.provisions.crore),
      change('Income tax', -income.tax.crore),
    ], net),
    ...close(net, [change('Minority interest', -income.minorityInterest.crore)], attributable).slice(1),
  ];
  return {
    result: { label: attributable.label, value: attributable.value },
    steps: [...interestSteps, ...operatingSteps.slice(1), ...netSteps.slice(1)],
    citations: [
      ...sources,
      reportLink(bank, income.provisions.page, 'Provisions note'),
      reportLink(bank, income.tax.page, 'Income tax provision'),
    ],
    explanation: 'The bank’s provisions note separates income tax from other provisions. The reported net profit still includes the share due to other owners of subsidiaries. Take away that minority interest to find the profit attributable to the group.',
  };
}

export function getCastProfit(company: CastCompany, focus: ProfitFocus): CastProfitView {
  if (company.kind === 'company') {
    if (focus === 'gross') return grossView(company);
    if (focus === 'operating') return operatingView(company);
    if (focus === 'one-off') return oneOffView(company);
    return netView(company);
  }
  return bankView(company, focus);
}
