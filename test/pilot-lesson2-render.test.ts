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

test('PilotLesson2Workspace opens with one Widget pane on the default scenario and no Pinned comparison pane', async () => {
  const { default: PilotLesson2Workspace } = await import('../app/pilot-lesson2-workspace');
  const html = renderToStaticMarkup(
    createElement(PilotLesson2Workspace, {
      heading: createElement('h1', { id: 'lesson-title' }, 'When does a sale count?'),
      topicLink: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
      nextLessonHref: '/topics/numbers-and-stats/reading-profit',
      tutorAccess: createElement('aside', null, 'Live Tutor · Sign in with WorkOS'),
    }),
  );

  const h1Index = html.indexOf('<h1 id="lesson-title"');
  const tutorH2Index = html.indexOf('<h2 id="tutor-pane-title"');
  assert.ok(h1Index >= 0 && tutorH2Index > h1Index);

  assert.doesNotMatch(html, /Kiran Bakes/i);
  assert.match(html, /Live Tutor · Sign in with WorkOS/);
  assert.match(html, /₹51\.14 crore/);
  assert.match(html, /₹6\.69 crore/);
  assert.match(html, /₹11,496\.89 crore/);
  assert.match(html, /₹232\.18 crore/);
  assert.match(html, /₹11,264\.71 crore/);
  assert.match(html, /over time/i);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=217/);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=225/);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=228/);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=213/);
  assert.equal(html.match(/<section[^>]*id="widget-pane/g)?.length, 1);
  assert.match(html, /aria-pressed="true">31 March delivery \/ 2 April payment/);
  assert.doesNotMatch(html, /Pinned comparison|No pinned scenario|Empty frame|pinned-pane/);
  assert.match(html, /role="separator"[^>]*aria-orientation="vertical"/);
  assert.doesNotMatch(html, /aria-orientation="horizontal"/);
  assert.match(html, /id="widget-pane-announcements"/);
  assert.match(html, /<h2 id="widget-pane-title"[^>]*>Sale timing<\/h2>/);
  assert.match(html, /aria-label="Close Sale timing"/);
  assert.equal(html.match(/aria-label="Pin this view"/g)?.length, 1, 'one pin, in the title bar');
  assert.ok(html.indexOf('aria-label="Pin this view"') < html.indexOf('aria-label="Hypothetical ₹100 order timing Widget"'), 'pin sits above the Widget');
  assert.match(html, /Reset live view/);
  assert.match(html, /href="#widget-pane-title">Jump to Sale timing ↓/);
  assert.match(html, /Start Final assessment/);
  assert.match(html, /Ask the Tutor about this Lesson/);
  assert.match(html, /Optional Checkpoints do not count toward completion/);
});

test('PilotSaleTimingWidget renders all three hypothetical ₹100 scenarios through @json-render/react without inventing cost amounts', async () => {
  const { default: PilotSaleTimingWidget } = await import('../app/pilot-sale-timing-widget');

  const s1Html = renderToStaticMarkup(
    createElement(PilotSaleTimingWidget, {
      inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' },
      onPatch: () => {},
    }),
  );
  assert.match(s1Html, /aria-pressed="true">31 March delivery \/ 2 April payment/);
  assert.match(s1Html, /in rupees, not ₹ crore/i);
  assert.match(s1Html, /not an actual Trent transaction/i);
  assert.match(s1Html, /April collection clears the ₹100 receivable and adds ₹100 cash/);
  assert.match(s1Html, /no rupee cost amount is invented/i);

  const s2Html = renderToStaticMarkup(
    createElement(PilotSaleTimingWidget, {
      inputs: { scenarioId: 'delivery-31-mar-payment-30-mar' },
      onPatch: () => {},
    }),
  );
  assert.match(s2Html, /aria-pressed="true">31 March delivery \/ 30 March payment/);
  assert.match(s2Html, /30 March receipt created a ₹100 advance that 31 March delivery released into revenue/);
  assert.match(s2Html, /Moving payment alone/i);

  const s3Html = renderToStaticMarkup(
    createElement(PilotSaleTimingWidget, {
      inputs: { scenarioId: 'delivery-2-apr-payment-30-mar' },
      onPatch: () => {},
    }),
  );
  assert.match(s3Html, /aria-pressed="true">2 April delivery \/ 30 March payment/);
  assert.match(s3Html, /Revenue in April · ₹0 in March/);
  assert.match(s3Html, /goods held in inventory/i);
  assert.match(s3Html, /2 April delivery releases the ₹100 advance liability/);
});

test('PilotSaleTimingWidget live view offers Reset; a Pinned view is a frozen copy with disabled controls', async () => {
  const { default: PilotSaleTimingWidget } = await import('../app/pilot-sale-timing-widget');

  const liveHtml = renderToStaticMarkup(
    createElement(PilotSaleTimingWidget, {
      inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' },
      onPatch: () => {},
      onReset: () => {},
    }),
  );
  assert.doesNotMatch(liveHtml, /Pin this view/, 'the pin is in the pane title bar');
  assert.match(liveHtml, /Reset live view/);

  const pinnedHtml = renderToStaticMarkup(
    createElement(PilotSaleTimingWidget, {
      inputs: { scenarioId: 'delivery-2-apr-payment-30-mar' },
      variant: 'pinned',
    }),
  );
  assert.match(pinnedHtml, /Pinned view · Frozen/);
  assert.match(pinnedHtml, /A frozen copy to compare with the live view\. Changing the live view will not update this Pinned view\./);
  assert.doesNotMatch(pinnedHtml, /Fixed snapshot/);
  assert.match(pinnedHtml, /₹100 advance/);
  assert.doesNotMatch(pinnedHtml, /Pin this view/);
  assert.match(pinnedHtml, /disabled=""/);
});

test('PilotLesson2Assessment renders all three DMart filing links and both outcomes without leaking unit cues', async () => {
  const { default: PilotLesson2Assessment } = await import('../app/pilot-lesson2-assessment');
  const { initialLesson2Progress, startLesson2Assessment } = await import('../lib/pilot/lesson2-assessment');

  const started = startLesson2Assessment(initialLesson2Progress());
  const html = renderToStaticMarkup(
    createElement(PilotLesson2Assessment, {
      progress: started,
      ready: true,
      nextLessonHref: '/topics/numbers-and-stats/reading-profit',
      onStart: () => {},
      onSelectOutcome: () => {},
      onSubmitOutcome: () => ({ passed: false, feedback: '' }),
    }),
  );

  assert.match(
    html,
    /https:\/\/api\.dmartindia\.com\/corporate\/content\/file\/v1\/6\/rvLE0R717OBzm1QTDEgeGFRi1784796038\/Annual%20Report%202025-26\.pdf#page=248/,
  );
  assert.match(
    html,
    /https:\/\/api\.dmartindia\.com\/corporate\/content\/file\/v1\/6\/rvLE0R717OBzm1QTDEgeGFRi1784796038\/Annual%20Report%202025-26\.pdf#page=226/,
  );
  assert.match(
    html,
    /https:\/\/api\.dmartindia\.com\/corporate\/content\/file\/v1\/6\/rvLE0R717OBzm1QTDEgeGFRi1784796038\/Annual%20Report%202025-26\.pdf#page=227/,
  );
  assert.doesNotMatch(html, /Goods revenue recognized at a point in time \(₹/);
  assert.match(html, /Outcome 1: Account for both event orders/);
  assert.match(html, /Outcome 2: Match merchandise cost to the sale/);
});

test('composed event order, timeline and receivable readout render app-owned results for the three reviewed scenarios',async()=>{
  const {default:PilotSaleTimingWidget}=await import('../app/pilot-sale-timing-widget');
  const {parseSelection}=await import("../lib/pilot/widget-selection");
  const {TUTOR_LESSON2_ID}=await import('../lib/tutor/corpus');
  const composition=parseSelection(TUTOR_LESSON2_ID,{
    kind:'composed',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',
    preset:'delivery-31-mar-payment-2-apr',
    blocks:[{kind:'event-order',input:'scenarioId',action:'select-scenario'},
      {kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:'₹'}]}],
  });
  assert.ok(composition?.kind==='composed' && composition.widgetId==='trent-sale-cutoff-order');
  for (const [scenarioId,expected] of [
    ['delivery-31-mar-payment-2-apr','₹100'],
    ['delivery-31-mar-payment-30-mar','₹0'],
    ['delivery-2-apr-payment-30-mar','₹0'],
  ] as const) {
    const html=renderToStaticMarkup(createElement(PilotSaleTimingWidget,{inputs:{scenarioId},composition}));
    assert.match(html,/in rupees, not ₹ crore/i);
    assert.ok(html.indexOf('Delivery and payment combinations')<html.indexOf('Chronological order events'));
    assert.ok(html.indexOf('Chronological order events')<html.indexOf('Trade receivable at 31 March'));
    assert.match(html,new RegExp('<td>'+expected+'</td>'));
    assert.doesNotMatch(html,/Incremental revenue in March/);
    assert.match(html,/https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=217/);
  }
});
