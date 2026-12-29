import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const [{Pavements}, {centreKerbs}] = await Promise.all([
 server.ssrLoadModule('/src/roads/pavements.ts'),
 server.ssrLoadModule('/src/roads/centreKerbs.ts')
]).finally(() => server.close());

test('asphalt stops at complete runs and leaves junction returns, walls and steps alone', () => {
 const p = new Pavements();
 for (const [xs, width, rise] of [
  [[500, 520], 1.12, 0.12],
  [[500, 505], 1.12, 0.12],
  [[500, 330, 510], 1.12, 0.12],
  [[500, 520], 0.26, 0.34],
  [[500, 520], 1.12, 0.51],
  [[970, 1040], 1.12, 0.12]
 ]) {
  let d = 0;
  xs.forEach((x, i) => {
   if (i) d += Math.abs(x - xs[i - 1]);
   p.add(x, 5, -200, d, 0, width, rise, -0.16);
  });
  p.breakPath();
 }
 const g = p.mesh().geometry;
 assert.equal(g.instanceCount, 7);
 for (const key of ['startPoint', 'endPoint']) {
  const a = g.getAttribute(key);
  for (let i = 0; i < a.count; i++) assert.equal(a.getW(i) < 0, i === 0);
 }
});

test('Sablons and Gare keep their kerb geometry and only the mapped sides receive asphalt', () => {
 const p = new Pavements();
 for (const [x, z, u, v, width] of [
  [151, -568, 172, -579, 1.42],
  [340, -587, 334, -565, -1.42],
  [470, -641, 491, -633, 1.12],
  [470, -641, 491, -633, -1.12],
  [320, -527, 300, -525, 1.12],
  [151, -568, 172, -555, 1.42]
 ]) {
  p.add(x, 40, z, 0, 0, width, 0.12, -0.16);
  p.add(u, 41, v, 22, 0, width, 0.12, -0.16);
  p.breakPath();
 }
 const g = p.mesh().geometry;
 assert.equal(g.instanceCount, 6);
 for (const end of ['start', 'end']) {
  const point = g.getAttribute(end + 'Point'),
   shape = g.getAttribute(end + 'Shape');
  for (let i = 0; i < 6; i++) {
   assert.equal(point.getW(i) < -1023, i < 3);
   assert.equal(shape.getZ(i), 120);
   assert.equal(shape.getW(i), -160);
  }
 }
});

test('Hôpital drops to 18 mm at both driveway lips and Breguet keeps its original section', () => {
 const paths = [];
 centreKerbs(
  {
   breakPath: () => paths.push([]),
   add: (...point) => paths.at(-1).push(point)
  },
  {height: () => 0}
 );
 const drive = paths.filter(p => p.length && p[0][1] === 0.32 && p[0][5] < 0);
 assert.equal(drive.length, 2);
 assert.equal(drive[0].at(-1)[6], 0.018);
 assert.equal(drive[1][0][6], 0.018);
 assert.ok(drive.flat().some(p => p[6] > 0.11));
 const breguet = paths.filter(p => p.some(q => q[0] > 1010));
 assert.equal(breguet.length, 2);
 assert.ok(breguet.flat().every(p => p[3] >= 0));
});
