import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const geography = JSON.parse(readFileSync('public/data/geography.json', 'utf8')),
 {roads} = geography;
const way = id => roads.find(r => r.id === id);
const server = await createServer({
 configFile: false,
 appType: 'custom',
 logLevel: 'error',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {sampleHeight} = await server.ssrLoadModule('/src/data/geography.ts');
const {monruz} = await server.ssrLoadModule('/src/roads/monruz.ts');
const height = (x, z) => graded(x, z, sampleHeight(geography, x, z));

// Samples every metre along part of a way: distance, place and direction across.
function* along(points, from = 0, to = Infinity) {
 let start = 0;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   dx = points[i][0] - x,
   dz = points[i][1] - z,
   l = Math.hypot(dx, dz);
  for (let s = 0; s < l; s++)
   if (start + s >= from && start + s <= to)
    yield {d: start + s, x: x + (dx * s) / l, z: z + (dz * s) / l, nx: -dz / l, nz: dx / l, i, t: s / l};
  start += l;
 }
}
const toLine = (points, x, z) =>
 Math.min(
  ...points.slice(1).map(([c, e], i) => {
   const [a, b] = points[i],
    t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
   return Math.hypot(x - a - t * (c - a), z - b - t * (e - b));
  })
 );
const falaises = way(43145602).points;
const [from, to] = [26.1, 156.1];

test('Route des Falaises lies level on the survey above the covered motorway', () => {
 indexGrades(roads);
 // Places on the mapped line with their swissALTI3D 2021 height above 429 m LN02.
 for (const [x, z, survey] of [
  [2121, -1057.3, 10.2],
  [2123.3, -1069.1, 10.3],
  [2128, -1092.6, 10.4],
  [2135.7, -1127.8, 10.5],
  [2142.1, -1150.9, 10.5],
  [2145.9, -1162.3, 10.4]
 ])
  assert.ok(Math.abs(height(x, z) - survey) < 0.15, `(${x}, ${z}): ${height(x, z)}`);
 for (const {d, x, z, nx, nz} of along(falaises, from + 2, to)) {
  const [left, right] = [4.8, -4.8].map(s => height(x + s * nx, z + s * nz));
  assert.ok(Math.abs(left - right) < 0.15, `${d.toFixed(0)} m leans by ${left - right} m`);
 }
});

test('Its grade stays 10 m from the open cutting and leaves the tunnels as they were', () => {
 // The walls of the cutting and of the portal stand 4.5 m from the axis of the lane.
 const open = way(24641564).points;
 for (const {d, x, z} of along(falaises, from, to))
  assert.ok(toLine(open, x, z) - 4.5 > 10, `${d.toFixed(0)} m: ${toLine(open, x, z)}`);
 const build = list => {
  indexGrades(list);
  const faces = [],
   mesh = monruz(geography, {height}, (...f) => faces.push(...f.slice(0, 4).flat()));
  return [Array.from(mesh.geometry.attributes.position.array), faces];
 };
 const strip = r => (r.id === 43145602 ? {...r, grade: [r.grade[1]], shelf: undefined} : r);
 const plain = build(roads.map(strip)),
  now = build(roads);
 for (const k of [0, 1]) {
  assert.ok(now[k].length > 100 && now[k].length === plain[k].length);
  assert.ok(
   now[k].every((v, i) => Math.abs(v - plain[k][i]) < 1e-6),
   'a tunnel moved'
  );
 }
 // The ceiling of the westbound bore is 4.85 m above its floor, at 5.3 m at most.
 for (const {d, x, z} of along(falaises, from, to))
  assert.ok(height(x, z) - 5.3 > 4.5, `${d.toFixed(0)} m: ${height(x, z)}`);
});

test('Both footways are held without a jump and the side road leaves without a step', () => {
 indexGrades(roads);
 for (const [id, start, end] of [
  [1543969455, 60, 206],
  [948721162, 1085, 1209]
 ]) {
  const {points, rim} = way(id);
  for (const {d, i, t, x, z} of along(points, start, end)) {
   const level = rim[i - 1] + t * (rim[i] - rim[i - 1]),
    run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
   assert.ok(rim[i - 1] && rim[i] && Math.abs(rim[i] - rim[i - 1]) / run < 0.03, `${id} at ${d.toFixed(0)} m`);
   assert.ok(level > height(x, z) - 0.1, `${id} at ${d.toFixed(0)} m is buried`);
  }
 }
 // The lane starts on the street, crosses the footway at its height and eases
 // down to the ground over the span after its last held point.
 const {points, rim} = way(420579892),
  walk = way(1543969455);
 assert.ok(falaises.map(String).includes(String(points[0])));
 assert.ok(Math.abs(rim[0] - height(...points[0])) < 0.1);
 const crossing = walk.points.findIndex(p => String(p) === String(points[2]));
 assert.ok(Math.abs(walk.rim[crossing] - rim[2]) < 0.05);
 for (let i = 1; i < rim.length; i++) {
  const run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  assert.ok(rim[i] <= rim[i - 1] && (rim[i - 1] - rim[i]) / run < 0.09, `slope at point ${i}`);
 }
 assert.ok(rim.at(-1) - height(...points[rim.length - 1]) < 0.9);
});
