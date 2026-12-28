import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {landing, landingWalk} from '../../src/roads/suchiezSteps.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const footway = way(131624575),
 steps = way(1594701503);
const length = ([a, b], [c, d]) => Math.hypot(c - a, d - b);
// Point at a distance along a way, and a unit vector across it.
function station({points}, d) {
 for (let i = 1; ; i++) {
  const [a, b] = points[i - 1],
   l = length(points[i - 1], points[i]),
   t = d / l;
  if (t <= 1 || i === points.length - 1) {
   const u = points[i][0] - a,
    v = points[i][1] - b;
   return {x: a + t * u, z: b + t * v, nx: -v / l, nz: u / l};
  }
  d -= l;
 }
}

test('The footway above Rue du Suchiez follows the survey down to its steps', () => {
 indexGrades(roads);
 // Distance along it and swissALTI3D height above 429 m LN02 (2021, 0.5 m grid).
 // From the bend the ground falls away under the lower edge, which its rim holds.
 for (const [d, height] of [
  [24, 99.29],
  [28, 98.61],
  [32, 97.81],
  [36, 97.0]
 ])
  for (const s of d < 30 ? [-1, 0, 1] : [-1, 0]) {
   const {x, z, nx, nz} = station(footway, d);
   const h = graded(x + s * nx, z + s * nz, 100);
   assert.ok(Math.abs(h - height) < 0.3, `${d} m along, ${s} m across: ${h}`);
  }
});

test('Its last leg is held at the head of the steps', () => {
 const {points, rim} = footway;
 assert.equal(rim.length, points.length);
 assert.deepEqual(points.at(-1), steps.points.at(-1));
 // Survey at the bend and at the head. The other values lie far below the ground.
 assert.ok(Math.abs(rim.at(-2) - 98.45) < 0.2 && Math.abs(rim.at(-1) - 96.27) < 0.1);
 assert.ok(rim.slice(0, -2).every(h => h < 90));
});

test('The steps climb from the pavement to the footway by even risers', () => {
 assert.equal(steps.flights.length, 1);
 const [segment, start, run, count, foot, rise] = steps.flights[0];
 assert.equal(segment, 1);
 // Counted from the lower end: the last tread meets the end of the footway.
 assert.ok(Math.abs(start + run * count - length(...steps.points)) < 0.02);
 assert.ok(Math.abs(foot + rise * count - (footway.rim.at(-1) + 0.1)) < 0.02);
 assert.ok(rise > 0.14 && rise < 0.19 && run > 0.25);
});

test('Neither way moves the ground under Rue du Suchiez', () => {
 const bare = roads.map(r => (r === footway ? {...r, grade: undefined} : r)),
  streets = [43967213, 1333517363, 334752469].map(way),
  sample = () =>
   streets.flatMap(street => {
    const out = [];
    for (let d = 0; d < 60; d++)
     for (const s of [-2.63, 0, 2.63]) {
      const {x, z, nx, nz} = station(street, d);
      out.push(graded(x + s * nx, z + s * nz, 90));
     }
    return out;
   });
 indexGrades(bare);
 const before = sample();
 indexGrades(roads);
 sample().forEach((h, i) => assert.ok(Math.abs(h - before[i]) < 0.01, `sample ${i}: ${before[i]} to ${h}`));
});

test('The two halves of Rue du Suchiez share one level where they meet', () => {
 const [lower, upper] = [43967213, 1333517363].map(way);
 assert.deepEqual(lower.points.at(-1), upper.points[0]);
 assert.equal(lower.rim.at(-1), upper.rim[0]);
 // swissALTI3D there, 2021.
 assert.ok(Math.abs(upper.rim[0] - 93.23) < 0.05);
});

test('They also share both edges there', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const g = {
   ...JSON.parse(readFileSync('public/data/geography.json', 'utf8')),
   roads: [43967213, 1333517363].map(way)
  };
  const [x, z] = g.roads[1].points[0],
   positions = [];
  network(g, {height: () => 60}, {positions, colors: [], edges: [], indices: []});
  // One row of each half ends there: two edges 2.63 m or a little more from the centre.
  const rows = [];
  for (let i = 0; i < positions.length; i += 3) {
   const d = Math.hypot(positions[i] - x, positions[i + 2] - z);
   if (d > 2.5 && d < 2.75) rows.push(positions.slice(i, i + 3));
  }
  for (const side of [-1, 1]) {
   const edge = rows.filter(p => Math.sign(p[2] - z) === side);
   assert.equal(edge.length, 2);
   const gap = Math.hypot(...edge[0].map((v, i) => v - edge[1][i]));
   assert.ok(gap < 0.001, `${gap} m apart`);
  }
 } finally {
  await server.close();
 }
});

test('The pavement ends west of the steps, and their landing keeps its full width', () => {
 const upper = way(1333517363),
  [, start, run] = steps.flights[0];
 // Outer edge of the steps on the street side, 0.91 m from their axis.
 const foot = station(steps, start),
  corner = [foot.x - 0.91 * foot.nx, foot.z - 0.91 * foot.nz],
  far = [foot.x + 0.91 * foot.nx, foot.z + 0.91 * foot.nz],
  near = corner[1] > far[1] ? corner : far;
 const along = upper.points[0][0] - near[0];
 assert.ok(run > 0.25 && along > landing[0][0] && along < landing[1][0], `${along}`);
 for (const d of [0, 1, 1.5, 5.8, 30]) assert.equal(landingWalk(d), 1.12);
 // Beside the steps only the kerbstone is left, 24 cm wide in its profile.
 for (const d of [1.8, 2.5, 3.3]) assert.equal(landingWalk(d), 0.25);
 assert.ok(Math.abs(landingWalk(4.55) - 0.685) < 0.001);
});
