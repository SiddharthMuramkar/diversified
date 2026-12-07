/**
 * Private authored answer keys for Lesson 2 Final assessment.
 *
 * Keep this module strictly out of Tutor context builders, retrieval corpora,
 * and client-serialized item definitions.
 */

export type DisclosureLocator = {
  readonly note: string;
  readonly line: string;
  readonly time: string;
};

export type AccountForBothOrdersSubmission = {
  readonly kind: 'account-for-both-orders';
  readonly cutoffAnswer: string;
  readonly goodsRevenue: DisclosureLocator;
  readonly tradeReceivables: DisclosureLocator;
  readonly customerAdvances: DisclosureLocator;
  readonly scope: string;
  readonly unit: string;
  readonly reasonAndLimits: string;
};

export type MatchCostToSaleSubmission = {
  readonly kind: 'match-cost-to-sale';
  readonly costAndInventoryAnswer: string;
  readonly inventoryDisclosure: DisclosureLocator;
  readonly scope: string;
  readonly unit: string;
  readonly reasonAndRounding: string;
};

export type Lesson2Submission =
  | AccountForBothOrdersSubmission
  | MatchCostToSaleSubmission;

const accountForBothOrdersInitialKey: AccountForBothOrdersSubmission = {
  kind: 'account-for-both-orders',
  cutoffAnswer: 'march-delivery-receivable-and-march-receipt-advance',
  goodsRevenue: {
    note: 'note-54',
    line: 'goods-revenue-point-in-time',
    time: 'year-ended-31-march-2026',
  },
  tradeReceivables: {
    note: 'note-25',
    line: 'trade-receivables',
    time: 'as-at-31-march-2026',
  },
  customerAdvances: {
    note: 'note-54',
    line: 'customer-advances',
    time: 'as-at-31-march-2026',
  },
  scope: 'consolidated-audited',
  unit: 'inr-crore',
  reasonAndLimits: 'control-sets-revenue-and-disclosures-are-aggregates',
};

const accountForBothOrdersReplacementKey: AccountForBothOrdersSubmission = {
  ...accountForBothOrdersInitialKey,
  cutoffAnswer: 'june-receipt-advance-july-revenue-and-june-delivery-receivable',
  reasonAndLimits: 'control-at-june-vs-july-and-aggregate-limits',
};

const matchCostToSaleInitialKey: MatchCostToSaleSubmission = {
  kind: 'match-cost-to-sale',
  costAndInventoryAnswer: 'held-in-inventory-at-march-cost-in-april-note29-aggregate',
  inventoryDisclosure: {
    note: 'note-29',
    line: 'inventory-change-adjustment',
    time: 'year-ended-31-march-2026',
  },
  scope: 'consolidated-audited',
  unit: 'inr-crore',
  reasonAndRounding: 'cost-matches-revenue-accept-reported-adjustment-and-rounding',
};

const matchCostToSaleReplacementKey: MatchCostToSaleSubmission = {
  ...matchCostToSaleInitialKey,
  costAndInventoryAnswer: 'june-batch-cost-in-june-shelf-batch-in-inventory-note29-aggregate',
  reasonAndRounding: 'june-delivery-matches-cost-july-payment-separate-and-rounding',
};

const keysByItemId: Readonly<Record<string, Lesson2Submission>> = {
  'account-for-both-orders-v1-a': accountForBothOrdersInitialKey,
  'account-for-both-orders-v1-b': accountForBothOrdersReplacementKey,
  'account-for-both-orders-v1-c': {
    ...accountForBothOrdersReplacementKey,
    cutoffAnswer: 'september-receipt-advance-october-revenue-and-september-delivery-receivable',
    reasonAndLimits: 'control-at-september-vs-october-and-aggregate-limits',
  },
  'match-cost-to-sale-v1-a': matchCostToSaleInitialKey,
  'match-cost-to-sale-v1-b': matchCostToSaleReplacementKey,
  'match-cost-to-sale-v1-c': {
    ...matchCostToSaleReplacementKey,
    costAndInventoryAnswer: 'september-batch-cost-and-shelf-inventory-note29-aggregate',
    reasonAndRounding: 'september-sale-october-payment-and-rounding',
  },
};

export type Lesson2GradingResult = {
  readonly passed: boolean;
  readonly feedback: string;
};

function matchesLocator(actual: DisclosureLocator, expected: DisclosureLocator): boolean {
  return (
    actual.note === expected.note &&
    actual.line === expected.line &&
    actual.time === expected.time
  );
}

function gradeAccountForBothOrders(
  submission: AccountForBothOrdersSubmission,
  expected: AccountForBothOrdersSubmission,
): Lesson2GradingResult {
  const answerOk = submission.cutoffAnswer === expected.cutoffAnswer;
  const disclosuresOk =
    matchesLocator(submission.goodsRevenue, expected.goodsRevenue) &&
    matchesLocator(submission.tradeReceivables, expected.tradeReceivables) &&
    matchesLocator(submission.customerAdvances, expected.customerAdvances);
  const scopeAndUnitOk =
    submission.scope === expected.scope && submission.unit === expected.unit;
  const reasonOk = submission.reasonAndLimits === expected.reasonAndLimits;

  if (answerOk && disclosuresOk && scopeAndUnitOk && reasonOk) {
    return {
      passed: true,
      feedback:
        'Confirmed: point-in-time goods revenue (Note 54), trade receivables (Note 25), and customer advances (Note 54) distinguish control transfer from cash timing across DMart’s consolidated disclosures in ₹ crore, and aggregate disclosures cannot establish individual customer receipt dates or total cash collections.',
    };
  }

  const missing: string[] = [];
  if (!answerOk) missing.push('what each order leaves outstanding at cutoff and settles afterward');
  if (!disclosuresOk) missing.push('each DMart disclosure note, line, and date/period');
  if (!scopeAndUnitOk) missing.push('the consolidated audited scope and ₹ crore unit');
  if (!reasonOk) missing.push('why control sets revenue and the aggregate disclosure limits');

  return {
    passed: false,
    feedback: `Not yet complete. Re-check ${missing.join(', ')} in DMart’s consolidated annual report, then try again.`,
  };
}

function gradeMatchCostToSale(
  submission: MatchCostToSaleSubmission,
  expected: MatchCostToSaleSubmission,
): Lesson2GradingResult {
  const answerOk = submission.costAndInventoryAnswer === expected.costAndInventoryAnswer;
  const disclosureOk = matchesLocator(submission.inventoryDisclosure, expected.inventoryDisclosure);
  const scopeAndUnitOk =
    submission.scope === expected.scope && submission.unit === expected.unit;
  const reasonOk = submission.reasonAndRounding === expected.reasonAndRounding;

  if (answerOk && disclosureOk && scopeAndUnitOk && reasonOk) {
    return {
      passed: true,
      feedback:
        'Confirmed: unsold goods remain inventory at cutoff and merchandise cost enters profit alongside the related sale in ₹ crore (Note 29, consolidated). Supplier payment timing alone does not create cost of sales, and aggregate disclosures accept the reported adjustment and rounding without revealing individual order costs or payment dates.',
    };
  }

  const missing: string[] = [];
  if (!answerOk) missing.push('where unsold goods sit at cutoff, when cost hits profit, and whether Note 29 isolates one order');
  if (!disclosureOk) missing.push('DMart’s Note 29 inventory-change disclosure and period');
  if (!scopeAndUnitOk) missing.push('the consolidated audited scope and ₹ crore unit');
  if (!reasonOk) missing.push('the cost-matching rule, reported adjustment rounding note, and aggregate limits');

  return {
    passed: false,
    feedback: `Not yet complete. Re-check ${missing.join(', ')} in DMart’s Note 29, then try again.`,
  };
}

export function gradeLesson2Submission(
  itemId: string,
  submission: Lesson2Submission,
): Lesson2GradingResult {
  const expected = keysByItemId[itemId];
  if (!expected) {
    return { passed: false, feedback: 'This assessment item is not active.' };
  }
  if (expected.kind === 'account-for-both-orders' && submission.kind === 'account-for-both-orders') {
    return gradeAccountForBothOrders(submission, expected);
  }
  if (expected.kind === 'match-cost-to-sale' && submission.kind === 'match-cost-to-sale') {
    return gradeMatchCostToSale(submission, expected);
  }
  return { passed: false, feedback: 'Submission format does not match the active item.' };
}
