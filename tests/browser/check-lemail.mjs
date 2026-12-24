// Run after npm run build. Exercise the lightweight phone view with plain data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';
import stages from '../../src/stages.json' with {type: 'json'};

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 const page = await browser.newPage({locale: 'fr', hasTouch: true, viewport: {width: 320, height: 690}});
 const errors = [],
  paths = new Set();
 page.on('pageerror', e => errors.push(e.message));
 page.on('response', r => {
  if (r.status() >= 400) errors.push(r.url());
  paths.add(new URL(r.url()).pathname);
 });
 await page.addInitScript(() => Object.defineProperty(window, 'DecompressionStream', {value: undefined}));
 await page.goto(server.resolvedUrls.local[0] + '#lemail');
 await page.waitForSelector('#startup', {state: 'detached', timeout: 90000});
 for (const id of ['lemail', 'lemailentree', 'parcs', 'lemail']) {
  if (new URL(page.url()).hash !== '#' + id) {
   await page.click('#browse-places');
   await page.fill('#destinations input', id === 'parcs' ? id : 'Le Mail');
   const row = page.locator('[data-place="' + id + '"]');
   await row.waitFor();
   assert.ok(
    await row.evaluate(b => [b, ...b.querySelectorAll('span,small')].every(e => e.scrollWidth <= e.clientWidth + 1))
   );
   await row.click();
  }
  const {eye} = stages.find(s => s.id === id);
  await page.waitForFunction(
   eye => Math.abs(neuchatel.camera.position.x - eye[0]) < 0.1 && Math.abs(neuchatel.camera.position.z - eye[2]) < 0.1,
   eye
  );
  await page.waitForFunction(near => {
   const {scene} = neuchatel;
   return !!scene.getObjectByName('lemail') === near && scene.getObjectByName('lemail distant')?.visible === !near;
  }, id !== 'parcs');
  assert.equal(new URL(page.url()).hash, '#' + id);
  console.log(id, 'phone detail transition passed');
  if (id === 'lemailentree' && process.argv[2]) {
   await page.waitForTimeout(1500);
   await page.evaluate(() => {
    const {camera, controls} = neuchatel;
    camera.position.set(1734, 69, -1140);
    controls.target.set(1724, 70, -1153);
    controls.update();
    window.dispatchEvent(new Event('resize'));
   });
   await page.waitForFunction(() => Math.abs(neuchatel.camera.position.x - 1734) < 0.2);
   await page.waitForTimeout(1200);
   await page.screenshot({path: process.argv[2] + '/west-yard.png'});
  }
 }
 assert.ok(paths.has('/data/buildings.bin'));
 assert.deepEqual(errors, []);
} finally {
 await browser.close();
 await server.close();
}
