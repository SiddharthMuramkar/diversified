// Saved notes on isolated local Lesson routes, with synthetic Tutor replies only:
// a pinned view is saved and survives a reload, the Tutor's suggest-pin prompt,
// the 50-note limit, and notes without browser storage.
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, launchBrowser } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname), 'Usage: node scripts/smoke-pilot-saved-notes.mjs http://127.0.0.1:<port> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]');
const cell = cellFromArgv();

const statement = preset => ({kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset});
const sale = preset => ({kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset});
const notesKey = slug => `diversify-pilot-notes:${slug}:v1`;
const lessons = [
  {slug:'company-accounts',opening:{selection:statement('balance'),inputs:{statement:'balance',compareYears:false}}},
  {slug:'when-a-sale-counts',opening:{selection:sale('delivery-31-mar-payment-2-apr'),inputs:{scenarioId:'delivery-31-mar-payment-2-apr'}}},
];

/** A page with the Tutor intercepted: each question gets the next workspace request, and console records are kept. */
async function lessonPage(context, slug, requests = [], {theme} = {}) {
  const page = await context.newPage();
  const sent = [];
  const records = [];
  page.on('console', async message => {
    if (message.text().startsWith('tutor_widget')) records.push(await message.args()[1].jsonValue());
  });
  await page.route('**/api/tutor', async route => {
    sent.push(route.request().postDataJSON());
    const request = requests[sent.length - 1];
    await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+sent.length,citations:[],evidence:{turnId:'fixture-'+sent.length},
      ...(request ? {workspaceRequest:request} : {})}});
  });
  await page.goto(new URL('/topics/numbers-and-stats/'+slug, base).href);
  await assertCell(page, cell, {theme});
  const top = page.locator('#widget-pane');
  await top.waitFor();
  const ask = async question => {
    await page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'}).fill(question);
    await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
    await page.getByText('Synthetic teaching reply '+sent.length).waitFor();
  };
  const recorded = async (turnId, fields) => {
    const matches = () => records.some(record => record.turnId===turnId && Object.entries(fields).every(([key,value]) => record[key]===value));
    for (let tries=0; tries<80 && !matches(); tries++) await new Promise(resolve => setTimeout(resolve,25));
    assert(matches(), `a tutor_widget record for ${turnId} with ${JSON.stringify(fields)}`);
  };
  // A tab writes its notes holding the Lesson's Web Lock; taking the lock after it waits for that write.
  const stored = () => page.evaluate(async key => { await navigator.locks?.request(key, () => {}); return localStorage.getItem(key); }, notesKey(slug));
  /** Notes are read once the page is interactive; wait for that before acting. */
  await page.waitForFunction(() => document.readyState === 'complete');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return {page, top, bottom:page.locator('#widget-pane-bottom'), sent, ask, recorded, stored};
}

/** Distinct Lesson 1 views: Composed Widgets of two balance sheet lines in one or both years. */
function manyLesson1Notes(count) {
  const lines = ['inventory','cash-and-equivalents','other-assets','total-assets','total-liabilities','total-equity','total-liabilities-and-equity'];
  return lines.flatMap((first,index) => lines.slice(index+1).flatMap(second => [['2026'],['2025'],['2025','2026']].map(years => ({
    selection:{kind:'composed',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',blocks:[{kind:'statement-lines',statement:'balance',lines:[first,second],years}]},
    inputs:{year:null}, line:'',
  })))).slice(0,count);
}

const browser = await launchBrowser(cell);
try {
  for (const {slug, opening} of lessons) {
    const lesson1 = slug === 'company-accounts';
    const editTop = async (pane, choice) => lesson1
      ? pane.locator('select').selectOption(choice)
      : pane.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button').nth(choice).click();

    // 1. Pin to note to bottom pane, and the note survives a reload.
    const context = await cellContext(browser, cell);
    const first = await lessonPage(context, slug, [{action:'suggest-pin',pane:'top'}, {action:'suggest-pin',pane:'top'}]);
    assert.equal(await first.stored(), null, 'no notes until the learner pins');
    await first.top.getByRole('button',{name:'Pin this view'}).click();
    await first.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
    const saved = JSON.parse(await first.stored());
    assert.deepEqual(saved, {version:1,notes:[{...opening,line:''}]}, 'the note holds the frozen selection and its committed inputs');
    await editTop(first.top, lesson1 ? 'cash' : 2);
    await first.bottom.getByText('Live versus pinned').waitFor();

    // The Tutor suggests pinning the edited view; pinning from the prompt saves a second note.
    await first.ask('Is this worth keeping?');
    const prompt = first.top.locator('[data-pin-prompt]');
    await prompt.getByText('The Tutor suggests pinning this view to Saved notes.').waitFor();
    assert.equal(await first.page.locator('#widget-pane-announcements').innerText(), 'The Tutor suggests pinning the top Widget pane.');
    await first.recorded('fixture-1',{action:'suggest-pin',pane:'top',outcome:'displayed'});
    assert.equal(await first.top.getByRole('button',{name:'Pin this view',exact:true}).count(),1,'the title bar pin and the prompt pin have distinct names');
    await first.top.getByRole('group',{name:'The Tutor suggests pinning this view to Saved notes.'}).waitFor(); // the prompt is a labelled group
    // Scrolled to the foot of its pane (or, stacked, the page scrolled through it), the prompt stays in sight.
    const region = first.top.locator(':scope > [role="region"]');
    const sight = await region.evaluate(element => {
      if (['auto','scroll'].includes(getComputedStyle(element).overflowY)) element.scrollTop = element.scrollHeight;
      else window.scrollTo({top: element.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: 'instant'});
      const box = element.getBoundingClientRect();
      const bar = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      return {scrolled: element.scrollTop + window.scrollY, top: Math.max(box.top, bar, 0), bottom: Math.min(box.bottom, window.innerHeight)};
    });
    assert(sight.scrolled > 0, 'the pane or the page scrolled');
    const promptBox = await prompt.boundingBox();
    assert(promptBox.y >= sight.top - 1 && promptBox.y + promptBox.height <= sight.bottom + 1, `the prompt stays in sight while the learner scrolls its pane (${JSON.stringify({promptBox, sight})})`);
    await prompt.getByRole('button',{name:'Pin this view, as the Tutor suggests',exact:true}).click();
    await prompt.waitFor({state:'detached'});
    await first.recorded('fixture-1',{pane:'top',outcome:'accepted'});
    assert.equal(JSON.parse(await first.stored()).notes.length, 2, 'pinning from the prompt saves the view');
    assert(!JSON.stringify(first.sent).includes('"line"'), 'no note reaches the Tutor request');

    // Reload: the notes are still there, panes start from the Lesson's opening pane.
    const beforeReload = await first.stored();
    await first.page.reload();
    await first.top.waitFor();
    await first.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await first.bottom.count(), 0, 'notes open no pane');
    assert.equal(await first.stored(), beforeReload, 'reading the notes rewrites nothing');
    // The page knows the opening view is already saved: the Tutor's suggestion is ignored, and pinning keeps one note.
    await first.ask('Should I pin this?');
    await first.recorded('fixture-2',{action:'suggest-pin',outcome:'ignored'});
    assert.equal(await first.top.locator('[data-pin-prompt]').count(), 0);
    assert.deepEqual(first.sent.at(-1).paneSummary.panes.map(pane => pane.view), ['live'], 'the Tutor sees the pane, not the notes');
    await first.top.getByRole('button',{name:'Pin this view'}).click();
    await first.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
    assert.equal(await first.stored(), beforeReload, 'the same view is one note');
    assert.deepEqual(JSON.parse(beforeReload).notes.at(-1), {...opening,line:''}, 'notes are kept newest first');
    await context.close();

    // 2. A note written by an older version or tampered with is ignored without breaking the Lesson.
    const legacy = await cellContext(browser, cell);
    await legacy.addInitScript(([key, opening]) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, JSON.stringify({version:1,notes:[{...opening,line:'x'.repeat(141)},{...opening,line:'Kept 4711',extra:true},{...opening,line:'Kept'}]}));
      localStorage.setItem(key.replace(':v1', ':v0'), '{"pins":[1,2,3]}');
    }, [notesKey(slug), opening]);
    const tampered = await lessonPage(legacy, slug);
    await tampered.top.getByRole('button',{name:'Pin this view'}).click();
    await tampered.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
    await editTop(tampered.top, lesson1 ? 'income' : 1);
    // The title-bar pin is "Pin this view"; its tooltip describes that it replaces the Pinned view.
    const replacePin = tampered.top.getByRole('button',{name:'Pin this view'});
    assert.equal(await replacePin.evaluate(button=>document.getElementById(button.getAttribute('aria-describedby'))?.textContent), 'Replace pinned view');
    await replacePin.click();
    const rewritten = JSON.parse(await tampered.stored());
    assert.equal(rewritten.notes.length, 2, 'the new note and the one valid stored note');
    assert.deepEqual(rewritten.notes[1], {...opening,line:'Kept'}, 'the valid note keeps its line');
    assert(!/4711|xxxx/.test(JSON.stringify(rewritten)), 'invalid notes are not written back');
    await legacy.close();
    console.log(slug, 'saved notes passed', `(${cellName(cell)})`);
  }

  // 3. At fifty notes, pinning a new view saves nothing and asks the learner to delete a note first.
  const full = await cellContext(browser, cell);
  const fifty = manyLesson1Notes(50);
  await full.addInitScript(([key, notes]) => localStorage.setItem(key, JSON.stringify({version:1,notes})), [notesKey('company-accounts'), fifty]);
  const atLimit = await lessonPage(full, 'company-accounts');
  const before = await atLimit.stored();
  await atLimit.top.getByRole('button',{name:'Pin this view'}).click();
  await atLimit.top.getByText('Saved notes already holds 50 notes for this Lesson. Delete one to pin this view.').waitFor();
  assert.equal(await atLimit.page.locator('#widget-pane-announcements').innerText(), 'Saved notes is full. Nothing was pinned.');
  assert.equal(await atLimit.bottom.count(), 0, 'no Pinned view without its note');
  assert.equal(await atLimit.stored(), before, 'nothing is added or dropped');
  await full.close();
  console.log('company-accounts fifty-note limit passed', `(${cellName(cell)})`);

  // 4. Without browser storage, notes still work for the visit and a quiet notice says they won't persist.
  const blocked = await cellContext(browser, cell);
  await blocked.addInitScript(() => {
    const refuse = () => { throw new DOMException('Storage is disabled', 'SecurityError'); };
    Storage.prototype.getItem = refuse;
    Storage.prototype.setItem = refuse;
  });
  // With storage blocked the stored theme cannot be read, so the page stays dark (lib/theme.ts).
  const memory = await lessonPage(blocked, 'company-accounts', [], {theme: 'dark'});
  await memory.page.getByText('Saved notes are temporary while browser storage is unavailable.').waitFor();
  await memory.top.getByRole('button',{name:'Pin this view'}).click();
  await memory.bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
  await blocked.close();
  console.log('company-accounts notes without storage passed', `(${cellName(cell)}; the page stays dark without storage)`);
} finally { await browser.close(); }
