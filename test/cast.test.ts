import assert from 'node:assert/strict';
import test from 'node:test';
import { cast, indianCorporateTaxBenchmark, type CastFigure, type CastSource } from '../lib/accounting/cast';

test('the bank shows interest, deposits, and loans in its own statement lines', () => {
  const bank = cast.find((company) => company.role === 'bank');
  assert.ok(bank?.kind === 'bank');
  assert.equal(bank.income.interestEarned.crore, 348_615);
  assert.equal(bank.income.interestPaid.crore, 185_491);
  assert.equal(bank.balance.closing.deposits.crore, 3_099_638);
  assert.equal(bank.balance.closing.loans.crore, 3_050_783);
  assert.ok(!('grossProfit' in bank.income));
});

test('the seven Cast roles use the same financial year', () => {
  assert.deepEqual(cast.map((company) => company.role).sort(), [
    'ageing', 'bank', 'commodity-producer', 'drug-maker', 'growing', 'mature', 'young',
  ]);
  assert.equal(new Set(cast.map((company) => company.id)).size, 7);
  assert.deepEqual([...new Set(cast.map((company) => company.financialYear))], ['2025–26']);
});

test('the Cast has a cited market value for each company at year-end', () => {
  for (const company of cast) {
    assert.ok(company.extras.marketValue, `${company.name} has no year-end market value`);
    assert.ok(company.extras.marketValue.crore > 0, company.name);
  }
});

test('Swiggy raised ₹10,000 crore from issuing equity shares', () => {
  const swiggy = cast.find((company) => company.id === 'swiggy');
  assert.equal(swiggy?.extras.equityRaised?.crore, 10_000);
});

test('Tata Steel reports when its borrowing principal is due', () => {
  const tataSteel = cast.find((company) => company.id === 'tata-steel');
  const maturities = tataSteel?.extras.borrowingMaturities;
  assert.ok(tataSteel && maturities);
  const principalDue = maturities.periods.map(({ principal }) => principal.crore);
  assert.deepEqual(principalDue, [21_205, 18_237, 4_064, 9_146, 7_571, 24_809]);
  reconciles(tataSteel.balance.closing.borrowings.crore,
    [...principalDue, -maturities.capitalisedTransactionCosts.crore], 'Carrying amount of borrowings');
});

test('Sun Pharma provides five years of reported research spending', () => {
  const drugMaker = cast.find((company) => company.role === 'drug-maker');
  assert.deepEqual(drugMaker?.extras.researchHistory?.map(({ financialYear, figure }) => [
    financialYear,
    figure.crore,
  ]), [
    ['2021–22', 2_219],
    ['2022–23', 2_368],
    ['2023–24', 3_178],
    ['2024–25', 3_248],
    ['2025–26', 3_554],
  ]);
  assert.equal(drugMaker?.extras.researchSpending?.crore, 3_554);
});

test('FY26 tax figures retain source precision and matched statement scope for the whole Cast', () => {
  assert.deepEqual(cast.map(({ id, extras }) => {
    const { profitBeforeTax, taxExpense } = extras.effectiveTax;
    return [id, profitBeforeTax.exactCrore ?? profitBeforeTax.crore, taxExpense.exactCrore ?? taxExpense.crore];
  }), [
    ['swiggy', -4_154, 0],
    ['trent', 2_236.48, 515.15],
    ['hindustan-unilever', 13_812, 3_160],
    ['tata-steel', 15_968.69, 5_082.87],
    ['hdfc-bank', 102_141.45, 22_921.99],
    ['ongc', 67_622.948, 17_829.844],
    ['sun-pharma', 15_118.88, 3_554.36],
  ]);
  // HUL's total statement includes a discontinued gain; HDFC's net profit
  // before minority interest is the group basis used to infer pre-tax profit.
  assert.match(cast.find(({ id }) => id === 'hindustan-unilever')!.extras.effectiveTax.scope, /continuing/i);
  assert.match(cast.find(({ id }) => id === 'hdfc-bank')!.extras.effectiveTax.scope, /minority interest/i);
});

test('Sun Pharma retains expense-only research history separately from total spending', () => {
  const drugMaker = cast.find(({ role }) => role === 'drug-maker');
  assert.deepEqual(drugMaker?.extras.expensedResearchHistory?.map(({ financialYear, figure }) => [
    financialYear, figure.exactCrore, figure.page,
  ]), [
    ['2021–22', 2_132.5, 7],
    ['2022–23', 2_307.7, 7],
    ['2023–24', 3_127.7, 7],
    ['2024–25', 3_154.2, 7],
    ['2025–26', 3_474.1, 7],
  ]);
});

test('FY26 benchmark cites eligible domestic company regime and distinguishes later Sun election', () => {
  assert.equal(indianCorporateTaxBenchmark.rate, 0.25168);
  assert.equal(indianCorporateTaxBenchmark.financialYear, '2025–26');
  assert.match(indianCorporateTaxBenchmark.label, /eligible domestic companies/i);
  assert.deepEqual(indianCorporateTaxBenchmark.sources.map(({ page }) => page), [464, 571]);
  assert.equal(indianCorporateTaxBenchmark.corroboratingSources[0].page, 310);
  assert.match(indianCorporateTaxBenchmark.corroboratingSources[0].note, /2026–27/);
  for (const source of [...indianCorporateTaxBenchmark.sources, ...indianCorporateTaxBenchmark.corroboratingSources]) {
    validSource(source);
    validPage(source.page);
  }
});

test('Swiggy adjusted EBITDA cites the reported amount and its definition', () => {
  const swiggy = cast.find(({ id }) => id === 'swiggy');
  assert.equal(swiggy?.extras.shareBasedPay?.crore, 966);
  assert.equal(swiggy?.extras.shareBasedPay?.page, 119);
  assert.equal(swiggy?.extras.adjustedProfit?.figure.crore, -2_871);
  assert.equal(swiggy?.extras.adjustedProfit?.figure.page, 35);
  assert.ok(swiggy?.extras.adjustedProfit?.figure.additionalPages?.includes(28));
});

function reconciles(total: number, terms: readonly number[], label: string) {
  const sum = terms.reduce((sum, term) => sum + term, 0);
  // Every displayed amount, including the total, can differ by half a crore.
  const tolerance = Math.floor((terms.length + 1) / 2);
  assert.ok(Math.abs(total - sum) <= tolerance, `${label}: ${total} vs ${sum}`);
}

function validSource(source: CastSource) {
  assert.equal(new URL(source.url).protocol, 'https:');
  assert.match(source.fetchedOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(source.fetchedOn).toISOString().slice(0, 10), source.fetchedOn);
}

function validPage(page: number) {
  assert.ok(Number.isInteger(page) && page > 0, `Invalid PDF page ${page}`);
}

for (const company of cast) {
  test(`${company.name} balances at both dates in whole crore`, () => {
    for (const date of ['opening', 'closing'] as const) {
      const label = `${company.name} ${date}`;
      const totals = company.balance[date];
      assert.equal(totals.totalAssets.crore, totals.totalLiabilitiesAndEquity.crore, label);

      if (company.kind === 'bank') {
        const b = company.balance[date];
        reconciles(b.totalAssets.crore, [
          b.cash.crore, b.investments.crore, b.loans.crore, b.fixedAssets.crore, b.otherAssets.crore,
        ], `${label} assets`);
        reconciles(b.totalLiabilitiesAndEquity.crore, [
          b.deposits.crore, b.borrowings.crore, b.otherLiabilities.crore, b.policyholdersFunds.crore, b.equity.crore,
        ], `${label} liabilities and equity`);
      } else {
        const b = company.balance[date];
        assert.ok(b.otherCurrentLiabilities.crore <= b.otherLiabilities.crore, `${label} other current liabilities`);
        reconciles(b.totalAssets.crore, [
          b.cash.crore, b.receivables.crore, b.inventory.crore,
          b.propertyPlantEquipment.crore, b.goodwill.crore, b.otherAssets.crore,
        ], `${label} assets`);
        reconciles(b.totalLiabilitiesAndEquity.crore, [
          b.payables.crore, b.otherLiabilities.crore, b.borrowings.crore, b.leaseDebt.crore, b.equity.crore,
        ], `${label} liabilities and equity`);
      }
    }
  });

  test(`${company.name} reconciles opening and closing cash`, () => {
    const { operating, investing, financing, otherMovements, openingCash, closingCash } = company.cashFlow;
    const movements = [operating.crore, investing.crore, financing.crore];
    if (otherMovements) movements.push(otherMovements.crore);
    reconciles(closingCash.crore, [openingCash.crore, ...movements], 'Closing cash');
  });

  test(`${company.name} reconciles its profit subtotals`, () => {
    if (company.kind === 'bank') {
      const s = company.income;
      reconciles(s.netInterestIncome.crore, [s.interestEarned.crore, -s.interestPaid.crore], 'Net interest income');
      reconciles(s.netProfit.crore, [
        s.netInterestIncome.crore, s.otherIncome.crore, -s.operatingExpenses.crore, -s.provisions.crore, -s.tax.crore,
      ], 'Net profit before minority interest');
      reconciles(s.profitAttributableToGroup.crore, [s.netProfit.crore, -s.minorityInterest.crore], 'Group net profit');
    } else {
      const s = company.income;
      reconciles(s.grossProfit.crore, [s.sales.crore, -s.costOfSales.crore], 'Gross profit');
      reconciles(s.operatingProfit.crore, [s.grossProfit.crore, -s.otherOperatingCosts.crore], 'Operating profit');
      const steps = [s.operatingProfit.crore, s.otherIncome.crore, -s.interest.crore, -s.tax.crore];
      if (s.otherProfitAdjustments) steps.push(s.otherProfitAdjustments.crore);
      reconciles(s.netProfit.crore, steps, 'Net profit');
    }
  });

  test(`${company.name} cites every figure to a dated source and page`, () => {
    const { interestPaid, adjustedProfit, researchHistory, expensedResearchHistory, borrowingMaturities, workingCapitalAdjustments, effectiveTax, serviceRevenueTiming, assetBookValues, ...extras } = company.extras;
    const figures: (CastFigure | undefined)[] = [
      ...Object.values(company.income),
      ...Object.values(company.balance.opening),
      ...Object.values(company.balance.closing),
      ...Object.values(company.cashFlow),
      ...Object.values(extras),
      ...Object.values(workingCapitalAdjustments ?? {}),
      ...Object.values(serviceRevenueTiming ?? {}),
      assetBookValues?.grossCost,
      assetBookValues?.accumulatedCharge,
      assetBookValues?.carryingAmount,
      assetBookValues?.fairValue,
      effectiveTax.profitBeforeTax,
      effectiveTax.taxExpense,
      interestPaid?.figure,
      adjustedProfit?.figure,
      ...(researchHistory?.map(({ figure }) => figure) ?? []),
      ...(expensedResearchHistory?.map(({ figure }) => figure) ?? []),
      ...(borrowingMaturities?.periods.map(({ principal }) => principal) ?? []),
      borrowingMaturities?.capitalisedTransactionCosts,
    ];

    validSource(company.report);
    assert.ok(company.roleEvidence.length > 0);
    for (const evidence of company.roleEvidence) {
      validPage(evidence.page);
      assert.ok(evidence.detail.trim());
    }
    for (const figure of figures) {
      if (!figure) continue;
      assert.ok(Number.isSafeInteger(figure.crore), `Non-whole crore value ${figure.crore}`);
      if (figure.exactCrore !== undefined) {
        assert.ok(Number.isFinite(figure.exactCrore));
        assert.ok(Math.abs(figure.crore - figure.exactCrore) <= 0.5, 'Whole-crore display disagrees with precise amount');
      }
      validSource(figure.source ?? company.report);
      validPage(figure.page);
      figure.additionalPages?.forEach(validPage);
      if (figure.supportingSource) {
        validSource(figure.supportingSource);
        assert.ok(figure.supportingSource.locator.trim());
      }
    }
  });
}
