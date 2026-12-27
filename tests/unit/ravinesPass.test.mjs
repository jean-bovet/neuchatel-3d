import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ravinesFloor, ravinesPass, ravinesPath} from '../../src/roads/ravinesPass.ts';

const {roads, railFeatures, terrain} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
function height(x, z) {
 const u = (x - terrain.minX) / 20,
  v = (z - terrain.minZ) / 20;
 const a = u % 1,
  b = v % 1,
  n = terrain.columns;
 const h = k => terrain.heights[Math.floor(v) * n + Math.floor(u) + k] - 429;
 return a + b <= 1
  ? h(0) * (1 - a - b) + h(1) * a + h(n) * b
  : h(n + 1) * (a + b - 1) + h(1) * (1 - b) + h(n) * (1 - a);
}

test('Ravines stairs and ramp meet the existing paths and preserve both fork branches', () => {
 assert.ok(ravinesPath(464078255, 1) && ravinesPath(114189051, 1));
 assert.ok(!ravinesPath(114189051, 2) && !ravinesPath(1104398015, 1));
 assert.deepEqual(way(114189051)[1], way(1104398015).at(-1));
 let previous = height(...way(464078255)[0]);
 for (const id of [464078255, 114189053, 114189051]) {
  const [[x, z], [a, b]] = way(id);
  for (let i = 0; i <= 100; i++) {
   const h = ravinesFloor(x + ((a - x) * i) / 100, previous + 1.8, z + ((b - z) * i) / 100);
   assert.ok(Math.abs(h - previous) < 0.1);
   previous = h;
  }
 }
 assert.ok(Math.abs(previous - height(...way(114189051)[1])) < 0.1);
});

test('Both railway tracks stay above the lined passage and retain the surface camera', () => {
 for (const id of [32030607, 37136448]) {
  const [[x, z], [a, b]] = railFeatures
   .find(r => r.id === id)
   .points.filter(([x, z]) => Math.hypot(x + 2659, z - 938) < 30);
  let crossed = false;
  for (let i = 0; i <= 100; i++) {
   const u = x + ((a - x) * i) / 100,
    v = z + ((b - z) * i) / 100;
   assert.equal(ravinesFloor(u, height(u, v), v), undefined);
   if (ravinesFloor(u, 49.8, v) !== undefined) crossed = true;
  }
  assert.ok(crossed);
 }
 const mesh = ravinesPass({height}, () => {});
 const p = mesh.geometry.getAttribute('position');
 for (let i = 0; i < 4; i++) {
  const roof = p.getY(i + 12);
  assert.ok(roof - p.getY(i + 8) >= 2.54);
  assert.ok(height(p.getX(i + 12), p.getZ(i + 12)) > roof);
 }
});
