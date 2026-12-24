// Run under the browser lock after a VITE_PHONE_DETAIL=1 production build.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 4298, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const reverse of [false, true]) {
  const page = await browser.newPage({
   locale: 'en-US',
   hasTouch: true,
   deviceScaleFactor: 2,
   viewport: {width: 375, height: 812}
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', m => {
   if (m.type() === 'error' || /INVALID_|does not belong/.test(m.text())) errors.push(m.text());
  });
  // Track only uploads of buffers from the interrupted job, including
  // uploads that would be invisible by the time the camera comes to rest.
  await page.addInitScript(() => {
   const buffers = new WeakSet();
   window.result = {starts: 0, received: 0, uploaded: 0};
   window.Worker = class extends Worker {
    constructor(url, options) {
     super(url, options);
     if (!['osterwald', 'esplanade'].includes(options?.name) || ++result.starts !== 1) return;
     this.addEventListener('message', ({data}) => {
      result.lost = neuchatel.renderer.getContext().isContextLost();
      for (const batch of Object.values(data.batches))
       for (const attr of Object.values(batch)) {
        buffers.add(attr.buffer);
        result.received += attr.byteLength;
       }
     });
    }
   };
   const gl = WebGL2RenderingContext.prototype,
    original = gl.bufferData;
   gl.bufferData = function (...args) {
    if (buffers.has(args[1]?.buffer)) result.uploaded += args[1].byteLength;
    return original.apply(this, args);
   };
  });
  let release;
  const held = new Promise(resolve => {
   release = resolve;
  });
  await page.route('**/phoneWorker-*.js', async route => {
   await held;
   await route.continue();
  });
  const rest = async () => {
   await page.waitForFunction(
    () =>
     window.neuchatel?.ready &&
     neuchatel.layers.distant &&
     neuchatel.scene.environment &&
     document.querySelector('#status').textContent.includes('At rest')
   );
   await page.waitForTimeout(500);
  };
  const go = id => page.evaluate(id => neuchatel.goTo(id), id);
  const count = id => page.evaluate(id => neuchatel.layers.buildings.getObjectsByProperty('name', id).length, id);
  await page.goto(server.resolvedUrls.local[0] + '#panorama');
  await rest();
  assert.equal(await page.evaluate(() => result.starts), 0, 'Unexpected startup worker');
  const id = reverse ? 'esplanade' : 'osterwald';
  await go(id);
  await page.waitForFunction(() => result.starts === 1);
  await page.evaluate(
   () =>
    new Promise(resolve => {
     const {renderer} = neuchatel;
     renderer.domElement.addEventListener('webglcontextlost', () => resolve(), {once: true});
     renderer.forceContextLoss();
    })
  );
  release();
  await page.waitForFunction(() => result.received > 0);
  assert.equal(await count(id), 0);
  if (reverse) await go('panorama');
  const interrupted = await page.evaluate(() => window.result);
  assert.ok(interrupted.lost);
  assert.equal(interrupted.uploaded, 0);
  // A restored context reloads the page at the same view.
  await page.evaluate(() => {
   window.lostPage = true;
   neuchatel.renderer.forceContextRestore();
  });
  await page.waitForFunction(() => !window.lostPage && window.neuchatel?.ready);
  await go(id);
  await rest();
  assert.equal(await count(id), 1);
  assert.equal(await page.evaluate(() => result.starts), 1);
  await go('panorama');
  await rest();
  assert.equal(await count(id), 0);
  assert.equal(await page.evaluate(() => neuchatel.renderer.getContext().getError()), 0);
  assert.deepEqual(errors, []);
  console.log(id, {reverse, ...interrupted});
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
