// VITE_PORT_PILOT=1 npm run build, then run under the shared GPU lock.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';
import {resolve} from 'node:path';

const [, , directory = 'dist', gallery, mode = 'pilot'] = process.argv;
const pilot = mode !== 'baseline';
const server = await preview({
 build: {outDir: resolve(directory)},
 preview: {host: '127.0.0.1', port: 5398, strictPort: true}
});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of [false, true]) {
  const device = phone ? 'phone' : 'desktop';
  const viewport = phone ? {width: 375, height: 812} : {width: 1440, height: 900};
  const page = await browser.newPage({locale: 'en-US', viewport, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1});
  const errors = [];
  await page.addInitScript(() => {
   const gl = WebGL2RenderingContext.prototype;
   const sizes = new WeakMap(),
    bound = new Map();
   window.deleted = [];
   for (const name of ['bindBuffer', 'bufferData', 'deleteBuffer']) {
    const original = gl[name];
    gl[name] = function (...args) {
     const [target, data] = args;
     if (name === 'bindBuffer') bound.set(target, data);
     if (name === 'bufferData' && bound.get(target)) sizes.set(bound.get(target), data.byteLength ?? data);
     if (name === 'deleteBuffer' && sizes.has(target)) {
      deleted.push([performance.now(), sizes.get(target)]);
      sizes.delete(target);
     }
     return original.apply(this, args);
    };
   }
  });
  page.on('pageerror', error => errors.push(error.message));
  const open = id => page.goto('http://127.0.0.1:5398/#' + id);
  const go = id => page.evaluate(id => neuchatel.goTo(id), id);
  const rest = async () => {
   await page.waitForFunction(
    () => window.neuchatel?.ready && document.querySelector('#status').textContent.includes('At rest')
   );
   await page.waitForTimeout(500);
  };
  const capture = async name => {
   if (gallery) await page.screenshot({path: resolve(gallery, [mode, device, name].join('-') + '.png')});
  };
  // Move within the basin and reverse. Never substitute the distant boats
  // for an attached marina or retry a failed transfer on the same visit.
  const pan = async () => {
   const continuous = await page.evaluate(async () => {
    const {camera, controls, scene, renderer} = neuchatel;
    const solid = () => scene.getObjectByName('harbour solid');
    const original = solid();
    const decks = scene.getObjectByName('Harbour decks');
    const first = renderer.info.render.frame;
    for (const distance of [1, 1, -1, -1]) {
     camera.position.x += distance;
     controls.target.x += distance;
     controls.update();
     await new Promise(resolve => setTimeout(resolve, 90));
     if (solid() !== original || decks.visible === Boolean(original)) return false;
    }
    return renderer.info.render.frame > first;
   });
   assert.ok(continuous, 'Keep visible harbour level while panning');
   await rest();
  };
  async function check(active) {
   const state = await page.evaluate(() => {
    const {scene, layers} = neuchatel;
    const count = name => scene.getObjectsByProperty('name', name).length;
    return {
     solid: count('harbour solid'),
     fine: count('harbour fittings solid'),
     paving: count('harbour paving'),
     rocks: count('Port riprap'),
     fallback: scene.getObjectByName('Harbour decks')?.visible,
     shells: layers.buildings.visible,
     arrivals: performance.getEntriesByName('harbour-attached').map(e => e.duration)
    };
   });
   console.log(device, state);
   assert.ok(state.shells && state.paving === 1);
   assert.equal(state.solid, +active);
   assert.equal(state.fine, +active);
   assert.equal(state.rocks, +active);
   if (pilot) assert.equal(state.fallback, !active);
  }
  await open('harbour');
  await rest();
  await check(true);
  await capture('direct');
  await page.emulateMedia({colorScheme: 'dark'});
  await go('portquay');
  await page.waitForTimeout(2200);
  await rest();
  await check(true);
  await capture('quay');
  // Use the offshore tour waypoint and its actual look-at direction.
  await page.evaluate(() => neuchatel.goTo('', {position: [950, 150, 460], target: [300, 15, -40]}));
  await page.waitForTimeout(2200);
  await rest();
  await check(!pilot && !phone);
  await capture('offshore');
  await go('harbour');
  await page.waitForTimeout(2200);
  await rest();
  await check(true);
  await capture('return');
  if (pilot) await pan();
  for (const id of ['pontons', 'portplace', 'gare']) {
   await go(id);
   await page.waitForTimeout(2200);
   await rest();
   await capture(id);
  }
  if (pilot) {
   await go('panorama');
   await page.waitForTimeout(2200);
   await rest();
   const cache = await page.evaluate(() => performance.getEntriesByName('harbour-cached').map(e => e.detail));
   assert.ok(cache.length, 'Departure must exercise the bounded cache');
   {
    assert.ok(cache.every(bytes => bytes <= 21_000_000));
    await page.waitForFunction(
     () =>
      performance.getEntriesByName('harbour-expired').at(-1)?.startTime >
      performance.getEntriesByName('harbour-cached').at(-1).startTime
    );
    const disposal = await page.evaluate(() => {
     const start = performance.getEntriesByName('harbour-cached').at(-1).startTime;
     const end = performance.getEntriesByName('harbour-expired').at(-1).startTime;
     const buffers = deleted.filter(([t]) => t >= start + 7800 && t <= end);
     return {
      elapsed: end - start,
      count: buffers.length,
      bytes: buffers.reduce((s, [, n]) => s + n, 0),
      hits: performance.getEntriesByName('harbour-reused').length
     };
    });
    console.log(device, 'cache', cache.at(-1), disposal);
    assert.ok(disposal.bytes > 0 && disposal.hits > 0);
   }
   let attempts = 0;
   const failures = () => page.evaluate(() => performance.getEntriesByName('harbour-failed').length);
   const before = await failures();
   await page.route('**/harbour-*.pack', async route => {
    attempts++;
    if (attempts === 1) await new Promise(resolve => setTimeout(resolve, 4500));
    await route.fulfill({status: 503, body: ''});
   });
   const request = page.waitForRequest('**/harbour-*.pack');
   await go('harbour');
   await request;
   await check(false);
   await capture('waiting');
   await go('panorama');
   await page.waitForTimeout(4800);
   await rest();
   await check(false);
   assert.equal(attempts, 1);
   assert.equal(await failures(), before);
   await go('harbour');
   await page.waitForFunction(n => performance.getEntriesByName('harbour-failed').length === n + 1, before);
   await rest();
   await check(false);
   await capture('failed');
   await pan();
   await check(false);
   assert.equal(attempts, 2);
   await page.unroute('**/harbour-*.pack');
   await go('panorama');
   await page.waitForTimeout(2500);
   await page.route('**/harbour-*.pack', async route => {
    await new Promise(resolve => setTimeout(resolve, 3400));
    await route.continue();
   });
   await go('harbour');
   await page.waitForTimeout(2700);
   await check(false);
   await page.waitForFunction(() => neuchatel.scene.getObjectByName('harbour fittings solid') !== undefined);
   await rest();
   await check(true);
   await capture('delayed');
  }
  await go('promenade');
  await page.waitForTimeout(2200);
  await rest();
  await page.locator('#walks button').last().click();
  const x = viewport.width / 2,
   y = viewport.height / 2;
  if (phone) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await page.locator('#walks h2').waitFor({timeout: 4000});
  assert.equal(await page.textContent('#walks h2'), 'Collège de la Promenade');
  assert.ok(
   await page
    .locator('#walks')
    .evaluate(p => [p, ...p.querySelectorAll('*')].every(e => e.scrollWidth <= e.clientWidth + 1))
  );
  await capture('pick');
  assert.deepEqual(errors, []);
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
