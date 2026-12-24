// Run after VITE_PHONE_SKIES=1 npm run build.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {FloatType} from 'three';
import sharp from 'sharp';

// Check the actual files, including the red peak used to align the sun.
const skies = readdirSync('dist/phone/assets').filter(n => n.endsWith('_puresky_2k.webp'));
assert.equal(skies.length, 3);
for (const name of skies) {
 const file = readFileSync('dist/assets/' + name.replace(/\.webp$/, '.hdr'));
 const {width, height, data} = new HDRLoader().setDataType(FloatType).parse(file.buffer);
 const {data: rgb, info} = await sharp('dist/phone/assets/' + name)
  .raw()
  .toBuffer({resolveWithObject: true});
 assert.deepEqual([info.width, info.height, info.channels], [width, height, 3]);
 let peak = 0,
  encodedPeak = 0,
  energy = 0,
  error = 0;
 for (let i = 0, j = 0; i < data.length; i++) {
  if (i % 4 === 3) continue;
  if (i % 4 === 0) {
   if (data[i] > data[peak]) peak = i;
   if (rgb[j] > rgb[encodedPeak]) encodedPeak = j;
  }
  energy += data[i];
  error += Math.abs((2 ** ((rgb[j++] * 12) / 255) - 1) / 8 - data[i]);
 }
 assert.ok(Math.abs(((peak / 4) % width) - ((encodedPeak / 3) % width)) <= 1, name);
 console.log(name, 'relative absolute radiance error', error / energy);
 assert.ok(error / energy < 0.05, name);
}

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const recovery of [false, true]) {
  const page = await browser.newPage({hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2});
  const requests = [],
   errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*_puresky_2k.*', route => {
   const path = new URL(route.request().url()).pathname;
   requests.push(path);
   if (recovery && (path.endsWith('.webp') || path.includes('night'))) return route.abort();
   return route.continue();
  });
  await page.goto(server.resolvedUrls.local[0] + '#lake');
  await page.waitForFunction(() => window.neuchatel?.ready && neuchatel.scene.environment);
  assert.equal(requests.length, recovery ? 4 : 2);
  assert.ok(requests.every(path => !path.includes('night')));
  const change = hour =>
   page.evaluate(h => {
    const input = document.querySelector('#time');
    input.value = String(h);
    input.dispatchEvent(new Event('input'));
   }, hour);
  await change(0);
  await page.waitForFunction(failed => {
   const scene = neuchatel.scene,
    sky = scene.children.find(o => o.material?.uniforms?.nightB);
   return failed
    ? !sky.visible && !scene.environment && scene.children.some(o => o.visible && o.material?.uniforms?.turbidity)
    : sky.visible && sky.material.uniforms.nightB.value && !!scene.environment;
  }, recovery);
  await change(12);
  await page.waitForFunction(
   () =>
    neuchatel.scene.environment &&
    neuchatel.scene.children.some(
     o => o.visible && o.material?.uniforms?.nightB?.value === false && o.material.uniforms.blend.value === 0
    )
  );
  assert.equal(requests.length, recovery ? 6 : 3);
  assert.equal(new Set(requests).size, requests.length);
  assert.deepEqual(errors, []);
  await page.close();
 }
 // Lose the context during the initial blend. Exercise both orderings of
 // the outstanding image response and the browser's restoration event.
 for (const finishWhileLost of [true, false]) {
  const page = await browser.newPage({hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2});
  const requests = [],
   errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
   if (m.type() === 'error' || /INVALID_|does not belong/.test(m.text())) errors.push(m.text());
  });
  let resume;
  const held = new Promise(resolve => {
   resume = resolve;
  });
  await page.route('**/*_puresky_2k.*', async route => {
   const path = new URL(route.request().url()).pathname;
   requests.push(path);
   if (path.includes('belfast')) await held;
   await route.continue();
  });
  await page.goto(server.resolvedUrls.local[0] + '#lake', {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(
   () => window.neuchatel?.ready && neuchatel.layers.distant && neuchatel.renderer.info.render.calls > 0
  );
  assert.equal(requests.length, 2);
  await page.evaluate(() => {
   const {renderer} = neuchatel;
   renderer.domElement.addEventListener('webglcontextlost', () => (window.lost = true), {once: true});
   renderer.forceContextLoss();
  });
  await page.waitForFunction(() => window.lost);
  if (finishWhileLost) {
   resume();
   // The held image is the last pending Three loader item.
   await page.waitForFunction(() => performance.getEntriesByName('city-assets-loaded').length > 0);
   assert.ok(
    await page.evaluate(() => neuchatel.renderer.getContext().isContextLost() && !neuchatel.scene.environment)
   );
  }
  await page.evaluate(() => neuchatel.renderer.forceContextRestore());
  // The page then reloads at the same view, which clears window.lost.
  if (!finishWhileLost) resume();
  await page.waitForFunction(() => !window.lost && window.neuchatel?.ready);
  await page.waitForFunction(
   () =>
    neuchatel.scene.environment &&
    neuchatel.renderer.info.render.calls > 0 &&
    neuchatel.scene.children.some(
     o => o.visible && o.material?.uniforms?.blend?.value > 0 && o.material.uniforms.blend.value < 1
    ) &&
    document.querySelector('#status').textContent.includes('At rest')
  );
  assert.equal(await page.evaluate(() => neuchatel.renderer.getContext().getError()), 0);
  assert.equal(requests.length, 4, 'two skies before the reload and two after');
  assert.ok(requests.every(path => path.endsWith('.webp')));
  assert.deepEqual(errors, []);
  console.log(
   'Compact sky recovery passed, image completed ' + (finishWhileLost ? 'during loss' : 'after restoration')
  );
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
