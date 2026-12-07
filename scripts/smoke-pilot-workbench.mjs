// The pilot Lesson workspace at the laptop sizes it is designed for (spec #41, #50):
// 1512 × 860 and 1728 × 1000 (14- and 16-inch MacBooks), 1280 × 650 side by side,
// and the stacked layout at 1280 × 600 and 390 × 844, with one and two Widget panes,
// in both themes. Local built Lesson routes only. Requires Playwright and Chromium in
// the caller's environment, like the other smoke scripts.
// Usage: node scripts/smoke-pilot-workbench.mjs <origin> [--viewport WxH] [--theme dark|light] [--motion no-preference|reduce]
// In a cell it runs that one viewport, theme and motion setting, dividers included.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { assertCell, cellContext, cellFromArgv, sizeName, stacked as isStacked } from './smoke-pilot-cell.mjs';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname), 'Use an isolated loopback origin.');
const cell = cellFromArgv();
const inCell = Boolean(cell.viewport || cell.theme || cell.motion);

// Starting values from the pane prototype (#42); they change with OPENING_SPLIT and the CSS tokens.
const OPENING = {vertical: 40, horizontal: 50};
const TARGET = 44; // the 2.75rem target and title bar, in px
const HEADER_BUDGET = 90; // px above the panes on a laptop (spec #41)
const LAPTOPS = [{width:1512,height:860},{width:1728,height:1000},{width:1280,height:650}];
const PHONES_AND_SHORT = [{width:1280,height:600},{width:390,height:844}];
const sizes = inCell ? [cell.viewport ?? LAPTOPS[0]] : [...LAPTOPS, ...PHONES_AND_SHORT];
const SIDE_BY_SIDE = sizes.filter(size => !isStacked(size));
const STACKED = sizes.filter(size => isStacked(size));
const THEMES = inCell ? [cell.theme ?? 'dark'] : ['dark','light'];
/** Dividers are exercised at 1512 × 860 on their own, and at every side-by-side size in a cell. */
const withDividers = size => inCell || size === LAPTOPS[0];
const lessons = [
  {slug:'company-accounts', widget:'Trent’s statements', selection:{kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset:'cash'}},
  {slug:'when-a-sale-counts', widget:'Sale timing', selection:{kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset:'delivery-2-apr-payment-30-mar'}},
];

// Runs in the page: sizes of the workspace and every open pane.
function measure() {
  const box = (element) => element ? element.getBoundingClientRect().toJSON() : null;
  const panes = [...document.querySelectorAll('#widget-workspace > section[data-pane-key]')].map((pane) => {
    const region = pane.querySelector(':scope > [role=region]');
    const style = getComputedStyle(region);
    const content = region.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
    const card = region.querySelector('article');
    return {
      id: pane.id,
      box: box(pane),
      title: pane.querySelector('h2').textContent,
      titleBar: box(pane.querySelector(':scope > header')),
      titleRow: box(pane.querySelector(':scope > header > div')),
      buttons: [...pane.querySelectorAll(':scope > header button')].map((button) => ({name: button.getAttribute('aria-label'), ...box(button), icon: box(button.querySelector('svg')), background: getComputedStyle(button).backgroundColor})),
      content,
      card: card?.getBoundingClientRect().width ?? 0,
      sideways: region.scrollWidth - region.clientWidth,
      scrolls: region.scrollHeight > region.clientHeight + 1 && getComputedStyle(region).overflowY !== 'visible',
    };
  });
  const stream = document.querySelector('#tutor-pane [role=region] > div:last-child');
  const probe = Object.assign(document.createElement('div'), {style: 'position:absolute;visibility:hidden;inline-size:68ch'});
  stream.append(probe);
  const measure68 = probe.getBoundingClientRect().width;
  probe.remove();
  const workbench = document.querySelector('#tutor-pane').parentElement;
  return {
    tutor: box(document.querySelector('#tutor-pane')),
    workbench: box(workbench),
    workspace: box(document.querySelector('#widget-workspace')),
    composer: box(document.querySelector('textarea, #tutor-pane form')),
    stream: stream.getBoundingClientRect().width,
    measure68,
    panes,
    viewport: {width: innerWidth, height: innerHeight},
    pageSideways: document.documentElement.scrollWidth - innerWidth,
    pageHeight: document.documentElement.scrollHeight,
  };
}

const near = (actual, expected, slack = 1) => Math.abs(actual - expected) <= slack;

/** What every layout shares: no sideways scroll, Widgets fill their pane, quiet 2.75rem chrome. */
function assertPanes(m, where, count, stacked = m.viewport.width < 896 || m.viewport.height < 640) {
  assert(m.pageSideways <= 0, `${where}: the page scrolls sideways by ${m.pageSideways}px`);
  assert.equal(m.panes.length, count, `${where}: ${count} Widget pane(s)`);
  for (const pane of m.panes) {
    const at = `${where} ${pane.id}`;
    assert(pane.sideways <= 0, `${at}: the pane scrolls sideways by ${pane.sideways}px`);
    assert(near(pane.card, pane.content), `${at}: the Widget is ${pane.card}px in a ${pane.content}px pane; it should fill it`);
    // The title row is 2.75rem with its rule; stacked, the jump links add a row below it.
    assert(near(pane.titleRow.height + 1, TARGET), `${at}: the title bar is ${pane.titleRow.height + 1}px, not 2.75rem`);
    if (!stacked) assert(near(pane.titleBar.height, TARGET), `${at}: the title bar is ${pane.titleBar.height}px, not 2.75rem`);
    assert.equal(pane.buttons.at(-1).name, `Close ${pane.title}`);
    for (const button of pane.buttons) {
      assert(button.width >= TARGET - 0.5 && button.height >= TARGET - 0.5, `${at}: "${button.name}" is ${button.width}×${button.height}px`);
      assert(near(button.icon.width, 16) && near(button.icon.height, 16), `${at}: "${button.name}" draws a 1rem icon`);
      assert.equal(button.background, 'rgba(0, 0, 0, 0)', `${at}: "${button.name}" is quiet until hover or focus`);
    }
  }
  assert(m.stream <= m.measure68 + 0.5, `${where}: the Tutor's measure is ${m.stream}px, over 68ch (${m.measure68}px)`);
}

const browser = await chromium.launch({headless:true});
try {
  for (const lesson of lessons) {
    const url = new URL('/topics/numbers-and-stats/'+lesson.slug,base).href;

    // The first paint, before any script runs, already has the Tutor at its opening width.
    for (const size of SIDE_BY_SIDE.slice(0, 1)) {
      const still = await browser.newContext({viewport:size, javaScriptEnabled:false, reducedMotion:cell.motion ?? 'no-preference'});
      const first = await still.newPage();
      await first.goto(url);
      const painted = await first.evaluate(measure);
      const share = 100 * painted.tutor.width / (painted.workbench.width - 12.8);
      assert(near(share, OPENING.vertical, 0.5), `${lesson.slug} ${sizeName(size)}: the server render puts the Tutor at ${share.toFixed(1)}%`);
      await still.close();
    }

    for (const theme of THEMES) {
      for (const size of [...SIDE_BY_SIDE, ...STACKED]) {
        const stacked = STACKED.includes(size);
        const where = `${lesson.slug} ${theme} ${sizeName(size)}${cell.motion ? ' '+cell.motion : ''}`;
        const context = await cellContext(browser, {...cell, viewport:size, theme});
        const page = await context.newPage();
        await page.goto(url);
        await assertCell(page, {...cell, viewport:size, theme});
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
        const vertical = page.locator('[role=separator][aria-orientation=vertical]');
        const horizontal = page.locator('[role=separator][aria-orientation=horizontal]');
        const top = page.locator('#widget-pane');
        const bottom = page.locator('#widget-pane-bottom');
        const position = async divider => Number(await divider.getAttribute('aria-valuenow'));
        await top.waitFor();
        assert.equal(await top.getByRole('heading',{level:2}).innerText(), lesson.widget, `${where}: the pane is titled by its Widget`);

        assert.equal(await vertical.isVisible(), !stacked, `${where}: the panes should be ${stacked ? 'stacked' : 'side by side'}`);
        // One pane: it takes the whole Widget column.
        let m = await page.evaluate(measure);
        assertPanes(m, `${where} one pane`, 1);
        if (!stacked) {
          await vertical.waitFor();
          assert.equal(await position(vertical), OPENING.vertical, `${where}: the Tutor opens at ${OPENING.vertical}%`);
          assert(m.tutor.right < m.panes[0].box.left && near(m.tutor.top, m.panes[0].box.top), `${where}: side by side`);
          assert(m.tutor.top <= HEADER_BUDGET + 0.5, `${where}: the panes start ${m.tutor.top}px down, over the ${HEADER_BUDGET}px header budget`);
          assert(near(m.panes[0].box.height, m.workspace.height, 2), `${where}: one pane fills the Widget column`);
          assert(m.pageHeight <= size.height, `${where}: the page is one viewport tall`);
          assert(m.composer.bottom <= size.height && m.composer.height >= TARGET - 0.5, `${where}: the composer is on screen and usable`);
        }

        // The close icon's tooltip shows on hover and Escape dismisses it.
        const closeTop = top.getByRole('button',{name:`Close ${lesson.widget}`});
        const tooltip = top.locator('[aria-hidden=true]',{hasText:`Close ${lesson.widget}`});
        await closeTop.hover();
        await page.waitForFunction(el=>getComputedStyle(el).visibility==='visible', await tooltip.elementHandle());
        await page.keyboard.press('Escape');
        assert.equal(await tooltip.evaluate(el=>getComputedStyle(el).visibility), 'hidden', `${where}: Escape hides the tooltip`);
        await page.mouse.move(0, size.height - 1);

        // Two panes: pinning shows the Pinned view below, split 50/50.
        await top.getByRole('button',{name:'Pin this view'}).click();
        await bottom.waitFor();
        assert.equal(await bottom.getByRole('heading',{level:2}).innerText(),'Pinned view');
        assert.equal(await page.locator('#widget-pane-announcements').innerText(),'Pinned view shown in the bottom Widget pane.');
        m = await page.evaluate(measure);
        assertPanes(m, `${where} two panes`, 2);
        if (!stacked) {
          await horizontal.waitFor();
          assert.equal(await position(horizontal), OPENING.horizontal, `${where}: two panes open at 50/50`);
          const [upper, lower] = m.panes;
          assert(near(upper.box.height, lower.box.height, 2), `${where}: the panes are ${upper.box.height} and ${lower.box.height}px tall`);
          assert(upper.box.height >= 160 && lower.box.bottom <= size.height, `${where}: both panes fit on screen`);
          assert(m.composer.bottom <= size.height, `${where}: the composer stays on screen`);
        }

        if (!stacked && withDividers(size)) {
          // Both dividers by keyboard and pointer; reset returns to the opening split.
          for (const [divider,other,key,axis,opening] of [[vertical,horizontal,'ArrowRight','x',OPENING.vertical],[horizontal,vertical,'ArrowDown','y',OPENING.horizontal]]) {
            await divider.press('Enter');
            assert.equal(await position(divider),opening);
            const otherPosition=await position(other);
            await divider.press(key);
            assert(await position(divider)>opening);
            assert.equal(await position(other),otherPosition);
            await divider.press('Home');
            assert.equal(await position(divider),Number(await divider.getAttribute('aria-valuemin')));
            await divider.press('End');
            assert.equal(await position(divider),Number(await divider.getAttribute('aria-valuemax')));
            await divider.press('Enter');
            assert.equal(await position(divider),opening, `${where}: Enter resets to the opening split`);
            const box=await divider.boundingBox();
            const x=box.x+box.width/2, y=box.y+box.height/2;
            await page.mouse.move(x,y);
            await page.mouse.down();
            await page.mouse.move(x+(axis==='x'?60:0),y+(axis==='y'?60:0),{steps:5});
            await page.mouse.up();
            assert(await position(divider)>opening);
            assert.equal(await position(other),otherPosition);
            // Widgets still fill their panes at the new split.
            assertPanes(await page.evaluate(measure), `${where} after a drag`, 2);
            await divider.dblclick();
            assert.equal(await position(divider),opening, `${where}: double-click resets to the opening split`);
            assert.match(await divider.getAttribute('title'), new RegExp(`reset to ${opening}:${100-opening}$`));
          }
        }

        if (stacked) {
          // Stacked: Tutor, top Widget pane, bottom Widget pane, one document scroll, no dividers.
          assert(await vertical.isHidden() && await horizontal.isHidden(), `${where}: no dividers`);
          const [upper, lower] = m.panes;
          assert(m.tutor.top < upper.box.top && upper.box.top < lower.box.top, `${where}: Tutor, top Widget pane, bottom Widget pane`);
          assert(m.panes.every(pane=>!pane.scrolls) && m.pageHeight > size.height, `${where}: one document scroll`);
          // Jump links follow the panes as they come and go.
          await page.getByRole('link',{name:`Jump to ${lesson.widget} ↓`}).click();
          assert.equal(new URL(page.url()).hash,'#widget-pane-title');
          await top.getByRole('link',{name:'Jump to Pinned view ↓'}).click();
          assert.equal(new URL(page.url()).hash,'#widget-pane-bottom-title');
          await bottom.getByRole('link',{name:'Back to Tutor ↑'}).click();
          assert.equal(new URL(page.url()).hash,'#tutor-pane');
          await bottom.getByRole('button',{name:'Close Pinned view'}).click();
          await bottom.waitFor({state:'detached'});
          assert.equal(await top.getByRole('link',{name:/^Jump to .* ↓$/}).count(), 0, `${where}: no link to a pane that has gone`);
          await closeTop.click();
          await page.getByRole('link',{name:'Jump to Widget closed ↓'}).click();
          assert.equal(new URL(page.url()).hash,'#widget-closed');
          await page.getByRole('button',{name:'Reopen Widget'}).click();
          await page.getByRole('link',{name:`Jump to ${lesson.widget} ↓`}).waitFor({state:'attached'});
        }
        console.log(where, 'one and two panes passed');
        await context.close();
      }

      // Stacked: a pane the Tutor opens enters without the page scrolling.
      for (const size of STACKED) {
        const motion = cell.motion ?? 'reduce';
        const where = `${lesson.slug} ${theme} ${sizeName(size)} ${motion}`;
        const context = await cellContext(browser, {viewport:size, theme, motion});
        const page = await context.newPage();
        let release;
        await page.route('**/api/tutor', async route => {
          await new Promise(resolve => { release = resolve; });
          await route.fulfill({json:{status:'completed',answer:'Synthetic teaching reply',citations:[],evidence:{turnId:'fixture-open'},workspaceRequest:{action:'open',selection:lesson.selection}}});
        });
        await page.goto(new URL('/topics/numbers-and-stats/'+lesson.slug,base).href);
        await page.locator('#widget-pane').waitFor();
        const textbox = page.getByRole('textbox',{name:'Ask the Tutor about this Lesson'});
        await textbox.fill('I have no idea what this means');
        await page.getByRole('button',{name:'Ask Tutor',exact:true}).click();
        while (!release) await page.waitForTimeout(25);
        await page.waitForTimeout(150);
        const before = await page.evaluate(()=>scrollY);
        release();
        await page.locator('#widget-pane-bottom').waitFor();
        await page.getByText('Synthetic teaching reply').waitFor();
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(()=>scrollY), before, `${where}: the page did not scroll when the pane entered`);
        await page.getByRole('link',{name:`Jump to ${lesson.widget} below ↓`}).waitFor({state:'attached'});
        assertPanes(await page.evaluate(measure), `${where} Tutor-opened pane`, 2);
        console.log(where, 'a Tutor-opened pane enters without scrolling passed');
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
