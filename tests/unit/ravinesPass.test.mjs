import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ravinesBank, ravinesFloor, ravinesPass, ravinesPath} from '../../src/roads/ravinesPass.ts';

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
const surface = (x, z) => ravinesBank(x, z) ?? height(x, z);
const tracks = [32030607, 37136448].map(id =>
 railFeatures.find(r => r.id === id).points.filter(([x, z]) => Math.hypot(x + 2659, z - 938) < 30)
);

test('Ravines stairs and ramp meet the existing paths and preserve both fork branches', () => {
 assert.ok(ravinesPath(464078255, 1) && ravinesPath(114189051, 1));
 assert.ok(!ravinesPath(114189051, 2) && !ravinesPath(1104398015, 1));
 assert.deepEqual(way(114189051)[1], way(1104398015).at(-1));
 let previous = height(...way(464078255)[0]);
 for (const id of [464078255, 114189053, 114189051]) {
  const [[x, z], [a, b]] = way(id);
  for (let i = 0; i <= 300; i++) {
   const h = ravinesFloor(x + ((a - x) * i) / 300, previous + 1.8, z + ((b - z) * i) / 300);
   assert.ok(Math.abs(h - previous) < 0.1);
   previous = h;
  }
 }
 assert.ok(Math.abs(previous - height(...way(114189051)[1])) < 0.1);
});

test('Both mouths stand at the surveyed swissTLM3D levels with walking headroom', () => {
 const [[x, z], [a, b]] = way(114189053);
 const north = ravinesFloor(x, 0, z + 0.001),
  south = ravinesFloor(a, 0, b - 0.001);
 assert.ok(Math.abs(north + 429 - 478.62) < 0.01 && Math.abs(south + 429 - 478.189) < 0.01);
 const grade = (north - south) / Math.hypot(a - x, b - z);
 assert.ok(grade > 0.03 && grade < 0.04);
 const mesh = ravinesPass({height}, () => {});
 const p = mesh.geometry.getAttribute('position');
 // Two walls, then the floor and the soffit of the covered run.
 for (let i = 0; i < 4; i++) assert.ok(Math.abs(p.getY(i + 12) - p.getY(i + 8) - 2.5) < 0.01);
});

test('Both railway tracks stay above the lined passage and retain the surface camera', () => {
 for (const [[x, z], [a, b]] of tracks) {
  const l = Math.hypot(a - x, b - z),
   nx = ((b - z) / l) * 1.36,
   nz = ((x - a) / l) * 1.36;
  let crossed = false;
  for (let i = 0; i <= 100; i++) {
   const u = x + ((a - x) * i) / 100,
    v = z + ((b - z) * i) / 100;
   // The camera stands 1.8 m above the ground. The abutment leaves the
   // ground under the ballast alone, so the bed keeps its level.
   assert.equal(ravinesFloor(u, height(u, v) + 1.8, v), undefined);
   for (const s of [-1, 0, 1]) assert.equal(ravinesBank(u + s * nx, v + s * nz), undefined);
   const floor = ravinesFloor(u, 49.8, v);
   if (floor === undefined) continue;
   crossed = true;
   // The bed lies at least 12 cm above the highest ground across its gauge.
   assert.ok(floor + 2.5 < Math.max(...[-1, 0, 1].map(s => height(u + s * nx, v + s * nz))) + 0.12);
  }
  assert.ok(crossed);
 }
});

test('The ground or the abutment covers the soffit wherever the ballast does not', () => {
 const [[x, z], [a, b]] = way(114189053);
 const from = ([[x, z], [a, b]]) => {
  const l = Math.hypot(a - x, b - z);
  return (u, v) => Math.abs((u - x) * (b - z) - (v - z) * (a - x)) / l;
 };
 const [first, second] = tracks.map(from);
 let bank = 0;
 for (let i = 1; i < 240; i++)
  for (const w of [-0.99, 0, 0.99]) {
   const u = x + ((a - x) * i) / 240 + w,
    v = z + ((b - z) * i) / 240;
   const roof = ravinesFloor(u, 0, v) + 2.5;
   if (ravinesBank(u, v)) bank++;
   // Under the 1.35 m ballast on either side of an axis, or its 1.78 m shoulder.
   if (first(u, v) < 1.35 || second(u, v) < 1.78) continue;
   assert.ok(surface(u, v) > roof + 0.05);
  }
 assert.ok(bank > 150);
 // The abutment stops short of the mapped steps east of the mouth.
 for (const [u, v] of way(1104398017)) assert.equal(ravinesBank(u - 0.8, v), undefined);
});
