// The Lesson bar and the slimmer site bar on every kind of Lesson page, and the
// unchanged site bar elsewhere. Local built routes only. Requires Playwright and
// Chromium in the caller's environment, like the other smoke scripts.
// Usage: node scripts/smoke-pilot-lesson-bar.mjs <origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
// In a cell, the one-row checks run when the window is at least 1280px wide, the wrapping checks always.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, sizeName } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname), 'Use an isolated loopback origin.');
const cell = cellFromArgv();
const inCell = Boolean(cell.viewport || cell.theme || cell.motion);
const cellSize = cell.viewport ?? {width:1512,height:860};
/** One-row checks: both themes at 1512 × 860, or the cell's theme when the cell is at least 1280px wide. */
const rowRuns = inCell
  ? (cellSize.width >= 1280 ? [{theme: cell.theme ?? 'dark', size: cellSize}] : [])
  : ['dark','light'].map(theme => ({theme, size:{width:1512,height:860}}));
/** Wrapping checks: three narrower windows, or the cell's own. */
const wrapRuns = inCell
  ? [{theme: cell.theme, size: cellSize}]
  : [{width:1280,height:650},{width:820,height:700},{width:390,height:844}].map(size => ({theme: null, size}));

const HEADER_BUDGET = 90; // px above the panes on a laptop (spec #41)
const TARGET = 44; // the project's 2.75rem target, in px
const near = (actual, expected) => Math.abs(actual - expected) <= 0.5;
const lessons = [
  ['pilot Lesson 1', '/topics/numbers-and-stats/company-accounts', '#tutor-pane'],
  ['pilot Lesson 2', '/topics/numbers-and-stats/when-a-sale-counts', '#tutor-pane'],
  ['engine Lesson with the longest title', '/topics/numbers-and-stats/what-a-company-owes', '#tutor-pane'],
  ['present value', '/topics/basics-of-finance/present-value', '#tutor-pane'],
  ['In progress preview', '/topics/corporate-finance-and-valuation/price-multiples', null],
];
const otherPages = ['/', '/topics', '/topics/numbers-and-stats', '/about'];

// Runs in the page.
function measure(paneSelector) {
  const box = (element) => element?.getBoundingClientRect().toJSON();
  const shown = (element) => { const { width, height } = element.getBoundingClientRect(); return width > 0 && height > 0; };
  const bar = document.querySelector('main .lesson-bar');
  const nav = bar?.querySelector('nav[aria-label="Breadcrumbs"]');
  const items = nav ? [...nav.querySelectorAll(':scope > ol > li')] : [];
  const h1s = [...document.querySelectorAll('h1')];
  const tag = bar?.querySelector('.lesson-position');
  const header = document.querySelector('.site-header');
  return {
    theme: document.documentElement.dataset.theme,
    h1Count: h1s.length,
    titleEndsTrail: h1s.length === 1 && items.at(-1)?.querySelector(':scope > h1') === h1s[0],
    tagFollowsTrail: Boolean(nav && tag && nav.compareDocumentPosition(tag) & Node.DOCUMENT_POSITION_FOLLOWING),
    tagText: tag?.textContent ?? '',
    header: box(header),
    headerRule: getComputedStyle(header).borderBlockEndWidth,
    bar: box(bar),
    firstCrumb: box(items[0]),
    title: box(h1s[0]),
    tag: box(tag),
    paneTop: paneSelector ? box(document.querySelector(paneSelector))?.top : null,
    pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
    barOverflow: bar ? bar.scrollWidth - bar.clientWidth : 0,
    targets: [...document.querySelectorAll('.site-header :is(a, button), main .lesson-bar :is(a, button)')]
      .filter(shown)
      .map((element) => ({ name: element.textContent.trim() || element.getAttribute('aria-label'), ...box(element) })),
  };
}

function assertTargets(m, where) {
  for (const target of m.targets) {
    assert(target.height >= TARGET - 0.5 && target.width >= TARGET - 0.5,
      `${where}: "${target.name}" is ${target.width}×${target.height}px, under the 2.75rem target`);
  }
}

function assertNoOverflow(m, where) {
  assert(m.pageOverflow <= 0, `${where}: the page scrolls sideways by ${m.pageOverflow}px`);
  assert(m.barOverflow <= 0, `${where}: the Lesson bar overflows by ${m.barOverflow}px`);
}

const browser = await chromium.launch({headless:true});
try {
  for (const {theme, size} of rowRuns) {
    const context = await cellContext(browser, {...cell, viewport: size, theme});
    const page = await context.newPage();

    for (const [name, path, pane] of lessons) {
      const where = `${name} ${theme} ${sizeName(size)}`;
      await page.goto(new URL(path,base).href);
      await assertCell(page, {...cell, viewport: size, theme});
      const m = await page.evaluate(measure, pane);
      assert.equal(m.theme, theme);
      assert.equal(m.h1Count, 1, `${where}: one h1`);
      assert(m.titleEndsTrail, `${where}: the Lesson title is the last step of the breadcrumb trail`);
      assert(m.tagFollowsTrail, `${where}: the tag follows the title`);
      assert.match(m.tagText, /Topic \d+ · Lesson \d+/);
      assert.match(m.tagText, /Available|In progress/);
      assert(near(m.header.height, TARGET), `${where}: site bar is ${m.header.height}px, not 2.75rem`);
      assert(near(m.bar.height, TARGET), `${where}: the Lesson bar is ${m.bar.height}px, not one 2.75rem row`);
      assert(m.title.top < m.tag.bottom && m.tag.top < m.title.bottom, `${where}: title and tag share the row`);
      assert(m.bar.bottom <= HEADER_BUDGET + 0.5, `${where}: header ends at ${m.bar.bottom}px`);
      if (pane) assert(m.paneTop <= HEADER_BUDGET + 0.5, `${where}: the panes start at ${m.paneTop}px`);
      assertTargets(m, where);
      assertNoOverflow(m, where);
      console.log(where, `header ${Math.round(pane ? m.paneTop : m.bar.bottom)}px passed`);
    }

    for (const path of otherPages) {
      await page.goto(new URL(path,base).href);
      const m = await page.evaluate(measure, null);
      assert.equal(m.bar, undefined, `${path}: no Lesson bar`);
      assert(m.header.height >= 53.6 - 0.5 && m.headerRule === '1px', `${path} ${theme}: keeps the 3.35rem site bar and its rule`);
    }
    console.log(theme, sizeName(size), cell.motion ?? '', 'other pages keep their site bar');
    await context.close();
  }

  // Narrower windows: the bar wraps by its own width and nothing scrolls sideways.
  for (const {theme, size} of wrapRuns) {
    const context = await cellContext(browser, {...cell, viewport: size, theme});
    const page = await context.newPage();
    for (const [name, path, pane] of lessons) {
      const where = `${name} ${theme ?? ''} ${sizeName(size)}`;
      await page.goto(new URL(path,base).href);
      await assertCell(page, {...cell, viewport: size, theme});
      const m = await page.evaluate(measure, pane);
      assert.equal(m.h1Count, 1, `${where}: one h1`);
      assertTargets(m, where);
      assertNoOverflow(m, where);
      if (size.width >= 1280) {
        assert(m.bar.bottom <= HEADER_BUDGET + 0.5, `${where}: header ends at ${m.bar.bottom}px`);
        if (pane) assert(m.paneTop <= HEADER_BUDGET + 0.5, `${where}: the panes start at ${m.paneTop}px`);
      }
      if (size.width < 640) {
        assert(m.title.top >= m.firstCrumb.bottom - 0.5, `${where}: the title wraps below the trail`);
        assert(m.tag.top >= m.title.bottom - 0.5, `${where}: the tag wraps below the title`);
      }
    }
    console.log(sizeName(size), theme ?? '', cell.motion ?? '', 'Lesson bar wraps without overflow passed');
    await context.close();
  }
} finally {
  await browser.close();
}
