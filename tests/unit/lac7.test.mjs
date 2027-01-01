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
const {place} = await server.ssrLoadModule('/src/places/lac7-place.ts');

function inspect(draw) {
 const k = new Kit({});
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
    const x = p.getX(i) - 339.12,
     z = p.getZ(i) + 183.62;
    points.push([0.884 * x - 0.469 * z, p.getY(i), 0.469 * x + 0.884 * z]);
   }
  }
 return {points, triangles, fine: !!k.close};
}

const full = inspect(place.draw),
 far = inspect(place.far);

test('both fronts stay on the square, with five dormers only over the tiled house', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const ridge = id => buildings.find(b => b.id.startsWith(id)).bounds[4];
 const seven = ridge('ID_249E0F8E'),
  nine = ridge('ID_92956509');
 for (const {points} of [full, far]) {
  for (const [x, y, z] of points) {
   assert.ok(x > -13.2 && x < 11.62 && z > -4.1 && z < 0.76);
   assert.ok(y > 5 && y < (x < 0 ? seven : nine));
  }
  for (const edge of [-12.79, 0, 11.56]) assert.ok(points.some(([x, y]) => y < 6 && Math.abs(x - edge) < 0.05));
  const peaks = points.filter(([x, y, z]) => x > 0 && y > 22 && y < 23 && Math.abs(z + 0.5) < 0.01);
  assert.equal(peaks.length, 5);
  for (let i = 0; i < 5; i++) assert.ok(peaks.some(([x]) => Math.abs(x - (1.32 + i * 2.23)) < 0.05));
 }
});

test('fronts share finishes and omit fine detail at a distance', () => {
 assert.ok(place.facade && full.fine && !far.fine);
 assert.ok(far.triangles > 0 && far.triangles < full.triangles && full.triangles < 4000);
});

test('the named view keeps the address in all languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'lac7');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Faubourg du Lac 7 and 9');
 assert.deepEqual(messages[view.name], ['Faubourg du Lac 7 et 9', 'Faubourg du Lac 7 und 9', 'Faubourg du Lac 7 e 9']);
});
