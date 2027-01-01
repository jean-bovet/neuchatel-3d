import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

// The cost of the historical city at Place Pury. Requests are gated: moving
// the slider fetches nothing. Frame times depend on the machine and are
// printed for a before and after comparison on the same one. Touch emulation
// stands for the phone renderer, never for the speed of a real phone.
// HISTORY_DIST serves another build, such as a saved baseline.
const devices = {
 desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1},
 phone: {hasTouch: true, isMobile: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
};
// East, up, south of the camera and its target. Near fills the view with the
// pavilion and the first waiting room. Far takes in the square and old town.
const views = {
 near: '86,17,58,45,7,38',
 far: '210,95,230,20,8,-20'
};
const sequence = [1901, 1902, 1911, 1912, 1946, 1912, 1902, 1901, 1850, 1776, 1970, 1912];
const outDir = process.env.HISTORY_DIST;
const server = await serve(outDir ? {build: {outDir}} : {});
const {origin} = server;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const [device, options] of Object.entries(devices)) {
  const page = await browser.newPage(options);
  const errors = [],
   requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => requests.push(r.url()));
  await page.emulateMedia({reducedMotion: 'reduce'});
  const still = async () => {
   const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
   for (let quiet = 0; quiet < 2; ) {
    await page.waitForLoadState('networkidle');
    const before = await frame();
    await page.waitForTimeout(400);
    quiet = (await frame()) === before ? quiet + 1 : 0;
   }
  };
  for (const [view, pose] of Object.entries(views)) {
   await page.goto('about:blank');
   await page.goto(origin + '/#year/1912/v1/' + pose + ',46,14,2026-06-21,clear');
   await page.waitForSelector('#startup', {state: 'detached'});
   await page.waitForFunction(
    () => document.body.classList.contains('in-past') && document.querySelector('#year').value === '1912'
   );
   await still();
   const year = page.locator('#year');
   // A shared link shows the year without opening the timeline.
   if (await year.isHidden()) {
    await page.click('#history-toggle');
    const intro = page.locator('#history-intro[open] button');
    await Promise.race([year.waitFor(), intro.waitFor()]);
    if (await intro.isVisible()) await intro.click();
    await year.waitFor();
    await still();
   }
   const seek = async value => {
    await year.evaluate((input, v) => {
     input.value = String(v);
     input.dispatchEvent(new Event('input', {bubbles: true}));
     input.dispatchEvent(new Event('change', {bubbles: true}));
    }, value);
    await page.waitForFunction(v => document.querySelector('#year').value === String(v), value);
   };
   // Draw whole frames one after another and wait for the graphics chip each
   // time, so the display's refresh rate does not hide the cost.
   const measure = () =>
    page.evaluate(() => {
     const {renderer, pipeline} = neuchatel;
     const gl = renderer.getContext(),
      pixel = new Uint8Array(4),
      times = [];
     for (let i = 0; i < 260; i++) {
      const start = performance.now();
      pipeline.render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (i >= 40) times.push(performance.now() - start);
     }
     times.sort((a, b) => a - b);
     const {calls, triangles} = renderer.info.render;
     return {
      median: times[times.length >> 1],
      slow: times[Math.floor(times.length * 0.95)],
      calls,
      triangles,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs.length
     };
    });
   const before = requests.length;
   const rows = [];
   for (const value of sequence) {
    await seek(value);
    await still();
    if ([1901, 1902, 1912, 1946].includes(value) && !rows.some(([y]) => y === value))
     rows.push([value, await measure()]);
   }
   // Only the phone layout keeps the evidence switch in a menu.
   if (await page.locator('#history-more').isVisible()) await page.locator('#history-more').click();
   await page.locator('#evidence').click();
   await still();
   rows.push(['1912 evidence', await measure()]);
   await page.locator('#evidence').click();
   await still();
   assert.deepEqual(requests.slice(before), [], 'Moving the slider requested files');
   for (const [label, m] of rows)
    console.log(
     [
      device,
      view,
      label,
      'median ' + m.median.toFixed(2) + ' ms',
      'slow ' + m.slow.toFixed(2) + ' ms',
      m.calls + ' calls',
      m.triangles + ' triangles',
      m.textures + ' textures',
      m.programs + ' programs'
     ].join(' · ')
    );
  }
  assert.deepEqual(errors, []);
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
