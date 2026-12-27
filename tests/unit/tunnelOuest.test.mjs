import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {
 clearance,
 ouestApproach,
 ouestFloor,
 ouestJunctions,
 ouestLid,
 tunnelOuest
} from '../../src/roads/tunnelOuest.ts';
import {tunnelFloor as trainFloor} from '../../src/roads/rail.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
const mesh = tunnelOuest({height: () => 4}, () => {});
const up = new Vector3(0, 1, 0);
const down = new Vector3(0, -1, 0);
const ray = (p, dir, d = Infinity) => new Raycaster(p, dir, 0, d).intersectObject(mesh);

test('the two A5 lanes and single slip enter at separate levels with a clear line of sight', () => {
 for (const [id, h, width, length] of [
  [487824341, -2.35, 5, 82],
  [1343526356, 4.9, 5, 36],
  [37323416, 1.15, 3.3, 31]
 ]) {
  const points = way(id).points.slice();
  if (id !== 1343526356) points.reverse();
  const [[x, z], [a, b]] = points;
  const dir = new Vector3(a - x, 0, b - z).normalize();
  for (const u of [-width / 2, 0, width / 2]) {
   const p = new Vector3(x - dir.z * u, h + 2, z + dir.x * u);
   assert.ok(Math.abs(ouestFloor(p.x, p.y, p.z) - h) < 0.001);
   assert.equal(ouestFloor(p.x, h + 5, p.z), undefined);
   assert.equal(ray(p.clone().addScaledVector(dir, -8), dir, length + 8).length, 0);
   for (let d = 1; d < length; d += 2) {
    const q = p.clone().addScaledVector(dir, d);
    const floor = ouestFloor(q.x, q.y, q.z);
    assert.ok(Math.abs(ray(q, down)[0].point.y - floor) < 0.04);
    assert.ok(Math.abs(ray(q, up)[0].point.y - floor - clearance) < 0.04);
   }
  }
 }
});

test('the westbound fork joins the through carriageway without an end wall', () => {
 const [[x, z], [a, b]] = way(37323416).points;
 const dir = new Vector3(a - x, 0, b - z).normalize();
 const p = new Vector3(x, 4, z);
 assert.equal(ray(p, dir, 46).length, 0);
 for (let d = 0; d < 46; d += 0.5) {
  const q = p.clone().addScaledVector(dir, d);
  assert.ok(Number.isFinite(ouestFloor(q.x, q.y, q.z)), d);
  assert.ok(ray(q, down).length && ray(q, up).length, d);
 }
});

test('the underground exits and both Tunnel Est seams are open', () => {
 for (const [i, path] of ouestJunctions.entries()) {
  const side = i === 1 ? -1 : 1;
  for (let j = 1; j < path.length; j++) {
   const mid = u => new Vector3(...path[j - 1](u, 2)).lerp(new Vector3(...path[j](u, 2)), 0.5);
   const p = mid(0);
   assert.equal(ouestFloor(p.x, p.y, p.z), i === 0 ? 24.5 : 28.5);
   assert.equal(ray(p, mid(side).sub(p).normalize(), 6).length, 0);
   assert.ok(ray(p, mid(-side).sub(p).normalize(), 6).length);
  }
  if (!i) continue;
  const p = new Vector3(...path.at(-1)(0, 2));
  const dir = p
   .clone()
   .sub(new Vector3(...path[0](0, 2)))
   .normalize();
  assert.equal(ray(p.addScaledVector(dir, -2), dir, 4).length, 0);
 }
});

test('railway above the A5 stays distinct and the daylight section remains on the surface', () => {
 const h = trainFloor(-980, 47, 78);
 assert.ok(h > 44);
 assert.equal(ouestFloor(-980, h + 2, 78), undefined);
 assert.equal(trainFloor(-980, 25, 78), undefined);
 assert.ok(ouestFloor(-980, 25, 78) < 24);
 assert.ok(ouestLid(-1450, 776, 2) > 5);
 assert.equal(ouestLid(-1450, 790, -0.9), -0.9);
 for (const id of [37323360, 37323361, 1343526352, 1343526353]) assert.equal(ouestApproach(way(id)), way(id));
 for (const [x, z] of way(37323361).points) assert.equal(ouestFloor(x, 2, z), undefined);
});
