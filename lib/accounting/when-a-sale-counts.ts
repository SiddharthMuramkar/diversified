import { kiranBakesEvents, kiranBakesScenarios } from '../kiran-bakes';
import { formatRate, formatRupees } from '../lesson';
import type { KeyIdea, LessonDefinition } from '../lesson-engine';
import { cast } from './cast';
import { swiggy } from './cast/swiggy';
import { tataSteel } from './cast/tata-steel';
import { trent } from './cast/trent';

const { cafeSale, flourPurchase, ovenPurchase } = kiranBakesEvents;
const { cafeSupplyContract } = kiranBakesScenarios;
const rupees = (value: number) => formatRupees(value * 100);
const crore = (value: number) => `${rupees(value)} cr`;
const shareOfSales = (amount: number, sales: number) => formatRate(amount / sales * 10_000);
const year = cast[0].financialYear;

const unpaidBills: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: `Divide the unpaid customer bills on 31 March by sales for the financial year ${year}. Both amounts come from the simplified consolidated accounts. First find the largest unpaid balance in rupees. Then find the largest percentage. Oil and Natural Gas Corporation has the larger unpaid balance, and Sun Pharmaceutical Industries has the higher share of sales. This compares bills on one date with sales over a whole year. To find out how long a bill took to collect, look for its delivery and payment dates.`,
  companies: cast.map((company) => {
    if (company.kind === 'bank') {
      return {
        name: company.name,
        role: 'Comparison unavailable.',
        figures: `Loans the bank made are a separate kind of asset from unpaid customer bills for goods sold (PDF p. ${company.balance.closing.loans.page}).`,
        source: `${company.report.url}#page=${company.balance.closing.loans.page}`,
      };
    }
    const { receivables } = company.balance.closing;
    const { sales } = company.income;
    return {
      name: company.name,
      role: `${shareOfSales(receivables.crore, sales.crore)} of yearly sales.`,
      figures: `${crore(receivables.crore)} in unpaid bills (PDF p. ${receivables.page}) ÷ ${crore(sales.crore)} in sales${company.id === 'hindustan-unilever' ? ' from continuing operations' : ''} (PDF p. ${sales.page}).`,
      source: `${company.report.url}#page=${receivables.page}`,
    };
  }),
};

const trentStock = trent.balance.closing.inventory;
const trentCost = trent.income.costOfSales;
const inventoryAndCost: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: `Trent’s simplified consolidated accounts for ${year} give two views of its stock. Find the date or period for each amount. Then explain which amount describes goods still in the business and which describes costs assigned to the year’s sales. Stock on 31 March is an asset at that date. The cost of the stock that Trent sold goes into the year’s costs.`,
  companies: [{
    name: trent.name,
    role: `${crore(trentStock.crore)} of stock on 31 March.`,
    figures: `The year’s estimated cost of sales was ${crore(trentCost.crore)}. The estimate starts with goods Trent bought for resale and subtracts the reported increase in stock (PDF p. ${trentCost.page}).`,
    source: `${trent.report.url}#page=${trentStock.page}`,
  }],
};

const { recognisedOverTime, contractLiabilities } = swiggy.extras.serviceRevenueTiming;
const contractAndServiceRevenue: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: 'Swiggy uses the same idea for services it provides over time. Its policy counts subscription revenue over the subscription period (PDF p. 124). The report separates services earned during the year from the obligation to provide services covered by advances still held at year-end. These are group totals; the disclosure does not give a three-year payment and delivery schedule like the bakery’s.',
  companies: [{
    name: swiggy.name,
    role: `Services earned over time in ${year}.`,
    figures: `${crore(recognisedOverTime.crore)} of services revenue recognised over time and ${crore(contractLiabilities.crore)} in contract liabilities at 31 March (PDF p. ${recognisedOverTime.page}). The latter is money received in advance for services still owed. These are different amounts, not two parts of one contract.`,
    source: `${swiggy.report.url}#page=${recognisedOverTime.page}`,
  }],
};

const equipmentCharges: NonNullable<KeyIdea['cast']> = {
  placement: 'workspace',
  intro: `First compare the two yearly charges in rupees. Then divide each by the same company’s sales for ${year}. The simplified consolidated accounts combine depreciation with amortisation, which spreads the cost of certain assets without a physical form. Which company has the larger charge in rupees, and which has the higher share of sales? Compare your answers with the same pair of numbers in each row. Tata Steel’s larger sales make its bigger charge a slightly smaller share.`,
  companies: [tataSteel, swiggy].map(({ name, extras: { depreciation }, income: { sales }, report }) => ({
    name,
    role: `${shareOfSales(depreciation.crore, sales.crore)} of yearly sales.`,
    figures: `${crore(depreciation.crore)} in depreciation and amortisation ÷ ${crore(sales.crore)} in sales (PDF p. ${depreciation.page}).`,
    source: `${report.url}#page=${depreciation.page}`,
  })),
};

export const whenASaleCountsLesson = {
  id: 'when-a-sale-counts',
  version: 2,
  ideas: [
    {
      id: 'delivery-earns-sale',
      title: 'The sale counts on delivery',
      label: 'Delivery',
      explanation: [
        'On 20 March, Kiran Bakes delivers a ₹20,000 bread order to a café and receives ₹5,000 that day. For this example, the café settles the rest in April. The bakery has done the work to earn the full sale by March. At the end of March it has collected ₹5,000 and has a claim for the other ₹15,000, called a receivable. This way of recording what a business earns when it supplies the goods is part of accrual accounting.',
        'Before moving the Widget, make two columns on paper, March and April. Write down the sales and cash received in each month if the café pays 75% of the bill in April. Look at the Widget to check each of your four numbers. March gets the full ₹20,000 in sales and ₹5,000 in cash. April gets ₹15,000 in cash, and the balance of the café’s bill goes down by that amount.',
        'Now move Paid in April to 35%. Find the amount still due on 31 March and predict the cash that arrived in March. It helps to do the subtraction yourself before checking. The café pays ₹7,000 in April, so March cash goes up to ₹13,000. The March sale is still ₹20,000 because the bread was delivered then.',
        'Set the share paid in April to 0%, then 100%. At one end the bakery records a sale and receives the whole payment in March. At the other end it records the same sale and receives cash only in April. Check that the two months together show ₹20,000 of cash in both cases. Point to the bar that tells you when the bakery earned the sale.',
        'Reverse the dates in your head. Suppose the café pays for an order before its bread is delivered. Which month gets the cash? Which month gets the sale? Answer both with a date and an event. The bakery receives cash the day the money arrives and earns the sale when the bread reaches the café. Before delivery it still owes bread.',
      ],
      widget: {
        kind: 'period-bars',
        variant: 'sale',
        title: 'Delivery fixes the month of the sale',
        setup: `Kiran Bakes delivers ${rupees(cafeSale.sales)} of bread in March. Move the share of the bill paid in April.`,
        sale: cafeSale.sales,
        late: { min: 0, max: 100, step: 5, initial: 100 * (cafeSale.sales - cafeSale.cashReceived) / cafeSale.sales },
      },
      cast: unpaidBills,
      notes: ['The café sale is an event from the shared books. The 75% starting value places the unpaid portion in April for this example. Other values change only the payment schedule.'],
      checkpoint: {
        question: 'Kiran Bakes delivers an ₹18,000 order in March. The café pays ₹6,000 in March and ₹12,000 in April. How much belongs in March sales?',
        answers: [
          { id: 'six', text: '₹6,000' },
          { id: 'eighteen', text: '₹18,000' },
          { id: 'twelve', text: '₹12,000' },
        ],
        reasons: [
          { id: 'cash-arrives', text: 'The bakery counts only the amount received by the end of March.' },
          { id: 'bill-outstanding', text: 'The bakery counts the part of the bill still owed on 31 March.' },
          { id: 'delivery-complete', text: 'The café gets the full order in March, so the bakery earns the full sale then.' },
        ],
        correct: { answer: 'eighteen', reason: 'delivery-complete' },
        hint: 'Make one line for when the bread changes hands and another for when each payment arrives. Use the delivery line for sales.',
      },
    },
    {
      id: 'match-cost-to-sales',
      title: 'The cost of bread follows its sale',
      label: 'Matching costs',
      explanation: [
        'Kiran Bakes buys ₹12,000 of flour on 18 March. In the Widget, it pays when the flour arrives. The flour is stock that the bakery owns as soon as it receives it. In March, bread made with ₹8,000 of that flour goes to customers. That amount leaves stock and enters March’s cost of sales, the cost of making or buying what the business sold. The remaining ₹4,000 is stock at the end of March and enters costs when that bread sells in April.',
        'Write down the three March amounts before you change the Widget. How much cash left, how much entered costs and how much remained in stock? Change Flour in March sales to ₹3,000 and recalculate those same three amounts. Check the result for March, then find where the remaining ₹9,000 lands in April.',
        'Try ₹0 and ₹12,000 for Flour in March sales. In each case add the March and April costs for this batch. The sum is ₹12,000. The March supplier payment holds at ₹12,000 throughout. What moves between months is the cost of producing the bread that actually went to customers.',
        'Suppose the bakery bakes the whole batch in March, and some loaves are still on the shelf at closing on 31 March. The flour in those saleable loaves has become stock in another form. It moves into the cost of sales when the loaves sell, just as it would have if the bakery had kept the flour in sacks until April. Try explaining how a busy day in the kitchen can leave the cost of sales unchanged.',
        'Pick two bills from the bakery. Flour can be traced to bread sold to customers, so that cost goes with the sale. The pay for running the shop in March is a cost of serving customers that month even if the bakery pays in April. Both costs can reduce profit. To read an income statement, ask which costs directly make what was sold and which pay for running the rest of the business.',
      ],
      widget: {
        kind: 'period-bars',
        variant: 'flour',
        title: 'Flour cost counts when the bread sells',
        setup: `Kiran Bakes pays ${rupees(flourPurchase.cost)} for flour in March. Choose the flour cost in bread sold in March. The rest is used for bread sold in April.`,
        cost: flourPurchase.cost,
        sold: { min: 0, max: flourPurchase.cost, step: 1_000, initial: flourPurchase.usedInMarch },
      },
      cast: inventoryAndCost,
      checkpoint: {
        question: 'The bakery pays ₹10,000 for flour in March. Flour costing ₹4,000 goes into loaves sold in March, and ₹2,000 goes into loaves still on the shelf at month-end. The rest is still flour. How much belongs in March’s cost of sales?',
        answers: [
          { id: 'six', text: '₹6,000' },
          { id: 'ten', text: '₹10,000' },
          { id: 'four', text: '₹4,000' },
        ],
        reasons: [
          { id: 'sold-in-march', text: 'March’s cost of sales includes the flour in the loaves customers bought that month.' },
          { id: 'baked-in-march', text: 'Every loaf baked in March goes into the cost of sales as soon as it cools.' },
          { id: 'supplier-paid', text: 'The cash paid to the supplier sets the cost of sales for March.' },
        ],
        correct: { answer: 'four', reason: 'sold-in-march' },
        hint: 'Sort what the bakery bought into three piles at month-end. Which pile has reached a customer?',
      },
    },
    {
      id: 'earn-contract-by-delivery',
      title: 'A long contract earns sales as work is done',
      label: 'Long contracts',
      explanation: [
        'A café chain offers Kiran Bakes ₹90,000 to deliver bread over three years. Each year’s deliveries have the same agreed value, so the bakery earns ₹30,000 in sales in each year. This is a possible new contract for Kiran Bakes. The Widget changes the payment agreement while keeping the bread deliveries the same.',
        'The chain pays ₹30,000 at signing under the starting agreement. It pays the rest in two equal amounts in Years 2 and 3. Imagine the day the first payment arrives, before any deliveries. Write down what Kiran Bakes has received and what it still owes the customer. The bakery has ₹30,000 in cash and owes the first batch of deliveries covered by that money. Once the first year’s bread has been delivered, it has earned that ₹30,000.',
        'Raise Paid at signing to ₹60,000. Before reading the result, write down sales and cash received for each of the three years. Year 1 cash is now ₹60,000, and cash in each later year is ₹15,000. Sales stay at ₹30,000 a year. After Year 1, the bakery has ₹30,000 more in hand than it has earned. That money is for future deliveries.',
        'Try an advance of ₹10,000. After Year 1, how much has the bakery earned beyond the cash it has received? Now find the later cash payments in the Widget. Year 1 sales are ₹30,000 and cash is ₹10,000, a difference of ₹20,000. The two payments of ₹40,000 in Years 2 and 3 bring the cash and delivery totals together by the end.',
        'A year’s share of the sale depends on the deliveries in that year. Suppose each loaf has the same agreed price, and 40% of all the bread is delivered in Year 1. Work out that share of ₹90,000. The bakery would count ₹36,000 in Year 1 because that is the value of the bread delivered then. Our Widget’s equal bars come from equal deliveries.',
      ],
      widget: {
        kind: 'period-bars',
        variant: 'contract',
        title: 'Each year earns its deliveries',
        setup: `Kiran Bakes supplies bread worth ${rupees(cafeSupplyContract.value)} in equal deliveries over three years. Change the advance. Split the remaining payment equally across Years 2 and 3.`,
        value: cafeSupplyContract.value,
        years: cafeSupplyContract.years,
        advance: { min: 0, max: cafeSupplyContract.value, step: 5_000, initial: cafeSupplyContract.advance },
      },
      cast: contractAndServiceRevenue,
      notes: ['Any cash received before the corresponding goods are delivered represents an obligation to deliver. The scenario compares cumulative earned sales with cumulative cash. The contract’s billing terms would determine the classification of amounts earned ahead of payment.'],
      checkpoint: {
        question: 'Kiran Bakes agrees to deliver ₹72,000 of bread over three years with equal deliveries each year. The chain pays ₹42,000 at signing and ₹15,000 in each of Years 2 and 3. What does Kiran Bakes record in sales for Year 1 after that year’s deliveries?',
        answers: [
          { id: 'twenty-four', text: '₹24,000' },
          { id: 'forty-two', text: '₹42,000' },
          { id: 'seventy-two', text: '₹72,000' },
        ],
        reasons: [
          { id: 'signing-sets-sale', text: 'Signing the agreement earns the whole amount at the start.' },
          { id: 'one-year-delivered', text: 'The bakery has delivered one of three equal years of bread.' },
          { id: 'advance-is-sales', text: 'The first year’s sale equals the cash the customer paid up front.' },
        ],
        correct: { answer: 'twenty-four', reason: 'one-year-delivered' },
        hint: 'Draw three boxes for the deliveries, one for each year. Divide the contract price across those boxes and look at the first one.',
      },
    },
    {
      id: 'spread-oven-cost',
      title: 'The oven’s cost is spread over years of use',
      label: 'Oven costs',
      explanation: [
        'Kiran Bakes pays ₹1,00,000 for a new oven. The purchase appears in cash flow at once, and the bakery puts the oven on its balance sheet as equipment. Each year that the bakery can use it, a slice of that equipment cost reaches the income statement. The yearly charge is called depreciation. It lets each year carry a cost for the equipment the bakery used to make bread.',
        'The Widget assumes that the bakery spreads the cost evenly and gets nothing for the oven at the end. Five full years give ₹20,000 per year. Write down the price paid, the charge after one year and the amount of the original cost left on the balance sheet. Under those assumptions, the oven stays in the books at ₹80,000 after its first full year of use.',
        'Predict the yearly charge for a four-year life, then move Full years of use to 4. Draw the purchase and the yearly charges on separate lines. You should see ₹25,000 in each full year and a single ₹1,00,000 cash payment. Try ten years and predict the new charge before checking. Explain why a longer period makes each yearly charge smaller while the total charge over the oven’s useful life stays at ₹1,00,000.',
        'Kiran Bakes bought the oven in May and started using it on 1 July. By 31 March it has used it for nine months. At the five-year life in the books, nine months of a ₹20,000 full-year charge gives ₹15,000 for that financial year. The Widget shows full years of use so you can see the effect of the life estimate on each complete year.',
        'A nearby bakery offers to buy the used oven after two full years. At a five-year life, what amount of the original cost is still on the balance sheet? Ask yourself what other information you would need to assess the offer. The ₹60,000 on the books comes from spreading its purchase cost. The offer would depend on the oven’s condition and what someone can do with it.',
      ],
      widget: {
        kind: 'cost-spreader',
        title: 'A longer life lowers the yearly charge',
        setup: `Kiran Bakes pays ${rupees(ovenPurchase.cost)} for the oven once. Choose how many full years it will be used. Assume it has no value left at the end.`,
        cost: ovenPurchase.cost,
        years: { min: 2, max: 10, step: 1, initial: ovenPurchase.usefulLifeYears },
      },
      cast: equipmentCharges,
      checkpoint: {
        question: 'Kiran Bakes buys a different oven for ₹90,000. It expects six full years of use and no value at the end. If it spreads the cost evenly, how much is the charge for each full year?',
        answers: [
          { id: 'ninety', text: '₹90,000' },
          { id: 'fifteen', text: '₹15,000' },
          { id: 'forty-five', text: '₹45,000' },
        ],
        reasons: [
          { id: 'half-in-first-year', text: 'Equipment charges always put half the cost into the first year.' },
          { id: 'purchase-sets-charge', text: 'A single payment makes the full price the charge for a year.' },
          { id: 'years-of-use', text: 'Six equal yearly charges add up to the oven’s cost.' },
        ],
        correct: { answer: 'fifteen', reason: 'years-of-use' },
        hint: 'Put the purchase payment on one line and draw six boxes for the years of use. What equal amount fills all six boxes and adds up to the purchase price?',
      },
    },
  ],
  review: {
    title: 'Follow the delivery, the cost and the cash',
    paragraphs: [
      'For sales, start with when the customer received the bread. For the cost of making it, check when the bread went into sales. For cash, find the day the money changed hands. One order can leave a sale, a cost and a cash movement in different periods.',
      'Try a fresh pair of months without the Widget. In September, Kiran Bakes pays ₹9,000 for flour and delivers bread worth ₹16,000, using ₹6,000 of that flour. The café pays the full bill in October, and the remaining flour goes into bread sold in October. Write down September sales, September flour cost, customer cash received by 30 September and flour stock on that day. Next, record October’s collection and October’s flour cost from this batch.',
      'Check your work. September has ₹16,000 in sales, ₹6,000 of flour cost and ₹0 of customer cash from the order. It also has the ₹9,000 payment to the supplier and ₹3,000 of flour still in stock. October collects the ₹16,000 and counts the remaining ₹3,000 as a cost when that bread sells.',
      'Extend that same timeline to years. If bread is delivered over three years, put each year’s agreed delivery value in that year. If an oven is used over five full years, an equal share of its purchase cost belongs in each. Put the cash on the dates it actually moved in both examples.',
      'On the income statement, these choices decide which sales and costs reach a year’s profit. Reading down that statement takes you from the bread itself to what is left after the shop’s other bills.',
    ],
  },
} satisfies LessonDefinition;
