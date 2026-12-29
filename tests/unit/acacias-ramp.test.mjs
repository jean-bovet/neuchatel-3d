import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {acaciasRamp} from '../../src/roads/acaciasRamp.ts';
import {cerniaFine, cerniaLift} from '../../src/roads/cerniaPath.ts';
import {roadOffsets} from '../../src/roads/rail.ts';
import {walkBanks} from '../../src/roads/raisedWalks.ts';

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

test('The path goes under the asphalt of Route de Neuchâtel and is finely paved on its banks', () => {
 const path = road(220892596),
  street = road(375524289).points,
  k = street.findIndex(([x]) => x === -1868.88);
 assert.deepEqual(path.points[13], street[k], 'They share a node');
 // The straight line in cerniaLift is the centre of the road, 12 m either way.
 for (const j of [k - 1, k + 1]) {
  const [x, z] = street[k],
   dx = street[j][0] - x,
   dz = street[j][1] - z,
   l = Math.hypot(dx, dz);
  for (const d of [0, 6, 12])
   for (const s of [-1, 1]) {
    const at = w => [x + (d * dx - s * w * dz) / l, z + (d * dz + s * w * dx) / l];
    assert.equal(cerniaLift(220892596, ...at(3.45)), 0.05, 'Under the asphalt');
    assert.equal(cerniaLift(220892596, ...at(3.75)), undefined, 'Above the bank beside it');
   }
 }
 // It crosses there only, and no other path is touched.
 path.points.forEach(([x, z], i) => assert.equal(cerniaLift(220892596, x, z), i === 13 ? 0.05 : undefined));
 assert.equal(cerniaLift(145774204, ...street[k]), undefined);
 assert.deepEqual(
  path.points.map((_, i) => i).filter(i => cerniaFine(220892596, i)),
  [13, 14, 15]
 );
 assert.ok(!cerniaFine(145774204, 14));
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

test('The walks down from both terraces at Acacias run without a break', () => {
 // Each way starts at the level where the one before it ends.
 for (const [from, to] of [
  [1152401407, 1152401415],
  [1152401415, 1152401416],
  [1152410849, 1152410850]
 ])
  assert.equal(road(to).rim[0], road(from).rim.at(from === 1152401407 ? -2 : -1), `${from} to ${to}`);
 // The footway above the upper stair is level across, at the survey.
 for (const [x, z, height] of [
  [-609.9, -1148.7, 207.95],
  [-614.6, -1147, 207.86],
  [-622.5, -1145.3, 207.77],
  [-632.2, -1143.2, 207.66]
 ])
  for (const side of [-0.6, 0, 0.6]) {
   const y = graded(x + 0.21 * side, z + 0.98 * side, 207);
   assert.ok(Math.abs(y - height) < 0.15, `${x}, ${side} m: ${y}`);
  }
});

test('The landings at Acacias are open to the stair and closed at the outer end', () => {
 const banks = [];
 // Wooded footways are 1.6 m wide (pathStyle).
 const ways = [1152401415, 1152401416, 1152410849, 1152410850].map(road);
 walkBanks({roads: ways}, {height: () => 180}, banks, () => ({width: 0.8}), roadOffsets);
 const crosses = (x, z0, z1) =>
  banks.some(
   (a, i) =>
    i % 2 &&
    Math.min(a[0], banks[i - 1][0]) < x &&
    Math.max(a[0], banks[i - 1][0]) > x &&
    Math.min(a[1], banks[i - 1][1]) > z0 &&
    Math.max(a[1], banks[i - 1][1]) < z1
  );
 // No wall between the deck and the stair, one along the outer side of both.
 assert.ok(!crosses(-522, -1090.95, -1089), 'A wall crosses the landing');
 assert.ok(crosses(-522, -1088.95, -1088.75), 'The outer side has its wall');
 const end = banks.filter(([x, z, , , n]) => Math.abs(x + 522.52) < 0.01 && n === -1 && z > -1090.3);
 assert.equal(end.length, 2, 'The outer end is closed');
 assert.ok(end[0][1] < -1090.2 && end[1][1] > -1088.85);
 // Nor any across the head of the upper stair, which would face west.
 assert.ok(!banks.some(([x, , , , n]) => x < -590 && n < -0.9), 'A wall crosses the upper stair');
});
