import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

export const companyLiabilities: LessonDefinition = {
  id: 'what-a-company-owes',
  version: 1,
  ideas: [
    {
      id: 'liability-sorter',
      title: 'Separate everyday dues from borrowings',
      label: 'Everyday dues',
      explanation: [
        'A liability is something a company owes. Kiran Bakes owes its flour supplier because it took delivery and agreed to pay later. It owes wages for work people have already done and taxes the business has incurred. These everyday dues arise as the bakery buys supplies, employs people and sells bread.',
        'The bank loan came from a separate decision to raise money. The shop lease lets the bakery use a space in exchange for a series of promised payments. Both belong in the borrowing total we use in this Lesson. The report may show borrowings and lease liabilities on separate lines, so look for both.',
        'At 31 March, Kiran Bakes has ₹40,000 in unpaid supplier bills, ₹5,000 in wages due and ₹5,000 in tax due. Read each line in the Widget. For each amount, explain how it arose before sorting it. Keep an eye on which choices change the amount you have collected under borrowings. After sorting, add both groups and see how they reach the ₹2,70,000 the bakery owes.',
        'Two questions help you read a balance sheet. How did the obligation arise? When does it fall due? A supplier’s bill and the next loan instalment may both be due soon. The first came from buying ingredients. The second comes from financing. Putting them in different groups helps you work out how much the business has borrowed.',
        'Now look at HDFC Bank. A customer’s deposit is money the bank is obliged to return under the account terms. Deposits also fund the bank’s business of lending and investing. Find the deposits line and the bank’s separately reported borrowings. Then switch to Tata Steel and find the lines for trade payables, borrowings and leases.',
      ],
      widget: {
        kind: 'company-liabilities',
        variant: 'sort',
        title: 'Find the bakery’s total borrowings',
        setup: 'Sort the obligations in Kiran Bakes’ 31 March 2026 books by what gave rise to them.',
        castInitial: 'hdfc-bank',
      },
      checkpoint: {
        question: 'On another date Kiran Bakes has ₹24,000 in unpaid flour bills, ₹6,000 in wages due, a ₹90,000 bank loan and ₹45,000 in lease liabilities. How much belongs in the borrowing total used in this Lesson?',
        answers: [
          { id: 'loan-alone', text: '₹90,000' },
          { id: 'loan-and-lease', text: '₹1,35,000' },
          { id: 'all-dues', text: '₹1,65,000' },
        ],
        reasons: [
          { id: 'longest-first', text: 'The loan is the largest line, so it gives the borrowing total.' },
          { id: 'every-obligation', text: 'Each amount is money the bakery has promised to pay.' },
          { id: 'financing', text: 'Add the loan and lease commitments. The flour and wages came from running the shop.' },
        ],
        correct: { answer: 'loan-and-lease', reason: 'financing' },
        hint: 'Ask which amounts arose from obtaining financing or using a leased asset. Read each line’s origin separately from its payment date.',
      },
      notes: [
        'For the borrowing total in this Lesson include current and later principal on loans and leases, and bonds where applicable. The everyday balances shown for Kiran Bakes come from trade payables, wages due and tax due.',
        'HDFC Bank’s consolidated FY 2025–26 balance sheet presents deposits separately from borrowings. Deposits are a funding liability in banking. The simplified “other liabilities” line is broader than trade payables and can include different kinds of obligations.',
      ],
    },
    {
      id: 'debt-maturity',
      title: 'Read what comes due and when',
      label: 'Payment dates',
      explanation: [
        'A bank loan sets out when the borrower will repay the amount lent and how it will pay interest. A bond is another way to borrow. The company borrows from investors and signs up to the bond’s payment terms. A lease spells out what a business will pay for the right to use a shop, warehouse or other asset. The payment dates in each agreement tell the business when it needs the money.',
        'The amount still owed on a loan is called outstanding principal. Interest is the charge for using borrowed money. A payment can contain both, so check the heading before adding a payment schedule to a balance-sheet number. The bakery’s Widget follows only principal, and the lease has its own schedule.',
        'Start with the three-year bank schedule. Read the first year and the last year. Then try a two-year bank loan and a six-year bank loan. The changed schedule shares the same bank principal equally across the new term and keeps the lease schedule fixed. Compare the amount the bakery has to arrange in the first year of each scenario.',
        'A maturity is a date an amount falls due. The bakery’s ₹1,20,000 of bank principal includes ₹30,000 due in the first year. The ₹1,00,000 of lease principal includes another ₹20,000 due that year. Looking beyond the first year helps you notice years with several payments bunched together. A longer repayment term can ease the immediate principal bill and keeps some of the debt outstanding longer.',
        'Switch to Tata Steel. On its 31 March 2026 consolidated balance sheet, borrowings are reported separately from lease liabilities. The notes list principal on borrowings that falls due in each of the next few years. Compare the nearest year with the years after it, then check which obligations the report counts separately.',
      ],
      widget: {
        kind: 'company-liabilities',
        variant: 'maturity',
        title: 'A longer loan moves principal into later years',
        setup: 'Start with Kiran Bakes’ bank and lease principal schedule at 31 March 2026. Try changing the bank loan term.',
        castInitial: 'tata-steel',
        term: { min: 2, max: 6, step: 1, initial: 3 },
      },
      checkpoint: {
        question: 'Suppose ₹96,000 of bank principal is due over two years in equal parts. The lender agrees to spread that same principal over four years, again in equal parts. Lease principal of ₹18,000 is still due in the first year. What is the new combined first-year principal?',
        answers: [
          { id: 'loan-only', text: '₹24,000' },
          { id: 'old-total', text: '₹66,000' },
          { id: 'new-total', text: '₹42,000' },
        ],
        reasons: [
          { id: 'loan-only', text: 'Changing the bank term changes every first-year payment to a bank repayment.' },
          { id: 'fixed-lease', text: 'Divide the bank principal by four and add the lease principal due in the first year.' },
          { id: 'unchanged', text: 'The same total bank principal means the first-year instalment stays the same.' },
        ],
        correct: { answer: 'new-total', reason: 'fixed-lease' },
        hint: 'Work out the new first-year bank instalment on its own. Then look at what the shop lease still requires that same year.',
      },
      notes: [
        'The three-year Widget setting shows the uneven booked bank maturities. Alternative terms split the same bank principal evenly and preserve every lease instalment. No future interest rate or future interest payment is assumed.',
        'Tata Steel’s consolidated borrowings maturities on PDF page 488 exclude leases. Its reported current and non-current carrying amounts for lease liabilities appear separately on PDF page 421. An accounting adjustment reconciles the borrowings maturity total to the carrying amount.',
      ],
    },
    {
      id: 'equity-history',
      title: 'Build owners’ equity one year at a time',
      label: 'Equity history',
      explanation: [
        'Owners’ equity is the amount left on the balance sheet after deducting liabilities from assets. You can also follow it through time. Start with last year’s equity. Add what owners put into the business or what the company receives in exchange for new shares. Add the year’s profit or subtract its loss. Finally, subtract what the company pays out to owners.',
        'Kiran Bakes began 2025–26 with ₹1,70,000 of equity. It earned ₹80,000 of net profit and paid owners ₹30,000 in dividends, leaving ₹50,000 of that year’s profit in the business. It also issued ₹10,000 of shares as part of the head baker’s pay. Those shares added to contributed capital. The pay was a cost and is already reflected in net profit. The year ends with ₹2,30,000 of equity.',
        'Use the Widget to follow those amounts from the opening equity to the closing equity. Keep net profit at ₹80,000. Try a payout of zero and then a payout of ₹80,000. Read the amount of that year’s profit the bakery keeps in each case. The starting equity and the shares issued are the same in all three scenarios.',
        'Switch to 2026–27. That second year starts from wherever you left the previous year. Try a loss and a payout of zero. Then go back and change the previous year’s payout. Check which opening balance moved when you return to the second year.',
        'Hindustan Unilever paid ₹10,124 crore in dividends in FY 2025–26. Follow that cash distribution in the Cast. Then look at Swiggy, which raised ₹10,000 crore by issuing shares while reporting a ₹4,154 crore net loss. An issue of new shares can add to equity in the same year that a loss takes away from it. Other entries can move reported equity too, so use the statement of changes in equity for a full reconciliation.',
      ],
      widget: {
        kind: 'company-liabilities',
        variant: 'history',
        title: 'Track what each year leaves in equity',
        setup: 'Start with the bakery’s 2025–26 books. Change net profit and payouts, then see what carries into a second year.',
        castInitial: 'hindustan-unilever',
        profit: { min: -100_000, max: 150_000, step: 5_000, initial: kiranBakes.income.netProfit },
        payout: { min: 0, max: 80_000, step: 5_000, initial: kiranBakes.cashFlow.dividendsPaid },
      },
      checkpoint: {
        question: 'At the start of a different year the bakery has ₹1,10,000 in equity. The owners contribute ₹20,000, the bakery earns ₹35,000, and it pays out ₹15,000 in dividends. Where does equity end the year?',
        answers: [
          { id: 'retained-twice', text: '₹1,35,000' },
          { id: 'closing-equity', text: '₹1,50,000' },
          { id: 'before-payout', text: '₹1,65,000' },
        ],
        reasons: [
          { id: 'all-cash', text: 'Cash paid to owners still belongs to the bakery’s closing equity.' },
          { id: 'subtract-twice', text: 'Deduct dividends to find the profit kept, then take the dividends off equity as well.' },
          { id: 'retained-once', text: 'Add the contribution and the profit the bakery kept after the payout to opening equity.' },
        ],
        correct: { answer: 'closing-equity', reason: 'retained-once' },
        hint: 'Work out how much of the ₹35,000 profit the bakery keeps. Add that amount and the owners’ new contribution to the opening figure.',
      },
      notes: [
        'Net profit less payouts is the addition to retained profit in the bakery model. When a learner says profit kept, avoid subtracting the payout a second time. Net losses lower equity even with zero payout.',
        'The bakery’s ₹10,000 share issue in 2025–26 was compensation, with no cash raised. The 2026–27 starting assumptions repeat the initial profit and payout figures with no further share issue.',
        'Hindustan Unilever’s ₹10,124 crore is dividends paid from the cash flow statement, PDF page 186. Swiggy closes with ₹18,314 crore of consolidated equity, up from ₹10,220 crore, PDF page 117. Its loss and cash from issuing shares appear on PDF pages 118 and 119. The full statement of changes in equity reconciles additional movements.',
      ],
    },
    {
      id: 'book-vs-market',
      title: 'Read recorded equity and market value separately',
      label: 'Book and market',
      explanation: [
        'The equity recorded in a balance sheet is called book equity. It is the amount left when the company’s recorded liabilities are subtracted from its recorded assets. A buyer will also consider what the business could earn in the future, the risks it faces and what its assets could sell for today. Those expectations can shift before the next balance sheet is drawn up.',
        'Start with the bakery’s ₹2,30,000 of book equity and leave its liabilities fixed. Use the Widget to apply a loss that reduces the recorded value of its assets. Find the loss that makes book equity exactly zero. Then add another ₹5,000 of loss. At the point equity turns negative, check which side is larger, recorded assets or recorded liabilities.',
        'Losses can accumulate in different years. A large write-down can also reduce equity in a single year. Payouts and purchases of the company’s own shares can reduce it too, since they transfer resources out of the business. Negative book equity tells you the balance-sheet arithmetic. Understanding whether payments can be made on time also takes information about cash and when bills and debts fall due.',
        'For a listed company, market capitalisation takes the share price on a particular date and multiplies it by the total number of shares. It measures the market value of the listed company’s equity at that price. The price someone agrees to pay to buy the entire business would come from a separate deal. Kiran Bakes has no quoted share price, so the market comparison begins with the Cast.',
        'Compare Swiggy’s recorded equity with its market capitalisation on 31 March 2026. Then compare Hindustan Unilever and Tata Steel. Read the size of the two amounts for each company before interpreting the gap. The Cast’s consolidated book equity can include other investors’ stakes in subsidiaries. Its market capitalisation covers the shares of the listed parent company.',
        'Pick one gap and explain it in one sentence using the two definitions. Then name one thing you would need to learn about the business to understand the gap. For example, the books can show recorded equipment and past profits. A buyer also needs to think about whether customers will keep coming back.',
      ],
      widget: {
        kind: 'company-liabilities',
        variant: 'market',
        title: 'A loss can push book equity below zero',
        setup: 'Apply a loss to Kiran Bakes’ recorded assets with liabilities held fixed. Compare the Cast’s book equity and year-end market values.',
        castInitial: 'swiggy',
        loss: { min: 0, max: 300_000, step: 5_000, initial: 0 },
      },
      checkpoint: {
        question: 'Suppose a loss leaves the bakery with ₹1,75,000 in recorded assets and ₹2,00,000 in liabilities. A buyer offers ₹60,000 for all the owners’ shares. What is the bakery’s book equity after the loss?',
        answers: [
          { id: 'offer', text: '₹60,000' },
          { id: 'negative-equity', text: '−₹25,000' },
          { id: 'zero-floor', text: '₹0' },
        ],
        reasons: [
          { id: 'price-update', text: 'The buyer’s offer sets the amount of equity recorded.' },
          { id: 'floor', text: 'Book equity stops at zero when liabilities overtake assets.' },
          { id: 'recorded-remainder', text: 'The recorded liabilities exceed the recorded assets by ₹25,000. The offer is a separate amount.' },
        ],
        correct: { answer: 'negative-equity', reason: 'recorded-remainder' },
        hint: 'Use the amounts on the balance sheet to work out what remains after liabilities. Let the direction of the difference tell you its sign.',
      },
      notes: [
        'The market Widget is a loss scenario applied to recorded assets. It holds liabilities fixed and shows no bakery share price or market cap. Book equity of zero occurs when losses reduce assets to the level of recorded liabilities.',
        'A negative book figure means recorded liabilities exceed recorded assets. Market capitalisation concerns the listed parent shares and can be positive when consolidated book equity is negative. No buy or sell conclusion follows from the gap.',
        'Cast market values are frozen around the FY 2025–26 year end. When comparing with consolidated book equity, identify the scope difference where the group includes other investors’ stakes in controlled subsidiaries.',
      ],
    },
  ],
  review: {
    title: 'Read what is owed and what is left',
    paragraphs: [
      'Start with the date of the balance sheet. Separate supplier bills, unpaid wages and taxes from the loans, bonds and leases the company has agreed to repay. Banks rely on customer deposits to fund their business and show them as a distinct liability.',
      'Add the parts of borrowings due soon and later, then look at the payment dates. Use a maturity schedule when you want to know which year needs the most principal. Find out separately what interest will be due if you need the full payment.',
      'Walk equity forward from the opening balance. Add new capital and a profit, or deduct a loss. Take away payouts to owners once. At any reporting date, check the result against recorded assets less recorded liabilities.',
      'When you read a listed company, write down its book equity and market capitalisation with their dates and units. Say which one comes from the accounts and which comes from the share price. Try explaining how a loss can make the first figure negative even when a buyer sees value in the business.',
    ],
  },
};
