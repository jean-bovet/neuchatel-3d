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
const {place} = await server.ssrLoadModule('/src/places/chateau7-place.ts');

function inspect(kit) {
 let triangles = 0;
 const points = [];
 for (const batch of Object.values(kit.batches)) {
  const geometry = batch.build();
  if (!geometry) continue;
  triangles += geometry.index.count / 3;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push([p.getX(i), p.getY(i), p.getZ(i)]);
 }
 return {triangles, points};
}

const kit = new Kit({});
place.draw(kit);
const phone = new Kit({});
place.far(phone);
const main = inspect(kit),
 close = inspect(kit.close),
 far = inspect(phone);

test('both versions follow the surveyed street edge with six upper windows at 7 and four at 9', () => {
 for (const {points} of [main, far]) {
  for (const [x, y, z] of points) {
   const gap = -z - 124.983 - 0.6 * (x + 46.572);
   assert.ok(gap > -0.16 && gap < 0.4 && y >= 13.5 && y < 25.6);
  }
  for (const [x, rows] of [
   [-43.3, [19, 21.9, 24.36]],
   [-45.4, [19, 21.9, 24.36]],
   [-47.8, [19.32, 22.26]],
   [-50, [19.32, 22.26]]
  ]) {
   for (const y of rows) assert.ok(points.some(([a, b]) => Math.abs(a - x) < 0.8 && b > y + 0.5 && b < y + 1.1));
  }
 }
});

test('roof lights and joinery stay near-only', () => {
 assert.ok(close.points.some(([x, y]) => x < -47 && y > 25));
 assert.ok(far.triangles < main.triangles * 0.7);
 assert.ok(main.triangles + close.triangles < 1500);
 assert.equal(phone.close, undefined);
 assert.equal(phone.batches.pane.vertexCount, 0);
});

test('the old town view looks at the shared corner and has four labels', () => {
 const stage = JSON.parse(readFileSync('src/stages.json')).find(s => s.id === 'chateau7');
 assert.equal(stage.area, 'old');
 assert.ok(Math.hypot(stage.target[0] + 46.572, stage.target[2] + 124.983) < 0.2);
 assert.equal(stage.name, 'Rue du Château 7 and 9');
 const labels = readFileSync('src/app/locale.ts', 'utf8');
 for (const word of ['et', 'und', 'e']) assert.ok(labels.includes('Rue du Château 7 ' + word + ' 9'));
});
