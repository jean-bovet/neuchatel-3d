import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const eyes = Object.fromEntries(JSON.parse(readFileSync('src/stages.json', 'utf8')).map(view => [view.id, view.eye]));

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
   // Two places outside the centre, one in it, then one beside the opening
   // phone view, which stays in the startup script. All stay clear of the
   // Seyon front checked below.
   for (const id of ['casechocs', 'prussien', 'numa', 'marche']) {
    const drawn = !blocked || id === 'marche';
    if (!direct || id !== 'casechocs') await page.evaluate(id => neuchatel.goTo(id), id);
    await page.waitForFunction(
     ([x, , z]) => Math.hypot(neuchatel.camera.position.x - x, neuchatel.camera.position.z - z) < 0.01,
     eyes[id]
    );
    await rest();
    if (drawn)
     await page.waitForFunction(id => neuchatel.layers.buildings.getObjectByName(id + ' solid') !== undefined, id);
    assert.equal(await page.evaluate(id => !!neuchatel.layers.buildings.getObjectByName(id + ' solid'), id), drawn, id);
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
   // Prepared fronts keep their shared distant draw until their own detail
   // is ready. A failed script must never hide the last usable version.
   const front = () =>
    page.evaluate(() => {
     const buildings = neuchatel.layers.buildings;
     return {
      distant: buildings.getObjectByName('seyon22 distant')?.visible,
      shared: buildings.children.some(child => child.userData.fronts?.includes('seyon22 distant solid')),
      detailed: !!buildings.getObjectByName('seyon22')?.children.length
     };
    });
   if (phone) assert.deepEqual(await front(), {distant: true, shared: true, detailed: false});
   await page.evaluate(() => neuchatel.goTo('seyon22'));
   await page.waitForFunction(() => Math.abs(neuchatel.camera.position.x + 7) < 0.01);
   await rest();
   if (phone && !blocked)
    await page.waitForFunction(() => neuchatel.layers.buildings.getObjectByName('seyon22 distant')?.visible === false);
   if (phone) assert.deepEqual(await front(), {distant: blocked, shared: true, detailed: !blocked});
   else
    assert.equal(
     await page.evaluate(() =>
      neuchatel.layers.buildings.children.some(child => child.userData.fronts?.includes('seyon22 solid'))
     ),
     !blocked
    );
   assert.equal(requests, 1);
   assert.equal(await page.locator('#new-version').count(), 0);
   assert.deepEqual(errors, []);
   console.log(phone ? 'Phone' : 'Desktop recovery', blocked ? 'survey only' : 'drawn', requests, 'detail request');
   await page.close();
  }
} finally {
 await browser.close();
 server.httpServer.close();
}
