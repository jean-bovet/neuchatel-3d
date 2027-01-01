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
const {place} = await server.ssrLoadModule('/src/places/sablons30-place.ts');

test('four rows on the street and east end, with doors at both Sablons address points', () => {
 const addresses = JSON.parse(readFileSync('public/data/addresses.json'))['Rue des Sablons'];
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const pair = buildings.filter(b => /^ID_(62549294|2848463E)/.test(b.id));
 assert.deepEqual(
  pair.map(b => b.bounds[4]),
  [68.9, 68.9]
 );
 assert.equal(place.facade, true);
 for (const draw of [place.draw, place.far]) {
  const k = new Kit({});
  draw(k);
  assert.equal(!!k.close, draw === place.draw);
  const geometry = k.batches.solid.build();
  const p = geometry.getAttribute('position');
  const points = Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
  for (const [x, y, z] of points) {
   assert.ok(x > 183.5 && x < 214 && z > -590.2 && z < -577.3);
   assert.ok(y > 51.3 && y < 66.4);
  }
  // Two top corners per window surround. Split at the northeast corner.
  for (const height of [55.47, 58.8, 62.15, 65.47]) {
   const row = points.filter(([, y]) => Math.abs(y - height) < 0.001);
   assert.equal(row.filter(([x]) => x < 208).length, 14);
   assert.equal(row.filter(([x]) => x > 208).length, 8);
  }
  for (const number of ['30', '32']) {
   const [, x, z] = addresses.find(([n]) => n === number);
   assert.ok(points.some(([a, y, b]) => Math.abs(y - 51.635) < 0.001 && Math.hypot(x - a, z - b) < 1.6));
  }
 }
});

test('the pair has one named town view in four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'sablons30');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Rue des Sablons 30 and 32 · Twin entrances');
 assert.equal(viewName(view.name), 'Rue des Sablons 30 et 32 · Entrées jumelles');
 assert.deepEqual(messages['Twin entrances'], ['Entrées jumelles', 'Zwillingsportale', 'Ingressi gemelli']);
});
