import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
indexGrades(roads);

// Point, half a road width across, swissALTI3D height of the road above 429 m
// LN02 (2021, 0.5 m grid) and the ground of the 20 m grid there.
const check = rows => {
 for (const [[x, z], [nx, nz], height, before] of rows) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(1) - at(-1)) < 0.35, `${x}, ${z} leans from ${at(-1)} to ${at(1)}`);
 }
};

test('Chemin Henri-Spinner leaves Maujobia on the level road, not on the bank', () => {
 check([
  [[-1370.4, -287.7], [2.04, -0.14], 136.59, 136.5],
  [[-1374.3, -295.5], [0.45, -2], 137.7, 138.4],
  [[-1379.1, -296.6], [0.45, -2], 138, 139.1],
  [[-1389, -296.9], [-0.05, -2.05], 138.7, 139.9],
  [[-1403.9, -298.6], [0.4, -2.01], 140.76, 140.6]
 ]);
});

test('Chemin de Maujobia stays level above the Spinner junction', () => {
 check([
  [[-1355.8, -291.4], [1.31, 2.25], 138.14, 138.3],
  [[-1347.2, -296.4], [1.31, 2.25], 139.48, 140.2],
  [[-1338.5, -301.5], [1.31, 2.25], 140.81, 140.6],
  // The twisted 20 m square beyond would lift the street if the grade ended
  // before it.
  [[-1319.3, -314.1], [1.53, 2.1], 143.96, 144.34]
 ]);
});

test('The woodland path meets Chemin Henri-Spinner on one point', () => {
 const way = id => roads.find(r => r.id === id);
 assert.deepEqual(way(282511427).points.at(-1), way(39529525).points[4]);
 assert.equal(way(39529525).rim.length, way(39529525).points.length);
 const [x, z] = way(39529525).points[4];
 const level = graded(x, z, 139.8);
 assert.ok(Math.abs(level - 139.35) < 0.2, String(level));
});
