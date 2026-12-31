import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const server = await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of [true, false])
  for (const blocked of [false, true]) {
   const page = await browser.newPage({
    locale: 'en-US',
    hasTouch: phone,
    isMobile: phone,
    viewport: phone ? {width: 390, height: 800} : {width: 1080, height: 720}
   });
   const errors = [];
   page.on('pageerror', e => errors.push(e.message));
   let requests = 0;
   await page.route('**/nearPlaces-*.js', route => {
    requests++;
    return blocked ? route.abort() : route.continue();
   });
   // The desktop needs the generators only when the archive cannot be used.
   if (!phone) await page.route('**/architecture-*.pack', route => route.abort());
   const direct = phone && !blocked;
   await page.goto(server.origin + (direct ? '/#casechocs' : '/'));
   const rest = () =>
    page.waitForFunction(
     () => window.neuchatel?.ready && document.querySelector('#status').textContent.includes('At rest')
    );
   await page.waitForSelector('#startup', {state: 'detached', timeout: 90000});
   await rest();
   if (!direct) assert.equal(requests, phone ? 0 : 1);
   for (const id of ['casechocs', 'prussien']) {
    if (!direct || id !== 'casechocs') await page.evaluate(id => neuchatel.goTo(id), id);
    await page.waitForFunction(
     id => Math.abs(neuchatel.camera.position.x - (id === 'casechocs' ? -462 : -1338)) < 0.01,
     id
    );
    await rest();
    if (!blocked)
     await page.waitForFunction(id => neuchatel.layers.buildings.getObjectByName(id + ' solid') !== undefined, id);
    assert.equal(await page.evaluate(id => !!neuchatel.layers.buildings.getObjectByName(id + ' solid'), id), !blocked);
    assert.equal(requests, 1);
   }
   if (direct)
    assert.ok(
     await page.evaluate(() => {
      const detail = performance.getEntriesByType('resource').find(r => r.name.includes('/nearPlaces-'));
      return detail.startTime >= performance.getEntriesByName('city-first-frame')[0].startTime;
     }),
     'A direct phone link must not fetch details before the first picture'
    );
   assert.ok(await page.evaluate(() => neuchatel.layers.buildings.getObjectByName('city-walls').visible));
   assert.equal(await page.locator('#new-version').count(), 0);
   assert.deepEqual(errors, []);
   console.log(phone ? 'Phone' : 'Desktop recovery', blocked ? 'survey only' : 'drawn', requests, 'detail request');
   await page.close();
  }
} finally {
 await browser.close();
 server.httpServer.close();
}
