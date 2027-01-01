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
const {place} = await server.ssrLoadModule('/src/places/regional1-place.ts');

test('both versions place three balconies along Régional and a dormer on Évole', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [west, , north, east, ridge, south] = buildings.find(b => b.id.startsWith('ID_2DBC9924')).bounds;
 assert.ok(place.facade);
 for (const draw of [place.draw, place.far]) {
  const k = new Kit({});
  draw(k);
  assert.equal(!!k.close, draw === place.draw);
  const points = [];
  let triangles = 0;
  for (const batch of Object.values(k.batches)) {
   const mesh = batch.build();
   if (!mesh) continue;
   triangles += mesh.index.count / 3;
   const p = mesh.attributes.position;
   for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
     y = p.getY(i),
     z = p.getZ(i);
    assert.ok(x > west && x < east && z > north && z < south && y > 5 && y < ridge);
    points.push([x, y, z]);
   }
  }
  assert.ok(triangles > 0 && triangles < 2000);
  assert.ok(points.some(([, y, z]) => y > 26 && z < 52));
  // Project slab corners into the surveyed wall frame, from the uphill bend.
  const outer = points.filter(
   ([x, , z]) => (10.77 * (z - 55.69) - 9.85 * (x + 492.15)) / Math.hypot(10.77, 9.85) > 1.45
  );
  for (const level of [12.07, 16.05, 20.03]) {
   assert.ok(outer.some(([, y]) => Math.abs(y - level) < 0.09));
  }
  assert.ok(outer.every(([, y]) => Math.abs(y - 14.45) > 0.1));
 }
});

test('the address and translated view label are searchable', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'regional1');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(viewName(view.name), 'Rue du Régional 1 · Volets bleus');
 assert.deepEqual(messages['Blue shutters'], ['Volets bleus', 'Blaue Fensterläden', 'Persiane blu']);
});
