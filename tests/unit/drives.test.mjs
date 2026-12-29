import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

// Points on two drives and swissALTI3D 2021 (© swisstopo) there, in metres above 429 m LN02.
const caille = [
 [-1425.1, 377.5, 55.77],
 [-1416.1, 373.0, 55.48],
 [-1407.1, 369.0, 55.19],
 [-1397.2, 368.8, 54.77],
 [-1384.3, 375.7, 52.98],
 [-1381.0, 379.4, 52.15],
 [-1377.4, 382.9, 51.38],
 [-1373.9, 386.5, 50.59]
];
const fahys = [
 [1064.5, -1051.1, 52.29],
 [1068.8, -1053.6, 52.3],
 [1073.1, -1056.1, 52.27],
 [1077.4, -1058.7, 52.29],
 [1081.7, -1061.2, 52.33],
 [1085.0, -1063.1, 52.38]
];

test('The drives below Chemin de la Caille and behind Rue des Fahys lie on the survey, clear of the ground', async () => {
 const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 // The ground builder also prepares photographs and a mask, which nothing here reads.
 const blank = () =>
  new Proxy(() => {}, {get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank()), apply: blank});
 globalThis.document = {createElement: blank, createElementNS: blank};
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {CameraGround} = await load('ground/cameraGround');
  const {createTerrain, createRoads} = await load('ground/terrain');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const ground = new CameraGround();
  createTerrain(g, ground, {forests: [], vineyards: []}, () => {});
  const {
   attributes: {position},
   index: {array: index}
  } = createRoads(g, ground).geometry;
  const p = position.array,
   near = [];
  for (let i = 0; i < index.length; i += 3) {
   const t = [index[i], index[i + 1], index[i + 2]].map(v => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
   const [x, , z] = t[0];
   if ((x > -1460 && x < -1330 && z > 340 && z < 440) || (x > 1020 && x < 1120 && z > -1100 && z < -1000)) near.push(t);
  }
  // The highest road surface at a point.
  const road = (x, z) => {
   let top = -Infinity;
   for (const [a, b, c] of near) {
    const area = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / area,
     v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / area;
    if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) top = Math.max(top, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
   }
   return top;
  };
  // They were up to 3.8 and 4.3 m too high, and leaned by up to 28 and 45%.
  for (const line of [caille, fahys])
   for (const [i, [x, z, height]] of line.entries()) {
    const over = road(x, z) - height;
    assert.ok(over > -0.1 && over < 0.3, `${x}, ${z}: ${over.toFixed(2)} m over the survey`);
    // Across the drive, 1.4 m to either side.
    const [u, v] = line[i + 1] ?? line[i - 1],
     l = Math.hypot(u - x, v - z);
    const edges = [-1.4, 1.4].map(s => road(x - (s * (v - z)) / l, z + (s * (u - x)) / l));
    assert.ok(
     Math.abs(edges[0] - edges[1]) < 0.12,
     `${x}, ${z}: leans by ${Math.abs(edges[0] - edges[1]).toFixed(2)} m`
    );
   }
  // Ground used to cover the first drive by up to 38 cm at 5 to 8 m and 13 cm at 60 to 62 m.
  const {points} = g.roads.find(r => r.id === 36769861);
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [dx, dz] = [points[i][0] - x, points[i][1] - z],
    l = Math.hypot(dx, dz);
   for (let d = 0.25; d < l; d += 0.5)
    for (const s of [-1.4, -0.7, 0, 0.7, 1.4]) {
     const at = [x + (d * dx - s * dz) / l, z + (d * dz + s * dx) / l],
      clear = road(...at) - ground.height(...at);
     assert.ok(clear > -0.02, `${at.map(q => q.toFixed(1))}: covered by ${(-100 * clear).toFixed(0)} cm`);
    }
  }
  // Chemin des Liserons, above the bank behind Rue des Fahys, keeps its ground.
  for (const [x, z, height] of [
   [1073, -1088, 65.22],
   [1076, -1082, 62.29]
  ])
   assert.ok(Math.abs(ground.height(x, z) - height) < 0.02, `${x}, ${z}: ${ground.height(x, z)}`);
 } finally {
  delete globalThis.document;
  await server.close();
 }
});
