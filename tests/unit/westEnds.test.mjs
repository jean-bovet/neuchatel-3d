import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
// The ground ends at x = -2990. Way, half width with its kerb.
const streets = [
 [321473132, 4.92],
 [39438443, 3.75],
 [35474156, 3.75],
 [51870994, 3.75],
 [114189353, 2.1]
];
// The westernmost corner of a square end at p, seen from its neighbour q.
const corner = (p, q, half) => p[0] - (half * Math.abs(p[1] - q[1])) / Math.hypot(p[0] - q[0], p[1] - q[1]);
const level = (x, want, what) => assert.ok(Math.abs(x - want) < 0.02, `${what}: ${x}`);

test('Five western streets and a footway end with their full width 10 cm inside the ground', () => {
 for (const [id, half] of [...streets, [1492239575, 1]]) {
  assert.equal(roads.filter(r => r.id === id).length, 1);
  const {points} = way(id),
   run = points[0][0] < points.at(-1)[0] ? points : [...points].reverse();
  level(corner(run[0], run[1], half), -2989.9, String(id));
  assert.ok(run.slice(1).every(([x]) => x > run[0][0]));
 }
});

test('The surveyed heights of Rue du Stand and Chemin de Trembley keep their places', () => {
 // Where the first height stood when both ways still started beyond the edge.
 for (const [id, x, z, height] of [
  [51870994, -2964.38, -8.78, 1588],
  [114189353, -2964.41, -244.39, 2099]
 ]) {
  const {points, grade} = way(id);
  let left = grade[0][0],
   i = 1,
   leg = 0;
  while (left > (leg = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))) {
   left -= leg;
   i++;
  }
  const at = [0, 1].map(k => points[i - 1][k] + (left / leg) * (points[i][k] - points[i - 1][k]));
  assert.ok(Math.hypot(at[0] - x, at[1] - z) < 0.02, `${id}: ${at}`);
  assert.equal(grade[0][1], height);
 }
});

test('The footway that leaves the model three times keeps its route and has a full row before each edge', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {roadOffsets} = await server.ssrLoadModule('/src/roads/rail.ts');
  const {points} = way(1133443979),
   offsets = roadOffsets(points, 1);
  const west = i => points[i][0] - Math.abs(offsets[i][0]);
  const crossings = points.map((_, i) => i).filter(i => i && points[i - 1][0] < -2990 !== points[i][0] < -2990);
  assert.equal(crossings.length, 3);
  for (const i of crossings) level(west(points[i][0] < -2990 ? i - 1 : i), -2989.9, `row ${i}`);
  // The next row at the last crossing lies wholly off the ground, within one 2 m step.
  const last = crossings.at(-1);
  assert.ok(points[last][0] + Math.abs(offsets[last][0]) < -2990 && points[last - 1][0] - points[last][0] < 2);
  // Walkers follow the way beyond the edge, back to where the loop closes.
  assert.ok(points.slice(0, -1).some(p => String(p) === String(points.at(-1))));
 } finally {
  await server.close();
 }
});

test('No asphalt of the five streets reaches past the ground', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const positions = [];
  network(
   {roads: streets.map(([id]) => way(id))},
   {height: x => (x < -2990 ? -100 : 0)},
   {positions, colors: [], edges: [], indices: []}
  );
  assert.ok(positions.length);
  for (let i = 0; i < positions.length; i += 3)
   assert.ok(positions[i] > -2989.91 && positions[i + 1] > 0, `${positions.slice(i, i + 3)}`);
 } finally {
  await server.close();
 }
});
