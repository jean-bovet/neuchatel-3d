import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const baseline = process.env.EARLY_BASELINE;
const server = await preview({
 ...(baseline ? {build: {outDir: baseline}} : {}),
 preview: {host: '127.0.0.1', port: 0}
});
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
   const modes = page.locator('.history-head [role=group] button');
   const panel = page.locator('.early-pages');
   const tabs = page.locator('.early-nav button');
   const dir = process.env.EARLY_CAPTURES;
   for (const colorScheme of ['light', 'dark']) {
    const shot = async name => {
     if (dir)
      await page.screenshot({path: `${dir}/${locale}-${phone ? 'phone' : 'desktop'}-${colorScheme}-${name}.png`});
    };
    await page.emulateMedia({colorScheme});
    await page.goto(origin + '#history-maps');
    await page.locator('.map-plate').waitFor();
    await page
     .locator('.map-print img')
     .first()
     .evaluate(img => img.decode());
    await shot(baseline ? 'before' : 'maps');
    if (!baseline) {
     assert.ok(
      await modes.evaluateAll(buttons =>
       buttons.every(b => b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth)
      ),
      locale + ' source buttons fit the viewport'
     );
     await modes.nth(3).focus();
     await page.keyboard.press('Enter');
     await panel.waitFor();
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
     await modes.nth(2).click();
     await page.locator('.map-plate').waitFor();
     assert.equal(await panel.count(), 0);
     await modes.nth(3).click();
     await panel.waitFor();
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
