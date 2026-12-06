import { kiranBakes } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { income } = kiranBakes;

export const misleadingNumbersLesson = {
  id: 'misleading-numbers',
  version: 1,
  ideas: [
    {
      id: 'tax-rates',
      title: 'Separate the rate in the law from the rate in the accounts',
      label: 'Tax rates',
      explanation: [
        'Kiran Bakes has reached the bottom of its income statement. Sales and operating costs tell us how the bakery did, and other income and interest bring its profit before tax to ₹1,00,000. Its income tax expense for the year is ₹20,000, leaving net profit of ₹80,000. So what percentage of the bakery’s profit went towards tax in the accounts?',
        'Divide the tax expense by profit before tax. For Kiran Bakes that gives 20%. This measure is called the effective tax rate: the accounting tax expense for each ₹100 of accounting profit before tax. It is not the same as the percentage set by law for a company’s taxable income. The bakery is invented and its 20% is an illustration, not a claim about the legal rate on its earnings.',
        'A government’s tax rules can define taxable income differently from the profit you see in the income statement. Some income may not attract tax and some expenses may not be allowed to reduce taxable income. A group may also have businesses paying tax in several countries at different rates. As a result, even a company paying all the tax it owes can show a higher or lower effective rate than the one we read about in law.',
        'Move the tax expense in the Widget down to ₹15,000 while leaving the bakery’s profit before tax unchanged. Predict the new effective rate and the amount left for owners as net profit. Now raise tax expense to ₹30,000 and see what happens. Have the bakery’s sales, operating costs or operating profit moved? The Widget varies the year’s accounting tax expense, not the law itself. It also does not suppose that all of this expense was paid in cash by year-end.',
        'For comparison, the Widget marks 25.168%, the FY 2025–26 Indian concessional corporate-tax benchmark under Section 115BAA for eligible domestic companies electing that regime. It comes from a 22% base rate plus applicable surcharge and cess. It is not a single rate that every company or every group must pay. The report links beside the comparison lead to Tata Steel and ONGC’s tax disclosures.',
        'Look down the whole Cast. Find Tata Steel and Trent, and use their linked income statements to check the profit and tax in the division. Which reports an effective rate above that benchmark and which below? Hindustan Unilever’s comparison uses profit and tax from continuing operations together so a business it discontinued does not distort the calculation. HDFC Bank’s calculation includes the whole group, before profit is split among its owners. Always check that the two amounts in the fraction belong together.',
        'Finally, look at Swiggy. It had a loss before tax and recorded no tax expense. Dividing by a loss does not give a comparable measure of the tax charged on a positive profit. Do not call it a company with a zero-percent tax rate. Even a valid effective rate from one profitable year is a record of that year, not a promise about what will apply to the next rupee of income or in the future.',
      ],
      widget: {
        kind: 'misleading-numbers',
        variant: 'tax',
        title: 'The reported tax rate can differ',
        setup: 'Change Kiran Bakes’ annual accounting tax expense while holding profit before tax fixed. Compare the resulting effective rate with the historical tax benchmark.',
        tax: { min: 0, max: 40_000, step: 5_000, initial: income.tax },
      },
      checkpoint: {
        question: 'A profitable company reports ₹2,00,000 before tax, a tax expense of ₹36,000 and net profit of ₹1,64,000. In a country with a corporate-tax benchmark of 25%, what is its effective tax rate?',
        answers: [
          { id: 'benchmark', text: '25%' },
          { id: 'net-basis', text: 'About 21.95%' },
          { id: 'statement-basis', text: '18%' },
        ],
        reasons: [
          { id: 'law-is-actual', text: 'The rate published in law tells us what share of accounting profit was charged as tax.' },
          { id: 'matched-profit', text: 'The accounts charge ₹36,000 of tax against ₹2,00,000 of profit before tax. Differences in the tax rules and the accounts can produce a rate other than the benchmark.' },
          { id: 'after-tax-division', text: 'The amount left after the tax expense is the figure we should divide the tax by.' },
        ],
        correct: { answer: 'statement-basis', reason: 'matched-profit' },
        hint: 'Find the percentage of profit taken by the recorded tax expense. Use the profit before that expense is deducted, not the amount left or the rate in law.',
      },
      notes: [
        'Kiran Bakes holds PBT ₹1,00,000, operating profit ₹1,20,000, other income ₹10,000 and interest ₹30,000 fixed. Effective tax rate = tax expense / PBT, and net profit = PBT − tax expense. At ₹20,000 expense the rate is 20% and net profit is ₹80,000. At ₹15,000 expense they are 15% and ₹85,000; at ₹30,000 they are 30% and ₹70,000. The 25.168% benchmark would imply ₹25,168 of expense if the whole accounting profit were subject to it on the same basis. It does not predict the bakery’s real liability. Kiran recorded ₹15,000 cash tax paid and ₹5,000 tax payable at closing, separate from its ₹20,000 tax expense.',
        'All Cast tax figures are FY 2025–26 consolidated ₹ crore, using the reported PBT on the matching tax scope. Trent (PDF p. 213): ₹515.15 / ₹2,236.48 = 23.03%. Tata Steel (pp. 422, 464): ₹5,082.87 / ₹15,968.69 = 31.83%. ONGC (pp. 434, 571): ₹17,829.844 / ₹67,622.948 = 26.37%. Hindustan Unilever continuing operations (pp. 184, 197): ₹3,160 / ₹13,812 = 22.88%. Sun Pharma (p. 242): ₹3,554.36 / ₹15,118.88 = 23.51%; share of post-tax associate and joint venture results follows its tax line, so net profit plus tax does not reproduce its pre-tax profit.',
        'HDFC Bank (pp. 472–473, 532) uses whole-group net profit ₹79,219.46 cr + tax ₹22,921.99 cr = ₹1,02,141.45 cr PBT; tax rate 22.44%. Match inclusive of non-controlling interests, not parent-only profit. Swiggy (pp. 118, 138) has ₹4,154 cr pre-tax loss and no recognized tax expense. With PBT nonpositive the comparison is unavailable, not a 0% effective rate.',
        'Historical comparator: Tata Steel FY26 PDF p. 464, Note 12, identifies 25.168% (Section 115BAA concessional regime, eligible electing Indian domestic companies); ONGC p. 571, Note 46.1, uses 25.168% for the FY26 reconciliation. Sun Pharma p. 310 corroborates the rate but its parent and one domestic subsidiary elected the regime effective FY 2026–27, not FY26. Different tax jurisdictions, non-taxable income, non-deductible expenses and prior-year adjustments can produce differing effective rates. A difference establishes neither the amount of cash tax paid nor misconduct. Do not infer a universal statutory rate, or the future rate, from one year’s reported ratio.',
      ],
    },
    {
      id: 'share-pay',
      title: 'Paying people in shares is still a cost of doing business',
      label: 'Pay in shares',
      explanation: [
        'Kiran needs a head baker to develop recipes, organise the ovens and supervise other bakers. The agreement for the year is pay worth ₹50,000. In the books this is part of staff costs: ₹40,000 in cash and ₹10,000 in shares. Both kinds of pay reward the same work. The bakery incurred the full ₹50,000 expense even though the share portion did not take cash out of its tills.',
        'Imagine the head baker instead wants more of the bakery’s shares, so that its future successes will also benefit them. The bakery agrees to keep the total value of the annual pay at ₹50,000, but pay ₹25,000 in cash and give shares worth ₹25,000. It uses less cash now. The owners have given the baker a claim on the business: they will share its future earnings and value with another owner. No free labour has appeared.',
        'In the Widget, set the share of pay given in shares to 50%. Notice the cash payment shrink. The recorded operating profit stays at ₹1,20,000 because the cost of that year’s work is unchanged. Try paying entirely in cash and then entirely in shares. Before each change, predict what happens to the head baker’s cash pay and to operating profit. We are simplifying this experiment by keeping total pay and all other operating items fixed.',
        'Some companies publish a separate profit measure which reverses an expense included in the accounts. This is called an add-back. Turn on the add-back for share pay with the 50% share setting. The measure now treats the ₹25,000 in shares as if it were no expense: ₹1,20,000 becomes ₹1,45,000. Has the bakery earned an extra rupee from making bread? Change the share setting again with the add-back switched on and compare the two measures of profit. A company could seem more profitable just by changing the way it pays for the same work.',
        'Earlier you learned to add back noncash expenses when reconciling profit to operating cash. That is a different question. It correctly records that share pay used no cash for the award itself. It does not make employee compensation cease to be an operating expense. In our own assessment of operating profitability, we want the cost of the bakery’s work included, regardless of the payment method.',
        'Look at Swiggy in the Cast. In FY 2025–26 its accounts show ₹966 crore in share-based pay in the cash flow reconciliation. The company also reports a separate measure called Adjusted EBITDA. Open the definition as well as the cash flow statement: exclusions include share-based pay and other items. Its Adjusted EBITDA cannot be reconstructed just by adding share pay to its reported net result. Before comparing a measure labelled “adjusted” across companies, ask what has been removed and whether it is a genuine cost.',
      ],
      widget: {
        kind: 'misleading-numbers',
        variant: 'pay',
        title: 'Share pay changes cash, not staff cost',
        setup: 'Keep the head baker’s annual pay at ₹50,000. Change how much is paid in shares, and see what excluding share pay would do to the operating profit measure.',
        share: { min: 0, max: 100, step: 10, initial: 20 },
      },
      checkpoint: {
        question: 'A bakery has correctly recorded ₹90,000 of operating profit after paying its head baker ₹48,000 for the year, a quarter of it in shares. A reader adds share pay back to operating profit. What number does that reader get?',
        answers: [
          { id: 'add-all', text: '₹1,38,000' },
          { id: 'add-shares', text: '₹1,02,000' },
          { id: 'no-change', text: '₹90,000' },
        ],
        reasons: [
          { id: 'shares-not-a-cost', text: 'No cash was spent on the shares, so the larger measure is the true operating profit.' },
          { id: 'reverse-part', text: 'Adding back the ₹12,000 paid in shares raises the measure, but the payment was for work and still belongs in the cost of operations.' },
          { id: 'already-reversed', text: 'The original profit number never included share pay as an expense, so the add-back makes no difference.' },
        ],
        correct: { answer: 'add-shares', reason: 'reverse-part' },
        hint: 'Work out the value of the shares first. The recorded profit has already deducted that part of the compensation. The reader reverses that deduction, not the entire pay.',
      },
      notes: [
        'Kiran Bakes baseline head baker pay ₹50,000 = ₹40,000 cash + ₹10,000 shares (20%). For shares s% of total pay, cash = ₹50,000 × (100 − s)/100, shares = ₹50,000 × s/100, total expense stays ₹50,000 and reported EBIT stays ₹1,20,000. Illustrative operating profit excluding share pay is EBIT + shares. At 20% share pay this is ₹1,30,000, at 50% ₹1,45,000, and at 100% ₹1,70,000. At 0% there is no difference. Do not treat this adjusted measure as reported EBIT or as net profit. Keeping all other operating items fixed isolates the payment mix; no projected equity value, share count or revised cash statement is implied.',
        'Swiggy consolidated FY 2025–26 share-based pay ₹966 cr appears in the cash flow reconciliation (PDF p. 119). Its reported net loss is ₹4,154 cr (p. 118); Cast derived operating loss is ₹4,448 cr, on that income statement basis. Adjusted EBITDA is −₹2,871 cr (p. 35), with definition and multiple exclusions on p. 28, not just its share compensation. A simple counterfactual operating profit add-back would be −₹3,482 cr (−₹4,448 + ₹966). That does not reproduce or purport to explain Swiggy’s own Adjusted EBITDA. The cash flow add-back identifies a noncash expense; omitting the cost from operating profit ignores compensation in shares.',
      ],
    },
    {
      id: 'leases-as-debt',
      title: 'A shop lease creates years of fixed commitments like a loan',
      label: 'Leases as debt',
      explanation: [
        'Kiran Bakes did not buy its shop. It signed a lease allowing it to use the shop for several years. Rent is not something it can decide to pay only if enough customers come in. The contract commits the business to payments even in a slow year. That is why we count a lease obligation with borrowing when assessing debt.',
        'The closing balance sheet has ₹1,20,000 of bank debt and ₹1,00,000 of lease debt. These are the recorded principal balances; they already include the pieces due in the next year. The corresponding right to use the shop is an asset, as you saw in the Lesson on what the company owns. In FY 2025–26 Kiran paid ₹20,000 of lease principal and recorded another ₹20,000 of lease interest expense. Paying down the lease balance is not the same as clearing its annual interest charge.',
        'Recall the debt share from the last Lesson. Include the lease and the bakery has ₹2,20,000 of gross debt against ₹4,50,000 of gross capital (debt plus book equity). Exclude the lease and the numerator falls to ₹1,20,000 and capital on that narrower definition to ₹3,50,000. The apparent debt share falls from 48.89% to 34.29%. Compare the debt-to-EBITDA multiple under the same two definitions, too.',
        'Switch the lease inclusion in the Widget. No lease payment happened when you clicked the switch. The balance sheet still records the obligation and the company still owes the money for its use of the shop. Notice which measures move and which stay steady. This example changes only which debt balances we include in our ratios, not how the company prepared its accounts.',
        'Interest cover uses the recorded ₹30,000 interest expense and operating profit of ₹1,20,000; changing only a debt total cannot change this ratio of 4 times. Nor does this switch remove the next lease instalment from the obligations due within a year. The bakery’s current and simplified quick ratios still use all current liabilities. A rule that hid the lease in every measure would make a borrower and a lessee harder to compare.',
        'Look at Trent. Its closing balance sheet shows around ₹500 crore of borrowings and ₹2,061 crore of lease liabilities. A reader who stopped at the borrowings line would miss most of its recorded debt. Check both debt ratios, with and without leases. Locate the current and non-current lease balances on the linked page. Add them only once. The calculation does not require us to estimate a new value for the future lease payments, as the balance sheet already gives a recorded amount.',
        'Ask what else is still committed when you read a number labelled “debt” in an annual report. Different ways of funding an asset can change the names of entries in the books. Comparing businesses on a consistent basis helps uncover those obligations; it does not cancel them, or tell you whether the business can meet them on its own.',
      ],
      widget: {
        kind: 'misleading-numbers',
        variant: 'lease',
        title: 'Leaving out leases understates debt',
        setup: 'Count bank borrowing alone, or count bank borrowing and the lease. The recorded obligations, cash and interest expense do not change.',
      },
      checkpoint: {
        question: 'A bakery has ₹1,40,000 bank debt, ₹70,000 lease debt and ₹2,10,000 equity. Including leases, what is the gross debt share of its book capital?',
        answers: [
          { id: 'only-bank', text: '40%' },
          { id: 'both-debts', text: '50%' },
          { id: 'debt-over-equity', text: '100%' },
        ],
        reasons: [
          { id: 'all-funding', text: 'The bank and the lease both bring fixed commitments. Add their debt balances and divide by that same total plus equity.' },
          { id: 'shop-is-rent', text: 'The leased shop is part of operations, so its debt does not belong with borrowing.' },
          { id: 'owner-base-only', text: 'Only the equity contributed by owners counts towards the total capital.' },
        ],
        correct: { answer: 'both-debts', reason: 'all-funding' },
        hint: 'The debt part of the denominator must use the same debt total as the numerator. Add the lease to bank debt before adding equity to build capital.',
      },
      notes: [
        'The toggled interpretation of Kiran’s FY 2025–26 closing amounts uses book equity ₹2,30,000, bank loan ₹1,20,000 and lease debt ₹1,00,000, each debt balance inclusive of current portions. With leases included: debt ₹2,20,000; gross capital ₹4,50,000; debt share 48.89%; gross debt/EBITDA 1.22×. Bank-only: debt ₹1,20,000; gross capital ₹3,50,000; debt share 34.29%; debt/EBITDA 0.67×. EBITDA holds at ₹1,80,000 (₹1,20,000 operating profit plus ₹60,000 D&A). Interest cover stays 4×, cash ₹1,30,000, current ratio 2.2×, quick ratio 1.8×. Do not remove interest on a lease merely because the toggle omits its balance from the debt measure. The cash obligation and total reported liabilities are unchanged.',
        'Trent FY 2025–26 PDF p. 213: closing borrowings ₹500 cr, current plus non-current lease liabilities ₹2,061 cr (approximately ₹854.56 + ₹1,206.80 cr), book equity ₹7,108 cr, EBITDA ₹3,673 cr (₹2,312 cr operating profit + ₹1,361 cr D&A), interest ₹168 cr. Bank-only debt share 6.57%, all-debt share 26.49%; debt-to-EBITDA rises from about 0.14× to 0.70×. Interest cover holds about 13.76×. Current ratio 1.26× and simplified quick ratio 0.55× hold on the same reported current assets ₹4,058 cr, inventory ₹2,289 cr and current liabilities ₹3,211 cr. These are classification scenarios on the frozen books rather than changes to lease accounting or cash payments.',
      ],
    },
    {
      id: 'research-as-investment',
      title: 'Spending on research can help earn sales for many years',
      label: 'Research as investment',
      explanation: [
        'Kiran Bakes spent ₹30,000 this year testing recipes and improving how it makes bread. Some experiments were useful, others failed. The costs all went into that year’s operating expenses, but the recipes that work may help the bakery earn sales for several years. Compare that with buying an oven, whose cost is spread across its useful years. The spending on the work of discovering the recipes and that on the oven may both aim at future sales.',
        'Research is less certain: the bakery cannot point to an unfinished experiment as proof of a valuable asset. The accounts often charge such spending to expenses as it is incurred. We want to explore an additional way to compare the business’s profitability, not assert that the value of a recipe equals the money spent trying it out. Suppose we treat recurring spending on research that the books expensed as an investment, using an assumed number of years of benefit. We can see both how operating profit and the recorded capital would change in that alternative view.',
        'Kiran has five years of recipe development spending: ₹10,000, ₹10,000, ₹20,000, ₹20,000 and ₹30,000 from earliest to latest. First set the years of benefit to one. Each year’s spending is then used up the same year; no research asset remains. Operating profit, total assets and returns match the original accounts. Now suppose spending is useful for two years. In this illustration an equal part is charged each year, starting in the year of spending. This is called amortisation, like depreciation for something that is not a physical asset.',
        'The charge this year under the two-year assumption is half of last year’s ₹20,000 plus half of this year’s ₹30,000, or ₹25,000. The remaining research asset at the end of the year is half of this year’s spending, ₹15,000. Last year’s spending has now been fully charged, and the older spending was fully charged in earlier years. Replace this year’s original ₹30,000 expense with the ₹25,000 charge. Operating profit rises by ₹5,000 and closing assets rise by ₹15,000.',
        'For this illustrative recasting, put the uncharged research cost into assets and add the same amount to closing equity, with other reported balances fixed. No extra cash came in and none of the spending is reversed. The bakery’s sales of ₹6,00,000 are unchanged, and we can recalculate the ratios from earlier Lessons. Its operating margin rises from 20% to about 20.83%. Using the same illustrative operating tax assumption of 20% and the closing gross capital definition from Lesson 9, the return compares ₹1,00,000 of after-tax operating profit with the new ₹4,65,000 of capital.',
        'Try five years next. Calculate the charge for this year using one fifth of each of the last five years of spending. Check the Widget, then inspect how much of each year’s investment remains to be used up. Predict the direction of the operating margin and of the return on all capital separately. The margin rises, but the new capital figure rises too, so the return need not rise. A business that looks better on one profit measure need not be using its invested money more productively.',
        'Open the Cast comparison for Sun Pharma, which reports five years of spending on research and development (R&D). Use the disclosed expense-only spending rather than the total research bill: part of that total was already treated as investment, and we do not want to count it twice. This annual series is in ₹ crore and describes Sun’s own research programme, not the bakery’s recipes. Apply the same life of five years and compare its before and after operating margin and return. Does the return change in the same direction as operating profit?',
        'Neither the original charge nor our illustrative research asset is a measurement of how valuable the future discoveries will be. Try shortening the assumed life again to see how sensitive the comparison is. A different life may be more appropriate for a different business or product. We kept the original statement available and made the assumption visible. Changing the treatment changes the way we read the numbers, not what the company earned in cash or what the market would pay for the research.',
      ],
      widget: {
        kind: 'misleading-numbers',
        variant: 'research',
        title: 'Spread research costs across useful years',
        setup: 'Choose a useful life for research and spread each year’s expense in equal charges, starting in the spending year. Compare profit, assets and returns.',
        years: { min: 1, max: 5, step: 1, initial: 1 },
      },
      checkpoint: {
        question: 'A new bakery spends ₹24,000 on recipe research last year and ₹36,000 this year, with no earlier research. It assumes a two-year useful life, charging half of each spending amount each year starting immediately. Its original operating profit this year was ₹84,000. What are its recast operating profit and closing research asset?',
        answers: [
          { id: 'use-only-current', text: '₹1,02,000 profit and ₹18,000 research asset' },
          { id: 'use-both-years', text: '₹90,000 profit and ₹18,000 research asset' },
          { id: 'all-as-asset', text: '₹1,20,000 profit and ₹60,000 research asset' },
        ],
        reasons: [
          { id: 'no-old-charge', text: 'The amount spent last year was charged in the original books, so count only the current spending in the new charge.' },
          { id: 'both-cohorts', text: 'Replace the current ₹36,000 expense with a charge of ₹12,000 from last year and ₹18,000 from this year. Only half the newest spending remains uncharged.' },
          { id: 'no-amortisation', text: 'All research should be added to the assets and its cost should never reduce operating profit.' },
        ],
        correct: { answer: 'use-both-years', reason: 'both-cohorts' },
        hint: 'Under the stated assumption, last year’s spending receives its second and final charge this year. This year’s spending receives the first of its two charges. Only the portion still to be charged belongs in the research asset.',
      },
      notes: [
        'Kiran Bakes research expense series FY 2021–22 to 2025–26: ₹10,000, ₹10,000, ₹20,000, ₹20,000, ₹30,000. Life N is 1–5. Straight-line annual charge on each active spending cohort = spend/N, starting immediately in spending year. For a cohort aged k years at closing (newest k=0), remaining asset = spend × max(0, N−1−k)/N. Only last N cohorts contribute to the current charge; the oldest active one has zero remaining asset. Current EBIT = reported EBIT + latest eligible research expense − total current amortisation; closing assets and closing equity each rise by the research asset. Gross invested capital = original closing equity + all borrowing including lease + research asset. Operating margin = EBIT/sales; all-capital return = EBIT × 0.8 / closing gross invested capital, using Lesson 9’s illustrative 20% operating tax rate (not company-reported effective tax). This simplified analysis holds actual cash, sales and other inputs fixed and omits any tax/balance sheet recasting beyond the specified adjustment.',
        'Kiran baseline at life 1: charge ₹30,000, research asset ₹0, EBIT ₹1,20,000, total assets ₹5,00,000, gross capital ₹4,50,000, operating margin 20%, all-capital return 21.33%. Life 2: charge ₹25,000, research asset ₹15,000, EBIT ₹1,25,000, gross capital ₹4,65,000, margin 20.83%, return 21.51%. Life 3: charge ₹23,333.33, research asset ₹26,666.67, EBIT ₹1,26,666.67, gross capital ₹4,76,666.67, margin 21.11%, return 21.26%. Life 5: charge ₹18,000, research asset ₹46,000, EBIT ₹1,32,000, total assets ₹5,46,000, gross capital ₹4,96,000, margin 22%, return 21.29%. The rise in EBIT is not independently evidence of improved efficiency. Maintain precision internally; rounded operands may have a small display gap.',
        'Sun Pharma (consolidated PDF p. 7) expense-only revenue research & development excluding depreciation FY 2021–22 through 2025–26 in ₹ crore: ₹2,132.50; ₹2,307.70; ₹3,127.70; ₹3,154.20; ₹3,474.10. These are report amounts in ₹ million divided by ten. Total R&D expenditure includes capital spending and is not appropriate here. Baseline uses frozen whole-crore sales ₹58,462 cr and operating profit ₹14,794 cr (p. 242), closing total assets ₹1,08,785 cr (p. 240), book equity ₹83,880 cr, borrowing ₹4,082 cr and lease debt ₹546 cr (p. 241), gross capital ₹88,508 cr. Baseline operating margin ≈25.31%, all-capital return at illustrative 20% operating tax ≈13.37%. At life five amortisation ₹2,839.24 cr, research asset ₹6,384.42 cr, increment to EBIT ₹634.86 cr, adjusted EBIT ₹15,428.86 cr, adjusted total assets ₹1,15,169.42 cr, gross capital ₹94,892.42 cr, operating margin ≈26.39%, all-capital return ≈13.01%. The reported income statement and balance sheet figures remain frozen, and the research asset is not a valuation or prediction of eventual research success.',
      ],
    },
  ],
  review: {
    title: 'Read the reported numbers and the choices behind them',
    paragraphs: [
      'The accounts are a record of a business, and choices about what to record and how to group it affect the measures we read. Compare accounting tax expense with its matching profit before tax, keeping the legal tax benchmark separate. Recognise that both cash and shares pay for people’s work. Count recorded lease liabilities with borrowings when comparing debt. If you spread an originally expensed cost over years of assumed benefit, revisit both the profit and the capital supporting that profit.',
      'Work through a new bakery’s accounts. Its sales are ₹4,00,000, operating profit ₹80,000, interest ₹10,000, other income zero and tax expense ₹12,600. Its operating costs include ₹9,000 of employee share pay and ₹24,000 of recipe research expense. Closing book equity is ₹1,40,000, bank debt ₹80,000 and lease debt ₹20,000. Last year it spent ₹12,000 on research and it had no earlier research spending. Use the original books as the starting point for each of the following questions.',
      'Work out its effective tax rate, operating margin, and gross debt as a share of capital. Next, someone shows you an operating profit measure that adds back the share pay, and a debt-share measure that omits the lease. Calculate those two measures. What would you want that person to disclose when comparing the bakery with another business?',
      'Now assume the research costs help produce sales for two years and amortise both years equally starting in the year of spending. Calculate this year’s amortisation, the closing research asset, the recast operating profit, and sales margin. Find the all-capital return under the original and the recast view, holding the illustrative operating tax rate at 20% even if the recorded tax expense in the problem gave a different rate.',
      'Check your answers: pre-tax profit is ₹70,000, tax rate 18%, operating margin 20% and gross debt share 41.67%. The share pay add-back would show ₹89,000 of operating profit and the debt share excluding the lease is 36.36%. Under the two-year research assumption, the annual charge is ₹18,000, the research asset ₹12,000, operating profit ₹86,000 and operating margin 21.5%. Gross capital rises from ₹2,40,000 to ₹2,52,000; after-tax operating profit on our illustrative basis rises from ₹64,000 to ₹68,800. The return moves from 26.67% to 27.30%. These changes in measures do not describe new cash coming into the business.',
      'Return to the Cast. Pick one tax comparison, open the source report and explain which profit figure you divided by. Find the share pay disclosure, lease liability lines and research spending series in their respective reports. Say which figure in each case was reported, which was calculated, and which depended on your choice. This concludes the accounting Lessons in Topic 1. You can now find your bearings in the three financial statements, compare businesses by their ratios, and recognise when those ratios need a closer look.',
    ],
  },
} satisfies LessonDefinition;
