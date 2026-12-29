import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

test('Chemin Gabriel and its yard stop just inside the edge of the ground', () => {
 assert.equal(roads.filter(r => r.id === 35474168).length, 1);
 // Way, half width with pavement, and edge. Beyond x = -2990 a road would lie far below the regional ground.
 // The yard stops where its own ground is level: that ground meets the edge over its first column, 0.36 m wide.
 for (const [id, half, edge] of [
  [51870993, 3.75, 2989.9],
  [35474168, 2, 2989.62]
 ]) {
  const [[x, z], [u, v]] = way(id).points;
  const corner = x - (half * Math.abs(v - z)) / Math.hypot(u - x, v - z);
  assert.ok(Math.abs(corner + edge) < 0.02, `${id}: ${corner}`);
 }
 assert.equal(way(35474168).width, 4);
});

test('Their grades stay inside the model', () => {
 // A level strip and its bank that cross x = -2990 would land in the wrong square.
 for (const id of [51870993, 35474168]) {
  const {points, grade, shelf} = way(id);
  const [[x, z], [u, v]] = points;
  const west = x + (grade[0][0] * (u - x)) / Math.hypot(u - x, v - z);
  assert.ok(west - (shelf?.[0] ?? 5.6) - 3.5 >= -2990, String(id));
 }
});

test('The ground follows the survey under the yard and the street above it', () => {
 indexGrades(roads);
 // Point, swissALTI3D height (2021) in metres above 429 m LN02, and the 20 m ground there.
 for (const [x, z, height, before] of [
  [-2983.39, 53.48, 148.71, 149.2],
  [-2973.87, 56.53, 147.71, 148.7],
  [-2963.96, 57.48, 146.98, 148.4],
  [-2954.01, 56.58, 146.57, 148.0],
  [-2944.08, 55.42, 146.27, 147.5],
  [-2975, 26.88, 153.29, 154.5]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.2, `${x}, ${z}: ${graded(x, z, before)}`);
});

test('The yard keeps its surveyed level up to the edge of the model', async () => {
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
  const outer = {height: (x, z) => outerHeight(g, x, z, true)},
   ground = new CameraGround();
  for (const cut of groundCuts(g))
   if (cut.minX < -2970 && cut.minZ < 70 && cut.minZ + cut.depth > 30) ground.add(cut, cutPositions(cut, outer));
  // Both edges and the middle, 0.5, 3 and 5.9 m from the end, on swissALTI3D 2021 (2 m).
  for (const [x, z, height] of [
   [-2987.95, 50.01, 149.27],
   [-2988.53, 51.82, 149.29],
   [-2989.12, 53.63, 149.08],
   [-2985.57, 50.78, 149.01],
   [-2986.15, 52.59, 149.04],
   [-2986.74, 54.4, 148.93],
   [-2982.81, 51.67, 148.71],
   [-2983.39, 53.48, 148.71],
   [-2983.98, 55.29, 148.6]
  ])
   assert.ok(Math.abs(ground.height(x, z) - height) < 0.15, `${x} ${z}: ${ground.height(x, z)}`);
  // The regional ground starts at x = -2990 and the street above lies north of z = 50. Neither moves.
  for (let z = 50; z <= 70; z += 2.5) assert.ok(Math.abs(ground.height(-2990, z) - outer.height(-2990, z)) < 0.05);
  for (let x = -2990; x <= -2970; x += 2.5) assert.ok(Math.abs(ground.height(x, 50) - outer.height(x, 50)) < 0.05);
 } finally {
  await server.close();
 }
});
