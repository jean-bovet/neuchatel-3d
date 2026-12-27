import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {estApproach, estCut, estFloor, estPaths, gradeEst, tunnelEst} from '../../src/roads/tunnelEst.ts';
import {clearance, ouestJunctions} from '../../src/roads/tunnelOuest.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const paths = estPaths(g.roads);
const mesh = tunnelEst(g, {height: x => (x <= 1870 ? 6 : -1)}, () => {});
const ray = (p, d) => new Raycaster(new Vector3(...p), new Vector3(...d).normalize()).intersectObject(mesh)[0];

test('The two connectors start on the exact open Ouest sections, with no portal at Champ-Coco', () => {
 for (const [j, path] of paths.entries()) {
  const section = ouestJunctions[j + 1].at(-1);
  assert.equal(path[0], section);
  assert.deepEqual(section(), j ? [-621.19, 28.5, -161.11] : [-642.04, 28.5, -166.6]);
  const [x, y, z] = section();
  assert.equal(estFloor(x, y + 2, z), y);
  assert.equal(estCut(x, z), false);
  const [a, , b] = path[1]();
  for (const u of [-4, 0, 4]) {
   const p = section(u, 2);
   assert.ok((ray([p[0] - 1, p[1], p[2] + 0.6], [a - x, 0, b - z])?.distance ?? Infinity) > 12);
  }
 }
});

test('Both decks stay lined through every internal way join and curve out of sight', () => {
 for (const path of paths) {
  for (let i = 1; i < path.length; i++) {
   const [a, h, b] = path[i - 1](),
    [c, k, d] = path[i]();
   assert.ok(Math.abs(k - h) < 0.016 * Math.hypot(c - a, d - b));
   // A cap on a way boundary would interrupt this short forward ray.
   const length = Math.hypot(c - a, d - b);
   assert.ok((ray([a - (c - a) / length, h + 2, b - (d - b) / length], [c - a, 0, d - b])?.distance ?? Infinity) > 3);
   for (const t of [0.01, 0.5, 0.99]) {
    const x = a + t * (c - a),
     y = h + t * (k - h),
     z = b + t * (d - b);
    assert.ok(Math.abs(estFloor(x, y + 2, z) - y) < 0.01);
    assert.equal(estFloor(x, y + 7, z), undefined);
    assert.ok(Math.abs(ray([x, y + 2, z], [0, -1, 0]).point.y - y) < 0.01);
    assert.ok(Math.abs(ray([x, y + 2, z], [0, 1, 0]).point.y - y - clearance) < 0.01);
   }
  }
  const hit = ray(path.at(-1)(0, 2), [-1, 0, 0]);
  assert.ok(hit.distance > 30 && hit.distance < 220);
 }
});

test('The railway and upper road stay above the A5 and only the apron cells open', () => {
 // Intersections with tracks 35434220 and 580054988, both bores.
 for (const [x, z, deck] of [
  [-569.45, -219.06, 29.58],
  [-560.61, -226.71, 29.72],
  [-509.99, -242.48, 30.16],
  [-502.16, -249.25, 30.28]
 ]) {
  assert.ok(Math.abs(estFloor(x, deck + 2, z) - deck) < 0.01);
  assert.equal(estFloor(x, 46.8, z), undefined);
 }
 const p = new Float32Array([1870, 3, -750, 1870 + 20 / 7, 4, -750, 1850, 8, -750]);
 gradeEst(p);
 assert.ok(p[1] > -0.6 + clearance);
 assert.ok(Math.abs(p[4] + 0.715) < 0.001);
 assert.equal(p[7], 8);
 assert.equal(estFloor(1870, p[1], -746.55), undefined);
 assert.ok(estCut(1870, -750));
 assert.ok(!estCut(1870 - 20 / 7, -750));
 assert.ok(!estCut(1870 + 20 / 7, -750));
 assert.ok(!estCut(1870, -730));
 for (const id of [36784801, 1314249101]) {
  const r = g.roads.find(r => r.id === id);
  assert.equal(estApproach(r).points.at(id === 36784801 ? -1 : 0)[0], 1880);
 }
});
