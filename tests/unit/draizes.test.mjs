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

test('Chemin Gabriel turns the bend and meets Chemin des Carrels in line', () => {
 // Where two streets met at the bend itself, its outer side stayed grass.
 const gabriel = way(334752466).points,
  carrels = way(36285603).points;
 assert.deepEqual(gabriel.at(-1), carrels[0]);
 const heading = ([a, b], [c, d]) => Math.atan2(d - b, c - a);
 assert.ok(Math.abs(heading(...gabriel.slice(-2)) - heading(...carrels)) < 0.01);
 // The path still starts on the street, at the mapped junction.
 assert.ok(gabriel.some(p => String(p) === String(way(967355125).points[0])));
 // Medians within 2 m of the line.
 follows(
  [
   [-2302.4, -23.8, 137.01],
   [-2294.4, -24.8, 135.72]
  ],
  0.2
 );
});

test('The side lane of Chemin des Carrels has a height at each point', () => {
 // Only then does the network lift it clear of the kerb and ground in its mouth.
 const {points, rim} = way(1588050109);
 assert.equal(rim.length, points.length);
});

test('Points added to Chemin des Carrels, its side lane and its upper end stay on the mapped lines', () => {
 for (const [id, [x, z], [a, b], [c, d]] of [
  [334752466, [-2304.0, -23.49], [-2304.9, -23.3], [-2297.9, -24.78]],
  [334752466, [-2296.7, -24.78], [-2297.9, -24.78], [-2289.73, -24.76]],
  [334752466, [-2291.4, -24.76], [-2297.9, -24.78], [-2289.73, -24.76]],
  [36285603, [-2288.0, -24.39], [-2289.73, -24.76], [-2286.23, -24.01]],
  [36285603, [-2282.05, -21.5], [-2283.5, -22.66], [-2280.98, -20.64]],
  [36285603, [-2262.85, 22.3], [-2261.84, 17.92], [-2263.12, 23.48]],
  [36285603, [-2279.62, 55.7], [-2278.16, 52.24], [-2282.11, 61.63]],
  [967355125, [-2288.53, -27.83], [-2289.73, -24.76], [-2286.68, -32.59]],
  [967355125, [-2286.94, -31.93], [-2289.73, -24.76], [-2286.68, -32.59]],
  [36285603, [-2267.31, 0.43], [-2268.13, -1.2], [-2264.28, 6.48]],
  [1588050109, [-2287.31, 52.79], [-2292.3, 53.09], [-2280.77, 52.4]],
  [1588050109, [-2282.32, 52.49], [-2292.3, 53.09], [-2280.77, 52.4]]
 ]) {
  assert.ok(way(id).points.some(p => String(p) === String([x, z])));
  const off = Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b);
  assert.ok(off < 0.01, `${x}, ${z} is ${off} m off the line`);
 }
});
