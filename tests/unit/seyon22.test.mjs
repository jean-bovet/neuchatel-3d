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
const {place} = await server.ssrLoadModule('/src/places/seyon22-place.ts');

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
test('both versions dress the surveyed corner below the ridge', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [west, , north, east, ridge, south] = buildings.find(b => b.id.startsWith('ID_2EE1EFB1')).bounds;
 for (const {points} of [full, far]) {
  for (const [x, y, z] of points) {
   assert.ok(x > west - 0.5 && x < east + 0.5 && z > north && z < south + 0.5);
   assert.ok(y >= 6.99 && y < ridge);
  }
  for (const [x, z] of [
   [-2.39, -230.05],
   [1.75, -219.53],
   [2.93, -218.97],
   [11.06, -222.62]
  ])
   assert.ok(points.some(([a, y, b]) => y < 8 && Math.hypot(a - x, b - z) < 0.25));
  assert.equal(points.filter(([, y]) => y > 22).length, 5, 'four pediments and one on the return');
 }
});

test('fine detail drops out on distant phones', () => {
 assert.ok(full.close);
 assert.equal(far.close, undefined);
 assert.ok(far.triangles > 0 && far.triangles <= full.triangles && full.triangles < 2500);
});

test('the bakery is searchable in four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'seyon22');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'old');
 assert.equal(view.name, 'Rue du Seyon 22 · Bakery');
 assert.equal(viewName(view.name), 'Rue du Seyon 22 · Boulangerie');
 assert.deepEqual(messages.Bakery, ['Boulangerie', 'Bäckerei', 'Panetteria']);
});
