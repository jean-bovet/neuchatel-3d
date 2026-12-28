import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// Point, swissALTI3D height above 429 m LN02 (2021, 0.5 m grid) and a ground
// level that is wrong by a metre, which the grade must replace.
const follows = (points, tolerance) => {
 for (const [x, z, height] of points) {
  const level = graded(x, z, height + 1);
  assert.ok(Math.abs(level - height) < tolerance, `${x}, ${z}: ${level}`);
 }
};

test('The ground under the west end of Rue des Draizes follows the survey', () => {
 // A ridge stood here between the levelled footways and showed through the asphalt.
 follows(
  [
   [-2308.1, 172.59, 100.61],
   [-2298.29, 170.62, 100.23],
   [-2288.44, 168.88, 99.85]
  ],
  0.15
 );
});

test('The footway beside Chemin des Péreuses keeps the level of the pavement', () => {
 // Medians within 0.7 m of the line. Beyond that the wall drops away.
 follows(
  [
   [-2010.3, 178.09, 96.37],
   [-2042.27, 179.55, 100.72],
   [-2071.76, 184.97, 103.33],
   [-2110.54, 194.67, 104.76],
   [-2134.63, 201.36, 105.02]
  ],
  0.12
 );
 const {grade, shelf} = way(1492210430);
 assert.equal(shelf.length, grade.length);
});

test('Points added to Chemin des Carrels and its side lane stay on the mapped lines', () => {
 for (const [id, [x, z], [a, b], [c, d]] of [
  [36285603, [-2267.31, 0.43], [-2268.13, -1.2], [-2264.28, 6.48]],
  [1588050109, [-2287.31, 52.79], [-2292.3, 53.09], [-2280.77, 52.4]],
  [1588050109, [-2282.32, 52.49], [-2292.3, 53.09], [-2280.77, 52.4]]
 ]) {
  assert.ok(way(id).points.some(p => String(p) === String([x, z])));
  const off = Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b);
  assert.ok(off < 0.01, `${x}, ${z} is ${off} m off the line`);
 }
});
