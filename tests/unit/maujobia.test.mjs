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

test('The lane below upper Maujobia stays level from its mouth to its end', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Point on lane 1154058125, a step of 1.5 m across it, swissALTI3D height
 // above 429 m LN02 (2021) and the 20 m ground there.
 for (const [[x, z], [nx, nz], height, before] of [
  [[-1293.6, -325.5], [0.75, 1.3], 145.38, 146.33],
  [[-1286.7, -329.5], [0.75, 1.3], 145.42, 146.74],
  [[-1279.7, -333.5], [0.75, 1.3], 145.88, 146.37],
  [[-1272.8, -337.5], [0.75, 1.3], 146.28, 146.54],
  [[-1265.9, -341.5], [0.75, 1.3], 146.62, 147.26],
  [[-1258.9, -345.5], [0.75, 1.3], 146.94, 148.09]
 ]) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(1) - at(-1)) < 0.2, `${x}, ${z} leans from ${at(-1)} to ${at(1)}`);
 }
 // The lane leaves the street at the street's own level.
 assert.ok(Math.abs(graded(-1304.25, -325.01, 146.27) - 146.45) < 0.25);
 // The street above keeps its surveyed level beside the lane.
 for (const [x, z, height] of [
  [-1281.4, -341, 148.95],
  [-1268, -347.7, 149.52]
 ])
  assert.ok(Math.abs(graded(x, z, 148.2) - height) < 0.2, `${x}, ${z}: ${graded(x, z, 148.2)}`);
 // The lane must not take the ground from under its downhill edge, 2.6 m out.
 for (const [x, z] of [
  [-1293.5, -334.5],
  [-1289.1, -336.9],
  [-1274.3, -344.6],
  [-1268, -347.7],
  [-1259.1, -352.2]
 ]) {
  const drop = graded(x, z, 148.2) - graded(x + 1.17, z + 2.32, 148.2);
  assert.ok(drop < 0.35, `Street edge at ${x} falls by ${drop}`);
 }
});
