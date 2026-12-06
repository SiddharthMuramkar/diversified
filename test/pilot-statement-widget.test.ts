import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_STATEMENT_WIDGET_INPUTS,
  buildTrentStatementSpec,
  parseStatementWidgetInputs,
  pilotLesson1Catalog,
  resolveTrentStatementView,
} from '../lib/pilot/statement-widget';

test('prepared statement Widget defaults to Balance sheet in One year mode and validates strict inputs', () => {
  assert.deepEqual(DEFAULT_STATEMENT_WIDGET_INPUTS, {
    statement: 'balance',
    compareYears: false,
  });

  assert.deepEqual(
    parseStatementWidgetInputs({ statement: 'cash', compareYears: true }),
    { statement: 'cash', compareYears: true },
  );
  assert.equal(parseStatementWidgetInputs({ statement: 'unknown', compareYears: false }), null);
  assert.equal(parseStatementWidgetInputs({ statement: 'balance', compareYears: 'true' }), null);
  assert.equal(parseStatementWidgetInputs({ statement: 'balance', compareYears: false, extra: 1 }), null);
});

test('buildTrentStatementSpec validates through the json-render catalog and rejects unapproved props', () => {
  const spec = buildTrentStatementSpec({ statement: 'income', compareYears: true });
  assert.equal(pilotLesson1Catalog.validate(spec).success, true);

  const rejectedExtraProp = pilotLesson1Catalog.validate({
    root: 'statement',
    elements: {
      statement: {
        type: 'TrentAccountsStatement',
        props: {
          scenario: 'trent-fy26-fy25',
          statement: 'balance',
          compareYears: false,
          customUrl: 'https://evil.example',
        },
        children: [],
      },
    },
  });
  assert.equal(rejectedExtraProp.success, false);
});

test('resolveTrentStatementView exposes exact figures, reported vs derived badges, and source disclosures per mode', () => {
  const defaultView = resolveTrentStatementView(DEFAULT_STATEMENT_WIDGET_INPUTS);
  assert.equal(defaultView.title, 'Balance sheet');
  assert.deepEqual(defaultView.years, ['2026']);
  assert.equal(defaultView.caption, 'Balance sheet · As at 31 March 2026 · Trent Limited · Consolidated · Audited · ₹ crore');
  assert.equal(defaultView.sourceUrl, 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213');
  assert.deepEqual(defaultView.summaryItems, [
    { year: '2026', label: '31 March 2026', value: '11,728.58 = 4,620.62 + 7,107.96' },
  ]);

  const cashCompare = resolveTrentStatementView({ statement: 'cash', compareYears: true });
  assert.equal(cashCompare.title, 'Cash flow statement');
  assert.deepEqual(cashCompare.years, ['2025', '2026']);
  assert.equal(cashCompare.sourceUrl, 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=215');
  assert.deepEqual(cashCompare.summaryItems, [
    { year: '2025', label: 'FY 2024–25', value: '+₹43.52 crore' },
    { year: '2026', label: 'FY 2025–26', value: '−₹57.11 crore' },
  ]);

  const allRows = cashCompare.groups.flatMap((group) => group.rows);
  const netChangeRow = allRows.find((row) => row.key === 'net-change');
  const acquisitionRow = allRows.find((row) => row.key === 'acquisition-cash');
  const openingRow = allRows.find((row) => row.key === 'opening-cash');
  const closingRow = allRows.find((row) => row.key === 'closing-cash');

  assert.equal(netChangeRow?.kind, 'derived');
  assert.deepEqual(netChangeRow?.cells.map((c) => c.display), ['+43.52', '−57.11']);
  assert.equal(acquisitionRow?.kind, 'reported');
  assert.deepEqual(acquisitionRow?.cells.map((c) => c.display), ['+0.40', '—']);
  assert.deepEqual(openingRow?.cells.map((c) => c.display), ['294.55', '338.47']);
  assert.deepEqual(closingRow?.cells.map((c) => c.display), ['338.47', '281.36']);
});
