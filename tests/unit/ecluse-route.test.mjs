// Run with node --experimental-strip-types --test tests/unit/ecluse-route.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
 bank,
 carDistances,
 cuttings,
 ecluseCut,
 ecluseGrade,
 half,
 halts,
 length,
 loopSide,
 place,
 platforms,
 slope,
 trip
} from '../../src/moving/ecluseRoute.ts';

test('the line climbs from Écluse to Plan as surveyed', () => {
 // Published: 391 m operated, 110 m of rise, 38 % at the steepest.
 assert.ok(length > 380 && length < 391, length + ' m in plan');
 const rise = place(halts[3]).y - place(halts[0]).y;
 assert.ok(rise > 108 && rise < 112, rise.toFixed(1) + ' m of rise');
 let steepest = 0;
 for (let d = 12; d < length - 2; d++) {
  assert.ok(slope(d) > 0.18, 'grade ' + slope(d).toFixed(3) + ' at ' + d + ' m');
  steepest = Math.max(steepest, slope(d));
 }
 assert.ok(steepest > 0.35 && steepest < 0.385, steepest.toFixed(3));
 // Straight in plan, a little east of north.
 const a = place(0),
  b = place(length);
 assert.ok(Math.abs(b.x - a.x - 1.2) < 0.3 && Math.abs(a.z - b.z - length) < 0.1);
});

test('the cuttings replace whole squares of ground and keep the track inside', () => {
 for (const c of cuttings) {
  assert.equal((c.south + 990) % 4, 0);
  assert.equal((c.north + 990) % 4, 0);
  assert.ok(ecluseCut(-102, c.north) && ecluseCut(-98, c.south - 4));
  assert.ok(!ecluseCut(-102, c.south) && !ecluseCut(-94, c.north) && !ecluseCut(-106, c.north));
  for (let z = c.north; z <= c.south; z++) {
   const d = -340.08 - z,
    {x} = place(d);
   for (const side of [-1, 1]) {
    const wall = x + side * half(d, side);
    assert.ok(wall > -102 && wall < -94 + 0.2, 'wall at ' + wall.toFixed(2) + ', ' + d.toFixed(0) + ' m up');
   }
  }
 }
 // In the Boine cutting the west bank stands metres above the bed.
 assert.ok(bank(140, -1) - place(140).y > 4);
 // Below Plan the track runs above the garden to its east.
 assert.ok(bank(348, 1) < place(348).y);
});

test('the ground is level under the bridge and meets the track at both stations', () => {
 const t = {minX: -990, minZ: -990, columns: 501, heights: Array(501 * 401).fill(429 + 300)};
 const at = (x, z) => t.heights[((z + 990) / 4) * 501 + (x + 990) / 4] - 429;
 t.heights[((-670 + 990) / 4) * 501 + (-102 + 990) / 4] = 429 + 110;
 t.heights[((-670 + 990) / 4) * 501 + (-94 + 990) / 4] = 429 + 108;
 ecluseGrade(t);
 assert.equal(at(-98, -670), 109);
 assert.ok(Math.abs(at(-98, -346) - place(5.92).y + 0.2) < 0.01);
 assert.ok(at(-98, -722) < place(381.92).y);
 const before = [...t.heights];
 ecluseGrade(t);
 assert.deepEqual(t.heights, before);
});

test('the two cars share one cable, stop at both halts and cross in the loop', () => {
 assert.deepEqual(carDistances(0), [halts[0], halts[3]]);
 let last = carDistances(0),
  crossed = 0;
 const stopped = new Set();
 for (let t = 0.1; t < 2 * trip; t += 0.1) {
  const now = carDistances(t);
  assert.ok(Math.abs(now[0] + now[1] - halts[0] - halts[3]) < 1e-9);
  // Never faster than 4 m/s, and never a jump.
  assert.ok(Math.abs(now[0] - last[0]) <= 0.4 + 1e-9, 'at ' + t.toFixed(1) + ' s');
  if (now[0] === last[0]) stopped.add(Math.round(now[0]));
  if ((now[0] - now[1]) * (last[0] - last[1]) < 0) {
   crossed++;
   // They pass 3.8 m apart, in the tunnel between Boine and Côte.
   assert.ok(now[0] > platforms[0] + 20 && now[0] < platforms[1] - 20);
   assert.ok(2 * loopSide(now[0]) > 3.5);
  }
  last = now;
 }
 assert.equal(crossed, 2);
 assert.deepEqual(
  [...stopped].sort((a, b) => a - b),
  halts
 );
 assert.deepEqual(carDistances(2 * trip), carDistances(0));
 // Where one car stands at Boine, the other stands at Côte.
 assert.deepEqual(halts.slice(1, 3), platforms);
 assert.equal(halts[1] + halts[2], halts[0] + halts[3]);
 // Outside the loop both cars use the same rails.
 assert.equal(loopSide(150), 0);
 assert.equal(loopSide(240), 0);
});
