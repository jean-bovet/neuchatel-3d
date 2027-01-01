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
const {place} = await server.ssrLoadModule('/src/places/hopital4-place.ts');

function measure(draw) {
 const k = new Kit({});
 draw(k);
 const points = [];
 const panes = [];
 let triangles = 0;
 for (const [name, batch] of Object.entries(k.batches)) {
  const geometry = batch.build();
  if (!geometry) continue;
  triangles += geometry.index.count / 3;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
   const vertex = [p.getX(i), p.getY(i), p.getZ(i)];
   points.push(vertex);
   if (name === 'glass' || name === 'pane') panes.push(vertex);
  }
 }
 return {points, panes, triangles, close: k.close};
}

const full = measure(place.draw),
 far = measure(place.far);

test('both versions follow the two street walls and stop at no. 8', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const bounds = ['ID_97F2F73B', 'ID_F70CF01C'].map(id => buildings.find(b => b.id.startsWith(id)).bounds);
 for (const {points, panes} of [full, far]) {
  for (const [x, y, z] of points) {
   assert.ok(x > 211.4 && x < 253 && y >= 6);
   assert.ok(
    bounds.some(
     ([west, , north, east, ridge, south]) => x > west - 0.5 && x < east && y < ridge && z > north - 0.5 && z < south
    )
   );
  }
  // Four corners per pane, three rows at no. 4 and four including the mansard at no. 6.
  assert.equal(panes.filter(([x, y]) => x < 236.5 && y > 10.5).length, 9 * 3 * 4);
  assert.equal(panes.filter(([x, y]) => x > 236.5 && y > 10.5).length, 5 * 4 * 4);
  // Nine glazed arch crowns, including the entrance fanlight, and three ground-floor sashes.
  assert.equal(panes.filter(([x, y]) => x < 236.5 && Math.abs(y - 10.44) < 0.01).length, 9);
  assert.equal(panes.filter(([x, y]) => x > 236.5 && y < 10.5).length, 3 * 4);
  assert.equal(panes.filter(([, y]) => y > 22).length, 5 * 4);
  for (const level of [10.69, 14.49])
   assert.ok(
    points.some(([x, y, z]) => Math.abs(y - level) < 0.15 && x > 238 && z < -187.74 - (x - 236.57) * 0.495 - 1.5)
   );
 }
});

test('the ironwork and window trim drop out at distance', () => {
 assert.equal(place.facade, true);
 assert.ok(full.close);
 assert.equal(far.close, undefined);
 assert.ok(far.triangles > 0 && far.triangles <= full.triangles && full.triangles < 2500);
});

test('the paired addresses appear in all four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'hopital4');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Faubourg de l’Hôpital 4 and 6');
 const names = ['et', 'und', 'e'].map(word => 'Faubourg de l’Hôpital 4 ' + word + ' 6');
 assert.equal(viewName(view.name), names[0]);
 assert.deepEqual(messages[view.name], names);
});
