// node --experimental-strip-types --test tests/unit/street-grades.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

test('the top of a wall lets go of the streets beside it without a step in the ground', () => {
 // Three parallel runs: the top of a wall at 10 m, a street 8 m away at 5 m
 // and another 9 m away at 10 m.
 const run = (z, height, shelf) => ({
  kind: 'residential',
  points: [
   [0, z],
   [100, z]
  ],
  grade: [[0, height * 10, ...Array(10).fill(0)]],
  shelf
 });
 indexGrades([run(0, 10, 0.6), run(8, 5), run(9, 10)]);
 // Across the line 4 m from the wall, where it stops counting.
 assert.ok(Math.abs(graded(50, 4.00001, 7) - graded(50, 3.99999, 7)) < 0.01);
 // And everywhere else between the wall and the lower street.
 let jump = 0,
  last = graded(50, 0, 7);
 for (let z = 0.0001; z < 8; z += 0.0001) {
  const y = graded(50, z, 7);
  jump = Math.max(jump, Math.abs(y - last));
  last = y;
 }
 assert.ok(jump < 0.01, `${jump} m across 0.1 mm`);
 // The wall still holds its level, and the lower street its own.
 assert.ok(Math.abs(graded(50, 0.3, 7) - 10) < 0.01);
 assert.ok(Math.abs(graded(50, 8, 7) - 5) < 0.05);
 indexGrades([]);
});
