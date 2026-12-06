import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SALE_TIMING_WIDGET_INPUTS,
  buildSaleTimingWidgetSpec,
  describeSaleTimingComparison,
  parseSaleTimingWidgetInputs,
  pilotLesson2Catalog,
  resolveSaleTimingWidgetView,
} from '../lib/pilot/sale-timing-widget';

test('prepared Lesson 2 Widget defaults to 31 March delivery / 2 April payment and validates strict inputs', () => {
  assert.deepEqual(DEFAULT_SALE_TIMING_WIDGET_INPUTS, {
    scenarioId: 'delivery-31-mar-payment-2-apr',
  });

  assert.deepEqual(
    parseSaleTimingWidgetInputs({ scenarioId: 'delivery-31-mar-payment-30-mar' }),
    { scenarioId: 'delivery-31-mar-payment-30-mar' },
  );
  assert.deepEqual(
    parseSaleTimingWidgetInputs({ scenarioId: 'delivery-2-apr-payment-30-mar' }),
    { scenarioId: 'delivery-2-apr-payment-30-mar' },
  );
  assert.equal(parseSaleTimingWidgetInputs({ scenarioId: 'delivery-2-apr-payment-2-apr' }), null);
  assert.equal(parseSaleTimingWidgetInputs({ scenarioId: 'delivery-31-mar-payment-2-apr', amount: 500 }), null);
});

test('buildSaleTimingWidgetSpec validates through @json-render/core and rejects unapproved props or amounts', () => {
  const spec = buildSaleTimingWidgetSpec({ scenarioId: 'delivery-2-apr-payment-30-mar' });
  assert.equal(pilotLesson2Catalog.validate(spec).success, true);

  const rejectedExtraProp = pilotLesson2Catalog.validate({
    root: 'order',
    elements: {
      order: {
        type: 'TrentSaleTimingOrder',
        props: {
          scenario: 'hypothetical-100-cutoff',
          scenarioId: 'delivery-31-mar-payment-2-apr',
          costAmount: 60,
        },
        children: [],
      },
    },
  });
  assert.equal(rejectedExtraProp.success, false);
});

test('resolveSaleTimingWidgetView resolves all three scenarios with rupees, cutoff positions, later settlement, and Trent policy disclosures', () => {
  const s1 = resolveSaleTimingWidgetView({ scenarioId: 'delivery-31-mar-payment-2-apr' });
  assert.equal(s1.headline, 'Revenue in March · ₹100');
  assert.match(s1.hypotheticalDisclosure, /rupees, not ₹ crore/i);
  assert.match(s1.hypotheticalDisclosure, /not an actual Trent transaction/i);
  assert.equal(s1.cutoffRows.find((r) => r.key === 'revenue')?.display, '₹100');
  assert.equal(s1.cutoffRows.find((r) => r.key === 'receivable')?.display, '₹100');
  assert.equal(s1.cutoffRows.find((r) => r.key === 'receipt')?.display, '₹0');
  assert.equal(s1.cutoffRows.find((r) => r.key === 'advance')?.display, '₹0');
  assert.match(s1.cutoffRows.find((r) => r.key === 'related-cost')?.display ?? '', /Recognized in March/i);

  const s2 = resolveSaleTimingWidgetView({ scenarioId: 'delivery-31-mar-payment-30-mar' });
  assert.equal(s2.headline, 'Revenue in March · ₹100');
  assert.equal(s2.cutoffRows.find((r) => r.key === 'revenue')?.display, '₹100');
  assert.equal(s2.cutoffRows.find((r) => r.key === 'receipt')?.display, '₹100');
  assert.equal(s2.cutoffRows.find((r) => r.key === 'receivable')?.display, '₹0');
  assert.equal(s2.cutoffRows.find((r) => r.key === 'advance')?.display, '₹0');

  const s3 = resolveSaleTimingWidgetView({ scenarioId: 'delivery-2-apr-payment-30-mar' });
  assert.equal(s3.headline, 'Revenue in April · ₹0 in March');
  assert.equal(s3.cutoffRows.find((r) => r.key === 'receipt')?.display, '₹100');
  assert.equal(s3.cutoffRows.find((r) => r.key === 'advance')?.display, '₹100');
  assert.equal(s3.cutoffRows.find((r) => r.key === 'revenue')?.display, '₹0');
  assert.match(s3.cutoffRows.find((r) => r.key === 'related-cost')?.display ?? '', /₹0 in March.*held in inventory/i);
});

test('pinning one scenario then changing the live order compares March revenue with a signed direction', () => {
  const pinned = { scenarioId: 'delivery-31-mar-payment-2-apr' } as const;
  const laterDelivery = describeSaleTimingComparison(
    { scenarioId: 'delivery-2-apr-payment-30-mar' },
    pinned,
  );
  assert.equal(laterDelivery.direction, 'lower');
  assert.equal(laterDelivery.deltaRupees, -100);
  assert.equal(laterDelivery.deltaFormatted, '−₹100');
  assert.match(laterDelivery.pinnedLabel, /31 March delivery \/ 2 April payment/);
  assert.match(laterDelivery.summary, /pinned view is fixed/i);

  const same = describeSaleTimingComparison(pinned, pinned);
  assert.equal(same.direction, 'same');
  assert.equal(same.deltaFormatted, '₹0');
});
