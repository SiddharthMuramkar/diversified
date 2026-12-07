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
      const position = async divider => Number(await divider.getAttribute('aria-valuenow'));
      await vertical.waitFor();
      await horizontal.waitFor();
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
        const tutor=await page.locator('#tutor-pane').boundingBox();
        const widget=await page.locator('#widget-pane').boundingBox();
        const pin=await page.locator('#pinned-pane').boundingBox();
        assert(tutor.y<widget.y && widget.y<pin.y);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
        await page.getByRole('link',{name:'Jump to Widget ↓'}).click();
        assert.equal(new URL(page.url()).hash,'#widget-pane-title');
        await page.locator('#widget-pane').getByRole('link',{name:'Jump to Pinned comparison ↓'}).click();
        assert.equal(new URL(page.url()).hash,'#pinned-pane-title');
      }
      console.log(slug,theme,'desktop dividers and narrow/short jump links passed');
      await page.close();
    }
  }
} finally {
  await browser.close();
}
