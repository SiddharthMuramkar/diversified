// Isolated local Lesson routes with synthetic Tutor replies only: the Tutor folds a
// Widget pane away, and asks before closing the learner's work.
// Usage: node scripts/smoke-pilot-fold-away.mjs <origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, launchBrowser } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname));
const cell = cellFromArgv();
const statement = preset => ({kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset});
const sale = preset => ({kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset});
const breakdown = {...sale('delivery-31-mar-payment-2-apr'),kind:'composed',blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]};
const foldAway = pane => ({action:'fold-away',pane});
const browser = await launchBrowser(cell);
try {
  for (const slug of ['company-accounts','when-a-sale-counts']) {
    const context = await cellContext(browser, cell, {viewport:{width:1512,height:860}});
    const page = await context.newPage();
    const lesson1 = slug === 'company-accounts';
    // Each fixture turn: the workspace request the Tutor sends, and whether the reply is held back.
    const turns = [
      {request:{action:'open',selection:lesson1 ? statement('cash') : breakdown}},
      {request:foldAway('bottom'),held:true},
      {request:{action:'open',selection:lesson1 ? statement('income') : sale('delivery-2-apr-payment-30-mar')}},
      {request:foldAway('bottom'),held:true},
      {request:foldAway('bottom')},
      {request:{action:'open',selection:lesson1 ? statement('cash') : breakdown}},
      {request:foldAway('bottom'),held:true},
      {request:foldAway('top'),held:true},
      {request:{action:'replace',pane:'top',selection:lesson1 ? statement('income') : sale('delivery-2-apr-payment-30-mar')}},
    ];
    let turn = 0;
    let release;
    const records = [];
    page.on('console',async message=>{
      if (!message.text().startsWith('tutor_widget')) return;
      records.push(await message.args()[1].jsonValue());
    });
    await page.route('**/api/tutor', async route => {
      const id = ++turn;
      const fixture = turns[id-1] ?? {};
      if (fixture.held) await new Promise(resolve => { release = resolve; });
      await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+id,citations:[],evidence:{turnId:'fixture-'+id},
        ...(fixture.request ? {workspaceRequest:fixture.request} : {})}});
    });
    await page.goto(new URL('/topics/numbers-and-stats/'+slug,base).href);
    await assertCell(page, cell);
    const top = page.locator('#widget-pane');
    const bottom = page.locator('#widget-pane-bottom');
    const column = page.locator('#widget-workspace');
    const announcement = page.locator('#widget-pane-announcements');
    const log = page.getByRole('log',{name:'Tutor conversation'});
    const message = id => log.locator('article',{hasText:'Synthetic teaching reply '+id});
    const scenarios = pane => pane.getByRole('group',{name:'Delivery and payment combinations'});
    const selected = pane => lesson1 ? pane.locator('select').first().inputValue() : scenarios(pane).getByRole('button',{pressed:true}).innerText();
    const edit = async (pane, choice) => {
      if (lesson1) await pane.locator('select').first().selectOption(choice);
      else await scenarios(pane).getByRole('button').nth(choice).click();
    };
    const textbox = page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'});
    const ask = async question => {
      await textbox.fill(question);
      await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
    };
    /** Wait for a `tutor_widget` console record; they arrive asynchronously. */
    const recorded = async (turnId, fields) => {
      const matches = () => records.some(record=>record.turnId===turnId && Object.entries(fields).every(([key,value])=>record[key]===value));
      for (let tries=0; tries<80 && !matches(); tries++) await new Promise(resolve=>setTimeout(resolve,25));
      assert(matches(), `a tutor_widget record for ${turnId} with ${JSON.stringify(fields)}`);
    };
    /** Type an unsent draft and keep focus in it while the held reply lands. */
    const releaseWhileTyping = async draft => {
      while (!release) await new Promise(resolve=>setTimeout(resolve,25));
      await textbox.fill(draft);
      await textbox.focus();
      const go = release;
      release = undefined;
      go();
    };
    const draftAndFocusKept = async (draft, why) => {
      assert.equal(await textbox.inputValue(),draft,`${why}: the draft never moves`);
      assert(await textbox.evaluate(element=>element===document.activeElement),`${why}: focus never moves`);
    };
    /** Side by side the Tutor pane scrolls on its own; stacked, only the page scrolls. */
    const tutorScroller = page.locator('#tutor-pane > [role="region"]');
    const sideBySide = () => tutorScroller.evaluate(element => ['auto','scroll'].includes(getComputedStyle(element).overflowY));
    const inTutorView = async locator => {
      const [box, view] = [await locator.boundingBox(), await tutorScroller.boundingBox()];
      return box.y >= view.y - 1 && box.y + box.height <= view.y + view.height + 1;
    };
    const fullHeight = async pane => {
      const box = await column.boundingBox();
      assert(Math.abs((await pane.boundingBox()).height-box.height)<2,'the remaining pane takes the full height');
    };
    await top.waitFor();
    assert.equal(await announcement.getAttribute('role'),'status','the announcements are a polite live region');
    const opening = await selected(top);

    // 1. The Tutor opens a helper pane below.
    await ask('I have no idea what this means');
    await bottom.waitFor();
    await recorded('fixture-1',{action:'open',pane:'bottom',outcome:'displayed'});

    // 2. The learner moved on: the untouched helper pane folds away without asking.
    await ask('Got it, thanks');
    await releaseWhileTyping('A follow-up I am still writing');
    await bottom.waitFor({state:'detached'});
    await message(2).waitFor();
    await draftAndFocusKept('A follow-up I am still writing','fold-away');
    assert.equal(await announcement.innerText(),'The Tutor folded away the bottom Widget pane.');
    assert.equal(await selected(top),opening,"the learner's Widget stays in the top pane");
    await fullHeight(top);
    assert.equal(await message(2).getByRole('group').count(),0,'nothing to ask');
    await recorded('fixture-2',{action:'fold-away',pane:'bottom',outcome:'folded'});

    // 3. A Pinned view takes the bottom pane.
    await ask('Show me another view');
    await bottom.waitFor();
    await top.getByRole('button',{name:/Pin this view|Replace pinned view/}).click();
    await bottom.getByRole('heading',{name:'Pinned view'}).waitFor();

    // 4. Fold-away on a Pinned view asks under that Tutor message; "Keep it" leaves everything as it was.
    await ask('That makes sense now');
    await releaseWhileTyping('Another unsent thought');
    const keepQuestion = message(4).getByRole('group',{name:'Close the bottom Widget pane?'});
    await keepQuestion.waitFor();
    await draftAndFocusKept('Another unsent thought','close question');
    if (await sideBySide()) {
      // The reply landed in view: its message from the start, and the question under it.
      assert(await inTutorView(message(4).getByText('You · That makes sense now')), 'the new message starts in view in the Tutor pane');
      assert(await inTutorView(keepQuestion), '"Close it" and "Keep it" are in view, not under the composer');
    }
    assert.equal(await announcement.innerText(),'The Tutor asks whether to close the bottom Widget pane. Answer under its reply.');
    await keepQuestion.getByText('It shows your Pinned view, which is kept either way.').waitFor();
    assert.equal(await bottom.getByRole('heading',{name:'Pinned view'}).count(),1,'the Pinned view stays until the learner answers');
    await recorded('fixture-4',{action:'fold-away',pane:'bottom',outcome:'asked'});
    const pinnedBefore = await selected(bottom);
    await keepQuestion.getByRole('button',{name:'Keep it'}).click();
    await message(4).getByText('You kept the bottom Widget pane.').waitFor();
    assert.equal(await message(4).getByRole('button').count(),0,'answered once');
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'You kept the bottom Widget pane.','focus stays where the answer was');
    assert.equal(await selected(bottom),pinnedBefore);
    assert.equal(await announcement.innerText(),'You kept the bottom Widget pane.');
    await recorded('fixture-4',{pane:'bottom',outcome:'declined'});

    // 5. Asked again, "Close it" closes the pane; the Pinned view is kept.
    await ask('I am ready to move on');
    const closeQuestion = message(5).getByRole('group',{name:'Close the bottom Widget pane?'});
    await closeQuestion.waitFor();
    await closeQuestion.getByRole('button',{name:'Close it'}).click();
    await bottom.waitFor({state:'detached'});
    await message(5).getByText('You closed the bottom Widget pane. Your Pinned view is kept.').waitFor();
    assert.equal(await announcement.innerText(),'Bottom Widget pane closed.');
    await fullHeight(top);
    await recorded('fixture-5',{pane:'bottom',outcome:'accepted'});
    await recorded('fixture-5',{action:'fold-away',pane:'bottom',outcome:'folded'});

    // 6. A late fold-away of a pane the learner changed after asking becomes a close question.
    await ask('Break it down again');
    await bottom.waitFor();
    await ask('OK, next idea');
    await top.getByText(/Tutor is answering/).waitFor();
    await edit(bottom, lesson1 ? 'income' : 2);
    const changedBottom = await selected(bottom);
    // The learner scrolls up to read earlier messages while the Tutor answers: the reply leaves them there.
    const readingAt = await tutorScroller.evaluate(element => { element.scrollTop = 0; return element.scrollTop; });
    await releaseWhileTyping('Still typing');
    const lateQuestion = message(7).getByRole('group',{name:'Close the bottom Widget pane?'});
    await lateQuestion.waitFor();
    await lateQuestion.getByText('You have worked in this Widget, so the Tutor asks first.').waitFor();
    await draftAndFocusKept('Still typing','late close question');
    assert.equal(await tutorScroller.evaluate(element => element.scrollTop), readingAt, 'a learner reading earlier messages is not scrolled away');
    assert.equal(await selected(bottom),changedBottom,'the changed Widget stays');
    await recorded('fixture-7',{action:'fold-away',pane:'bottom',outcome:'asked'});
    await lateQuestion.getByRole('button',{name:'Keep it'}).click();

    // 7. Folding away the untouched top pane moves the bottom pane up. Focus was in the
    //    folded pane, so it goes to the pane that remains, never to the page.
    await ask('Back to the main statement');
    await top.getByText(/Tutor is answering/).waitFor();
    await top.getByRole('region').first().focus();
    while (!release) await new Promise(resolve=>setTimeout(resolve,25));
    release();
    release = undefined;
    await message(8).waitFor();
    await bottom.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>document.activeElement?.closest('#widget-pane')!==null),true,'focus goes to the remaining pane');
    assert.equal(await announcement.innerText(),'The Tutor folded away the top Widget pane. The bottom pane moved up.');
    assert.equal(await selected(top),changedBottom,'the bottom pane moved up as the learner left it');
    await fullHeight(top);
    await recorded('fixture-8',{action:'fold-away',pane:'top',outcome:'folded'});

    // 8. Undo, by keyboard, beside the "Folded away" marker: the top pane comes back on top
    //    as the learner had it, the other moves down, and focus stays where the button was.
    const until = async (check, why) => {
      for (let tries=0; tries<120 && !(await check()); tries++) await new Promise(resolve=>setTimeout(resolve,25));
      assert(await check(), why);
    };
    const undoFold = message(8).getByRole('button',{name:'Undo',exact:true});
    assert.match(await undoFold.getAttribute('aria-describedby') ?? '', /\S/, 'Undo says what it brings back');
    await undoFold.focus();
    await page.keyboard.press('Enter');
    await bottom.waitFor();
    await until(async () => (await selected(top)) === opening, 'the folded Widget is back on top');
    assert.equal(await selected(bottom),changedBottom,'and the other pane moved down');
    assert.equal(await message(8).getByRole('button',{name:'Undo'}).count(),0,'a change is undone once');
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Undone','focus stays where the button was');
    assert.equal(await announcement.innerText(),'Undone. The top Widget pane is back. The other pane moved down.');
    await recorded('fixture-8',{pane:'top',outcome:'undone'});

    // 9. Undo beside "Replaced above": the Widget the Tutor replaced comes back. Changing that
    //    pane again would take the Undo away, leaving a quiet line.
    await ask('On to the next statement');
    await message(9).waitFor();
    await until(async () => (await selected(top)) !== opening, 'the Tutor replaced the untouched top Widget');
    await message(9).getByRole('button',{name:'Undo',exact:true}).click();
    await until(async () => (await selected(top)) === opening, 'Undo brings the replaced Widget back');
    assert.equal(await announcement.innerText(),'Undone. The top Widget pane shows your Widget again.');
    await recorded('fixture-9',{pane:'top',outcome:'undone'});
    await message(9).getByText('Undone',{exact:true}).waitFor();
    await context.close();
    console.log(slug,'fold-away fixtures passed',`(${cellName(cell)})`);
  }
} finally { await browser.close(); }
