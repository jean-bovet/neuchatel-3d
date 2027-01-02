import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place} = await server.ssrLoadModule('/src/places/hochberg19-place.ts');

function measure(draw) {
 const k = new Kit({});
 draw(k);
 const points = [];
 let triangles = 0;
 for (const batch of Object.values(k.batches)) {
  const geometry = batch.build();
  if (!geometry) continue;
  triangles += geometry.index.count / 3;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push([p.getX(i), p.getY(i), p.getZ(i)]);
 }
 return {points, triangles, close: k.close};
}

const full = measure(place.draw),
 far = measure(place.far);

test('three west bays in four rows and three dormers stay on the surveyed end', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [west, base, north, east, ridge, south] = buildings.find(b => b.id.startsWith('ID_8EA86092')).bounds;
 assert.equal(place.facade, true);
 for (const {points} of [full, far]) {
  for (const [x, y, z] of points) {
   assert.ok(x > west - 0.5 && x < east && z > north && z < south + 0.5);
   assert.ok(y > base && y < ridge);
   assert.ok(Math.abs((x + 420.37) * 0.892 - (z + 48.88) * 0.452) < 1.8);
  }
  // Glass edges of every window and dormer, measured along the wall.
  for (const [y, half, side] of [
   [30.9, 0.875, 0.55],
   [33.75, 0.875, 0.55],
   [37.15, 1, 0.58],
   [40.25, 1, 0.58],
   [43.33, 0.73, 0.58]
  ]) {
   const edges = points.filter(([, h]) => Math.abs(h - y - half) < 0.01);
   for (const offset of [-3.4, 0, 3.4])
    for (const s of [-1, 1])
     assert.ok(
      edges.some(([x, , z]) => Math.abs((x + 417.415) * 0.452 + (z + 43.055) * 0.892 - offset - s * side) < 0.02),
      `opening at ${y}, ${offset}`
     );
  }
 }
});

test('trim stays near and the distant phone keeps the openings', () => {
 assert.ok(full.close);
 assert.equal(far.close, undefined);
 assert.ok(far.triangles > 0 && far.triangles <= full.triangles && full.triangles < 1100);
});

test('the official address leads the view name in four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'hochberg19');
 const street = 'Rue Jehanne-de-Hochberg';
 const addresses = JSON.parse(readFileSync('public/data/addresses.json'));
 assert.deepEqual(
  addresses[street].find(([n]) => n === '19'),
  ['19', -415, -54]
 );
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'castle');
 assert.equal(view.name, street + ' 19 · West façade');
 assert.equal(viewName(view.name), street + ' 19 · Façade ouest');
 assert.deepEqual(messages['West façade'], ['Façade ouest', 'Westfassade', 'Facciata ovest']);
});
