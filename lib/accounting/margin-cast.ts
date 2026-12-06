import { formatRupees } from '../lesson';
import { cast, type CastCompany } from './cast';
import { hdfcBank } from './cast/hdfc-bank';
import type { MarginVariant } from './margin-scenario';
import type { RatioComparisonRow } from './ratios';

type TradingCompany = Extract<CastCompany, { kind: 'company' }>;
type ReportPages = NonNullable<RatioComparisonRow['source']>;

interface MarginCast {
  readonly companies: readonly RatioComparisonRow[];
  readonly bank?: RatioComparisonRow;
  readonly bankSource: ReportPages;
  readonly bankNote: string;
  readonly scope: string;
  readonly note: string;
}

function companyMargin(company: TradingCompany, variant: MarginVariant): RatioComparisonRow {
  const { income, extras } = company;
  const continuingProfit = (variant === 'ratio' || variant === 'net') ? extras.continuingNetProfit : undefined;
  const profit = variant === 'gross' ? income.grossProfit
    : variant === 'operating' ? income.operatingProfit
      : continuingProfit ?? income.netProfit;
  const pages = [income.sales.page, profit.page, ...(profit.additionalPages ?? [])];
  return {
    name: company.name,
    numerator: profit.crore,
    denominator: income.sales.crore,
    source: {
      url: (profit.source ?? company.report).url,
      pages: [...new Set(pages)],
    },
    ...(continuingProfit && {
      note: `Both figures cover continuing operations. Total net profit also includes ${formatRupees((income.netProfit.crore - continuingProfit.crore) * 100)} crore from discontinued operations.`,
    }),
  };
}

const { netInterestIncome, otherIncome, operatingExpenses, netProfit } = hdfcBank.income;
const bankSource = { url: hdfcBank.report.url, pages: [netInterestIncome.page] };
const bankIncome = netInterestIncome.crore + otherIncome.crore;
const bankBasis = `Bank income is net interest income of ${formatRupees(netInterestIncome.crore * 100)} crore plus other income of ${formatRupees(otherIncome.crore * 100)} crore.`;
const bankOperating = `Subtract operating expenses of ${formatRupees(operatingExpenses.crore * 100)} crore to find what remains before provisions and tax.`;
const bankNet = 'Use consolidated net profit after provisions and tax, including the share of other owners in subsidiaries.';
const bankOmission = 'HDFC Bank has no comparable gross margin. Its statement uses interest earned, interest expended and other income in place of product sales and their costs.';
const scope = `FY ${hdfcBank.financialYear} consolidated figures, rounded to whole ₹ crore`;

const comparisonNotes: Record<MarginVariant, string> = {
  ratio: 'Divide net profit by sales to put the companies on a per-₹100 basis.',
  gross: 'Gross profit uses estimated costs of making or buying what was sold. How the reports group costs can affect the comparison.',
  operating: 'Operating profit is worked out from sales after operating costs. Financing costs, tax and separately reported exceptional items come later.',
  net: 'Net profit includes the effects of financing costs, tax and other income. Separately reported gains and losses can move it too.',
};

export function marginCast(variant: MarginVariant): MarginCast {
  const companies = cast.filter((company) => company.kind === 'company');
  const comparison = {
    companies: companies.map((company) => companyMargin(company, variant)),
    bankSource,
    scope,
    note: comparisonNotes[variant],
  };
  if (variant === 'gross') return { ...comparison, bankNote: bankOmission };

  const operating = variant === 'operating';
  return {
    ...comparison,
    bank: {
      name: hdfcBank.name,
      numerator: operating ? bankIncome - operatingExpenses.crore : netProfit.crore,
      denominator: bankIncome,
      source: bankSource,
    },
    bankNote: `${bankBasis} ${operating ? bankOperating : bankNet}`,
  };
}
