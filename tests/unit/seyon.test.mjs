import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {seyon, seyonBanks, seyonCut, seyonFloor, seyonGrades, seyonApproach} from '../../src/roads/seyon.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
const graded = seyonGrades(roads);
const mesh = seyon({height: () => 200}, () => {});
function hit(x, y, z, dx, dy, dz) {
 return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObject(mesh)[0];
}

test('Seyon has two descending bores and a continuous gallery floor', () => {
 let previous = 190.215;
 for (const id of [147233731, 1343526344, 1343526343, 865754600]) {
  const {points} = way(id);
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [a, b] = points[i];
   const steps = Math.ceil(Math.hypot(a - x, b - z) / 2);
   for (let n = 1; n <= steps; n++) {
    const u = x + ((a - x) * n) / steps,
     v = z + ((b - z) * n) / steps;
    if (v < -1981.42) continue;
    const floor = seyonFloor(u, previous + 2, v);
    assert.ok(floor < previous && previous - floor < 0.13);
    assert.ok(Math.abs(hit(u + 1, floor + 2, v, 0, -1, 0).point.y - floor) < 0.001);
    assert.ok(hit(u, floor + 2, v, 0, 1, 0).point.y - floor > 6);
    assert.equal(seyonFloor(u, floor + 7, v), undefined);
    assert.equal(seyonFloor(u, floor - 2, v), undefined);
    previous = floor;
   }
  }
 }
 assert.ok(Math.abs(previous - 91.95) < 0.05);
 assert.ok(hit(-2050, 192, -1981, 454, -98, 1862).distance < 20);
});

test('Only the gorge side opens between the bores', () => {
 for (const [x, z, y, open] of [
  [-1970, -1171, 147, false],
  [-1949, -1120, 144, true],
  [-1929, -1070, 142, false]
 ]) {
  assert.equal(!!hit(x, y, z, 1, 0, 0), !open);
  assert.ok(hit(x, y, z, -1, 0, 0).distance < 7);
 }
 assert.equal(
  graded.find(r => r.id === 1257136358),
  way(1257136358)
 );
 assert.equal(seyonApproach(way(1257136358)), way(1257136358));
 assert.ok(seyonApproach(way(43967777)).points.at(-1)[1] < -1985);
 assert.ok(seyonApproach(way(24453540)).points[0][1] > -115);
});

test('The narrow cuts stop at the crest and leave the path intact', () => {
 for (const [x, z, d, h] of [
  [-2050, -1990 + 60 / 7, -1, 190.1],
  [-1961, -1150, 1, 144],
  [-1935, -1090 + 40 / 7, -1, 140.6],
  [-1596, -130 + 80 / 7, 1, 91.8]
 ]) {
  const front = z + (d * 20) / 7;
  const p = new Float32Array([x, 0, z, x, h, front]);
  seyonBanks(p);
  assert.ok(p[1] - p[4] > 7);
  assert.ok(seyonCut(x, Math.min(front, z)));
  assert.ok(!seyonCut(x, Math.max(front, z)));
  assert.ok(!seyonCut(x - 14, Math.min(front, z)));
 }
 const path = new Float32Array(way(1257136358).points.flatMap(([x, z]) => [x, 123, z]));
 const copy = path.slice();
 seyonBanks(path);
 assert.deepEqual(path, copy);
});

test('The banks clear the flared approach across both grid diagonals', () => {
 const step = 20 / 7;
 for (const [mid, z, h, s] of [
  [-2050, -1990 + 3 * step, 190.1, -1],
  [-1595.714285714, -130 + 4 * step, 91.8, 1]
 ]) {
  for (let row = 1; row <= 2; row++) {
   const p = new Float32Array(
    Array.from({length: 7}, (_, i) => [mid + (i - 3) * step, h + 12, z + s * row * step]).flat()
   );
   seyonBanks(p);
   for (let i = 1; i < p.length; i += 3) assert.ok(Math.abs(p[i] - h + s * row * step * 0.05) < 0.001);
  }
 }
});
