import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {portRoulant, roulantApproach, roulantFloor} from '../../src/roads/portRoulant.ts';
import {tunnelFloor as trainFloor} from '../../src/roads/rail.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
const [[x, z], [a, b]] = way(37323360).points;
const length = Math.hypot(a - x, b - z);
const axis = new Vector3(a - x, 0, b - z).normalize();
const at = (d, u = 0) => new Vector3(x + axis.x * d - axis.z * u, 0, z + axis.z * d + axis.x * u);
const mesh = portRoulant({height: () => 4}, () => {});
const hit = (p, dy) => new Raycaster(p, new Vector3(0, dy, 0)).intersectObject(mesh)[0];

test('Port-Roulant keeps the two-lane road below the crossing and clear of rail floors', () => {
 for (const u of [-2, 0, 2]) {
  for (let d = 0.1; d < length; d += 0.5) {
   const p = at(d, u);
   const h = roulantFloor(p.x, 0, p.z);
   assert.ok(h >= -2.21 && h <= -2.06);
   // The centre ray can strike a painted dash before the pavement.
   const down = new Raycaster(p, new Vector3(0, -1, 0)).intersectObject(mesh);
   assert.ok(down.some(hit => Math.abs(hit.point.y - h) < 0.001));
   assert.ok(Math.abs(hit(p, 1).point.y - h - 4.85) < 0.001);
   assert.equal(trainFloor(p.x, 0, p.z), undefined);
   assert.equal(roulantFloor(p.x, 4.3, p.z), undefined);
  }
  for (const sign of [-1, 1]) {
   const ray = new Raycaster(at(sign === 1 ? -10 : length + 10, u), axis.clone().multiplyScalar(sign), 0, length + 20);
   assert.equal(ray.intersectObject(mesh).length, 0);
  }
 }
});

test('Port-Roulant rejoins both ways in daylight, leaving the city tunnel approach in place', () => {
 for (const [id, index, d] of [
  [35406654, -1, -60],
  [37323361, 0, 120]
 ]) {
  const [px, pz] = roulantApproach(way(id)).points.at(index);
  assert.ok(at(d).distanceTo(new Vector3(px, 0, pz)) < 0.001);
  const p = at(d / 2 + (d > 0 ? length / 2 : 0));
  assert.equal(hit(p, 1), undefined);
  assert.ok(hit(p, -1));
 }
 assert.deepEqual(roulantApproach(way(37323361)).points.slice(2), way(37323361).points.slice(2));
 for (const id of [1343526362, 487824341, 35534914, 37323362, 1150175693])
  assert.equal(roulantApproach(way(id)), way(id));
 assert.equal(roulantFloor(...at(145).toArray()), undefined);
 assert.equal(roulantFloor(...at(32, 6).toArray()), undefined);
});
