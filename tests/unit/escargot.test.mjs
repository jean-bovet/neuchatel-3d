import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {roadOffsets} from '../../src/roads/rail.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const half = 2.6; // Half the drawn width of a residential street.

test('Rue de Bourgogne turns the corner at Place de l’Escargot without folding over', () => {
 const {points, rim} = way(36288497);
 assert.equal(rim.length, points.length);
 const offsets = roadOffsets(points, half);
 // Both edges must run forward along every segment around the corner.
 for (let i = 2; i < 8; i++)
  for (const side of [-1, 1]) {
   const [x, z] = points[i - 1],
    [u, v] = points[i];
   const dx = u - x + side * (offsets[i][0] - offsets[i - 1][0]),
    dz = v - z + side * (offsets[i][1] - offsets[i - 1][1]);
   assert.ok(dx * (u - x) + dz * (v - z) > 0, `Edge ${side} turns back at ${u}, ${v}`);
  }
});

test('Points added near Place de l’Escargot stay on the mapped lines', () => {
 // Added or respaced point, between the two mapped points beside it.
 for (const [id, [x, z], [a, b], [c, d]] of [
  // This pair lies evenly about the fork: a slight kink there cuts a slit in the kerb.
  [35474177, [-2084.91, 120.05], [-2083.62, 127.96], [-2085.33, 117.43]],
  [35474177, [-2085.75, 114.81], [-2085.33, 117.43], [-2086.48, 110.26]],
  [36288497, [-2138.19, 120.61], [-2136.74, 123.69], [-2139.14, 118.6]],
  [36288497, [-2143.14, 118.72], [-2139.14, 118.6], [-2201.94, 120.44]]
 ]) {
  const at = way(id).points.map(String);
  assert.equal(at.indexOf(String([x, z])) - at.indexOf(String([a, b])), 1);
  assert.equal(at.indexOf(String([c, d])) - at.indexOf(String([x, z])), 1);
  const off = Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b);
  assert.ok(off < 0.01, `${x}, ${z} is ${off} m off the line`);
 }
});

test('Chemin des Brandards meets Rue de Bourgogne and Rue des Draizes level', () => {
 // Asphalt lies 11.5 cm above its surveyed height, 6.5 cm more where the
 // whole way carries heights, as on both streets it joins.
 const brandards = way(35474177),
  draizes = way(41993816);
 const node = brandards.points.findIndex(p => String(p) === String(way(36288497).points[0]));
 const mouth = draizes.points.findIndex(p => String(p) === String(brandards.points[0]));
 indexGrades(roads);
 const [x, z] = brandards.points[node],
  ground = graded(x, z, 93.4);
 assert.ok(brandards.rim.length < brandards.points.length);
 // The drawn 2.9 m ground lies up to 8 cm above the exact grade at the fork.
 assert.ok(Math.abs(brandards.rim[node] - (Math.max(ground, way(36288497).rim[0]) + 0.065)) < 0.09, `${ground}`);
 const [u, v] = brandards.points[0];
 assert.ok(Math.abs(brandards.rim[0] - (Math.max(graded(u, v, 92.8), draizes.rim[mouth]) + 0.065)) < 0.06);
});

test('The footway from Rue des Draizes to Rue de Bourgogne follows the survey', () => {
 indexGrades(roads);
 // Point, swissALTI3D height above 429 m LN02 (2021, 0.5 m grid, median
 // within 2 m) and the 20 m ground there, which showed through the paving.
 for (const [x, z, height, before] of [
  [-2147.9, 133.9, 94.89, 94.92],
  [-2148.7, 129, 95, 95.15],
  [-2149, 127, 95.05, 95.33]
 ])
  assert.ok(Math.abs(graded(x, z, before) - height) < 0.12, `${x}, ${z}: ${graded(x, z, before)}`);
});
