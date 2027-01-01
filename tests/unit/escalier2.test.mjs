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
const {place} = await server.ssrLoadModule('/src/places/escalier2-place.ts');

function measure(k) {
 const points = [];
 let triangles = 0;
 for (const batch of Object.values(k.batches)) {
  const g = batch.build();
  if (!g) continue;
  triangles += g.index.count / 3;
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
   const x = p.getX(i) + 75.86,
    z = p.getZ(i) + 153.32;
   points.push([0.8314 * x + 0.5557 * z, p.getY(i), 0.8314 * z - 0.5557 * x]);
  }
 }
 return {points, triangles};
}

test('one seven-bay front with the landing and downhill doors at different levels', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const [, base, , , ridge] = buildings.find(b => b.id.startsWith('ID_5957E98D')).bounds;
 assert.equal(place.facade, true);
 for (const draw of [place.draw, place.far]) {
  const k = new Kit({});
  draw(k);
  const {points, triangles} = measure(k);
  for (const [u, y, depth] of points) {
   assert.ok(u >= -0.02 && u < 20.53 && depth > (y > 29 ? -1.98 : -0.02) && depth < 1.61);
   assert.ok(y >= base && y < ridge);
  }
  for (const [x, y] of [
   [7.29, 21.47],
   [17.89, 17.77]
  ])
   assert.ok(points.some(([u, v]) => Math.abs(u - x - 0.77) < 0.01 && Math.abs(v - y) < 0.01));
  // Six windows with paired shutters, plus the arched balcony bay.
  const shutters = points.filter(([, y, z]) => Math.abs(y - 25.57) < 0.01 && z > 0.44);
  assert.equal(new Set(shutters.map(([u]) => u.toFixed(2))).size, 24);
  assert.ok(points.some(([u, y]) => Math.abs(u - 7.29) < 0.01 && Math.abs(y - 28.16) < 0.01));
  assert.ok(triangles < 1100);
  if (draw === place.far) assert.equal(k.close, undefined);
  else {
   const trim = measure(k.close);
   assert.ok(trim.triangles < 1500);
   const caps = trim.points.filter(([, y]) => Math.abs(y - 30.985) < 0.01);
   assert.equal(new Set(caps.map(([u]) => u.toFixed(2))).size, 10);
  }
 }
});

test('the searchable castle view keeps the address in all four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(v => v.id === 'escalier2');
 globalThis.document = {documentElement: {lang: 'fr'}};
 const {messages} = await server.ssrLoadModule('/src/app/locale.ts');
 delete globalThis.document;
 assert.equal(view.area, 'castle');
 const names = [view.name, ...messages[view.name]];
 assert.equal(new Set(names).size, 4);
 for (const name of names) assert.ok(name.startsWith('Escalier du Château 2 · '));
});
