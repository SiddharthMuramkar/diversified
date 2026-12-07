// Local built Lesson routes only. Requires Playwright and Chromium in caller's environment.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = new URL(process.argv[2]);
assert(['localhost','127.0.0.1'].includes(base.hostname), 'Use an isolated loopback origin.');
const browser = await chromium.launch({headless:true});
try {
  for (const slug of ['company-accounts','when-a-sale-counts']) {
    for (const theme of ['dark','light']) {
      const page = await browser.newPage({viewport:{width:1280,height:900}});
      await page.addInitScript(theme=>localStorage.setItem('diversify-theme',theme),theme);
      await page.goto(new URL('/topics/numbers-and-stats/'+slug,base).href);
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      const vertical = page.locator('[role=separator][aria-orientation=vertical]');
      const horizontal = page.locator('[role=separator][aria-orientation=horizontal]');
      const top = page.locator('#widget-pane');
      const bottom = page.locator('#widget-pane-bottom');
      const position = async divider => Number(await divider.getAttribute('aria-valuenow'));
      await vertical.waitFor();
      // The Lesson opens with one Widget pane that takes the whole column.
      await top.waitFor();
      assert.equal(await bottom.count(),0);
      assert.equal(await horizontal.count(),0);
      const column = await page.locator('#widget-workspace').boundingBox();
      const single = await top.boundingBox();
      assert(Math.abs(single.height-column.height)<2,'one pane fills the Widget column');
      // Pinning the top pane shows the Pinned view in a bottom pane, with the height divider between them.
      await top.getByRole('button',{name:'Pin this view'}).click();
      await bottom.waitFor();
      await horizontal.waitFor();
      assert.equal(await bottom.getByRole('heading',{level:2}).innerText(),'Pinned view');
      assert.equal(await page.locator('#widget-pane-announcements').innerText(),'Pinned view shown in the bottom Widget pane.');
      for (const [divider,other,key,axis] of [[vertical,horizontal,'ArrowRight','x'],[horizontal,vertical,'ArrowDown','y']]) {
        await divider.press('Enter');
        const otherPosition=await position(other);
        await divider.press(key);
        assert(await position(divider)>50);
        assert.equal(await position(other),otherPosition);
        await divider.press('Home');
        assert.equal(await position(divider),Number(await divider.getAttribute('aria-valuemin')));
        await divider.press('End');
        assert.equal(await position(divider),Number(await divider.getAttribute('aria-valuemax')));
        await divider.press('Enter');
        assert.equal(await position(divider),50);
        const box=await divider.boundingBox();
        const x=box.x+box.width/2, y=box.y+box.height/2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+(axis==='x'?60:0),y+(axis==='y'?60:0),{steps:5});
        await page.mouse.up();
        assert(await position(divider)>50);
        assert.equal(await position(other),otherPosition);
        await divider.dblclick();
        assert.equal(await position(divider),50);
      }
      for (const size of [{width:390,height:844},{width:1280,height:600}]) {
        await page.setViewportSize(size);
        await vertical.waitFor({state:'hidden'});
        await horizontal.waitFor({state:'hidden'});
        const tutorBox=await page.locator('#tutor-pane').boundingBox();
        const topBox=await top.boundingBox();
        const bottomBox=await bottom.boundingBox();
        assert(tutorBox.y<topBox.y && topBox.y<bottomBox.y,'Tutor, top Widget pane, bottom Widget pane');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
        await page.getByRole('link',{name:'Jump to Widget ↓'}).click();
        assert.equal(new URL(page.url()).hash,'#widget-pane-title');
        await top.getByRole('link',{name:'Jump to Pinned view ↓'}).click();
        assert.equal(new URL(page.url()).hash,'#widget-pane-bottom-title');
      }
      console.log(slug,theme,'one-pane opening, pinned second pane, dividers and narrow/short jump links passed');
      await page.close();
    }
  }
} finally {
  await browser.close();
}
