import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const road = id => roads.find(r => r.id === id);

// Each row holds a point on the street, its swissALTI3D height above 429 m LN02
// (2021, 0.5 m grid) and the 20 m ground there, which must not show through.
const surveyed = (rows, tolerance) => {
 indexGrades(roads);
 for (const [x, z, height, before] of rows) {
  const y = graded(x, z, before);
  assert.ok(Math.abs(y - height) < tolerance, `${x}, ${z}: ${y} for ${height}`);
 }
};

test('Rue des Acacias and its lanes keep to the survey at the junction', () =>
 surveyed(
  [
   [-616.4, -1107.2, 196.87, 197.64], // Loop.
   [-631.3, -1105.5, 196.45, 198.28],
   [-645.1, -1100, 196.56, 198.35],
   [-653.5, -1087.8, 196.95, 197.29],
   [-639.6, -1101.8, 196.44, 198.3], // Link across the loop.
   [-624.4, -1096.9, 196.03, 196.86], // Inner side.
   [-592.5, -1112.3, 198.37, 198.71], // East end.
   [-602.1, -1109.5, 197.71, 197.74],
   [-588.3, -1103.3, 195.83, 197.33], // Service lane.
   [-597.9, -1100.3, 196.28, 197.1]
  ],
  0.4
 ));

test('The Puits-Godet roundabout is level with the survey all the way round', () =>
 surveyed(
  [
   [-945.3, -1044.8, 218, 218.39],
   [-958.3, -1040.4, 218.8, 219.35],
   [-956.5, -1026.8, 218.56, 218.99],
   [-945.3, -1024.7, 217.8, 218.19]
  ],
  0.3
 ));

test('Avenue des Cadolles has no gap between its two graded stretches', () =>
 surveyed(
  [
   [-470.4, -1080.9, 185.65, 186.69],
   [-477.3, -1079.6, 186.09, 187.06],
   [-485.2, -1078.3, 186.59, 187.5]
  ],
  0.3
 ));

test('The path west of La Cernia is graded to its end', () =>
 surveyed(
  [
   [-1899.2, -1816.3, 257.68, 258.28],
   [-1897.9, -1826.2, 256.81, 256.11],
   [-1896.6, -1836.1, 255.75, 255.02]
  ],
  0.4
 ));

// The mapped line runs on the bank, so these heights are those of the track
// 2.5 m downhill of it.
test('Chemin des Prises lies at the level of its track, not of the bank above', () =>
 surveyed(
  [
   [2611.3, -2478.6, 148.94, 150.25],
   [2591.4, -2476.2, 151.11, 153.48],
   [2572.5, -2469.7, 153.85, 155.04],
   [2553.7, -2462.9, 155.93, 157.59],
   [2539.6, -2457.9, 157.3, 158.89]
  ],
  0.4
 ));

test('Extra points carry the asphalt over the crests of the ground', () => {
 // Without them the sheets span the crest and the ground shows through.
 for (const [id, from, to, spacing] of [
  [55684558, -460.03, -468.57, 2.2], // Route de Chaumont.
  [144833466, -1548.66, -1541.21, 1.8] // Route de Fenin.
 ]) {
  const {points} = road(id),
   index = x => points.findIndex(p => p[0] === x),
   [a, b] = [index(from), index(to)].sort((p, q) => p - q);
  assert.ok(a >= 0 && b > a, `Way ${id} keeps its mapped points`);
  for (let i = a + 1; i <= b; i++)
   assert.ok(
    Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) < spacing,
    `Way ${id} at ${points[i]}`
   );
 }
});
