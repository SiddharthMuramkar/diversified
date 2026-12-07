// Lesson 1 Composed Widgets in a real browser, with synthetic Tutor replies only.
// Usage: node scripts/smoke-pilot-lesson1-composed.mjs http://127.0.0.1:<port> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, sizeName } from './smoke-pilot-cell.mjs';

const base = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1'].includes(base.hostname));
const cell = cellFromArgv();
const viewport = cell.viewport ?? { width: 1280, height: 900 };

const widgetId = 'trent-accounts-statement';
const scenarioId = 'trent-fy26-fy25';
const composition = {
  kind: 'composed', widgetId, scenarioId, year: '2026',
  blocks: [
    { kind: 'balance-check' },
    { kind: 'cash-walk' },
    { kind: 'group', children: [
      { kind: 'statement-lines', statement: 'balance', lines: ['inventory', 'cash-and-equivalents'], years: ['2026'] },
      { kind: 'year-compare', statement: 'cash', lines: ['opening-cash', 'closing-cash'] },
    ] },
  ],
};
/** The Tutor's workspace request for each turn, in order: all aimed at the top Widget pane. */
const replies = [
  { action: 'replace', pane: 'top', selection: composition },
  { action: 'replace', pane: 'top', selection: { kind: 'prepared', widgetId, scenarioId, preset: 'cash' } },
  { action: 'replace', pane: 'top', selection: { ...composition, blocks: [{ kind: 'statement-lines', statement: 'balance', lines: ['borrowings'], years: ['2026'] }], year: undefined } },
  { action: 'annotate', pane: 'top', target: { statement: 'cash', line: 'operating-cash', year: '2026' } },
];

/** Text of a region with runs of whitespace folded, for wording checks. */
const textOf = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ');

async function noHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, `${label}: the page scrolls sideways by ${overflow}px`);
}

const browser = await chromium.launch({ headless: true });
try {
  const context = await cellContext(browser, cell, { viewport });
  const page = await context.newPage();
  const records = [];
  page.on('console', async (message) => {
    if (!message.text().startsWith('tutor_widget')) return;
    records.push((await Promise.all(message.args().map((arg) => arg.jsonValue())))[1]);
  });
  const sent = [];
  await page.route('**/api/tutor', async (route) => {
    sent.push(route.request().postDataJSON());
    const turn = sent.length;
    await route.fulfill({ json: {
      status: 'completed', answer: `Synthetic teaching reply ${turn}`, citations: [],
      evidence: { turnId: `fixture-${turn}` }, workspaceRequest: JSON.parse(JSON.stringify(replies[turn - 1])),
    } });
  });
  await page.goto(new URL('/topics/numbers-and-stats/company-accounts', base).href);
  await assertCell(page, cell);

  const widget = page.locator('#widget-pane');
  // A Pinned view of the top pane shows in the bottom Widget pane.
  const pinned = page.locator('#widget-pane-bottom');
  const textbox = page.getByRole('textbox', { name: 'Ask the Tutor about this Lesson' });
  async function ask(question, turn) {
    await textbox.fill(question);
    await page.getByRole('button', { name: 'Ask Tutor', exact: true }).click();
    await page.getByText(`Synthetic teaching reply ${turn}`).waitFor();
  }
  const outcome = (turnId) => records.filter((record) => record.turnId === turnId).map((record) => record.outcome);
  const years = widget.getByRole('group', { name: 'Year for the balance check and cash walk' });

  // 1. The Tutor composes all four blocks; the untouched Prepared Widget is replaced.
  await ask('I have no idea why cash fell. Can you make it simpler?', 1);
  const card = widget.getByRole('article', { name: 'Trent Limited composed figures' });
  await card.waitFor();
  const words = await textOf(card);
  assert.match(words, /Trent Limited · Consolidated · Audited · ₹ crore/);
  assert.match(words, /Balances: 11,728\.58 = 4,620\.62 \+ 7,107\.96/);
  assert.match(words, /Closing cash 281\.36 = cash and cash equivalents on the balance sheet as at 31 March 2026, 281\.36\. Reconciles\./);
  assert.doesNotMatch(words, /Cash taken over on acquisition/);
  assert.match(words, /Inventories\s?Reported\s?2,289\.01/);
  assert.match(words, /Closing cash and cash equivalents\s?Derived\s?338\.47\s?281\.36\s?−57\.11/);
  for (const page of ['213', '215']) {
    assert.ok(await card.locator(`a[href$="#page=${page}"]`).count(), `cites PDF p. ${page}`);
  }
  assert.equal(await years.getByRole('button', { name: 'FY 2025–26' }).getAttribute('aria-pressed'), 'true');
  assert.equal(await widget.getByRole('region', { name: 'Composed financial statement Widget' }).count(), 1);
  assert.equal(await card.getByText('Tutor reference').count(), 0);
  assert.deepEqual(outcome('fixture-1'), ['displayed']);
  assert.deepEqual(records.find((record) => record.turnId === 'fixture-1').request, replies[0]);
  await noHorizontalOverflow(page, `composed Widget at ${sizeName(viewport)}`);

  // 2. Pin it, then switch the year: the live Widget changes, the Pinned view does not.
  await widget.getByRole('button', { name: 'Pin this view' }).click(); // the pin is in the pane's title bar
  const pinnedCard = pinned.getByRole('article', { name: 'Trent Limited composed figures' });
  await pinnedCard.waitFor();
  assert.match(await textOf(pinnedCard), /Pinned view · Fixed snapshot/);
  await years.getByRole('button', { name: 'FY 2024–25' }).click();
  const earlier = await textOf(card);
  assert.match(earlier, /Balances: 9,419\.64 = 3,836\.28 \+ 5,583\.36/);
  assert.match(earlier, /Cash taken over on acquisition/);
  assert.match(earlier, /Closing cash 338\.47 = cash and cash equivalents on the balance sheet as at 31 March 2025, 338\.47\. Reconciles\./);
  assert.match(await textOf(pinnedCard), /Balances: 11,728\.58 = 4,620\.62 \+ 7,107\.96/);
  assert.ok(outcome('fixture-1').includes('interaction'));
  await card.getByRole('button', { name: 'Reset live view' }).click();
  assert.equal(await years.getByRole('button', { name: 'FY 2025–26' }).getAttribute('aria-pressed'), 'true');

  // 3. The learner changed the Widget, so the Tutor's Prepared Widget arrives as an offer.
  await ask('Show me the cash flow statement', 2);
  assert.deepEqual(sent[1].paneSummary.panes.map((pane) => [pane.pane, pane.view, pane.selection.kind, pane.inputs, pane.changed]), [
    ['top', 'live', 'composed', { year: '2026' }, true],
    ['bottom', 'pinned', 'composed', { year: '2026' }, false],
  ], 'the pane summary carries the composition, its year and the Pinned view');
  assert.match(await textOf(widget), /The Tutor suggests cash\./);
  assert.deepEqual(outcome('fixture-2'), ['offered']);
  await widget.getByRole('button', { name: 'Accept suggested Widget' }).click();
  await widget.getByRole('article', { name: 'Trent Limited consolidated statements' }).waitFor();
  assert.equal(await widget.locator('select').inputValue(), 'cash');

  // 4. A composition naming an unknown line is invalid; the Widget stays as it was.
  await ask('Zoom in on borrowings', 3);
  await widget.getByText('Widget suggestion could not be loaded. Your existing work is unchanged.').waitFor();
  assert.equal(await widget.locator('select').inputValue(), 'cash');
  assert.deepEqual(outcome('fixture-3'), ['invalid']);
  assert.deepEqual(sent[2].paneSummary.panes[0].inputs, { statement: 'cash', compareYears: false });

  // 5. Lesson 1 keeps its annotations on the Prepared Widget.
  await ask('Which figure is operating cash?', 4);
  await widget.getByText('Tutor reference').waitFor();
  assert.deepEqual(outcome('fixture-4'), ['displayed']);

  // 6. The composed Widget fits a phone width without sideways scrolling.
  await page.setViewportSize({ width: 390, height: 844 });
  await pinned.getByRole('article', { name: 'Trent Limited composed figures' }).scrollIntoViewIfNeeded();
  await noHorizontalOverflow(page, 'composed Pinned view at 390 × 844');

  await context.close();
  console.log('company-accounts Lesson 1 Composed Widget fixture passed', `(${cellName(cell)})`);
} finally {
  await browser.close();
}
