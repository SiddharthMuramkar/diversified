import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { income, balance } = kiranBakes;

export const marginsLesson = {
  id: 'margins',
  version: 1,
  ideas: [
    {
      id: 'compare-per-hundred',
      title: 'Compare what is left from each ₹100 of sales',
      label: 'Ratios',
      explanation: [
        'Kiran Bakes made ₹80,000 of net profit on ₹6,00,000 of sales in FY 2025–26. The profit amount tells you how many rupees the bakery earned after expenses. To see how much the bakery earned for its size, share that profit across its sales. Divide net profit by sales and multiply by 100. That gives a net margin of about 13.33%, or ₹13.33 of net profit for each ₹100 of sales.',
        'Start with Rupees in the Widget. Switch Financial year to FY 2024–25. The bakery earned ₹50,000 on ₹5,00,000 of sales that year. Before switching to Per ₹100 of sales, predict how much of each ₹100 was left in each year. Check both periods. The net margin rose from 10% to 13.33%, a gain of about 3.33 percentage points. The bakery sold more and earned more from each ₹100 sold.',
        'Go back to FY 2025–26 and look for Trent in the Cast. It earned ₹1,721 cr that year. One crore is ₹1,00,00,000. Predict which company earned more rupees and which earned more per ₹100 sold. Switch Compare by to check your prediction. Dividing Trent’s ₹1,721 cr by its ₹20,074 cr of sales gives about ₹8.57 of net profit per ₹100 of sales.',
        'The units cancel when both amounts use the same unit. Divide crore by crore for Trent and rupees by rupees for Kiran Bakes. The same calculation tells you what happens when a company doubles both sales and profit. Try it mentally for the bakery. The business would be twice as large on those measures and would keep the same ₹13.33 from each ₹100 sold.',
        'Look at Swiggy’s row. Sales tell you what comes in from selling across the period. Its negative margin tells you how much the company lost per ₹100 sold. Check the year, what counts as profit and what sits under the division before interpreting a percentage. HDFC Bank’s own income base is labelled separately because earning interest and paying it to fund lending are part of its business.',
      ],
      widget: {
        kind: 'ratio-builder',
        variant: 'ratio',
        title: 'A ratio puts profit on the same scale',
        setup: 'Pick a year for Kiran Bakes. Compare the total net profit in rupees, then compare what is left from every ₹100 of sales.',
      },
      checkpoint: {
        question: 'Imagine two future years for Kiran Bakes. In the first it earns ₹1,12,500 on sales of ₹7,50,000. In the second it earns ₹1,17,000 on sales of ₹9,00,000. Which year has a higher net margin?',
        answers: [
          { id: 'second-year', text: 'The second year' },
          { id: 'first-year', text: 'The first year' },
          { id: 'same-margin', text: 'Both years have the same net margin' },
        ],
        reasons: [
          { id: 'higher-total', text: 'The year with more profit in rupees always has the higher margin.' },
          { id: 'higher-receipts', text: 'The year with more sales keeps more of each ₹100 sold.' },
          { id: 'higher-profit-share', text: 'The first year earns ₹15 per ₹100 of sales and the second earns ₹13.' },
        ],
        correct: { answer: 'first-year', reason: 'higher-profit-share' },
        hint: 'Divide each year’s profit by the sales from that same year. Put both results on a ₹100 scale.',
      },
      notes: [
        'Kiran Bakes uses the recorded year and the prior-year figures in its frozen books. FY 2024–25 uses ₹50,000 profit and ₹5,00,000 sales. FY 2025–26 uses ₹80,000 net profit and ₹6,00,000 sales. Only the bakery year changes in the Widget. The Cast stays on consolidated FY 2025–26.',
        'Trent’s FY 2025–26 consolidated income statement is on PDF page 213. Its net profit and sales are ₹1,721 cr and ₹20,074 cr. HDFC Bank uses net interest income plus other income instead of sales, from FY 2025–26 PDF page 472.',
        'The Widget uses Hindustan Unilever’s continuing-operations net profit of ₹10,652 cr over continuing-operations sales of ₹64,468 cr. Reported group net profit of ₹15,059 cr includes ₹4,407 cr from discontinued operations. All three figures are on FY 2025–26 PDF page 184.',
      ],
    },
    {
      id: 'gross-margin',
      title: 'Read what is left after making the product',
      label: 'Gross margin',
      explanation: [
        'The bakery’s gross profit starts at sales and subtracts what it cost to make the bread it sold. Its recorded ₹6,00,000 of sales used ₹1,20,000 of flour and ₹1,20,000 of production wages. That leaves ₹3,60,000 of gross profit. Divide gross profit by sales and multiply by 100 to get a gross margin of 60%. Out of each ₹100 sold, ₹40 pays for making the bread and ₹60 remains for the rest of the business.',
        'Imagine the flour supplier changes its price. Kiran Bakes uses the same quantity to make the bread it sells, pays the same wages to bake it and charges customers the same price. Raise the flour cost in the Widget to ₹1,80,000. Before reading the result, work out how much more flour costs per ₹100 of sales and how much of each ₹100 remains.',
        'Now try ₹90,000 for the flour. Work out the cost of making the bread per ₹100 of sales. Check the result and explain why the gross margin moves in the opposite direction to the flour bill. Then find the flour cost that leaves exactly half of sales as gross profit. All three trials keep the same sales figure under the division.',
        'Find Sun Pharma and Trent in the Cast. Compare the share left after the costs counted as direct. A retailer needs stock to put on shelves. A drug maker needs materials and manufacturing. Companies report those costs in different ways, so the Widget groups the relevant published lines to estimate gross profit. Read the cited cost notes before treating a gap as a difference in pricing or efficiency.',
        'HDFC Bank earns interest and pays interest to fund its business. Its statement has neither a sales line nor a cost of making goods that matches this formula. Look for its explanation in the comparison. The next Key idea takes up the other costs of running a business, which sit below gross profit.',
      ],
      widget: {
        kind: 'ratio-builder',
        variant: 'gross',
        title: 'A dearer ingredient leaves less of each sale',
        setup: 'Move the price of the same flour used by Kiran Bakes. The sales and production wages stay at their recorded amounts.',
        flour: { min: 60_000, max: 240_000, step: 10_000, initial: income.flourUsed },
      },
      checkpoint: {
        question: 'Kiran Bakes sells ₹6,00,000 of bread in a what-if year. The flour used costs ₹1,50,000 and production wages are ₹1,20,000. Shop salaries are another ₹1,00,000. What is the gross margin?',
        answers: [
          { id: 'production-cost-share', text: '45%' },
          { id: 'after-shop-salaries', text: 'About 38.33%' },
          { id: 'gross-share', text: '55%' },
        ],
        reasons: [
          { id: 'divide-gross-by-sales', text: 'Subtract flour and production wages from sales, then divide what remains by sales.' },
          { id: 'include-shop-salaries', text: 'Shop salaries are part of the cost of making the bread.' },
          { id: 'divide-cost-by-sales', text: 'Gross margin measures the share of sales used to make the bread.' },
        ],
        correct: { answer: 'gross-share', reason: 'divide-gross-by-sales' },
        hint: 'Find the rupees left after making the bread. Which wages belong to making it?',
      },
      notes: [
        'The flour input is the cost of flour used at unchanged quantity, not flour purchased or a per-kilo price. The scenario holds sales and production wages fixed. Flour of ₹1,80,000 gives 50% gross margin, and ₹90,000 gives 65%. The recorded ₹1,20,000 gives 60%.',
        'Cast gross profits use estimated direct costs from the frozen consolidated statements. For Trent, read FY 2025–26 PDF page 213. For Sun Pharma, read PDF pages 242 and 278. HDFC Bank has no comparable sales or gross profit line on PDF page 472.',
      ],
    },
    {
      id: 'operating-margin',
      title: 'Spread the same running costs over more sales',
      label: 'Operating margin',
      explanation: [
        'Kiran Bakes had ₹3,60,000 of gross profit in its recorded year. It still had to pay shop staff and cover marketing, utilities, recipe development and charges for using the shop and equipment. Those running costs add up to ₹2,40,000, leaving ₹1,20,000 of operating profit. Divide by ₹6,00,000 of sales for a 20% operating margin. Of each ₹100 sold, ₹60 is left after making the bread and ₹20 after running the business.',
        'Suppose the ovens and shop can handle more orders with the same equipment and shop staffing. For each extra ₹100 of sales the bakery spends ₹40 on flour and production wages. Shop salaries, the charge for use of the leased shop and the other running costs stay put in this example. Move sales up to ₹9,00,000. First find the gross profit. Then subtract the fixed running costs and divide by the new sales. Check which margin changed.',
        'The gross margin stays at 60% because production costs still use 40% of sales. At ₹9,00,000 of sales, the same ₹2,40,000 of running costs uses less of each ₹100. Try ₹4,00,000 of sales and see whether the bakery earns anything from operations. Turn sales down one more setting. Notice how those fixed costs can also make losses grow as sales fall.',
        'A large gap between gross margin and operating margin shows that what is spent after production matters. Check whether those expenses can stay fixed while sales rise. A bigger bakery might need another shop or more counter staff. The margin at the new sales level would then depend on how much those new bills cost.',
        'Compare Swiggy’s operating margin with its gross margin in the prior Key idea. On the frozen figures there is something left after direct costs, and the rest of the operating costs use more than that remainder. For HDFC Bank, read the separately labelled calculation. It starts with net interest income plus other income and subtracts running costs before provisions, the charges the bank makes for risks such as possible loan losses.',
      ],
      widget: {
        kind: 'ratio-builder',
        variant: 'operating',
        title: 'More sales can lift the operating margin',
        setup: 'Change Kiran Bakes’ sales. Keep the cost of making the bread at ₹40 per ₹100 sold and keep the shop’s other running costs fixed.',
        sales: { min: 300_000, max: 1_200_000, step: 50_000, initial: income.sales },
      },
      checkpoint: {
        question: 'Imagine a year in which Kiran Bakes’ gross margin is 60%, sales are ₹8,00,000 and running costs after production are ₹4,40,000. Sales rise to ₹10,00,000 with the same gross margin and the same running costs. What is the new operating margin?',
        answers: [
          { id: 'new-operating-margin', text: '16%' },
          { id: 'old-operating-margin', text: '5%' },
          { id: 'gross-margin', text: '60%' },
        ],
        reasons: [
          { id: 'fixed-means-share-fixed', text: 'With the same running costs in rupees, those costs still take the same share of sales.' },
          { id: 'spread-fixed-costs', text: '₹6,00,000 of gross profit covers ₹4,40,000 of running costs, leaving ₹1,60,000 on the higher sales.' },
          { id: 'ignore-running-costs', text: 'With a fixed gross margin, the operating margin equals the gross margin.' },
        ],
        correct: { answer: 'new-operating-margin', reason: 'spread-fixed-costs' },
        hint: 'Apply 60% to the new sales to get gross profit. Then subtract the same rupee amount for running costs.',
      },
      notes: [
        'This scenario scales both flour and production wages with sales, each at 20% of sales. It treats all ₹2,40,000 of other operating costs as fixed, including shop wages and lease depreciation. At ₹9,00,000 of sales, operating profit is ₹3,00,000 and operating margin is 33.33%. At ₹4,00,000 of sales, it is 0%.',
        'Swiggy’s simplified gross profit is ₹7,137 cr, operating loss is ₹4,448 cr and sales are ₹23,053 cr, from its FY 2025–26 consolidated statement on PDF page 118. A gross-to-operating gap is an invitation to inspect cost behaviour, without predicting which expenses can stay fixed.',
        'HDFC Bank’s worked-out operating profit before provisions is ₹3,09,972 cr of banking income base less ₹1,81,174 cr of operating expenses, using FY 2025–26 PDF page 472. The banking income base adds net interest income and other income. That same banking income base is the denominator and gives a margin before provisions of 41.55%.',
      ],
    },
    {
      id: 'net-margin',
      title: 'Follow interest and tax down to what owners earn',
      label: 'Net margin',
      explanation: [
        'Kiran Bakes recorded ₹1,20,000 of operating profit. Add the ₹10,000 gain from selling its old van, then subtract ₹10,000 of bank interest, ₹20,000 of lease interest and ₹20,000 of tax. That leaves ₹80,000 of net profit. Divide by the same ₹6,00,000 of sales for a net margin of about 13.33%. This is accounting profit for owners, and the business can retain it or decide how much cash to pay out.',
        'Start with the recorded ₹1,20,000 bank loan. In the Widget each ₹1,20,000 of borrowing costs ₹10,000 in bank interest for the year, an illustrative rate of 8⅓%. Set the loan to ₹2,40,000. Predict the bank interest and follow the extra interest through to net margin. Keep the sales, operating costs, van gain, lease interest and tax charge at their recorded values.',
        'Now set the bank loan to zero. Bank interest drops to zero. Check which margin still reads 20% and how much net margin rises above the recorded 13.33%. The bank loan changes what lenders charge after operating profit has been calculated. In a real set of books a loan can fund changes to the business, and a different interest charge can also change the tax bill. Here the fixed tax charge helps you isolate the interest effect.',
        'Try explaining the gap between operating margin and net margin without looking at the Widget. Name the extra income or one-off gains and the charges that come after operating costs. That list helps when you read the Cast. Two companies with the same operating margin can finish with different net margins, and the difference can come from several income statement lines.',
        'Find Hindustan Unilever. The Widget uses the profit and sales of its continuing businesses together. Its reported total profit also includes discontinued operations, which would add profit without adding the matching sales to this comparison. HDFC Bank uses net interest income plus other income for its separate net margin. Check the row labels before comparing amounts kept from each ₹100.',
      ],
      widget: {
        kind: 'ratio-builder',
        variant: 'net',
        title: 'More bank interest leaves owners less profit',
        setup: 'Change Kiran Bakes’ bank loan at the same illustrative interest rate. Keep the shop’s operations, other income, lease interest and tax charge fixed.',
        loan: { min: 0, max: 360_000, step: 30_000, initial: balance.closing.bankLoan },
      },
      checkpoint: {
        question: 'Kiran Bakes still sells ₹6,00,000 of bread. Extra borrowing adds ₹15,000 of bank interest. Its operating costs, other income, lease interest and tax stay the same. How do its margins change?',
        answers: [
          { id: 'both-fall', text: 'Operating margin and net margin both fall by 2.50 percentage points.' },
          { id: 'net-only', text: 'Operating margin stays at 20%. Net margin falls by 2.50 percentage points.' },
          { id: 'operating-only', text: 'Operating margin falls by 2.50 percentage points. Net margin holds.' },
        ],
        reasons: [
          { id: 'interest-before-operating', text: 'Bank interest is one of the costs subtracted to work out operating profit.' },
          { id: 'interest-is-principal', text: 'The interest payment only changes how much principal the bakery owes.' },
          { id: 'interest-after-operating', text: 'The extra interest comes after operating profit and cuts net profit by ₹15,000 on unchanged sales.' },
        ],
        correct: { answer: 'net-only', reason: 'interest-after-operating' },
        hint: 'Place the extra interest on the income statement. Which profit subtotal comes before that line?',
      },
      notes: [
        'The what-if interest rate is ₹10,000 ÷ ₹1,20,000, from recorded bank interest relative to closing principal. This is an illustrative full-year rate, not a claim about the loan contract or actual average principal. Keep the ₹10,000 van gain, ₹20,000 lease interest and ₹20,000 tax charge fixed. At ₹2,40,000 of bank principal, net profit is ₹70,000, net margin is 11.67% and operating margin is 20%. At zero principal, net profit is ₹90,000 and net margin is 15%.',
        'Hindustan Unilever’s continuing profit of ₹10,652 cr divided by matched sales of ₹64,468 cr gives 16.52%, using its FY 2025–26 consolidated income statement on PDF page 184. HDFC Bank’s ₹79,219 cr of net profit divided by ₹3,09,972 cr of net interest income plus other income gives 25.56%, using FY 2025–26 PDF page 472. The HDFC Bank ratio is a worked-out banking comparison and differs from the bank’s published net interest margin.',
      ],
    },
  ],
  review: {
    title: 'Compare the same profit on the same basis',
    paragraphs: [
      'A margin tells you what remains from each ₹100 of sales. Start with gross profit after making the product, then move to operating profit after the other running costs and net profit after the remaining income and charges. Divide each amount by sales from the same period and the same businesses. The gaps between margins point to the part of the income statement worth reading next.',
      'Try a different year for Kiran Bakes. The bakery sells ₹7,20,000 of bread. Making it costs ₹2,88,000, and the other costs of running the shop are ₹2,40,000. It has no other income. Interest is ₹20,000 and tax is ₹30,000. Calculate gross, operating and net margins. For each one, say how many rupees are left out of every ₹100 sold.',
      'Check your working. Gross profit is ₹4,32,000, leaving ₹60 of each ₹100 sold. Operating profit is ₹1,92,000, leaving about ₹26.67. Net profit is ₹1,42,000, leaving about ₹19.72. An extra ₹7,200 of interest would lower net margin by one percentage point at the same sales and tax charge. Both of the earlier margins would hold.',
      'Choose a company from the Cast and read one of its report pages from the Widget. Find the denominator and decide what costs came out before the numerator. Then say what would need to stay the same for you to compare that ratio with last year’s. The next question is what the company earned on the money tied up in the business.',
    ],
  },
} satisfies LessonDefinition;
