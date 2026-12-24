// After npm run build, isolate the road and terrain layers. Sample the
// rendered bars, including places where a second surface may cover them.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';

const source = readFileSync('src/roads/crossingData.ts', 'utf8');
const rows = JSON.parse(
 source
  .slice(source.indexOf('=') + 1)
  .replace(/;\s*$/, '')
  .replace(/,(\s*\])/g, '$1')
);
assert.ok(rows.length > 300);
assert.equal(new Set(rows.map(([x, z]) => x + ',' + z)).size, rows.length);
const server = await preview({build: {outDir: process.argv[2] ?? 'dist'}, preview: {host: '127.0.0.1', port: 0}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 const page = await browser.newPage({viewport: {width: 960, height: 640}});
 await page.goto(server.resolvedUrls.local[0]);
 await page.waitForFunction(() => window.neuchatel?.ready);
 await page.locator('#time').evaluate(input => {
  input.value = '16';
  input.dispatchEvent(new Event('input'));
 });
 const result = await page.evaluate(points => {
  const {camera, scene, layers, renderer} = window.neuchatel;
  for (const o of scene.children) if (!o.isLight && o !== layers.roads && o !== layers.terrain) o.visible = false;
  scene.background = null;
  scene.fog = null;
  const c = camera.clone(),
   w = 120;
  renderer.setPixelRatio(1);
  renderer.setSize(w, w, false);
  c.rotation.set(-Math.PI / 2, 0, 0);
  c.projectionMatrix.makeOrthographic(-6, 6, 6, -6, 0.1, 2000, renderer.coordinateSystem, c.reversedDepth);
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const gl = renderer.getContext(),
   pixels = new Uint8Array(w * w * 4);
  function coverage([x, z, u, v]) {
   c.position.set(x, 1100, z);
   c.updateMatrixWorld();
   layers.roads.updatePavements(c.position.clone().setY(100));
   renderer.render(scene, c);
   gl.readPixels(0, 0, w, w, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
   const radius = Math.hypot(u, v);
   let n = 0,
    total = 0;
   for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
     const a = (i - 59.5) / 10,
      b = (59.5 - j) / 10;
     if (Math.abs(a * u + b * v) > 1.4 * radius || Math.abs(b * u - a * v) > radius * radius) continue;
     const k = (j * w + i) * 4,
      r = pixels[k],
      g = pixels[k + 1],
      blue = pixels[k + 2];
     total++;
     if (g - blue > 28 && r - blue > 42 && g > r * 0.66) n++;
    }
   return {x, z, fraction: n / total};
  }
  const deck = layers.roads.getObjectByName('vauseyon paving asphalt');
  deck.visible = false;
  const streets = points.map(coverage);
  // Keep the same camera and light, isolating just the motorway deck.
  deck.visible = true;
  scene.add(deck);
  layers.roads.visible = false;
  layers.terrain.visible = false;
  const motorway = points.filter(([x, z]) => Math.hypot(x + 1565, z - 136) < 20).map(coverage);
  return {streets, motorway, error: gl.getError()};
 }, rows);
 assert.equal(result.error, 0);
 assert.ok(result.motorway.length >= 4);
 assert.deepEqual(
  result.motorway.filter(r => r.fraction > 0.01),
  [],
  'Zebra paint leaked onto the motorway'
 );
 // The ideal yellow fraction is about 54%. Allow for kerbs and shadows.
 const weak = result.streets.filter(r => r.fraction < 0.32);
 assert.deepEqual(weak, [], JSON.stringify(weak.slice(0, 10)));
 console.log(result.streets.length, 'crossings visible. Vauseyon motorway clear.');
} finally {
 await browser.close();
 await server.close();
}
