import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, hasGrade, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// swissALTI3D 2021 above 429 m LN02 along the garage roofs the lanes cross.
for (const [id, height] of [
 [1590066077, 62],
 [-1590066079, 63.34]
])
 test(`The paving ${id} keeps the level of its garage roof to its end`, () => {
  const {points, rim} = way(id);
  assert.equal(rim?.length, points.length);
  for (const h of rim) assert.ok(Math.abs(h - height) < 0.1, `${h}, survey ${height}`);
 });

test('The ground is level under the end of the first garage lane', () => {
 for (const [x, z] of way(1590066077).points.slice(2)) assert.ok(Math.abs(graded(x, z, 59) - 62) < 0.05, `${x} ${z}`);
});

test('The second garage lane runs under the paving of its whole roof', () => {
 const lane = way(1590066078),
  roof = way(-1590066079);
 const [[x, z], [u, v]] = roof.points,
  length = Math.hypot(u - x, v - z);
 for (const [a, b] of lane.points.slice(2)) {
  const along = ((a - x) * (u - x) + (b - z) * (v - z)) / length,
   across = ((a - x) * (z - v) + (b - z) * (u - x)) / length;
  assert.ok(along > 0 && along < length && Math.abs(across) < roof.width / 2 - 1.7);
 }
 // From the street it keeps the level of the roof, so that Rue des Berthoudes
 // stays where it is. Its end is lower, or its kerbs would show on the paving.
 assert.deepEqual(lane.rim.slice(0, 2), [63.3, 63.3]);
 assert.ok(lane.rim[2] <= 63 && lane.rim[2] > 62.5);
});

test('Faces close the open edges of the second garage roof', () => {
 const {points, rim} = way(-1590066078),
  roof = way(-1590066079);
 const [[x, z], [u, v]] = roof.points,
  length = Math.hypot(u - x, v - z);
 const local = points.map(([a, b]) => [
  ((a - x) * (u - x) + (b - z) * (v - z)) / length,
  ((a - x) * (z - v) + (b - z) * (u - x)) / length
 ]);
 // The west side and the end above the footway, 0.8 m either side of the record.
 const [, corner, far, last] = local;
 for (const [, across] of [corner, far]) assert.ok(Math.abs(across - roof.width / 2 + 0.9) < 0.05);
 for (const [along] of [far, last]) assert.ok(length - along > 0.8 && length - along < 1);
 assert.ok(Math.abs(last[1] + roof.width / 2) < 0.05);
 // Under the paving, or its edge would show on it.
 for (const h of rim) assert.ok(h <= roof.rim[0] - 0.19 && h > 63);
});

test('The footway below the garages follows the survey', () => {
 // swissALTI3D 2021 (0.5 m) on its centreline.
 for (const [x, z, height] of [
  [2716.5, -1997.3, 54.36],
  [2725.5, -2001.7, 54.49],
  [2734, -2007, 54.55],
  [2742.5, -2012.2, 54.64],
  [2749.6, -2011.3, 54.62]
 ])
  assert.ok(Math.abs(graded(x, z, 59) - height) < 0.15, `${x} ${z}: ${graded(x, z, 59)}, survey ${height}`);
});

test('The garage lanes leave the ground of the street and footway alone', () => {
 // Rue des Berthoudes at the mouth of the second lane keeps the outer grid.
 assert.equal(hasGrade(2725.55, -2038.35), false);
 const spots = [37139675, 1590066076, 1590066079, 1353881836].flatMap(id => way(id).points);
 const levels = () => spots.map(([x, z]) => graded(x, z, 58));
 const now = levels();
 indexGrades(roads.filter(r => r.id !== 1590066077 && r.id !== 1590066078));
 assert.deepEqual(now, levels());
 indexGrades(roads);
});
