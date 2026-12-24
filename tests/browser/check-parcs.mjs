// After npm run build, optionally pass an external directory for inspection.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';
import stages from '../../src/stages.json' with {type: 'json'};

const gallery = process.argv[2];
if (gallery) mkdirSync(gallery, {recursive: true});
const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const lang of ['en', 'fr', 'de', 'it']) {
  const phone = lang !== 'en';
  const page = await browser.newPage({
   locale: lang,
   hasTouch: phone,
   viewport: phone ? {width: 320, height: 690} : {width: 1280, height: 800}
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
   if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('#startup', {state: 'detached'});
  const shot = async id => {
   if (gallery) await page.screenshot({path: gallery + '/' + lang + '-' + id + '.png'});
  };
  for (const id of ['parcs', 'lesparcs', 'valangines']) {
   await page.click('#browse-places');
   await page.fill('#destinations input', id);
   const row = page.locator('[data-place="' + id + '"]');
   await row.waitFor();
   assert.ok(
    await row.evaluate(b => [b, ...b.querySelectorAll('span,small')].every(e => e.scrollWidth <= e.clientWidth + 1))
   );
   await shot('search-' + id);
   await row.click();
   assert.equal(new URL(page.url()).hash, '#' + id);
   if (lang === 'de' || lang === 'it') continue;
   const {eye} = stages.find(view => view.id === id);
   // CameraGround rounds the last metre above the pedestrian floor.
   await page.waitForFunction(
    eye =>
     neuchatel.camera.position
      .toArray()
      .every((c, i) => (i === 1 ? c >= eye[i] - 0.01 && c < eye[i] + 0.35 : Math.abs(c - eye[i]) < 0.01)),
    eye
   );
   if (phone)
    await page.waitForFunction(
     id =>
      !!neuchatel.scene.getObjectByName('valangines') === (id === 'valangines') &&
      !!neuchatel.scene.getObjectByName('Parcs clock') === (id !== 'valangines'),
     id
    );
   await page.waitForTimeout(550);
   const state = await page.evaluate(() => {
    const {scene, camera} = neuchatel;
    const clock = scene.getObjectByName('Parcs clock');
    return {
     eye: camera.position.toArray(),
     clock: clock?.position.clone().project(camera).toArray(),
     temple: !!scene.getObjectByName('valangines'),
     far: scene.getObjectByName('parcs distant')?.visible
    };
   });
   console.log(lang, id, state);
   for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({colorScheme});
    await shot(id + '-' + colorScheme);
   }
   if (id === 'parcs') assert.ok(state.clock?.every(c => Math.abs(c) < 1));
   if (gallery && !phone && id === 'parcs') {
    for (const [name, position, target] of [
     ['upper', [-455, 77.3, -384], [-456, 77, -370]],
     ['east', [-379.12, 61.4, -344], [-390, 68, -366]],
     ['west', [-461, 70.5, -340], [-430, 71, -344]]
    ]) {
     await page.evaluate(
      ({position, target}) => {
       const {camera, controls} = neuchatel;
       camera.position.set(...position);
       controls.target.set(...target);
       controls.update();
       window.dispatchEvent(new Event('resize'));
      },
      {position, target}
     );
     await page.waitForTimeout(650);
     await shot(name);
    }
   }
   if (phone) {
    assert.equal(state.far, id === 'valangines');
    assert.equal(state.temple, id === 'valangines');
   }
  }
  assert.deepEqual(errors, []);
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
