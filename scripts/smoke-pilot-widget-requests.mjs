// Isolated local Lesson routes with synthetic Tutor replies only.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname));
const browser = await chromium.launch({headless:true});
try {
  for (const slug of ['company-accounts','when-a-sale-counts']) {
    const page = await browser.newPage();
    const lesson1 = slug === 'company-accounts';
    const request = lesson1
      ? {kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset:'cash'}
      : {kind:'composed',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset:'delivery-31-mar-payment-2-apr',blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]};
    let turn = 0;
    let release;
    const logs = [];
    page.on('console',message=>{if(message.text().includes('tutor_widget')) logs.push(message.text());});
    await page.route('**/api/tutor', async route => {
      const id = ++turn;
      if (id === 1) await new Promise(resolve => { release = resolve; });
      await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+id,citations:[],evidence:{turnId:'fixture-'+id},widgetRequest:id===2?{...request,invalid:true}:request}});
    });
    await page.goto(new URL('/topics/numbers-and-stats/'+slug,base).href);
    const widget = page.locator('#widget-pane');
    const pin = page.locator('#pinned-pane');
    const edit = async () => {
      if (lesson1) await widget.locator('select').selectOption('income');
      else await widget.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button').last().click();
    };
    const textbox = page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'});
    const ask = async question => {
      await textbox.fill(question);
      await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
    };
    await widget.getByRole('button',{name:'Pin this view'}).click();
    const pinnedSelection = () => lesson1 ? pin.locator('select').inputValue() : pin.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button',{pressed:true}).innerText();
    const fixed = await pinnedSelection();
    await ask('Explain payment or statement timing');
    await widget.getByText(/Tutor is answering/).waitFor();
    await edit();
    await textbox.fill('An unsent follow-up');
    while (!release) await new Promise(resolve=>setTimeout(resolve,25));
    release();
    await widget.getByRole('button',{name:'Accept suggested Widget'}).waitFor();
    assert.equal(await textbox.inputValue(),'An unsent follow-up');
    assert.equal(await pinnedSelection(),fixed);
    await widget.getByRole('button',{name:'Accept suggested Widget'}).click();
    if (lesson1) assert.equal(await widget.locator('select').inputValue(),'cash');
    else assert.equal(await widget.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button').first().getAttribute('aria-pressed'),'true');
    // Edit again and reject an invalid suggestion while retaining the text.
    await edit();
    await ask('Try another visualization');
    await page.getByText('Synthetic teaching reply 2').waitFor();
    await widget.getByRole('button',{name:'Retry Widget suggestion'}).waitFor();
    if (lesson1) assert.equal(await widget.locator('select').inputValue(),'income');
    else assert.equal(await widget.getByRole('group',{name:'Delivery and payment combinations'}).getByRole('button').last().getAttribute('aria-pressed'),'true');
    await widget.getByRole('button',{name:'Retry Widget suggestion'}).click();
    await page.getByText('Synthetic teaching reply 3').waitFor();
    assert.equal(await pinnedSelection(),fixed);
    assert(logs.some(log=>log.includes('displayed')));
    await page.close();
    console.log(slug,'Widget request fixture passed');
  }
} finally { await browser.close(); }
