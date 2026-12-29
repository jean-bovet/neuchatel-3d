import assert from 'node:assert/strict';
import test from 'node:test';
import {addWalk, walkFloor} from '../../src/roads/raisedWalks.ts';

test('the plan squares give the same footway height as every leg', () => {
 let seed = 7;
 const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const legs = Array.from({length: 300}, () => [
  random() * 400 - 200,
  random() * 400 - 200,
  random() * 80 - 40,
  random() * 80 - 40,
  random() * 9,
  random() * 4 - 2,
  0.6 + random() * 3
 ]);
 legs.forEach(addWalk);
 let raised = 0;
 for (let i = 0; i < 20000; i++) {
  const x = random() * 480 - 240,
   z = random() * 480 - 240;
  let floor = 1;
  for (const [a, b, dx, dz, y, rise, width] of legs) {
   const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
   if (t >= 0 && t <= 1 && Math.hypot(x - a - t * dx, z - b - t * dz) <= width) floor = Math.max(floor, y + t * rise);
  }
  assert.equal(walkFloor(x, z, 1), floor);
  if (floor > 1) raised++;
 }
 assert.ok(raised > 1000);
});
