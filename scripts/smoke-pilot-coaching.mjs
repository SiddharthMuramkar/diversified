// Requires Playwright and Chromium in the caller's environment. Tutor responses
// are intercepted so no account, quota or provider calls are needed.
// Usage: node scripts/smoke-pilot-coaching.mjs <site-origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName } from './smoke-pilot-cell.mjs';
const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/smoke-pilot-coaching.mjs <site-origin>');
const cell = cellFromArgv();
const browser = await chromium.launch({headless:true});
for (const [slug, firstSelects, secondSelects, wrong, right] of [
 ['company-accounts', ['balance-sheet','inventories','as-at-31-march-2026','profit-and-loss','total-profit','year-ended-31-march-2026','cash-flow','operating-cash','year-ended-31-march-2026','consolidated-audited','inr-crore'], ['profit-and-loss-year','cash-flow-year','balance-sheet-and-cash-flow-31-march','consolidated-audited','inr-crore'], 'market-value-equals-equity','last-year-profit-neither-values-nor-forecasts'],
 ['when-a-sale-counts', ['note-54','goods-revenue-point-in-time','year-ended-31-march-2026','note-25','trade-receivables','as-at-31-march-2026','note-54','customer-advances','as-at-31-march-2026','consolidated-audited','inr-crore'], ['note-29','inventory-change-adjustment','year-ended-31-march-2026','consolidated-audited','inr-crore'], 'supplier-payment-creates-cost','june-delivery-matches-cost-july-payment-separate-and-rounding']
]) {
 const context=await cellContext(browser, cell);
 const page=await context.newPage();
 const failures = [[401, "sign_in_required"], [429, "quota_exhausted"], [503, "retrieval_unavailable"], [503, "tutor_unavailable"], [502, "incomplete_response"]];
 let requests=0;
 let coachingQuestion;
 await page.route('**/api/tutor', async route=>{
  const body=route.request().postDataJSON();
  assert.equal(body.lessonId,slug);
  assert(!JSON.stringify(body).includes('itemEligibility'));
  requests++;
  if (requests === 1) coachingQuestion = body.question;
  if (requests <= failures.length + 1) assert.equal(body.question, coachingQuestion);
  const failure = failures[requests - 1];
  await route.fulfill({status:failure?.[0] ?? 200, json:failure ? {status:failure[1]} : {status:'completed',answer:'Consider when the statement measures the event.',citations:[],widgetStatus:'failed'}});
 });
 await page.goto(new URL('/topics/numbers-and-stats/'+slug, base).href);
 await assertCell(page, cell);
 await page.getByRole('button',{name:'Start Final assessment'}).click();
 const panel=page.getByRole('tabpanel');
 async function fill(selects) {
  for (const [index,value] of selects.entries()) await panel.locator('select').nth(index).selectOption(value);
  for(const field of await panel.locator('fieldset').all()) await field.locator('input').first().check();
 }
 await fill(firstSelects);
 await panel.getByRole('button',{name:'Check Outcome 1'}).click();
 await page.getByText('1 of 2 outcomes earned').waitFor();
 await page.getByRole('tab',{name:/Outcome 2/}).click();
 const initial=await panel.innerText();
 const storageKey = "diversify-pilot-progress:"+slug+":v1";
 const beforeCoaching = await page.evaluate(key => localStorage.getItem(key), storageKey);
 await panel.getByRole('button',{name:'Ask Tutor for help on this item'}).click();
 for (const failure of failures) {
  await page.getByRole('button',{name:'Retry same question'}).waitFor();
  assert.equal(await panel.innerText(), initial, failure[1]);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), beforeCoaching);
  await page.getByRole('button',{name:'Retry same question'}).click();
 }
 await panel.getByText(/Fresh independent item/).waitFor();
 await page.reload();
 await panel.getByText(/Fresh independent item/).waitFor();
 await page.getByText('1 of 2 outcomes earned').waitFor();
 assert.equal(await page.getByRole('log').innerText(),'');
 await fill(secondSelects);
 await panel.locator('input[value="'+wrong+'"]').check();
 await panel.getByRole('button',{name:'Check Outcome 2'}).click();
 await page.getByText('1 of 2 outcomes earned').waitFor();
 await panel.locator('input[value="'+right+'"]').check();
 await panel.getByRole('button',{name:'Check Outcome 2'}).click();
 await page.getByText('2 of 2 outcomes earned').waitFor();
 const progress=await page.evaluate(slug=>JSON.parse(localStorage.getItem('diversify-pilot-progress:'+slug+':v1')),slug);
 const outcome=progress.outcomes[progress.activeOutcomeId];
 assert(Object.values(outcome.itemEligibility).includes('coached-practice'));
 const beforeTeaching = await page.evaluate(key => localStorage.getItem(key), storageKey);
 await page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'}).fill('Explain the Lesson again');
 await page.getByRole('button',{name:'Ask Tutor', exact:true}).click();
 await page.getByText('Consider when the statement measures the event.').waitFor();
 assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), beforeTeaching);
 console.log(slug,'passed',`(${cellName(cell)})`);
 await context.close();
}
await browser.close();
