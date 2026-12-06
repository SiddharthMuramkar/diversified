import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HYPOTHETICAL_CUTOFF_LABEL,
  HYPOTHETICAL_ORDER_AMOUNT_RUPEES,
  HYPOTHETICAL_ORDER_UNIT,
  TRENT_REVENUE_FILING,
  formatRupees,
  getHypotheticalSaleScenario,
  listHypotheticalSaleScenarios,
} from '../lib/pilot/trent-revenue';

test('Trent revenue filing disclosures preserve exact FY2025-26 figures, derived subtotal, links, scope and units', () => {
  assert.equal(TRENT_REVENUE_FILING.issuer, 'Trent Limited');
  assert.equal(TRENT_REVENUE_FILING.scope, 'Consolidated · Audited');
  assert.equal(TRENT_REVENUE_FILING.unit, '₹ crore');

  assert.equal(
    TRENT_REVENUE_FILING.sources.policy.url,
    'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=217',
  );
  assert.equal(
    TRENT_REVENUE_FILING.sources.receivablesAndAdvances.url,
    'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=225',
  );
  assert.equal(
    TRENT_REVENUE_FILING.sources.merchandiseCostNote.url,
    'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=228',
  );
  assert.equal(
    TRENT_REVENUE_FILING.sources.profitAndLoss.url,
    'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213',
  );

  const calc = TRENT_REVENUE_FILING.merchandiseCostCalculation;
  assert.equal(calc.purchasesCentiCrore, 1149689);
  assert.equal(calc.inventoryAdjustmentCentiCrore, 23218);
  assert.equal(calc.derivedSubtotalCentiCrore, 1149689 - 23218);
  assert.equal(calc.derivedSubtotalCentiCrore, 1126471);

  const byKey = Object.fromEntries(TRENT_REVENUE_FILING.disclosures.map((row) => [row.key, row]));
  assert.equal(byKey['net-trade-receivables'].kind, 'reported');
  assert.equal(byKey['net-trade-receivables'].formatted, '₹51.14 crore');
  assert.equal(byKey['net-trade-receivables'].periodOrDate, 'As at 31 March 2026');

  assert.equal(byKey['income-received-in-advance'].kind, 'reported');
  assert.equal(byKey['income-received-in-advance'].formatted, '₹6.69 crore');
  assert.equal(byKey['income-received-in-advance'].periodOrDate, 'As at 31 March 2026');

  assert.equal(byKey['purchases-stock-in-trade'].kind, 'reported');
  assert.equal(byKey['purchases-stock-in-trade'].formatted, '₹11,496.89 crore');
  assert.equal(byKey['inventory-adjustment'].kind, 'reported');
  assert.equal(byKey['inventory-adjustment'].formatted, '₹232.18 crore');

  assert.equal(byKey['derived-merchandise-cost'].kind, 'derived');
  assert.equal(byKey['derived-merchandise-cost'].formatted, '₹11,264.71 crore');
  assert.equal(byKey['derived-merchandise-cost'].periodOrDate, 'Year ended 31 March 2026');
});

test('hypothetical ₹100 order uses rupees (not crore), exposes exactly three approved combinations, and invents no cost amount', () => {
  assert.equal(HYPOTHETICAL_ORDER_AMOUNT_RUPEES, 100);
  assert.equal(HYPOTHETICAL_ORDER_UNIT, '₹ (rupees)');
  assert.equal(HYPOTHETICAL_CUTOFF_LABEL, 'Close of 31 March');
  assert.equal(formatRupees(100), '₹100');
  assert.equal(formatRupees(0), '₹0');

  const all = listHypotheticalSaleScenarios();
  assert.deepEqual(
    all.map((s) => s.id),
    [
      'delivery-31-mar-payment-2-apr',
      'delivery-31-mar-payment-30-mar',
      'delivery-2-apr-payment-30-mar',
    ],
  );
  for (const s of all) {
    assert.equal(s.amountRupees, 100);
    assert.equal(s.unit, '₹ (rupees)');
    assert.equal(s.isHypothetical, true);
    assert.equal(s.relatedCostAmountRupees, null);
  }
});

test('Scenario 1 (31 March delivery / 2 April payment): March revenue ₹100, receivable ₹100, receipt ₹0, cost recognized; April clears receivable', () => {
  const s = getHypotheticalSaleScenario('delivery-31-mar-payment-2-apr');
  assert.equal(s.deliveryDate, '31 March');
  assert.equal(s.paymentDate, '2 April');
  assert.equal(s.revenueAtCutoffRupees, 100);
  assert.equal(s.receivableAtCutoffRupees, 100);
  assert.equal(s.receiptAtCutoffRupees, 0);
  assert.equal(s.advanceAtCutoffRupees, 0);
  assert.equal(s.relatedCostRecognizedAtCutoff, true);
  assert.equal(s.goodsHeldAtCutoff, false);
  assert.match(s.laterEvent, /April collection clears the ₹100 receivable and adds ₹100 cash/i);
});

test('Scenario 2 (31 March delivery / 30 March payment): 30 March advance clears on 31 March delivery; shifting payment alone keeps revenue and cost in March', () => {
  const s = getHypotheticalSaleScenario('delivery-31-mar-payment-30-mar');
  assert.equal(s.deliveryDate, '31 March');
  assert.equal(s.paymentDate, '30 March');
  assert.equal(s.initialAdvanceBeforeDeliveryRupees, 100);
  assert.equal(s.revenueAtCutoffRupees, 100);
  assert.equal(s.receiptAtCutoffRupees, 100);
  assert.equal(s.receivableAtCutoffRupees, 0);
  assert.equal(s.advanceAtCutoffRupees, 0);
  assert.equal(s.relatedCostRecognizedAtCutoff, true);
  assert.equal(s.goodsHeldAtCutoff, false);
  assert.match(s.comparisonInsight, /payment alone/i);
  assert.match(s.comparisonInsight, /revenue and related cost.*March/i);

  // Compare Scenario 1 vs Scenario 2: shifting payment alone moves receipt/receivable without moving revenue or cost.
  const s1 = getHypotheticalSaleScenario('delivery-31-mar-payment-2-apr');
  assert.equal(s.revenueAtCutoffRupees, s1.revenueAtCutoffRupees);
  assert.equal(s.relatedCostRecognizedAtCutoff, s1.relatedCostRecognizedAtCutoff);
});

test('Scenario 3 (2 April delivery / 30 March payment): receipt ₹100, advance ₹100, revenue and cost ₹0, goods still held; April delivery recognizes sale and cost', () => {
  const s = getHypotheticalSaleScenario('delivery-2-apr-payment-30-mar');
  assert.equal(s.deliveryDate, '2 April');
  assert.equal(s.paymentDate, '30 March');
  assert.equal(s.receiptAtCutoffRupees, 100);
  assert.equal(s.advanceAtCutoffRupees, 100);
  assert.equal(s.revenueAtCutoffRupees, 0);
  assert.equal(s.receivableAtCutoffRupees, 0);
  assert.equal(s.relatedCostRecognizedAtCutoff, false);
  assert.equal(s.goodsHeldAtCutoff, true);
  assert.match(s.inventoryStatusAtCutoff, /held/i);
  assert.match(s.laterEvent, /releases the ₹100 advance.*recognizes the ₹100 sale and related cost in April/i);
});
