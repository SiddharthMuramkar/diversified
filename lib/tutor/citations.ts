import { TUTOR_LESSON2_ID, type SentPassage } from './corpus';
import { parseExplicitFilters, reportingYears, reportingScopes } from './retrieval';

export type { SentPassage };

export type ResolvedCitation = {
  readonly passageId: string;
  readonly filingUrl: string;
  readonly label: string;
  readonly period: string;
  readonly units: string;
  readonly scope: 'consolidated' | 'standalone';
  readonly company: string;
  readonly issuer: string;
  readonly figureCentiCrore?: number;
};

/** Keep the original note available for server-side checking only. */
type ClaimCitation = ResolvedCitation & {
  readonly support: { text: string; year: string; lessonId: string };
};

export type CitationResolution = { citations: ClaimCitation[] } | { error: string };

/** Citations resolve on the server from IDs actually sent for this turn. */
export function resolveCitations(citedIds: readonly string[], sentPassages: readonly SentPassage[]): CitationResolution {
  const byId = new Map(sentPassages.map((passage) => [passage.id, passage]));
  const citations: ClaimCitation[] = [];
  for (const id of new Set(citedIds)) {
    const passage = byId.get(id);
    if (!passage) return { error: `citation not sent this turn: ${id}` };
    if (!passage.permissions.link || !passage.permissions.display) return { error: `citation not cleared for display: ${id}` };
    citations.push({
      passageId: passage.id,
      filingUrl: passage.filingUrl,
      label: passage.filingLocator,
      period: passage.period,
      units: passage.units,
      scope: passage.scope,
      company: passage.company,
      issuer: passage.issuer,
      figureCentiCrore: passage.figureCentiCrore,
      support: { text: passage.text, year: passage.year, lessonId: passage.lessonId },
    });
  }
  return { citations };
}

export function publicCitations(citations: readonly ClaimCitation[]): ResolvedCitation[] {
  return citations.map(({ support: _support, ...citation }) => citation);
}

export type SupportCheck = { ok: true } | { ok: false; reason: string };

const MEASURES = [
  ['operating', /\b(?:operating cash(?: flow)?|operating activities|cash (?:flow |generated |from |provided )*from operat\w+|cash from operat\w+)\b/gi],
  ['investing', /\b(?:investing cash(?: flow)?|cash (?:flow |used |spent |from )*in invest\w+|cash from invest\w+|investing activities)\b/gi],
  ['financing', /\b(?:financing cash(?: flow)?|cash (?:flow |used |spent |from )*in financ\w+|cash from financ\w+|financing activities)\b/gi],
  ['exchange', /\b(?:exchange (?:rate )?(?:effect|impact|difference)|currency (?:effect|impact))\b/gi],
  ['net-change', /\b(?:net (?:cash )?(?:change|movement|decrease|increase)(?: in cash)?|(?:change|movement|decrease|increase|fall|drop) in cash|cash (?:fell|dropped|rose|increased|decreased|declined))\b/gi],
  ['opening-cash', /\b(?:opening (?:balance of )?cash|cash (?:at|on) (?:the )?(?:start|beginning)|starting cash)\b/gi],
  ['closing-cash', /\b(?:closing (?:balance of )?cash|ending cash|cash and cash equivalents|cash (?:at|on) (?:the )?(?:end|close))\b/gi],
  ['advance', /\b(?:income received in advance|customer advances?|advance liability|advances?)\b/gi],
  ['merchandise-cost', /\b(?:derived merchandise-cost subtotal|merchandise.cost subtotal|cost of sales|cost of goods sold|merchandise cost)\b/gi],
  ['purchases', /\bpurchases of stock-in-trade\b/gi],
  ['inventory-adjustment', /\b(?:inventory adjustment|inventory.change adjustment)\b/gi],
  ['inventory', /\b(?:inventor(?:y|ies)|merchandise stock|stock|unsold goods)\b/gi],
  ['profit', /\b(?:total profit|profit|earnings)\b/gi],
  ['revenue', /\b(?:revenue(?: from operations)?|sales)\b/gi],
  ['assets', /\b(?:total )?assets\b/gi],
  ['liabilities', /\b(?:total )?liabilities\b/gi],
  ['equity', /\b(?:total )?equity\b/gi],
  ['acquisition', /\bacquisition\b/gi],
  ['dividend', /\bdividends?\b/gi],
  ['receivable', /\b(?:trade )?receivables?\b/gi],
  ['valuation', /\b(?:market (?:value|capitalization)|valuation)\b/gi],
  ['expense', /\b(?:expenses?|cost of (?:sales|goods sold))\b/gi],
  ['cash', /\bcash(?: on hand)?\b/gi],
] as const;

type Amount = {
  centiCrore: number;
  printed: string;
  measure?: string;
  unit: string | undefined;
  currency: string | undefined;
  hypothetical: boolean;
  years: readonly string[];
  companies: readonly string[];
  scopes: readonly ResolvedCitation['scope'][];
  exact: boolean;
  dates: readonly string[];
};

function measureMentions(text: string) {
  const mentions = MEASURES.flatMap(([measure, pattern]) => Array.from(text.matchAll(pattern), (match) => ({
    measure, index: match.index, end: match.index + match[0].length,
  }))).sort((a, b) => a.index - b.index || b.end - a.end);
  // Prefer a specific phrase such as "operating cash flow" to the
  // overlapping generic mention "cash".
  return mentions.filter((mention, index) => !mentions.slice(0, index).some((other) => other.end >= mention.end));
}

const MONTH = '(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)';

function datesIn(text: string): string[] {
  const dayFirst = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\s+(20\\d{2})\\b`, 'gi');
  const monthFirst = new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`, 'gi');
  const date = (day: string, month: string, year: string) => `${Number(day)}-${month.toLowerCase().slice(0, 3)}-${year}`;
  return [
    ...Array.from(text.matchAll(dayFirst), (m) => date(m[1], m[2], m[3])),
    ...Array.from(text.matchAll(monthFirst), (m) => date(m[2], m[1], m[3])),
  ];
}

function companiesIn(text: string): string[] {
  const filters = parseExplicitFilters(text, '');
  if (filters.unsupportedCompany) return ['unsupported company'];
  return filters.companies ? [...filters.companies] : filters.company ? [filters.company] : [];
}

/** Prefer metadata immediately attached to the figure; otherwise inherit the sentence. */
function metadataNear<T>(before: string, after: string, sentence: string, read: (text: string) => T[]): T[] {
  const immediate = [...read(before), ...read(after)];
  return immediate.length ? [...new Set(immediate)] : read(sentence);
}

/** A small labelled example may continue across adjacent sentences. Real
 * filing metadata, or a switch away from the imagined events, ends it. */
function hypotheticalContext(sentence: string, preceding: string): boolean {
  const paragraph = preceding.split(/\n\s*\n/).pop() ?? '';
  for (const part of [sentence, ...sentences(paragraph).reverse()]) {
    if (companiesIn(part).length || /\b(?:filing|annual report|consolidated|standalone|stand-alone|audited|actual|reported)\b/i.test(part)) return false;
    if (/\b(?:hypothetical|imagine|suppose|say you|say a shop)\b/i.test(part)) return true;
    if (!/^(?:on\s+|then\b|next\b|after\b|before\b|when\b|it\b|they\b|you\b|your\b|the (?:shop|store|bakery|customer|business)\b)/i.test(part.trim())) return false;
  }
  return false;
}

/** One explicit signed amount at a time; crore is converted to integer hundredths. */
function amounts(text: string): Amount[] {
  const pattern = /([+\-−–])?\s*(₹|[$€£]|\b(?:Rs\.?|INR|USD|EUR|GBP)\s*)?\s*([+\-−–])?(\d[\d,]*(?:\.\d+)?)(?:\s*(crores?|cr\b|lakhs?|lacs?|millions?|billions?|rupees?|thousands?))?/gi;
  const matches = Array.from(text.matchAll(pattern));
  const figures = matches.filter((match) => {
    const [, , currency, , number, unit] = match;
    if (currency || unit || number.includes('.') || /\d,\d/.test(number)) return true;
    // Integer filing claims without units must also fail closed. Do not
    // confuse the day/year in a reporting date with an amount.
    const before = text.slice(0, match.index).split(/[.!?;\n]/).pop() ?? '';
    const after = text.slice(match.index + match[0].length);
    if (new RegExp(`^\\s+${MONTH}\\b`, 'i').test(after) || /\b20\d{2}\b/.test(number) && !/\b(?:was|were|equals?|amounted to|totaled)\s*$/i.test(before)) return false;
    return measureMentions(before).length > 0 && /\b(?:was|were|is|equals?|held|earned|of|totaled|amounted to|reported)\s*$/i.test(before);
  });
  return figures.map((match, index) => {
    const [, outerSign, currency, innerSign, number, unit] = match;
    const end = match.index + match[0].length;
    const previous = figures[index - 1];
    const next = figures[index + 1];
    const before = text.slice(previous ? previous.index + previous[0].length : 0, match.index).split(/[.!?;\n]/).pop() ?? '';
    const after = text.slice(end, next?.index ?? text.length).split(/[.!?;\n,]/)[0];
    const fullBefore = text.slice(0, match.index).split(/\.(?!\d)|[!?;\n]/).pop() ?? '';
    const fullAfter = text.slice(end).split(/\.(?!\d)|[!?;\n]/)[0];
    const sentence = fullBefore + match[0] + fullAfter;
    // A following conjunction introducing the next figure does not qualify this figure.
    const qualifierAfter = after.split(/\b(?:and|versus|while|but)\b/i)[0];
    const qualifierBefore = before.split(/\b(?:and|versus|while|but)\b/i).pop() ?? '';
    const left = measureMentions(before).pop();
    // In a phrase such as "₹2,289.01 crore of inventories", the metric
    // follows the amount. A new clause after the amount belongs to the next one.
    const right = /^\s*(?:of\s+|in\s+|for\s+)?[a-z]/i.test(after) ? measureMentions(after)[0] : undefined;
    const measure = right && right.index <= 5 ? right.measure : left?.measure;
    const sign = outerSign || innerSign;
    const negative = /[-−–]/.test(sign) || (!sign && (
      /\b(?:fell|dropped|declined|decreased|reduced|outflow|decrease|fall|drop|minus|negative)(?:\s+\w+){0,3}\s*$/i.test(before) ||
      /\(\s*$/.test(before) && /^\s*\)/.test(after)
    ));
    const value = Math.round(Number(number.replaceAll(',', '')) * 100);
    return {
      centiCrore: negative ? -value : value,
      printed: match[0].trim(),
      measure,
      unit: unit?.toLowerCase(),
      currency: currency?.trim().toLowerCase(),
      hypothetical: hypotheticalContext(sentence, text.slice(0, match.index - fullBefore.length)),
      exact: /^\d+(?:\.\d{1,2})?$/.test(number.replaceAll(',', '')),
      years: metadataNear(qualifierBefore, qualifierAfter, sentence, reportingYears),
      companies: metadataNear(qualifierBefore, qualifierAfter, sentence, companiesIn),
      scopes: metadataNear(qualifierBefore, qualifierAfter, sentence, reportingScopes),
      dates: metadataNear(qualifierBefore, qualifierAfter, sentence, datesIn),
    };
  });
}

function sameMeasure(claim: Amount, evidence: Amount): boolean {
  return !claim.measure || claim.measure === evidence.measure ||
    claim.measure === 'cash' && ['opening-cash', 'closing-cash'].includes(evidence.measure ?? '');
}

function sentences(text: string): string[] {
  return text.split(/\.(?!\d)|[!?;\n]/).map((part) => part.trim()).filter(Boolean);
}

function concepts(text: string): Set<string> {
  const concepts = new Set<string>(measureMentions(text).map((mention) => mention.measure));
  const additional = [
    ['balance-sheet', /\b(?:balance sheet|snapshot|point in time)\b/i],
    ['income-statement', /\b(?:income statement|profit and loss|earnings statement)\b/i],
    ['cash-flow', /\b(?:cash flow|cash movements|cash inflows|cash outflows)\b/i],
    ['limits', /\b(?:historical|forecast|future|guarantee|market value)\b/i],
    ['transaction', /\b(?:individual (?:customer|order|transaction|payment)|customer order|aggregate)\b/i],
    ['delivery', /\b(?:deliver(?:s|ed|y)|control|shopper|customer (?:pays|payment)|receipt)\b/i],
  ] as const;
  for (const [concept, pattern] of additional) if (pattern.test(text)) concepts.add(concept);
  return concepts;
}

const ABSENCE = /\b(?:cannot|can't|can’t|do not|don't|don’t|does not|doesn't|doesn’t|not (?:have|available|covered|provided|known|included|supported|establish|tell|recommend)|no (?:reviewed|available|support|evidence|transaction|access)|outside (?:this|the) Lesson|unable|missing)\b/i;

/** Guard the Lesson's explicit stock-versus-flow distinction, not general prose entailment. */
function contradictsStockFlow(sentence: string): boolean {
  if (/^(?:do|does|did|is|are|can|could|would|should|why|what|how|which)\b/i.test(sentence)) return false;
  const assertion = /\b(?:inventor(?:y|ies)|stock)\b[^,;.!?]{0,90}?\b(?:represents?|is|are|means?|measures?|records?|includes?|counts?|shows?|captures?|equals?)\s+(?:(?:simply|just|the)\s+)*(?:all|every|everything|total|sum of)\b[^,;.!?]{0,40}?\b(?:purchases?|purchased|bought|brought in)\b/i.exec(sentence);
  if (!assertion || /\b(?:not|never|rather than|instead of)\b/i.test(assertion[0])) return false;
  // "all goods bought that are still unsold" describes stock, not the flow.
  const qualifier = sentence.slice(assertion.index + assertion[0].length);
  return !/^\s*(?:that|which|but|and)\b.{0,40}\b(?:unsold|still held|remaining|not(?: yet)? sold)\b/i.test(qualifier);
}

// Catch the central incorrect timing claims even when no amount is stated.
function contradictsSaleTiming(sentence: string): boolean {
  if (/^(?:do|does|did|is|are|can|could|would|should|why|what|how|which)\b/i.test(sentence)) return false;
  if (/\b(?:not|never|rather than|instead of|doesn’t|doesn't|isn't|isn’t)\b/i.test(sentence)) return false;
  return /\b(?:customer )?advances?\b.{0,40}\b(?:are|is|become|counts? as)\s+revenue\b.{0,50}\b(?:cash|payment|receipt|paid|received)\b/i.test(sentence) ||
    /\b(?:paying|payment to|pay)\b.{0,35}\bsuppliers?\b.{0,40}\b(?:creates?|incurs?|recognizes?|triggers?)\b.{0,25}\bcost of (?:sales|goods sold)\b/i.test(sentence);
}

/** A stated inflow/outflow is a factual sign claim even without an amount. */
function flowDirections(sentence: string) {
  return measureMentions(sentence).flatMap(({ measure, end }) => {
    if (!['operating', 'investing', 'financing'].includes(measure)) return [];
    const tail = sentence.slice(end);
    const negative = /^\s+(?:(?:was|were|is|are)\s+(?:(?:a|an|net)\s+)*(?:negative|outflows?)\b|(?:lost|used|absorbed|consumed|spent)\s+(?:money|cash)\b)/i.test(tail);
    const positive = /^\s+(?:(?:was|were|is|are)\s+(?:(?:a|an|net)\s+)*(?:positive|inflows?)\b|(?:generated|provided|brought in)\s+(?:money|cash)\b)/i.test(tail);
    return negative || positive ? [{ measure, sign: negative ? -1 : 1 }] : [];
  });
}

function claimFreeBoundary(answer: string): boolean {
  // Fail closed: a boundary can say what cannot be answered and invite the
  // learner back, but it may not tack on a separate affirmative filing claim.
  const parts = sentences(answer);
  return ABSENCE.test(answer) && !amounts(answer).length &&
    parts.every((part) => ABSENCE.test(part) ||
      /^(?:try|let(?:'|’)s|would you|could you|can you|you can|we can|we could|instead)\b/i.test(part));
}

/**
 * Reject unsupported figures, metadata, and explicit contradictions of the
 * stock/flow distinction and signed cash directions. This is not a general
 * semantic entailment model.
 */
export function checkClaimSupport(
  answer: string,
  citations: readonly ClaimCitation[],
  options: { allowUncitedBoundary?: boolean } = {},
): SupportCheck {
  if (!answer.trim()) return { ok: false, reason: 'empty answer' };
  if (!citations.length) {
    if (options.allowUncitedBoundary && claimFreeBoundary(answer)) return { ok: true };
    return { ok: false, reason: 'answer cites no passage' };
  }
  if (citations.some(c => c.support.lessonId === TUTOR_LESSON2_ID) &&
      sentences(answer).some(contradictsSaleTiming)) {
    return { ok: false, reason: 'answer contradicts reviewed sale timing' };
  }
  if (sentences(answer).some(contradictsStockFlow)) {
    return { ok: false, reason: 'closing inventory is not purchases across the period' };
  }
  const matched = new Set<string>();
  const sourceAmounts = citations.map((citation) => ({ citation, amounts: amounts(citation.support.text) }));
  for (const figure of amounts(answer)) {
    // A separately labelled, invented example is not a filing figure.
    if (figure.hypothetical && !figure.years.length && !/^(crores?|cr)$/.test(figure.unit ?? '')) continue;
    const supported = figure.exact && (!figure.currency || /^(₹|rs\.?|inr)$/.test(figure.currency)) &&
      /^(crores?|cr)$/.test(figure.unit ?? '') &&
      sourceAmounts.filter(({ citation, amounts }) =>
        citation.units === '₹ crore' &&
        figure.companies.every((company) => company === citation.company) &&
        figure.scopes.every((scope) => scope === citation.scope) &&
        amounts.some((evidence) => {
          const evidenceYears = evidence.years.length ? evidence.years : [citation.support.year];
          return evidence.centiCrore === figure.centiCrore && sameMeasure(figure, evidence) &&
            figure.years.every((year) => evidenceYears.includes(year)) &&
            figure.dates.every((date) => [...datesIn(citation.period), ...evidence.dates].includes(date));
        }),
      );
    if (!supported || !supported.length) return { ok: false, reason: `unsupported figure: ${figure.printed}` };
    for (const { citation } of supported) matched.add(citation.passageId);
  }
  // A non-numeric explanatory claim can be sourced by its accounting topic.
  // Mere shared company/year words are insufficient for an additional citation.
  let sentenceEnd = 0;
  for (const sentence of sentences(answer)) {
    const sentenceStart = answer.indexOf(sentence, sentenceEnd);
    sentenceEnd = sentenceStart + sentence.length;
    const topics = concepts(sentence);
    const companies = companiesIn(sentence);
    const scopes = reportingScopes(sentence);
    const years = reportingYears(sentence);
    const dates = datesIn(sentence);
    const relevant = citations.filter((citation) => {
      const citedTopics = concepts(citation.support.text);
      return [...topics].some((topic) => citedTopics.has(topic)) &&
        companies.every((company) => company === citation.company) &&
        scopes.every((scope) => scope === citation.scope) &&
        years.every((year) => [citation.support.year, ...reportingYears(citation.support.text)].includes(year)) &&
        dates.every((date) => [...datesIn(citation.period), ...datesIn(citation.support.text)].includes(date));
    });
    const questionOrExample = /^(?:why|how|what|which|would you|could you|can you|try|imagine|suppose|let(?:'|’)s)\b/i.test(sentence);
    if (!questionOrExample && !hypotheticalContext(sentence, answer.slice(0, sentenceStart))) {
      for (const { measure, sign } of flowDirections(sentence)) {
        const supporting = sourceAmounts.filter(({ citation, amounts }) =>
          relevant.includes(citation) && amounts.some((amount) =>
            amount.measure === measure && Math.sign(amount.centiCrore) === sign &&
            years.every((year) => (amount.years.length ? amount.years : [citation.support.year]).includes(year))));
        if (!supporting.length) return { ok: false, reason: 'unsupported cash flow direction' };
        for (const { citation } of supporting) matched.add(citation.passageId);
      }
    }
    if (amounts(sentence).length) continue;
    if (!relevant.length && (companies.length || scopes.length || years.length || dates.length) &&
      !ABSENCE.test(sentence) && !questionOrExample) {
      return { ok: false, reason: 'unsupported filing metadata in explanation' };
    }
    for (const citation of relevant) matched.add(citation.passageId);
  }
  for (const citation of citations) {
    if (!matched.has(citation.passageId)) return { ok: false, reason: `citation does not support an identified claim: ${citation.passageId}` };
  }
  const claimText = sentences(answer).filter((sentence) => !ABSENCE.test(sentence) || amounts(sentence).length).join('. ');
  if (/\bstandalone\b/i.test(claimText) && citations.some((c) => c.scope !== 'standalone')) {
    return { ok: false, reason: 'answer names standalone scope against consolidated evidence' };
  }
  if (/\bconsolidated\b/i.test(claimText) && citations.some((c) => c.scope !== 'consolidated')) {
    return { ok: false, reason: 'answer names consolidated scope against standalone evidence' };
  }
  const citedYears = new Set(citations.flatMap((c) => [c.support.year, ...reportingYears(c.support.text)]));
  for (const year of reportingYears(claimText)) {
    if (!citedYears.has(year)) return { ok: false, reason: `answer period ${year} is not supported by a cited passage` };
  }
  const citedDates = new Set(citations.flatMap((citation) => [...datesIn(citation.period), ...datesIn(citation.support.text)]));
  for (const date of datesIn(claimText)) {
    if (!citedDates.has(date)) return { ok: false, reason: `answer date ${date} is not supported by a cited passage` };
  }
  return { ok: true };
}
