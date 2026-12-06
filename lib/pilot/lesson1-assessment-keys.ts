/**
 * Private authored answer keys for Lesson 1 Final assessment.
 *
 * Keep this module strictly out of Tutor context builders, retrieval corpora,
 * and client-serialized item definitions.
 */

export type SelectAndReadSubmission = {
  readonly inventory: {
    readonly statement: string;
    readonly line: string;
    readonly time: string;
  };
  readonly profit: {
    readonly statement: string;
    readonly line: string;
    readonly time: string;
  };
  readonly operatingCash: {
    readonly statement: string;
    readonly line: string;
    readonly time: string;
  };
  readonly scope: string;
  readonly unit: string;
  readonly reason: string;
};

export type InterpretAndLimitsSubmission = {
  readonly answer: string;
  readonly revenueAndProfitStatement: string;
  readonly operatingAndReconcilingStatement: string;
  readonly closingCashStatement: string;
  readonly scope: string;
  readonly unit: string;
  readonly measuresReason: string;
  readonly limitsReason: string;
};

export type Lesson1Submission = SelectAndReadSubmission | InterpretAndLimitsSubmission;

const SELECT_AND_READ_KEY: SelectAndReadSubmission = {
  inventory: {
    statement: 'balance-sheet',
    line: 'inventories',
    time: 'as-at-31-march-2026',
  },
  profit: {
    statement: 'profit-and-loss',
    line: 'total-profit',
    time: 'year-ended-31-march-2026',
  },
  operatingCash: {
    statement: 'cash-flow',
    line: 'operating-cash',
    time: 'year-ended-31-march-2026',
  },
  scope: 'consolidated-audited',
  unit: 'inr-crore',
  reason: 'stock-vs-flow',
};

const INTERPRET_AND_LIMITS_KEY: InterpretAndLimitsSubmission = {
  answer: 'neither-interchangeable-nor-valuation-forecast',
  revenueAndProfitStatement: 'profit-and-loss-year',
  operatingAndReconcilingStatement: 'cash-flow-year',
  closingCashStatement: 'balance-sheet-and-cash-flow-31-march',
  scope: 'consolidated-audited',
  unit: 'inr-crore',
  measuresReason: 'distinct-measures-and-reconciling-flows',
  limitsReason: 'historical-aggregates-only',
};

const keysByItemId: Readonly<Record<string, Lesson1Submission>> = {
  'select-and-read-v1-a': SELECT_AND_READ_KEY,
  'select-and-read-v1-b': SELECT_AND_READ_KEY,
  'interpret-and-limits-v1-a': INTERPRET_AND_LIMITS_KEY,
  'interpret-and-limits-v1-b': INTERPRET_AND_LIMITS_KEY,
};

export type GradingResult = {
  readonly passed: boolean;
  readonly feedback: string;
};

function matchesLocator(
  actual: { statement: string; line: string; time: string },
  expected: { statement: string; line: string; time: string },
): boolean {
  return (
    actual.statement === expected.statement &&
    actual.line === expected.line &&
    actual.time === expected.time
  );
}

export function gradeLesson1Submission(
  itemId: string,
  submission: Lesson1Submission,
): GradingResult {
  const expected = keysByItemId[itemId];
  if (!expected) {
    return { passed: false, feedback: 'This assessment item is not active.' };
  }

  if ('inventory' in expected && 'inventory' in submission) {
    const locatorsOk =
      matchesLocator(submission.inventory, expected.inventory) &&
      matchesLocator(submission.profit, expected.profit) &&
      matchesLocator(submission.operatingCash, expected.operatingCash);
    const scopeAndUnitOk =
      submission.scope === expected.scope && submission.unit === expected.unit;
    const reasonOk = submission.reason === expected.reason;

    if (locatorsOk && scopeAndUnitOk && reasonOk) {
      return {
        passed: true,
        feedback:
          'Confirmed: inventories come from the consolidated balance sheet on 31 March 2026 (a point-in-time balance), while total profit and net operating cash flow measure flows over the year ended 31 March 2026 in ₹ crore.',
      };
    }

    const missing: string[] = [];
    if (!locatorsOk) missing.push('each filing statement, line, and date/period');
    if (!scopeAndUnitOk) missing.push('the consolidated audited scope and ₹ crore unit');
    if (!reasonOk) missing.push('the stock-versus-flow explanation');
    return {
      passed: false,
      feedback: `Not yet complete. Re-check ${missing.join(', ')} in DMart’s audited consolidated results, then try again.`,
    };
  }

  if ('answer' in expected && 'answer' in submission) {
    const answerOk = submission.answer === expected.answer;
    const locatorsOk =
      submission.revenueAndProfitStatement === expected.revenueAndProfitStatement &&
      submission.operatingAndReconcilingStatement === expected.operatingAndReconcilingStatement &&
      submission.closingCashStatement === expected.closingCashStatement;
    const scopeAndUnitOk =
      submission.scope === expected.scope && submission.unit === expected.unit;
    const measuresReasonOk = submission.measuresReason === expected.measuresReason;
    const limitsReasonOk = submission.limitsReason === expected.limitsReason;

    if (answerOk && locatorsOk && scopeAndUnitOk && measuresReasonOk && limitsReasonOk) {
      return {
        passed: true,
        feedback:
          'Confirmed: DMart’s revenue, total profit, operating cash flow, and closing cash each measure something different across the consolidated statements in ₹ crore, and historical statements alone establish neither market value nor future earnings.',
      };
    }

    const missing: string[] = [];
    if (!answerOk) missing.push('whether the four measures are interchangeable or establish valuation/forecasts');
    if (!locatorsOk || !scopeAndUnitOk) missing.push('the matching DMart consolidated statements, periods, and ₹ crore unit');
    if (!measuresReasonOk) missing.push('how revenue, profit, operating cash, and reconciling cash flows differ');
    if (!limitsReasonOk) missing.push('what historical statements cannot tell you');
    return {
      passed: false,
      feedback: `Not yet complete. Re-check ${missing.join(', ')}, then try again.`,
    };
  }

  return { passed: false, feedback: 'Submission format does not match the active item.' };
}
