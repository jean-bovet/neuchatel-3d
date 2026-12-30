import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const origin = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const mobile of [false, true]) {
  const page = await browser.newPage({
   isMobile: mobile,
   hasTouch: mobile,
   viewport: mobile ? {width: 390, height: 844} : {width: 1100, height: 750}
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => {
   navigator.geolocation.getCurrentPosition = () => {
    throw Error('Unexpected GPS request');
   };
  });
  await page.goto(origin + '#pury360');
  await page.waitForSelector('#startup', {state: 'detached'});
  await page.waitForFunction(() => neuchatel.camera.fov === 65);
  const pose = () => page.evaluate(() => neuchatel.camera.position.toArray());
  const [x, , z] = await pose();
  const {width, height} = page.viewportSize();
  const tap = [width / 2, Math.round(height * 0.64)];
  if (mobile) await page.touchscreen.tap(...tap);
  else await page.mouse.click(...tap);
  await page.waitForFunction(z => neuchatel.camera.position.z < z - 0.4, z);
  const before = (await pose())[2];
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...points) =>
   session.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
  if (mobile) {
   await touch('touchStart', [100, 300]);
   await touch('touchMove', [245, 300]);
   await touch('touchEnd');
  } else {
   await page.mouse.move(400, 300);
   await page.mouse.down();
   await page.mouse.move(545, 300);
   await page.mouse.up();
  }
  await page.waitForFunction(
   before =>
    neuchatel.camera.position.z < before - 0.5 && neuchatel.controls.target.x < neuchatel.camera.position.x - 4,
   before
  );
  assert.ok(Math.abs((await pose())[0] - x) < 0.01, 'looking changed the path');
  if (mobile) {
   await touch('touchStart', [60, 300], [330, 300]);
   await touch('touchMove', [140, 300], [250, 300]);
   await touch('touchEnd');
  } else {
   for (const key of ['w', 'ArrowLeft']) {
    const start = (await pose())[0];
    await page.keyboard.down(key);
    await page.waitForFunction(start => neuchatel.camera.position.x < start - 0.3, start);
    await page.keyboard.up(key);
   }
   await page.mouse.wheel(0, 150);
  }
  await page.waitForFunction(() => neuchatel.camera.near === 1 && neuchatel.camera.fov === 45);
  assert.equal(await page.locator('#locate').getAttribute('aria-pressed'), 'false');
  // A downward zoom into the square starts a new walk without GPS.
  if (!mobile) {
   await page.mouse.move(width / 2, height / 2);
   for (let i = 0; i < 10; i++) {
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(150);
    if (await page.evaluate(() => neuchatel.camera.near === 0.1)) break;
   }
   await page.waitForFunction(() => neuchatel.camera.fov === 65 && neuchatel.camera.near === 0.1);
   assert.equal(await page.locator('#locate').getAttribute('aria-pressed'), 'true');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(mobile ? 'Touch' : 'Desktop', 'walk, turn and return passed');
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
