import { kiranBakesEvents, kiranBakesScenarios } from '../kiran-bakes';
import type { LessonDefinition } from '../lesson-engine';

const { ovenPurchase } = kiranBakesEvents;
const { rivalPurchase } = kiranBakesScenarios;

export const companyAssetsLesson: LessonDefinition = {
  id: 'what-a-company-owns',
  version: 2,
  ideas: [
    {
      id: 'balance-sheet-snapshot',
      title: 'Read both sides on the same date',
      label: 'One date',
      explanation: [
        'The balance sheet tells you what a business owns and how that amount is split between what it owes and what is left for its owners. We call those three amounts assets, liabilities and equity. Those same assets are accounted for on the other side by the amounts owed and the owners’ equity.',
        'Read the date before reading the amounts. An income statement might cover a full year. A balance sheet dated 31 March shows the amounts recorded at the end of that day. A purchase on 1 April will belong to a later balance sheet.',
        'On 14 May, Kiran Bakes borrows for a new oven. Borrowing brings in an equal amount of cash and new debt. On 15 May, it buys the ₹1,00,000 oven. Paying from cash exchanges one asset for another. Try paying the full price from cash, then borrowing the full price. Check what happens to total assets, total liabilities and the owners’ equity. Then try the ₹60,000 loan the bakery actually took.',
        'Switch to the Cast. Find the date for Tata Steel, then read its assets and add its liabilities and equity. Try HDFC Bank next. The totals differ greatly, and the equality works the same way for both.',
      ],
      widget: {
        kind: 'company-assets',
        variant: 'snapshot',
        title: 'An oven purchase keeps both sides equal',
        setup: 'Kiran Bakes borrows on 14 May 2025 and buys a ₹1,00,000 oven on 15 May. Choose how much it borrows and compare the books around both events.',
        loan: { min: 0, max: ovenPurchase.cost, step: 10_000, initial: ovenPurchase.loan },
        castInitial: 'tata-steel',
      },
      checkpoint: {
        question: 'Kiran Bakes pays ₹25,000 from cash and takes a ₹75,000 loan for the oven. By how much do total assets rise across the two events?',
        answers: [
          { id: 'cost', text: '₹1,00,000' },
          { id: 'borrowed', text: '₹75,000' },
          { id: 'zero', text: '₹0' },
        ],
        reasons: [
          { id: 'exchange', text: 'The oven adds ₹1,00,000 to assets and the bakery uses ₹25,000 of its own cash.' },
          { id: 'outside', text: 'Loans affect a separate statement, so the balance sheet counts only the oven.' },
          { id: 'period', text: 'The oven affects total assets at year end, once the accounts cover the whole year.' },
        ],
        correct: { answer: 'borrowed', reason: 'exchange' },
        hint: 'Write the two changes to assets separately. Start with the full cost of the oven, then account for the bakery cash it used.',
      },
    },
    {
      id: 'current-and-longer-lived',
      title: 'Separate assets used soon from assets used for years',
      label: 'Asset types',
      explanation: [
        'Cash, stock the business expects to sell or use soon, and customer bills it expects to collect soon are current assets. As a first pass, think about cash and the next year. A business’s usual cycle of buying, selling and collecting can matter too.',
        'Kiran Bakes can use the cash in its account today. The flour will go into bread, and the cafés will pay their bills. The ovens and the shop fittings help the bakery serve customers over several years. That longer-lived group is called non-current assets in many reports.',
        'Sort five lines from the bakery’s year-end balance sheet. For each one, ask what the business expects to do with it. An oven might be sold tomorrow if the shop closed. The bakery groups it by how it expects to use it while it keeps baking.',
        'Compare the share of assets in each group for Tata Steel and Swiggy. Then choose HDFC Bank. A loan from the bank’s point of view is money customers owe the bank, so it belongs with the bank’s assets. Read its reported categories directly.',
      ],
      widget: {
        kind: 'company-assets',
        variant: 'sort',
        title: 'Sort the bakery’s assets',
        setup: 'Pick each of five lines from Kiran Bakes’ 31 March 2026 balance sheet and place it with cash and items used soon or with assets used for years.',
        castInitial: 'swiggy',
      },
      checkpoint: {
        question: 'A café owes Kiran Bakes ₹15,000 at year end and expects to pay next month. Where does the unpaid bill belong?',
        answers: [
          { id: 'longer', text: 'Longer-lived assets' },
          { id: 'cash', text: 'Cash' },
          { id: 'current', text: 'Current assets, as an unpaid customer bill' },
        ],
        reasons: [
          { id: 'promise', text: 'Expected payment next month makes the outstanding bill a near-term asset.' },
          { id: 'collected', text: 'Delivering the bread puts the amount in the bakery’s bank account.' },
          { id: 'repeat', text: 'A café that orders again and again makes the invoice a long-lived asset.' },
        ],
        correct: { answer: 'current', reason: 'promise' },
        hint: 'Think about when Kiran Bakes expects the money. Until then it has a bill to collect.',
      },
    },
    {
      id: 'recorded-cost',
      title: 'Read the recorded amount and the selling price separately',
      label: 'Book amounts',
      explanation: [
        'Start with what the company paid for a long-lived asset. For equipment that wears out, the company allocates some of that cost to each year of use. This is depreciation. Subtract all depreciation recorded so far from the purchase cost to get the carrying amount in our cost-based example.',
        'Kiran Bakes bought its older oven for ₹80,000. By the end of March 2026 it had counted ₹40,000 of depreciation, leaving ₹40,000 in the books. The bakery also holds a plot of land bought for ₹30,000. In this example the land has no depreciation and is still carried at cost.',
        'Type a low offer for the oven and a high offer for the plot. Try the reverse. Both offers change the amounts a buyer might pay. The Widget keeps the carrying amounts tied to cost and depreciation. Actual reporting can also reflect events such as a write-down, when an asset’s recorded amount has to be reduced.',
        'In the Cast, compare the cost, accumulated charge and carrying amount for Trent’s investment property. The company also gives a separate estimate of fair value. Find the amount that follows the cost calculation and compare it with the estimate. Switch to Swiggy to see its cost and carrying amount for property, plant and equipment.',
      ],
      widget: {
        kind: 'company-assets',
        variant: 'book',
        title: 'Buyer offers can move while book amounts hold',
        setup: 'Set offers for Kiran Bakes’ older oven and plot. Compare each offer with the amount carried in the 31 March 2026 books.',
        oven: { min: 0, max: 100_000, step: 5_000, initial: 35_000 },
        land: { min: 0, max: 150_000, step: 5_000, initial: 70_000 },
        castInitial: 'trent',
      },
      checkpoint: {
        question: 'A buyer offers ₹65,000 for the older oven. In the cost-based example, what carrying amount remains in the books?',
        answers: [
          { id: 'offer', text: '₹65,000' },
          { id: 'book', text: '₹40,000' },
          { id: 'cost', text: '₹80,000' },
        ],
        reasons: [
          { id: 'quote', text: 'The latest offer determines what the bakery records.' },
          { id: 'spent', text: 'The amount paid stays unchanged for all years the equipment is in use.' },
          { id: 'depreciated', text: 'The books still carry the original cost after subtracting depreciation to date.' },
        ],
        correct: { answer: 'book', reason: 'depreciated' },
        hint: 'Start with the original ₹80,000 and take away the cost already allocated to earlier use.',
      },
    },
    {
      id: 'goodwill-on-a-purchase',
      title: 'Find goodwill in the price of a business purchase',
      label: 'Goodwill',
      explanation: [
        'Suppose Kiran Bakes buys the whole of a rival bakery. It takes on the rival’s identifiable assets and liabilities, measured for the purchase. Deduct those liabilities from the identifiable assets to get identifiable net assets. In this simple purchase, any price above that amount is recorded as goodwill.',
        'The rival’s identifiable assets are measured at ₹1,10,000 and its liabilities at ₹30,000. That leaves ₹80,000 of identifiable net assets. At a price of ₹1,00,000 the purchase creates ₹20,000 of goodwill. Move the price down to ₹80,000 and up to ₹1,40,000. The assets and liabilities taken on are the same in all three cases.',
        'A parent company’s consolidated figures include the businesses it controls. Pull up Hindustan Unilever in the Cast and find its goodwill line. The figure comes from acquisition accounting. The price once paid and the performance since the purchase are separate questions.',
        'A bakery can build a strong reputation by serving good bread for years. That work alone creates no goodwill line in its own accounts. In a purchase, a balance may later be written down if it can no longer be supported.',
      ],
      widget: {
        kind: 'company-assets',
        variant: 'goodwill',
        title: 'A higher purchase price adds goodwill',
        setup: 'Try prices at or above the rival’s identifiable net assets. Hold the measured assets and assumed liabilities fixed as Kiran Bakes buys the entire rival.',
        price: { min: rivalPurchase.identifiableNetAssets, max: 140_000, step: 5_000, initial: rivalPurchase.price },
        castInitial: 'hindustan-unilever',
      },
      checkpoint: {
        question: 'Kiran Bakes pays ₹1,25,000 for the rival. The identifiable assets are measured at ₹1,10,000 and the liabilities at ₹30,000. What goodwill is recorded?',
        answers: [
          { id: 'gross-gap', text: '₹15,000' },
          { id: 'full-price', text: '₹1,25,000' },
          { id: 'premium', text: '₹45,000' },
        ],
        reasons: [
          { id: 'net-first', text: 'Deduct the liabilities from the identifiable assets, then subtract that net amount from the price.' },
          { id: 'only-assets', text: 'Goodwill is the price over the identifiable assets before liabilities.' },
          { id: 'price-alone', text: 'The purchase price becomes goodwill because the bakery bought a whole business.' },
        ],
        correct: { answer: 'premium', reason: 'net-first' },
        hint: 'Work out what is left after the rival’s liabilities are taken out of its identifiable assets. Compare the price with that remainder.',
      },
    },
  ],
  review: {
    title: 'Read what a company owns',
    paragraphs: [
      'Start with the date. The assets on that date equal the liabilities plus the owners’ equity. When Kiran Bakes funds an oven partly with a new loan, its overall assets and liabilities rise by the amount borrowed.',
      'Next read the asset groups. The near-term group covers cash, stock the business expects to use or sell soon, and bills it expects customers to pay soon. Equipment and fittings can serve the business for years. Banks use different reported categories.',
      'Ask how each amount was measured. Under the cost approach, the older oven is still carried at its original cost less depreciation and land stays at cost in this example. A business purchase can add goodwill when the price exceeds the identifiable net assets acquired.',
      'Pick a Cast company and try saying what its largest asset lines tell you. Read the date and units first. Then find one number the balance sheet leaves for you to investigate, such as what a buyer would offer for a plant today.',
    ],
  },
};
