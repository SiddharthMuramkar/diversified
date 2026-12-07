// Static render of each Lesson 1 Composed Widget block, through the same
// renderer the Lesson 1 workspace mounts.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.module.css')) {
      return { shortCircuit: true, url: `pilot-css-stub:${specifier}` };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('pilot-css-stub:')) {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, prop) => String(prop) });',
      };
    }
    return nextLoad(url, context);
  },
});

const balanceSheetPage = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=213';
const cashFlowPage = 'https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf#page=215';

async function render(blocks: unknown[], inputs: { year: '2025' | '2026' | null }, variant?: 'live' | 'pinned') {
  const { PilotComposedStatementWidget } = await import('../app/pilot-statement-widget');
  const { parseSelection } = await import("../lib/pilot/widget-selection");
  const { isStatementComposition } = await import('../lib/pilot/statement-composition');
  const { TUTOR_LESSON_ID } = await import('../lib/tutor/corpus');
  const selection = parseSelection(TUTOR_LESSON_ID, {
    kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25',
    ...(inputs.year ? { year: inputs.year } : {}), blocks,
  });
  assert.ok(selection && isStatementComposition(selection), 'the composition is valid');
  return renderToStaticMarkup(createElement(PilotComposedStatementWidget, { selection, inputs, variant, onReset: () => {} }));
}

/** The text of the markup, with tags removed, for reading order and wording. */
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('statement lines show the chosen lines with their scope, unit, years and source page', async () => {
  const html = await render([{ kind: 'statement-lines', statement: 'balance', lines: ['inventory', 'cash-and-equivalents'], years: ['2025', '2026'] }], { year: null });
  const words = text(html);
  assert.match(words, /Balance sheet · As at 31 March 2025 and 31 March 2026 · Trent Limited · Consolidated · Audited · ₹ crore/);
  assert.match(words, /Inventories Reported 2,045.05 2,289.01/);
  assert.match(words, /Cash and cash equivalents Reported 338.47 281.36/);
  assert.doesNotMatch(words, /Total assets/, 'only the chosen lines are shown');
  assert.ok(html.includes(`href="${balanceSheetPage}"`));
  assert.match(words, /PDF p\. 213/);
  assert.doesNotMatch(html, /Year for the balance check and cash walk/, 'nothing here follows a year control');
});

test('the balance check shows assets = liabilities + equity for the Widget year', async () => {
  const html = await render([{ kind: 'balance-check' }], { year: '2025' });
  const words = text(html);
  assert.match(words, /Balance check/);
  assert.match(words, /As at 31 March 2025/);
  assert.match(words, /9,419.64 = 3,836.28 \+ 5,583.36/);
  assert.match(words, /Total liabilities \(non-current \+ current\) Derived/);
  assert.match(words, /Balances/);
  assert.ok(html.includes(`href="${balanceSheetPage}"`));
  assert.match(words, /Consolidated · Audited/);
  assert.match(words, /₹ crore/);
});

test('the cash walk steps from opening to closing cash and reconciles to balance-sheet cash', async () => {
  const html2025 = await render([{ kind: 'cash-walk' }], { year: '2025' });
  const words2025 = text(html2025);
  assert.match(words2025, /Cash walk Year ended 31 March 2025 · Consolidated · Audited · ₹ crore/);
  for (const [label, amount] of [
    ['Opening cash', '294.55'], ['Operating activities', '\\+1,660.90'], ['Investing activities', '−923.67'],
    ['Financing activities', '−693.67'], ['Exchange effect', '−0.04'], ['Cash taken over on acquisition', '\\+0.40'], ['Closing cash', '338.47'],
  ]) assert.match(words2025, new RegExp(`${label} \\((total|change)\\) ${amount}`), label);
  assert.match(words2025, /Closing cash 338.47 = cash and cash equivalents on the balance sheet as at 31 March 2025, 338.47\. Reconciles\./);
  assert.ok(html2025.includes(`href="${cashFlowPage}"`));
  assert.ok(html2025.includes(`href="${balanceSheetPage}"`));

  const words2026 = text(await render([{ kind: 'cash-walk' }], { year: '2026' }));
  assert.doesNotMatch(words2026, /acquisition/, 'FY 2025-26 reports no cash taken over on acquisition');
  assert.match(words2026, /Closing cash 281.36 = cash and cash equivalents on the balance sheet as at 31 March 2026, 281.36\. Reconciles\./);
});

test('year compare shows the chosen lines in two columns with the change', async () => {
  const html = await render([{ kind: 'year-compare', statement: 'cash', lines: ['opening-cash', 'closing-cash', 'acquisition-cash'] }], { year: null });
  const words = text(html);
  assert.match(words, /Line item FY 2024–25 FY 2025–26 Change/);
  assert.match(words, /Opening cash and cash equivalents Reported 294.55 338.47 \+43.92/);
  assert.match(words, /Closing cash and cash equivalents Derived 338.47 281.36 −57.11/);
  assert.match(words, /Additional cash taken over on acquisition Reported \+0.40 — —/);
  assert.match(words, /Cash flow statement · Years ended 31 March 2025 and 31 March 2026 · Trent Limited · Consolidated · Audited · ₹ crore/);
  assert.ok(html.includes(`href="${cashFlowPage}"`));
});

test('the frame holds the blocks in order, with the year control and reset, and a pinned copy is fixed', async () => {
  const blocks = [
    { kind: 'balance-check' },
    { kind: 'group', children: [{ kind: 'cash-walk' }, { kind: 'year-compare', statement: 'income', lines: ['revenue'] }] },
  ];
  const live = await render(blocks, { year: '2026' });
  const words = text(live);
  assert.match(words, /Live view/);
  assert.match(words, /Trent Limited · Consolidated · Audited · ₹ crore/);
  assert.ok(words.indexOf('Balance check') < words.indexOf('Cash walk'));
  assert.ok(words.indexOf('Cash walk') < words.indexOf('Revenue from operations'));
  assert.match(live, /role="group" aria-label="Year for the balance check and cash walk"/);
  assert.match(live, /aria-pressed="true"[^>]*>FY 2025–26</);
  assert.match(live, /aria-pressed="false"[^>]*>FY 2024–25</);
  assert.doesNotMatch(words, /Pin this view/, 'the pin is in the pane title bar');
  assert.match(words, /Reset live view/);
  assert.doesNotMatch(live, /Tutor reference/, 'Composed Widgets carry no annotations');

  const pinned = await render(blocks, { year: '2026' }, 'pinned');
  assert.match(text(pinned), /Pinned view · Frozen/);
  assert.match(text(pinned), /A frozen copy to compare with the live view\. Changing the live view will not update this Pinned view\./);
  assert.doesNotMatch(text(pinned), /Fixed snapshot/, "the glossary term is Pinned view");
  assert.doesNotMatch(text(pinned), /Pin this view|Reset live view/);
  assert.match(pinned, /aria-pressed="false" disabled=""[^>]*>FY 2024–25</);
});
