import {chromium} from 'playwright';
import {serve} from '../tests/browser/server.mjs';
import assert from 'node:assert/strict';

// Exercise the production render loop. Timings are for local comparisons only.
// The server takes a free port, as the browser tests do.
const server = await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of [false, true]) {
  const page = await browser.newPage(
   phone
    ? {hasTouch: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
    : {viewport: {width: 1440, height: 900}}
  );
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(server.origin + '/');
  const rest = () =>
   page.waitForFunction(
    () => window.neuchatel?.ready && document.querySelector('#status').textContent.includes('At rest')
   );
  await rest();
  await page.waitForLoadState('networkidle');
  for (const motion of ['orbit', 'zoom', 'flight']) {
   await page.evaluate(() => neuchatel.goTo('lake'));
   await page.waitForTimeout(300);
   await rest();
   const result = await page.evaluate(async motion => {
    const {camera, controls, renderer, pipeline, scene} = neuchatel;
    const materials = new Set();
    scene.traverse(o => {
     if (o.material) for (const m of [o.material].flat()) materials.add(m);
    });
    const offset = camera.position.clone().sub(controls.target);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const flight = motion === 'flight';
    const key = type => window.dispatchEvent(new KeyboardEvent(type, {code: 'KeyW'}));
    const navigation = document.querySelector('#navigation');
    if (flight) {
     navigation.value = 'fly';
     navigation.dispatchEvent(new Event('change'));
     document.querySelector('canvas').focus();
     document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyW', bubbles: true}));
    }
    const samples = [];
    let last = await frame(),
     previous = renderer.info.render.frame;
    for (let i = 1; i <= 72; i++) {
     if (!flight) {
      camera.position.copy(offset);
      if (motion === 'orbit') camera.position.applyAxisAngle(camera.up, i * 0.012);
      else camera.position.multiplyScalar(1 - i * 0.011);
      camera.position.add(controls.target);
      controls.update();
     }
     // Low quality caps navigation at 30 Hz. Count rendered frames, including
     // the time spent waiting through any skipped display refreshes.
     let now = await frame();
     while (renderer.info.render.frame === previous && now - last < 2000) now = await frame();
     if (renderer.info.render.frame === previous) throw Error('Navigation stalled');
     const {frame: number, triangles, calls} = renderer.info.render;
     if (i > 12) samples.push({ms: now - last, triangles, calls, scale: pipeline.renderScale});
     previous = number;
     last = now;
    }
    if (flight) {
     key('keyup');
     navigation.value = 'orbit';
     navigation.dispatchEvent(new Event('change'));
    }
    const mean = k => samples.reduce((sum, s) => sum + s[k], 0) / samples.length;
    const times = samples.map(s => s.ms).sort((a, b) => a - b);
    return {
     frames: samples.length,
     fps: +(1000 / mean('ms')).toFixed(1),
     p95ms: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
     triangles: Math.round(mean('triangles')),
     calls: Math.round(mean('calls')),
     scale: +mean('scale').toFixed(3),
     materials: materials.size
    };
   }, motion);
   console.log(phone ? 'phone' : 'desktop', motion, JSON.stringify(result));
   await rest();
  }
  assert.deepEqual(errors, []);
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
