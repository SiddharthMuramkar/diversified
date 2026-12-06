import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';
import { closingBankDebt } from './profit-ladder';

const { income } = kiranBakes;

export const readingProfitLesson = {
  id: 'reading-profit',
  version: 2,
  ideas: [
    {
      id: 'gross-profit',
      label: 'Gross profit',
      title: 'What is left after making the bread?',
      explanation: [
        'Start at the top of Kiran Bakes’ income statement. Sales count the bread the bakery delivered during the year, including café bills that will be paid later. To find gross profit, subtract the cost of making the bread that went out to customers. The books group those costs together as cost of sales.',
        'The bakery sold ₹6,00,000 of bread this year. Flour used in that bread cost ₹1,20,000 and the production wages that went into it cost another ₹1,20,000. That leaves ₹3,60,000 of gross profit. Some flour is still in the stockroom. Its cost belongs to a later batch, when that bread is sold.',
        'Before touching the Widget, predict where a dearer sack of flour will first show up. Keep the amount of bread, its selling price and the baking wages fixed. Raise the flour bill to ₹1,60,000, then lower it to ₹80,000. For each change, explain what happens to the distance between sales and gross profit.',
        'In the Cast picker, start with Trent. It buys finished goods for resale, so some of the goods it paid for can still be on the shelves on 31 March. Read how its cost of sales was worked out and try another trading company. Then choose HDFC Bank and look for what the bank earns and what it pays in interest. Lending calls for a different starting point.',
      ],
      widget: {
        kind: 'profit-ladder',
        variant: 'gross',
        title: 'Dearer flour leaves less gross profit',
        setup: 'Start with the year’s books. Change the price of the flour used in the bread sold while the bakery sells the same bread at the same prices.',
        flour: { min: 60_000, max: 210_000, step: 5_000, initial: income.flourUsed },
        castInitial: 'trent',
      },
      checkpoint: {
        question: 'For a café order, Kiran Bakes records ₹14,400 in sales. The flour used costs ₹4,200 and the baking wages come to ₹3,600. The bakery also spends ₹900 on a flyer. What is the gross profit on the order?',
        answers: [
          { id: 'include-flyer', text: '₹5,700' },
          { id: 'direct-costs', text: '₹6,600' },
          { id: 'only-flour', text: '₹10,200' },
        ],
        reasons: [
          { id: 'all-costs', text: 'Every amount spent that day goes into cost of sales.' },
          { id: 'only-material', text: 'Only ingredients count as a cost of making the bread.' },
          { id: 'make-the-bread', text: 'The flour and the baking wages both go into making the bread sold.' },
        ],
        correct: { answer: 'direct-costs', reason: 'make-the-bread' },
        hint: 'Ask what went into producing the café’s bread. The flyer is a selling cost and belongs further down the income statement.',
      },
    },
    {
      id: 'operating-profit',
      label: 'Operating profit',
      title: 'What did running the bakery earn?',
      explanation: [
        'Gross profit has paid for making the bread sold. Kiran Bakes still has wages for people serving customers, marketing, utilities, recipe development and a share of the cost of the equipment and shop used this year. Take the rest of those running costs away from gross profit to reach operating profit.',
        'A baker mixing dough and a cashier at the counter can both be paid wages. Look at the job the money pays for. The baking job helps produce the bread. The counter job helps the whole shop trade. Kiran Bakes puts the first wage into cost of sales and the second into other operating costs. Both reduce operating profit, but only the baking wage reduces gross profit.',
        'The starting books show ₹3,60,000 of gross profit and ₹2,40,000 of other running costs, leaving ₹1,20,000 from operations. Try the Widget with just the shop staff bill higher. Return it to its starting amount and raise marketing instead. Can a change in each bill give the same operating profit? Now raise both and see if running the business can turn a positive gross profit into an operating loss.',
        'Use the Cast picker to find a company with positive gross profit and an operating loss. Trace the cost between those two lines. Compare it with a company that still has money left after those costs. Check which expenses each estimate counts, since many reports group costs differently from the bakery.',
      ],
      widget: {
        kind: 'profit-ladder',
        variant: 'operating',
        title: 'Running costs reduce operating profit',
        setup: 'Change the shop staff and marketing bills separately. Assume the bakery makes and sells the same bread throughout.',
        staff: { min: 50_000, max: 250_000, step: 5_000, initial: income.shopWages },
        marketing: { min: 0, max: 100_000, step: 5_000, initial: income.marketing },
        castInitial: 'swiggy',
      },
      checkpoint: {
        question: 'Kiran Bakes leaves gross profit at ₹3,60,000. It raises the shop staff bill to ₹1,25,000 and marketing to ₹45,000. The remaining running costs are ₹1,10,000. How much operating profit is left?',
        answers: [
          { id: 'staff-only', text: '₹2,35,000' },
          { id: 'all-running', text: '₹80,000' },
          { id: 'new-bills-only', text: '₹1,90,000' },
        ],
        reasons: [
          { id: 'include-both', text: 'The staff, marketing and remaining running costs all belong to operations.' },
          { id: 'staff-before-gross', text: 'The shop staff bill has already been taken out of gross profit.' },
          { id: 'fixed-does-not-count', text: 'Only the bills that changed this year enter operating profit.' },
        ],
        correct: { answer: 'all-running', reason: 'include-both' },
        hint: 'Start with gross profit and cross off each of the three running costs in the question once.',
      },
    },
    {
      id: 'net-profit',
      label: 'Net profit',
      title: 'What is left for the owners?',
      explanation: [
        'Two bakeries can make the same operating profit and leave their owners different amounts. The one that borrows more at the same interest rate has a bigger interest bill. Interest is the cost of using borrowed money. Paying back the amount borrowed reduces the loan owed. The income statement puts the interest bill below operating profit.',
        'Kiran Bakes starts at ₹1,20,000 of operating profit. Another ₹10,000 of income comes from the sale of its old van. Subtract ₹30,000 of total interest to get ₹1,00,000 of profit before tax. After the ₹20,000 tax charge, ₹80,000 remains as net profit. Read the lines in that order and find the point where interest first changes a subtotal.',
        'The loan control starts with ₹1,20,000 of bank debt at year-end. The ₹30,000 due within a year is part of that total. It uses the recorded interest to set a rate for this example. Try a zero bank loan and then a ₹3,60,000 bank loan. Lease interest still counts in both views. Tax stays at the same amount for the example so you can isolate interest. In real accounts the tax charge can change as profit changes. Net profit is an accounting result, so it also differs from the cash in the bank.',
        'Open Tata Steel in the Cast picker and trace each move between operating profit and reported net profit. Then use HDFC Bank to find interest much higher up the statement. The bank pays for funds such as customer deposits and earns interest by lending and investing those funds. Read its net interest income before looking for the costs and provisions further down.',
      ],
      widget: {
        kind: 'profit-ladder',
        variant: 'net',
        title: 'Bank interest changes net profit',
        setup: 'Model different amounts of bank debt at a fixed example rate of about 8.33%. Lease interest, other income and tax stay as recorded.',
        loan: { min: 0, max: 600_000, step: 30_000, initial: closingBankDebt },
        castInitial: 'tata-steel',
      },
      checkpoint: {
        question: 'A larger bank loan takes Kiran Bakes’ annual bank interest from ₹10,000 to ₹30,000. Keep all other amounts, including tax, fixed. What happens to gross, operating and net profit?',
        answers: [
          { id: 'all-fall', text: 'All three fall by ₹20,000.' },
          { id: 'operating-falls', text: 'Gross profit holds. Operating and net profit fall by ₹20,000.' },
          { id: 'net-falls', text: 'Gross and operating profit hold. Net profit falls by ₹20,000.' },
        ],
        reasons: [
          { id: 'cost-of-borrowing', text: 'The extra interest is a cost of borrowing below operating profit.' },
          { id: 'cost-of-making', text: 'The bank financed an oven, so its interest is part of making the bread.' },
          { id: 'cost-of-shop', text: 'The bank charges interest because the bakery has a shop to run.' },
        ],
        correct: { answer: 'net-falls', reason: 'cost-of-borrowing' },
        hint: 'Walk down the income statement from sales. Find the first subtotal that includes bank interest.',
      },
    },
    {
      id: 'one-off-profit',
      label: 'One-offs',
      title: 'Read what the adjustment leaves out',
      explanation: [
        'Kiran Bakes sold its old delivery van for ₹30,000. Its books still carried the van at ₹20,000. The sale brings in ₹30,000 of cash and removes a ₹20,000 asset. The ₹10,000 difference is a gain. It is included in the year’s profit below operating profit because the bakery’s usual business is selling bread.',
        'Set the van gain aside in the Widget. See how much of the reported net profit came from the sale, with tax and the other amounts held fixed. Then include it again and name the figure you would use for two different questions. What profit did the bakery report for the year? What would profit have been in this example without selling the van?',
        'Look for the same item in more than one year before calling it a one-off. A bakery might sell an old van only occasionally. Wages paid out in shares can come up year after year. Removing a repeating cost can make the adjusted figure look higher even though the business keeps bearing that cost.',
        'In the Cast picker, read what Swiggy calls its adjusted measure, and check which expenses it leaves out. Then choose Sun Pharmaceutical Industries. Its comparison uses net profit attributable to the owners of the parent company on both sides. When reading a reported and adjusted pair, first match the layer of profit, period and businesses covered. Next ask which amount changed, why it was excluded and how often that item occurs.',
      ],
      widget: {
        kind: 'profit-ladder',
        variant: 'one-off',
        title: 'A van sale adds a one-time gain',
        setup: 'Compare the recorded year with an example that leaves out the van gain. Hold the bakery’s operating profit, interest and tax fixed.',
        castInitial: 'swiggy',
      },
      checkpoint: {
        question: 'Kiran Bakes reports ₹80,000 of net profit after selling the van for ₹30,000. The van’s book amount was ₹20,000. What is net profit in the Widget after setting the sale aside with tax fixed?',
        answers: [
          { id: 'exclude-cash', text: '₹50,000' },
          { id: 'exclude-gain', text: '₹70,000' },
          { id: 'same-profit', text: '₹80,000' },
        ],
        reasons: [
          { id: 'all-proceeds', text: 'All the cash received for the van was counted as a gain in the income statement.' },
          { id: 'ordinary-sale', text: 'The sale sits below operating profit, so it cannot change net profit.' },
          { id: 'gain-only', text: 'The income statement counted only the amount received above the van’s book amount.' },
        ],
        correct: { answer: 'exclude-gain', reason: 'gain-only' },
        hint: 'Work out the gain separately from the cash received. Only one of those amounts entered net profit.',
      },
    },
  ],
  review: {
    title: 'Read the income statement in order',
    paragraphs: [
      'Find sales and subtract the cost of making what was sold to reach gross profit. Then subtract the other running costs to reach operating profit. Follow the remaining lines, including other income, interest and tax, to get to net profit.',
      'Try reading from the middle if a company’s report looks unfamiliar. Find the reported final profit, check who it belongs to and trace back to the line just above it. For HDFC Bank, look for interest earned, interest paid and net interest income in place of a gross profit line.',
      'When you see an adjusted figure, name the reported figure it starts from and any items that were removed. Ask which of those items might recur and whether the two figures cover the same part of the business. You can use the last Widget to revisit the profit view you reached.',
    ],
  },
} satisfies LessonDefinition;
