// The Saved notes panel on isolated local Lesson routes, with synthetic Tutor replies
// only: the "Saved notes · N" button in the pilot Lessons' Lesson bar, the non-modal
// panel over the Widget column while the Tutor stays usable, editing a note's line,
// "Open beside", "Delete", Escape back to the button, a reload, two tabs, and no
// button in other Lessons. Runs side by side (1512 × 860, dark) and stacked (390 × 844, light),
// with reduced motion, or in the one cell its flags name.
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, stacked, launchBrowser } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname), 'Usage: node scripts/smoke-pilot-saved-notes-panel.mjs http://127.0.0.1:<port> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]');
const cell = cellFromArgv();

const notesKey = slug => `diversify-pilot-notes:${slug}:v1`;
const lessons = [
  {slug:'company-accounts', change:pane => pane.locator('select').first().selectOption('cash')},
  {slug:'when-a-sale-counts', change:pane => pane.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button').nth(2).click()},
];
const layouts = cell.viewport || cell.theme || cell.motion ? [{
  name: stacked(cell.viewport ?? {width:1280,height:720}) ? 'stacked' : 'side by side',
  viewport: cell.viewport ?? {width:1280,height:720}, theme: cell.theme ?? 'dark', motion: cell.motion ?? 'reduce',
}] : [
  {name:'side by side', viewport:{width:1512,height:860}, theme:'dark', motion:'reduce'},
  {name:'stacked', viewport:{width:390,height:844}, theme:'light', motion:'reduce'},
];
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

async function lessonPage(context, slug) {
  const page = await context.newPage();
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
  let turns = 0;
  await page.route('**/api/tutor', route => route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+(++turns),citations:[],evidence:{turnId:'fixture-'+turns}}}));
  await page.goto(new URL('/topics/numbers-and-stats/'+slug, base).href);
  await assertCell(page, cell);
  await page.locator('#widget-pane').waitFor();
  await page.waitForFunction(() => document.readyState === 'complete');
  await settle(page);
  const button = page.locator('.lesson-bar').getByRole('button',{name:/^Saved notes/});
  const panel = page.getByRole('dialog',{name:'Saved notes'});
  const count = async () => Number((await button.innerText()).match(/· (\d+)/)?.[1]);
  // A tab writes its notes holding the Lesson's Web Lock; taking the lock after it waits for that write.
  const stored = async () => JSON.parse(await page.evaluate(async key => { await navigator.locks?.request(key, () => {}); return localStorage.getItem(key); }, notesKey(slug)) ?? '{"notes":[]}').notes;
  /** The focused control's name, or the Widget pane whose region has focus. */
  const focused = () => page.evaluate(() => {
    const active = document.activeElement;
    if (active?.matches('[role="region"]') && active.closest('section[data-pane-key]')) return active.closest('section').id;
    return active?.getAttribute('aria-label') ?? active?.getAttribute('aria-controls') ?? active?.tagName;
  });
  return {page, errors, button, panel, count, stored, focused,
    top:page.locator('#widget-pane'), bottom:page.locator('#widget-pane-bottom'),
    announced:() => page.locator('#widget-pane-announcements').innerText()};
}

const browser = await launchBrowser(cell);
try {
  for (const layout of layouts) {
    for (const {slug, change} of lessons) {
      const context = await cellContext(browser, {viewport:layout.viewport, theme:layout.theme, motion:layout.motion});
      const t = await lessonPage(context, slug);
      const {page, button, panel} = t;

      // The button names the count once notes are read; the panel starts closed and empty.
      await page.waitForFunction(() => /· 0$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]')?.textContent ?? ''));
      assert.equal(await button.getAttribute('aria-expanded'), 'false');
      assert.equal(await panel.count(), 0, 'the panel is closed');

      // Keyboard only: open it from the Lesson bar. Focus moves into the labelled panel, which shows its empty state.
      await button.focus();
      await page.keyboard.press('Enter');
      await panel.waitFor();
      assert.equal(await button.getAttribute('aria-expanded'), 'true');
      assert.equal(await t.focused(), 'Close Saved notes', 'focus moves into the panel');
      await panel.getByText('No notes yet.', {exact:false}).waitFor();
      const box = await panel.locator(':scope > div').boundingBox();
      const column = await page.locator('#widget-workspace').boundingBox();
      assert(box.x >= column.x - 1 && box.x + box.width <= column.x + column.width + 1, 'the panel sits over the Widget column');
      assert(box.y >= -1 && box.y < layout.viewport.height, 'the panel is in view');
      assert.equal(await t.top.getAttribute('inert'), '', 'the Widget panes it covers are out of reach');
      assert.equal(await page.locator('#tutor-pane').getAttribute('inert'), null, 'the Tutor is not');
      // Escape closes the panel and returns focus to the button.
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
      assert.equal(await t.focused(), 'saved-notes', 'focus returns to the Saved notes button');
      assert.equal(await button.getAttribute('aria-expanded'), 'false');
      assert.equal(await t.top.getAttribute('inert'), null);
      if (box.x > column.x + 40) {
        // Where the panel is narrower than the Widget column (side by side, or stacked in a wide window),
        // a click on the dimmed column beside it closes it without scrolling. Stacked, opening the panel
        // has already scrolled it into view.
        await button.click();
        await panel.waitFor();
        await page.waitForFunction(() => new Promise(resolve => { const y = scrollY; requestAnimationFrame(() => requestAnimationFrame(() => resolve(scrollY === y))); }));
        const scrolled = await page.evaluate(() => window.scrollY);
        const sheet = await panel.locator(':scope > div').boundingBox();
        await page.mouse.click(column.x + 20, sheet.y + 200);
        await panel.waitFor({state:'hidden'});
        assert.equal(await page.evaluate(() => window.scrollY), scrolled, 'closing by a click beside the panel does not scroll');
        assert.equal(await t.focused(), 'saved-notes');
      }

      // Pin two views: N follows.
      await t.top.getByRole('button',{name:'Pin this view'}).click();
      await t.bottom.waitFor();
      await page.waitForFunction(() => /· 1$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
      await change(t.top);
      await t.top.getByRole('button',{name:'Pin this view'}).click();
      await page.waitForFunction(() => /· 2$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
      await t.bottom.getByRole('button',{name:/^Close /}).click();
      await t.bottom.waitFor({state:'detached'});
      const [newest, oldest] = await t.stored();

      // The Tutor stays usable while the panel is open: ask a question and get the reply, panel still open.
      await button.click();
      await panel.waitFor();
      const items = panel.getByRole('listitem');
      assert.equal(await items.count(), 2);
      const captions = await panel.getByRole('heading',{level:3}).allInnerTexts();
      assert.match(captions[0], /^Trent Limited · .+ · .+ · PDF p\. \d+$/, 'each note has its caption');
      assert.notEqual(captions[0], captions[1]);
      await page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'}).fill('What does this note show?');
      await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
      await page.getByText('Synthetic teaching reply 1').waitFor();
      assert(await panel.isVisible(), 'the panel stays open while the learner talks to the Tutor');

      // Edit the older note's line, up to 140 characters; it is saved as the learner types.
      const line = items.nth(1).getByRole('textbox',{name:'Your line'});
      await line.fill('Kept to compare with the live view. '.repeat(5));
      assert.equal((await line.inputValue()).length, 140, 'the line stops at 140 characters');
      await line.fill('Kept to compare with the live view');
      await page.waitForFunction(([key, text]) => localStorage.getItem(key).includes(text), [notesKey(slug), 'Kept to compare with the live view']);
      assert.deepEqual((await t.stored()).map(note => note.line), ['', 'Kept to compare with the live view']);

      // "Open beside" shows that note as a Pinned view beside the live Widget, closes the panel and focuses the pane.
      const liveBefore = await t.top.locator(':scope > [role="region"]').innerText();
      await items.nth(1).getByRole('button',{name:'Open beside'}).click();
      await panel.waitFor({state:'hidden'});
      await t.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
      assert.equal(await t.announced(), 'Pinned view shown in the bottom Widget pane.');
      assert.equal(await t.focused(), 'widget-pane-bottom', 'focus goes to the pane that shows the note');
      assert.equal(await t.top.locator(':scope > [role="region"]').innerText(), liveBefore, 'the live Widget is unchanged');

      // "Delete" the note that pane shows: the pane closes cleanly and the other note keeps focus in the list.
      await button.click();
      await panel.waitFor();
      await panel.getByRole('listitem').nth(1).getByRole('button',{name:'Delete'}).click();
      await page.waitForFunction(() => /· 1$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
      assert.equal(await panel.getByRole('listitem').count(), 1);
      assert.equal(await t.bottom.count(), 0, 'no pane is left showing the deleted note');
      assert.equal(await t.announced(), 'Note deleted. The bottom Widget pane that showed it closed.');
      assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-note-caption')), true, 'focus moves to the remaining note');
      assert.deepEqual(await t.stored(), [newest]);
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
      assert.equal(await t.focused(), 'saved-notes');

      // Reload: the note and its line are kept.
      await button.click();
      await panel.getByRole('listitem').first().getByRole('textbox',{name:'Your line'}).fill('After the reload');
      await page.waitForFunction(([key]) => localStorage.getItem(key).includes('After the reload'), [notesKey(slug)]);
      await page.reload();
      await page.locator('#widget-pane').waitFor();
      await page.waitForFunction(() => /· 1$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]')?.textContent ?? ''));
      await button.click();
      await panel.waitFor();
      assert.equal(await panel.getByRole('textbox',{name:'Your line'}).inputValue(), 'After the reload');
      assert.equal((await t.stored())[0].selection.kind, newest.selection.kind);
      assert.notDeepEqual(oldest, newest);
      assert.deepEqual(t.errors, [], 'no console errors');
      await context.close();
      console.log(slug, layout.name, 'Saved notes panel passed', `(${cellName({viewport:layout.viewport, theme:layout.theme, motion:layout.motion})})`);
    }
  }

  // Two tabs of one Lesson: a note deleted in one stays deleted in the other, and a
  // note pinned in the other a moment earlier is kept.
  const shared = await cellContext(browser, cell);
  const a = await lessonPage(shared, 'company-accounts');
  const b = await lessonPage(shared, 'company-accounts');
  await a.top.getByRole('button',{name:'Pin this view'}).click();
  await a.page.locator('#widget-pane').locator('select').first().selectOption('income');
  await a.top.getByRole('button',{name:'Pin this view'}).click();
  await b.page.waitForFunction(() => /· 2$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
  // Tab B pins a new view, then tab A deletes one of the first two.
  await b.page.locator('#widget-pane').locator('select').first().selectOption('cash');
  await b.top.getByRole('button',{name:'Pin this view'}).click();
  await a.button.click();
  await a.panel.getByRole('listitem').last().getByRole('button',{name:'Delete'}).click();
  for (const tab of [a, b]) {
    await tab.page.waitForFunction(() => /· 2$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
  }
  const kept = await a.stored();
  assert.equal(kept.length, 2);
  assert.deepEqual(kept.map(note => note.inputs.statement).sort(), ['cash','income'], 'the deleted balance sheet note stays deleted; the cash note from tab B is kept');
  // Tab B writes again; the deleted note does not come back.
  await b.button.click();
  await b.panel.getByRole('listitem').first().getByRole('textbox',{name:'Your line'}).fill('From tab B');
  await a.page.waitForFunction(() => document.body.innerText.includes('From tab B') || [...document.querySelectorAll('#saved-notes input')].some(input => input.value === 'From tab B'));
  assert.equal(await a.count(), 2);
  assert.equal((await b.stored()).length, 2);
  // Both tabs pin a new view at the same moment. Each takes its turn at storage under the
  // Lesson's lock and merges the other's note first, so neither note is lost.
  for (const tab of [a, b]) {
    await tab.button.click();
    await tab.panel.waitFor({state:'hidden'});
  }
  await a.page.locator('#widget-pane').locator('select').first().selectOption('balance');
  await b.page.locator('#widget-pane').getByRole('button',{name:'Compare years'}).click();
  const pinNow = tab => tab.page.evaluate(() => document.querySelector('#widget-pane button[aria-label="Pin this view"]').click());
  await Promise.all([pinNow(a), pinNow(b)]);
  for (const tab of [a, b]) {
    await tab.page.waitForFunction(() => /· 4$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
  }
  assert.deepEqual((await a.stored()).map(note => `${note.inputs.statement}${note.inputs.compareYears ? '+compare' : ''}`).sort(),
    ['balance','cash','cash+compare','income'], 'both notes pinned at once are stored');
  await shared.close();
  console.log('two tabs passed', `(${cellName(cell)})`);

  // At fifty notes, deleting one lets the learner pin again.
  const full = await cellContext(browser, cell);
  const keys = ['inventory','cash-and-equivalents','other-assets','total-assets','total-liabilities','total-equity','total-liabilities-and-equity'];
  const fifty = keys.flatMap((first,index) => keys.slice(index+1).flatMap(second => [['2026'],['2025'],['2025','2026']].map(years => ({
    selection:{kind:'composed',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',blocks:[{kind:'statement-lines',statement:'balance',lines:[first,second],years}]},
    inputs:{year:null}, line:'',
  })))).slice(0,50);
  await full.addInitScript(([key, notes]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded','1'); localStorage.setItem(key, JSON.stringify({version:1,notes})); } }, [notesKey('company-accounts'), fifty]);
  const f = await lessonPage(full, 'company-accounts');
  await f.page.waitForFunction(() => /· 50$/.test(document.querySelector('.lesson-bar [aria-controls="saved-notes"]').textContent));
  await f.top.getByRole('button',{name:'Pin this view'}).click();
  await f.top.locator('[data-notes-full]').waitFor();
  await f.button.click();
  assert.equal(await f.panel.getByRole('listitem').count(), 50);
  await f.panel.getByText('50 of 50 notes, newest first.', {exact:false}).waitFor();
  await f.panel.getByRole('listitem').last().getByRole('button',{name:'Delete'}).click();
  await f.page.keyboard.press('Escape');
  assert.equal(await f.top.locator('[data-notes-full]').count(), 0, 'the full notice goes below fifty');
  await f.top.getByRole('button',{name:'Pin this view'}).click();
  await f.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
  assert.equal(await f.count(), 50);
  await full.close();
  console.log('company-accounts fifty notes passed', `(${cellName(cell)})`);

  // Other Lessons have no Saved notes button.
  const other = await cellContext(browser, cell);
  const page = await other.newPage();
  for (const path of ['/topics/numbers-and-stats/reading-profit', '/topics/basics-of-finance/present-value']) {
    await page.goto(new URL(path, base).href);
    await page.locator('.lesson-bar').waitFor();
    assert.equal(await page.getByRole('button',{name:/Saved notes/}).count(), 0, `${path} has no Saved notes button`);
  }
  await other.close();
  console.log('other Lessons passed', `(${cellName(cell)})`);
} finally { await browser.close(); }
