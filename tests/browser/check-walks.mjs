import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const stages = JSON.parse(readFileSync('src/stages.json', 'utf8'));
const town = ['puryest', 'seyonbas', 'hallesouest', 'ruechateau'];
const schools = ['latin', 'promenade', 'terreaux'];
if (stages.some(s => s.id === 'parcs')) schools.push('parcs');
const server = await createServer({server: {host: '127.0.0.1', port: 4193, strictPort: true}});
await server.listen();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const locale of ['en', 'de', 'fr', 'it']) {
  const page = await browser.newPage({locale, hasTouch: true, reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
   if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('http://127.0.0.1:4193/', {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached'});
  const panel = page.locator('#walks'),
   buttons = panel.locator('button');
  const title = panel.locator('h2');
  async function check(id) {
   const stage = stages.find(s => s.id === id);
   assert.equal(await title.textContent(), stage.name.split(' · ')[0]);
   assert.match(await panel.locator('a').getAttribute('href'), /^https:\/\//);
   await page.waitForFunction(
    eye => neuchatel.camera.position.distanceTo(neuchatel.camera.position.clone().fromArray(eye)) < 1,
    stage.eye,
    {timeout: 2000}
   );
   assert.ok(await panel.evaluate(p => [p, ...p.querySelectorAll('*')].every(e => e.scrollWidth <= e.clientWidth + 1)));
  }
  for (const width of [320, 1200]) {
   await page.setViewportSize({width, height: width === 320 ? 690 : 800});
   for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme, reducedMotion: 'reduce'});
    for (const ids of [town, schools]) {
     assert.ok(await panel.isHidden(), 'no card and no button until a story opens');
     await page.evaluate(id => neuchatel.goTo(id), ids[0]);
     for (const [index, id] of ids.entries()) {
      if (index) await buttons.nth(1).click();
      await check(id);
      assert.equal(await buttons.first().isDisabled(), !index);
      assert.equal(await buttons.nth(1).isDisabled(), index === ids.length - 1);
      if (id === 'parcs' && width === 320) {
       // Projection alone misses a clock hidden underneath the story card.
       await page.waitForFunction(() => !!neuchatel.scene.getObjectByName('Parcs clock'));
       const visible = await panel.evaluate(card => {
        const {scene, camera} = neuchatel;
        const clock = scene.getObjectByName('Parcs clock');
        const point = clock.getWorldPosition(camera.position.clone()).project(camera);
        const x = ((1 + point.x) * innerWidth) / 2,
         y = ((1 - point.y) * innerHeight) / 2;
        return (
         card.getBoundingClientRect().height > 0 &&
         card.scrollHeight <= card.clientHeight + 1 &&
         card.getBoundingClientRect().bottom <= document.querySelector('.controls').getBoundingClientRect().top &&
         Math.abs(point.z) < 1 &&
         document.elementFromPoint(x, y) === neuchatel.renderer.domElement
        );
       });
       assert.ok(visible, locale + ' ' + colorScheme + ' should show the clock and the complete story');
       await page.click('#sun-toggle');
       const slider = await page.locator('#time').boundingBox(),
        story = await panel.boundingBox();
       assert.ok(slider && story.y + story.height <= slider.y, 'Story must leave room for sunlight controls');
       await page.click('#sun-toggle');
      }
      if (!index || locale === 'en' || id === 'parcs')
       await page.screenshot({
        path: 'test-results/walks/' + width + '-' + locale + '-' + colorScheme + '-' + id + '.png'
       });
     }
     await buttons.first().click();
     await check(ids.at(-2));
     await buttons.last().click();
    }
   }
  }
  if (locale === 'en') {
   for (const id of [...town, ...schools]) {
    await page.evaluate(id => neuchatel.goTo(id), id);
    await check(id);
    await buttons.last().click();
    // The uphill view looks along the street, with the façades to either side.
    await page.mouse.click(id === 'ruechateau' ? 840 : 600, 400);
    await title.waitFor({timeout: 3000});
    await check(id);
    await buttons.last().click();
   }
   await page.click('#browse-places');
   await page.fill('#destinations input', 'promenade');
   await page.locator('#options button').filter({hasText: 'Collège de la Promenade'}).first().click();
   await check('promenade');
   await buttons.nth(2).click();
   await page.mouse.move(600, 400);
   await page.mouse.down();
   await page.mouse.move(620, 405);
   await page.mouse.up();
   await page.waitForTimeout(450);
   assert.equal(await title.count(), 0);
   await page.evaluate(() => neuchatel.goTo('promenade'));
   await check('promenade');
   await buttons.nth(2).click();
   const session = await page.context().newCDPSession(page);
   for (const [type, gap] of [
    ['touchStart', 30],
    ['touchMove', 55],
    ['touchEnd', 0]
   ]) {
    await session.send('Input.dispatchTouchEvent', {
     type,
     touchPoints: gap
      ? [
         {x: 600 - gap, y: 400},
         {x: 600 + gap, y: 400}
        ]
      : []
    });
   }
   await page.waitForTimeout(450);
   assert.equal(await title.count(), 0);
   await page.evaluate(() => neuchatel.goTo('promenade'));
   await check('promenade');
   await buttons.nth(2).click();
   await page.touchscreen.tap(600, 400);
   await page.touchscreen.tap(600, 400);
   await page.waitForTimeout(450);
   assert.equal(await title.count(), 0, 'double tap only zooms');
   await page.evaluate(() => neuchatel.goTo('promenade'));
   await check('promenade');
   for (const tap of [() => page.mouse.click(600, 400), () => page.touchscreen.tap(600, 400)]) {
    await buttons.last().click();
    await tap();
    await title.waitFor({timeout: 3000});
    await check('promenade');
   }
   await page.click('#more');
   await page.click('#settings');
   await page.check('#tour');
   await page.click('#more');
   assert.equal(await title.count(), 0);
   const start = await page.evaluate(() => neuchatel.camera.position.toArray());
   await page.waitForFunction(
    start => neuchatel.camera.position.distanceTo(neuchatel.camera.position.clone().fromArray(start)) > 1,
    start
   );
   await page.evaluate(() => neuchatel.goTo('promenade'));
   await check('promenade');
   assert.equal(await page.isChecked('#tour'), false);
   await page.click('#browse-places');
   await page.click('.place-tile[data-place="lake"]');
   assert.equal(await title.count(), 0);
   await page.evaluate(() => neuchatel.goTo('promenade'));
   await check('promenade');
   await page.emulateMedia({reducedMotion: 'no-preference'});
   await page.keyboard.press('Tab'); // Source
   await page.keyboard.press('Tab'); // Previous
   await page.keyboard.press('Tab'); // Next
   await page.keyboard.press('Enter');
   assert.equal(await title.textContent(), 'Collège des Terreaux');
   const samples = await page.evaluate(async () => {
    const heights = [],
     start = performance.now();
    while (performance.now() - start < 2400) {
     await new Promise(requestAnimationFrame);
     heights.push(neuchatel.camera.position.y);
    }
    return heights;
   });
   assert.ok(samples.length > 2 && Math.min(...samples) >= 2 && samples.some(y => y > 13 && y < 26));
   await check('terreaux');
   await page.keyboard.press('Escape');
   assert.equal(await title.count(), 0);
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, 'walks passed');
 }
} finally {
 await browser.close();
 await server.close();
}
