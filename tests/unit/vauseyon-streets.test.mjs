import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// Way, point on its centreline, swissALTI3D height above 429 m LN02 (2021,
// 0.5 m grid, median within 2 m) and the 20 m ground there.
const surveyed = [
 [170086731, -1050.4, -75.3, 57.84, 58.89], // Rue des Parcs
 [170086731, -1090.9, -61.1, 57.97, 61.18],
 [43967213, -1777.8, 78.9, 85.93, 84.43], // Rue du Suchiez
 [43967213, -1813.5, 76.4, 89.36, 87.3],
 [43967213, -1849.1, 63.3, 92.94, 95.16],
 [36136021, -1433.6, 443.8, 44.39, 47.48], // Rue de Grise-Pierre
 [36136021, -1444.2, 449.3, 45.26, 46.3],
 [41993816, -1829.4, 94.9, 86.91, 87.94], // Rue des Draizes
 [41993816, -1819.4, 93.9, 86.47, 87.07],
 [36289641, -1218.6, -205.6, 102.26, 102.74], // Chemin des Valangines
 [40760697, -1109.4, -96.3, 70.46, 71], // Rue des Brévards
 [31799621, -2120.2, 432.7, 89.09, 90.33], // Avenue Fornachon
 [886354097, -1753.8, -211.8, 159.66, 160.09], // Chemin du Chanet
 [43923812, -1197.4, -281.7, 121.98, 122.6], // Rue Emer-de-Vattel
 [39383273, -2102.7, 475.4, 84.93, 83.41], // Rue de Beauregard
 // Beside those streets.
 [48922874, -1128.5, -80, 70.54, 68], // Service lane at Rue des Brévards
 [48922874, -1107.6, -86.7, 70.38, 68],
 [1333517361, -1855.8, 89, 88.01, 90], // Pavement at Rue des Draizes
 [1333517361, -1839.9, 87.6, 87.43, 89],
 [1333517361, -1786.6, 85.7, 85.02, 87], // Lower leg of the pavement at Rue du Suchiez
 [1333517361, -1772.6, 84.9, 84.34, 87],
 [1534269955, -1212.5, -215.2, 102.6, 104.6], // Path at Chemin des Valangines
 [462386101, -2097.9, 414.6, 97.3, 96.4] // Path at Avenue Fornachon
];

test('Streets around Vauseyon follow the survey, level across the lane', () => {
 for (const [id, x, z, height, ground] of surveyed) {
  const {points} = way(id);
  let best = Infinity,
   along = [1, 0];
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    dx = points[i][0] - a,
    dz = points[i][1] - b,
    l = Math.hypot(dx, dz);
   const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l ** 2)),
    d = Math.hypot(x - a - t * dx, z - b - t * dz);
   if (d < best) [best, along] = [d, [dx / l, dz / l]];
  }
  assert.ok(best < 0.2, `${id} has moved off ${x}, ${z}`);
  const {kind} = way(id),
   half = /way|steps/.test(kind) ? (id === 39383273 ? 1 : 0.7) : kind === 'service' ? 1.6 : 2.2;
  for (const s of [-half, 0, half]) {
   const h = graded(x - s * along[1], z + s * along[0], ground);
   assert.ok(Math.abs(h - height) < 0.25, `${id} at ${x}, ${z}, ${s} m across: ${h}`);
  }
 }
});

test('The upper leg of the pavement at Rue du Suchiez keeps its level above the lower one', () => {
 const {points, rim} = way(1333517361);
 assert.equal(rim.length, points.length);
 // Both legs lie 1.6 to 2.5 m apart: the ground follows the lower one.
 for (const [x, z, height] of [
  [-1787.61, 84.08, 87.0],
  [-1797.7, 84.01, 87.98],
  [-1810.87, 81.92, 89.15]
 ])
  assert.equal(rim[points.findIndex(p => p[0] === x && p[1] === z)], height);
});

test('Both legs of the pavement at Rue du Suchiez close where they meet', () => {
 // The upper one once stopped 0.8 to 0.9 m above the lower one, at the edge of
 // the finer ground. Its level now comes down to it, by 8% at most.
 const {points, rim} = way(1333517361),
  a = points.findIndex(p => p[0] === -1759),
  b = points.findIndex(p => p[0] === -1740.78);
 assert.ok(a > 0 && b > a);
 for (let i = a + 1; i <= b; i++) {
  const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  assert.ok(Math.abs(rim[i] - rim[i - 1]) <= 0.08 * l + 0.01, `${points[i]}: ${rim[i - 1]} to ${rim[i]}`);
 }
});

test('The link at Chemin des Valangines keeps its ramp above the path beside it', () => {
 const {points, rim, grade} = way(1154055833);
 assert.equal(grade, undefined);
 assert.deepEqual(rim, [104.7, 102.5, 102.36]);
 assert.equal(points.length, 3);
});

test('The stairs around Vauseyon climb by even risers from foot to top', () => {
 for (const [id, landings] of [
  [92149376, 5],
  [1106327392, 1]
 ]) {
  const {points, flights} = way(id),
   at = [0];
  for (let i = 1; i < points.length; i++)
   at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  assert.equal(flights.filter(f => f[3] === 1).length, landings);
  let end, top;
  for (const [k, start, run, count, foot, rise] of flights) {
   if (end !== undefined) {
    // On the first segment, no tread lies inside the landing and none is missing.
    const gap = at[k - 1] + start - end;
    if (k === 1) assert.ok(Math.abs(gap) < 0.02, `${id}: ${gap} m before segment ${k}, ${start} m`);
    const step = foot + rise - top;
    assert.ok(step > -0.02 && step < 0.18, `${id}: a step of ${step} m`);
   }
   assert.ok(rise < 0.18);
   end = at[k - 1] + start + run * count;
   top = foot + rise * count;
  }
 }
});

test('The treads of the stairs around Vauseyon stand clear of the ground', () => {
 // Tops of the first and last tread of each flight, from the survey: the
 // drawn stairs stand up to 40 cm above it, as every stair on its bedding does.
 for (const [id, tops] of [
  [272466507, [102.75, 104.85, 104.85, 110.9]],
  [92149376, [89.4, 90.25, 90.4, 92.6, 92.93, 95.2]],
  [1106327392, [87.2, 90.6]]
 ]) {
  const {points, flights} = way(id),
   drawn = [];
  for (const [k, start, run, count, foot, rise] of flights) {
   const [a, b] = points[k - 1],
    l = Math.hypot(points[k][0] - a, points[k][1] - b),
    dx = (points[k][0] - a) / l,
    dz = (points[k][1] - b) / l;
   if (count > 1) drawn.push(foot + rise, foot + rise * count);
   // The ground lies on the strip of the grade there, whatever the base.
   for (let j = 0; j < count; j++)
    for (const s of [-0.7, 0, 0.7]) {
     const d = start + run * (j + 0.5),
      h = graded(a + dx * d - dz * s, b + dz * d + dx * s, foot - 1);
     assert.ok(foot + rise * (j + 1) > h - 0.02, `${id}, segment ${k}, tread ${j}: ground ${h}`);
    }
  }
  drawn.forEach((top, i) => {
   assert.ok(top > tops[i] - 0.05 && top < tops[i] + 0.42, `${id}: ${top} at ${tops[i]}`);
  });
 }
});

test('The steps between Rue des Draizes and Rue du Suchiez follow the survey', () => {
 // The survey measures the stair, so its treads are compared, not their bedding.
 const {points, flights} = way(1106327392),
  d = Math.hypot(-1825.7 - points[0][0], 82.3 - points[0][1]),
  [, start, run, count, foot, rise] = flights[0],
  j = Math.floor((d - start) / run);
 assert.ok(j > 0 && j < count);
 assert.ok(Math.abs(foot + rise * (j + 1) - 88.54) < 0.25);
});

test('The grade of Rue des Parcs stays out of the centre and its margin', () => {
 const {points, rim, grade} = way(170086731);
 // The centre and 10 m around it reach local x = -1000. The 20 m square
 // across that line keeps its ground, and so do the first three points.
 assert.ok(grade.every(([start]) => start >= 87));
 for (let x = -1010; x <= -940; x += 0.5)
  for (let z = -130; z <= -60; z += 0.5) assert.equal(graded(x, z, 58.9), 58.9, `${x}, ${z}`);
 assert.deepEqual(points.slice(0, 3), [
  [-939.55, -112.55],
  [-947.98, -111.13],
  [-1003.4, -91.64]
 ]);
 // Any point added to its last segment, even within a centimetre of the
 // line, moves a corner of the asphalt inside the margin.
 assert.deepEqual(points.slice(3), [[-1135.73, -45.49]]);
 assert.deepEqual(rim, [57.9, 57.96, 57.86, 57.9]);
});
