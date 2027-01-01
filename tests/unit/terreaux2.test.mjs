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
const {place} = await server.ssrLoadModule('/src/places/terreaux2-place.ts');

function measure(draw) {
 const k = new Kit({});
 draw(k);
 const points = [];
 let triangles = 0;
 for (const [finish, batch] of Object.entries(k.batches)) {
  const geometry = batch.build();
  if (!geometry) continue;
  assert.ok(['solid', 'pane', 'glass'].includes(finish));
  triangles += geometry.index.count / 3;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push([p.getX(i), p.getY(i), p.getZ(i), finish]);
 }
 return {points, triangles, close: k.close};
}

const full = measure(place.draw),
 far = measure(place.far);

test('the street front stops at the Collège and two bays past the surveyed bend', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [west, , , , ridge] = buildings.find(b => b.id.startsWith('ID_2CFCB142')).bounds;
 for (const {points} of [full, far]) {
  for (const [x, y, z] of points) {
   const along = (x - 169.93) * 0.4254 + (z + 210.87) * 0.9051;
   assert.ok(along > -0.01 && along < 25.3);
   assert.ok(x >= west - 0.1 && x < 180.4 && y >= 8 && y < ridge);
  }
  const heads = points.filter(([, , , finish]) => finish !== 'solid');
  for (const [height, count] of [
   [16.04, 7],
   [19.49, 7],
   [13.64, 2],
   [16.66, 2],
   [19.69, 2]
  ])
   assert.equal(heads.filter(([, y]) => Math.abs(y - height) < 0.01).length, count);
  const key = points.some(([x, y, z]) => Math.abs(y - 13.535) < 0.01 && Math.hypot(x - 178, z + 195) < 1.5);
  assert.ok(key, 'keystone near the address');
 }
});

test('the distant phone front retains the shared finishes without the fine work', () => {
 assert.equal(place.facade, true);
 assert.ok(full.close);
 assert.equal(far.close, undefined);
 assert.ok(far.triangles > 0 && far.triangles === full.triangles && full.triangles < 1600);
});

test('the translated view carries the official street and house number', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'terreaux2');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages, viewName} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Rue des Terreaux 2 · Stone portal');
 assert.equal(viewName(view.name), 'Rue des Terreaux 2 · Portail en pierre');
 assert.deepEqual(messages['Stone portal'], ['Portail en pierre', 'Steinportal', 'Portale in pietra']);
});
