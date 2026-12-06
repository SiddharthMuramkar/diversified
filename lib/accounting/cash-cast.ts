import { formatRupees } from '../lesson';
import type { CashBridgeWidget } from '../lesson-engine';
import type { WaterfallStep } from '../waterfall';
import { cashBalanceSteps } from './cash-bridge';
import { hindustanUnilever } from './cast/hindustan-unilever';
import { swiggy } from './cast/swiggy';
import { tataSteel } from './cast/tata-steel';
import { trent } from './cast/trent';
import type { CastCompany, CastFigure } from './cast/types';

type Source = { label: string; href: string };
type CashRow = { label: string; value: number; change?: boolean };
type CashCastExample = {
  company: Pick<CastCompany, 'name' | 'financialYear'>;
  caption: string;
  explanation: string;
  sources: readonly Source[];
  steps?: readonly WaterfallStep[];
  rows?: readonly CashRow[];
};

function reportPage(company: CastCompany, label: string, page: number): Source {
  return { label: `${label} · PDF p. ${page}`, href: `${company.report.url}#page=${page}` };
}

function cashChangeExample(): CashCastExample {
  const company = hindustanUnilever;
  const { openingCash, operating, investing, financing, closingCash, otherMovements } = company.cashFlow;

  return {
    company,
    caption: 'Cash through the year',
    steps: cashBalanceSteps({
      openingCash: openingCash.crore, operating: operating.crore, investing: investing.crore,
      financing: financing.crore, closingCash: closingCash.crore,
    }, otherMovements.crore),
    explanation: 'Hindustan Unilever generated cash from running the business. Investing and financing used more than that combined, so cash fell. Other cash movements include cash acquired with a business and cash transferred when the ice cream business was spun off. Read opening cash for this bridge from the cash flow statement, which deducts the opening overdraft.',
    sources: [reportPage(company, 'Consolidated cash flow statement', closingCash.page)],
  };
}

function noncashExample(company: typeof swiggy | typeof tataSteel, shareBasedPay?: CastFigure): CashCastExample {
  const { netProfit } = company.income;
  const { depreciation } = company.extras;
  const { operating } = company.cashFlow;
  const remaining = operating.crore - netProfit.crore - depreciation.crore - (shareBasedPay?.crore ?? 0);

  return {
    company,
    caption: 'From the year’s result to operating cash',
    steps: [
      { kind: 'total', label: netProfit.crore < 0 ? 'Net loss' : 'Net profit', value: netProfit.crore },
      { kind: 'change', label: 'Depreciation and amortisation', value: depreciation.crore },
      ...(shareBasedPay ? [{ kind: 'change' as const, label: 'Pay in shares', value: shareBasedPay.crore }] : []),
      { kind: 'change', label: 'All other adjustments combined', value: remaining },
      { kind: 'total', label: 'Cash from running the business', value: operating.crore },
    ],
    explanation: shareBasedPay
      ? 'Swiggy’s depreciation and pay in shares add back costs that used no cash this year. It still used cash running the business. The remaining movement combines the other adjustments needed to reach reported operating cash.'
      : 'Tata Steel generated much more cash from running the business than it reported as net profit. Depreciation and amortisation explain part of that difference. The remaining movement includes all other adjustments from net profit, including the effects of tax, financing charges and working capital.',
    sources: [
      reportPage(company, 'Consolidated income statement', netProfit.page),
      reportPage(company, 'Consolidated cash flow statement', operating.page),
    ],
  };
}

function trentInventoryExample(): CashCastExample {
  const { opening, closing } = trent.balance;
  const { inventory } = trent.extras.workingCapitalAdjustments;
  return {
    company: trent,
    caption: 'Stock at two dates and its cash flow adjustment',
    rows: [
      { label: 'Opening stock', value: opening.inventory.crore },
      { label: 'Closing stock', value: closing.inventory.crore },
      { label: 'Reported stock adjustment', value: inventory.crore, change: true },
    ],
    explanation: 'Trent ended the year with more stock. Its cash flow statement shows a deduction for inventories. Use that reported adjustment in the cash bridge. The two rounded balance-sheet amounts show stock at each date and can differ from the cash flow adjustment when you subtract one from the other.',
    sources: [
      reportPage(trent, 'Consolidated balance sheet', closing.inventory.page),
      reportPage(trent, 'Consolidated cash flow statement', inventory.page),
    ],
  };
}

function trentGrowthExample(): CashCastExample {
  const { inventory, receivablesAndOtherCurrentAssets, payablesAndOtherCurrentLiabilities } = trent.extras.workingCapitalAdjustments;
  const { operating } = trent.cashFlow;
  return {
    company: trent,
    caption: 'Selected adjustments and total operating cash',
    rows: [
      { label: 'Inventories', value: inventory.crore, change: true },
      { label: 'Trade receivables and other current assets', value: receivablesAndOtherCurrentAssets.crore, change: true },
      { label: 'Trade payables and other current liabilities', value: payablesAndOtherCurrentLiabilities.crore, change: true },
      { label: 'Cash from running the business', value: operating.crore },
    ],
    explanation: 'Stock and the group containing unpaid customer bills pulled cash down. The group containing unpaid supplier bills moved cash the other way. Trent reports those lines in groups, so they include other assets and liabilities. Its operating total also includes earnings, tax and other cash adjustments.',
    sources: [reportPage(trent, 'Consolidated cash flow statement', operating.page)],
  };
}

const examples: Record<CashBridgeWidget['variant'], readonly CashCastExample[]> = {
  'cash-change': [cashChangeExample()],
  'noncash-costs': [noncashExample(swiggy, swiggy.extras.shareBasedPay), noncashExample(tataSteel)],
  'cash-tied-up': [trentInventoryExample()],
  'funding-growth': [trentGrowthExample()],
};

export function getCastCashBridge(variant: CashBridgeWidget['variant']) {
  return examples[variant];
}

export function describeCastCashBridge(variant: CashBridgeWidget['variant']) {
  return getCastCashBridge(variant).map(({ company, caption, steps, rows, explanation }) => {
    const figures = (steps ?? rows ?? []).map(({ label, value }) => `${label} ${formatRupees(value * 100)} crore`);
    return `${company.name}, FY ${company.financialYear} consolidated, whole ₹ crore. ${caption}. ${figures.join(', ')}. ${explanation}`;
  }).join(' ');
}
