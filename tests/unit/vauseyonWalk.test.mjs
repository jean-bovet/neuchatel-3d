import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {vauseyonHollow} from '../../src/ground/vauseyonHollow.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);
const walk = way(40760702).points;
const lane = way(32148379).points;

// The point d metres along a line, s metres to its side.
function at(points, d, s) {
 let i = 1,
  l = 0;
 for (; i < points.length; i++) {
  l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  if (d < l) break;
  d -= l;
 }
 const [a, b] = points[i - 1],
  dx = (points[i][0] - a) / l,
  dz = (points[i][1] - b) / l;
 return [a + d * dx - s * dz, b + d * dz + s * dx];
}

// Metres along the line, then the swissALTI3D height above 429 m LN02 (2021, 0.5 m
// grid). The 20 m grid lies up to 7 m lower, which the grade must replace.
const check = (points, half, heights) => {
 for (const [d, height] of heights)
  for (const s of [-half, 0, half]) {
   const level = graded(...at(points, d, s), height - 7);
   assert.ok(Math.abs(level - height) < 0.35, `${d} m, ${s} m across: ${level}`);
  }
};

test('The footway at Vauseyon keeps to its bench in the bank and round the hollow', () => {
 check(walk, 0.95, [
  [2, 51.62],
  [10, 51.53],
  [20, 51.22],
  [30, 50.93],
  [40, 50.95],
  [50, 50.56],
  [60, 49.93],
  [68, 49.19],
  [76, 48.0],
  [82, 47.28],
  [88, 46.49],
  [94, 46.15],
  [101, 45.87],
  [106, 45.94]
 ]);
});

test('The lane at Vauseyon lies level in the yard', () => {
 check(lane, 1.6, [
  [1, 45.92],
  [6, 45.98],
  [12, 45.87],
  [20, 45.65],
  [30, 45.52],
  [38, 45.5]
 ]);
});

test('The lane ends in the yard, where the footway meets it, and does not cross the hollow', () => {
 assert.deepEqual(lane[0], walk.at(-1));
 // The survey falls 7 m here, with no deck above it.
 for (const points of [lane, walk])
  for (let d = 0; d < 105; d++) {
   const [x, z] = at(points, d, 0);
   assert.ok(Math.hypot(x + 1283, z - 92) > 8, `${x}, ${z}`);
  }
});

const ledge = way(1267465533).points;
const climb = way(1267465534);
// The ground of the hollow, where the 20 m grid stands at 42 m.
const hollow = (x, z) => vauseyonHollow.shape(x, z, graded(x, z, 42));

test('The gorge walk at Vauseyon runs on its ledge, and the steps climb from it to the footway', () => {
 assert.deepEqual(ledge[0], way(155021727).points.at(-1));
 assert.deepEqual(ledge.at(-1), climb.points[0]);
 assert.deepEqual(climb.points.at(-1), [-1293.2, 88.9]);
 assert.ok(walk.some(p => String(p) === String(climb.points.at(-1))));
 // Metres along the walk, then the laser height of swissSURFACE3D above 429 m LN02.
 for (const [d, height] of [
  [1, 38.1],
  [5, 38.2],
  [11, 38.3],
  [15, 38.1],
  [20, 37.7]
 ])
  for (const s of [-0.5, 0, 0.5]) {
   const level = hollow(...at(ledge, d, s));
   assert.ok(Math.abs(level - height) < 0.35, `${d} m, ${s} m across: ${level}`);
  }
 // Walkers take their level from the map alone. It must match the ledge they are drawn on.
 for (let d = 0; d < 25; d++) {
  const [x, z] = at(ledge, d, 0);
  assert.ok(Math.abs(graded(x, z, 42) - hollow(x, z)) < 0.25, `${d} m: ${graded(x, z, 42)}, ${hollow(x, z)}`);
 }
 // Up the steps, one metre to each side.
 for (const [d, height] of [
  [6, 38.8],
  [9, 41.0],
  [11, 42.7],
  [13, 44.8],
  [14.5, 46.0]
 ])
  for (const s of [-1, 0, 1]) {
   const level = hollow(...at(climb.points, d, s));
   assert.ok(Math.abs(level - height) < 0.6, `${d} m up, ${s} m across: ${level}`);
  }
});

test('The flights at Vauseyon stand on the steps', () => {
 for (const [k, start, run, count, foot, rise] of climb.flights) {
  const [a, b] = [climb.points[k - 1], climb.points[k]],
   length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert.ok(start + run * count <= length + 0.01);
  // The upper face of the first and last tread, over the bed and no more than a riser higher.
  for (const j of [0, count - 1]) {
   const t = (start + run * (j + 0.5)) / length,
    bed = climb.rim[k - 1] + t * (climb.rim[k] - climb.rim[k - 1]),
    top = foot + rise * (j + 1);
   assert.ok(top - bed > 0.18 && top - bed < 0.6, `${k}, ${j}: ${top - bed}`);
  }
 }
});

test('The ground of the hollow leaves the footway round it alone and meets the grid', () => {
 for (let d = 72; d < 105; d += 0.5)
  for (const s of [-1, 0, 1]) {
   const [x, z] = at(walk, d, s),
    level = graded(x, z, 42);
   // Within 2 m of the top of the steps both share one landing.
   const near = Math.hypot(x + 1293.2, z - 88.9) < 5;
   assert.ok(Math.abs(hollow(x, z) - level) < (near ? 0.4 : 0.01), `${d} m, ${s} m across`);
  }
 const {minX, minZ, width, depth, shape} = vauseyonHollow;
 for (let d = 0; d <= width; d++)
  for (const [x, z] of [
   [minX + d, minZ],
   [minX + d, minZ + depth],
   [minX, minZ + d],
   [minX + width, minZ + d]
  ])
   assert.equal(shape(x, z, 42), 42);
});

test('The path below the steps at Vauseyon keeps to its shelf', () => {
 const path = way(967635170).points;
 for (const [d, height] of [
  [11, 47.8],
  [12.5, 47.9],
  [14, 47.6],
  [18, 46.9],
  [21, 47.4]
 ]) {
  const level = graded(...at(path, d, 0), 44);
  assert.ok(Math.abs(level - height) < 0.6, `${d} m: ${level}`);
 }
});

test('The grades at Vauseyon leave the parking aisle and the service lane beside it alone', () => {
 const ids = [1267465526, 74003747];
 const levels = () => ids.map(id => way(id).points.map(([x, z]) => graded(x, z, 40)));
 const now = levels();
 indexGrades(roads.filter(r => ![40760702, 32148379, 1267465538, 967635170, 1267465533].includes(r.id)));
 assert.deepEqual(now, levels());
});
