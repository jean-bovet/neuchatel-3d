import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

test('Chemin Gabriel and its yard stop just inside the edge of the ground', () => {
 assert.equal(roads.filter(r => r.id === 35474168).length, 1);
 // Way and half width, pavement included. Beyond x = -2990 a road would lie far below the regional ground.
 for (const [id, half] of [
  [51870993, 3.75],
  [35474168, 2]
 ]) {
  const [[x, z], [u, v]] = way(id).points;
  const corner = x - (half * Math.abs(v - z)) / Math.hypot(u - x, v - z);
  assert.ok(Math.abs(corner + 2989.9) < 0.02, `${id}: ${corner}`);
 }
 assert.equal(way(35474168).width, 4);
});

test('Their grades stay inside the model', () => {
 // A level strip and its bank that cross x = -2990 would land in the wrong square.
 for (const id of [51870993, 35474168]) {
  const {points, grade, shelf} = way(id);
  const [[x, z], [u, v]] = points;
  const west = x + (grade[0][0] * (u - x)) / Math.hypot(u - x, v - z);
  assert.ok(west - (shelf?.[0] ?? 5.6) - 3.5 >= -2990, String(id));
 }
});

test('The ground follows the survey under the yard and the street above it', () => {
 indexGrades(roads);
 // Point, swissALTI3D height (2021) in metres above 429 m LN02, and the 20 m ground there.
 for (const [x, z, height, before] of [
  [-2983.39, 53.48, 148.71, 149.2],
  [-2973.87, 56.53, 147.71, 148.7],
  [-2963.96, 57.48, 146.98, 148.4],
  [-2954.01, 56.58, 146.57, 148.0],
  [-2944.08, 55.42, 146.27, 147.5],
  [-2975, 26.88, 153.29, 154.5]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.2, `${x}, ${z}: ${graded(x, z, before)}`);
});
