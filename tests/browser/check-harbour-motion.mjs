// Probe meaningful camera changes independently of the scripted P1 route.
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';
import {resolve} from 'node:path';

const server = await preview({
 build: {outDir: resolve(process.argv[2] ?? 'dist')},
 preview: {host: '127.0.0.1', port: 5397, strictPort: true}
});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const failures = [];
// A probe build accepts all three pauses. A normal pilot always uses 150 ms.
const pauses = process.argv[3] === 'screen' ? [0, 150, 250] : [150];
try {
 for (const phone of [false, true])
  for (const pause of pauses) {
   const page = await browser.newPage({
    locale: 'en-US',
    hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1,
    viewport: phone ? {width: 375, height: 812} : {width: 1440, height: 900}
   });
   let requests = 0;
   page.on('request', r => {
    if (/harbour-.*pack/.test(r.url())) requests++;
   });
   await page.goto('http://127.0.0.1:5397/?portPause=' + pause + '#gare');
   await page.waitForFunction(
    () =>
     window.neuchatel?.ready &&
     neuchatel.layers.distant &&
     document.querySelector('#status').textContent.includes('At rest')
   );
   assert.equal(requests, 0, 'Gare');
   await page.evaluate(() => document.querySelector('#tour').click());
   await page.waitForTimeout(900);
   await page.evaluate(() => neuchatel.goTo('', {position: [452, 112, 123], target: [405, 0, -30]}));
   await page.waitForTimeout(1850);
   await page.evaluate(() => neuchatel.goTo('panorama'));
   await page.waitForTimeout(2700);
   assert.equal(requests, 0, 'Tour or reversed flight');
   const result = await page.evaluate(async () => {
    const {camera, controls, pipeline, renderer, scene} = neuchatel;
    const render = pipeline.render;
    let stopped, draw, rest;
    pipeline.render = function (moving, ...rest) {
     const start = performance.now();
     const value = render.call(this, moving, ...rest);
     if (stopped && !moving) {
      rest ??= start;
      const list = renderer.renderLists.get(scene, 0).opaque;
      if (['harbour solid', 'harbour fittings solid'].every(n => list.some(e => e.object.name === n)))
       draw ??= performance.now();
     }
     return value;
    };
    const delay = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i <= 30; i++) {
     camera.position.set(452 + Math.abs(15 - i) * 5, 112, 123);
     controls.target.set(405, 0, -30);
     controls.update();
     if (i === 30) stopped = performance.now();
     await delay(30);
    }
    const early = performance.getEntriesByName('harbour-attached').length;
    while (!draw && performance.now() - stopped < 5000) await delay(40);
    return {
     early,
     fromStop: draw ? draw - stopped : null,
     fromRest: draw ? draw - rest : null,
     attached: performance.getEntriesByName('harbour-attached').map(e => e.startTime - stopped)
    };
   });
   console.log({phone, pause, requests, ...result});
   if (result.fromStop === null || result.early || requests !== 1) failures.push({phone, pause, requests, ...result});
   await page.close();
  }
 assert.deepEqual(failures, []);
} finally {
 await browser.close();
 await server.close();
}
