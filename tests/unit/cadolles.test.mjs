import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {cadolles, cadollesWall} from '../../src/roads/cadolles.ts';

test('the Cadolles fork keeps the surveyed bench under the drive and crossing spur', () => {
 // The merged ground triangles used to protrude through both surfaces.
 // Probe the camera hits from the lower walk, with the old bank behind.
 assert.equal(cadolles.open, false);
 const bed = (x, z) => cadolles.shape(x, z, 171);
 assert.ok(bed(-298.26, -1135.86) < 168.48);
 assert.ok(bed(-297.74, -1135.03) < 168.51);
 assert.ok(bed(-300.52, -1136.08) < 168.39);
 assert.ok(bed(-292.95, -1142) < 168.6);
 assert.ok(cadolles.shape(-291.45, -1142, 175.5) > 175);
 assert.equal(bed(-290, -1142), 171);
});

test('the Cadolles retaining face stays between the forecourt and the upper walks', () => {
 const batch = {positions: [], colors: [], edges: [], indices: []};
 cadollesWall(batch);
 const {positions, colors, edges, indices} = batch;
 assert.equal(positions.length, colors.length);
 assert.equal(positions.length / 3, edges.length / 2);
 assert.ok(indices.length && indices.every(i => i >= 0 && i < positions.length / 3));
 for (let i = 0; i < positions.length; i += 3) {
  const x = positions[i],
   z = positions[i + 2];
  if (z >= -1143 && z <= -1129) assert.ok(x >= -293 && x < -291);
 }
});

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
