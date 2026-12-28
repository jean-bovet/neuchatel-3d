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
 [1590066078, 63.34]
])
 test(`Garage lane ${id} keeps the level of its roof to its end`, () => {
  const {points, rim} = way(id);
  assert.equal(rim?.length, points.length);
  for (const h of rim) assert.ok(Math.abs(h - height) < 0.1, `${h}, survey ${height}`);
 });

test('The ground is level under the end of the first garage lane', () => {
 for (const [x, z] of way(1590066077).points.slice(2)) assert.ok(Math.abs(graded(x, z, 59) - 62) < 0.05, `${x} ${z}`);
});

test('A face closes the end of the second garage lane', () => {
 const end = way(1590066078).points.at(-1),
  {points, rim} = way(-1590066078);
 const [[a, b], [c, d]] = points,
  length = Math.hypot(c - a, d - b);
 // Across the whole width of the lane, 1.7 m on either side.
 assert.ok(Math.abs(length - 3.4) < 0.05);
 assert.ok(Math.abs(Math.hypot((a + c) / 2 - end[0], (b + d) / 2 - end[1]) - 0.9) < 0.05);
 // Just under the asphalt, or its edge would show on the lane.
 for (const h of rim) assert.ok(h < 63.3 && h > 63);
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
