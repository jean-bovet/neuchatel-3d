import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {nidApproach, nidDeck, nidFloor, nidRamp} from '../../src/roads/nidRamp.ts';
import {tunnelFloor as railFloor, roadOffsets} from '../../src/roads/rail.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
const axis = way(40189316).points;
const outside = [];
const mesh = nidRamp({height: x => (x < 1960 ? 3.61 : -0.77)}, (a, b, c, d) =>
 outside.push(...a, ...b, ...c, ...a, ...c, ...d)
);
const surfaces = new BufferGeometry();
surfaces.setAttribute('position', new Float32BufferAttribute(outside, 3));
const exterior = new Mesh(surfaces, new MeshBasicMaterial({side: DoubleSide}));
const hit = (x, y, z, dx, dy, dz) =>
 new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObjects([mesh, exterior])[0];

test('Nid-du-Crô follows the surveyed approaches through the mapped bend', () => {
 const approach = nidApproach(way(40189315)).points;
 const exit = nidApproach(way(40189317)).points;
 assert.deepEqual(approach.at(-1), [1925.68, -806.26]);
 assert.deepEqual(exit[0], [1996.71, -813.47]);
 const path = [...way(40189315).points.slice(-5, -1), ...axis, ...way(40189317).points.slice(1, 4)];
 let previous = 3.61;
 for (let i = 1; i < path.length; i++) {
  const [a, b] = path[i - 1],
   [c, d] = path[i];
  for (let j = 0; j < 20; j++) {
   const t = (j + 0.5) / 20,
    x = a + (c - a) * t,
    z = b + (d - b) * t;
   const floor = nidFloor(x, previous + 1.8, z);
   assert.ok(Math.abs(floor - previous) < 0.06);
   assert.ok(Math.abs(hit(x, floor + 1.8, z, 0, -1, 0).point.y - floor) < 0.12);
   assert.equal(railFloor(x, floor + 1.8, z), undefined);
   const roof = hit(x, floor + 1.8, z, 0, 1, 0);
   if (i > 4 && i <= 16) assert.ok(Math.abs(roof.point.y - floor - 4.8) < 0.01);
   else assert.equal(roof, undefined);
   previous = floor;
  }
 }
});

test('Neither entrance sees through the hairpin', () => {
 for (const [i, k, h] of [
  [0, 1, 1.29],
  [12, 11, -0.57]
 ]) {
  const [x, z] = axis[i],
   [a, b] = axis[k];
  assert.ok(Math.abs(nidFloor(x, h + 1.8, z) - h) < 0.001);
  const wall = hit(x, h + 1.8, z, a - x, 0, b - z);
  assert.ok(wall.distance > 16 && wall.distance < 46);
 }
});

test('Falaises keeps its surface, and neighbouring motorway mouths remain separate', () => {
 for (const road of roads) if (![40189315, 40189317].includes(road.id)) assert.equal(nidApproach(road), road);
 for (const id of [40189256, 706206946, 706206930, 32520974, 32520977, 43145603]) {
  for (const [x, z] of way(id).points) assert.equal(nidFloor(x, 8, z), undefined);
 }
 assert.equal(nidDeck(2009, -838), 8.06);
 assert.ok(nidFloor(2009, 1.4, -838) < 0);
 for (const id of [1343526351, 24641558, 43145605]) {
  const {points} = way(id),
   offsets = roadOffsets(points, 3.5);
  points.forEach(([x, z], i) => {
   for (const s of [-1, 0, 1]) {
    const u = x + s * offsets[i][0],
     v = z + s * offsets[i][1];
    assert.equal(nidDeck(u, v), undefined);
    assert.equal(nidFloor(u, 1.8, v), undefined);
   }
  });
 }
});
