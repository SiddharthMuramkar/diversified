// Isolated local Lesson routes with synthetic Tutor replies only: Widget pane motion.
// A pane grows out of the marker on the Tutor message that opened it and folds back
// into one; reduced motion is a short crossfade; without View Transitions the CSS
// fallback animates; focus and the unsent draft never move during a transition; and
// a learner acting mid-transition leaves nothing half drawn.
// Usage: node scripts/smoke-pilot-motion.mjs <origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
// On its own it runs at 1512 × 860 with and without reduced motion. In a cell it runs the
// cell's motion setting only. Stacked, a new pane lands below the window, so it does not
// grow out of its marker and does not fold back into one: it fades in and out where it is.
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, cellName, stacked, launchBrowser } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname));
const cell = cellFromArgv();
const inCell = Boolean(cell.viewport || cell.theme || cell.motion);
const viewport = cell.viewport ?? {width:1512,height:860};
const isStacked = stacked(viewport);
const MOTIONS = inCell ? [cell.motion ?? 'no-preference'] : ['no-preference','reduce'];
const where = `(${cellName({...cell, viewport})})`;
const statement = preset => ({kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset});
const sale = preset => ({kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset});
const lessons = [
  {slug:'company-accounts', open:statement('cash'), replace:statement('income')},
  {slug:'when-a-sale-counts', open:sale('delivery-2-apr-payment-30-mar'), replace:sale('delivery-31-mar-payment-2-apr')},
];
const near = (a, b, within = 2) => Math.abs(a - b) <= within;

/** Records each View Transition: its animations once it is ready, and whether it finished. */
function recordTransitions() {
  window.__transitions = [];
  const start = Document.prototype.startViewTransition;
  if (!start) return;
  Document.prototype.startViewTransition = function (update) {
    const record = {animations:[], finished:false};
    window.__transitions.push(record);
    const transition = start.call(this, update);
    transition.ready.then(() => {
      record.animations = document.getAnimations().filter(a => a.effect?.pseudoElement?.startsWith('::view-transition')).map(a => {
        const frames = a.effect.getKeyframes();
        const timing = a.effect.getComputedTiming();
        // The properties whose value changes over the animation.
        const changing = [...new Set(frames.flatMap(Object.keys))].filter(k => !['offset','easing','composite','computedOffset'].includes(k) && new Set(frames.map(f => f[k])).size > 1);
        return {pseudo:a.effect.pseudoElement, duration:timing.duration, delay:timing.delay, properties:changing, first:frames[0], last:frames.at(-1)};
      });
    }, () => { record.skipped = true; });
    transition.finished.then(() => { record.finished = true; }, () => { record.finished = true; });
    return transition;
  };
}

const browser = await launchBrowser(cell);
/** A Lesson page whose Tutor replies are held until released, each with its workspace request. */
async function lessonPage(lesson, requests, options = {}) {
  const motion = options.reducedMotion ?? 'no-preference';
  const context = await cellContext(browser, {...cell, viewport, motion});
  const page = await context.newPage();
  await page.addInitScript(recordTransitions);
  if (options.withoutViewTransitions) await page.addInitScript(() => { delete Document.prototype.startViewTransition; });
  let turn = 0;
  const held = [];
  await page.route('**/api/tutor', async route => {
    const id = ++turn;
    await new Promise(resolve => held.push(resolve));
    await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply '+id,citations:[],evidence:{turnId:'fixture-'+id},workspaceRequest:requests[id-1]}});
  });
  await page.goto(new URL('/topics/numbers-and-stats/'+lesson.slug,base).href);
  await assertCell(page, {...cell, viewport, motion});
  await page.locator('#widget-pane').waitFor();
  const textbox = page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'});
  const transitions = () => page.evaluate(() => window.__transitions);
  /** Ask, keep an unsent draft with focus in the composer, then let the reply land. */
  async function reply(draft = 'A follow-up I am still writing') {
    await textbox.fill('Question '+(turn+1));
    await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
    while (held.length === 0) await page.waitForTimeout(20);
    await textbox.fill(draft);
    await textbox.focus();
    const count = (await transitions()).length;
    // Watch focus and the draft on every frame until the transition this reply starts has finished.
    await page.evaluate(() => {
      window.__frames = [];
      const watch = () => {
        const field = document.querySelector('textarea');
        window.__frames.push({focused: document.activeElement === field, draft: field?.value, moving: document.documentElement.hasAttribute('data-pane-motion')});
        if (!window.__stopWatching) requestAnimationFrame(watch);
      };
      window.__stopWatching = false;
      requestAnimationFrame(watch);
    });
    const scroll = await page.evaluate(() => scrollY);
    held.shift()();
    return {count, draft, scroll};
  }
  /** Wait until every transition has finished, then stop watching frames. */
  async function settle() {
    await page.waitForFunction(() => window.__transitions.every(t => t.finished) && !document.documentElement.hasAttribute('data-pane-motion'));
    await page.waitForTimeout(50);
    return page.evaluate(() => { window.__stopWatching = true; return window.__frames; });
  }
  return {context, page, textbox, transitions, reply, settle, message:id => page.getByRole('log',{name:'Tutor conversation'}).locator('article',{hasText:'Synthetic teaching reply '+id})};
}
const nothingLeftNamed = page => page.evaluate(() => ({
  named: [...document.querySelectorAll('[style*="view-transition"]')].length,
  moving: document.documentElement.hasAttribute('data-pane-motion'),
  clip: document.documentElement.style.getPropertyValue('--pane-motion-clip'),
}));
const box = locator => locator.evaluate(element => element.getBoundingClientRect().toJSON());
/** Every property animated on one pseudo-element, sorted (each may run as its own animation). */
const propertiesOf = (record, pseudo) => [...new Set(record.animations.filter(a => a.pseudo === pseudo).flatMap(a => a.properties))].sort();
const groupOf = (record, name) => record.animations.find(a => a.pseudo === `::view-transition-group(${name})`);
const sameBox = (frame, rect, where) => {
  const [, x, y] = frame.transform.match(/matrix\(1, 0, 0, 1, ([-\d.]+), ([-\d.]+)\)/) ?? [];
  assert(near(+x, rect.x) && near(+y, rect.y) && near(parseFloat(frame.width), rect.width) && near(parseFloat(frame.height), rect.height),
    `${where}: the box is ${frame.width}×${frame.height} at ${x},${y}, not ${rect.width}×${rect.height} at ${rect.x},${rect.y}`);
};
const focusKept = (frames, draft, where) => {
  assert(frames.some(frame => frame.moving), `${where}: a transition ran`);
  for (const frame of frames) {
    assert(frame.focused, `${where}: focus never leaves the composer during the transition`);
    assert.equal(frame.draft, draft, `${where}: the unsent draft never changes`);
  }
};

try {
  for (const lesson of lessons) {
    // 1. A fold-in grows out of its marker; the replacement grows out of its own; the fold-away folds into "Folded away".
    //    Stacked, the pane is below the window: it fades in and out where it is, and the page does not scroll.
    if (MOTIONS.includes('no-preference')) {
      const {context, page, transitions, reply, settle, message} = await lessonPage(lesson, [
        {action:'open', selection:lesson.open},
        {action:'replace', pane:'bottom', selection:lesson.replace},
        {action:'fold-away', pane:'bottom'},
      ]);
      const bottom = page.locator('#widget-pane-bottom');
      const announcement = page.locator('#widget-pane-announcements');

      const scrolled = () => page.evaluate(() => scrollY);
      const opened = await reply();
      await bottom.waitFor();
      const openFrames = await settle();
      focusKept(openFrames, opened.draft, `${lesson.slug} fold-in`);
      const marker = message(1).getByRole('link',{name:/^Opened below\. Go to the bottom Widget pane\.$/});
      await marker.waitFor();
      const key = await bottom.getAttribute('data-pane-key');
      const open = (await transitions())[opened.count];
      if (!isStacked) {
        const grow = groupOf(open, `wb-grow-${key}`);
        assert(grow, `${lesson.slug}: the new pane and its marker share a transition name`);
        sameBox(grow.first, await box(marker), `${lesson.slug}: the new pane starts at its marker`);
        sameBox(grow.last, await box(bottom), `${lesson.slug}: and ends in the bottom pane`);
        assert(near(grow.duration, 400, 1), `${lesson.slug}: opening takes 400ms, not ${grow.duration}`);
        const top = groupOf(open, `wb-${await page.locator('#widget-pane').getAttribute('data-pane-key')}`);
        assert(top && parseFloat(top.first.height) > parseFloat(top.last.height) + 100, `${lesson.slug}: the top pane makes room by moving, not jumping`);
      } else {
        assert((await box(bottom)).top >= viewport.height, `${lesson.slug} stacked: the new pane lands below the window`);
        assert.equal(await scrolled(), opened.scroll, `${lesson.slug} stacked: the page does not scroll to the new pane`);
        assert.equal(groupOf(open, `wb-grow-${key}`), undefined, `${lesson.slug} stacked: a pane below the window does not grow out of its marker`);
        assert.deepEqual(propertiesOf(open, `::view-transition-old(wb-grow-${key})`), ['opacity'], `${lesson.slug} stacked: the marker's ghost only fades`);
        assert.deepEqual(propertiesOf(open, `::view-transition-new(wb-${key})`), ['opacity','scale'], `${lesson.slug} stacked: the new pane scales and fades in where it is`);
      }
      for (const animation of open.animations) {
        assert(animation.properties.every(p => ['opacity','scale','transform','width','height','translate'].includes(p)), `${lesson.slug}: ${animation.pseudo} animates ${animation.properties}`);
        if (!animation.pseudo.startsWith('::view-transition-group')) assert(animation.properties.every(p => ['opacity','scale'].includes(p)), `${lesson.slug}: snapshots only fade and scale`);
      }
      assert.equal(await announcement.innerText(), 'The Tutor opened a Widget pane below.', `${lesson.slug}: the polite announcement still fires`);
      assert.deepEqual(await nothingLeftNamed(page), {named:0, moving:false, clip:''}, `${lesson.slug}: nothing stays named after the transition`);

      // Clicking the marker moves focus to its pane.
      await marker.click();
      assert(await page.evaluate(() => document.activeElement?.closest('#widget-pane-bottom') !== null && document.activeElement?.getAttribute('role') === 'region'), `${lesson.slug}: the marker leads to its pane`);

      const replaced = await reply('Still writing');
      await message(2).getByRole('link',{name:/^Replaced below\./}).waitFor();
      focusKept(await settle(), replaced.draft, `${lesson.slug} replace`);
      const replace = (await transitions())[replaced.count];
      if (!isStacked) sameBox(groupOf(replace, `wb-grow-${key}`).first, await box(message(2).locator('[data-pane-marker]')), `${lesson.slug}: the replacing Widget grows out of its own marker`);
      else assert.equal(groupOf(replace, `wb-grow-${key}`), undefined, `${lesson.slug} stacked: the replacing Widget, below the window, does not grow out of its marker`);
      assert.equal(await message(1).getByRole('link',{name:'Opened below. That pane is no longer open.', disabled:true}).count(), 1, `${lesson.slug}: the first marker no longer leads to a pane that shows something else`);

      const folded = await reply('Typing on');
      await bottom.waitFor({state:'detached'});
      focusKept(await settle(), folded.draft, `${lesson.slug} fold-away`);
      const into = message(3).locator('[data-pane-marker][data-kind=folded]');
      assert.equal(await into.innerText(), 'Folded away');
      const foldRecord = (await transitions())[folded.count];
      const fold = groupOf(foldRecord, `wb-${key}`);
      if (!isStacked) {
        assert(fold, `${lesson.slug}: the folded pane has a group`);
        sameBox(fold.last, await box(into), `${lesson.slug}: the folding pane ends in its "Folded away" marker`);
        assert(near(fold.duration, 280, 1), `${lesson.slug}: closing takes 280ms, not ${fold.duration}`);
      } else {
        assert.equal(fold, undefined, `${lesson.slug} stacked: a pane below the window does not fold into its marker`);
        assert.deepEqual(propertiesOf(foldRecord, `::view-transition-old(wb-${key})`), ['opacity','scale'], `${lesson.slug} stacked: the pane scales and fades out where it is`);
        for (const leaving of foldRecord.animations.filter(a => a.pseudo === `::view-transition-old(wb-${key})`)) {
          assert(leaving.duration + leaving.delay <= 281, `${lesson.slug} stacked: it leaves within the 280ms close, not ${leaving.duration}ms`);
        }
        assert.equal(await scrolled(), folded.scroll, `${lesson.slug} stacked: the page does not scroll as the pane leaves`);
      }
      assert.equal(await announcement.innerText(), 'The Tutor folded away the bottom Widget pane.');
      assert.deepEqual(await nothingLeftNamed(page), {named:0, moving:false, clip:''});
      await context.close();
      console.log(lesson.slug, isStacked ? 'stacked: panes below the window fade in and out where they are, no scrolling, passed' : 'fold-in from its marker and fold back passed', where);
    }

    // 2. Reduced motion: a crossfade of 150ms or less, with no movement and no marker link.
    if (MOTIONS.includes('reduce')) {
      const {context, page, transitions, reply, settle} = await lessonPage(lesson, [{action:'open', selection:lesson.open}, {action:'fold-away', pane:'bottom'}], {reducedMotion:'reduce'});
      for (const [step, expect] of [['open', 'attached'], ['fold-away', 'detached']]) {
        const sent = await reply();
        await page.locator('#widget-pane-bottom').waitFor({state:expect});
        focusKept(await settle(), sent.draft, `${lesson.slug} reduced ${step}`);
        const record = (await transitions())[sent.count];
        assert(record.animations.length > 0, `${lesson.slug} reduced ${step}: a crossfade ran`);
        for (const animation of record.animations) {
          assert(!animation.pseudo.startsWith('::view-transition-group'), `${lesson.slug} reduced ${step}: ${animation.pseudo} must not move`);
          assert.deepEqual(animation.properties, ['opacity'], `${lesson.slug} reduced ${step}: only opacity changes`);
          assert(animation.duration <= 150 && animation.delay === 0, `${lesson.slug} reduced ${step}: ${animation.duration}ms`);
          assert(!animation.pseudo.includes('wb-grow'), `${lesson.slug} reduced ${step}: nothing grows out of a marker`);
        }
      }
      assert.deepEqual(await nothingLeftNamed(page), {named:0, moving:false, clip:''});
      await context.close();
      console.log(lesson.slug, 'reduced-motion crossfade passed', where);
    }
  }

  // 3. Without View Transitions: the new pane enters from @starting-style and, side by side, the rows interpolate.
  for (const reducedMotion of MOTIONS) {
    const {context, page, reply} = await lessonPage(lessons[0], [{action:'open', selection:lessons[0].open}, {action:'fold-away', pane:'bottom'}], {withoutViewTransitions:true, reducedMotion});
    const column = page.locator('#widget-workspace');
    // The mark is set once the page has hydrated, which can come after the server-rendered pane shows.
    await page.locator('#widget-workspace[data-pane-motion-fallback]').waitFor({state:'attached'});
    assert.equal(await column.getAttribute('data-pane-motion-fallback'), '', 'the column is marked for the CSS fallback');
    const sent = await reply();
    const bottom = page.locator('#widget-pane-bottom');
    await bottom.waitFor();
    const running = await page.evaluate(() => ({
      pane: document.querySelector('#widget-pane-bottom').getAnimations().map(a => a.transitionProperty),
      column: document.querySelector('#widget-workspace').getAnimations().map(a => a.transitionProperty),
    }));
    if (reducedMotion === 'reduce') {
      assert.deepEqual(running, {pane:[], column:[]}, 'with reduced motion the fallback changes at once');
    } else {
      assert.deepEqual(running.pane.toSorted(), ['opacity','scale'], `the new pane fades and scales in, not ${running.pane}`);
      if (!isStacked) assert.deepEqual(running.column, ['grid-template-rows'], 'the rows interpolate');
    }
    await page.waitForFunction(() => document.getAnimations().length === 0);
    const [upper, lower] = [await box(page.locator('#widget-pane')), await box(bottom)];
    if (!isStacked) assert(near(upper.height, lower.height), `the panes settle 50/50, not ${upper.height} and ${lower.height}`);
    else assert(lower.top >= upper.bottom - 1, 'stacked: the new pane is below the top pane');
    assert(await page.evaluate(() => document.activeElement === document.querySelector('textarea') && document.querySelector('textarea').value), 'focus and the draft stay');
    assert.equal(sent.draft, await page.locator('textarea').inputValue());
    await reply();
    await bottom.waitFor({state:'detached'});
    await page.waitForFunction(() => document.getAnimations().length === 0);
    assert(near((await box(page.locator('#widget-pane'))).height, (await box(column)).height), 'the remaining pane takes the full height');
    assert.equal(await page.evaluate(() => document.querySelectorAll('[style*="view-transition"]').length), 0);
    await context.close();
    console.log(`fallback without View Transitions (${reducedMotion}) passed`, where);
  }

  // 4. An offer accepted in its pane swaps in place at once, with no View Transition, and fades in
  //    (at once with reduced motion).
  {
    const {context, page, transitions, reply, settle} = await lessonPage(lessons[0], [
      {action:'open', selection:lessons[0].open},
      {action:'replace', pane:'bottom', selection:lessons[0].replace},
    ], {reducedMotion: MOTIONS[0]});
    const bottom = page.locator('#widget-pane-bottom');
    await reply();
    await bottom.waitFor();
    await settle();
    await bottom.locator('select').first().selectOption('balance');
    await reply();
    const accept = bottom.getByRole('button',{name:'Accept suggested Widget'});
    await accept.waitFor();
    await settle();
    const before = (await transitions()).length;
    await accept.click();
    assert.equal(await bottom.locator('select').first().inputValue(), 'income', 'the accepted Widget is there at once');
    const fading = await bottom.evaluate(pane => pane.querySelector('[role="region"] > *').getAnimations().map(a => a.transitionProperty));
    assert.deepEqual(fading, MOTIONS[0] === 'reduce' ? [] : ['opacity'], MOTIONS[0] === 'reduce' ? 'with reduced motion it does not fade' : 'and fades in where it is');
    assert.equal((await transitions()).length, before, 'without a View Transition');
    await context.close();
    console.log('an offer accepted in place passed', `(${cellName({...cell, viewport, motion: MOTIONS[0]})})`);
  }

  // 5. Rapid changes: the learner closes the new pane mid-transition, then reopens; nothing is left half drawn.
  {
    const {context, page, reply} = await lessonPage(lessons[0], [{action:'open', selection:lessons[0].open}], {reducedMotion: MOTIONS[0]});
    await reply();
    const bottom = page.locator('#widget-pane-bottom');
    await bottom.waitFor();
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-pane-motion'));
    await bottom.getByRole('button',{name:/^Close /}).evaluate(button => button.click());
    await bottom.waitFor({state:'detached'});
    await page.locator('#widget-pane').getByRole('button',{name:/^Close /}).evaluate(button => button.click());
    await page.getByRole('button',{name:'Reopen Widget'}).evaluate(button => button.click());
    await page.waitForFunction(() => window.__transitions.every(t => t.finished) && !document.documentElement.hasAttribute('data-pane-motion'));
    assert.deepEqual(await nothingLeftNamed(page), {named:0, moving:false, clip:''}, 'no name or clip is left behind');
    assert.equal(await page.locator('#widget-workspace > [data-pane-key]').count(), 1, 'one pane, reopened');
    const pane = await page.locator('#widget-pane').evaluate(element => ({opacity:getComputedStyle(element).opacity, scale:getComputedStyle(element).scale, box:element.getBoundingClientRect().height}));
    assert.deepEqual([pane.opacity, pane.scale], ['1','none'], 'the pane is fully drawn');
    assert(near(pane.box, (await box(page.locator('#widget-workspace'))).height), 'and fills the column');
    await context.close();
    console.log('rapid changes mid-transition passed', `(${cellName({...cell, viewport, motion: MOTIONS[0]})})`);
  }
} finally { await browser.close(); }
