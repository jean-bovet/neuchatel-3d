import test from 'node:test';
import assert from 'node:assert/strict';
import {zebras} from '../../src/roads/crossingData.ts';
import {centreLines} from '../../src/roads/centreJunctions.ts';

const inside = (x, z) => x >= -990 && x <= 1010 && z >= -990 && z <= 610;

test('Centre bar counts survive crossing regeneration and fit the shared lookup', () => {
 const counted = zebras.filter(row => row.length === 5);
 assert.equal(counted.length, 18);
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
