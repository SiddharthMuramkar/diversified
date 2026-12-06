// The Topic catalogue: the single source for every Topic and Lesson.
// To add a Lesson, add one entry to `content` below. Numbers come from position, so nothing else changes.

export type LessonStatus = 'Available' | 'In progress';

export type LessonEntry = {
  /** Permanent identity, used for saved progress. Never changes. */
  readonly id: string;
  /** The Lesson's part of its URL. Stable, so links survive reordering. */
  readonly slug: string;
  readonly title: string;
  readonly status: LessonStatus;
  readonly minutes?: number;
  /** Each goal completes the sentence "You'll be able to…". */
  readonly goals: readonly [string, string, string];
  readonly keyIdeas: readonly [string, ...string[]];
  /** Position within its Topic, starting at 1. */
  readonly number: number;
  readonly topicSlug: string;
  readonly topicNumber: number;
  readonly topicTitle: string;
};

export type TopicEntry = {
  /** Position in the catalogue, starting at 1. */
  readonly number: number;
  readonly slug: string;
  readonly title: string;
  /** Two or three sentences on what the Topic covers and why it matters. */
  readonly description: string;
  /** Each outcome completes the sentence "You'll be able to…". */
  readonly outcomes: readonly [string, ...string[]];
  readonly lessons: readonly LessonEntry[];
};

/** Every Topic in order, each with its number and its numbered Lessons. */
export function listTopics(): readonly TopicEntry[] {
  return topics;
}

export function findTopic(topicSlug: string): TopicEntry | undefined {
  return topics.find(({ slug }) => slug === topicSlug);
}

export function findLesson(topicSlug: string, lessonSlug: string): LessonEntry | undefined {
  return findTopic(topicSlug)?.lessons.find(({ slug }) => slug === lessonSlug);
}

/** The Lessons just before and just after this one on the whole path, crossing Topic boundaries. */
export function previousAndNext(lesson: LessonEntry): { previous: LessonEntry | undefined; next: LessonEntry | undefined } {
  const position = positionOf(lesson);
  return { previous: path[position - 1], next: path[position + 1] };
}

/** The first Available Lesson after this one on the path. */
export function nextAvailableLesson(lesson: LessonEntry): LessonEntry | undefined {
  const position = positionOf(lesson);
  return path.slice(position + 1).find(({ status }) => status === 'Available');
}

export function availableLessonCount(topicEntry: TopicEntry): number {
  return topicEntry.lessons.filter(({ status }) => status === 'Available').length;
}

/** The closest Available Lesson along the path. An Available Lesson is its own nearest; a tie goes to the earlier Lesson. */
export function nearestAvailableLesson(lesson: LessonEntry): LessonEntry | undefined {
  const position = positionOf(lesson);
  for (let distance = 0; distance < path.length; distance += 1) {
    const nearest = [path[position - distance], path[position + distance]].find((candidate) => candidate?.status === 'Available');
    if (nearest) return nearest;
  }
  return undefined;
}

function positionOf(lesson: LessonEntry): number {
  const position = path.findIndex(({ id }) => id === lesson.id);
  if (position < 0) throw new Error(`Lesson "${lesson.id}" is not in the Topic catalogue.`);
  return position;
}

type LessonContent = Omit<LessonEntry, 'number' | 'topicSlug' | 'topicNumber' | 'topicTitle'>;
type TopicContent = Omit<TopicEntry, 'number' | 'lessons'> & { readonly lessons: readonly LessonContent[] };

const content: readonly TopicContent[] = [
  {
    slug: 'numbers-and-stats',
    title: 'Numbers and stats',
    description:
      'Start by reading what a company owns, what it owes and how it earns and spends money. Then use chance, averages and spread to describe uncertain results and see how they move together.',
    outcomes: [
      'Read a company’s accounts and explain how profit, cash and debt fit together',
      'Use ratios to compare companies of different sizes',
      'Describe how likely a result is, what is typical and how widely results spread',
      'Tell whether two things tend to move together, and how strongly',
    ],
    lessons: [
      {
        id: 'company-accounts',
        slug: 'company-accounts',
        title: "What do a company's accounts tell you?",
        status: 'Available',
        minutes: 25,
        goals: [
          'Choose the statement that answers a question about a date or a period',
          'Read Trent’s audited consolidated balances, profit and cash bridge in ₹ crore',
          'Explain why profit and cash can diverge and what historical accounts cannot tell you',
        ],
        keyIdeas: [
          'A balance sheet is a snapshot on one date: on 31 March 2026, Trent held ₹11,728.58 crore in assets against ₹4,620.62 crore in liabilities and ₹7,107.96 crore in equity, including ₹2,289.01 crore in inventories.',
          'An income statement and cash flow statement measure flows over a year: Trent recorded ₹20,074.21 crore in revenue and ₹1,721.33 crore in total profit for FY 2025–26.',
          'Profit and cash move for different reasons: operations generated +₹2,667.62 crore, yet investing and financing outflows lowered cash by ₹57.11 crore to ₹281.36 crore.',
          'In a same-day ₹1,000 retail sale, delivery records revenue and merchandise cost, lowers inventory, and adds cash to operating cash flow — while historical statements alone establish neither market value nor future performance.',
        ],
      },
      {
        id: 'when-a-sale-counts',
        slug: 'when-a-sale-counts',
        title: 'When does a sale count?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Tell when an ordinary goods sale counts using control and delivery around a cutoff',
          'Distinguish trade receivables from customer advances using Trent’s consolidated disclosures',
          'Match merchandise cost to the related sale and separate supplier payment from cost',
        ],
        keyIdeas: [
          'Under Trent’s consolidated policy, an ordinary goods sale counts when control passes on delivery — in a hypothetical ₹100 order around a 31 March cutoff, shifting payment alone does not move revenue when delivery stays fixed.',
          'Delivery before payment creates a trade receivable, whereas payment before delivery creates an advance liability while unsold goods remain in inventory; at 31 March 2026, Trent reported ₹51.14 crore in net trade receivables and ₹6.69 crore in income received in advance.',
          'Merchandise cost is recognized alongside the related sale, not when a supplier is paid: for FY 2025–26, Trent’s ₹11,496.89 crore purchases of stock-in-trade less ₹232.18 crore inventory adjustment give a derived merchandise-cost subtotal of ₹11,264.71 crore.',
          'While ordinary retail goods recognize revenue at a point in time, some service or long-term contracts recognize revenue over time — and in a ₹100 order delivered on 2 April after a 30 March receipt, revenue and cost both wait until April.',
        ],
      },
      {
        id: 'reading-profit',
        slug: 'reading-profit',
        title: 'How do you read profit from top to bottom?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Follow sales down through gross profit, operating profit and net profit',
          'Say which costs each profit figure includes',
          'Check what a company leaves out of adjusted profit',
        ],
        keyIdeas: [
          'Gross profit is what remains after the cost of making the goods sold. If Kiran Bakes sells ₹1,000 of bread that cost ₹600 to make, gross profit is ₹400.',
          'Operating profit also counts the other costs of running the business. Take ₹150 of shop costs from ₹400 of gross profit and ₹250 remains.',
          'Net profit includes interest and tax. If the bakery earns ₹250 from operations and records ₹30 of interest and ₹40 of tax, net profit is ₹180.',
          'Adjusted profit leaves out items the company selects. If a ₹50 repair is added back to ₹180 of profit, check whether similar repairs turn up regularly before treating ₹230 as typical.',
        ],
      },
      {
        id: 'what-a-company-owns',
        slug: 'what-a-company-owns',
        title: 'What does a company own?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Read the balance sheet as a snapshot and check that both sides match',
          'Tell short-lived assets apart from assets a company uses for years',
          'Explain why the amount on the books can differ from today’s value',
        ],
        keyIdeas: [
          'A balance sheet is dated and must always balance. If Kiran Bakes has ₹80,000 in assets and owes ₹30,000 on that day, the remaining ₹50,000 is the owners’ equity.',
          'Some assets turn into cash or get used up soon, while others help the business for years. ₹2,000 of flour might be used this month, while a ₹24,000 oven can bake for years.',
          'An asset’s recorded amount and its selling price can differ. An oven carried at ₹12,000 after depreciation might sell for ₹9,000 today.',
          'Goodwill can arise when one business buys another. If the price is ₹50,000 and the identifiable assets are worth ₹40,000 after debts are deducted, the remaining ₹10,000 is goodwill in this simple purchase.',
        ],
      },
      {
        id: 'what-a-company-owes',
        slug: 'what-a-company-owes',
        title: 'What does a company owe, and what is left for its owners?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Distinguish everyday bills from money a company raises by borrowing',
          'Recognise loans, bonds and lease payments as financial commitments',
          'Explain how equity builds up and why its recorded amount differs from market value',
        ],
        keyIdeas: [
          'A supplier bill comes from running the business. Kiran Bakes might owe ₹3,000 for flour it already received and separately owe ₹20,000 on a loan it took to buy an oven.',
          'Bank loans, bonds and leases can all create future payment commitments. A ₹20,000 bank loan or bond needs to be repaid, and a signed shop lease can commit the bakery to ₹4,000 a month.',
          'Owners’ equity records the money owners put in and profits kept in the business, among other changes. If the owners put in ₹30,000 and the bakery keeps ₹5,000 of profit, equity reaches ₹35,000 with no other changes.',
          'Equity on the books comes from recorded transactions, while a market price depends on what buyers expect. Buyers could offer ₹60,000 for the owners’ stake even though the books record equity of ₹35,000.',
        ],
      },
      {
        id: 'profit-and-cash',
        slug: 'profit-and-cash',
        title: 'Why is profit not the same as cash?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Follow the difference between profit and cash from running the business',
          'Explain how unpaid sales and stock tie up cash',
          'Show what happens to cash when suppliers are paid later',
        ],
        keyIdeas: [
          'The cash flow statement explains the change in cash over the period. If Kiran Bakes starts with ₹2,000, collects ₹700 and pays ₹400, it ends with ₹2,300.',
          'Some costs lower profit without taking cash that day. If profit is ₹900 after ₹100 of depreciation, adding back the depreciation gets you to ₹1,000 before any other cash adjustments.',
          'Unpaid sales and extra stock can both hold cash back. The bakery may record a ₹600 sale before collecting it and spend ₹200 on flour that it has yet to use.',
          'A supplier who lets you pay later helps you keep cash for now. If the bakery owes ₹300 for flour and pays next week, its cash today is ₹300 higher than if it paid immediately.',
        ],
      },
      {
        id: 'where-cash-goes',
        slug: 'where-cash-goes',
        title: "Where does a company's cash go?",
        status: 'Available',
        minutes: 25,
        goals: [
          'Find cash spent on assets that help the business in future years',
          'Read cash raised and repaid, and tell dividends apart from buybacks',
          'Compare how young and mature businesses use cash',
        ],
        keyIdeas: [
          'Cash spent on assets for future years appears under investing. If Kiran Bakes buys an oven for ₹24,000, that whole cash payment appears when it buys the oven.',
          'Borrowing brings cash in and repaying the amount borrowed sends cash out. A new ₹10,000 loan and a ₹3,000 principal repayment leave ₹7,000 more cash.',
          'Dividends pay cash to shareholders and buybacks pay shareholders who sell their shares back. Either way, a ₹2,000 payout takes ₹2,000 out of the company.',
          'A young business often needs to raise cash to grow, while an established one may have cash to return. A new bakery might raise ₹30,000 to get started, while an older bakery pays out ₹5,000 it can spare.',
        ],
      },
      {
        id: 'margins',
        slug: 'margins',
        title: 'How do you compare a large company with a small one?',
        status: 'Available',
        minutes: 25,
        goals: [
          'Put profits of different-sized companies on the same footing',
          'Work out gross, operating and net margins from sales and profit',
          'Explain what each margin tells you about the costs a company faces',
        ],
        keyIdeas: [
          'Dividing profit by sales lets you compare businesses of different sizes. A bakery earning ₹200 on ₹1,000 of sales keeps the same share as one earning ₹2,000 on ₹10,000.',
          'Gross margin is gross profit as a share of sales. If Kiran Bakes has ₹400 left from ₹1,000 of sales after making the bread, the gross margin is 40%.',
          'Operating margin shows the share of sales left after the costs of running the business. If operating profit is ₹250 on ₹1,000 of sales, the operating margin is 25%.',
          'Net margin shows the share of sales left after expenses including interest and tax. Net profit of ₹180 on ₹1,000 of sales gives a net margin of 18%.',
        ],
      },
      {
        id: 'return-on-capital',
        slug: 'return-on-capital',
        title: 'Is the business earning enough on the money put in?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Work out the return earned on owners’ equity and on all capital invested',
          'Measure how many rupees of sales each rupee invested supports',
          'Estimate how much a business might need to invest to grow sales',
        ],
        keyIdeas: [
          'Return on equity compares net profit with the owners’ recorded equity. If Kiran Bakes earns ₹3,000 in a year on average equity of ₹30,000, the return is 10%.',
          'Return on invested capital compares operating profit after tax with the capital invested in the business by owners and lenders. An after-tax operating profit of ₹4,000 on ₹50,000 of average invested capital is an 8% return.',
          'Capital turnover measures sales per rupee invested. A business with ₹1,00,000 of yearly sales and ₹50,000 invested makes ₹2 of sales per rupee.',
          'Growing sales often needs more money tied up in stock or equipment. At ₹2 of extra yearly sales per rupee invested, growing sales by ₹10,000 would take ₹5,000 more capital.',
        ],
      },
      {
        id: 'carrying-debt',
        slug: 'carrying-debt',
        title: 'Can the company carry its debt?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Work out what share of a company’s funding comes from debt',
          'Compare debt and interest bills with what the business earns',
          'Check what a company has on hand to cover bills due soon',
        ],
        keyIdeas: [
          'Debt as a share of capital tells you how much funding comes from borrowing. If Kiran Bakes has ₹20,000 of debt and ₹30,000 of equity, debt is 40% of the total.',
          'Comparing debt with yearly earnings puts the size of the loan in context. Debt of ₹20,000 is four times yearly earnings of ₹5,000 before interest, tax, depreciation and amortisation.',
          'Interest cover compares operating profit with the interest bill. ₹6,000 of operating profit covers ₹2,000 of interest three times.',
          'Compare assets available soon with bills due soon to judge the short-term cushion. If the bakery has ₹5,000 in cash and customer payments due soon against ₹4,000 in near-term bills, it has ₹1,000 to spare if customers pay on time.',
        ],
      },
      {
        id: 'misleading-numbers',
        slug: 'misleading-numbers',
        title: 'Where do reported numbers mislead?',
        status: 'Available',
        minutes: 30,
        goals: [
          'Compare the tax rate shown by the accounts with the rate in law',
          'Recognise pay in shares and leases as costs or commitments',
          'Explain how treating research as an investment changes reported profit',
        ],
        keyIdeas: [
          'The tax rate implied by the accounts can differ from the rate set in law. If the income statement reports ₹180 in tax on ₹1,000 of profit before tax, its effective rate is 18%.',
          'Pay in shares is a real cost even when no cash leaves. If Kiran Bakes pays its head baker ₹500 in shares, it has given up ₹500 of value for the baker’s work.',
          'A lease is a debt-like commitment because the payments are due regardless of sales. A lease promising ₹4,000 a month creates a bill the bakery must allow for even in a slow month.',
          'Research can help a company earn money for years even when the entire cost appears this year. Counting ₹1,200 of recipe research over three years instead would put ₹400 a year against profit in this illustration.',
        ],
      },
      {
        id: 'probability',
        slug: 'probability',
        title: 'How do you put a number on chance?',
        status: 'In progress',
        goals: [
          'Describe how likely something is with a number between 0% and 100%',
          'Work out the chance of two unrelated things both happening',
          'Weigh each possible result by its chance to find the result to expect on average',
        ],
        keyIdeas: [
          'A probability is a number from 0 (it cannot happen) to 1 (it is certain), and the chances of all the possible results add up to 1. A fair coin lands heads with a probability of 0.5, or 50%.',
          'When two things do not affect each other, multiply their chances to find the chance of both. Two heads in a row has a chance of 50% × 50%, which is 25%.',
          'The expected value is the average result you would get if you could repeat the same situation many times. A 50% chance of ₹100 and a 50% chance of nothing has an expected value of ₹50.',
        ],
      },
      {
        id: 'averages',
        slug: 'averages',
        title: 'What does an average hide?',
        status: 'In progress',
        goals: [
          'Work out the mean and the median of a set of numbers, and say when they differ',
          'Spot when one extreme value is pulling an average away from what is typical',
          'Work out a weighted average, where some values count for more than others',
        ],
        keyIdeas: [
          'The mean adds everything up and divides by the count. The median is the middle value when the numbers are lined up in order.',
          'One extreme value drags the mean but barely moves the median. Salaries of ₹20,000, ₹25,000, ₹30,000, ₹35,000 and ₹2,00,000 have a mean of ₹62,000 and a median of ₹30,000.',
          'A weighted average lets bigger pieces count for more. If 75% of your money earns 4% and 25% earns 12%, the whole earns 6%.',
        ],
      },
      {
        id: 'spread-of-outcomes',
        slug: 'spread-of-outcomes',
        title: 'How far from the average can things land?',
        status: 'In progress',
        goals: [
          'Describe a set of results by how widely they are scattered, not only by their average',
          'Read a standard deviation as the typical distance of a result from the average',
          'Explain why rare, extreme results deserve attention even when most results sit near the middle',
        ],
        keyIdeas: [
          'Two sets of results can share an average and feel completely different. Returns of 9%, 10% and 11% average 10%. So do returns of −20%, 10% and 40%.',
          'The standard deviation measures spread: roughly, how far a typical result sits from the average. A bigger number means a bumpier ride.',
          'A distribution is the full picture of which results are possible and how often each one turns up. Often most results crowd near the middle, with a few far out at the edges.',
        ],
      },
      {
        id: 'correlation',
        slug: 'correlation',
        title: 'Do two things move together?',
        status: 'In progress',
        goals: [
          'Read a correlation as a number from −1 to +1 and say what it means',
          'Tell apart things that move together, things that move in opposite directions, and things with no link',
          'Explain why two things moving together does not prove that one causes the other',
        ],
        keyIdeas: [
          'Correlation measures how closely two things move together. +1 means always in step, −1 means always opposite, and 0 means no steady link.',
          'Umbrella sales and raincoat sales rise and fall together. Umbrella sales and sunscreen sales tend to move in opposite directions.',
          'Moving together is not the same as causing. Ice cream sales and sunburn both rise in summer, but neither causes the other. The heat drives both.',
        ],
      },
    ],
  },
  {
    slug: 'basics-of-finance',
    title: 'Basics of finance',
    description:
      'See how money grows over time and work back from future payments to what they are worth today. Then look at what investors ask for in return for taking risk and how rates move bond prices.',
    outcomes: [
      'Work out how much money grows at a steady rate over several years',
      'Work out what a future payment, or a whole series of them, is worth today',
      'Explain how risk affects expected returns and how interest rates affect bond prices',
    ],
    lessons: [
      {
        id: 'compound-growth',
        slug: 'compound-growth',
        title: 'How does money grow on itself?',
        status: 'In progress',
        goals: [
          'Work out what an amount becomes after several years of growth at a steady yearly rate',
          'Explain why earning growth on past growth beats earning it on the starting amount alone',
          'Estimate how long money takes to double at a given yearly rate',
        ],
        keyIdeas: [
          'Compounding means each year’s growth is added to the pile, so the next year’s growth is worked out on a bigger amount.',
          '₹1,000 growing at 10% a year becomes ₹1,100 after one year and ₹1,210 after two. The second year also earns 10% on the first year’s ₹100.',
          'A quick estimate: divide 72 by the yearly rate in percent to get the years needed to double. At 8% a year, that is about 9 years.',
        ],
      },
      {
        id: 'present-value',
        slug: 'present-value',
        title: 'What is future money worth today?',
        status: 'Available',
        minutes: 10,
        goals: [
          'Work out what a payment due in one year is worth today',
          'Predict how a higher discount rate changes that value today',
          'Explain why the payment itself stays fixed while its value today moves',
        ],
        keyIdeas: [
          'Money today can grow, so a payment that arrives later is worth less than the same amount in hand now.',
          'The discount rate is the yearly growth you could earn elsewhere. To find the value today of a payment due in one year, divide it by 1 plus that rate.',
          'At 10%, ₹110 due in one year is worth ₹100 today. At a higher rate, less money today grows to the same ₹110, so the value today falls.',
        ],
      },
      {
        id: 'many-payments',
        slug: 'many-payments',
        title: 'What is a stream of payments worth today?',
        status: 'In progress',
        goals: [
          'Find the value today of a payment that is several years away',
          'Add up a series of future payments into one value today',
          'Explain why payments further in the future count for less',
        ],
        keyIdeas: [
          'Each extra year of waiting means one more round of discounting. At 10% a year, ₹121 due in two years is worth ₹100 today.',
          'A stream of payments is worth the sum of what each payment is worth today, taken one by one.',
          'The further away a payment is, the less it adds to the total. That is why the timing of money matters as much as the amount.',
        ],
      },
      {
        id: 'risk-and-return',
        slug: 'risk-and-return',
        title: 'Why does risk need a reward?',
        status: 'In progress',
        goals: [
          'Describe risk as the range of results an investment might deliver, good and bad',
          'Explain why people ask for a higher expected return before they accept more risk',
          'Split an expected return into a safe rate plus an extra reward for taking risk',
        ],
        keyIdeas: [
          'Risk means not knowing what you will end up with. The wider the range of possible results, the riskier the investment.',
          'Most people prefer a sure ₹100 to a coin flip between nothing and ₹200, even though both average ₹100. To take the coin flip, they want to be paid extra.',
          'That extra is called a risk premium: the expected return above what a safe investment, such as lending to the government, would pay.',
        ],
      },
      {
        id: 'bonds',
        slug: 'bonds',
        title: 'How does a bond work?',
        status: 'In progress',
        goals: [
          'Describe a bond as a loan that pays interest and then returns the amount lent',
          'Work out a bond’s price from the payments it promises',
          'Explain why bond prices fall when interest rates rise',
        ],
        keyIdeas: [
          'A bond is a loan you can buy and sell. The borrower pays regular interest, called coupons, and repays the amount borrowed, called the face value, on a set date.',
          'A bond’s price is the value today of all the payments it still owes.',
          'Those payments are fixed. When interest rates rise, new bonds pay more, so an older bond is only worth buying at a lower price.',
        ],
      },
    ],
  },
  {
    slug: 'corporate-finance-and-valuation',
    title: 'Corporate finance and valuation',
    description:
      'Every business keeps making three choices: what to invest in, how to pay for it, and what to do with the cash it earns. This Topic works through each choice, then uses them to answer a bigger question: what is the whole business worth? You will build a valuation from cash flows and check it against market prices.',
    outcomes: [
      'Judge whether a project is worth more than it costs',
      'Explain how a company pays for its plans, and what that money costs it',
      'Estimate what a business is worth from the cash it is expected to produce',
    ],
    lessons: [
      {
        id: 'project-decisions',
        slug: 'project-decisions',
        title: 'Is this project worth the money?',
        status: 'In progress',
        goals: [
          'Lay out a project as the cash it needs now and the cash it should bring in later',
          'Work out a project’s net present value: the value today of what comes in, minus what goes out',
          'Explain why a project should go ahead only when that number is above zero',
        ],
        keyIdeas: [
          'A project is a trade: cash out today for cash in later. To compare the two fairly, bring the later cash back to its value today.',
          'Net present value is what is left after subtracting the cost from the value today of the cash a project brings in. Spend ₹100 for cash worth ₹120 today, and the net present value is ₹20.',
          'A positive net present value means the project earns more than the money could earn elsewhere at similar risk.',
        ],
      },
      {
        id: 'cost-of-capital',
        slug: 'cost-of-capital',
        title: 'What does a company’s money cost?',
        status: 'In progress',
        goals: [
          'Explain why money from lenders and money from owners both come at a cost',
          'Blend the cost of each into one rate for the whole company',
          'Use that rate as the bar a new project has to clear',
        ],
        keyIdeas: [
          'Lenders expect interest. Owners expect a return on their shares. Both are the price a company pays for using their money.',
          'The cost of capital is the weighted average of the two. A company funded half by loans at 8% and half by owners who expect 14% has a cost of capital of 11%.',
          'Owners take more risk than lenders because they are paid last, so their money costs more.',
        ],
      },
      {
        id: 'debt-or-equity',
        slug: 'debt-or-equity',
        title: 'Should a company borrow or sell shares?',
        status: 'In progress',
        goals: [
          'Compare raising money by borrowing with raising it by selling a share of the business',
          'Explain how borrowing can lift returns for owners and also deepen their losses',
          'Describe what makes too much debt dangerous',
        ],
        keyIdeas: [
          'Debt is a promise: fixed payments, whatever happens. Equity is a share: owners get what is left, which may be a lot or nothing.',
          'Borrowing magnifies results. Owners put in ₹50, borrow ₹50, and the business grows 20% to ₹120. Leaving interest aside, repaying the ₹50 leaves the owners ₹70, a 40% gain. A 20% fall would leave them ₹30, a 40% loss.',
          'Interest must be paid in bad years too. A company that cannot pay can lose control of the business to its lenders.',
        ],
      },
      {
        id: 'returning-cash',
        slug: 'returning-cash',
        title: 'What should a company do with spare cash?',
        status: 'In progress',
        goals: [
          'List the choices a company has for cash it does not need right now',
          'Explain when keeping cash in the business beats handing it back to owners',
          'Compare a dividend with a share buyback',
        ],
        keyIdeas: [
          'Cash a company earns belongs to its owners. The company can reinvest it, hold it, or hand it back.',
          'Reinvesting makes sense only when the company can earn more on the cash than its owners could elsewhere at similar risk.',
          'A dividend pays cash to every shareholder. A buyback uses cash to purchase the company’s own shares, so the owners who stay each hold a larger slice.',
        ],
      },
      {
        id: 'discounted-cash-flow',
        slug: 'discounted-cash-flow',
        title: 'What is a whole business worth?',
        status: 'In progress',
        goals: [
          'Describe the value of a business as the value today of all the cash it will produce',
          'Build a simple valuation from forecast cash flows and a discount rate',
          'Explain why two careful people can value the same business differently',
        ],
        keyIdeas: [
          'A business is worth the cash it can hand to its owners over its life, with each future amount brought back to its value today.',
          'This approach is called discounted cash flow. It needs three inputs: how much cash, when it arrives, and how risky it is.',
          'Every input is a forecast, so a valuation is an estimate with a range around it, never a single certain number.',
        ],
      },
      {
        id: 'growth-and-value',
        slug: 'growth-and-value',
        title: 'How much is growth worth?',
        status: 'In progress',
        goals: [
          'Show how a faster growth rate changes what a business is worth',
          'Explain why growth adds value only when it earns more than it costs',
          'Describe why much of a growing company’s value comes from years far in the future',
        ],
        keyIdeas: [
          'Growth is not free. To grow, a company must put cash back into the business instead of paying it out.',
          'Growth adds value only when the reinvested cash earns more than the cost of capital, the return that lenders and owners expect. Growth that earns less leaves owners poorer, however fast sales rise.',
          'No company grows quickly forever. A valuation has to say when fast growth fades and what steady pace follows.',
        ],
      },
      {
        id: 'price-multiples',
        slug: 'price-multiples',
        title: 'How do you compare the prices of two companies?',
        status: 'In progress',
        goals: [
          'Read a price-to-earnings ratio as the price paid for each rupee of yearly profit',
          'Compare two companies fairly by scaling their prices to something they share',
          'Explain why a low ratio can signal a bargain or a problem',
        ],
        keyIdeas: [
          'A share price alone says nothing. A ₹2,000 share is not more expensive than a ₹200 share until you know what each one buys.',
          'A multiple divides price by a measure of the business, such as profit. A share at ₹200 in a company earning ₹10 a share each year trades at 20 times earnings.',
          'Multiples differ for a reason. Faster growth, lower risk and better use of cash all justify a higher multiple, so a low one can mean a bargain or a business in trouble.',
        ],
      },
    ],
  },
  {
    slug: 'diversification',
    title: 'Diversification',
    description:
      'Diversification means spreading money across investments that do not all rise and fall together. This Topic shows, with numbers you can move yourself, why a mix can be steadier than any one of its parts. It is where the whole path has been heading.',
    outcomes: [
      'Work out the return and the risk of a mix of investments',
      'Explain why spreading money across investments that move differently lowers risk',
      'Spot hidden concentration, where too much depends on one company, industry or country',
    ],
    lessons: [
      {
        id: 'portfolio-weights',
        slug: 'portfolio-weights',
        title: 'What is a portfolio made of?',
        status: 'In progress',
        goals: [
          'Describe a portfolio by the share of money held in each investment',
          'Work out a portfolio’s return from the returns of its parts',
          'Explain how those shares drift as prices move, even when you do nothing',
        ],
        keyIdeas: [
          'A portfolio is everything you have invested, taken together. Each investment’s weight is its share of the total, and the weights add up to 100%.',
          'A portfolio’s return is the weighted average of its parts. With 60% in an investment that gains 10% and 40% in one that gains 5%, the portfolio gains 8%.',
          'Weights drift. When one investment rises faster than the rest, it becomes a bigger share of the portfolio.',
        ],
      },
      {
        id: 'volatility',
        slug: 'volatility',
        title: 'How bumpy is one investment?',
        status: 'In progress',
        goals: [
          'Describe an investment’s risk by how much its returns swing from year to year',
          'Read volatility as the standard deviation of returns',
          'Compare two investments by their swings as well as their average returns',
        ],
        keyIdeas: [
          'Volatility is the name for how widely an investment’s returns swing around their average. It is measured with the standard deviation.',
          'An investment that averages 10% a year with a volatility of 20% will often land anywhere between a 10% loss and a 30% gain, and sometimes well outside that range.',
          'A higher average return usually comes with bigger swings. Looking at the return alone tells half the story.',
        ],
      },
      {
        id: 'two-investments',
        slug: 'two-investments',
        title: 'Why are two investments calmer than one?',
        status: 'In progress',
        goals: [
          'Work out the risk of a portfolio that holds two investments',
          'Explain why that risk is usually lower than the average risk of the two',
          'Show how a lower correlation between the two makes the mix steadier',
        ],
        keyIdeas: [
          'When two investments do not move in step, one often holds up while the other falls. Their swings partly cancel out.',
          'Returns average, but risk does not. The return of a mix is the weighted average of its parts. Its risk is lower than the weighted average unless the two move perfectly together.',
          'Correlation sets the size of the benefit. Split money equally between two investments that each have a volatility of 20%. At a correlation of +1 the mix has a volatility of 20%, at 0 about 14%, and at −1 it falls to zero.',
        ],
      },
      {
        id: 'how-many-investments',
        slug: 'how-many-investments',
        title: 'How many investments are enough?',
        status: 'In progress',
        goals: [
          'Show how risk falls as more investments are added to a portfolio',
          'Explain why each new investment helps less than the one before',
          'Describe why holding many similar investments is not the same as being diversified',
        ],
        keyIdeas: [
          'The first few additions do most of the work. Going from one investment to ten removes far more risk than going from ten to a hundred.',
          'Number alone is not enough. Ten companies in the same industry tend to fall together, so they behave more like one investment than ten.',
          'Past a certain point, extra investments barely lower risk. What remains is the risk shared by the whole market.',
        ],
      },
      {
        id: 'market-risk',
        slug: 'market-risk',
        title: 'Which risk never goes away?',
        status: 'In progress',
        goals: [
          'Tell apart risk that belongs to one company from risk that hits the whole market',
          'Explain why diversification removes the first kind but not the second',
          'Describe why investors are rewarded only for the risk they cannot spread away',
        ],
        keyIdeas: [
          'Some risks belong to one company: a failed product, a factory fire, a lawsuit. Across many companies these surprises tend to cancel out.',
          'Other risks hit nearly everything at once: a shrinking economy, a jump in interest rates, a crisis. No amount of spreading within the market removes them.',
          'Because the risk of a single company can be spread away almost for free, the market pays no extra return for carrying it. The reward comes from bearing the risk everyone shares.',
        ],
      },
      {
        id: 'concentration',
        slug: 'concentration',
        title: 'What happens when too much sits in one place?',
        status: 'In progress',
        goals: [
          'Measure how much of a portfolio depends on its largest holdings',
          'Spot concentration that hides behind many names, such as one industry or one country',
          'Explain how a single large holding can decide the result of a whole portfolio',
        ],
        keyIdeas: [
          'Concentration means a large share of your money depends on one thing going right.',
          'If one share is 50% of a portfolio and its price halves, the whole portfolio drops 25%, however well the other half is spread.',
          'Concentration is easy to miss. Shares in your employer, a home in the same city and a job in the same industry can all depend on the same thing.',
        ],
      },
      {
        id: 'building-a-mix',
        slug: 'building-a-mix',
        title: 'How do you put a diversified mix together?',
        status: 'In progress',
        goals: [
          'Describe the main kinds of investment and how differently they tend to behave',
          'Explain how the split between them sets most of a portfolio’s risk',
          'Describe what rebalancing is and why it keeps a portfolio’s risk steady',
        ],
        keyIdeas: [
          'Shares, bonds, gold and cash respond differently to the same events. Mixing them spreads risk further than mixing many shares can.',
          'How money is split between these kinds of investment shapes a portfolio’s swings more than the choice of any single share.',
          'Rebalancing means moving money back to the split you chose after prices have shifted it, so the portfolio does not quietly grow riskier than you meant it to be.',
        ],
      },
    ],
  },
  {
    slug: 'money-in-the-real-world',
    title: 'Money in the real world',
    description:
      'Finance does not stay on paper. This Topic connects what you have learned to the world outside: how small changes in rates are counted, where money comes from, who sets interest rates, how politics reaches markets, and how companies are kept in check. It ends with reading financial news without getting lost.',
    outcomes: [
      'Follow a news story about interest rates, inflation or policy and say what it means for money',
      'Explain where money comes from and how a central bank influences it',
      'Describe how shareholders, boards and managers share control of a company',
    ],
    lessons: [
      {
        id: 'basis-points',
        slug: 'basis-points',
        title: 'What is a basis point?',
        status: 'In progress',
        goals: [
          'Convert between basis points and percent in either direction',
          'Explain why people in finance talk about small rate changes in basis points',
          'Work out what a change of a few basis points does to a loan or a return in rupees',
        ],
        keyIdeas: [
          'A basis point is one hundredth of one percent. So 100 basis points make 1%, and 25 basis points are 0.25%.',
          'Basis points remove a confusion. “Rates rose 1%” could mean from 8% to 9%, or from 8% to 8.08%. “Rates rose 100 basis points” can only mean from 8% to 9%.',
          'Small numbers matter on large amounts. On a ₹50,00,000 loan, 25 basis points is ₹12,500 of interest a year.',
        ],
      },
      {
        id: 'where-money-comes-from',
        slug: 'where-money-comes-from',
        title: 'Where does money come from?',
        status: 'In progress',
        goals: [
          'Explain how banks create new money when they make loans',
          'Describe what a central bank does that an ordinary bank cannot',
          'Link the amount of money in an economy to rising prices',
        ],
        keyIdeas: [
          'Most money is not notes and coins. It is numbers in bank accounts.',
          'When a bank makes a loan, it adds the amount to the borrower’s account. That deposit is new money that did not exist before.',
          'Inflation is a general rise in prices, which means each rupee buys less. It tends to follow when money grows faster than the goods and services there are to buy.',
        ],
      },
      {
        id: 'central-banks-and-interest-rates',
        slug: 'central-banks-and-interest-rates',
        title: 'Why do central banks move interest rates?',
        status: 'In progress',
        goals: [
          'Describe what a central bank’s policy rate is and who it reaches first',
          'Trace how a rate change reaches loans, savings and prices',
          'Explain why central banks raise rates to slow inflation and cut them to support growth',
        ],
        keyIdeas: [
          'A central bank, such as the Reserve Bank of India, sets the rate at which banks borrow from it. That rate ripples out to home loans, business loans and savings.',
          'Higher rates make borrowing dearer and saving more rewarding, so people and companies spend less and prices rise more slowly. Lower rates do the opposite.',
          'Rate changes also move markets. When rates rise, future payments are discounted more heavily, so the value today of bonds and shares tends to fall.',
        ],
      },
      {
        id: 'politics-and-markets',
        slug: 'politics-and-markets',
        title: 'How does politics move markets?',
        status: 'In progress',
        goals: [
          'Name the main ways government decisions reach companies and investors',
          'Explain why markets often move on what is expected, before anything has happened',
          'Tell a short-lived reaction to a headline apart from a lasting change in value',
        ],
        keyIdeas: [
          'Governments set taxes, spending, trade rules and regulation. Each one changes how much cash companies can earn, or how risky that cash is.',
          'Prices move on surprises. If everyone expects a policy, it is already in the price, and the market moves only when the outcome differs from what was expected.',
          'Uncertainty has a cost of its own. When rules might change, investors ask for a higher return to wait and see, which lowers prices today.',
        ],
      },
      {
        id: 'corporate-governance',
        slug: 'corporate-governance',
        title: 'Who keeps a company honest?',
        status: 'In progress',
        goals: [
          'Describe who owns a company, who runs it, and who watches over those who run it',
          'Explain why managers and owners can want different things',
          'Name the checks that protect smaller shareholders',
        ],
        keyIdeas: [
          'Shareholders own a company but do not run it day to day. They elect a board of directors, and the board appoints and oversees the managers.',
          'Managers decide how other people’s money is used. What suits them, such as a bigger company or higher pay, is not always what makes the business worth more to its owners.',
          'Good governance lines the two up: independent directors, honest accounts checked by outside auditors, and voting rights that let owners be heard.',
        ],
      },
      {
        id: 'reading-financial-news',
        slug: 'reading-financial-news',
        title: 'How do you read financial news?',
        status: 'In progress',
        goals: [
          'Separate what happened from someone’s opinion about what happens next',
          'Put a headline number in context by asking: compared with what, and over how long?',
          'Connect a story about rates, profits or policy to the ideas from earlier Topics',
        ],
        keyIdeas: [
          'A number means little without a comparison. A market index tracks a basket of shares in one number. “The index fell 500 points” sounds dramatic until you learn it started at 80,000, which makes it a fall of about 0.6%.',
          'News explains yesterday. Prices already reflect what is widely known, so a story that everyone has read rarely tells you what happens next.',
          'Most headlines come back to a few questions from earlier Topics: did the expected cash change, did the risk change, or did interest rates change?',
        ],
      },
    ],
  },
];

const topics: readonly TopicEntry[] = content.map((entry, topicIndex) => ({
  ...entry,
  number: topicIndex + 1,
  lessons: entry.lessons.map((lesson, lessonIndex) => ({
    ...lesson,
    number: lessonIndex + 1,
    topicSlug: entry.slug,
    topicNumber: topicIndex + 1,
    topicTitle: entry.title,
  })),
}));

const path: readonly LessonEntry[] = topics.flatMap(({ lessons }) => lessons);
