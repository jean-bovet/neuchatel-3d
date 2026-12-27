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
 const counted = zebras.filter(row => row.length === 5);
 assert.equal(counted.length, 21);
 assert.deepEqual(
  counted.filter(([x]) => x === 15.75 || x === 23.5).map(([, , u, , n]) => [Math.sign(u), n]),
  [
   [1, 5],
   [-1, 6]
  ]
 );
 for (const [x, z, u, v, count = 0] of zebras) {
  const radius = Math.hypot(u, v);
  assert.ok(radius > 0 && radius <= 6);
  const packed = Math.fround(16 * count + u);
  assert.equal(Math.round(packed / 16) || 0, count);
  assert.ok(Math.abs(packed - count * 16 - u) < 0.001);
  if (!count) continue;
  assert.ok(inside(x, z));
  assert.ok(Number.isInteger(count) && (2 * radius) / count > 0.85 && (2 * radius) / count < 1.25);
 }
});

test('Paint stays in the centre and yield teeth fit between endpoints', () => {
 for (const [x, z, a, b, width, teeth = 0] of centreLines) {
  assert.ok(inside(x, z) && inside(a, b));
  assert.ok(Math.abs(width) > 0 && Math.abs(width) < 1);
  assert.ok(Math.hypot(a - x, b - z) > teeth * width);
 }
});

test('Premier-Mars keeps the nose clear and the station bars stop before the kerb', () => {
 const halves = zebras.filter(([x, z]) => x > 856 && x < 859 && z > -461 && z < -457);
 assert.equal(halves.length, 2);
 const [[x, z], [a, b]] = halves;
 const span = ([, , u, v]) => Math.hypot(u, v);
 const pitch = Math.hypot(a - x, b - z);
 const radii = span(halves[0]) + span(halves[1]);
 assert.ok(pitch - radii > 1 && pitch + radii < 7);
 // Project the centre spacing onto each unit tangent, in metres.
 for (const [, , u, v] of halves) assert.ok(Math.abs((x - a) * u + (z - b) * v) / Math.hypot(u, v) < 0.02);
 const station = zebras.find(([x, z]) => x === 596.92 && z === -793.71);
 assert.ok(station && span(station) < 3.4);
});
