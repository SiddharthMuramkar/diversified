import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { balance, income } = kiranBakes;
const closing = balance.closing;
const loan = { min: 0, max: 360_000, step: 30_000, initial: closing.bankLoan };

export const carryingDebtLesson = {
  id: 'carrying-debt',
  version: 2,
  ideas: [
    {
      id: 'debt-share',
      title: 'Work out how much of the funding comes from debt',
      label: 'Share of debt',
      explanation: [
        'Kiran Bakes needs ovens, a shop and stock to do business. Some of the money comes from the owners and some comes from lenders. Borrowing lets the bakery grow without raising as much money from the owners, but it also creates commitments. When sales fall, interest and principal still come due. The first question is how much of the business is financed with debt.',
        'At the end of the year the bakery owes the bank ₹1,20,000 and has another ₹1,00,000 of lease debt for the shop. Both amounts include the portions due in the next year. Add them once to get gross debt of ₹2,20,000. The owners have ₹2,30,000 of equity in the books. Divide the debt by debt plus equity: ₹2,20,000 divided by ₹4,50,000, about 48.89%. Nearly half of that capital comes from borrowing. Bills for flour and wages due are ordinary liabilities outside this measure.',
        'Try raising the bank loan to ₹3,60,000 while keeping the cash unchanged. Imagine the extra loan funds more equipment, or that a smaller loan goes with fewer assets. Equity and lease debt stay fixed. Predict whether the debt share will double when the bank loan triples, and check the Widget. More of the closing balance sheet is financed with debt.',
        'There is another way to look at the same debt. Kiran Bakes has ₹1,30,000 of cash and could use some of it to repay lenders. Subtract the cash from its gross debt to get net debt of ₹90,000. For a net debt share, use the same net debt in both the numerator and the capital total of ₹3,20,000. The result is about 28.13%. Some cash may be needed to keep the shop open, so the net calculation is a different view of the obligations.',
        'Return the loan to ₹1,20,000 and choose the net basis. Raise cash to ₹2,20,000, then above that amount, with the other assets changing to keep the closing books in balance. Watch the net debt share reach zero and become negative. This is a net cash position: the bakery has more cash than its debt, while the full loan and lease principal remain payable. Switch back to the gross basis and see the answer hold steady as cash changes.',
        'Compare Tata Steel, Hindustan Unilever and Swiggy in the Cast. The steelmaker carries a great deal of borrowing for its operations. Hindustan Unilever has no bank or bond borrowings in the frozen figures, but its leases are debt. Swiggy holds more cash than it owes in debt on the closing figures. Follow the linked report pages to find the debt and cash amounts, then switch between the two bases.',
        'We use the book value of equity for the main comparison. For a listed company you can instead use what all its shares are worth in the market while leaving debt at its recorded amount. Look at the second calculation for Hindustan Unilever. A different value for the owners’ stake changes the proportion, even though the debt owed is exactly the same. HDFC Bank is left out throughout this Lesson because taking deposits and borrowing money to lend are part of a bank’s everyday operations.',
      ],
      widget: {
        kind: 'carrying-debt',
        variant: 'capital',
        title: 'Borrowing and cash change the debt share',
        setup: 'Change the closing bank loan and cash at Kiran Bakes. Keep book equity and lease debt fixed and allow other assets to change to balance the accounts.',
        loan,
        cash: { min: 0, max: 260_000, step: 10_000, initial: closing.cash },
      },
      checkpoint: {
        question: 'A bakery ends the year with ₹1,80,000 of bank borrowing, ₹60,000 of lease debt, ₹80,000 of cash and ₹2,40,000 of equity. What is its net debt share of capital?',
        answers: [
          { id: 'gross-share', text: '50%' },
          { id: 'net-share', text: '40%' },
          { id: 'mixed-share', text: 'About 33.33%' },
        ],
        reasons: [
          { id: 'count-all-debt', text: 'Add the loan and lease, subtract cash, and include that same net debt alongside equity in the capital total.' },
          { id: 'gross-denominator', text: 'Subtract cash from debt at the top of the division, but leave the denominator on the gross basis.' },
          { id: 'ignore-cash', text: 'Use all of the debt above and below the line because cash has already been collected.' },
        ],
        correct: { answer: 'net-share', reason: 'count-all-debt' },
        hint: 'Find net debt first. The numerator and the debt part of the denominator must be the same amount.',
      },
      notes: [
        'Kiran Bakes FY 2025–26 closes with bank debt ₹1,20,000, lease debt ₹1,00,000, equity ₹2,30,000 and cash ₹1,30,000. Gross debt/capital = ₹2,20,000 / ₹4,50,000 = 48.89%. Net debt/capital = ₹90,000 / ₹3,20,000 = 28.125%. The selected hypothetical loan and cash are independent closing balances, other assets adjust, and the current/long-term split is not modelled by this Widget. A ₹3,60,000 bank loan gives ₹4,60,000 gross debt and a 66.67% gross debt share. Net debt can be negative when cash exceeds gross debt. A nonpositive capital denominator does not give a usable ratio.',
        'Tata Steel closes with ₹84,956 cr of borrowing, ₹7,425 cr of lease debt and ₹1,03,780 cr of equity (FY 2025–26 PDF p. 421), and ₹8,885 cr of cash (p. 420). Hindustan Unilever reports zero borrowings, ₹1,478 cr of lease debt, ₹49,008 cr book equity and ₹2,583 cr cash (p. 183). Its market value of shares is ₹4,83,029 cr (p. 124); keeping debt at book value gives a gross debt share of about 0.31%, compared with 2.93% on book equity.',
        'Swiggy reports ₹100 cr of borrowings, ₹2,451 cr of lease debt, ₹2,747 cr cash and ₹18,314 cr equity (p. 117); its net debt is −₹196 cr. The negative numerator indicates a net cash balance, though its lease and loan commitments persist. HDFC Bank is excluded since borrowing and taking deposits are inputs to its lending business. Use consolidated closing book figures consistently for all six companies except the explicitly separate market-equity illustration.',
      ],
    },
    {
      id: 'debt-to-earnings',
      title: 'Put total debt alongside a year of operating earnings',
      label: 'Debt and earnings',
      explanation: [
        'The debt share tells you how the company is funded. It leaves open the question of how much the business earns from its operations. Two bakeries could each have half of their capital funded by debt. One may have much more success turning its stock and ovens into earnings. Comparing debt with earnings gives you another perspective on what they owe.',
        'Kiran Bakes earns ₹1,20,000 in operating profit for the year. Operating profit already has depreciation of ₹60,000 taken out for using the ovens, shop fittings and rented shop during the year. Bring that depreciation back to get ₹1,80,000. In a business with amortisation, such as the gradual expense of a purchased software licence, add back the corresponding expense too. This gives EBITDA, short for earnings before interest, tax, depreciation and amortisation.',
        'Divide all ₹2,20,000 of closing debt by the whole year’s EBITDA of ₹1,80,000. The result is about 1.22 times. This says the amount owed equals about one and a quarter years of EBITDA at the recorded rate. Use the formula to compare an amount due at one date with a year’s earnings. An actual repayment schedule is different. Taxes, equipment purchases, cash tied up in stock and money due from customers may reduce the cash available to repay debt. The leases also have principal that must be paid.',
        'In the Widget, keep the cash and operating earnings of the bakery at their original values. Set the bank loan to ₹2,40,000 and predict the new total debt after adding the fixed lease. Divide by the original EBITDA to check your answer. Find the closest loan setting at which total debt reaches two years of EBITDA. Then set the bank loan to zero. Explain why EBITDA stays fixed and why the debt multiple has a floor above zero in this scenario.',
        'Now compare Tata Steel with Hindustan Unilever in the Cast. Open the income statement pages linked from the figures. Find the depreciation and amortisation expense charged within operations and the operating profit. The same calculation can be made even when the companies own very different assets. For the oil producer ONGC, include the corresponding depletion charge, which spreads the cost of resources used up through extraction.',
        'Find Swiggy. Its gross debt is positive, but the business recorded an operating loss so large that adding back depreciation and amortisation still leaves a negative earnings figure. A positive number of years of earnings cannot be estimated on this basis. The Widget marks the result unavailable. A small positive EBITDA can also yield a very large multiple, as the denominator is tiny. Look for stable earnings over several years before expecting a single year’s ratio to persist.',
      ],
      widget: {
        kind: 'carrying-debt',
        variant: 'earnings',
        title: 'Measure debt against annual EBITDA',
        setup: 'Set Kiran Bakes’ closing bank borrowing. The lease debt and the full year’s recorded operating profit and depreciation hold.',
        loan,
      },
      checkpoint: {
        question: 'A different year shows ₹2,70,000 of bank debt, ₹90,000 of lease debt, ₹1,10,000 of operating profit and ₹70,000 of depreciation and amortisation. What is the gross debt-to-EBITDA multiple?',
        answers: [
          { id: 'loan-only', text: '1.5×' },
          { id: 'use-operating-profit', text: 'About 3.27×' },
          { id: 'debt-to-ebitda', text: '2×' },
        ],
        reasons: [
          { id: 'build-ebitda', text: 'Include both types of debt and add depreciation and amortisation back to operating profit for the annual earnings figure.' },
          { id: 'use-bank-debt', text: 'The lease belongs with property expenses, so only bank debt goes into this ratio.' },
          { id: 'leave-out-add-back', text: 'Operating profit already excludes depreciation charges, so it gives EBITDA directly.' },
        ],
        correct: { answer: 'debt-to-ebitda', reason: 'build-ebitda' },
        hint: 'Build both totals. The debt amount covers loans and leases, and EBITDA adds the corresponding noncash asset-use charges back to operating profit.',
      },
      notes: [
        'Kiran’s ₹1,20,000 operating profit plus depreciation of ₹60,000 (ovens ₹35,000, fittings ₹5,000, lease asset ₹20,000) gives EBITDA ₹1,80,000. Recorded gross debt/EBITDA = 1.22×. At a bank loan of ₹2,40,000, gross debt is ₹3,40,000 and the multiple is about 1.89×. At ₹2,70,000, gross debt is ₹3,70,000 and the ratio about 2.06×. At zero bank borrowing, the ₹1,00,000 lease debt leaves a multiple of 0.56×. This is a balance sheet to annual earnings comparison, not years to repay or a substitute for cash flow.',
        'Cast EBITDA uses matched operating profit and operating depreciation/amortisation. Tata Steel ₹22,398 cr operating profit + ₹11,955 cr D&A = ₹34,353 cr (p. 422); gross debt ₹92,381 cr (p. 421) / EBITDA ≈ 2.69×. Trent ₹2,312 cr + ₹1,361 cr = ₹3,673 cr; gross debt ₹2,561 cr (p. 213) / EBITDA ≈ 0.70×. Hindustan Unilever uses continuing-operations D&A of ₹1,333 cr (p. 184) rather than the cash-flow figure of ₹1,436 cr (p. 186), so its EBITDA is ₹15,054 cr and gross debt/EBITDA ≈ 0.10×.',
        'ONGC’s Note 43 (p. 570) in ₹ crore gives depreciation ₹18,087.842 cr, depletion ₹18,937.873 cr and separate amortisation ₹236.829 cr; total ₹37,262.544 cr. This excludes impairment. Swiggy ₹4,448 cr operating loss plus D&A ₹1,217 cr = EBITDA −₹3,231 cr (p. 118); the positive gross debt divided by negative EBITDA does not describe a usable debt-to-earnings multiple. Zero or negative EBITDA is unavailable.',
      ],
    },
    {
      id: 'interest-cover',
      title: 'See how much room there is to pay interest',
      label: 'Interest cover',
      explanation: [
        'Suppose a café stops ordering bread for a few months. The bank’s interest bill and the interest charged on the shop lease still have to be paid. Interest cover asks how many times the profit earned by operations can cover the interest expense recorded for a year. Start with operating profit before the interest bill is deducted.',
        'Kiran Bakes records bank interest of ₹10,000 and lease interest of ₹20,000. The total is ₹30,000 of interest expense. Against operating profit of ₹1,20,000, the cover is four times. If profit from operations fell by ₹90,000, there would be just enough operating profit to equal the interest charge. Interest cover of one is a tight accounting comparison, as other payments still have to be made.',
        'In the Widget, give the bakery a slow year by reducing operating profit. Set it to ₹60,000 and work out the cover before reading the result. Then set it to ₹30,000 and see what is left of operating profit after interest. Take it down to ₹15,000 and calculate the remaining shortfall relative to interest. The Widget holds that year’s interest bill fixed all along.',
        'Take operating profit to zero and then to a loss of ₹15,000. A signed negative result shows the loss from operations as well as an interest bill to meet. There is no positive operating profit covering any part of interest. Cash already held or new funding could help meet an actual payment. For a company with zero interest expense, the ratio has no meaningful denominator. Check the interest figure itself before interpreting the result.',
        'Find Tata Steel in the Cast and compare it with Hindustan Unilever. Work out which has the greater cushion against a fall in operating profit, measured relative to the interest recorded that year. The ratio can change quickly with steel prices or input costs, and with interest rates or new borrowing. A single year captures conditions for that year. Looking back across good years and difficult years helps assess how repeatable the cover is.',
        'Interest cover uses the expense for the year from the income statement. A different amount might actually have been paid in cash by the closing date. In addition, repaying loan and lease principal uses cash without creating an expense in operating profit. Read those commitments and the cash flow statement alongside cover when considering payments due.',
      ],
      widget: {
        kind: 'carrying-debt',
        variant: 'cover',
        title: 'A bad year shrinks interest cover',
        setup: 'Change Kiran Bakes’ operating profit for the year while holding the recorded bank and lease interest expense steady.',
        profit: { min: -60_000, max: 180_000, step: 15_000, initial: income.operatingProfit },
      },
      checkpoint: {
        question: 'A slow year leaves a bakery with ₹24,000 of operating profit, ₹9,000 of interest on bank debt and ₹21,000 on lease debt. What is its interest cover?',
        answers: [
          { id: 'bank-only', text: 'About 2.67×' },
          { id: 'all-interest', text: '0.8×' },
          { id: 'inverted-cover', text: '1.25×' },
        ],
        reasons: [
          { id: 'profit-over-interest', text: 'Divide operating profit by the interest expense on both the loan and lease. Operating profit covers 80% of that expense.' },
          { id: 'only-bank-cost', text: 'The shop is used by the bakery, so the lease interest stays outside the interest bill.' },
          { id: 'interest-over-profit', text: 'Divide the interest expense by operating profit to measure how many times it can be covered.' },
        ],
        correct: { answer: 'all-interest', reason: 'profit-over-interest' },
        hint: 'Add all of the interest expenses together. Operating profit goes above the division.',
      },
      notes: [
        'The FY 2025–26 bakery’s ₹30,000 of interest expense contains ₹10,000 bank interest and ₹20,000 lease interest. Baseline ₹1,20,000 / ₹30,000 = 4×. On hypothetical operating profit of ₹60,000 the cover is 2×, ₹30,000 is 1×, ₹15,000 is 0.5× (accounting shortfall ₹15,000), and zero profit gives 0×. Operating profit −₹15,000 gives −0.5×, which is a loss and no positive interest cover. With interest expense zero the ratio is unavailable. All cover scenarios hold interest expense fixed.',
        'Tata Steel operating profit ₹22,398 cr and finance cost ₹7,167 cr (p. 422) give ≈3.13× cover. Hindustan Unilever continuing operating profit ₹13,721 cr and finance cost ₹410 cr (p. 184) give ≈33.47× cover. Swiggy −₹4,448 cr operating profit and ₹200 cr interest expense (p. 118) yield −22.24×, indicating operating losses and no positive earnings to cover interest. Use the income-statement interest expense, rather than the different amount classified as cash interest paid in the cash flow statement.',
      ],
    },
    {
      id: 'short-term-cushion',
      title: 'Compare assets that turn into cash with bills due soon',
      label: 'Short-term cushion',
      explanation: [
        'Kiran Bakes has to pay the flour supplier, employees, tax and the next loan and lease instalments. The debt ratios so far used all the debt, including amounts payable years from now. To see the nearer-term cushion, look at the amounts due within a year and the assets likely to become cash during the same period. These are called current liabilities and current assets.',
        'The bakery’s current liabilities add up to ₹1,00,000: ₹40,000 for suppliers, ₹5,000 each for wages and tax, plus the current bank principal of ₹30,000 and the current lease principal of ₹20,000. Current assets include ₹1,30,000 in cash, ₹50,000 owed by cafés and ₹40,000 of flour and other stock. Their total is ₹2,20,000. Divide current assets by current liabilities to get 2.2 times, the current ratio.',
        'The bakery may need to sell the flour as bread before it can use the proceeds to pay bills. Suppose some stock is slow to sell. A stricter measure leaves out inventory. In this Lesson the quick ratio uses current assets minus stock, all divided by current liabilities. With flour and other stock removed, the numerator falls to ₹1,80,000. That gives a quick ratio of 1.8 times.',
        'Start with current ratio selected. Imagine the composition of current assets shifting away from unpaid customer bills towards flour, with cash, total current assets and current liabilities held fixed. Raise inventory to ₹80,000. Does the current ratio move? Next switch to quick ratio and predict the new result. Lower the inventory to zero and check the point where the two ratios become equal. Think about how much cash is already available and how much must still be collected or earned from selling stock.',
        'Look for Trent in the Cast. A retailer has stock waiting on shelves to be sold, so excluding inventory can change the ratio substantially. Compare its current and quick measures and open the balance sheet page to find the inventory figure. Now read the same ratios for Tata Steel and Hindustan Unilever. A quick ratio below one means the simplified faster-moving assets are smaller than the current liabilities in the books. It does not tell you the exact dates on which the receipts and payments occur.',
        'Even assets classed as current may be hard to collect quickly. A café could pay late, or a payment in advance for a service could be included among a real company’s current assets. Our quick calculation excludes stock alone and is a simplified first look. Look at the actual due dates and the nature of the remaining assets to understand whether the company can pay the next bill.',
      ],
      widget: {
        kind: 'carrying-debt',
        variant: 'liquidity',
        title: 'The cushion shrinks when stock is excluded',
        setup: 'Vary the share of Kiran Bakes’ current assets held in stock instead of customer bills. Total current assets, cash and current liabilities stay fixed.',
        inventory: { min: 0, max: 90_000, step: 10_000, initial: closing.inventory },
      },
      checkpoint: {
        question: 'A bakery has ₹2,40,000 of current assets, including ₹90,000 in stock. Its current liabilities are ₹1,20,000 and its total debt is ₹2,80,000. What is its simplified quick ratio?',
        answers: [
          { id: 'include-stock', text: '2×' },
          { id: 'exclude-stock', text: '1.25×' },
          { id: 'all-debt', text: 'About 0.54×' },
        ],
        reasons: [
          { id: 'match-current-items', text: 'Take stock out of current assets and measure the remaining amount against liabilities due within a year.' },
          { id: 'keep-stock', text: 'All current assets can be used at their recorded amounts to pay any bill today.' },
          { id: 'all-debt-denominator', text: 'The total amount borrowed must be the denominator for every measure of the company’s short-term cushion.' },
        ],
        correct: { answer: 'exclude-stock', reason: 'match-current-items' },
        hint: 'Remove stock from current assets. The denominator is still the total obligations due within a year, including amounts that are not borrowing.',
      },
      notes: [
        'Kiran Bakes closes with current assets ₹2,20,000 (cash ₹1,30,000, receivables ₹50,000, inventory ₹40,000) and current liabilities ₹1,00,000. Current ratio = 2.2× and simplified quick ratio = 1.8×. The inventory scenario holds cash ₹1,30,000 and combined receivables plus inventory ₹90,000 fixed, so receivables fall as stock rises. At inventory ₹80,000, current ratio holds at 2.2×, quick ratio falls to 1.4× and receivables are ₹10,000. When inventory is zero both measures equal 2.2×. A nonpositive current liabilities denominator is unavailable.',
        'Trent FY 2025–26 closing current assets ₹4,058 cr, inventory ₹2,289 cr and current liabilities ₹3,211 cr (PDF p. 213) imply 1.26× current and 0.55× simplified quick ratios. Tata Steel closing current assets ₹72,265 cr and inventory ₹47,249 cr (p. 420) with current liabilities ₹96,918 cr (p. 421) imply 0.75× current and 0.26× quick ratios. Hindustan Unilever closing current assets ₹19,021 cr, inventory ₹4,789 cr and current liabilities ₹15,549 cr (p. 183) imply 1.22× current and 0.92× quick. These ratios apply to reported balance-sheet amounts at the closing date, with the simplified quick ratio excluding inventory only.',
      ],
    },
  ],
  review: {
    title: 'Read the four debt questions together',
    paragraphs: [
      'Debt share measures the proportion of capital financed by lenders, including leases. The gross calculation uses the amount owed, and the net calculation deducts cash from debt in both parts of the fraction. Debt-to-EBITDA compares the whole closing debt with annual operating earnings before depreciation and amortisation. Interest cover compares operating profit with the year’s interest expense. Current and simplified quick ratios compare near-term assets with near-term liabilities, with the quick ratio leaving out stock.',
      'Try a fresh set of bakery figures. Closing bank debt is ₹1,80,000, lease debt ₹60,000, equity ₹3,60,000 and cash ₹1,20,000. Annual operating profit is ₹1,20,000, depreciation ₹40,000 and interest expense ₹40,000. Current assets are ₹3,00,000, including ₹90,000 of stock, and current liabilities are ₹1,50,000. Calculate gross and net debt shares, gross debt-to-EBITDA, interest cover and both measures of the short-term cushion.',
      'Check your answers. Debt of ₹2,40,000 is 40% of gross capital of ₹6,00,000. Net debt of ₹1,20,000 is 25% of net capital of ₹4,80,000. Debt is 1.5 times the annual EBITDA of ₹1,60,000. Operating profit covers interest three times. Current assets are twice current liabilities, and the simplified quick ratio is 1.4 times.',
      'Suppose the bakery has another slower year with operating profit falling to ₹20,000 while the interest bill stays at ₹40,000. Work out which of your ratios could be recalculated with the new information. Think about which other balance-sheet and expense figures you would need to know before drawing a conclusion about its ability to make payments. Revisit a Cast company and identify the same four measures from its reports. The next Lesson examines how the way the accounts record leases and other costs can change such comparisons.',
    ],
  },
} satisfies LessonDefinition;
