import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {DoubleSide, Raycaster, Vector3} from 'three';
import {favargeApproach, favargeCut, favargeDeck, favargeFloor, favargePath} from '../../src/roads/favargePath.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
function sample(points, visit) {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   dx = points[i][0] - x,
   dz = points[i][1] - z;
  const n = Math.ceil(Math.hypot(dx, dz) * 10);
  for (let k = 0; k <= n; k++) visit(x + (dx * k) / n, z + (dz * k) / n);
 }
}

test('Favarge hands off from the Sordet driveway to the crossing along the mapped footway', () => {
 const drive = way(1589598881),
  path = way(37300264);
 const join = favargeApproach(drive).points.at(-1);
 assert.deepEqual(drive.points.at(-1), path.points[0]);
 assert.ok(way(37300265).points.some(p => String(p) === String(path.points.at(-1))));
 let last = 69.16;
 sample([join, ...path.points], (x, z) => {
  if (x > 2290) return;
  const h = favargeFloor(x, last + 1.8, z);
  assert.ok(Math.abs(h - last) < 0.05, `${x} ${z} ${last} → ${h}`);
  last = h;
 });
 assert.ok(Math.abs(last - 65.45) < 0.1, String(last));
 assert.ok(favargeCut(2270, -1790));
 assert.ok(favargeCut(2270, -1810, 1, 7));
 assert.ok(!favargeCut(2290, -1790));
});

test('Avenue and both flanking footways stay above the clear pedestrian bore', () => {
 const mesh = favargePath({height: () => 70}, () => {});
 assert.equal(mesh.material.side, DoubleSide);
 for (const id of [1482485270, 373752973, 1482453365]) {
  let hits = 0;
  sample(way(id).points, (x, z) => {
   const h = favargeFloor(x, 68, z);
   if (h === undefined) return;
   const deck = favargeDeck(x, z);
   assert.ok(deck > h + 2.7);
   assert.equal(favargeFloor(x, deck, z), undefined);
   const ray = new Raycaster(new Vector3(x, h + 1.8, z), new Vector3(0, 1, 0));
   // The floor drops 0.67 m further than the roof over the 13.6 m bore.
   const s = (x - 2277.28 + z + 1790.91) * Math.SQRT1_2;
   assert.ok(Math.abs(ray.intersectObject(mesh)[0].distance - 0.65 - (0.67 * s) / 13.6) < 0.001);
   hits++;
  });
  assert.ok(hits > 20, String(id));
 }
 for (const side of [-0.75, 0, 0.75]) {
  const p = new Vector3(2277.28 + side, 69, -1790.91 + 0.1 - side);
  const ray = new Raycaster(p, new Vector3(1, -0.06, 1).normalize(), 0, 13.4);
  assert.deepEqual(ray.intersectObject(mesh), []);
 }
});

test('The separate Favarge road underpass and railway keep their own levels', () => {
 for (const way of [
  roads.find(r => r.id === 60690652),
  ...railFeatures.filter(r => [37300268, 37300270, 1150954567, 1150954569, 1150954582, 1150954584].includes(r.id))
 ]) {
  assert.equal(favargeApproach(way), way);
  sample(way.points, (x, z) => {
   assert.equal(favargeFloor(x, 48, z), undefined);
   assert.equal(favargeDeck(x, z), undefined);
  });
 }
});
