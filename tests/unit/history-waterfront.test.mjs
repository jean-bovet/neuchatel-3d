import assert from 'node:assert/strict';
import test from 'node:test';
import {ShapeUtils, Vector2} from 'three';
import {model} from '../../src/history/waterfront/model.ts';
import {land, roofs, arms} from '../../src/history/waterfront/trace.ts';

test('all model faces are finite, non-degenerate and fit the cut', () => {
 const geometry = model();
 geometry.computeBoundingBox();
 const {min, max} = geometry.boundingBox;
 assert.deepEqual([min.x, min.z, max.x, max.z], [-275, -145, 275, 145]);
 const {normal, position, color} = geometry.attributes;
 assert.equal(position.count, color.count);
 for (let i = 0; i < normal.count; i += 3) {
  assert.ok(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.99);
 }
 geometry.dispose();
});

test('1946 port has open water between the quays and along the later eastern fill', () => {
 const ring = land.map(p => new Vector2(...p));
 const triangles = ShapeUtils.triangulateShape(ring, []);
 assert.equal(triangles.length, land.length - 2);
 function dry(x, z) {
  return triangles.some(face =>
   face.every((i, k) => {
    const a = ring[i],
     b = ring[face[(k + 1) % 3]];
    return (b.x - a.x) * (z - a.y) >= (b.y - a.y) * (x - a.x);
   })
  );
 }
 for (const p of [
  [220, 173],
  [221, 254],
  [385, 193],
  [490, 205]
 ])
  assert.ok(!dry(...p));
 for (const p of [
  [133, 163],
  [302, 149],
  [493, 165],
  [212, 64]
 ])
  assert.ok(dry(...p));
 for (const [x, z, w, d] of roofs)
  for (const u of [x, x + w]) for (const v of [z, z + d]) assert.ok(dry(u, v), String([u, v]));
 assert.deepEqual(
  arms.map(a => a.at(-1)),
  [
   [199, 260],
   [243, 260]
  ]
 );
});
