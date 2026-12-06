import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

export const profitAndCashLesson = {
  id: 'profit-and-cash',
  version: 1,
  ideas: [
    {
      id: 'cash-balance-change',
      title: 'Follow cash from the first day to the last',
      label: 'Cash balance',
      explanation: [
        'Kiran Bakes has ₹1,00,000 in cash at the start of 2025–26 and ₹1,30,000 at the end. The two balance sheets give you the amounts at those dates. The cash flow statement explains the ₹30,000 difference. The income statement answers a different question. It shows that the bakery earned ₹80,000 of net profit over the same year.',
        'Before opening the cash flow statement, sort three bakery transactions on paper. The shop collects money for bread, pays for a new oven and receives cash from a loan. Put each transaction in the group where you would look for it. The bread receipts belong with operating activities, the oven payment belongs with investing activities and the loan belongs with financing activities.',
        'Use the Widget to read the three group totals. The bakery kept ₹1,50,000 from running the business after collecting from customers and making operating payments. It spent ₹1,00,000 on the oven and received ₹30,000 for the old van. Together those investing activities used ₹70,000. Borrowing brought in ₹60,000. Loan and lease repayments, interest paid and dividends together took out ₹1,10,000, so financing used ₹50,000.',
        'Start with opening cash and write down the balance after each group. Check your working against the Widget. An intermediate balance of ₹2,50,000 after adding operating cash helps reconcile the statement. It is a running total in the calculation. The receipts and payments in all three groups happened throughout the year.',
        'Pick Financing in the Widget and find the amount that came in from the loan. Then account for the payments that leave a net outflow. Switch back to the full statement and add just the three group movements. Is their sum the amount in the bank at the end or the amount by which it changed? Explain your answer using both opening and closing cash.',
        'In the Cast, trace the cash Hindustan Unilever reports from the first day to the last. The business generated ₹10,999 crore from operations, yet its cash fell over the year. Find the two groups that used cash and the separate movement from businesses joining or leaving the group. Add all the movements to opening cash and check where the balance ends.',
      ],
      widget: {
        kind: 'cash-bridge',
        variant: 'cash-change',
        title: 'Three groups explain the change in cash',
        setup: 'Trace what Kiran Bakes kept from running the shop, used for investments and received or paid through financing.',
      },
      checkpoint: {
        question: 'In another year the bakery starts with ₹72,000. Operating activities bring in ₹48,000, investing uses ₹39,000 and financing uses ₹13,000. How much cash does the bakery end with?',
        answers: [
          { id: 'add-outflows', text: '₹1,72,000' },
          { id: 'closing-cash', text: '₹68,000' },
          { id: 'net-change', text: '−₹4,000' },
        ],
        reasons: [
          { id: 'sum-with-signs', text: 'Add the operating inflow and take away the two outflows from opening cash.' },
          { id: 'add-everything', text: 'All three activity totals add to the amount the business had at the start.' },
          { id: 'flows-only', text: 'The group totals already include the opening balance, so their sum is closing cash.' },
        ],
        correct: { answer: 'closing-cash', reason: 'sum-with-signs' },
        hint: 'Work out the change across the three groups first. Then apply that change to the money the bakery started with.',
      },
      notes: [
        'Kiran Bakes classifies its interest payments as financing cash flow. The running balance after adding any activity group is a reconciliation subtotal and represents no particular day.',
        'Hindustan Unilever reports FY 2025–26 consolidated opening cash of ₹6,070 crore, operating cash of ₹10,999 crore, investing cash of −₹3,684 crore, financing cash of −₹10,810 crore and closing cash of ₹2,583 crore on PDF page 186. Other cash movements add ₹8 crore, combining ₹13 crore acquired in a business combination and ₹5 crore transferred with the ice cream demerger.',
      ],
    },
    {
      id: 'add-back-noncash-costs',
      title: 'Turn the year’s profit into cash from operations',
      label: 'Noncash costs',
      explanation: [
        'Buying Kiran Bakes’ ₹1,00,000 oven took cash when the bakery paid for it. Depreciation spreads the oven’s cost over the time the bakery uses it. The yearly charge lowers profit without another oven payment. When you reconcile profit to operating cash, add the charge back. It cancels a deduction inside profit.',
        'The bridge starts with ₹80,000 of net profit. The books have ₹60,000 of depreciation across ovens, shop fittings and the leased shop. The ovens account for ₹35,000 of that amount. Before raising the oven charge to ₹55,000 in the Widget, write down what you expect to see. With tax and payments held fixed, profit falls by ₹20,000 and the add-back grows by ₹20,000. Check that both changes cancel when you reach operating cash.',
        'Follow the bridge from the start. Add the bakery’s ₹10,000 of wages paid in shares as well as depreciation. The shares were part of the head baker’s pay and reduced profit. The bakery issued shares for that slice of pay, so cash did not leave for it. Check which other expenses in the bridge actually involved paying cash.',
        'The old van’s ₹10,000 gain increased profit. Remove the gain from this operating bridge because the ₹30,000 the buyer paid appears under investing. The bakery also adds back its ₹30,000 interest expense here because it records the interest payment under financing. In both cases extend your reading to the other group to find the cash amount. Adding back the interest expense here and subtracting the payment in financing puts it in the right group once.',
        'Before the end of the bridge, look for changes in customer bills, stock and the amounts still owed for suppliers, wages and tax. They bridge the difference between the dates the bakery records sales and costs and the dates it collects or pays cash. Use the rows to explain how the starting ₹80,000 becomes ₹1,50,000 from running the bakery. Then try a lower depreciation charge and check that the ending operating cash holds.',
        'Compare Swiggy and Tata Steel in the Cast. Swiggy reported a loss of ₹4,154 crore and used ₹2,898 crore in operating cash. Tata Steel reported ₹10,886 crore of profit and generated ₹35,064 crore in operating cash. Find depreciation and amortisation, which includes the cost spread over years for certain nonphysical assets, then look for the rest of the bridge. Adding back that charge explains part of the gap in each case.',
      ],
      widget: {
        kind: 'cash-bridge',
        variant: 'noncash-costs',
        title: 'Depreciation changes profit and leaves cash fixed',
        setup: 'Change the ovens’ yearly depreciation with other depreciation, payments and tax held fixed. Follow the full bridge from net profit to operating cash.',
        depreciation: { min: 0, max: 70_000, step: 5_000, initial: kiranBakes.income.ovenDepreciation },
      },
      checkpoint: {
        question: 'A different year shows ₹64,000 of net profit before revising the depreciation estimate. The only change is ₹12,000 of extra depreciation. Tax is held fixed. What happens to net profit and operating cash?',
        answers: [
          { id: 'both-fall', text: 'Net profit becomes ₹52,000 and operating cash falls by ₹12,000.' },
          { id: 'profit-falls', text: 'Net profit becomes ₹52,000 and operating cash stays the same.' },
          { id: 'cash-rises', text: 'Net profit stays at ₹64,000 and operating cash rises by ₹12,000.' },
        ],
        reasons: [
          { id: 'lower-profit-cancelled', text: 'The extra charge lowers profit and the larger add-back cancels that deduction in the cash bridge.' },
          { id: 'annual-oven-bill', text: 'Each increase in depreciation requires another payment for the equipment.' },
          { id: 'add-back-receipt', text: 'An add-back counts as new cash the bakery collects.' },
        ],
        correct: { answer: 'profit-falls', reason: 'lower-profit-cancelled' },
        hint: 'Write the extra expense once in net profit and once as an add-back. Ask whether the oven seller receives any more cash.',
      },
      notes: [
        'The bakery’s starting bridge in rupees is 80,000 + 60,000 depreciation + 10,000 pay in shares − 10,000 sale gain + 30,000 interest expense − 30,000 growth in receivables − 10,000 growth in stock + 10,000 growth in supplier payables + 5,000 unpaid wages + 5,000 unpaid tax = 150,000 operating cash.',
        'The Widget changes only the ovens’ ₹35,000 depreciation in the starting books. This moves expense and the add-back by equal, opposing amounts. Other depreciation, the tax charge, cash taxes and the oven payment stay fixed. Actual changes to tax paid could affect cash.',
        'Swiggy’s reported net loss is on PDF page 118, and operating cash and share-based pay on page 119. Tata Steel’s reported profit is on page 422 and operating cash on page 426. Depreciation and amortisation is a component of reconciliation, with other adjustments needed to explain the full differences.',
      ],
    },
    {
      id: 'cash-in-bills-and-stock',
      title: 'Find cash still tied up in bills and flour',
      label: 'Bills and stock',
      explanation: [
        'Kiran Bakes’ cafés owe ₹20,000 at the start of the year and ₹50,000 at the end. That is ₹30,000 more in bills waiting to be collected. Follow the bakery’s ₹6,00,000 of year sales. Customer receipts for the year were ₹5,70,000, since sales outran collections by the amount added to unpaid bills. You need the change in bills across the year to reconcile sales to cash receipts.',
        'The Widget estimates closing café bills from how long customers take to pay. For this experiment, assume credit sales are spread evenly at ₹1,000 a day. Fifty days of sales waiting to be collected gives the balance in the books, ₹50,000. Before moving the control, predict how much more customers will owe at 70 days. The same bread went out, so sales and profit hold. Check how much less cash came in from customers.',
        'Flour gives you a second way cash can be tied up. The bakery started with ₹30,000 of flour and ended with ₹40,000. It used ₹1,20,000 of flour in the bread it sold and acquired ₹1,30,000 during the year. The extra ₹10,000 stayed on the shelf. The flour expense tracks what went into the bread sold, and the cash bridge accounts for the change in flour still held. In this experiment the bakery pays for any extra flour it buys.',
        'Bring the café payment time back to its starting point and raise closing stock from ₹40,000 to ₹55,000. Before checking, write down the extra stock purchased and the effect on operating cash. Then return stock to ₹40,000 and move café payment time alone. Try to produce the same cash effect. You can reach it with different amounts of cash tied up in flour and unpaid bills.',
        'Set closing stock equal to opening stock and set the café days so closing bills equal opening bills. Explain why the two cash adjustments are zero in this scenario even though the bakery still has flour and some café invoices remain unpaid. The bridge adjusts for changes during the year. On the balance sheet you read the full closing amounts.',
        'In the Cast, read Trent’s stock at both dates. It grew from ₹2,045 crore to ₹2,289 crore. Then look at the cash flow statement’s stock adjustment. It shows about ₹243 crore used, which moves in the direction the bakery exercise predicts. The reported cash adjustment gives you the amount used in Trent’s reconciliation. A change between two reported balance-sheet amounts can differ from the cash flow adjustment.',
      ],
      widget: {
        kind: 'cash-bridge',
        variant: 'cash-tied-up',
        title: 'Unpaid bills and extra stock tie up cash',
        setup: 'Set how long cafés take to pay and how much flour ends the year on the shelf. Keep sales and the flour used in bread sold fixed.',
        customerDays: { min: 0, max: 100, step: 5, initial: 50 },
        inventory: { min: 0, max: 80_000, step: 5_000, initial: kiranBakes.balance.closing.inventory },
      },
      checkpoint: {
        question: 'Against the bakery’s original plan, cafés end the year owing ₹9,000 more and paid-for flour stock is ₹6,000 higher. Sales, flour used in bread sold and all other items are unchanged. How does operating cash compare with the original plan?',
        answers: [
          { id: 'stock-offsets-bills', text: '₹3,000 lower' },
          { id: 'both-free-cash', text: '₹15,000 higher' },
          { id: 'both-use-cash', text: '₹15,000 lower' },
        ],
        reasons: [
          { id: 'assets-add-cash', text: 'The bakery can spend both assets as soon as they reach the balance sheet.' },
          { id: 'two-uses-of-cash', text: 'The bakery has collected less from cafés and paid for more flour to keep on hand.' },
          { id: 'stock-is-income', text: 'Extra flour increases cash and partly offsets the delay in café collections.' },
        ],
        correct: { answer: 'both-use-cash', reason: 'two-uses-of-cash' },
        hint: 'Picture the bakery’s bank account. Think about what came in from the cafés and what went out for the flour.',
      },
      notes: [
        'Payment days are an illustrative estimate based on ₹3,64,000 of annual café credit sales spread evenly over a 52-week year. This assumes part of the bakery’s frozen ₹6,00,000 of sales is on credit. Changes to closing receivables and inventory adjust operating cash one for one, with opening balances and all other cash items fixed.',
        'Trent reports stock at both dates on PDF page 213. Its FY 2025–26 cash flow statement on PDF page 215 uses a ₹243.21 crore inventory adjustment. The rounded year-end stock figures are balance sheet snapshots.',
      ],
    },
    {
      id: 'supplier-credit-and-growth',
      title: 'See what faster growth asks of cash',
      label: 'Supplier credit',
      explanation: [
        'On the other side of the counter, Kiran Bakes can take flour today and pay the mill later. Until it pays, the mill’s invoice is a supplier bill the bakery owes, called a trade payable. Setting a later payment date leaves cash in the bakery’s account longer. When the bill comes due the bakery still has to pay it.',
        'Read the bakery’s recorded year. It bought ₹1,30,000 of flour and owed suppliers ₹30,000 at the start and ₹40,000 at the end. Because the unpaid balance increased by ₹10,000, it actually paid suppliers ₹1,20,000. Check the sign by imagining what the bakery would have paid with the same purchases and an unchanged unpaid balance.',
        'In the Widget, keep sales growth at its starting point and move the supplier payment days up. Check what happens to the bakery’s cash from running the business, what it owes and what it earned. Return the control to the starting days and then shorten the payment time. Explain both results using where the cash is now and the fact that it remains owed.',
        'Now hold supplier days at 112 and try 50% sales growth. For each additional ₹100 of sales, the bakery earns ₹5 of net profit in this example. The bakery supplies the same share on credit and stocks more flour for larger orders, so both unpaid café bills and stock expand with sales. Predict which movement uses the most cash before looking at the bridge. Then check why operating cash drops below its starting amount even as net profit rises to ₹95,000.',
        'Keep growth at 50% and stretch supplier payments to 130 days. Find the extra amount still owed to suppliers compared with 112 days and trace the change in operating cash. Does it recover to the starting ₹1,50,000? Now return to 112 days and name another way to free cash. The bakery could collect from cafés sooner or hold less stock. A payment delay helps only for as long as the supplier agrees to wait.',
        'Read Trent’s reported figures in the Cast. Its ₹311 crore adjustment for trade payables and other current liabilities adds to operating cash. Its stock adjustment and the line that groups customer bills with other current assets both take cash away. Those grouped lines cover more than supplier credit and customer bills alone. Look at the total operating cash to see the result once the other movements are counted.',
      ],
      widget: {
        kind: 'cash-bridge',
        variant: 'funding-growth',
        title: 'Growth can raise profit and use cash',
        setup: 'Change sales growth and the days Kiran Bakes takes to pay suppliers. Follow profit, customer bills, stock and supplier bills into operating cash.',
        growth: { min: 0, max: 100, step: 5, initial: 0 },
        supplierDays: { min: 0, max: 180, step: 1, initial: 112 },
      },
      checkpoint: {
        question: 'Growth adds ₹21,000 of net profit. Compared with the original plan, the bakery ends the year with ₹16,000 more in café bills, ₹14,000 more in stock and ₹5,000 more in unpaid supplier bills. All other cash adjustments hold. How does operating cash compare with the original plan?',
        answers: [
          { id: 'lower-by-four', text: '₹4,000 lower' },
          { id: 'higher-by-five', text: '₹5,000 higher' },
          { id: 'lower-by-fourteen', text: '₹14,000 lower' },
        ],
        reasons: [
          { id: 'supplier-bills-use-cash', text: 'More unpaid supplier bills use cash in the same way as growing customer bills.' },
          { id: 'supplier-offset', text: 'Extra café bills and stock take more cash than the added profit and later supplier payments provide.' },
          { id: 'ignore-stock', text: 'Stock is an asset, so acquiring extra flour has no bearing on the cash comparison.' },
        ],
        correct: { answer: 'lower-by-four', reason: 'supplier-offset' },
        hint: 'Start with the extra profit. Deduct the amounts tied up in customer bills and stock, then account for the supplier bills the bakery has yet to pay.',
      },
      notes: [
        'The model adds 5% of incremental sales to net profit. Credit mix and café days are fixed, and flour used and closing stock scale with sales. Annual flour purchases equal flour used plus the increase in stock. The model multiplies purchases by payment days and divides by the 364 days in a 52-week year, rounding closing payables to whole rupees. Other adjustments stay fixed. Later payment leaves a larger liability at the cutoff and increases current-period operating cash relative to earlier payment.',
        'Trent’s opening and closing trade payables appear on PDF page 213. Its FY 2025–26 consolidated cash flow statement on page 215 gives −₹243.21 crore for inventories, −₹196.15 crore for trade receivables and other current assets, and +₹310.68 crore for trade payables and other current liabilities. These are reported cash adjustments, with no inference about how a change in supplier payment terms affected Trent.',
      ],
    },
  ],
  review: {
    title: 'Reconcile profit and cash before drawing conclusions',
    paragraphs: [
      'Start with the cash flow statement. Opening cash, plus the cash from running the business, investing and financing, brings you to closing cash once any other reported cash movements are counted. A business can add to its cash balance by borrowing or issuing shares while its operations use cash.',
      'Try a fresh bakery example. Net profit is ₹58,000 after ₹24,000 of depreciation. Customer bills rise by ₹11,000, stock rises by ₹8,000 and supplier bills rise by ₹6,000. Assume there are no other cash adjustments. Give each adjustment a sign and work out operating cash. Next find closing cash if the bakery starts with ₹35,000, uses ₹30,000 for investing and uses ₹12,000 for financing.',
      'Check your work. Add ₹24,000 of depreciation to profit. Take away the ₹11,000 increase in customer bills and the ₹8,000 increase in stock. Add the ₹6,000 in extra supplier bills. That leaves ₹69,000 of cash from running the bakery. Cash rises by ₹27,000 after investing and financing, so it closes at ₹62,000.',
      'Pick a Cast company and write down reported net profit and cash from operations for the same year. Find one adjustment in the cash flow statement. Name what it changes, and say whether it explains all of the difference or only part. To explain the change in the company’s cash balance, follow its investing and financing movements too.',
    ],
  },
} satisfies LessonDefinition;
