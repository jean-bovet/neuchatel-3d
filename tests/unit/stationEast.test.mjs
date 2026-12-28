import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, hasGrade, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads, terrain} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));

// Point, unit vector across, swissALTI3D height above 429 m LN02 (2021, median
// near the line) and the ground of the 20 m grid there.
const check = (rows, reach = 1) => {
 indexGrades(roads);
 for (const [[x, z], [nx, nz], height, before] of rows) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(reach) - at(-reach)) < 0.3, `${x}, ${z} leans from ${at(-reach)} to ${at(reach)}`);
 }
};

test('Chemin de Belleroche keeps its surveyed level inside the Gibraltar insert', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  (await load('ground/streetGrades')).indexGrades(roads);
  const {groundCuts} = await load('ground/groundCuts');
  const cut = groundCuts({roads, terrain}).find(c => c.minX === 1070 && c.minZ === -1090 && c.columns === 33);
  for (const [x, z, height, before] of [
   [1143.8, -897.3, 28.34, 30.8],
   [1153.2, -900.6, 29.58, 31.55],
   [1162.6, -904, 30.94, 31.89],
   [1176.5, -909.7, 33.08, 32.75],
   [1190.8, -914.2, 34.98, 34.78],
   [1203.2, -939.3, 42.57, 47.26],
   [1193.5, -937.2, 43.64, 46.82],
   [1183.7, -935.1, 43.97, 46.21]
  ])
   assert.ok(Math.abs(cut.grade(x, z, before) - height) < 0.15, `${x}, ${z}: ${cut.grade(x, z, before)}`);
  // Rue de Gibraltar keeps the shape of the insert.
  assert.ok(Math.abs(cut.grade(1115, -913, 40) - 30.2) < 0.01);
  // The upper landing falls towards the lane on the ledge.
  for (const [z, height] of [
   [-935, 45.26],
   [-945, 45.71],
   [-950, 45.5],
   [-955, 45.31]
  ])
   assert.ok(Math.abs(cut.grade(1125, z, 40) - height) < 0.1, `${z}: ${cut.grade(1125, z, 40)}`);
  // The garden above it is flat, and the stairs beside it climb the bank.
  for (const [x, z, height] of [
   [1135, -960, 48.8],
   [1140, -960, 48.8],
   [1145, -960, 48.74],
   [1150, -955, 48.76],
   [1165, -935, 43.95],
   [1160, -945, 46.86]
  ])
   assert.ok(Math.abs(cut.grade(x, z, 47) - height) < 0.25, `${x}, ${z}: ${cut.grade(x, z, 47)}`);
  // The lane on the ledge and the building beside it keep their ground.
  assert.ok(cut.grade(1130, -965, 47) < 37);
  assert.equal(cut.grade(1150, -975, 47), 47);
 } finally {
  await server.close();
 }
});

test('Rue de la Pierre-à-Mazel is flat between its two footways', () => {
 check(
  [
   [[1127.5, -569.4], [-0.41, 0.91], 4.45, 4.52],
   [[1136.6, -573.6], [-0.41, 0.91], 4.46, 5.08],
   [[1191.3, -598.3], [-0.41, 0.91], 4.48, 5.3],
   [[1200.4, -602.5], [-0.41, 0.91], 4.48, 4.9]
  ],
  8.5
 );
 // The lane to the stadium leaves it on the level.
 check([[[1212.2, -596.3], [0.92, -0.39], 4.46, 5.04]]);
});

test('Espace Tilo-Frey has no dip where its paths meet', () => {
 check([
  [[1041.3, -348.3], [0.53, -0.85], 3.75, 3.01],
  [[1038.8, -349.9], [0.55, -0.84], 3.77, 3.18],
  [[1041.6, -339.7], [0.38, 0.93], 3.82, 3.17]
 ]);
});

test('the paving of Espace de l’Europe stays level along the buildings', () => {
 check([
  [[1048.5, -880.5], [0.71, -0.7], 49.87, 47.05],
  [[1044.1, -908.1], [0.43, -0.9], 49.79, 48.95],
  // The footway at the foot of the steps beside it.
  [[1074.7, -876], [0.78, -0.62], 42.49, 41.64]
 ]);
});

test('the steps beside Espace de l’Europe climb in one flight on their bed', () => {
 const {points, flights} = roads.find(r => r.id === 36336285),
  [[x, z], [u, v]] = [points[0], points[1]],
  [[, start, run, count, foot, rise]] = flights;
 indexGrades(roads);
 const length = Math.hypot(x - u, z - v);
 for (let j = 0; j < count; j++) {
  // From the lower end. The paving lies 18 cm above the ground.
  const t = (start + run * (j + 0.5)) / length,
   bed = graded(u + t * (x - u), v + t * (z - v), 45) + 0.18,
   tread = foot + rise * (j + 1);
  assert.ok(tread > bed - 0.02 && tread < bed + 0.3, `${j}: ${tread} over ${bed}`);
 }
});

test('these levels leave the squares beside the centre alone', () => {
 indexGrades(roads);
 // Refining a square redraws all of it, and the one that starts at x = 1010
 // reaches the 10 m margin of the centre.
 for (const z of [-920, -900, -880, -360, -340]) assert.ok(!hasGrade(1020, z), `${z}`);
});

test('the way from Belleroche to Bel-Air is held at its surveyed level', () => {
 const way = id => roads.find(r => r.id === id),
  [garden, up, down, steps] = [386334773, 386334772, 386334776, 386334778].map(way);
 for (const r of [garden, up, down]) assert.equal(r.rim.length, r.points.length, `${r.id}`);
 // They meet at one place, and at the wall of the garden.
 assert.deepEqual(garden.points[0], up.points[0]);
 assert.deepEqual(garden.points[0], steps.points.at(-1));
 assert.ok(Math.abs(garden.rim[0] - up.rim[0]) < 0.11);
 assert.deepEqual(garden.points.at(-1), down.points[0]);
 assert.ok(Math.abs(garden.rim.at(-1) - down.rim[0]) < 0.05);
 // One flight, 18 cm above the bed as the paving is.
 const [[, start, run, count, foot, rise]] = up.flights,
  length = Math.hypot(up.points[1][0] - up.points[0][0], up.points[1][1] - up.points[0][1]);
 for (let j = 0; j < count; j++) {
  const bed = up.rim[0] + ((start + run * (j + 0.5)) / length) * (up.rim[1] - up.rim[0]) + 0.18,
   tread = foot + rise * (j + 1);
  assert.ok(tread > bed && tread < bed + 0.2, `${j}: ${tread} over ${bed}`);
 }
});

test('the lane above Rue de la Pierre-à-Mazel sags as the survey does', () => {
 const {points, rim} = roads.find(r => r.id === 43860911);
 assert.equal(rim.length, points.length);
 const at = d => {
  for (let i = 1; ; i++) {
   const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
   if (d <= l) return rim[i - 1] + (d / l) * (rim[i] - rim[i - 1]);
   d -= l;
  }
 };
 for (const [d, height] of [
  [8, 8.18],
  [16, 7.33],
  [24, 6.7],
  [32, 6.12],
  [40, 5.6],
  [48, 5.2],
  [56, 4.78]
 ])
  assert.ok(Math.abs(at(d) - height) < 0.12, `${d} m: ${at(d)}`);
});
