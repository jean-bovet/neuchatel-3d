import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const baseline = process.env.EARLY_BASELINE;
const server = await serve(baseline ? {build: {outDir: baseline}} : {});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const camera = '#v1/1150,630,880,730,0,-200,46,14,2026-06-21,clear';
try {
 for (const locale of ['fr', 'de', 'en', 'it']) {
  for (const phone of [false, true]) {
   const page = await browser.newPage({
    locale: locale + '-CH',
    hasTouch: phone,
    isMobile: phone,
    viewport: phone ? {width: 320, height: 640} : {width: 1440, height: 900}
   });
   const errors = [];
   page.on('pageerror', e => errors.push(e.message));
   const origin = server.resolvedUrls.local[0];
   const pose = () =>
    page.evaluate(() => [...neuchatel.camera.position.toArray(), ...neuchatel.controls.target.toArray()]);
   const render = () =>
    page.evaluate(() => {
     const {calls, triangles, frame} = neuchatel.renderer.info.render;
     return {calls, triangles, frame};
    });
   await page.goto(origin + camera);
   await page.waitForSelector('#startup', {state: 'detached'});
   await page.waitForFunction(() => neuchatel.camera.position.x === 1150 && neuchatel.controls.target.y === 0);
   const initial = await pose();
   // The dialog shows the sources page. A baseline build from before that has the views in the dialog itself.
   const sources = baseline ? page : page.frameLocator('#city-history iframe');
   const modes = sources.locator('nav a');
   const panel = sources.locator('.early-pages');
   const tabs = sources.locator('.early-nav button');
   const dir = process.env.EARLY_CAPTURES;
   for (const colorScheme of ['light', 'dark']) {
    const shot = async name => {
     if (dir)
      await page.screenshot({path: `${dir}/${locale}-${phone ? 'phone' : 'desktop'}-${colorScheme}-${name}.png`});
    };
    await page.emulateMedia({colorScheme});
    await page.goto(origin + '#history-maps');
    await sources.locator('.map-plate').waitFor();
    await sources
     .locator('.map-print img')
     .first()
     .evaluate(img => img.decode());
    await shot(baseline ? 'before' : 'maps');
    if (!baseline) {
     assert.equal(await modes.count(), 5);
     assert.ok(
      await modes.evaluateAll(links =>
       links.every(a => a.scrollWidth <= a.clientWidth && a.getBoundingClientRect().right <= innerWidth)
      ),
      locale + ' section links fit the viewport'
     );
     await modes.nth(4).focus();
     await page.keyboard.press('Enter');
     await panel.waitFor();
     await panel.evaluate(el => el.scrollIntoView());
     const before = await render();
     for (const i of [0, 1]) {
      await tabs.nth(i).focus();
      await page.keyboard.press('Space');
      assert.equal(await tabs.nth(i).getAttribute('aria-pressed'), 'true');
      assert.equal(await panel.locator('section').count(), 2);
      assert.equal(await panel.locator('.early-art[aria-label]').count(), 2);
      assert.equal(await panel.locator('.early-pin').count(), i ? 0 : 6);
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollTop === 0));
      await shot(i ? '1011' : '1650');
      if (phone) {
       await panel
        .locator('section')
        .last()
        .evaluate(el => el.scrollIntoView({block: 'start'}));
       await shot(i ? '1214' : 'locator');
      }
      for (const button of await panel.locator('button').all()) {
       await button.focus();
       await page.keyboard.press('Enter');
       assert.equal(await button.getAttribute('aria-pressed'), 'true');
       const key = await button.getAttribute('data-key');
       assert.equal(await panel.locator(`.early-keys [data-key="${key}"][aria-pressed=true]`).count(), 1);
       assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth));
       const links = panel.locator('a');
       assert.ok((await links.count()) >= 2);
       assert.ok(
        await links.evaluateAll(list => list.every(a => a.href.startsWith('https://') && a.rel.includes('noopener')))
       );
      }
     }
     const after = await render();
     console.log(locale, phone ? 'phone' : 'desktop', colorScheme, before, after);
     assert.equal(after.frame, before.frame);
     await sources.locator('.early-nav button').first().focus();
    } else console.log(locale, colorScheme, await render());
    await page.keyboard.press('Escape');
    await page.waitForSelector('.history-host', {state: 'detached'});
    assert.deepEqual(await pose(), initial);
   }
   assert.deepEqual(errors, []);
   await page.close();
  }
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
