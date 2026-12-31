import test from 'node:test';
import assert from 'node:assert/strict';
import {zebras} from '../../src/roads/crossingData.ts';
import {centreLines} from '../../src/roads/centreJunctions.ts';
import {centreApproach} from '../../src/roads/centralRoads.ts';
import {readFileSync} from 'node:fs';

const inside = (x, z) => x >= -990 && x <= 1010 && z >= -990 && z <= 610;

test('Rocher keeps both mapped junctions while easing into the shared west arm', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 const road = roads.find(r => r.id === 31799297);
 const mapped = structuredClone(road.points);
 const {points} = centreApproach(road);
 assert.deepEqual(road.points, mapped);
 assert.deepEqual(points.slice(0, -3), mapped.slice(0, -1));
 assert.deepEqual(points.at(-1), mapped.at(-1));
 const [x, z] = points.at(-1);
 const [a, b] = points.at(-2);
 // Under the 0.45 radian cutoff for a separate corner in the ribbon mesh.
 assert.ok(Math.atan2(z - b, a - x) < 0.44);
});

test('Centre bar counts survive crossing regeneration and fit the shared lookup', () => {
 const counted = zebras.filter(row => row.length >= 5);
 assert.equal(counted.length, 67);
 assert.deepEqual(
  counted.filter(([x]) => x === 15.75 || x === 23.5).map(([, , u, , n]) => [Math.sign(u), n]),
  [
   [1, 5],
   [-1, 6]
  ]
 );
 for (const [x, z, u, v, count = 0, gap = 0, depth = 0] of zebras) {
  const radius = Math.hypot(u, v);
  assert.ok(radius > 0 && radius <= 6);
  // A measured depth is packed above the count, in steps of 10 cm.
  assert.ok(depth === 0 || (depth >= 1 && depth <= 3.1 && count > 0 && count < 32));
  const deep = Math.round(10 * depth);
  const packed = Math.fround(16 * (count + 32 * deep) + u);
  const code = Math.round(packed / 16) || 0;
  assert.equal(Math.floor(code / 32), deep);
  assert.equal(code - 32 * deep, count);
  assert.ok(Math.abs(packed - code * 16 - u) < 0.002);
  const south = Math.fround(160 * gap + v);
  assert.equal(Math.round(south / 16) || 0, 10 * gap);
  assert.ok(Math.abs(south - 160 * gap - v) < 0.001);
  if (!count) continue;
  assert.ok(inside(x, z));
  if (gap) assert.ok(gap >= 1 && count % 2 === 0);
  const pitch = (2 * radius - gap) / count;
  assert.ok(Number.isInteger(count) && pitch > 0.85 && pitch < 1.25);
 }
});

test('Charles-Knapp has no zebra and the Plan refuges keep a clear centre', () => {
 assert.ok(!zebras.some(([x, z]) => x === -85.42 && z === -765.75));
 for (const cx of [-325.22, -322.36, -143.09, -91.07]) {
  const row = zebras.find(([x]) => x === cx);
  assert.equal(row[4], 6);
  assert.ok(row[5] >= 1);
 }
});

test('Western crossings stay on the sheet or the wider approach', () => {
 const evole = zebras.find(([x]) => x === -507.6);
 const [, , u, v, count] = evole;
 const offset = Math.abs((evole[0] + 513.4) * 12.3 + (evole[1] - 61.8) * 13.8) / Math.hypot(12.3, 13.8);
 assert.ok(offset + Math.hypot(u, v) < 3.6);
 assert.equal(count, 7);
 const [x, z, a, b] = zebras.find(([x]) => x === -886.38);
 // Even the trailing end of a 3.2 m stripe clears the change in road width.
 assert.ok(Math.abs((x + 888.02) * a + (z + 132.96) * b) / Math.hypot(a, b) > 1.6);
});

test('Paint stays in the centre and yield teeth fit between endpoints', () => {
 for (const [x, z, a, b, width, teeth = 0] of centreLines) {
  assert.ok(inside(x, z) && inside(a, b));
  assert.ok(Math.abs(width) > 0 && Math.abs(width) < 1);
  assert.ok(Math.hypot(a - x, b - z) > teeth * width);
 }
});

for (const [name, cx, cz] of [
 ['Premier-Mars', 857.92, -458.82],
 ['Pierre-à-Mazel', 1004.68, -514.09]
])
 test(name + ' leaves the refuge clear within the 7 m road', () => {
  const halves = zebras.filter(([x, z]) => Math.hypot(x - cx, z - cz) < 3);
  assert.equal(halves.length, 2);
  assert.deepEqual(
   halves.map(row => row[4]),
   [3, 3]
  );
  const [[x, z], [a, b]] = halves;
  const span = ([, , u, v]) => Math.hypot(u, v);
  const pitch = Math.hypot(a - x, b - z);
  const radii = span(halves[0]) + span(halves[1]);
  assert.ok(pitch - radii > 1 && pitch + radii < 7);
  // Project the centre spacing onto each unit tangent, in metres.
  for (const [, , u, v] of halves) assert.ok(Math.abs((x - a) * u + (z - b) * v) / Math.hypot(u, v) < 0.02);
 });

test('Station approaches and Faubourg du Lac stop short of both kerbs', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 for (const [cx, cz, width, count, id] of [
  [596.92, -793.71, 7, 6],
  [627.8, -812.12, 7, 6, 26211758],
  [466.56, -269.83, 5.26, 5, 160034760]
 ]) {
  const [x, z, u, v, bars] = zebras.find(([x, z]) => x === cx && z === cz);
  assert.equal(bars, count);
  assert.ok(Math.hypot(u, v) < width / 2);
  if (!id) continue;
  const [[a, b], [c, d]] = roads.find(r => r.id === id).points;
  const offset = Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b);
  assert.ok(offset + Math.hypot(u, v) < width / 2);
 }
});
