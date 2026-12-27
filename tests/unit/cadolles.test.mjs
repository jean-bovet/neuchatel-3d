import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

test('Cadolles keeps the drive and its return below the steep upper walk', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Metres above 429 m LN02. The last mapped drive point samples the
 // bank, so use the level just inside the forecourt at its end.
 const levels = [
  [1141513306, [167.49, 168.19]],
  [1239579704, [168.19, 168.28, 168.31, 168.5]],
  [1239579688, [168.95, 168.44, 168.31]],
  [1239579700, [168.44, 167.58]]
 ];
 for (const [id, heights] of levels) {
  const {points} = roads.find(r => r.id === id);
  points.forEach(([x, z], i) => {
   assert.ok(Math.abs(graded(x, z, 171) - heights[i]) < 0.2, `${id} point ${i}`);
  });
 }
 // The bank must still rise to the bend in the walk directly above.
 assert.ok(graded(-290.24, -1144.48, 171) > 175);
 assert.ok(graded(-288.51, -1129.23, 171) > 173);
});
