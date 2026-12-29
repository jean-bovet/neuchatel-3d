import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 4181, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 const page = await browser.newPage({
  viewport: {width: 390, height: 844},
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce'
 });
 const session = await page.context().newCDPSession(page);
 const touch = (type, ...points) =>
  session.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
 const look = page.locator('#look-around');
 const position = () => page.evaluate(() => neuchatel.camera.position.toArray());
 const sky = () => neuchatel.controls.target.y - neuchatel.camera.position.y > 9.94;
 await page.goto('http://127.0.0.1:4181/#pury360');
 await page.waitForSelector('#startup', {state: 'detached'});
 for (const sensor of [false, true]) {
  await page.evaluate(sensor => {
   DeviceOrientationEvent.requestPermission = async () => (sensor ? 'granted' : 'denied');
   window.point = beta =>
    window.dispatchEvent(Object.assign(new Event('deviceorientation'), {webkitCompassHeading: 0, beta, gamma: 0}));
  }, sensor);
  await look.tap();
  if (sensor) await page.evaluate(() => point(90));
  await page.waitForFunction(() => neuchatel.camera.fov === 65 && neuchatel.camera.near === 0.1);
  const eye = await position();
  if (sensor) await page.evaluate(() => point(176));
  else {
   await touch('touchStart', [150, 250]);
   await touch('touchMove', [150, 590]);
  }
  await page.waitForFunction(sky);
  // At the upper limit the user can touch the screen again or put a
  // second finger beside the dragging finger. Neither should exit.
  if (sensor) await touch('touchStart', [150, 590]);
  else await touch('touchStart', [150, 590], [240, 590]);
  await touch('touchEnd');
  assert.equal(await look.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await position(), eye);
  assert.ok(await page.evaluate(sky));
  await look.tap();
  await page.waitForFunction(() => neuchatel.camera.fov === 45 && neuchatel.camera.near === 1);
  if (!sensor) {
   await page.evaluate(() => (location.hash = 'pury360'));
   await page.waitForSelector('#look-around.suggested');
  }
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
