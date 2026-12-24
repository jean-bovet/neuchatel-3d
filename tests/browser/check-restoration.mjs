// Run after npm run build with a WebGL 2 browser and WEBGL_lose_context.
// Geometry and photos keep no page copy once uploaded, so a restored
// graphics context reloads the page at the same view.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 4297, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of [true, false]) {
  const viewport = phone ? {width: 375, height: 812} : {width: 1440, height: 900};
  const page = await browser.newPage({locale: 'en-US', viewport, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
   if (message.type() === 'error' || /INVALID_|does not belong|no image data/.test(message.text()))
    errors.push(message.text());
  });
  const ready = () =>
   page.waitForFunction(() => window.neuchatel?.ready && neuchatel.layers.distant && neuchatel.scene.environment);
  const rest = () => page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
  async function check(stage) {
   const {calls, error} = await page.evaluate(() => {
    const {renderer} = neuchatel;
    return {calls: renderer.info.render.calls, error: renderer.getContext().getError()};
   });
   assert.equal(error, 0, stage + ' WebGL error ' + error);
   assert.deepEqual(errors, [], stage);
   assert.ok(calls > 0, stage + ' drew no frames');
  }
  await page.goto('http://127.0.0.1:4297/#gare');
  await ready();
  await rest();
  await check('Gare');
  // Visit another set of patches after static vertex arrays were released.
  const tiers = () =>
   page.evaluate(() =>
    neuchatel.layers.vegetation.children
     .filter(o => o.name === 'Deciduous trees' || o.name === 'Conifers')
     .map(o => o.geometry.index.count)
   );
  const gare = await tiers();
  assert.ok(gare.includes(240) && gare.includes(24), 'Near and distant crowns at rest');
  await page.evaluate(() => neuchatel.goTo('harbour'));
  await page.waitForFunction(
   previous =>
    neuchatel.layers.vegetation.children
     .filter(o => o.name === 'Deciduous trees' || o.name === 'Conifers')
     .some((o, i) => o.geometry.index.count !== previous[i]),
   gare
  );
  await rest();
  await page.evaluate(() => neuchatel.goTo('gare'));
  await rest();
  assert.deepEqual(await tiers(), gare, 'Same crown detail after returning to Gare');
  await check('Crowns');
  const before = await page.evaluate(() => neuchatel.camera.position.toArray());
  const reloaded = page.waitForEvent('load');
  await page.evaluate(() => {
   const {renderer} = neuchatel;
   renderer.domElement.addEventListener(
    'webglcontextlost',
    () => {
     setTimeout(() => renderer.forceContextRestore(), 250);
    },
    {once: true}
   );
   renderer.forceContextLoss();
  });
  await reloaded;
  await ready();
  await rest();
  await check('Reload after loss');
  assert.match(new URL(page.url()).hash, /^#v1\//, 'Share link kept the view');
  const after = await page.evaluate(() => neuchatel.camera.position.toArray());
  assert.ok(Math.hypot(...after.map((v, i) => v - before[i])) < 1, 'Same view after reload');
  // Quality changes resize the lake reflection and retire its old framebuffer.
  await page.locator('#quality').selectOption('high', {force: true});
  await rest();
  await check('Reflection resize');
  await page.locator('#quality').selectOption(phone ? 'low' : 'balanced', {force: true});
  await rest();
  await check('Default quality');
  // Leaving Gare evicts local details on touch devices.
  for (const id of ['harbour', 'serrieres', 'gare']) {
   await page.evaluate(id => neuchatel.goTo(id), id);
   await rest();
   await check(id);
  }
  await page.close();
  console.log(phone ? 'Touch restoration passed' : 'Desktop restoration passed');
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
