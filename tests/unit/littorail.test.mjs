import test from 'node:test';
import assert from 'node:assert/strict';
import {service} from '../../src/moving/littorailMotion.ts';
import {port, champ, evole, pury, bayStart, gradeLittorail, west} from '../../src/moving/littorailRoute.ts';
import {readFileSync} from 'node:fs';

test('western ballast clears the rendered triangles without moving the lake or district', () => {
 const {terrain: t} = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const original = t.heights.slice();
 gradeLittorail(t);
 t.heights.forEach((h, i) => {
  if (h === original[i]) return;
  const x = t.minX + (i % t.columns) * 20,
   z = t.minZ + Math.floor(i / t.columns) * 20;
  assert.ok(!t.waterMask[i] && x >= -1850 && x < -990 && z >= 410 && z <= 1070);
  assert.ok(h < original[i] && original[i] - h < 2.4);
 });
 // Match the rendered diagonal, including the submerged shore corners.
 const height = i => (t.waterMask[i] ? Math.min(428.3, t.heights[i]) : t.heights[i]);
 for (let d = 0; d < west.getLength(); d += 0.25) {
  const f = d / west.getLength(),
   p = west.getPointAt(f),
   a = west.getTangentAt(f);
  if (p.x > -990) break;
  for (const side of [-1.8, -1.22, 0, 1.22, 1.8]) {
   const u = (p.x - side * a.z - t.minX) / 20,
    v = (p.z + side * a.x - t.minZ) / 20;
   const x = u % 1,
    z = v % 1,
    n = t.columns,
    i = Math.floor(u) + n * Math.floor(v);
   const ground =
    x + z <= 1
     ? height(i) * (1 - x - z) + height(i + 1) * x + height(i + n) * z
     : height(i + n + 1) * (x + z - 1) + height(i + n) * (1 - x) + height(i + 1) * (1 - z);
   const gap = 429 + p.y - ground;
   assert.ok(gap > 0.3 && gap < 3, 'ballast clearance at ' + d);
  }
 }
});

test('live service dwells, reverses at the limits and rejoins the ambient pose', () => {
 const move = service(port, champ, evole, pury),
  pose = bayStart + 100;
 for (const eastbound of [true, false]) {
  const start = move(0, pose, eastbound);
  const first = move(0.05, pose, eastbound);
  assert.ok(Math.abs(first.distance - start.distance) < 0.56);
  assert.equal(first.forward, eastbound);
  let previous = first.distance;
  const rests = new Map();
  for (let i = 0; i < 11000; i++) {
   const {distance} = move(0.05, pose, eastbound);
   assert.ok(distance >= port && distance <= pury);
   assert.ok(Math.abs(distance - previous) < 0.551);
   if (distance === previous) rests.set(distance, (rests.get(distance) ?? 0) + 1);
   previous = distance;
  }
  assert.deepEqual(
   [...rests.keys()].sort((a, b) => a - b),
   [port, champ, evole, pury]
  );
  assert.ok(rests.get(champ) >= 390 && rests.get(evole) >= 390 && rests.get(pury) >= 350 && rests.get(port) >= 350);
  assert.deepEqual(move(0, pose, eastbound), start);
 }
});
