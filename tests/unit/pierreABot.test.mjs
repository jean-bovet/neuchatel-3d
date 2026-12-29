import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);
const {points, grade, shelf} = way(1318465892);

test('Route Pierre-à-Bot stays level past the car park, where it rose in a hump', () => {
 // Point on the line, then the swissALTI3D height above 429 m LN02 (2021, 0.5 m grid,
 // median within a metre). The ground here is wrong by 1.5 m, which the grade must replace.
 for (const [x, z, height] of [
  [-1416.6, -968.89, 228.18],
  [-1426.1, -965.75, 228.19],
  [-1439.39, -961.36, 228.26],
  [-1453.62, -956.61, 228.15],
  [-1467.85, -951.86, 228.11],
  [-1486.82, -945.53, 228.2],
  [-1505.79, -939.21, 228.16],
  [-1524.76, -932.88, 228.15]
 ]) {
  let across;
  for (let i = 1; i < points.length; i++) {
   const [a, b] = points[i - 1],
    dx = points[i][0] - a,
    dz = points[i][1] - b,
    l = Math.hypot(dx, dz);
   const t = ((x - a) * dx + (z - b) * dz) / l ** 2;
   if (t >= 0 && t <= 1 && Math.abs((x - a) * dz - (z - b) * dx) / l < 0.1) across = [-dz / l, dx / l];
  }
  assert.ok(across, `the road has moved off ${x}, ${z}`);
  for (const s of [-2.6, 0, 2.6]) {
   const level = graded(x + s * across[0], z + s * across[1], height + 1.5);
   assert.ok(Math.abs(level - height) < 0.15, `${x}, ${z}, ${s} m across: ${level}`);
  }
 }
});

test('The heights of Route Pierre-à-Bot run on to the next section without a step', () => {
 assert.equal(shelf.length, grade.length);
 assert.equal(shelf[0], null); // The first 90 m keep the usual level strip.
 const sum = ([, ...steps]) => steps.reduce((a, b) => a + b);
 const length = points.slice(1).reduce((d, p, i) => d + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
 for (let i = 1; i < grade.length; i++) {
  const gap = grade[i][0] - (grade[i - 1][0] + 10 * (grade[i - 1].length - 2));
  assert.ok(gap >= 0 && gap <= 3, `run ${i} starts ${gap} m on`);
  assert.ok(Math.abs(grade[i][1] - sum(grade[i - 1])) <= 1, `run ${i} starts at another height`);
 }
 assert.ok(grade.at(-1)[0] + 10 * (grade.at(-1).length - 2) >= length);
 const next = way(39529532);
 assert.deepEqual(next.points[0], points.at(-1));
 assert.ok(Math.abs(next.grade[0][1] - sum(grade.at(-1))) <= 1);
});

test('Route Pierre-à-Bot leaves the ends of the parking aisles below it alone', () => {
 for (const id of [1151264562, 1151264563]) {
  const [x, z] = way(id).points.at(-1);
  assert.equal(graded(x, z, 225), 225, `${id}`);
 }
});
