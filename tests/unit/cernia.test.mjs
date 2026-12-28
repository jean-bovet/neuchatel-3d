import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

test('The path below La Cernia keeps to its bench without moving Route de Fenin', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Each row holds a point, its swissALTI3D height above 429 m LN02 (2021,
 // 0.5 m grid) and the 20 m ground there, which must not show through.
 for (const [x, z, height, before] of [
  [-1826.7, -1669.3, 295.84, 295.5], // Path across the wooded slope.
  [-1812.6, -1703.1, 302.82, 304.65], // Upper hairpin.
  [-1802.9, -1702.2, 303.32, 305.95],
  [-1795.4, -1695.8, 304.52, 305.8],
  [-1782.8, -1668.7, 307.43, 307.45], // Mouth on Route de Fenin.
  [-1783.4, -1705.2, 308.09, 308.1], // Route de Fenin beside the path.
  [-1780.8, -1685.3, 307.72, 307.7],
  [-1675.2, -1744.2, 312.41, 312.7], // Yard road, clear of the quarry face.
  [-1671.3, -1747.2, 312.03, 314.1],
  [-1677.3, -1730.2, 313.84, 314.3] // Its short branch.
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.4, `${x}, ${z}: ${graded(x, z, before)}`);
 // The bank must not rise through the west lane, 2.6 m from the centre.
 for (const [x, z] of [
  [-1784.95, -1699.9],
  [-1783.4, -1685]
 ])
  assert.ok(graded(x, z, 305) > 307.4, `West lane at ${z}: ${graded(x, z, 305)}`);
});

test('The steep track above Plaines-Roches does not sink towards its own lower stretch', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Centre, then 2 m to each side, over the 30% climb. The survey is
 // swissALTI3D (2021, 0.5 m grid) on the centre line.
 for (const [x, z, height] of [
  [-1648.4, -1712, 322.56],
  [-1648.5, -1716, 323.86],
  [-1648.6, -1718, 324.45],
  [-1648.7, -1722, 325.85]
 ]) {
  const centre = graded(x, z, height + 0.7);
  assert.ok(Math.abs(centre - height) < 0.3, `${z}: ${centre}`);
  for (const side of [-2, 2])
   assert.ok(Math.abs(graded(x + side, z, height + 0.7) - centre) < 0.2, `Edge at ${z}: ${side}`);
 }
});

test('The track above the quarry face does not sink towards the yard road below', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 // Centre, then 3 m towards the face and 2 m uphill, which the triangles
 // under the asphalt reach. The survey is swissALTI3D (2021, 0.5 m grid).
 for (const [x, z, height] of [
  [-1659.5, -1749.8, 330.27],
  [-1660.3, -1751.7, 330.57],
  [-1661, -1753.5, 330.97]
 ]) {
  const centre = graded(x, z, height);
  assert.ok(Math.abs(centre - height) < 0.4, `${z}: ${centre}`);
  for (const side of [-3, 2]) assert.ok(Math.abs(graded(x + side, z, height) - centre) < 0.2, `Edge at ${z}: ${side}`);
 }
});

test('Route de Neuchâtel keeps its asphalt above the end of the path to its bank', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 indexGrades(roads);
 const road = roads.find(r => r.id === 375524289),
  end = roads.find(r => r.id === 967342300).points.at(-1);
 const i = road.points.findIndex(p => String(p) === String(end));
 // The path lies 16 cm above the ground and the asphalt 11.5 cm above `rim`.
 assert.ok(road.rim[i] + 0.115 > graded(...end, 284.48) + 0.16 + 0.02);
 assert.ok(Math.abs(road.rim[i] - 284.48) <= 0.05); // swissALTI3D, 2021.
});

test('Route des Plaines-Roches keeps its surveyed level through the bend at the path', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 const road = roads.find(r => r.id === 34234795);
 const bend = road.points.findIndex(([x, z]) => x === -1707.9 && z === -1675.03);
 assert.equal(road.rim[bend], 314.92); // 0.5 m survey, above the crest of the ground.
 assert.ok(road.rim.length > bend + 1);
});
