// Run against the default production build. The optional pack pilot has
// a separate loading policy and its own check-harbour suite.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const wide = '#v1/519,86,242,408,2,-38,51,14,2026-06-21,clear';
try {
 const page = await browser.newPage({hasTouch: true, viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
 const errors = [];
 page.on('pageerror', e => errors.push(e.message));
 let recovered = false;
 await page.route('**/ground-*.pack', route => route.abort());
 page.on('response', response => {
  if (/\/ground-.*\.bin$/.test(response.url()) && response.ok()) recovered = true;
 });
 await page.goto(server.resolvedUrls.local[0] + wide);
 const settle = async x => {
  await page.waitForFunction(
   x =>
    window.neuchatel?.ready &&
    Math.abs(neuchatel.camera.position.x - x) < 0.01 &&
    document.querySelector('#status').textContent.includes('At rest'),
   x,
   {timeout: 60000}
  );
 };
 await settle(519);
 assert.ok(recovered, 'uncompressed phone ground loaded');
 await page.evaluate(() => {
  const {pipeline, scene} = neuchatel,
   render = pipeline.render;
  window.missing = 0;
  pipeline.render = function (...args) {
   const proxy = scene.getObjectByName('Harbour decks')?.visible;
   const full = scene.getObjectByName('harbour')?.visible;
   if (Number(!!proxy) + Number(!!full) !== 1) window.missing++;
   return render.apply(this, args);
  };
 });
 const visit = async (hash, x) => {
  await page.evaluate(hash => {
   location.hash = hash;
  }, hash);
  await settle(x);
  return page.evaluate(() => {
   const {scene} = neuchatel;
   return {
    proxy: scene.getObjectByName('Harbour decks')?.visible,
    detail: scene.getObjectByName('harbour fittings solid')?.id
   };
  });
 };
 const close = await visit('#portwater', 426);
 assert.ok(close.detail && !close.proxy);
 const back = await visit(wide, 519);
 assert.ok(back.proxy && !back.detail);
 assert.deepEqual(await visit('#portwater', 426), close, 'reuse the same fittings on reversal');
 await visit(wide, 519);
 assert.equal(await page.evaluate(() => window.missing), 0, 'one harbour level per frame');
 const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
 await page.waitForTimeout(500);
 const before = await frame();
 await page.waitForTimeout(8500);
 assert.equal(await frame(), before, 'cache expiry leaves the viewer asleep');
 assert.deepEqual(errors, []);
} finally {
 await browser.close();
 server.httpServer.close();
}
