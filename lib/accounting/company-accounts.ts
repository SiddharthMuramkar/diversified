import type { EventWidget, KeyIdea, LessonDefinition } from '../lesson-engine';
import { kiranBakes, kiranBakesEvents } from '../kiran-bakes';
import { cast } from './cast';
import type { CastCompany } from './cast/types';
import { hindustanUnilever } from './cast/hindustan-unilever';
import { trent } from './cast/trent';
import { swiggy } from './cast/swiggy';

const { ovenPurchase: oven, cashSale, cafeSale, timeline } = kiranBakesEvents;
const currency = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const rupees = (value: number) => `₹${currency.format(value)}`;
const crore = (value: number) => `${rupees(value)} crore`;

const castRoles: Record<CastCompany['role'], string> = {
  young: 'A young food delivery business.',
  growing: 'A growing retailer with stock on shelves and leased shops.',
  mature: 'A mature consumer goods business that returns cash to owners.',
  ageing: 'A long-established steelmaker with large plants and borrowings.',
  bank: 'A bank that lends money and takes deposits.',
  'commodity-producer': 'An oil and gas producer that spends on finding new reserves.',
  'drug-maker': 'A drug maker that spends on research.',
};

const castIntro: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: `These seven listed businesses are the Cast. Their simplified figures come from the same financial year, ${cast[0].financialYear}, and include the businesses they control. Sales and profit cover the year. What they own and owe is measured on 31 March. Read the statement dates, then compare Swiggy’s ${crore(swiggy.extras.equityRaised.crore)} raised from new shares (cash flow statement, PDF p. ${swiggy.extras.equityRaised.page}) with its yearly loss and year-end equity of ${crore(swiggy.balance.closing.equity.crore)} (balance sheet, PDF p. ${swiggy.balance.closing.equity.page}). Like Kiran Bakes’ loan, raising money is a way of funding the business, not earning sales.`,
  companies: cast.map((company) => {
    const { totalAssets, equity } = company.balance.closing;
    const profit = company.income.netProfit.crore;
    const income = company.kind === 'bank'
      ? `Income ${crore(company.income.interestEarned.crore + company.income.otherIncome.crore)}`
      : `Sales ${crore(company.income.sales.crore)}`;
    return {
      name: company.name,
      role: castRoles[company.role],
      figures: `${income}, ${profit < 0 ? 'loss' : 'profit'} ${crore(Math.abs(profit))} (income statement, PDF p. ${company.income.netProfit.page}); owns ${crore(totalAssets.crore)}, owes ${crore(totalAssets.crore - equity.crore)} (balance sheet, PDF p. ${totalAssets.page}).`,
      source: `${company.report.url}#page=${totalAssets.page}`,
    };
  }),
};

const trentSales = trent.income.sales;
const trentReceivables = trent.balance.closing.receivables;
const trentOperatingCash = trent.cashFlow.operating;
const hulAssets = hindustanUnilever.balance.closing.totalAssets;
const hulEquity = hindustanUnilever.balance.closing.equity;
const hulProfit = hindustanUnilever.income.netProfit;

const recordedPast: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: 'Find the end date on this income statement. Which year would include sales from a shop that first opens the following June?',
  companies: [{
    name: trent.name,
    role: 'Income statement for 1 April 2025 to 31 March 2026.',
    figures: `${crore(trentSales.crore)} in sales already recorded (PDF p. ${trentSales.page}). Sales from a shop that opens in June 2026 belong to the next year, not this amount.`,
    source: `${trent.report.url}#page=${trentSales.page}`,
  }],
};

const ownOweEarn: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: 'Apply the same subtraction to the whole business. Distinguish what remains for owners on one date from the profit earned during the year.',
  companies: [{
    name: hindustanUnilever.name,
    role: 'Consolidated accounts at 31 March 2026.',
    figures: `${crore(hulAssets.crore)} owned − ${crore(hulAssets.crore - hulEquity.crore)} owed = ${crore(hulEquity.crore)} in owners’ equity (balance sheet, PDF p. ${hulAssets.page}). Profit for the year was ${crore(hulProfit.crore)} (income statement, PDF p. ${hulProfit.page}).`,
    source: `${hindustanUnilever.report.url}#page=${hulAssets.page}`,
  }],
};

const oneSale: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: 'Now trace the kinds of amounts from the café order in a real group’s statements. Sales and profit are recorded over a year; unpaid customer bills are measured at year-end; operating cash is the net of many receipts and payments.',
  companies: [{
    name: trent.name,
    role: 'Consolidated accounts for 2025–26.',
    figures: `${crore(trentSales.crore)} in yearly sales and ${crore(trent.income.netProfit.crore)} in profit (income statement, PDF p. ${trentSales.page}); ${crore(trentReceivables.crore)} in unpaid customer bills at 31 March (balance sheet, PDF p. ${trentReceivables.page}); ${crore(trentOperatingCash.crore)} in net operating cash for the year (cash flow statement, PDF p. ${trentOperatingCash.page}). These are whole-business totals, not the receipts and unpaid parts of one invoice.`,
    source: `${trent.report.url}#page=${trentSales.page}`,
  }],
};

const bakeryEvents: EventWidget['events'] = [
  {
    id: 'cash-sale', label: 'Sell bread for cash', amount: cashSale.sales,
    effects: {
      'Balance sheet': `Cash up ${rupees(cashSale.sales)}, stock down ${rupees(cashSale.cost)}`,
      'Income statement': `Profit up ${rupees(cashSale.sales - cashSale.cost)}`,
      'Cash flow statement': `${rupees(cashSale.sales)} from selling bread`,
    },
    explanation: `The sale earns revenue and uses ${rupees(cashSale.cost)} of ingredients already held in stock. The whole payment arrives in cash now. Borrowing stays the same.`,
  },
  {
    id: 'oven-purchase', label: 'Buy the oven', amount: oven.cost,
    effects: {
      'Balance sheet': `Equipment up and cash down by ${rupees(oven.cost)}`,
      'Income statement': null,
      'Cash flow statement': `${rupees(oven.cost)} spent on equipment`,
    },
    explanation: 'The bakery trades cash for an oven. Profit is unchanged at purchase. The cost of using the oven reaches profit over the years the bakery uses it.',
  },
  {
    id: 'loan', label: 'Take the bank loan', amount: oven.loan,
    effects: {
      'Balance sheet': `Cash and debt up by ${rupees(oven.loan)}`,
      'Income statement': null,
      'Cash flow statement': `${rupees(oven.loan)} in from the bank`,
    },
    explanation: 'The bank transfers cash and the bakery takes on a debt. Sales and profit stay the same on loan day.',
  },
];

export const companyAccountsLesson = {
  id: 'company-accounts',
  version: 2,
  ideas: [
    {
      id: 'record-the-past',
      title: 'Accounts record the past',
      label: 'What happened',
      explanation: [
        'Kiran Bakes sells bread from a leased shop and delivers orders to cafés. Pick 19 March in the Widget. The bakery has an order to deliver the next day. It can use that order to plan tomorrow’s baking, and the delivery will enter the accounts when it happens.',
        'Move the date to 20 March. The delivery adds ₹20,000 to sales recorded so far, and the café pays ₹5,000 that day. Move back one date and both amounts drop out of the view. Each cutoff gives you the record up to that day. Plans for later dates belong in a forecast.',
        'The Cast example checks the same cutoff rule in Trent’s yearly accounts.',
      ],
      widget: {
        kind: 'timeline',
        title: 'Move through the bakery’s year',
        setup: 'Choose a date to see the sales and cash Kiran Bakes has recorded by that point.',
        openingDate: kiranBakes.opensOn,
        openingCash: kiranBakes.balance.opening.cash,
        events: timeline.slice(1),
      },
      cast: recordedPast,
      checkpoint: {
        question: 'On 19 March the bakery has an order to deliver on 20 March. How much of the ₹20,000 order appears in sales through 19 March?',
        answers: [
          { id: 'zero', text: '₹0' },
          { id: 'five-thousand', text: '₹5,000' },
          { id: 'twenty-thousand', text: '₹20,000' },
        ],
        reasons: [
          { id: 'cash-soon', text: 'The café will pay ₹5,000 the next day.' },
          { id: 'before-delivery', text: 'The bread is still waiting to be delivered at the cutoff.' },
          { id: 'order-placed', text: 'The café has already placed the order.' },
        ],
        correct: { answer: 'zero', reason: 'before-delivery' },
        hint: 'Set the Widget to 19 March and look for the café delivery in the record.',
      },
    },
    {
      id: 'own-owe-earn',
      title: 'What the bakery owns, owes and earns',
      label: 'Own, owe, earn',
      explanation: [
        'Open the books on 31 March. The bakery has cash, flour, ovens and bills its cafés still have to pay. The accounts call these assets. The bakery also has promises of its own to keep, including paying suppliers and repaying the bank. Those amounts are liabilities.',
        'In the Widget, the bakery pays ₹1,00,000 for a new oven. A new loan covers ₹60,000 and the bakery uses ₹40,000 of its cash. Try a smaller loan while the oven price stays fixed. The bakery funds more of the purchase with its own cash. For the whole bakery, the purchase changes cash, equipment and debt. Its total equity stays the same at purchase.',
        'For the whole bakery, take what it owes away from what it owns. At year-end, ₹5,00,000 minus ₹2,70,000 leaves ₹2,30,000 in owners’ equity. To answer how much it made, look at the year’s sales and costs. The bakery earned ₹80,000 in profit over the year.',
        'Try the same three questions with Hindustan Unilever’s accounts in Workspace.',
      ],
      widget: {
        kind: 'balance-stack',
        title: 'Who pays for the oven?',
        setup: `The oven costs ${rupees(oven.cost)}. Change the bank loan and see how much of the price the bakery has to fund.`,
        cost: oven.cost,
        loan: { min: 0, max: oven.cost, step: 10_000, initial: oven.loan },
      },
      cast: ownOweEarn,
      notes: ['On the whole balance sheet, converting cash to equipment and financing the rest with debt leaves the bakery’s total equity unchanged at purchase. The Widget isolates how the oven is funded.'],
      checkpoint: {
        question: 'A ₹30,000 loan helps buy the same ₹1,00,000 oven. How much of the purchase does the bakery fund from its own cash?',
        answers: [
          { id: 'thirty-thousand', text: '₹30,000' },
          { id: 'seventy-thousand', text: '₹70,000' },
          { id: 'one-lakh', text: '₹1,00,000' },
        ],
        reasons: [
          { id: 'loan-is-cash', text: 'The loan is the amount the bakery has saved for the oven.' },
          { id: 'price-is-fixed', text: 'The loan pays the whole price of the oven.' },
          { id: 'remaining-price', text: 'The bakery pays the part of the price the bank does not cover.' },
        ],
        correct: { answer: 'seventy-thousand', reason: 'remaining-price' },
        hint: 'Start with what the oven costs. Remove the bank’s contribution and see what the bakery must supply itself.',
      },
    },
    {
      id: 'three-statements',
      title: 'Three statements tell different parts of the story',
      label: 'Three statements',
      explanation: [
        'A balance sheet answers what the bakery owns and owes on one date, such as 31 March. An income statement adds up sales and costs over a period, such as April through March. A cash flow statement covers a period too. It explains how the cash balance moved from the start to the end.',
        'Pick the ₹60,000 oven loan. The balance sheet shows more cash and more debt. The cash flow statement shows money coming in from borrowing. On the day it takes the loan, the bakery earns no profit from it. Now pick the oven purchase. Cash leaves and equipment comes in. The cost of using the oven will reach the income statement over the years the bakery uses it.',
        'Many listed Indian companies follow Indian Accounting Standards, or Ind AS. HDFC Bank follows reporting rules specific to banks. It reports income such as interest earned on loans, and customer deposits are amounts the bank owes.',
      ],
      widget: {
        kind: 'event-sorter',
        title: 'Follow a bakery event',
        setup: 'Pick a transaction to see what each statement records when it happens.',
        initial: 'cash-sale',
        events: bakeryEvents,
      },
      cast: castIntro,
      checkpoint: {
        question: 'Which statements show the immediate effect of the bakery receiving its ₹60,000 bank loan?',
        answers: [
          { id: 'income', text: 'Income statement only' },
          { id: 'balance-and-cash', text: 'Balance sheet and cash flow statement' },
          { id: 'all-three', text: 'All three statements' },
        ],
        reasons: [
          { id: 'profit-on-deposit', text: 'Every deposit into the bakery’s bank account counts as sales.' },
          { id: 'promised-interest', text: 'The interest the bakery will pay is the whole cash movement on loan day.' },
          { id: 'cash-and-debt', text: 'The bakery receives cash and takes on a debt, while profit stays the same.' },
        ],
        correct: { answer: 'balance-and-cash', reason: 'cash-and-debt' },
        hint: 'Ask what moved on the day the loan arrived. Track the cash balance, the debt and the bakery’s sales separately.',
      },
    },
    {
      id: 'one-sale',
      title: 'One sale reaches all three statements',
      label: 'Follow one sale',
      explanation: [
        'On 20 March, Kiran Bakes delivers a ₹20,000 order to a café. It uses ₹8,000 of ingredients from stock and the café pays ₹5,000 on delivery. The café still has ₹15,000 to pay.',
        'Follow the order across the statements. The income statement records ₹20,000 of sales and ₹8,000 of ingredient costs, leaving ₹12,000 of profit on the order. The balance sheet shows ₹5,000 more cash, ₹15,000 due from the café and ₹8,000 less stock. The cash flow statement shows the ₹5,000 actually received on delivery.',
        'Keep the same order and move the share paid today. If the café pays half today, the shop gets ₹10,000 and the unpaid bill falls to ₹10,000. The profit from supplying the order stays at ₹12,000. When the café settles the rest, cash rises again and the unpaid bill disappears. The delivery has already earned the sale.',
        'Try locating the same kinds of amounts in Trent’s consolidated accounts in Workspace.',
      ],
      widget: {
        kind: 'statement-table',
        title: 'Follow one café invoice',
        setup: `Change the invoice and the share paid on delivery. The bread uses ${rupees(cafeSale.cost)} of ingredients in each example.`,
        cost: cafeSale.cost,
        sale: { min: 10_000, max: 40_000, step: 1_000, initial: cafeSale.sales },
        paid: { min: 0, max: 100, step: 5, initial: 100 * cafeSale.cashReceived / cafeSale.sales },
      },
      cast: oneSale,
      checkpoint: {
        question: 'The bakery delivers the ₹20,000 order and uses ₹8,000 of ingredients. This time the café pays the whole bill later. What does the bakery record on delivery?',
        answers: [
          { id: 'sale-later', text: '₹0 profit, ₹0 due from the café, ₹0 cash received' },
          { id: 'cash-counts', text: '₹12,000 profit, ₹12,000 due from the café, ₹0 cash received' },
          { id: 'profit-and-bill', text: '₹12,000 profit, ₹20,000 due from the café, ₹0 cash received' },
        ],
        reasons: [
          { id: 'each-statement', text: 'The delivery earns the sale, the whole bill is unpaid, and cash arrives later.' },
          { id: 'minus-cost-from-bill', text: 'The café only owes what is left after paying for the bakery’s ingredients.' },
          { id: 'all-on-payment', text: 'Every statement waits until the café pays.' },
        ],
        correct: { answer: 'profit-and-bill', reason: 'each-statement' },
        hint: 'Work out what the bakery earned, what it can ask the café to pay and what reached its till. Each question uses a different amount.',
      },
    },
  ],
  review: {
    title: 'Read the three statements together',
    paragraphs: [
      'Start with the date. Use the balance sheet to ask what the business owned and owed that day and what was left for its owners. Then use the income statement to see what it made over a period, and the cash flow statement to see where the cash went over that same period.',
      'Kiran Bakes made ₹80,000 in profit over the year. Its cash rose by ₹30,000, from ₹1,00,000 to ₹1,30,000. The ₹20,000 café order gives you one reason those measures can move apart. The bakery earned the sale on delivery and collected just ₹5,000 that day.',
      'Next time you see a company announce a profit, find the dates it covers. Then ask how much cash the company took in and which figures explain the difference.',
    ],
  },
} satisfies LessonDefinition;
