// Throwaway design fixtures. Original copy uses filing facts already reviewed in
// the Wayfinder; all example transactions are explicitly hypothetical.
export type PilotLesson = 'company-accounts' | 'when-a-sale-counts';

type Pilot = {
  position: string;
  title: string;
  introduction: string[];
  learnerQuestion: string;
  reply: string;
  widgetName: string;
  widgetHint: string;
  views: {
    label: string;
    readout: string;
    qualifier: string;
    details: [string, string][];
    explanation: string;
  }[];
  source: { title: string; href: string; context: string };
  checkpoint: { prompt: string; feedback: string };
  assessment: {
    prompt: string;
    options: [string, string, string];
    correct: number;
    feedback: string;
  }[];
};

export const pilots: Record<PilotLesson, Pilot> = {
  'company-accounts': {
    position: 'Lesson 1',
    title: 'What do a company’s accounts tell you?',
    introduction: [
      'Trent earned a profit in FY 2025–26, yet it ended the year with less cash. That can be true without a contradiction. The three financial statements answer different questions about the same business.',
      'Open the cash flow statement first. Then compare it with profit for the same year, and with the cash balance on the last day of that year.',
    ],
    learnerQuestion: 'If Trent was profitable, how can it have less cash?',
    reply: 'Profit compares revenue with related expenses. Operating cash flow looks at cash from the business’s day-to-day activity. Investing and financing can use more cash than operations bring in. Trent’s cash bridge lets you see that happen without treating profit as a cash receipt.',
    widgetName: 'Read Trent’s statements',
    widgetHint: 'Switch statements to see which number answers which question.',
    views: [
      {
        label: 'Cash flow',
        readout: '−₹57.11 crore',
        qualifier: 'Change in cash · year ended 31 March 2026',
        details: [
          ['Opening cash', '₹338.47 crore'],
          ['Operating activities', '+₹2,667.62 crore'],
          ['Investing activities', '−₹1,578.36 crore'],
          ['Financing activities', '−₹1,147.61 crore'],
          ['Exchange effect', '+₹1.24 crore'],
          ['Closing cash', '₹281.36 crore'],
        ],
        explanation: 'Operations brought in cash. Investing and financing together used more than that; the small exchange effect did not reverse the decline.',
      },
      {
        label: 'Balance sheet',
        readout: '₹2,289.01 crore',
        qualifier: 'Inventories · 31 March 2026',
        details: [
          ['Inventories', '₹2,289.01 crore'],
          ['Cash and cash equivalents', '₹281.36 crore'],
        ],
        explanation: 'Read these as balances on a date. They do not tell you how much inventory Trent sold during the year or what its shares are worth.',
      },
      {
        label: 'Income statement',
        readout: '₹1,721.33 crore',
        qualifier: 'Total profit · year ended 31 March 2026',
        details: [
          ['Revenue from operations', '₹20,074.21 crore'],
          ['Total profit for the year', '₹1,721.33 crore'],
        ],
        explanation: 'Revenue measures sales before related expenses. The resulting profit is a performance measure, not a count of cash collected.',
      },
    ],
    source: {
      title: 'Trent annual report, FY 2025–26',
      href: 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf?download=1#page=213',
      context: 'Audited consolidated accounts in ₹ crore. Balance sheet and profit and loss: PDF p. 213. Cash flow statement: PDF p. 215.',
    },
    checkpoint: {
      prompt: 'Which statement would you open to find out how much merchandise the company held on 31 March?',
      feedback: 'Open the balance sheet for inventories. The date matters: inventories there are a closing balance, not the goods sold during the year.',
    },
    assessment: [
      {
        prompt: 'DMart’s FY 2025–26 audited consolidated results list ₹5,900.64 crore of stock, ₹2,969.86 crore of profit and ₹3,466.74 crore of operating cash flow. Which reading distinguishes all three?',
        options: [
          'Stock is a balance on 31 March; profit and operating cash are both measures of cash collected during the year.',
          'Stock is a balance on 31 March; profit measures earnings for the year and operating cash flow tracks cash from operations over the year.',
          'Stock and operating cash are both balances on 31 March; only profit measures something that happened over the year.',
        ],
        correct: 1,
        feedback: 'The balance sheet is a snapshot. The other two statements cover the same period but describe different things: performance and movements of cash.',
      },
      {
        prompt: 'A learner reads ₹3,466.74 crore of annual operating cash flow in DMart’s audited results and says it is either the cash the group held at 31 March or the profit it earned. Which reply corrects both mistakes?',
        options: [
          'Operating cash flow is cash held on 31 March. Profit also measures a balance, but includes noncash items.',
          'Cash held is on the balance sheet. Profit and operating cash flow both measure operating cash over the year.',
          'Operating cash flow tracks cash from operations over the year. The balance sheet shows cash held on 31 March and the income statement shows profit for the year.',
        ],
        correct: 2,
        feedback: 'Using the same reporting period makes them comparable, not interchangeable. The cash flow statement tracks operating cash; the income statement measures earnings.',
      },
    ],
  },
  'when-a-sale-counts': {
    position: 'Lesson 2',
    title: 'When does a sale count?',
    introduction: [
      'A customer can pay on a different day from the one they receive their goods. For the ordinary goods sales we’re studying, Trent’s reporting policy turns on when the customer gains control of the goods.',
      'Try switching which event comes first at a reporting cutoff. The dates in the Widget are hypothetical; the policy and annual report are real. Some service contracts recognize revenue over time instead.',
    ],
    learnerQuestion: 'If cash arrived in March, why might the sale belong in April?',
    reply: 'If the customer still hasn’t gained control of the goods by 31 March, the cash can be an advance for something Trent still owes the customer. When delivery transfers control in April, the sale and the related merchandise cost belong in April.',
    widgetName: 'Delivery and payment',
    widgetHint: 'Change the event order around 31 March. These dates are examples, not Trent transactions.',
    views: [
      {
        label: 'Delivery first',
        readout: 'Revenue in March',
        qualifier: 'Hypothetical · delivery before payment',
        details: [
          ['28 March · delivery', 'Recognize revenue and related cost; record a receivable.'],
          ['31 March · cutoff', 'The customer still owes payment.'],
          ['4 April · payment', 'Collect cash, clear the receivable; no second sale.'],
        ],
        explanation: 'Control transfers in March. April is the month of collection, not a second month of revenue.',
      },
      {
        label: 'Payment first',
        readout: 'Revenue in April',
        qualifier: 'Hypothetical · payment before delivery',
        details: [
          ['28 March · payment', 'Collect cash and record an advance.'],
          ['31 March · cutoff', 'The company owes goods; unsold merchandise remains inventory.'],
          ['4 April · delivery', 'Recognize revenue and related cost; clear the advance.'],
        ],
        explanation: 'The cash receipt does not settle the obligation to deliver. Revenue follows control of the goods, not receipt of cash.',
      },
      {
        label: 'Same day',
        readout: 'Both in April',
        qualifier: 'Hypothetical · delivery and payment together',
        details: [
          ['31 March · cutoff', 'No delivery or payment in this example.'],
          ['4 April · delivery', 'Recognize revenue and related merchandise cost.'],
          ['4 April · payment', 'Record the cash receipt; nothing remains owed on this sale.'],
        ],
        explanation: 'Revenue and cash happen in the same period here because the events coincide, not because the accounting rule has changed.',
      },
    ],
    source: {
      title: 'Trent annual report, FY 2025–26',
      href: 'https://trentlimited.com/pages/agm-documents',
      context: 'See consolidated accounting policies, printed pp. 338–339. At 31 March 2026, Notes 10 and 12 show ₹51.14 crore of net trade receivables and ₹6.69 crore of income received in advance. Those balances are not the dates or amounts of an individual order.',
    },
    checkpoint: {
      prompt: 'If goods were delivered before 31 March but paid for in April, what is still owed at the cutoff?',
      feedback: 'The customer still owes the company payment. The receivable is an asset; collecting it later swaps the receivable for cash, without creating a second sale.',
    },
    assessment: [
      {
        prompt: 'DMart’s annual report distinguishes goods revenue from customer advances. Hypothetically, a customer pays on 29 March and takes control of the goods on 2 April. What happens at the March close?',
        options: [
          'Record a customer advance; recognize the sale and related merchandise cost in April, when control passes.',
          'Recognize March revenue because cash arrived, but recognize the merchandise cost in April.',
          'Record both revenue and merchandise cost in March because the customer has paid.',
        ],
        correct: 0,
        feedback: 'At the cutoff, DMart would still owe the goods. The advance is a liability until it delivers; delivery determines when the sale and related cost count.',
      },
      {
        prompt: 'DMart’s annual report also distinguishes trade receivables from goods revenue. Hypothetically, control passes on 30 March, with payment due on 5 April. What happens at the March close?',
        options: [
          'Keep the goods in inventory and recognize everything on the April payment date.',
          'Record a customer advance because cash is still due.',
          'Recognize March revenue and related cost and record a receivable; April collection does not create new revenue.',
        ],
        correct: 2,
        feedback: 'At the cutoff, the customer controls the goods and owes payment. Record revenue and the related cost in March. Collection in April clears the receivable.',
      },
    ],
  },
};
