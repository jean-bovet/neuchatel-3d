import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads, terrain} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
// The 20 m ground, on the renderer's triangles.
function ground(x, z) {
 const u = (x - terrain.minX) / 20,
  v = (z - terrain.minZ) / 20,
  i = Math.min(terrain.columns - 2, Math.floor(u)),
  j = Math.floor(v),
  a = u - i,
  b = v - j;
 const at = (c, d) => terrain.heights[(j + d) * terrain.columns + i + c] - 429;
 return a + b <= 1
  ? at(0, 0) * (1 - a - b) + at(1, 0) * a + at(0, 1) * b
  : at(1, 1) * (a + b - 1) + at(1, 0) * (1 - b) + at(0, 1) * (1 - a);
}

test('The streets below the Domaine de Champréveyres follow the survey towards the model edge', () => {
 indexGrades(roads);
 // Way, point, survey height above 429 m LN02 (swissALTI3D 2021, 0.5 m grid)
 // and the direction across the way, half its width long.
 for (const [id, x, z, height, dx, dz] of [
  [375149479, 2978.2, -1993, 20.42, -1.09, 2.39], // Rue de Champréveyres
  [375149479, 2971.1, -1989.8, 20.65, -1.09, 2.39],
  [375149479, 2967.4, -1988.1, 20.76, -1.09, 2.39],
  [1199722832, 2970.7, -1912.7, 6.2, 2.04, -2.84], // Route des Gouttes d'Or
  [1199722832, 2977.2, -1917.4, 6.21, 2.04, -2.84],
  [1396655350, 2930.1, -1892.2, 6.3, 0.46, -0.65], // Its north footway
  [1396655350, 2969.2, -1920.1, 6.46, 0.46, -0.65],
  [1396655350, 2979, -1927.1, 6.5, 0.46, -0.65]
 ]) {
  const level = s => graded(x + s * dx, z + s * dz, ground(x + s * dx, z + s * dz));
  assert.ok(Math.abs(level(0) - height) < 0.15, `${id} at ${x}, ${z}: ${level(0)}`);
  const lean = Math.abs(level(1) - level(-1)) / 2 / Math.hypot(dx, dz);
  assert.ok(lean < 0.04, `${id} at ${x}, ${z} leans ${lean}`);
 }
});

test('The grades beside the Domaine de Champréveyres leave the model edge to the 20 m ground', () => {
 indexGrades(roads);
 for (let z = -2060; z <= -1880; z += 2) assert.equal(graded(2989.99, z, 7), 7, `Edge at ${z}`);
});
