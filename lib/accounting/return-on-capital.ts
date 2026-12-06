import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { income, balance } = kiranBakes;

export const returnOnCapitalLesson = {
  id: 'return-on-capital',
  version: 1,
  ideas: [
    {
      id: 'return-on-equity',
      title: 'Compare what owners earned with what they have in the business',
      label: 'Owners’ return',
      explanation: [
        'Kiran Bakes records ₹80,000 of net profit for the year. The last Lesson compared profit with sales. Now imagine Kiran asks how much profit the bakery earned for every ₹100 of the owners’ money in it. To answer, go to the owners’ equity line on the balance sheet.',
        'The bakery closes the year with ₹2,30,000 in equity. That adds money the owners put in and profit the bakery has kept. Divide the year’s net profit by closing equity. The result is about 34.78%, or ₹34.78 of profit per ₹100 of the owners’ money in the books. The owners can leave profit in the business or pay cash out separately.',
        'We use the balance at the end of each year throughout this Lesson. A year’s profit accumulates over many months, while equity is measured on one date. An investment made late in the year can raise closing equity without contributing much profit yet. Keeping the date convention the same makes changes easier to read. The owners’ equity comes from the balance sheet. A price someone might pay for the whole bakery could be quite different.',
        'Predict the direction of the ratio before switching to FY 2024–25 in the Widget. Profit was ₹50,000 and closing equity was ₹1,70,000. Start by working out the profit per ₹100 for that year. Then ask how much each figure grew in rupees by FY 2025–26. Which figure grew faster in percentage terms? Switch back and check whether that explains the change in return.',
        'Find HDFC Bank in the Cast and open both cited pages. The profit and the balance sheet cover the entire group, including the share of outside owners in subsidiaries. Locate those two figures and divide them in the same order as for Kiran Bakes. Now find Swiggy. Its loss gives a negative return despite positive equity. Identify what the owners’ money earned or lost per ₹100 in each case.',
        'Return on equity can move because profit moves, because how much owners have in the business moves, or both. Before deciding why one result is higher, read both figures. In the next Key idea, you will change how much owners provide while keeping the size of the bakery fixed.',
      ],
      widget: {
        kind: 'capital-return',
        variant: 'equity',
        title: 'Net profit earns a return on equity',
        setup: 'Pick a year from Kiran Bakes’ books. Compare its annual profit for owners with the owners’ money at the end of that same year.',
      },
      checkpoint: {
        question: 'In a different year, Kiran Bakes earns ₹72,000 of net profit and closes with ₹3,00,000 of book equity. Someone offers ₹6,00,000 for the business. What is its return on equity on the Lesson’s basis?',
        answers: [
          { id: 'offer-based', text: '12%' },
          { id: 'book-based', text: '24%' },
          { id: 'inverted', text: 'About 417%' },
        ],
        reasons: [
          { id: 'offer-reflects-value', text: 'The buyer’s offer measures the owners’ investment in the accounts.' },
          { id: 'match-net-to-stock', text: 'Net profit belongs to owners and closing book equity measures their money in the books.' },
          { id: 'equity-over-net', text: 'The return measures how much owners’ equity backs each rupee of net profit.' },
        ],
        correct: { answer: 'book-based', reason: 'match-net-to-stock' },
        hint: 'Use the owners’ money the balance sheet records on the closing date. Put the year’s profit above the division.',
      },
      notes: [
        'FY 2024–25 closes with ₹1,70,000 of equity, carried into FY 2025–26 as the opening equity. ROE rises from 29.41% to 34.78%. Net profit grows 60%, while equity grows about 35.29%. This is an annual ratio on end-of-year book values.',
        'HDFC Bank uses whole-group net profit (₹79,219 cr, FY 2025–26 PDF p. 472) and whole-group closing equity (₹6,08,444 cr, p. 471), both including minority interests. Its ROE is 13.02% on our convention. The bank appears only for ROE in this Lesson. Hindustan Unilever net profit in the ROE includes ₹4,407 cr from discontinued operations, on PDF p. 184.',
      ],
    },
    {
      id: 'return-on-all-capital',
      title: 'Match profit to all the people who financed the business',
      label: 'All-capital return',
      explanation: [
        'Kiran Bakes can run the same shop with different mixes of owners’ money and loans. Its ovens and stock help earn operating profit whatever the mix. To see what the operations earn on everyone’s money together, start with operating profit, the profit before interest. Interest is how lenders get paid. Net profit already has that charge taken out, so it belongs with owners’ equity.',
        'The bakery records ₹1,20,000 of operating profit. Apply a 20% tax assumption directly to it, which gives ₹96,000 of after-tax operating profit. This calculation estimates the tax on operations before financing enters the picture. The tax line used to calculate recorded net profit comes later, after interest and the van gain.',
        'Add the closing capital supplied by owners and lenders. Book equity is ₹2,30,000, the bank loan is ₹1,20,000 and lease debt is ₹1,00,000. The lease counts because the shop is funded by payments the bakery still owes. We use gross invested capital, the total of those three closing balances. Cash is still included in this basis, and everyday bills due to suppliers stay outside it. The ₹96,000 operating result over ₹4,50,000 of gross invested capital gives about 21.33%.',
        'Move the bank loan to ₹2,40,000. Picture the extra borrowed rupees replacing the same amount of owners’ money. Work out the new equity before you look at the result. The Widget uses an illustrative bank interest rate of about 8.33% for a full year and holds the recorded tax charge fixed for net profit. Sales, operating costs, the van gain and the shop lease hold. Compare what happens to net profit and equity with what happens to operating profit and total capital.',
        'With more borrowing, owners earn fewer rupees in this example. Their percentage return can still rise because their stake in the books shrinks faster. Try the other direction by setting the loan to zero. Then find the point with the highest return on equity and ask what it would take to meet that larger interest bill in a slow year. The result in this Widget isolates the financing change.',
        'Compare Tata Steel and Trent in the Cast. Read the capital figure and the after-tax operating figure for each. One operating result is bigger in rupees. Work out which group earns more per ₹100 of funding. All six companies use the same illustrative 20% tax. Applying it to Swiggy’s loss makes that loss smaller in the formula. The adjustment describes the model’s assumed tax benefit, while the cited report shows the underlying loss.',
      ],
      widget: {
        kind: 'capital-return',
        variant: 'funding',
        title: 'Funding changes who earns the return',
        setup: 'Replace some of the owners’ money with more bank debt, or do the reverse. The bakery keeps its lease debt and the total amount invested.',
        loan: { min: 0, max: 300_000, step: 30_000, initial: balance.closing.bankLoan },
      },
      checkpoint: {
        question: 'A bigger Kiran Bakes has ₹3,20,000 of closing equity and ₹2,80,000 of closing loan and lease debt. It earns ₹1,50,000 of operating profit and ₹84,000 of net profit. With an assumed 20% operating tax, what is its return on all capital?',
        answers: [
          { id: 'net-over-capital', text: '14%' },
          { id: 'pretax-over-capital', text: '25%' },
          { id: 'after-tax-over-capital', text: '20%' },
        ],
        reasons: [
          { id: 'all-funders', text: 'Apply tax to operating profit before interest and divide by the closing money supplied by owners and lenders.' },
          { id: 'use-owner-profit', text: 'Net profit measures what both lenders and owners earned.' },
          { id: 'use-pretax-only', text: 'Deducting tax would turn operating profit into profit for owners alone.' },
        ],
        correct: { answer: 'after-tax-over-capital', reason: 'all-funders' },
        hint: 'Combine closing equity and debt. Reduce operating profit by the assumed tax before dividing.',
      },
      notes: [
        'The bank loan scenario pivots around the closing loan of ₹1,20,000 and equity of ₹2,30,000. Bank interest of ₹10,000 divided by that recorded closing balance gives the illustrative full-year rate of 8⅓%. The lease debt remains ₹1,00,000, lease interest remains ₹20,000, the van gain remains ₹10,000 and the net-profit tax charge remains ₹20,000.',
        'Loan of zero gives closing equity ₹3,50,000, net profit ₹90,000 and ROE 25.71%. Loan of ₹2,40,000 gives equity ₹1,10,000, net profit ₹70,000 and ROE 63.64%. Gross capital stays ₹4,50,000 and after-tax operating profit stays ₹96,000, so all-capital return is 21.33% in both. Gross capital does not subtract cash or include everyday trade dues.',
        'Tata Steel closing gross invested capital is ₹1,96,161 cr (PDF p. 421). Operating profit before the illustrative tax is ₹22,398 cr (p. 422). Trent closing gross invested capital is ₹9,669 cr and operating profit is ₹2,312 cr (p. 213). The common 20% calculation gives 19.13% for Trent and 9.13% for Tata Steel. Use the Widget’s linked annual report pages as source pointers.',
      ],
    },
    {
      id: 'sales-per-rupee',
      title: 'See how much selling the same pot of money supports',
      label: 'Sales per rupee',
      explanation: [
        'A business needs some money tied up before it can serve customers. Kiran Bakes has to hold flour, give cafés time to pay and use ovens and a shop. The owners and lenders provide the closing gross capital we just measured. This time ask how many rupees of sales that funding supports over a year.',
        'Kiran Bakes records ₹6,00,000 of sales and closes the year with ₹4,50,000 of gross invested capital. Divide sales by closing gross capital to get about 1.33 times. Each rupee invested supports about ₹1.33 of annual sales. This number is called capital turnover. Sales come before costs, so the ratio answers an efficiency question. Profit comes from what the business keeps after those costs.',
        'Suppose the same shop and equipment can serve more cafés. In the Widget, raise annual sales to ₹9,00,000 while holding closing gross capital still. Work out how many rupees of sales that is per ₹1 and compare it with the recorded year. Now move sales to ₹4,50,000. What will the result show when sales and capital are the same size? Try one setting below that and explain what a number below one means in rupees.',
        'Find Trent and Sun Pharma in the Cast. A retailer can sell the stock on its shelves and buy more stock several times a year. A drug maker may fund research and manufacturing before selling the finished product. Compare their measured sales per rupee. Use the cited balance sheets to find each company’s closing equity and borrowings. Say how those amounts combine with the lease debt to form the denominator.',
        'Read the sales per rupee alongside a company’s operating return. A company can turn capital over quickly and keep very little from each sale. Another can sell less per rupee invested while keeping more of each sale. Look at Swiggy’s sign in the previous Key idea and then its turnover here. Explain how both results can be true for the same year.',
        'Turnover is sensitive to what the accounts carry on the balance sheet. A new facility completed near year-end can lift closing capital before it generates a full year of sales. Look for a reason like that before expecting the observed turnover to repeat.',
      ],
      widget: {
        kind: 'capital-return',
        variant: 'turnover',
        title: 'More sales put the same capital to work',
        setup: 'Change Kiran Bakes’ annual sales with closing equity, bank borrowing and lease debt held at their recorded amounts.',
        sales: { min: 300_000, max: 900_000, step: 30_000, initial: income.sales },
      },
      checkpoint: {
        question: 'Kiran Bakes records ₹9,60,000 of sales, ₹96,000 of net profit and ₹6,00,000 of closing gross invested capital. How much annual sales does each ₹1 of capital support?',
        answers: [
          { id: 'sales-per-capital', text: '₹1.60' },
          { id: 'profit-per-capital', text: '₹0.16' },
          { id: 'capital-per-sales', text: 'About ₹0.63' },
        ],
        reasons: [
          { id: 'use-profit', text: 'Turnover measures profit after the business has paid all its bills.' },
          { id: 'divide-capital-by-sales', text: 'The quantity asked for is the investment needed for ₹1 of annual sales.' },
          { id: 'use-sales', text: 'Dividing the year’s sales by closing gross invested capital gives sales per ₹1 invested.' },
        ],
        correct: { answer: 'sales-per-capital', reason: 'use-sales' },
        hint: 'The question asks for sales from each invested rupee. Keep annual sales above the division.',
      },
      notes: [
        'Recorded turnover is ₹6,00,000 / ₹4,50,000 = 4/3. ₹9,00,000 gives 2× and ₹4,50,000 gives 1× with that capital fixed. Below 1×, each rupee of closing capital supported less than one rupee of annual sales.',
        'Trent reports ₹20,074 cr of sales and has ₹9,669 cr of closing gross invested capital on FY 2025–26 PDF p. 213, about 2.08×. Sun Pharma reports ₹58,462 cr of sales (p. 242) and has ₹88,508 cr of closing capital (p. 241), about 0.66×. Their industries are illustrations for thinking about how capital is used. No one-year comparison establishes why the rates differ.',
      ],
    },
    {
      id: 'capital-for-growth',
      title: 'Work out how much money a bigger year would need',
      label: 'Funding growth',
      explanation: [
        'Kiran Bakes has a chance to supply more cafés. More orders may need more flour kept on hand, more money waiting for cafés to pay or another oven. If the owners want to grow, they can use sales per rupee to make a first estimate of the extra investment.',
        'The books show ₹6,00,000 of sales and ₹4,50,000 of closing capital. Suppose the bakery aims for ₹7,20,000 of sales. The target is ₹1,20,000 above the recorded year. At its current turnover of exactly four-thirds, divide the extra sales by four-thirds to get ₹90,000 of extra capital. The whole business would need ₹5,40,000 in closing capital on that assumption.',
        'Move the target to ₹8,40,000 and make the calculation on paper before you read the Widget. Does doubling the added sales from ₹1,20,000 to ₹2,40,000 double the investment in this example? Go back to ₹6,00,000 and explain why the extra figure returns to zero while the bakery still needs the capital in the books.',
        'Now imagine the bakery finds a way to keep flour and ovens in use for longer each day. If the next ₹1 of capital supported ₹2 of sales, how much capital would it need for the first ₹1,20,000 of extra sales? Compare the result with ₹90,000. Ask what change in ovens, inventory or customer payment would make the higher efficiency plausible.',
        'Compare the Cast for the same extra sales of ₹100 each. The Widget works out the hypothetical funding from measured turnover and rounds the displayed answers. Find Trent and Sun Pharma again and predict their order before reading the estimates. One needs less than ₹50 for the additional ₹100 and the other more than ₹150 at its recorded efficiency. That comparison holds the sales increase equal across the companies.',
        'Treat the estimate as a starting point. A spare oven could let orders grow for a while with little extra investment. A new shop could need a larger lump of cash first. The calculation estimates the amount needed on a fixed efficiency assumption. How much comes from kept profit, new owners’ funds or lenders is a separate decision.',
      ],
      widget: {
        kind: 'capital-return',
        variant: 'growth',
        title: 'A bigger sales target needs more money',
        setup: 'Set Kiran Bakes’ sales target. Keep the sales generated by each rupee invested at the rate measured in the FY 2025–26 books.',
        target: { min: income.sales, max: 1_200_000, step: 60_000, initial: 720_000 },
      },
      checkpoint: {
        question: 'Kiran Bakes has annual sales of ₹8,00,000 and closing gross capital of ₹5,00,000. It aims for ₹9,60,000 of sales at the same efficiency. How much extra capital would it need?',
        answers: [
          { id: 'target-capital', text: '₹6,00,000' },
          { id: 'multiply-by-turnover', text: '₹2,56,000' },
          { id: 'extra-capital', text: '₹1,00,000' },
        ],
        reasons: [
          { id: 'divide-increase-by-turnover', text: 'The target adds ₹1,60,000 of sales. At ₹1.60 of sales per ₹1 invested, divide the increase by 1.60.' },
          { id: 'multiply-increase-by-turnover', text: 'At the existing efficiency, each rupee of new sales needs ₹1.60 of capital.' },
          { id: 'use-whole-target', text: 'The full sales target needs new funding because last year’s equity and borrowings supported last year’s sales.' },
        ],
        correct: { answer: 'extra-capital', reason: 'divide-increase-by-turnover' },
        hint: 'Work out the extra sales first. Each invested rupee supports ₹1.60 of those sales.',
      },
      notes: [
        'At the target of ₹7,20,000, extra sales are ₹1,20,000 and additional closing gross capital is ₹90,000. At ₹8,40,000 it is ₹1,80,000. At recorded sales of ₹6,00,000 there is no incremental requirement. The formula divides the sales increase by exact measured sales per rupee, and assumes that rate holds for additional sales.',
        'The Cast compares incremental capital per ₹100 of additional sales at each firm’s own measured turnover. At frozen FY 2025–26 figures, Trent needs about ₹48.17 and Sun Pharma about ₹151.39. These figures apply the assumption to equal additional sales. They are illustrative, not reported targets or financing plans.',
      ],
    },
  ],
  review: {
    title: 'Ask whose money and what it earned',
    paragraphs: [
      'Use annual net profit and closing book equity to work out return on equity. For all-capital return, use operating profit after an assumed tax and the closing total of book equity, borrowings and lease debt. The funding example kept that total and the operating result fixed while changing what owners had left and how much they had invested.',
      'Try all four calculations for a different year of Kiran Bakes. Annual sales are ₹9,00,000, operating profit is ₹1,80,000 and net profit is ₹1,08,000. Closing equity is ₹3,60,000, the bank loan is ₹1,80,000 and lease debt is ₹60,000. The bakery aims to add ₹1,80,000 in sales. Use a 20% operating tax and assume the new sales use capital at the measured rate.',
      'Check your answers. Owners earned ₹30 per ₹100 of closing equity. Capital totals ₹6,00,000, so the after-tax operating profit of ₹1,44,000 gives 24%. Each rupee invested supports ₹1.50 of sales. At that rate, delivering ₹1,80,000 of extra sales would take ₹1,20,000 of extra closing capital.',
      'Choose a Cast company and retrace one calculation from the linked pages. Name the profit or sales figure, the capital figure and its date. Then explain one assumption you would change before making an estimate for another year. The next question is what it takes for a company to carry the debt it has chosen.',
    ],
  },
} satisfies LessonDefinition;
