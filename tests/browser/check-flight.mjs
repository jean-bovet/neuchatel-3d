// The live flight over the city: start, stop, continue and end it, by the
// button and by its link, on a desktop and a phone.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 4231, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const errors = [];
const state = page =>
 page.evaluate(() => ({
  eye: neuchatel.camera.position.toArray(),
  date: document.querySelector('#date').value,
  hour: document.querySelector('#clock').textContent,
  weather: document.querySelector('#weather').value,
  flying: document.body.classList.contains('flying'),
  held: !neuchatel.controls.enabled
 }));
const apart = (a, b) => Math.hypot(...a.eye.map((v, i) => v - b.eye[i]));
const airborne = page =>
 page.waitForFunction(
  () => document.body.classList.contains('flying') && !document.querySelector('#flight-veil').classList.contains('on'),
  null,
  {timeout: 60000}
 );
async function open(phone, locale, options = {}, hash = '') {
 const page = await browser.newPage({
  locale,
  viewport: phone ? {width: 375, height: 812} : {width: 1280, height: 800},
  hasTouch: phone,
  isMobile: phone,
  ...options
 });
 page.setDefaultTimeout(30000);
 page.on('pageerror', e => errors.push(e.message));
 await page.goto('http://127.0.0.1:4231/' + hash);
 await page.waitForFunction(() => window.neuchatel?.ready);
 return page;
}
async function flight(phone) {
 const page = await open(phone, 'de-CH');
 await page.waitForSelector('#startup', {state: 'detached'});
 const before = await state(page);
 const stop = () => (phone ? page.touchscreen.tap(180, 300) : page.mouse.click(600, 300));
 assert.equal(await page.getAttribute('#fly-city', 'aria-label'), 'Über die Stadt fliegen');
 await page.click('#fly-city');
 await airborne(page);
 const spring = await state(page);
 assert.equal(spring.date, '2026-04-24');
 assert.ok(spring.held);
 assert.ok(await page.isHidden('#browse-places'));
 await page.waitForFunction(x => neuchatel.camera.position.x > x + 20, spring.eye[0]);
 await stop();
 await page.waitForSelector('#flight-resume');
 const paused = await state(page);
 assert.ok(!paused.flying && !paused.held);
 await page.waitForTimeout(1200);
 assert.ok(apart(paused, await state(page)) < 0.01, 'A stop is a stop');
 assert.equal(await page.locator('#walks h2').count(), 0, 'The stopping tap opens no story');
 // The buttons stand clear of each other.
 const [bar, places] = [
  await page.locator('#flight-bar').boundingBox(),
  await page.locator('#browse-places').boundingBox()
 ];
 assert.ok(bar.y + bar.height <= places.y);
 assert.ok(bar.x >= 0 && bar.x + bar.width <= page.viewportSize().width);
 // Close by, it goes on from there. A place chosen meanwhile brings it back behind the veil.
 await page.click('#flight-resume');
 await page.waitForFunction(x => neuchatel.camera.position.x > x + 10, paused.eye[0]);
 assert.ok((await state(page)).flying);
 await page.evaluate(() => neuchatel.goTo('chateau'));
 await page.waitForSelector('#flight-resume');
 await page.waitForTimeout(2400);
 const away = await state(page);
 assert.ok(apart(away, paused) > 100, 'A chosen view stops the flight and is reached');
 await page.click('#flight-resume');
 await airborne(page);
 assert.ok(apart(away, await state(page)) > 100);
 await page.keyboard.press('Escape');
 await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Ruhe'), null, {
  timeout: 30000
 });
 const after = await state(page);
 for (const key of ['date', 'hour', 'weather', 'flying', 'held']) assert.equal(after[key], before[key], key);
 assert.ok(await page.isVisible('#fly-city'));
 await page.close();
}
// The link starts it, also without motion: then the view stands still at each place.
async function still() {
 const page = await open(true, 'fr-CH', {reducedMotion: 'reduce'}, '#flight');
 await airborne(page);
 await page.waitForSelector('#flight-place.on');
 assert.equal(await page.textContent('#flight-place'), 'Quai Ostervald');
 const first = await state(page);
 await page.waitForTimeout(1500);
 assert.ok(apart(first, await state(page)) < 0.01);
 await page.waitForFunction(() => document.querySelector('#flight-place').textContent === 'Le port');
 assert.equal((await state(page)).date, '2026-07-04');
 await page.close();
}
try {
 await Promise.all([flight(false).then(() => flight(true)), still()]);
 assert.deepEqual(errors, []);
 console.log('The flight starts, stops, continues and gives the city back');
} finally {
 await browser.close();
 await server.close();
}
