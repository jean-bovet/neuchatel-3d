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
const {place} = await server.ssrLoadModule('/src/places/boine27-place.ts');
const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const [west, , , east, ridge, south] = buildings.find(b => b.id.startsWith('ID_F6C128E9')).bounds;
const neighbour = buildings.find(b => b.id.startsWith('ID_52233AA4')).bounds;

for (const [name, draw] of Object.entries({near: place.draw, far: place.far}))
 test(name + ' dresses only the garden side of 27, with four bays on each floor and four dormers', () => {
  const k = new Kit({});
  draw(k);
  assert.equal(place.facade, true);
  assert.equal(!!k.close, name === 'near');
  const bays = [new Set(), new Set(), new Set()];
  let triangles = 0;
  for (const kit of [k, k.close].filter(Boolean))
   for (const [finish, batch] of Object.entries(kit.batches)) {
    const geometry = batch.build();
    if (!geometry) continue;
    triangles += geometry.index.count / 3;
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
     const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
     assert.ok(x > neighbour[3] && x > west && x < east);
     assert.ok(z > -424 && z < south + 2.5 && y > 37.6 && y < ridge + 1.1);
     if (finish !== 'glass' && finish !== 'pane') continue;
     const along = (x - 59.22) * 0.969 + (z + 416.52) * 0.249;
     const bay = [-2.3, 2.78, 6.98, 11.18].findIndex(c => Math.abs(c - along) < 1.5);
     assert.notEqual(bay, -1);
     bays[y < 42 ? 0 : y < 46 ? 1 : 2].add(bay);
    }
   }
  assert.deepEqual(
   bays.map(row => row.size),
   [4, 4, 4]
  );
  assert.ok(triangles < (k.close ? 4000 : 1200));
 });

test('the address is searchable in town with a translated garden label', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'boine27');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Chemin de la Boine 27 · Garden front');
 assert.equal(viewName(view.name), 'Chemin de la Boine 27 · Façade sur jardin');
 assert.deepEqual(messages['Garden front'], ['Façade sur jardin', 'Gartenfassade', 'Facciata sul giardino']);
});
