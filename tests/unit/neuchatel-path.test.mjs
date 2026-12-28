import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

test('The path below Route de Neuchâtel keeps its bench beside the bank of the road', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const ground = new CameraGround();
  for (const cut of groundCuts(g)) {
   if (cut.minX > -1840 || cut.minX + cut.width < -1900 || cut.minZ > -1600 || cut.minZ + cut.depth < -1690) continue;
   ground.add(cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)}));
  }
  // Metres along the path, and swissALTI3D there (2021, 0.5 m grid).
  const [a, b] = g.roads.find(r => r.id === 967342300).points;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
   u = (b[0] - a[0]) / length,
   v = (b[1] - a[1]) / length;
  for (const [d, survey] of [
   [0, 278.89],
   [8, 279.87],
   [16, 280.71],
   [20, 281.12],
   [24, 281.59],
   [28, 282.02]
  ]) {
   const x = a[0] + d * u,
    z = a[1] + d * v;
   assert.ok(Math.abs(ground.height(x, z) - survey) < 0.25, `${d} m: ${ground.height(x, z)}`);
   // Both edges of the paving. The bank used to tilt them by up to 114%.
   const tilt = Math.abs(ground.height(x - 0.68 * v, z + 0.68 * u) - ground.height(x + 0.68 * v, z - 0.68 * u)) / 1.36;
   assert.ok(tilt < 0.2, `${d} m: ${tilt}`);
  }
  // The ground still carries the west edge of the asphalt, 3.5 m from the
  // centre. A larger drop would draw a retaining wall along it.
  const road = g.roads.find(r => r.id === 375524289);
  const [p, q] = [road.points[2], road.points[4]];
  const run = Math.hypot(q[0] - p[0], q[1] - p[1]);
  for (let d = 0; d <= run; d++) {
   const nx = -(q[1] - p[1]) / run,
    nz = (q[0] - p[0]) / run;
   const x = p[0] + ((q[0] - p[0]) * d) / run,
    z = p[1] + ((q[1] - p[1]) * d) / run;
   const drop = ground.height(x, z) - ground.height(x - 3.5 * nx, z - 3.5 * nz);
   assert.ok(drop < 0.2, `Road edge at ${d} m: ${drop}`);
  }
 } finally {
  await server.close();
 }
});
