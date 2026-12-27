import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {champCocoRamps, gradeRamps, rampCut, rampFloor} from '../../src/roads/champCocoRamps.ts';
import {ouestJunctions, tunnelOuest} from '../../src/roads/tunnelOuest.ts';
import {tunnelEst} from '../../src/roads/tunnelEst.ts';

const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const height = (x, z) => terrain.heights[((z + 990) / 4) * 501 + (x + 990) / 4] - 429;
gradeRamps(terrain);
const ramps = champCocoRamps({height}, () => {}),
 trunk = tunnelOuest({height: () => 4}, () => {});
const vector = p => new Vector3(...p);
const ray = (p, d) => new Raycaster(p, d).intersectObjects([ramps, trunk])[0];
const mouths = [
 [-842, 27.45, -10.94],
 [-758, 31.55, -116.25],
 [-702, 31.22, -109.09]
];

test('The three ramp decks and soffits share every open A5 edge', () => {
 const pos = ramps.geometry.attributes.position;
 const vertices = Array.from({length: pos.count}, (_, i) => new Vector3().fromBufferAttribute(pos, i));
 for (const [i, sections] of ouestJunctions.entries()) {
  const side = i === 1 ? -1 : 1;
  assert.deepEqual(
   sections.map(f => f()[0]),
   [
    [-900.49, -880.02, -862],
    [-727.28, -642.04],
    [-690.22, -621.19]
   ][i]
  );
  for (const lift of [0, 4.85]) {
   const edge = sections.map(f => vector(f(side * 5, lift)));
   for (const p of edge) assert.ok(vertices.some(v => v.distanceTo(p) < 0.00005));
  }
  for (let j = 1; j < sections.length; j++) {
   const mid = u => vector(sections[j - 1](u, 1.8)).lerp(vector(sections[j](u, 1.8)), 0.5);
   const dir = mid(side * 5)
    .sub(mid(0))
    .normalize();
   for (const sign of [1, -1]) {
    const p = mid(side * 5).addScaledVector(dir, sign * 0.2);
    assert.ok(Math.abs(ray(p, new Vector3(0, -1, 0)).distance - 1.8) < 0.001);
    assert.ok(Math.abs(ray(p, new Vector3(0, 1, 0)).distance - 3.05) < 0.001);
    assert.ok(ray(p, dir.clone().multiplyScalar(-sign)).distance > 0.8);
   }
  }
 }
});

test('All three approaches look into a continuous lining across both A5 tunnels', () => {
 const g = JSON.parse(readFileSync('public/data/geography.json'));
 const east = tunnelEst(g, {height: () => 6}, () => {});
 const eyes = [
  [-832, 29.63, -16.7],
  [-772, 33.73, -109],
  [-718, 33.32, -99.7]
 ];
 for (const [i, mouth] of mouths.entries()) {
  const eye = vector(eyes[i]);
  for (let u = -3; u <= 3; u += 0.5) {
   for (let h = 0.25; h < 4.85; h += 0.5) {
    const direction = vector(mouth)
     .add(new Vector3(0, h, u))
     .sub(eye)
     .normalize();
    assert.ok(new Raycaster(eye, direction).intersectObjects([ramps, trunk, east]).length, `Ramp ${i} at ${u}, ${h}`);
   }
  }
 }
});

test('Ramp camera follows the skew pavement, leaving roads and rail above alone', () => {
 for (const [i, mouth] of mouths.entries()) {
  const [x] = mouth,
   front = x + (i ? -4 : 4);
  const c = [-14, -114, -106][i];
  assert.ok(rampCut(Math.min(front, x), c));
  assert.ok(height(x, c) - height(front, c) > 5);
  const near = ouestJunctions[i][i ? 0 : 2];
  const end = vector(near(i === 1 ? -8.5 : 8.5));
  const axis = end.clone().sub(vector(mouth));
  const eye = vector(mouth).add(new Vector3(0, 1.8, 0));
  const visible = ray(eye, axis.clone().normalize());
  assert.ok(!visible || visible.distance > axis.length());
  for (let k = 1; k < 100; k++) {
   const p = vector(mouth).lerp(end, k / 100);
   p.y += 1.8;
   const h = rampFloor(...p.toArray());
   assert.ok(Math.abs(ray(p, new Vector3(0, -1, 0)).point.y - h) < 0.001);
   assert.ok(Math.abs(ray(p, new Vector3(0, 1, 0)).point.y - h - 4.85) < 0.001);
   assert.equal(rampFloor(p.x, h + 5, p.z), undefined);
   assert.equal(rampFloor(p.x, 46, p.z), undefined);
  }
 }
 for (let x = -902; x <= -614; x += 4)
  for (let z = -174; z <= 34; z += 4) {
   if (!rampCut(x, z) && !rampCut(x - 4, z)) assert.equal(rampFloor(x, height(x, z) + 1.8, z), undefined);
  }
 assert.equal(rampFloor(-674, 33, -88.92), undefined);
});
