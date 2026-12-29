import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {roadOffsets} from '../../src/roads/rail.ts';
import {walkBanks, walkRim} from '../../src/roads/raisedWalks.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const road = id => roads.find(r => r.id === id);
const [walk, upper, landing, lower] = [1152410853, 1152410854, 1152410855, 1152410856].map(road);
indexGrades(roads);

// Heights are swissALTI3D (2021, 0.5 m grid) above 429 m LN02. The last number
// of a row is a height of the 20 m ground there.
test('The steps and path west of Rue des Acacias follow the survey across their width', () => {
 for (const [id, along, height, before] of [
  [1152410840, 3, 197.42, 198.9],
  [1152410840, 6, 198.27, 199.9],
  [1152410840, 10, 199.26, 200.2],
  [1152410841, 4, 199.76, 200.5],
  [1152410841, 10, 200.59, 201],
  [1152410841, 16, 201.71, 202.2],
  [1152410841, 22, 202.13, 203.5],
  [1152410842, 8, 207.25, 205.6],
  [1152410843, 3, 207.5, 206.2],
  [1152410843, 12, 207.54, 207.7]
 ]) {
  const {points} = road(id);
  let i = 1,
   d = along;
  for (let l; (l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])) < d; i++) d -= l;
  const [x, z] = points[i - 1],
   l = Math.hypot(points[i][0] - x, points[i][1] - z),
   u = (points[i][0] - x) / l,
   v = (points[i][1] - z) / l;
  for (const side of [-0.8, 0, 0.8]) {
   const y = graded(x + u * d - v * side, z + v * d + u * side, before);
   assert.ok(Math.abs(y - height) < 0.5, `Way ${id}, ${along} m, ${side} m: ${y} for ${height}`);
  }
 }
});

test('The switchback steps at Rue des Acacias climb from the street to the terrace', () => {
 // The survey at the foot, on the landing, at the head and on the terrace.
 assert.ok(Math.abs(walkRim(lower, 1, 0) - 198.2) < 0.25);
 for (const y of landing.rim) assert.ok(Math.abs(y - 200.3) < 0.15);
 for (const y of walk.rim) assert.ok(Math.abs(y - 202.22) < 0.1);
 // The paving lies 10 cm above these levels, 18 cm on the bedding of a stair.
 for (const [stair, floor, top] of [
  [lower, 198.1, landing.rim[0] + 0.1],
  [upper, landing.rim[0] + 0.1, walk.rim[0] + 0.1]
 ]) {
  const [[leg, start, run, count, foot, rise]] = stair.flights,
   [[x, z], [u, v]] = stair.points,
   length = Math.hypot(u - x, v - z);
  assert.equal(leg, 1);
  assert.ok(rise > 0.15 && rise < 0.18 && run > 0.28, 'A riser one can climb');
  assert.ok(foot + rise - floor < 0.55 && foot + rise > floor, 'The first tread');
  assert.ok(Math.abs(foot + rise * count - top) < 0.03, 'The last tread meets the paving above');
  for (let j = 0; j < count; j++) {
   const bed = walkRim(stair, 1, (start + run * (j + 1)) / length) + 0.18;
   assert.ok(foot + rise * (j + 1) > bed, `The bedding stays under tread ${j}`);
  }
 }
 // The two flights lie side by side: the ground is that of the lower one.
 for (const [x, z] of [lower.points[0], [-597.5, -1118.2]]) assert.ok(graded(x, z, 199) < 198.8, `${x}, ${z}`);
});

test('The upper steps west of Rue des Acacias have two flights and the surveyed landing', () => {
 const {points, rim, flights} = road(1152410842),
  [[x, z], [u, v]] = points,
  length = Math.hypot(u - x, v - z);
 // The survey along the middle of the stair, every metre from its foot.
 const survey = [202.7, 203.31, 204.01, 204.65, 204.88, 205.36, 206.01, 206.66, 207.25, 207.48, 207.48];
 let end = 0,
  level = 202.88;
 for (const [leg, start, run, count, foot, rise] of flights) {
  assert.equal(leg, 1);
  assert.ok(Math.abs(start - end) < 0.01, `No gap at ${end} m`);
  for (let j = 0; j < count; j++) {
   const top = foot + rise * (count > 1 ? j + 1 : 0),
    back = start + run * (j + 1),
    middle = back - run / 2,
    metre = Math.floor(middle),
    height = survey[metre] + (survey[metre + 1] - survey[metre]) * (middle - metre);
   assert.ok(top - level > 0.1 && top - level < 0.21, `The riser at ${back - run} m`);
   assert.ok(Math.abs(top - height) < 0.35, `The tread at ${middle} m: ${top} for ${height}`);
   // The bedding of a stair lies 18 cm above its level and the ground. Past
   // 7.6 m the drawn ground is up to 20 cm below this one.
   const d = back / length,
    bed = back < 7.6 ? graded(x + (u - x) * d, z + (v - z) * d, 205) : 0;
   assert.ok(top > Math.max(bed, rim[0] + (rim[1] - rim[0]) * d) + 0.18, `The bedding under the tread at ${middle} m`);
   level = top;
  }
  end = start + run * count;
 }
 assert.ok(length - end > 0 && length - end < 0.2, 'The treads reach the path above');
 // The paving of the path starts at 207.25 m, one riser below the last tread.
 assert.ok(Math.abs(rim[1] + 0.18 - 207.25) < 0.1 && level - 207.25 < 0.2, 'The step at the head');
 const [, start, run, count, foot] = flights[1];
 assert.ok(count === 1 && start <= 3.4 && start + run >= 3.9 && Math.abs(foot - 204.88) < 0.05, 'The landing');
});

test('The landings of the switchback steps are closed towards the street', () => {
 const banks = [];
 walkBanks({roads: [walk, upper, landing, lower]}, {height: () => 198}, banks, () => ({width: 0.8}), roadOffsets);
 const face = (x, z, n, m) =>
  banks.some(([a, b, h, d, p, q, drop], i) => {
   if (!(i % 2)) return false;
   const [c, e] = banks[i - 1],
    l = Math.hypot(a - c, b - e),
    t = ((x - c) * (a - c) + (z - e) * (b - e)) / (l * l);
   return (
    t >= 0 && t <= 1 && Math.abs((x - c) * (b - e) - (z - e) * (a - c)) / l < 0.1 && p * n + q * m > 0.9 && drop > 1.5
   );
  });
 assert.ok(face(...walk.points[0], 0, 1), 'The end of the footway');
 assert.ok(face(...landing.points[1], 0.26, 0.97), 'The south end of the landing');
 assert.ok(face(...landing.points[0], -0.26, -0.97), 'The north end of the landing');
 // No coping stands across the mouth of either flight.
 assert.ok(!banks.some(([x, z, , , n]) => n < -0.9 && x < -596 && x > -597 && z > -1121.5), 'Across the landing');
 const head = banks.filter(([x, , , , n]) => n > 0.9 && x < -598.9 && x > -599.1);
 assert.equal(head.length, 1);
 assert.ok(head[0][2] < walk.rim[0], 'Across the head of the upper flight');
 // Nothing is closed where the footway goes on along the terrace.
 assert.ok(!face(...walk.points[2], 1, 0));
});

test('The lane to the garage and the walks around these steps keep their record', () => {
 for (const [id, grade, shelf] of [
  [
   1152410846,
   [
    [12, 2087, -5, -3, -1],
    [42, 2078, -2]
   ],
   [2, 3.4]
  ],
  [1152410851, [[0, 2023, -2, -3, -9, -8, -4]], 2],
  [1152410850, [[-4, 2066, -42, -1]], 2.4]
 ]) {
  assert.deepEqual(road(id).grade, grade);
  assert.deepEqual(road(id).shelf, shelf);
 }
 // The foot of the lower flight leaves the footway along the street at its survey.
 for (const [x, z, height] of [
  [-594.3, -1116.2, 198.54],
  [-598.1, -1114.9, 198.26],
  [-602, -1114, 197.95]
 ])
  assert.ok(Math.abs(graded(x, z, height) - height) < 0.25, `${x}, ${z}`);
});
