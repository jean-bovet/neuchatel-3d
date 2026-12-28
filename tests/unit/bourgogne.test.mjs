import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

// Point, distance across to each side, swissALTI3D height above 429 m LN02
// (2021, 0.5 m grid) and the ground of the 20 m grid there.
const check = rows => {
 indexGrades(roads);
 for (const [[x, z], [nx, nz], height, before] of rows) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(1) - at(-1)) < 0.25, `${x}, ${z} leans from ${at(-1)} to ${at(1)}`);
 }
};

test('Rue de Bourgogne stays level across its upper bend', () => {
 check([
  [[-2214.02, -19.6], [2.6, 0.35], 113.37, 115.6],
  [[-2212.8, -23.17], [2.13, 1.5], 113.73, 116],
  [[-2205.8, -26.78], [0.71, 2.5], 114.55, 116],
  [[-2198.1, -28.96], [0.71, 2.5], 115, 116.3]
 ]);
});

test('The lane below Rue de Bourgogne stays level to its end', () => {
 check([
  [[-2175.6, -7.6], [0.47, 1.63], 110.02, 110.1],
  [[-2169.8, -9.29], [0.47, 1.63], 110.07, 110.3]
 ]);
});

test('The parking lane above the bend keeps its level at the edge of the wall', () => {
 const {points, rim} = way(983015306);
 assert.equal(rim.length, points.length);
 // The survey gives 116.3 to 116.4 m over the last 20 m.
 for (const height of rim.slice(-3)) assert.equal(height, 116.3);
});
