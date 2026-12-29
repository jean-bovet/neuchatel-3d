import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, hasGrade, indexGrades} from '../../src/ground/streetGrades.ts';
import {roadOffsets} from '../../src/roads/rail.ts';
import {walkBanks, walkFloor, walkRim} from '../../src/roads/raisedWalks.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

// Point, unit vector across, swissALTI3D height above 429 m LN02 (2021, 0.5 m
// grid, median within 2 m) and the ground of the 20 m grid there.
const check = rows => {
 indexGrades(roads);
 for (const [[x, z], [nx, nz], height, before] of rows) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(1.5) - at(-1.5)) < 0.3, `${x}, ${z} leans from ${at(-1.5)} to ${at(1.5)}`);
 }
};

test('Rue de Fontaine-André leaves the roundabout at its surveyed level', () => {
 check([
  [[904.6, -1072.8], [-0.57, -0.82], 86.5, 87.5],
  [[888.1, -1061.5], [-0.57, -0.82], 84.93, 86.7],
  [[871.6, -1050.2], [-0.57, -0.82], 83.31, 84.1],
  [[922.9, -1084.3], [0.29, 0.96], 86.68, 86.9]
 ]);
});

test('Rue Georges-Auguste-Matile climbs from the roundabout to its bridge on the survey', () => {
 check([
  [[919.6, -1088.9], [-0.82, -0.57], 86.79, 88.2],
  [[906.7, -1082.8], [-0.26, -0.97], 87.08, 89],
  [[874.9, -1068.3], [-0.43, -0.9], 88.84, 89.2],
  [[834.1, -1049.4], [-0.42, -0.91], 91.83, 92]
 ]);
});

test('Fontaine-André and Liserons meet below the wall of Rue de l’Orée', () => {
 check([
  [[1005, -1117.5], [-0.39, -0.92], 79.24, 81.8],
  [[986.6, -1109.7], [-0.39, -0.92], 81.03, 81.5],
  [[963.6, -1100.1], [-0.39, -0.92], 83.79, 84.8],
  [[1014.1, -1121.7], [0.45, 0.89], 79.28, 82.2],
  [[1032, -1130.7], [0.45, 0.89], 81.48, 81.3],
  [[1063.2, -1146.5], [0.45, 0.89], 85.46, 85.1],
  [[1013.7, -1108.3], [0.94, -0.34], 77.45, 77.9]
 ]);
});

test('Rue de l’Orée follows the dip of the survey between its mapped points', () => {
 check([
  [[1069, -1158.6], [0.43, 0.9], 87.41, 89.6],
  [[1117.7, -1184.3], [0.48, 0.88], 87.64, 87.8]
 ]);
 // The wall keeps the ground from holding the south lane, so the road takes
 // its level from the surveyed heights along the line.
 const {points, rim} = way(1067613137);
 const height = x => {
  const i = points.findIndex(p => p[0] >= x),
   t = (x - points[i - 1][0]) / (points[i][0] - points[i - 1][0]);
  return rim[i - 1] + t * (rim[i] - rim[i - 1]);
 };
 for (const [x, y] of [
  [974.2, 85.37],
  [1005.8, 86],
  [1032.9, 86.6],
  [1069, 87.41]
 ])
  assert.ok(Math.abs(height(x) - y) < 0.12, `${x}: ${height(x)}`);
});

test('Rue de Fontaine-André follows the survey down to the edge of the centre', () => {
 check([
  [[859.2, -1041.7], [-0.57, -0.82], 82, 83.5],
  [[842.7, -1030.4], [-0.57, -0.82], 80.4, 83],
  [[835.1, -1023.9], [-0.66, -0.75], 79.53, 82.7]
 ]);
});

test('the roundabout is level and the stair beside it leaves the asphalt clear', () => {
 check([
  [[933.7, -1087.5], [-0.38, 0.92], 86.48, 88],
  [[924.1, -1093.2], [1, 0], 86.76, 87.5],
  [[931.3, -1101.5], [0, 1], 86.87, 88]
 ]);
});

test('people on the south pavement of Rue de l’Orée stand near its level, not at the foot of the wall', () => {
 const {points, rim} = way(1482503773),
  street = way(1067613137);
 // The western wall ends at Liserons. Two more walls follow farther east.
 assert.equal(
  rim.findIndex(y => !y),
  9
 );
 assert.deepEqual(points[8], [1081.84, -1160.72]);
 for (const [i, y] of rim.slice(0, 9).entries()) {
  const [x] = points[i],
   j = Math.max(
    1,
    street.points.findIndex(p => p[0] >= x)
   ),
   t = (x - street.points[j - 1][0]) / (street.points[j][0] - street.points[j - 1][0]),
   level = street.rim[j - 1] + t * (street.rim[j] - street.rim[j - 1]);
  assert.ok(level - y > 0.1 && level - y < 0.3, `${x}: ${y} beside ${level}`);
 }
});

// Distance along the stair and swissSURFACE3D height of its treads above 429 m LN02 (2025).
const treads = [
 [7.1, 80.19],
 [9.1, 81.47],
 [11.1, 82.12],
 [13.1, 83.12],
 [16.1, 84.88],
 [18.1, 85.72],
 [21.2, 86.95],
 [23.7, 88.56],
 [25.2, 89.13],
 [27.7, 90.43],
 [29.7, 91.56],
 [31.7, 92.38]
];

const lengths = points => {
 const dist = [0];
 for (let i = 1; i < points.length; i++)
  dist.push(dist[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
 return dist;
};
// Top of the tread at a distance along a stair.
const tread = ({points, flights}, d) => {
 const dist = lengths(points),
  [i, start, run, , foot, rise] = flights.find(
   ([i, start, run, count]) => d >= dist[i - 1] + start && d < dist[i - 1] + start + run * count
  );
 return foot + rise * (1 + Math.floor((d - dist[i - 1] - start) / run));
};
const steps = ({flights}) => flights.reduce((sum, f) => sum + (f[5] ? f[3] : 0), 0);

test('the stair along the wall of Rue de Fontaine-André climbs at the level of its treads', () => {
 const stair = way(37087372),
  dist = lengths(stair.points);
 for (const [d, height] of treads) {
  const top = tread(stair, d);
  assert.ok(Math.abs(top - height) < 0.2, `${d} m: ${top}`);
  // The paving below the treads never comes through them.
  const k = dist.findIndex(v => v > d);
  assert.ok(walkRim(stair, k, (d - dist[k - 1]) / (dist[k] - dist[k - 1])) + 0.18 < top, `${d} m`);
 }
 // OpenStreetMap counts 77 steps. The street covers the three lowest.
 assert.equal(steps(stair), 74);
});

test('that stair stands on faces that reach the street, and walkers stand on it', () => {
 const banks = [];
 walkBanks({roads: [way(37087372)]}, {height: () => 79}, banks, () => undefined, roadOffsets);
 for (const [, , top, , , , drop] of banks) assert.ok(Math.abs(top - drop - 79) < 1e-6);
 assert.ok(banks.some(b => b[6] > 6));
 assert.ok(walkFloor(834.91, -1028.58, 79) > 85.4);
 assert.equal(walkFloor(837.2, -1026.4, 79), 79);
});

test('the cobbled steps above Rue Georges-Auguste-Matile follow the bank', () => {
 const stair = way(32736476);
 for (const [d, height] of [
  [6, 94.49],
  [8, 95],
  [10, 95.55],
  [12.1, 96.03],
  [14.1, 96.43],
  [16.1, 96.89],
  [17.1, 97.12]
 ])
  assert.ok(Math.abs(tread(stair, d) - height) < 0.25, `${d} m: ${tread(stair, d)}`);
 assert.equal(steps(stair), 15); // As in OpenStreetMap.
 // The bank stays below them, without the old rise beside the street.
 indexGrades(roads);
 for (const [d, x, z, before] of [
  [8, 812.6, -1046.8, 95.2],
  [14.1, 809.1, -1050.4, 96.3],
  [17.1, 806.4, -1051.8, 95.3]
 ])
  assert.ok(graded(x, z, before) + 0.18 < tread(stair, d), `${x}, ${z}: ${graded(x, z, before)}`);
});

test('the grades have one height for each mapped point and leave the centre alone', () => {
 for (const id of [35683187, 32047846, 32047847, 1067613137, 35683186, 35683188, 1067613111, 37087372])
  assert.equal(way(id).rim.length, way(id).points.length);
 // Refining a square redraws all of it. The next row reaches the detailed
 // centre and its 10 m margin, south of z = -1000.
 indexGrades(roads);
 for (const x of [780, 800, 820]) assert.ok(!hasGrade(x, -1000), `${x}`);
 // A stretch that ends in a refined square is sampled again over its whole
 // length. These two points keep that out of the centre.
 for (const p of [
  [781.11, -1021.06],
  [779.2, -1020.25]
 ]) {
  assert.ok(
   way(1482503771).points.some(q => String(q) === String(p)),
   String(p)
  );
  assert.ok(!hasGrade(...p), String(p));
 }
});
