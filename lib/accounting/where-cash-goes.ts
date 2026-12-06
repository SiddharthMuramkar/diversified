import { kiranBakes, kiranBakesScenarios } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { cashFlow } = kiranBakes;
const shop = { min: 0, max: kiranBakesScenarios.secondShop.capitalSpending, step: 5_000, initial: 0 };

export const whereCashGoesLesson = {
  id: 'where-cash-goes',
  version: 2,
  ideas: [
    {
      id: 'spend-on-the-future',
      title: 'Pay for things the business will use for years',
      label: 'Reinvestment',
      explanation: [
        'Kiran Bakes paid ₹1,00,000 for an oven in 2025–26 and collected ₹30,000 by selling its old van. Both movements belong under investing in the cash flow statement. The oven helps make bread for years. Its purchase uses cash when the bill is paid, and its cost enters profit over the time it is used. Selling the van works the other way in cash. The buyer’s full payment goes into investing, while the gain on sale is the amount received above the van’s book value.',
        'Now imagine opening a second shop. Start from the recorded year’s ₹1,30,000 of closing cash and ₹80,000 of net profit. The new shop buys fittings for cash and uses them for the last three months of the year. We spread their cost evenly over five years and assume no resale value. Keep sales, all other costs and taxes at the recorded amounts so you can isolate the purchase.',
        'Before moving the Widget to ₹1,00,000 of fittings, predict the two changes. Subtract the whole payment from cash. For profit, work out a full year of depreciation and take a quarter of it. Compare the two results. Try ₹60,000 next and work backwards from the displayed depreciation to check the cost of the fittings.',
        'A business can also expand by buying another company. Trace the part of the purchase actually paid in cash. If the bakery paid half in cash and half in its own shares, only the cash payment would use cash. In a full set of statements, cash brought in with the acquired company can reduce the investing outflow shown for the deal. Look for words such as “net of cash acquired” on the line.',
        'In the Cast, compare Trent’s payment for long-lived assets with its net investing cash. Buying equipment and fitting out stores adds to the business’s ability to sell. Moving cash into a financial investment has a different purpose, even if both transactions sit under investing. Read the lines before using the whole investing total as a measure of what the business spent on its shops.',
      ],
      widget: {
        kind: 'cash-uses',
        variant: 'reinvest',
        title: 'A shop uses cash before its cost reaches profit',
        setup: 'Choose what Kiran Bakes pays for fittings in the second shop. The fittings go into use three months before year-end.',
        shop,
      },
      checkpoint: {
        question: 'Kiran Bakes buys a pastry business for ₹84,000. It pays ₹51,000 in cash and issues ₹33,000 in shares to the seller. The pastry business brings in no cash balance. What appears as cash used to buy the business?',
        answers: [
          { id: 'whole-price', text: '₹84,000 used in investing' },
          { id: 'cash-piece', text: '₹51,000 used in investing' },
          { id: 'shares-piece', text: '₹33,000 used in financing' },
        ],
        reasons: [
          { id: 'full-price-paid', text: 'Every part of the purchase price is a payment out of the bank account.' },
          { id: 'acquire-with-cash', text: 'The purchase is investing, and only its cash portion uses cash.' },
          { id: 'issue-means-payment', text: 'Issuing shares to the seller is the same as paying cash from a new share sale.' },
        ],
        correct: { answer: 'cash-piece', reason: 'acquire-with-cash' },
        hint: 'Picture what the seller receives. Which part changes the bakery’s bank balance?',
      },
      notes: [
        'The second shop is a what-if on the FY 2025–26 bakery books. The Widget assumes the purchase is wholly paid in cash and uses straight-line depreciation with five years of useful life, zero residual value and a full quarter in service. It holds the tax charge and tax paid fixed.',
        'Trent’s consolidated cash flow statement distinguishes purchase of property, plant and equipment and investment property from net investing cash. Both are on FY 2025–26 PDF page 215.',
      ],
    },
    {
      id: 'borrow-and-repay',
      title: 'Separate new borrowing from principal repayments',
      label: 'Borrowing',
      explanation: [
        'Kiran Bakes began the year with ₹90,000 of bank principal, the amount of the loan still owed. It received a new ₹60,000 loan and paid back ₹30,000 of principal. Work out both the net cash from those two transactions and the balance that remains owed to the bank. The loan proceeds belong under financing. The oven they helped pay for belongs under investing.',
        'Set new borrowing and principal repayment to the same amount. The two payments cancel in the cash flow statement, and the closing bank loan equals the opening loan. Try receiving ₹45,000 and repaying ₹60,000. Predict the effect of those two movements on cash and on bank principal. The Widget holds the lease, interest and all other booked amounts fixed so you can see the effect of principal alone.',
        'A repayment can include principal and interest in a single bank transfer. Split the transfer before doing the calculation. Paying principal gives back money previously borrowed. Paying interest settles the charge for using it. The bakery’s interest belongs in its financing cash flows and does not reduce the principal outstanding.',
        'Find the interest label before estimating cash left after paying lenders. Each of the six non-bank Cast companies shows interest paid under financing. HDFC Bank reports interest expense from running a bank in its income statement, and the Cast has no separate matching cash amount. Start from the report’s classification. When the operating cash total already includes the interest payment, it has already reduced the cash available.',
        'In the Cast, add Tata Steel’s long-term proceeds, its signed long-term repayments and its net short-term borrowing. Compare the result with the separate payments for lease principal and interest. Translating the cash change into a change in debt on the balance sheet also takes details such as new leases and currency movements. Those can move the amount owed without a current cash payment.',
      ],
      widget: {
        kind: 'cash-uses',
        variant: 'debt',
        title: 'Bank principal moves with borrowing and repayment',
        setup: 'Change what Kiran Bakes borrows and repays on its bank loan. The other cash flows, including interest, follow the recorded year.',
        borrowing: { min: 0, max: 120_000, step: 5_000, initial: cashFlow.newBankLoan },
        repayment: { min: 0, max: kiranBakes.balance.opening.bankLoan, step: 5_000, initial: cashFlow.bankPrincipalPaid },
      },
      checkpoint: {
        question: 'The bakery takes a new ₹37,000 bank loan and sends ₹25,000 to lenders, including ₹6,000 of interest. What is the net change in bank principal from these transactions?',
        answers: [
          { id: 'cash-after-interest', text: '₹12,000 more principal' },
          { id: 'sum-borrow-and-repay', text: '₹56,000 more principal' },
          { id: 'principal-net', text: '₹18,000 more principal' },
        ],
        reasons: [
          { id: 'all-payments-reduce-debt', text: 'Every rupee of cash paid to the lender reduces the principal.' },
          { id: 'repayment-minus-interest', text: 'The bakery repaid ₹19,000 of principal and the rest of the transfer was interest.' },
          { id: 'payments-add-debt', text: 'Both the new loan and the principal the bakery pays raise its outstanding balance.' },
        ],
        correct: { answer: 'principal-net', reason: 'repayment-minus-interest' },
        hint: 'Separate the interest from the transfer to find how much borrowed money the bakery returned.',
      },
      notes: [
        'The model starts with ₹90,000 of outstanding bank principal. Interest paid, lease principal and other movements follow the recorded year. Interest would depend on loan terms and timing in a full forecast.',
        'Tata Steel’s consolidated cash flow statement reports long-term borrowing proceeds and repayments, net short-term borrowing, lease principal payments and cash interest on FY 2025–26 PDF page 427. Its operating cash is on PDF page 426.',
      ],
    },
    {
      id: 'return-cash-to-owners',
      title: 'See who gets a dividend and who gets buyback cash',
      label: 'Owner payouts',
      explanation: [
        'Kiran Bakes paid ₹30,000 in dividends in its recorded year. A dividend is money paid to owners for each share they hold. Imagine the bakery has 120 identical shares just before the payout. Asha owns 30. Work out how much money each share gets and how much goes to Asha. Count her shares again after the dividend. She has the same number and the same fraction of the company.',
        'Compare a buyback for the same total cash. The bakery buys 30 shares at ₹1,000 each from other owners and retires them. Asha keeps her shares. Count how many shares are left and divide Asha’s unchanged share count by the new total. Use the Widget to check her cash and ownership percentage under both methods.',
        'Start from the company’s side and then switch to the owner’s side. The same ₹30,000 leaves the bakery and reduces total book equity by the same amount in either case. With a buyback, the departing sellers receive the money. An owner who keeps all their shares can own a larger percentage of a business with less cash. A higher percentage alone tells you nothing about how much the shares are worth.',
        'Try explaining the two outcomes to someone who owns one share. A dividend pays them for holding it. In the buyback they receive cash if they sell it, and they keep a larger fraction if they hold it. Use the Widget to check your explanation for Asha, who holds on to every share.',
        'In the Cast, find Hindustan Unilever’s dividends paid. They are a financing outflow. Then read the description of the shares Sun Pharma’s group acquired. The line covers shares held by outside owners of subsidiaries. Check whose shares were bought before treating a group cash payment as a buyback of the listed parent’s shares.',
      ],
      widget: {
        kind: 'cash-uses',
        variant: 'payout',
        title: 'Two ways to pay out the same company cash',
        setup: 'Use Kiran Bakes’ ₹30,000 payout as a dividend or a buyback. Asha starts with 30 of 120 identical shares and keeps them all.',
      },
      checkpoint: {
        question: 'The bakery has 160 shares. Sam keeps all 24 of his shares while the bakery buys back and retires 40 shares from other owners. What does Sam receive and what fraction does he now own?',
        answers: [
          { id: 'paid-by-holding', text: 'Cash and a 15% stake' },
          { id: 'same-stake', text: '₹0 and a 15% stake' },
          { id: 'larger-fraction', text: '₹0 and a 20% stake' },
        ],
        reasons: [
          { id: 'fewer-shares-after', text: 'The selling owners get the money, and Sam still has 24 shares out of the 120 left.' },
          { id: 'all-owners-paid', text: 'The buyback pays each owner for all the shares they own.' },
          { id: 'same-denominator', text: 'Sam’s share count is unchanged, so his fraction of the company stays the same.' },
        ],
        correct: { answer: 'larger-fraction', reason: 'fewer-shares-after' },
        hint: 'Check whether Sam sold a share. Then count the shares still outstanding after the bakery retires 40.',
      },
      notes: [
        'The illustrative share count and buyback price are teaching assumptions. The model replaces the recorded ₹30,000 dividend with a ₹30,000 buyback and holds other cash movements and results fixed. No transaction costs or owner taxes are modelled.',
        'Hindustan Unilever’s dividends paid are on FY 2025–26 PDF page 186. Sun Pharma reports purchases of non-controlling interests in subsidiaries on PDF page 246. The latter is distinct from repurchasing stock in the listed parent.',
      ],
    },
    {
      id: 'cash-left-after-reinvestment',
      title: 'Work out what the year leaves for owners',
      label: 'Cash left',
      explanation: [
        'Start with Kiran Bakes’ ₹1,50,000 from running the business. Subtract its ₹1,00,000 oven purchase and add ₹30,000 from selling the van. This uses net spending on long-lived operating assets. If the bakery paid cash to acquire another operating business, you would also account for that payment. In a Cast report, check the investing detail for purchases and sales of financial assets before taking the net total as reinvestment.',
        'Next add the ₹60,000 that came in from the bank and subtract ₹30,000 in bank principal repayments and ₹20,000 in lease principal repayments. Subtract the ₹30,000 of interest paid separately in financing. Work out how much the year’s activities leave before the owners get anything. Subtract the actual ₹30,000 dividend afterwards to reconcile the change in cash.',
        'Take the extra second-shop spend to ₹60,000. The year now leaves exactly enough cash to fund operations, investments and lender payments before the owners get a payout. Increase the spend to ₹1,00,000 and find the gap. Calculate what happens to the cash balance if the bakery still pays the original dividend. The opening cash balance can help cover a gap, but it comes from money the bakery already had.',
        'Use the Cast comparison to find a business with operating and investing outflows and a financing inflow. Swiggy raised cash in a share sale while its operations used cash. Next find a business with an operating inflow and a financing outflow. Hindustan Unilever returned cash in dividends. Trent invested in the business while Tata Steel made substantial repayments. Open the report pages and find one named line behind each pattern.',
        'Compare ONGC, Sun Pharma and HDFC Bank as well. The three cash flow groups reflect each business’s activity and the report’s classifications. These are snapshots of a year. A mature company can borrow to fund an expansion and a young company can generate cash. For payout capacity, follow cash from operations through operating reinvestment and cash payments to lenders. Keep new cash from selling shares separate from what existing owners could take out of the year’s business activity.',
      ],
      widget: {
        kind: 'cash-uses',
        variant: 'payout-capacity',
        title: 'Reinvestment shapes cash available to owners',
        setup: 'Start from Kiran Bakes’ recorded cash flows. Change extra spending on the second shop, with the oven purchase and van proceeds included.',
        shop,
      },
      checkpoint: {
        question: 'A different bakery year brings in ₹92,000 from operations. It spends ₹56,000 on equipment, receives ₹9,000 for old equipment, borrows ₹17,000, repays ₹22,000 in principal and pays ₹8,000 in financing interest. What cash does the year leave before any dividends or buybacks?',
        answers: [
          { id: 'miss-interest', text: '₹40,000' },
          { id: 'cash-after-lenders', text: '₹32,000' },
          { id: 'miss-sale', text: '₹23,000' },
        ],
        reasons: [
          { id: 'exclude-interest', text: 'Interest belongs to financing, so it has no effect on cash available to owners.' },
          { id: 'ignore-disposals', text: 'Only purchases count when finding how much long-lived operating assets used.' },
          { id: 'include-net-spending', text: 'Take net equipment spending from operating cash, then account for borrowing, principal repayments and the interest payment once.' },
        ],
        correct: { answer: 'cash-after-lenders', reason: 'include-net-spending' },
        hint: 'Give the equipment sale and the new loan positive signs. Which lender payments still have to come out of the operating total?',
      },
      notes: [
        'The bakery starts with ₹60,000 before owner payouts, on a net reinvestment basis. ₹1,50,000 − ₹1,00,000 + ₹30,000 + ₹60,000 − ₹30,000 − ₹20,000 − ₹30,000 = ₹60,000. The original ₹30,000 dividend leaves a ₹30,000 increase in cash. At ₹1,00,000 of extra spending, it leaves a ₹70,000 decrease and ₹30,000 of closing cash.',
        'A positive model result describes a period’s cash left under these assumptions. A company also weighs the cash balance, future commitments and payout restrictions when choosing whether to pay it out.',
        'The Cast comparison presents reported cash flow group totals. Use the bakery bridge to learn how to calculate payout capacity. Swiggy’s FY 2025–26 equity issue proceeds on PDF page 119 were ₹10,000 crore. Hindustan Unilever’s dividends paid on PDF page 186 were ₹10,124 crore.',
      ],
    },
  ],
  review: {
    title: 'Read cash in three groups, then follow the payments',
    paragraphs: [
      'A shop purchase uses cash on payment and enters profit over its useful life. Borrowing and repaying principal change both cash and the amount owed. Equal dividends and buybacks use equal company cash, but the route to each owner differs. Start with the report’s three groups and then read the lines under each group.',
      'Try one last year for the bakery. Operations bring in ₹1,12,000. The bakery spends ₹74,000 on equipment, collects ₹16,000 for old equipment, raises ₹28,000 in new bank debt and repays ₹34,000 of bank and lease principal. Interest paid is ₹12,000 under financing. Work out how much is left for owners and how much the cash balance changes after a ₹20,000 dividend.',
      'Check your working. Net reinvestment uses ₹58,000. Debt principal flows use another ₹6,000. Subtract the ₹12,000 interest payment once and the year leaves ₹36,000 for owners. The ₹20,000 dividend leaves a ₹16,000 increase in cash. If the interest had already been inside the operating total, you would use that total and skip a separate interest deduction.',
      'Pick one company from the comparison and read its financing section. Find one receipt or payment and name who paid whom. Ask whether a company with the same financing total could have reached it with different transactions. The detail is how you tell new funding, debt repayment and owner payouts apart.',
    ],
  },
} satisfies LessonDefinition;
