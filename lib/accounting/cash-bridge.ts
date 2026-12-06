import { kiranBakes, kiranBakesEvents } from '../kiran-bakes';
import { formatRupees } from '../lesson';
import type { CashBridgeWidget, WidgetInputs } from '../lesson-engine';
import type { WaterfallStep } from '../waterfall';

const { cashFlow, income, balance, extras } = kiranBakes;
const rupees = (value: number) => formatRupees(value * 100);

export const cashActivities = [
  { id: 'all', label: 'All activities' },
  { id: 'operating', label: 'Running the business' },
  { id: 'investing', label: 'Investing' },
  { id: 'financing', label: 'Financing' },
] as const;

type CashActivity = (typeof cashActivities)[number]['id'];

export type CashBridgeView = {
  readonly result: { readonly label: string; readonly value: number };
  readonly steps: readonly WaterfallStep[];
  readonly explanation: string;
};

const change = (label: string, value: number): WaterfallStep => ({ label, value, kind: 'change' });
const total = (label: string, value: number): WaterfallStep => ({ label, value, kind: 'total' });

type CashBalances = Record<'openingCash' | 'operating' | 'investing' | 'financing' | 'closingCash', number>;

export function cashBalanceSteps({ openingCash, operating, investing, financing, closingCash }: CashBalances, otherMovements = 0) {
  return [
    total('Opening cash', openingCash),
    change('Running the business', operating),
    change('Investing', investing),
    change('Financing', financing),
    ...(otherMovements ? [change('Other cash movements', otherMovements)] : []),
    total('Closing cash', closingCash),
  ];
}

const detailedActivities = {
  operating: {
    result: { label: 'Cash from running the business', value: cashFlow.operating },
    steps: [
      change('Collected from customers', cashFlow.customerReceipts),
      change('Paid suppliers', -cashFlow.paidSuppliers),
      change('Paid staff', -cashFlow.paidWages),
      change('Other running costs paid', -cashFlow.paidMarketing - cashFlow.paidUtilities - cashFlow.paidRecipeDevelopment),
      change('Paid tax', -cashFlow.paidTax),
      total('Cash from running the business', cashFlow.operating),
    ],
    explanation: `Kiran Bakes collected ${rupees(cashFlow.customerReceipts)} from customers and paid ${rupees(cashFlow.customerReceipts - cashFlow.operating)} in running costs and tax. This leaves ${rupees(cashFlow.operating)} from running the business. Opening and closing cash stay fixed as you inspect the year's payments.`,
  },
  investing: {
    result: { label: 'Cash from investing', value: cashFlow.investing },
    steps: [
      change('Sold the van', cashFlow.vanProceeds),
      change('Bought an oven', -cashFlow.ovenPurchase),
      total('Cash from investing', cashFlow.investing),
    ],
    explanation: `The bakery received ${rupees(cashFlow.vanProceeds)} for the van and paid ${rupees(cashFlow.ovenPurchase)} for an oven. Both are investing because they are sales and purchases of long-lived assets. The oven loan is shown in financing. Opening and closing cash stay fixed as you inspect this group.`,
  },
  financing: {
    result: { label: 'Cash from financing', value: cashFlow.financing },
    steps: [
      change('Borrowed from the bank', cashFlow.newBankLoan),
      change('Repaid bank principal', -cashFlow.bankPrincipalPaid),
      change('Repaid lease principal', -cashFlow.leasePrincipalPaid),
      change('Paid interest', -cashFlow.paidInterest),
      change('Paid dividends', -cashFlow.dividendsPaid),
      total('Cash from financing', cashFlow.financing),
    ],
    explanation: `The ${rupees(cashFlow.newBankLoan)} loan brought cash in. Repaying bank and lease principal, paying interest and paying dividends took cash out. Kiran Bakes puts paid interest in financing. Opening and closing cash stay fixed as you inspect this group.`,
  },
} satisfies Record<Exclude<CashActivity, 'all'>, CashBridgeView>;

function cashChange(activity: CashActivity): CashBridgeView {
  if (activity !== 'all') return detailedActivities[activity];

  return {
    result: { label: 'Change in cash', value: cashFlow.closingCash - cashFlow.openingCash },
    steps: cashBalanceSteps(cashFlow),
    explanation: `Kiran Bakes started the year with ${rupees(cashFlow.openingCash)}. Running the business brought in ${rupees(cashFlow.operating)}, while investing and financing together used ${rupees(-cashFlow.investing - cashFlow.financing)}. The remaining increase takes cash to ${rupees(cashFlow.closingCash)}. Pick an activity to see its payments. The books stay fixed.`,
  };
}

const operatingLabel = 'Cash from running the business';
const netProfitLabel = 'Net profit';

function operatingBridge({ profit, depreciation, receivables, inventory, payables }: {
  profit: number; depreciation: number; receivables: number; inventory: number; payables: number;
}) {
  const movements = [
    change('Depreciation', depreciation),
    change('Pay in shares', extras.headBakerPay.shares),
    change('Van sale gain', -kiranBakesEvents.vanSale.gain),
    change('Interest in financing', income.interest),
    change('Unpaid customer bills', balance.opening.receivables - receivables),
    change('Flour stock', balance.opening.inventory - inventory),
    change('Supplier bills still due', payables - balance.opening.payables),
    change('Wages still due', balance.closing.wagesDue - balance.opening.wagesDue),
    change('Tax still due', balance.closing.taxDue - balance.opening.taxDue),
  ];
  const operatingCash = profit + movements.reduce((sum, row) => sum + row.value, 0);
  return {
    result: { label: operatingLabel, value: operatingCash },
    steps: [total(netProfitLabel, profit), ...movements, total(operatingLabel, operatingCash)],
  };
}

function noncashCosts(ovenCharge: number): CashBridgeView {
  const depreciation = ovenCharge + income.fittingsDepreciation + income.leaseDepreciation;
  const profit = income.netProfit + income.ovenDepreciation - ovenCharge;
  const bridge = operatingBridge({
    profit, depreciation, receivables: balance.closing.receivables,
    inventory: balance.closing.inventory, payables: balance.closing.payables,
  });
  return {
    ...bridge,
    explanation: `The oven charge is ${rupees(ovenCharge)}, bringing total depreciation to ${rupees(depreciation)} and net profit to ${rupees(profit)}. Each extra rupee of depreciation reduces net profit by a rupee and adds that rupee back in the cash bridge. Cash from running the business stays at ${rupees(bridge.result.value)} because tax and actual payments stay fixed. The ${rupees(cashFlow.ovenPurchase)} oven payment sits in investing.`,
  };
}

const modelDays = 364;
const creditSales = 364_000;

function cashTiedUp(customerDays: number, inventory: number): CashBridgeView {
  const receivables = Math.round(creditSales * customerDays / modelDays);
  const receivablesChange = balance.opening.receivables - receivables;
  const inventoryChange = balance.opening.inventory - inventory;
  const cashBeforeBillsAndStock = cashFlow.operating + balance.closing.receivables - balance.opening.receivables
    + balance.closing.inventory - balance.opening.inventory;
  const operating = cashBeforeBillsAndStock + receivablesChange + inventoryChange;

  return {
    result: { label: operatingLabel, value: operating },
    steps: [
      total('Cash before bills and stock', cashBeforeBillsAndStock),
      change('Unpaid customer bills', receivablesChange),
      change('Flour stock', inventoryChange),
      total(operatingLabel, operating),
    ],
    explanation: `At ${customerDays} days, cafés owe ${rupees(receivables)} at year-end. Flour stock ends at ${rupees(inventory)}. The bridge compares both with their opening balances. Extra unpaid sales delay receipts and extra stock creates payments for flour still on the shelf. Net profit stays at ${rupees(income.netProfit)} because sales and flour used stay fixed. The example assumes ${rupees(creditSales)} of credit sales spread over 364 days, and holds supplier bills fixed.`,
  };
}

const extraSalesMargin = 0.05;

function fundingGrowth(growth: number, supplierDays: number): CashBridgeView {
  const extraProfit = Math.round(income.sales * growth / 100 * extraSalesMargin);
  const receivables = Math.round(balance.closing.receivables * (100 + growth) / 100);
  const inventory = Math.round(balance.closing.inventory * (100 + growth) / 100);
  const receivablesChange = balance.closing.receivables - receivables;
  const inventoryChange = balance.closing.inventory - inventory;
  const flourUsed = Math.round(income.flourUsed * (100 + growth) / 100);
  const flourPurchased = flourUsed + inventory - balance.opening.inventory;
  const payables = Math.round(flourPurchased * supplierDays / modelDays);
  const extraPayables = payables - balance.closing.payables;
  const operating = cashFlow.operating + extraProfit + receivablesChange + inventoryChange + extraPayables;

  return {
    result: { label: operatingLabel, value: operating },
    steps: [
      total('Recorded operating cash', cashFlow.operating),
      change('Extra net profit', extraProfit),
      change('Extra unpaid customer bills', receivablesChange),
      change('Extra flour stock', inventoryChange),
      change('Change in supplier bills due', extraPayables),
      total(operatingLabel, operating),
    ],
    explanation: `At ${growth}% sales growth, net profit is ${rupees(income.netProfit + extraProfit)} and cash from running the business is ${rupees(operating)}. The bakery carries ${rupees(Math.abs(receivablesChange))} more in customer bills and ${rupees(Math.abs(inventoryChange))} more in stock than in its recorded year. At ${supplierDays} days, ${rupees(payables)} of the year's ${rupees(flourPurchased)} flour purchases are still due. Paying later leaves more cash in the bakery today. The model keeps 5% of extra sales as net profit, holds the customer payment schedule and other cash adjustments fixed, and spreads purchases over 364 days.`,
  };
}

export function getKiranCashBridge(variant: CashBridgeWidget['variant'], inputs: WidgetInputs): CashBridgeView {
  switch (variant) {
    case 'cash-change': return cashChange(inputs.activity as CashActivity);
    case 'noncash-costs': return noncashCosts(Number(inputs.depreciation));
    case 'cash-tied-up': return cashTiedUp(Number(inputs.customerDays), Number(inputs.inventory));
    case 'funding-growth': return fundingGrowth(Number(inputs.growth), Number(inputs.supplierDays));
  }
}
