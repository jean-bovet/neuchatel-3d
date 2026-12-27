import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {champCoco, cocoCut, cocoFloor, gradeCoco} from '../../src/roads/champCoco.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {points} = roads.find(r => r.id === 35431617);

test('Champ-Coco keeps both street crests above the lower roadway', () => {
 const {terrain: t} = JSON.parse(readFileSync('public/data/terrain-core.json'));
 gradeCoco(t);
 const height = (x, z) => t.heights[((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4] - 429;
 for (const [x, z, sign] of [
  [-674, -90, -1],
  [-598, -118, 1]
 ]) {
  const front = x + 4 * sign;
  assert.ok(cocoCut(Math.min(x, front), z));
  assert.ok(!cocoCut(Math.max(x, front), z));
  assert.ok(height(x, z) - height(front, z) > 4.9);
  assert.equal(cocoFloor(x, height(x, z), z), undefined);
 }
});

test('The bent lane has a continuous floor and soffit but no straight through view', () => {
 const mesh = champCoco({height: () => 32}, () => {});
 function hit(x, y, z, dx, dy, dz) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObject(mesh)[0];
 }
 let previous = 31;
 for (let i = 1; i < points.length; i++) {
  const [a, b] = points[i - 1],
   [c, d] = points[i];
  for (let j = 1; j <= 20; j++) {
   const x = a + ((c - a) * j) / 20,
    z = b + ((d - b) * j) / 20;
   const h = cocoFloor(x, 34, z);
   assert.ok(h >= previous && h - previous < 0.2);
   previous = h;
   assert.ok(Math.abs(hit(x, 34, z, 0, -1, 0).point.y - h) < 0.001);
   assert.ok(hit(x, 34, z, 0, 1, 0).point.y - h > 4.7);
  }
 }
 const [x, z] = points[0],
  [a, b] = points.at(-1);
 assert.ok(hit(x, 34, z, a - x, 0, b - z).distance < 70);
 assert.equal(hit(-644, 34, -96, 44, 0, -20), undefined);
});
