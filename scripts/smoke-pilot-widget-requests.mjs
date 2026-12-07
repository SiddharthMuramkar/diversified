// Isolated local Lesson routes with synthetic Tutor replies only.
// Usage: node scripts/smoke-pilot-widget-requests.mjs <origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, launchBrowser } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname));
const cell = cellFromArgv();
// Failed Tutor turns, each tempting the page with a workspace request it must not apply.
const failures = [
  {failure:[401,'sign_in_required']},
  {failure:[429,'quota_exhausted']},
  {failure:[503,'retrieval_unavailable']},
  {failure:[503,'tutor_unavailable']},
  {failure:[502,'incomplete_response']},
  {failure:[502,'citation_invalid']},
  {failure:[200,'completed']}, // "completed" without an answer is a failed turn too
  {abort:true},
];
const statement = preset => ({kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset});
const sale = preset => ({kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset});
const breakdown = {...sale('delivery-31-mar-payment-2-apr'),kind:'composed',blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]};
const browser = await launchBrowser(cell);
try {
  for (const slug of ['company-accounts','when-a-sale-counts']) {
    const context = await cellContext(browser, cell);
    const page = await context.newPage();
    const lesson1 = slug === 'company-accounts';
    // Each fixture turn: the workspace request the Tutor sends, and whether the reply is held back.
    const turns = lesson1 ? [
      {request:{action:'open',selection:statement('cash')},held:true},
      {request:{action:'replace',pane:'bottom',selection:statement('balance')}},
      {request:{action:'replace',pane:'top',selection:statement('cash')},held:true},
      {request:{action:'replace',pane:'top',selection:statement('cash'),invalid:true}},
      {},
      ...failures,
      {request:{action:'fold-away',pane:'bottom'}},
      {request:{action:'open',selection:statement('income')},held:true},
    ] : [
      {request:{action:'open',selection:breakdown},held:true},
      {request:{action:'replace',pane:'bottom',selection:sale('delivery-2-apr-payment-30-mar')}},
      {request:{action:'replace',pane:'top',selection:sale('delivery-2-apr-payment-30-mar')},held:true},
      {request:{action:'replace',pane:'top',selection:sale('delivery-2-apr-payment-30-mar'),invalid:true}},
      {},
      ...failures,
      {request:{action:'fold-away',pane:'bottom'}},
      {request:{action:'open',selection:breakdown},held:true},
    ];
    let turn = 0;
    let release;
    const sent = [];
    const records = [];
    page.on('console',async message=>{
      if (!message.text().startsWith('tutor_widget')) return;
      records.push(await message.args()[1].jsonValue());
    });
    await page.route('**/api/tutor', async route => {
      const id = ++turn;
      const body = route.request().postDataJSON();
      sent.push(body);
      const fixture = turns[id-1] ?? {};
      if (fixture.held) await new Promise(resolve => { release = resolve; });
      if (fixture.abort) return route.abort('connectionreset');
      if (fixture.failure) return route.fulfill({status:fixture.failure[0],json:{status:fixture.failure[1],citations:[],evidence:{turnId:'fixture-'+id},workspaceRequest:{action:'fold-away',pane:'bottom'}}});
      await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+id,citations:[],evidence:{turnId:'fixture-'+id},
        ...(fixture.request ? {workspaceRequest:fixture.request} : {})}});
    });
    await page.goto(new URL('/topics/numbers-and-stats/'+slug,base).href);
    await assertCell(page, cell);
    const top = page.locator('#widget-pane');
    const bottom = page.locator('#widget-pane-bottom');
    const announcement = page.locator('#widget-pane-announcements');
    const scenarios = pane => pane.getByRole('group',{name:'Delivery and payment combinations'});
    const selected = pane => lesson1 ? pane.locator('select').inputValue() : scenarios(pane).getByRole('button',{pressed:true}).innerText();
    const edit = async (pane, choice) => {
      if (lesson1) await pane.locator('select').selectOption(choice);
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
    const released = async () => {
      while (!release) await new Promise(resolve=>setTimeout(resolve,25));
      const go = release;
      release = undefined;
      go();
    };
    await top.waitFor();
    assert.equal(await bottom.count(),0,'the Lesson opens with one Widget pane');
    const opening = await selected(top);

    // 1. Fold-in: the Tutor opens a pane below while the learner types. Focus and the draft stay put.
    // Sent by keyboard: "Ask Tutor" cannot send again while the Tutor answers, but keeps focus.
    await textbox.fill('I have no idea what this means');
    await textbox.press('Tab');
    await page.keyboard.press('Enter');
    await top.getByText(/Tutor is answering/).waitFor();
    assert.deepEqual(sent[0].paneSummary.panes.map(pane=>[pane.pane,pane.view,pane.changed]),[['top','live',false]]);
    assert(!('askedAt' in sent[0]),'the browser-only mark is never posted');
    assert.deepEqual(await page.evaluate(()=>[document.activeElement?.textContent,document.activeElement?.getAttribute('aria-disabled')]),['Ask Tutor','true'],
      'focus stays on "Ask Tutor" while the Tutor answers');
    await page.keyboard.press('Enter');
    assert.equal(sent.length,1,'pressing it again sends nothing');
    await textbox.fill('An unsent follow-up');
    await textbox.focus();
    await released();
    await bottom.waitFor();
    await page.getByText('Synthetic teaching reply 1').waitFor();
    assert.equal(await textbox.inputValue(),'An unsent follow-up');
    assert(await textbox.evaluate(element=>element===document.activeElement),'focus never moves on its own');
    assert.equal(await selected(top),opening,"the learner's Widget stays in the top pane");
    if (lesson1) assert.equal(await selected(bottom),'cash');
    else await bottom.getByRole('region',{name:'Chronological order events'}).waitFor();
    assert.equal(await announcement.innerText(),'The Tutor opened a Widget pane below.');
    const topBox = await top.boundingBox();
    assert((await bottom.boundingBox()).y>topBox.y,'the new pane is below');
    await recorded('fixture-1',{action:'open',pane:'bottom',outcome:'displayed'});

    // 2. A replace over a Widget the learner changed is offered in that pane, then accepted.
    await edit(bottom, lesson1 ? 'income' : 2);
    const changedBottom = await selected(bottom);
    await ask('Show me the balance');
    await page.getByText('Synthetic teaching reply 2').waitFor();
    assert.equal(sent[1].paneSummary.panes[1].changed,true);
    await bottom.getByRole('button',{name:'Accept suggested Widget'}).waitFor();
    assert.equal(await bottom.getByRole('group',{name:/^The Tutor suggests /}).getByRole('button').count(),2,'the offer is a labelled group of its two buttons');
    assert.equal(await selected(bottom),changedBottom,'nothing changes until the learner accepts');
    await recorded('fixture-2',{action:'replace',pane:'bottom',outcome:'offered'});
    await bottom.getByRole('button',{name:'Accept suggested Widget'}).click();
    if (lesson1) assert.equal(await selected(bottom),'balance');
    else assert.match(await selected(bottom),/2 April delivery/i);
    assert.equal(await announcement.innerText(),'The suggested Widget is now in the bottom Widget pane.');
    await recorded('fixture-2',{pane:'bottom',outcome:'accepted'});

    // 3. A late reply never undoes a learner action: the top pane changed after the question, so the replace is offered.
    await ask('And the cash flow?');
    await top.getByText(/Tutor is answering/).waitFor();
    await edit(top, lesson1 ? 'income' : 1);
    const changedTop = await selected(top);
    await released();
    await top.getByRole('button',{name:'Decline suggestion'}).waitFor();
    assert.equal(await selected(top),changedTop);
    await top.getByRole('button',{name:'Decline suggestion'}).click();
    assert.equal(await selected(top),changedTop);
    await recorded('fixture-3',{pane:'top',outcome:'declined'});

    // 4. An invalid request changes nothing and can be asked again.
    await ask('Try another visualization');
    await page.getByText('Synthetic teaching reply 4').waitFor();
    await top.getByRole('button',{name:'Retry Widget suggestion'}).waitFor();
    assert.equal(await selected(top),changedTop);
    await recorded('fixture-4',{outcome:'invalid'});
    await top.getByRole('button',{name:'Retry Widget suggestion'}).click();
    await page.getByText('Synthetic teaching reply 5').waitFor();
    // That reply asks for no change; the turn is over, so the stale notice and its retry go.
    await top.getByText('Widget suggestion could not be loaded. Your existing work is unchanged.').waitFor({state:'detached'});
    assert.equal(await top.getByRole('button',{name:'Retry Widget suggestion'}).count(),0);

    // 5. Pinning the top pane shows the Pinned view in the bottom pane.
    await top.getByRole('button',{name:/Pin this view|Replace pinned view/}).click();
    await bottom.getByRole('heading',{name:'Pinned view'}).waitFor();
    assert.equal(await selected(bottom),changedTop);
    await edit(top, lesson1 ? 'cash' : 0);
    assert.equal(await selected(bottom),changedTop,'the Pinned view stays fixed');
    await bottom.getByText('Live versus pinned').waitFor();

    // 6. A failed Tutor turn leaves every pane and note untouched, whatever the failure and even when
    //    the failed reply carries a workspace request. Focus and an unsent draft stay; the retry
    //    sends the same question and pane summary, and a reply that completes is applied as usual.
    const notesKey = `diversify-pilot-notes:${slug}:v1`;
    const snapshot = async () => ({
      panes: await page.locator('#widget-workspace > section[data-pane-key]').evaluateAll(panes => panes.map(pane => ({
        key: pane.dataset.paneKey, id: pane.id, title: pane.querySelector('h2')?.textContent,
        view: pane.querySelector(':scope > [role=region]')?.innerText,
        inputs: [...pane.querySelectorAll('select, [aria-pressed]')].map(control => control.value ?? control.getAttribute('aria-pressed')),
      }))),
      notes: await page.evaluate(key => localStorage.getItem(key), notesKey),
      noteCount: await page.locator('.lesson-bar [aria-controls="saved-notes"]').innerText(),
      announcement: await announcement.innerText(),
      markers: await page.locator('[data-pane-marker]').count(),
    });
    const untouched = await snapshot();
    assert.equal(JSON.parse(untouched.notes).notes.length, 1, 'a note is saved before the failures');
    assert.equal(untouched.panes.length, 2, 'two Widget panes before the failures');
    const firstFailed = sent.length + 1;
    await textbox.fill('Why did that change?');
    await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
    for (const [index, failure] of failures.entries()) {
      const retry = page.getByRole('button',{name:'Retry same question'});
      await retry.waitFor();
      const why = failure.abort ? 'a network failure' : failure.failure.join(' ');
      await textbox.fill('A draft written while it failed');
      await textbox.focus();
      assert.deepEqual(await snapshot(), untouched, `${why}: every pane and note is untouched`);
      assert.equal(await textbox.inputValue(), 'A draft written while it failed', `${why}: the draft stays`);
      assert(await textbox.evaluate(element => element === document.activeElement), `${why}: focus stays in the composer`);
      assert.equal(sent.length, firstFailed + index, `${why}: one request per attempt`);
      assert.equal(sent.at(-1).question, 'Why did that change?');
      assert.deepEqual(sent.at(-1), sent[firstFailed - 1], `${why}: the retry sends the same question and pane summary`);
      await retry.click();
    }
    const answeredId = firstFailed + failures.length;
    const failedIds = failures.map((_, index) => 'fixture-' + (firstFailed + index));
    const question = page.getByRole('log',{name:'Tutor conversation'}).locator('article',{hasText:'Synthetic teaching reply '+answeredId}).getByRole('group',{name:'Close the bottom Widget pane?'});
    await question.waitFor();
    await recorded('fixture-'+answeredId,{action:'fold-away',pane:'bottom',outcome:'asked'});
    assert.equal(records.filter(record => failedIds.includes(record.turnId)).length, 0, 'failed turns record no Widget outcome');
    await question.getByRole('button',{name:'Keep it'}).click();
    // The panes themselves are as they were; only their messages may differ.
    const identity = panes => panes.map(({view, ...pane}) => pane);
    const kept = await snapshot();
    assert.deepEqual(identity(kept.panes), identity(untouched.panes), 'kept: the panes are as they were');
    assert.equal(kept.panes[1].view, untouched.panes[1].view, 'kept: the Pinned view is as it was');
    assert.equal(kept.notes, untouched.notes, 'kept: Saved notes are as they were');
    assert.equal(await textbox.inputValue(), 'A draft written while it failed');

    // 7. The learner closes either pane; focus goes to the remaining pane, never to the page.
    await bottom.getByRole('region').first().focus();
    await bottom.getByRole('button',{name:'Close Pinned view'}).click();
    await bottom.waitFor({state:'detached'});
    assert.equal(await announcement.innerText(),'Bottom Widget pane closed.');
    assert.equal(await page.evaluate(()=>document.activeElement?.closest('#widget-pane')!==null),true);
    const column = await page.locator('#widget-workspace').boundingBox();
    assert(Math.abs((await top.boundingBox()).height-column.height)<2,'the other pane takes the full height');
    const beforeClose = await selected(top);
    await top.getByRole('button',{name:/^Close /}).click(); // Close ⟨Widget title⟩
    await page.getByRole('region',{name:'Widget closed'}).waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Reopen Widget');
    assert.equal(await announcement.innerText(),'Widget pane closed.');
    await page.getByRole('button',{name:'Reopen Widget'}).click();
    await top.waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.closest('#widget-pane')!==null),true);
    assert.equal(await selected(top),beforeClose,'reopened as the learner left it');

    // 8. A late open after the learner closed the pane it was asked beside is offered in
    //    the "Widget closed" card; the closed pane never fills in again by itself.
    const lateId = sent.length + 1;
    await ask('Show me another way to see this');
    await top.getByText(/Tutor is answering/).waitFor();
    await top.getByRole('button',{name:/^Close /}).click();
    const closedCard = page.getByRole('region',{name:'Widget closed'});
    await closedCard.waitFor();
    await released();
    await page.getByText('Synthetic teaching reply '+lateId).waitFor();
    await closedCard.getByRole('group',{name:/^The Tutor suggests /}).waitFor();
    assert.equal(await top.count(),0,'the closed pane stays closed');
    await recorded('fixture-'+lateId,{action:'open',outcome:'offered'});
    await closedCard.getByRole('button',{name:'Accept suggested Widget'}).click();
    await top.waitFor();
    await recorded('fixture-'+lateId,{outcome:'accepted'});
    await context.close();
    console.log(slug,'workspace request fixtures passed',`(${cellName(cell)})`);
  }
} finally { await browser.close(); }
