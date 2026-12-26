// Run with node --experimental-strip-types --test tests/unit/funicular-route.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {carDistance, end, line, location, ratio, travel} from '../../src/moving/funicularRoute.ts';

const length = line.at(-1).length;

test('the line climbs from La Coudre to Chaumont without a step', () => {
 assert.equal(line[0].d, 0);
 assert.equal(line.at(-1).d, end);
 assert.ok(Math.abs(line[0].y - 87.6) < 0.01 && Math.abs(line.at(-1).y - 679) < 0.01);
 for (let i = 1; i < line.length; i++) {
  const a = line[i - 1],
   b = line[i],
   grade = (b.y - a.y) / (b.d - a.d);
  assert.ok(b.d > a.d && b.length > a.length);
  // The steepest part of the real line is 46 %.
  assert.ok(grade > 0 && grade < 0.5, 'grade ' + grade.toFixed(3) + ' at ' + a.d + ' m');
 }
});

test('a point along the line stays on its straight axis', () => {
 let last = location(0);
 assert.ok(Math.abs(last.y - 87.6) < 0.01);
 for (let distance = 1; distance <= length; distance++) {
  const p = location(distance);
  assert.ok(Math.abs(p.x - 2474 - ratio * (p.z + 2030)) < 1e-6, 'off the axis at ' + distance);
  assert.ok(p.y > last.y && p.z < last.z, 'not climbing north at ' + distance);
  const step = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z);
  assert.ok(step > 0.98 && step < 1.001, 'a ' + step.toFixed(3) + ' m step at ' + distance);
  last = p;
 }
});

test('the car runs between both stations, waits at each and never jumps', () => {
 const leg = travel / 4 + 16,
  dt = 0.05;
 let low = Infinity,
  high = -Infinity,
  last = carDistance(0);
 for (let t = dt; t <= 4 * leg; t += dt) {
  const d = carDistance(t);
  // Four metres a second at most.
  assert.ok(Math.abs(d - last) <= 4 * dt + 1e-6, 'a jump at ' + t.toFixed(2) + ' s');
  low = Math.min(low, d);
  high = Math.max(high, d);
  last = d;
 }
 // Nine metres of track stay behind each end of the 18 m car.
 assert.ok(Math.abs(low - 9) < 0.01 && Math.abs(high - 9 - travel) < 0.01);
 assert.ok(low - 3 >= 0 && high + 3 <= length, 'the car leaves the line');
 // Twelve seconds at the bottom, then twelve at the top.
 for (const [from, at] of [
  [leg - 12, 9],
  [2 * leg - 12, 9 + travel]
 ])
  for (let t = from; t <= from + 12; t += 0.5) assert.ok(Math.abs(carDistance(t) - at) < 1e-6);
 // The round trip repeats.
 assert.ok(Math.abs(carDistance(7) - carDistance(7 + 2 * leg)) < 1e-6);
});
