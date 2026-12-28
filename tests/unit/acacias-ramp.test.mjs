import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {acaciasRamp} from '../../src/roads/acaciasRamp.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const road = id => roads.find(r => r.id === id);
indexGrades(roads);

// Heights are swissALTI3D (2021, 0.5 m grid) above 429 m LN02. The last number
// of a row is a height of the 20 m ground there.
test('The lane to the garage at Rue des Acacias goes down between its two walls', () => {
 // On the lane, 5 m apart.
 for (const [x, z, height] of [
  [-564.9, -1111.13, 195.68],
  [-559.95, -1111.81, 195.39],
  [-555, -1112.5, 194.86],
  [-550.04, -1113.17, 194.31],
  [-545.09, -1113.85, 193.76],
  [-540.14, -1114.53, 193.2],
  [-536.2, -1115.07, 192.8]
 ])
  for (const side of [-1.6, 0, 1.6]) {
   const y = acaciasRamp.shape(x + 0.136 * side, z + 0.991 * side, 199);
   assert.ok(Math.abs(y - height) < 0.2, `${x}, ${side} m: ${y}`);
  }
 // Beyond the walls and the garage door the ground is left as it was.
 for (const [x, z] of [
  [-545, -1111.2],
  [-545, -1117.2],
  [-534, -1115.4]
 ])
  assert.equal(acaciasRamp.shape(x, z, 195.7), 195.7);
});

test('The streets and footways on those walls hold their own level', () => {
 for (const [x, z, height, before] of [
  [-552.9, -1120.6, 200.44, 198.1], // Parking lane.
  [-564.9, -1121.2, 200.06, 198.3], // Rue des Acacias above it.
  [-535.8, -1134.8, 201.85, 201.4],
  [-592.5, -1137.3, 201.69, 204], // Lane on the terrace.
  [-591.5, -1134.5, 201.7, 203.3], // Footway beside it.
  [-600.4, -1135.4, 202.12, 203.7],
  [-497.1, -1097.7, 194.25, 191.4], // Footway on the wall further down.
  [-500.2, -1091.1, 189.73, 190.2] // Footway at its foot.
 ]) {
  const y = graded(x, z, before);
  assert.ok(Math.abs(y - height) < 0.35, `${x}, ${z}: ${y} for ${height}`);
 }
 // The 2.9 m grid is too coarse for the edge of a wall: the paving holds it.
 for (const [id, low, high] of [
  [1152401419, 193.9, 195.8],
  [1152401407, 194, 194.3],
  [1152401415, 194.1, 194.3],
  [1152410849, 204.8, 208]
 ]) {
  const {rim, points} = road(id);
  assert.equal(rim.length, points.length, `Way ${id}`);
  for (const y of rim) assert.ok(y >= low && y <= high, `Way ${id}: ${y}`);
 }
});

test('The path across Route de Neuchâtel leaves the road level and clear', () => {
 for (const [x, z, height, before] of [
  [-1878.9, -1872.6, 264.65, 265.6],
  [-1883.3, -1861.5, 261.49, 262.8]
 ]) {
  const y = graded(x, z, before);
  assert.ok(Math.abs(y - height) < 0.4, `${x}, ${z}: ${y} for ${height}`);
 }
 // No run reaches the asphalt, 2.2 m from the centre of the road at 227 m.
 const {grade, points} = road(220892596);
 let d = 0;
 for (let i = 1; points[i - 1][0] !== -1868.88; i++)
  d += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
 assert.ok(grade[0][0] + 10 * (grade[0].length - 2) < d, 'The first run stops before the road');
 assert.ok(grade[1][0] > d + 15, 'The second starts beyond it');
});

test('The footpath reaches the asphalt at the end of Chemin des Prises', () => {
 // A path that ends on a mapped node of a lane is cut back by its junction.
 const end = road(307761810).points.at(-1),
  lane = road(307761807).points,
  last = lane.at(-1);
 assert.notDeepEqual(end, last);
 const along = (p, q) =>
  ((p[0] - q[0]) * (lane.at(-2)[0] - q[0]) + (p[1] - q[1]) * (lane.at(-2)[1] - q[1])) /
  Math.hypot(lane.at(-2)[0] - q[0], lane.at(-2)[1] - q[1]);
 assert.ok(along(end, last) > 0.3 && along(end, last) < 1, 'It ends just under the asphalt');
});
