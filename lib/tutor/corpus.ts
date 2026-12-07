import { listTopics } from '../catalogue';
import { TRENT_REVENUE_FILING } from '../pilot/trent-revenue';
import { getTrentStatement } from '../pilot/trent-accounts';

/**
 * Approved Tutor corpus for the two pilot Lessons: Trent Limited and Avenue Supermarts.
 * Short original Diversify notes only. Private study material, copied filing
 * excerpts, external textbooks/standards, SEC excerpts and assessment keys
 * never enter this list, the index or model requests.
 */

/** Lesson 1 identity, resolved from the catalogue. */
export const TUTOR_LESSON_ID = (() => {
  const lesson = listTopics()
    .flatMap((topic) => topic.lessons)
    .find(({ slug }) => slug === 'company-accounts');
  if (!lesson) throw new Error('Tutor Lesson is not in the Topic catalogue.');
  return lesson.id;
})();

export const TUTOR_LESSON2_ID = (() => {
  const lesson = listTopics().flatMap(topic => topic.lessons).find(({ slug }) => slug === 'when-a-sale-counts');
  if (!lesson) throw new Error('Sale timing Lesson is not in the Topic catalogue.');
  return lesson.id;
})();

export const EMBEDDING_MODEL = 'text-embedding-3-large' as const;
export const EMBEDDING_DIMENSIONS = 3072 as const;
export const TUTOR_MODEL = 'gpt-6.2-sol' as const;
export const TUTOR_REASONING_EFFORT = 'xhigh' as const;
export const TUTOR_CORPUS_REVISION = 'pilot-lessons-2026-12-07.1' as const;

export type PassagePermissions = {
  readonly link: boolean;
  readonly index: boolean;
  readonly sendToProvider: boolean;
  readonly display: boolean;
};

/** A passage cleared to be sent to the provider for one turn. */
export type SentPassage = CorpusPassage & { permissions: PassagePermissions };

export type CorpusPassage = {
  readonly id: string;
  readonly revision: string;
  readonly lessonId: string;
  readonly company: string;
  readonly issuer: string;
  readonly filingUrl: string;
  readonly filingLocator: string;
  readonly period: string;
  /** Four-digit year the passage reports on, e.g. '2026' for 31 March 2026. */
  readonly year: string;
  readonly scope: 'consolidated' | 'standalone';
  readonly units: string;
  readonly status: 'reported' | 'derived';
  readonly calculationInputs?: readonly string[];
  /** Exact supported figure in hundredths of a crore, when the note states one. */
  readonly figureCentiCrore?: number;
  readonly text: string;
};

const ALL_CLEARED: PassagePermissions = { link: true, index: true, sendToProvider: true, display: true };
const TRENT_AR = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf';
const DMART_RESULTS = 'https://nsearchives.nseindia.com/corporate/DMART_02052026170224_ASLOutcomeofBoardMeeting02052026.pdf';

const BASE = {
  revision: TUTOR_CORPUS_REVISION,
  lessonId: TUTOR_LESSON_ID,
  company: 'Trent',
  issuer: 'Trent Limited',
  scope: 'consolidated' as const,
  units: '₹ crore',
  permissions: ALL_CLEARED,
};

const DMART_BASE = { ...BASE, company: 'DMart', issuer: 'Avenue Supermarts Limited' };

const SALE_BASE = { ...BASE, lessonId: TUTOR_LESSON2_ID, year: '2026', status: 'reported' as const };
const DMART_SALE_BASE = { ...SALE_BASE, company: DMART_BASE.company, issuer: DMART_BASE.issuer };
const DMART_AR = 'https://api.dmartindia.com/corporate/content/file/v1/6/rvLE0R717OBzm1QTDEgeGFRi1784796038/Annual%20Report%202025-26.pdf';

export const TUTOR_CORPUS: readonly (CorpusPassage & { permissions: PassagePermissions })[] = [
  {
    ...BASE,
    id: 'trent-inventories-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 228901,
    text: 'Trent Limited held inventories of ₹2,289.01 crore at 31 March 2026. Inventories (merchandise stock) are the unsold goods on shelves and in warehouses on that date, shown on the consolidated balance sheet in ₹ crore. This is a stock: like taking a photograph of the merchandise still held at closing time. Counting everything brought in during the year would be a flow, not this closing position.',
  },
  {
    ...BASE,
    id: 'trent-inventories-2025',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2025',
    year: '2025',
    status: 'reported',
    figureCentiCrore: 204505,
    text: 'Trent Limited held inventories of ₹2,045.05 crore at 31 March 2025. Inventories (merchandise stock) are the unsold goods held on that date, shown on the consolidated balance sheet in ₹ crore.',
  },
  {
    ...BASE,
    id: 'trent-balance-sheet-snapshot-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed pp. 330–331)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'derived',
    figureCentiCrore: 1172858,
    calculationInputs: ['Total liabilities ₹4,620.62 crore', 'Total equity ₹7,107.96 crore'],
    text: 'A balance sheet is a snapshot on one date: what a company owned and owed at close. At 31 March 2026 Trent reported total assets of ₹11,728.58 crore, equal to the derived total liabilities of ₹4,620.62 crore plus total equity of ₹7,107.96 crore (consolidated, ₹ crore).',
  },
  {
    ...BASE,
    id: 'trent-cash-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 28136,
    text: 'Trent Limited held cash and cash equivalents of ₹281.36 crore at 31 March 2026, shown on the consolidated balance sheet in ₹ crore. Cash is money available on that date, separate from merchandise stock.',
  },
  {
    ...BASE,
    id: 'trent-profit-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Statement of profit and loss · PDF p. 213 (printed p. 331)',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 172133,
    text: 'For the year ended 31 March 2026, Trent Limited’s consolidated statement of profit and loss reports revenue from operations of ₹20,074.21 crore and total profit of ₹1,721.33 crore. Revenue measures sales before related expenses; profit measures the earnings left after expenses, including tax. These figures describe performance over the year rather than cash on one date.',
  },
  {
    ...BASE,
    id: 'trent-balance-sheet-snapshot-2025',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2025',
    year: '2025',
    status: 'derived',
    figureCentiCrore: 941964,
    calculationInputs: ['Total liabilities ₹3,836.28 crore', 'Total equity ₹5,583.36 crore'],
    text: 'Trent’s consolidated balance sheet at 31 March 2025 shows total assets of ₹9,419.64 crore, equal to the derived total liabilities of ₹3,836.28 crore plus total equity of ₹5,583.36 crore. Assets are resources controlled by the group; liabilities are obligations and equity is the remaining interest of owners. These are stocks at a reporting date, not quantities added up over the year.',
  },
  {
    ...BASE,
    id: 'trent-cash-2025',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2025',
    year: '2025',
    status: 'reported',
    figureCentiCrore: 33847,
    text: 'At 31 March 2025, Trent’s consolidated balance sheet reports cash and cash equivalents of ₹338.47 crore. This is money available at that close. It is not the year’s profit or total cash from operations.',
  },
  {
    ...BASE,
    id: 'trent-profit-2025',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Statement of profit and loss · PDF p. 213 (printed p. 331)',
    period: 'Year ended 31 March 2025',
    year: '2025',
    status: 'reported',
    figureCentiCrore: 153441,
    text: 'Trent’s consolidated income statement for the year ended 31 March 2025 reports revenue from operations of ₹17,134.61 crore and total profit of ₹1,534.41 crore. Revenue and profit are flows across the reporting period; they are not balances at the closing date.',
  },
  {
    ...BASE,
    id: 'trent-cash-bridge-2026',
    filingUrl: `${TRENT_AR}#page=215`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Cash flow · PDF p. 215 (printed pp. 334–335)',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'derived',
    figureCentiCrore: -5711,
    calculationInputs: [
      'Operating activities +₹2,667.62 crore',
      'Investing activities −₹1,578.36 crore',
      'Financing activities −₹1,147.61 crore',
      'Exchange effect +₹1.24 crore',
    ],
    text: 'Cash can fall even in a profitable year: the cash flow statement tracks actual cash movements, not earnings. In Trent’s consolidated year ended 31 March 2026, opening cash was ₹338.47 crore. Closing cash at 31 March 2025 was also ₹338.47 crore. Operating cash flow was +₹2,667.62 crore; investing cash flow was −₹1,578.36 crore; financing cash flow was −₹1,147.61 crore; the exchange effect was +₹1.24 crore. Adding these four reported lines gives a derived net cash change of −₹57.11 crore. Starting at opening cash and applying that change gives closing cash of ₹281.36 crore. Investing and financing outflows can absorb the cash earned by operations; profit and operating cash alone cannot determine closing cash.',
  },
  {
    ...BASE,
    id: 'trent-cash-bridge-2025',
    filingUrl: `${TRENT_AR}#page=215`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Cash flow · PDF p. 215 (printed pp. 334–335)',
    period: 'Year ended 31 March 2025',
    year: '2025',
    status: 'derived',
    figureCentiCrore: 4352,
    calculationInputs: [
      'Operating activities +₹1,660.90 crore',
      'Investing activities −₹923.67 crore',
      'Financing activities −₹693.67 crore',
      'Exchange effect −₹0.04 crore',
    ],
    text: 'For Trent’s consolidated year ended 31 March 2025, opening cash was ₹294.55 crore. Operating cash flow was +₹1,660.90 crore; investing cash flow was −₹923.67 crore; financing cash flow was −₹693.67 crore; exchange effect was −₹0.04 crore. These four reported lines add to a derived net change of +₹43.52 crore. Additional cash taken over on acquisition was +₹0.40 crore; it sits outside that four-line subtotal. Opening cash plus the subtotal plus acquisition cash gives closing cash of ₹338.47 crore. A closing cash balance becomes the opening cash balance for the next reporting period.',
  },

  {
    ...BASE,
    id: 'trent-same-day-sale-2026',
    filingUrl: `${TRENT_AR}#page=217`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Consolidated accounting policies · PDF p. 217 (printed pp. 338–339)',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    text: 'Trent’s consolidated merchandise revenue policy treats delivery as the point when the customer obtains control in an ordinary goods sale. Consider a hypothetical shopper who pays and takes home a shirt on the same day. Delivery creates revenue and recognition of the cost of the shirt sold in the income statement; inventory falls and cash rises on the balance sheet, and the receipt contributes to operating cash flow. Profit is not all the cash collected, because it also reflects the merchandise cost and other expenses. This is an original teaching example, not an identified transaction in Trent’s filing.',
  },
  {
    ...BASE,
    id: 'trent-statement-limits-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Trent Annual Report FY 2025–26 · Balance sheet and statement of profit and loss · PDF p. 213 (printed pp. 330–331)',
    period: 'As at and year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    text: 'Trent’s audited consolidated accounts for the year ended 31 March 2026 report historical totals. Balance sheet amounts are dated positions, and income statement amounts cover the year. These aggregates do not identify the payment date or purchase amount of an individual customer order. Accounting equity is not today’s market value, and last year’s earnings cannot guarantee future sales or profits. A filing is useful for understanding the company, but these statements alone are not grounds for a personal investment recommendation.',
  },
  {
    ...DMART_BASE,
    id: 'dmart-inventories-2026',
    filingUrl: `${DMART_RESULTS}#page=15`,
    filingLocator: 'Avenue Supermarts FY 2025–26 audited results · Consolidated balance sheet · PDF p. 15',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 590064,
    text: 'Avenue Supermarts (DMart) reports consolidated inventories of ₹5,900.64 crore at 31 March 2026. The amount appears among current assets on the balance sheet and measures merchandise held at the close, not the value of all merchandise purchased during the year.',
  },
  {
    ...DMART_BASE,
    id: 'dmart-cash-2026',
    filingUrl: `${DMART_RESULTS}#page=15`,
    filingLocator: 'Avenue Supermarts FY 2025–26 audited results · Consolidated balance sheet · PDF p. 15',
    period: 'As at 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 28371,
    text: 'Avenue Supermarts (DMart) reports cash and cash equivalents of ₹283.71 crore on its consolidated balance sheet at 31 March 2026. This line is a stock at one point in time, distinct from the cash generated by its operations over the year.',
  },
  {
    ...DMART_BASE,
    id: 'dmart-profit-2026',
    filingUrl: `${DMART_RESULTS}#page=14`,
    filingLocator: 'Avenue Supermarts FY 2025–26 audited consolidated results · Income statement · PDF p. 14',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 296986,
    text: 'For the year ended 31 March 2026, Avenue Supermarts (DMart) reported consolidated revenue from operations of ₹68,820.74 crore and total profit of ₹2,969.86 crore. Revenue describes the business made during the period before related expenses, while total profit reflects the earnings after expenses and tax. Neither is a cash balance at year-end.',
  },
  {
    ...DMART_BASE,
    id: 'dmart-operating-cash-2026',
    filingUrl: `${DMART_RESULTS}#page=16`,
    filingLocator: 'Avenue Supermarts FY 2025–26 audited results · Consolidated cash flow statement · PDF p. 16',
    period: 'Year ended 31 March 2026',
    year: '2026',
    status: 'reported',
    figureCentiCrore: 346674,
    text: 'For the year ended 31 March 2026, Avenue Supermarts (DMart) reported consolidated net cash from operating activities of ₹3,466.74 crore. Operating cash measures net cash generated through running the business, not accounting profit or cash held at the close. Investing, financing and other reconciling effects also influence the resulting cash balance. The filing presents aggregate flows, not a record of an individual customer’s payment.',
  },
  {
    ...SALE_BASE, id: 'trent-sale-policy-2026',
    filingUrl: `${TRENT_AR}#page=217`,
    filingLocator: 'Consolidated accounting policies · PDF p. 217 (printed pp. 338–339)',
    period: 'Year ended 31 March 2026',
    text: 'Trent’s audited consolidated ordinary goods revenue policy recognizes a sale when control transfers to the customer, on delivery in a retail example, regardless of payment timing. Some service or long-term contracts can recognize revenue over time. A customer paying first creates an obligation to deliver, not revenue yet; delivery settles the advance into revenue.',
  },
  {
    ...SALE_BASE, id: 'trent-receivables-2026',
    filingUrl: `${TRENT_AR}#page=225`,
    filingLocator: 'Note 10 · PDF p. 225 (printed p. 354)',
    period: 'As at 31 March 2026', figureCentiCrore: 5114,
    text: 'Trent’s audited consolidated net trade receivables at 31 March 2026 were ₹51.14 crore. When delivery precedes payment, the customer owes money and the receivable is an asset; later collection exchanges it for cash without another sale. This closing balance cannot identify an individual receipt date.',
  },
  {
    ...SALE_BASE, id: 'trent-advances-2026',
    filingUrl: `${TRENT_AR}#page=225`,
    filingLocator: 'Note 12 · PDF p. 225 (printed p. 355)',
    period: 'As at 31 March 2026', figureCentiCrore: 669,
    text: 'Trent’s audited consolidated income received in advance at 31 March 2026 was ₹6.69 crore. When a customer pays first, cash increases but the company owes delivery: the advance is a liability. Delivery releases the customer advance into revenue. The closing liability does not identify individual orders or payment dates.',
  },
  {
    ...SALE_BASE, id: 'trent-merchandise-cost-2026', status: 'derived',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Statement of profit and loss · PDF p. 213 (printed p. 331); Note 26 · PDF p. 228 (printed pp. 360–361)',
    period: 'Year ended 31 March 2026', figureCentiCrore: 1126471,
    calculationInputs: ['Purchases of stock-in-trade ₹11,496.89 crore', 'Inventory adjustment −₹232.18 crore'],
    text: 'For the year ended 31 March 2026 Trent’s audited consolidated purchases of stock-in-trade were ₹11,496.89 crore and the inventory adjustment was −₹232.18 crore. The derived merchandise-cost subtotal is ₹11,264.71 crore, not a separately reported line or supplier cash payments. Paying a supplier first does not incur cost of sales: merchandise held remains inventory until goods transfer, when related cost accompanies revenue. Aggregate disclosures do not reveal the cost of a particular order.',
  },
  {
    ...SALE_BASE, id: 'trent-inventory-adjustment-2026',
    filingUrl: `${TRENT_AR}#page=228`,
    filingLocator: 'Note 26 · PDF p. 228 (printed pp. 360–361)',
    period: 'Year ended 31 March 2026', figureCentiCrore: -23218,
    text: 'Trent’s audited consolidated inventory adjustment for the year ended 31 March 2026 was −₹232.18 crore. This deduction adjusts merchandise purchases for inventory changes; it does not measure cash paid to suppliers or the cost of an individual order.',
  },
  {
    ...SALE_BASE, id: 'trent-inventory-sale-2026',
    filingUrl: `${TRENT_AR}#page=213`,
    filingLocator: 'Balance sheet · PDF p. 213 (printed p. 330)',
    period: 'As at 31 March 2026', figureCentiCrore: 228901,
    text: 'Trent’s audited consolidated inventories at 31 March 2026 were ₹2,289.01 crore. Unsold goods remain inventory, an asset, rather than cost of sales; supplier payment does not determine when merchandise cost enters profit.',
  },
  {
    ...DMART_SALE_BASE, id: 'dmart-goods-revenue-2026',
    filingUrl: `${DMART_AR}#page=248`, filingLocator: 'Consolidated Note 54 · PDF p. 248',
    period: 'Year ended 31 March 2026', figureCentiCrore: 6865091,
    text: 'DMart’s audited consolidated goods revenue recognized at a point in time for the year ended 31 March 2026 was ₹68,650.91 crore. Goods revenue follows transfer of control rather than the date money is collected. The annual aggregate cannot identify a particular sale.',
  },
  {
    ...DMART_SALE_BASE, id: 'dmart-receivables-2026',
    filingUrl: `${DMART_AR}#page=226`, filingLocator: 'Consolidated Note 25 · PDF p. 226',
    period: 'As at 31 March 2026', figureCentiCrore: 14934,
    text: 'DMart’s audited consolidated trade receivables at 31 March 2026 were ₹149.34 crore. Delivery before collection leaves a receivable owed by the customer; payment settles it into cash. A closing balance cannot establish any individual receipt date or total customer collections.',
  },
  {
    ...DMART_SALE_BASE, id: 'dmart-advances-2026',
    filingUrl: `${DMART_AR}#page=227`, filingLocator: 'Consolidated Note 29 · PDF p. 227',
    period: 'As at 31 March 2026', figureCentiCrore: 2800,
    text: 'DMart’s audited consolidated customer advances at 31 March 2026 were ₹28.00 crore. Cash received before delivery creates an obligation rather than revenue; the advance liability settles when control transfers. The group balance cannot identify individual orders.',
  },
  {
    ...DMART_SALE_BASE, id: 'dmart-inventory-change-2026',
    filingUrl: `${DMART_AR}#page=227`, filingLocator: 'Consolidated Note 29 · PDF p. 227',
    period: 'Year ended 31 March 2026',
    text: 'DMart’s consolidated inventory-change disclosure describes aggregate stock movement in ₹ crore. Goods still held remain inventory; the related merchandise cost enters profit when goods transfer to customers, regardless of when suppliers are paid. Displayed balances can be rounded; the disclosure cannot isolate individual item costs or payment dates.',
  },

];

function noteFigures(text: string): number[] {
  return [...text.matchAll(/([+−-]?)₹([\d,]+)\.(\d{2}) crore/g)].map(([, sign, whole, cents]) =>
    (sign === '−' || sign === '-' ? -1 : 1) * (Number(whole.replaceAll(',', '')) * 100 + Number(cents)),
  );
}

export type CorpusValidation = { ok: true } | { ok: false; errors: string[] };

/** A seed may activate only a complete, fully cleared, single-revision corpus. */
export function validateCorpus(
  passages: readonly (CorpusPassage & { permissions: PassagePermissions })[],
): CorpusValidation {
  const errors: string[] = [];
  if (passages.length === 0) errors.push('corpus is empty');
  const ids = new Set<string>();
  const expectedIds = new Set(TUTOR_CORPUS.map((passage) => passage.id));
  for (const passage of passages) {
    if (ids.has(passage.id)) errors.push(`duplicate passage id: ${passage.id}`);
    ids.add(passage.id);
    if (!expectedIds.has(passage.id)) errors.push(`${passage.id}: not in approved revision`);
    if (passage.revision !== TUTOR_CORPUS_REVISION) errors.push(`${passage.id}: revision mismatch`);
    if (!passage.text.trim()) errors.push(`${passage.id}: empty text`);
    if (passage.text.length > 1200) errors.push(`${passage.id}: text too long`);
    if (!/^https:\/\/.+#page=\d+$/.test(passage.filingUrl)) errors.push(`${passage.id}: filing URL needs an exact page link`);
    if (![passage.company, passage.issuer, passage.lessonId, passage.filingLocator, passage.period, passage.units, passage.year].every((field) => field.trim())) {
      errors.push(`${passage.id}: missing filing metadata`);
    }
    if (!/^20\d{2}$/.test(passage.year) || !passage.period.includes(passage.year)) {
      errors.push(`${passage.id}: reporting year does not match period`);
    }
    const p = passage.permissions;
    if (!p.link || !p.index || !p.sendToProvider || !p.display) {
      errors.push(`${passage.id}: permissions not fully cleared for seeding`);
    }
    const figures = noteFigures(passage.text);
    if (passage.figureCentiCrore !== undefined && !figures.includes(passage.figureCentiCrore)) {
      errors.push(`${passage.id}: supported figure missing from text`);
    }
    if (passage.status === 'derived') {
      const terms = (passage.calculationInputs ?? []).map(noteFigures);
      const inputs = terms.flat();
      if (terms.length < 2 || terms.some((figures) => figures.length !== 1) || inputs.some((value) => !figures.includes(value))) {
        errors.push(`${passage.id}: derived passage needs each calculation input in its text`);
      }
      if (inputs.reduce((sum, value) => sum + value, 0) !== passage.figureCentiCrore) {
        errors.push(`${passage.id}: inconsistent derived figure`);
      }
    }
    if (passage.id === 'trent-merchandise-cost-2026') {
      const reviewed = TRENT_REVENUE_FILING.merchandiseCostCalculation;
      if (passage.figureCentiCrore !== reviewed.derivedSubtotalCentiCrore ||
          !figures.includes(reviewed.purchasesCentiCrore) || !figures.includes(-reviewed.inventoryAdjustmentCentiCrore)) {
        errors.push(`${passage.id}: does not match reviewed merchandise calculation`);
      }
    }
    if (passage.id.startsWith('trent-cash-bridge-') && (passage.year === '2025' || passage.year === '2026')) {
      const { totals } = getTrentStatement('cash', passage.year);
      // Cross-check the independent, reviewed Widget evidence as well as the
      // four-line subtotal: both opening and closing balances, plus acquisition.
      const expected = [
        totals.openingCash, totals.operating, totals.investing, totals.financing,
        totals.fxEffect, totals.netChangeFromFourLines, totals.closingCash,
        ...(totals.acquisitionCash === null ? [] : [totals.acquisitionCash]),
      ];
      if (expected.some((value) => !figures.includes(value)) || figures.some((value) => !expected.includes(value))) {
        errors.push(`${passage.id}: does not match reviewed statement bridge`);
      }
    }
  }
  for (const id of expectedIds) if (!ids.has(id)) errors.push(`missing approved passage: ${id}`);
  return errors.length ? { ok: false, errors } : { ok: true };
}
