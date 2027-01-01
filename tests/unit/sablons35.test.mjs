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
const {place} = await server.ssrLoadModule('/src/places/sablons35-place.ts');

// Distance along the street front from its west end, height, distance out.
function inspect(draw) {
 const k = new Kit({});
 k.height = () => 51;
 draw(k);
 let triangles = 0;
 const points = [];
 for (const kit of [k, k.close].filter(Boolean))
  for (const batch of Object.values(kit.batches)) {
   const geometry = batch.build();
   if (!geometry) continue;
   triangles += geometry.index.count / 3;
   const p = geometry.getAttribute('position');
   for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - 189.3,
     z = p.getZ(i) + 603.28;
    points.push([0.8922 * x - 0.4516 * z, p.getY(i), 0.4516 * x + 0.8922 * z]);
   }
  }
 return {points, triangles, fine: !!k.close};
}
const full = inspect(place.draw),
 far = inspect(place.far);

test('the dressing stays on the surveyed shell of numbers 35 to 39', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const top = buildings.find(b => b.id.startsWith('ID_728B0A9C')).bounds[4];
 for (const {points} of [full, far]) {
  for (const [u, y, v] of points) {
   assert.ok(u > -0.5 && u < 73.6 && v > -24.2 && v < 4.9, `${u} ${v}`);
   assert.ok(y > 48 && y < top + 1.3, `${y}`);
  }
  // Six glazed bays end in a terrace rail above the surveyed wing roof.
  const rail = points.filter(([, y, v]) => Math.abs(y - 69.46) < 0.01 && v > 1);
  for (const u of [5.55, 25.1, 34.5, 38.5, 49.45, 68.7]) assert.ok(rail.some(([x]) => Math.abs(x - u) < 0.4));
 }
});

test('fronts share finishes and omit fine detail at a distance', () => {
 assert.ok(place.facade && full.fine && !far.fine);
 assert.ok(far.triangles > 0 && far.triangles < 8000 && full.triangles < 23000);
});

test('the named view is in the town area', () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'sablons35');
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Rue des Sablons 35');
});
