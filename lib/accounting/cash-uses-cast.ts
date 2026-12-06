import { formatRupees } from '../lesson';
import type { CashUsesWidget } from '../lesson-engine';
import { cast, type CastCompany, type CastFigure, type FinancialYear } from './cast';
import { hindustanUnilever } from './cast/hindustan-unilever';
import { sunPharma } from './cast/sun-pharma';
import { swiggy } from './cast/swiggy';
import { tataSteel } from './cast/tata-steel';
import { trent } from './cast/trent';

type CashUseVariant = CashUsesWidget['variant'];

type ReportPage = { label: string; href: string };
type CashLine = { label: string; value: number };
type Example = {
  companyName: string;
  financialYear: FinancialYear;
  caption: string;
  explanation: string;
  rows: readonly CashLine[];
  sources: readonly ReportPage[];
};
type Comparison = {
  financialYear: FinancialYear;
  rows: readonly {
    companyName: string;
    operating: number;
    investing: number;
    financing: number;
    sources: readonly ReportPage[];
  }[];
  explanation: string;
};
type CastCashUses = { examples: readonly Example[]; comparison?: Comparison };

function reportPage(company: CastCompany, figure: CastFigure, label = 'Cash flow statement'): ReportPage {
  return { label: `${label} · PDF p. ${figure.page}`, href: `${(figure.source ?? company.report).url}#page=${figure.page}` };
}

const reinvestment: Example = {
  companyName: trent.name,
  financialYear: trent.financialYear,
  caption: 'Capital spending within investing cash flow',
  rows: [
    { label: 'Property and equipment purchases', value: -trent.extras.capitalExpenditure.crore },
    { label: 'Net investing cash', value: trent.cashFlow.investing.crore },
  ],
  explanation: 'Trent reports purchases of property, plant and equipment and investment property on one line. The investing total also includes property sales, purchases and sales of investments, and other receipts. Read the purchase line to find what Trent spent, then read the total for the net cash effect of all investing activities.',
  sources: [reportPage(trent, trent.extras.capitalExpenditure)],
};

function tataDebt(): Example {
  const {
    longTermBorrowingProceeds, longTermBorrowingRepayments, shortTermBorrowingNetCash, leasePrincipalPaid, interestPaid,
  } = tataSteel.extras;
  const netPrincipalCash = longTermBorrowingProceeds.exactCrore - longTermBorrowingRepayments.exactCrore
    + shortTermBorrowingNetCash.exactCrore - leasePrincipalPaid.exactCrore;

  return {
    companyName: tataSteel.name,
    financialYear: tataSteel.financialYear,
    caption: 'Cash from borrowing and repaying principal',
    rows: [
      { label: 'Long-term borrowing proceeds, after issue costs', value: longTermBorrowingProceeds.crore },
      { label: 'Long-term principal paid', value: -longTermBorrowingRepayments.crore },
      { label: 'Short-term borrowing, net', value: shortTermBorrowingNetCash.crore },
      { label: 'Lease principal paid', value: -leasePrincipalPaid.crore },
      { label: 'Net cash from borrowing and lease principal', value: Math.round(netPrincipalCash) },
      { label: 'Interest paid, shown separately', value: -interestPaid.figure.crore },
    ],
    explanation: 'Tata Steel paid out more principal than it raised in new borrowings. The net amount is rounded after adding the four principal lines at report precision. Interest also used financing cash and appears separately from principal. The report lists changes such as currency translation and new lease liabilities that can move book debt without cash.',
    sources: [reportPage(tataSteel, longTermBorrowingProceeds)],
  };
}

const ownerPayouts: readonly Example[] = [
  {
    companyName: hindustanUnilever.name,
    financialYear: hindustanUnilever.financialYear,
    caption: 'Dividends within financing cash flow',
    rows: [
      { label: 'Dividends paid', value: -hindustanUnilever.extras.dividendsPaid.crore },
      { label: 'Net financing cash', value: hindustanUnilever.cashFlow.financing.crore },
    ],
    explanation: 'Dividends accounted for most of the net cash Hindustan Unilever used in financing. The rest went to lenders and lessors through principal repayments and interest.',
    sources: [reportPage(hindustanUnilever, hindustanUnilever.extras.dividendsPaid)],
  },
  {
    companyName: sunPharma.name,
    financialYear: sunPharma.financialYear,
    caption: 'Whose shares did the group repurchase?',
    rows: [
      { label: 'Dividends paid across the group', value: -sunPharma.extras.dividendsPaid.crore },
      { label: 'Repurchase of shares from outside owners of subsidiaries', value: -sunPharma.extras.buybacks.crore },
    ],
    explanation: 'The reported repurchase sent cash to outside shareholders who sold shares in Sun Pharma’s subsidiaries. Read the full label before using this figure to talk about ownership of the listed parent.',
    sources: [reportPage(sunPharma, sunPharma.extras.buybacks)],
  },
];

const shareIssue: Example = {
  companyName: swiggy.name,
  financialYear: swiggy.financialYear,
  caption: 'Cash raised from owners',
  rows: [
    { label: 'Cash raised by issuing shares, before issue costs', value: swiggy.extras.equityRaised.crore },
    { label: 'Net financing cash', value: swiggy.cashFlow.financing.crore },
  ],
  explanation: 'Swiggy used cash running the business and recorded a net investing outflow. Its share issue brought in cash. Other financing receipts and payments, including issue costs, bring that inflow to the financing total.',
  sources: [reportPage(swiggy, swiggy.extras.equityRaised)],
};

function compareCashActivities(company: CastCompany): Comparison['rows'][number] {
  const { operating, investing, financing } = company.cashFlow;
  const { interestPaid } = company.extras;
  const sources = [
    reportPage(company, operating),
    reportPage(company, investing),
    reportPage(company, financing),
    ...(interestPaid ? [reportPage(company, interestPaid.figure)] : []),
    ...(company.kind === 'bank' ? [reportPage(company, company.income.interestPaid, 'Income statement')] : []),
  ];
  return {
    companyName: company.name,
    operating: operating.crore,
    investing: investing.crore,
    financing: financing.crore,
    sources: [...new Map(sources.map((source) => [source.href, source])).values()],
  };
}

const cashActivities: Comparison = {
  financialYear: swiggy.financialYear,
  rows: cast.map(compareCashActivities),
  explanation: 'Read each row from running the business to investing and financing. Swiggy used operating cash while raising equity. Trent generated cash from operations and spent on property and equipment. Dividends accounted for most of Hindustan Unilever’s financing outflow. HDFC Bank includes changes in deposits and customer lending in operating cash. Its income statement’s interest expended is an accrual cost of banking. The six other companies show paid interest in financing. For a payout capacity calculation, follow the individual reinvestment, debt and interest lines.',
};

const examples: Record<CashUseVariant, CastCashUses> = {
  reinvest: { examples: [reinvestment] },
  debt: { examples: [tataDebt()] },
  payout: { examples: ownerPayouts },
  'payout-capacity': { examples: [shareIssue], comparison: cashActivities },
};

export function getCashUsesCast(variant: CashUseVariant): CastCashUses {
  return examples[variant];
}

const crore = (amount: number) => `${formatRupees(amount * 100)} crore`;

export function describeCashUsesCast(variant: CashUseVariant) {
  const { examples, comparison } = getCashUsesCast(variant);
  const descriptions = examples.map(({ companyName, financialYear, caption, rows, explanation, sources }) => {
    const amounts = rows.map(({ label, value }) => `${label} ${crore(value)}`).join(', ');
    const pages = sources.map(({ label }) => label).join(', ');
    return `${companyName}, FY ${financialYear} consolidated, whole ₹ crore. ${caption}. ${amounts}. ${explanation} ${pages}.`;
  });

  if (comparison) {
    const amounts = comparison.rows.map(({ companyName, operating, investing, financing, sources }) => (
      `${companyName}: operating ${crore(operating)}, investing ${crore(investing)}, financing ${crore(financing)} (${sources.map(({ label }) => label).join(', ')}).`
    ));
    descriptions.push(`FY ${comparison.financialYear} consolidated cash activities, whole ₹ crore. ${amounts.join(' ')} ${comparison.explanation}`);
  }
  return descriptions.join(' ');
}
