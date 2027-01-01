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
const {place} = await server.ssrLoadModule('/src/places/cristal-place.ts');

test('Au Cristal follows the terminal wall and steps back above the terrace', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [west, , north, east, roof, south] = buildings.find(b => b.id.startsWith('ID_3B501364')).bounds;
 assert.equal(place.facade, true);
 for (const draw of [place.draw, place.far]) {
  const kit = new Kit({});
  draw(kit);
  assert.equal(!!kit.close, draw === place.draw);
  const points = [];
  let triangles = 0;
  for (const batch of Object.values(kit.batches)) {
   const geometry = batch.build();
   if (!geometry) continue;
   triangles += geometry.index.count / 3;
   const p = geometry.getAttribute('position');
   for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
     y = p.getY(i),
     z = p.getZ(i);
    assert.ok(x > west - 0.5 && x < east + 0.5 && z > north - 0.5 && z < south + 0.6);
    assert.ok(y > 4.8 && y < roof + 1.4);
    const depth = (x - 229.98) * 0.773 - (z + 98.52) * 0.635;
    if (y > 30.3) assert.ok(depth > 0.3);
    points.push([y, depth]);
   }
  }
  assert.ok(triangles > 0 && triangles < 2500);
  for (const floor of [12.37, 15.95, 19.53, 23.11])
   assert.ok(points.some(([y, depth]) => Math.abs(y - floor) < 0.12 && depth < -1.4));
  assert.ok(points.some(([y]) => y < 5.2));
 }
 const sign = place.signs(new Kit({}), {value: 0});
 assert.ok(sign.position.y >= roof && sign.position.y < roof + 0.1);
 assert.equal(sign.levels.at(-1).object.children.length, 0);
});

test('Au Cristal is searchable by official address in all four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'cristal');
 const addresses = JSON.parse(readFileSync('public/data/addresses.json'));
 assert.deepEqual(
  addresses['Faubourg du Lac'].find(([number]) => number === '2'),
  ['2', 238, -103]
 );
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Faubourg du Lac 2 · Au Cristal');
 assert.equal(viewName(view.name), view.name);
 assert.deepEqual(messages['Au Cristal'], ['Au Cristal', 'Au Cristal', 'Au Cristal']);
});
