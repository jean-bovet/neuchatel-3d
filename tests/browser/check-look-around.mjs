import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';
const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const origin = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const locale of ['en', 'fr', 'de', 'it', 'en-US']) {
  const mobile = locale !== 'en-US';
  const page = await browser.newPage({
   locale,
   isMobile: mobile,
   hasTouch: mobile,
   viewport: mobile ? {width: 320, height: 690} : {width: 1280, height: 800}
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
   window.fixes = window.prompts = 0;
   navigator.geolocation.getCurrentPosition = () => window.fixes++;
   Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => (window.link = url)}});
   DeviceOrientationEvent.requestPermission = async () => {
    window.prompts++;
    return navigator.userActivation.isActive ? 'granted' : 'denied';
   };
   window.turn = h =>
    window.dispatchEvent(Object.assign(new Event('deviceorientation'), {webkitCompassHeading: h, beta: 90, gamma: 0}));
  });
  await page.goto(origin + '#pury360');
  await page.waitForSelector('#startup', {state: 'detached'});
  const look = page.locator('#look-around');
  assert.equal(await page.locator('#start-looking').count(), 0);
  assert.equal(await look.evaluate(el => getComputedStyle(el).animationName), 'look-hint');
  await page.waitForTimeout(2400);
  assert.equal(await page.evaluate(() => window.prompts), 0);
  async function shot(name) {
   for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme});
    await page.screenshot({path: 'test-results/look/' + locale + '-' + name + '-' + colorScheme + '.png'});
   }
  }
  await shot('start');
  if (locale === 'en') {
   await look.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
   assert.equal(await look.evaluate(el => el.getAnimations().length), 0);
  }
  await look.click();
  if (mobile) await page.evaluate(() => turn(0));
  await page.waitForTimeout(2600);
  const [x, , z] = await page.evaluate(() => neuchatel.camera.position.toArray());
  assert.ok(Math.hypot(x - 47, z - 56) < 1);
  await shot('street');
  if (mobile) {
   await page.evaluate(() => turn(90));
   await page.waitForFunction(() => neuchatel.controls.target.x - neuchatel.camera.position.x > 9.9);
  } else {
   const before = await page.evaluate(() => neuchatel.controls.target.x);
   await page.mouse.move(550, 360);
   await page.mouse.down();
   await page.mouse.move(700, 360, {steps: 6});
   await page.mouse.up();
   await page.waitForFunction(x => Math.abs(neuchatel.controls.target.x - x) > 1, before);
   assert.equal(await page.evaluate(() => neuchatel.camera.near), 0.1);
  }
  async function copy() {
   await page.click('#photo');
   await page.click('#copy-link');
   await page.keyboard.press('Escape');
   return page.evaluate(() => window.link);
  }
  assert.equal(await copy(), origin + '#pury360');
  if (locale === 'it') await page.emulateMedia({reducedMotion: 'reduce'});
  await page.click('#look-around');
  const height = () => page.evaluate(() => neuchatel.camera.position.y);
  if (locale !== 'it') {
   await page.waitForTimeout(850);
   const mid = await height();
   assert.ok(mid > 15 && mid < 330, 'expected an intermediate height during the return, got ' + mid);
   await shot('return');
  }
  if (locale === 'de') {
   await page.mouse.move(150, 320);
   await page.mouse.down();
   await page.mouse.move(175, 330, {steps: 4});
   await page.mouse.up();
   await page.waitForTimeout(1600);
   assert.ok((await height()) < 340, 'map drag should interrupt the return');
  } else if (locale !== 'en') {
   await page.waitForFunction(() => neuchatel.camera.position.y > 360, null, {timeout: locale === 'it' ? 800 : 3500});
   await page.waitForTimeout(350);
   assert.equal(await page.evaluate(() => neuchatel.camera.fov), 45);
  }
  if (locale === 'en') {
   // Far above the city there is no street to stand in: no binoculars.
   await page.evaluate(() => neuchatel.goTo('lake'));
   await look.waitFor({state: 'hidden'});
   await page.evaluate(() => neuchatel.goTo('marche'));
   await page.waitForTimeout(2500);
   await page.click('#look-around');
   await page.evaluate(() => turn(90));
   await page.waitForTimeout(2500);
   const link = await copy();
   assert.ok(link.startsWith(origin + '#look/'));
   const spot = await page.evaluate(() => neuchatel.camera.position.toArray());
   await page.goto(link);
   await page.waitForSelector('#look-around.suggested');
   await look.click();
   await page.evaluate(() => turn(0));
   await page.waitForTimeout(2600);
   assert.ok(
    await page.evaluate(p => neuchatel.camera.position.toArray().every((v, i) => Math.abs(v - p[i]) < 0.01), spot)
   );
  }
  assert.equal(await page.evaluate(() => window.fixes), 0);
  assert.deepEqual(errors, []);
  await page.context().close();
  console.log(locale, 'passed');
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
