import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

test('Maujobia keeps the street above the level service lane and the path on its bench', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Each row holds a point, its swissALTI3D height above 429 m LN02 (2021,
 // 0.5 m grid) and the 20 m ground there, which must not show through.
 for (const [x, z, height, before] of [
  [-1428.3, -247.4, 124.5, 124.6], // Street below the path.
  [-1406.8, -260, 128.64, 128.7], // Shared mouth.
  [-1389.8, -270.6, 132.07, 132.5], // Street above the lane.
  [-1377.1, -278.7, 134.7, 134.9],
  [-1394.1, -260.5, 128.05, 129.1], // Lane at the foot of the bank.
  [-1379.7, -264.6, 127.41, 129.6],
  [-1360.5, -270.1, 127.39, 129.4],
  [-1437, -262.2, 124.6, 126], // Path, on the bench beside the bank.
  [-1427.2, -257.3, 125.63, 125.7]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.25, `${x}, ${z}: ${graded(x, z, before)}`);
 // Across the lane, 1.7 m to each side of the centre.
 for (const [x, z] of [
  [-1379.7, -264.6],
  [-1360.5, -270.1]
 ]) {
  const tilt = graded(x + 0.46, z + 1.64, 129) - graded(x - 0.46, z - 1.64, 131);
  assert.ok(Math.abs(tilt) < 0.1, `Lane tilt at ${x}: ${tilt}`);
 }
});
