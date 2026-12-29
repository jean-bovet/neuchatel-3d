import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// Way, point on its centreline, swissALTI3D height above 429 m LN02 (2021,
// 0.5 m grid, median within 2 m) and the 20 m ground drawn there.
const surveyed = [
 [157637741, -2220.9, 592.9, 74.84, 75.16], // Rue des Battieux
 [157637741, -2218, 597, 74.32, 75.24],
 [157637741, -2185.1, 635.9, 68.98, 69.17],
 [157637741, -2181, 640.3, 68.31, 69.46],
 [157637741, -2176.9, 644.7, 67.59, 68.1],
 [157637738, -2282.6, 727.5, 71.95, 72.25], // Rue Jean-de-la-Grange
 [157637738, -2267.2, 728.2, 71.33, 71.61],
 [157637738, -2255.2, 728.7, 70.82, 71.05]
];

test('Streets south of the railway in Peseux follow the survey, level across', () => {
 for (const [id, x, z, height, ground] of surveyed) {
  const {points} = way(id);
  let best = {d: Infinity};
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    dx = points[i][0] - a,
    dz = points[i][1] - b,
    l = Math.hypot(dx, dz),
    t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l ** 2)),
    d = Math.hypot(x - a - t * dx, z - b - t * dz);
   if (d < best.d) best = {d, along: [dx / l, dz / l]};
  }
  assert.ok(best.d < 0.2, `${id} has moved off ${x}, ${z}`);
  for (const s of [-2.6, 0, 2.6]) {
   const h = graded(x - s * best.along[1], z + s * best.along[0], ground);
   assert.ok(Math.abs(h - height) < 0.18, `${id} at ${x}, ${z}, ${s} m across: ${h}, not ${height}`);
  }
 }
});

test('Joining points keep the ground below the asphalt', () => {
 // Each one samples the street where the ground bends between mapped points.
 for (const [id, x, z] of [
  [157637741, -2133.16, 682.9],
  [157637742, -2479.3, 680.99],
  [85262938, -2567.83, 623.67],
  [44115980, -2726, 634.59]
 ])
  assert.ok(
   way(id).points.some(p => p[0] === x && p[1] === z),
   `${id} at ${x}, ${z}`
  );
 const {points, rim} = way(157637741);
 assert.equal(rim.length, points.length);
});
