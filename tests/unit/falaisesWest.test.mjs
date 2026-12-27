import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {falaises, falaisesApproach, falaisesDeck, falaisesFloor} from '../../src/roads/falaisesWest.ts';
import {tunnelFloor as railFloor} from '../../src/roads/rail.ts';
import {nidFloor} from '../../src/roads/nidRamp.ts';
import {falaisesApproach as mergeApproach} from '../../src/roads/falaises.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);

test('The two Falaises approaches preserve the middle of the shared surface road', () => {
 const road = way(43145606);
 const link = falaisesApproach(mergeApproach(road));
 assert.deepEqual(link.points, road.points.slice(2, -2));
 assert.deepEqual(link.points, mergeApproach(falaisesApproach(road)).points);
 assert.deepEqual(link.points[0], [2086.44, -882.53]);
 assert.deepEqual(link.points.at(-1), [2105.5, -926.12]);
});

const outside = [];
const bore = falaises({height: x => (x < 2023 ? 0.27 : x > 2082 ? 1.49 : 8.4)}, (a, b, c, d) =>
 outside.push(...a, ...b, ...c, ...a, ...c, ...d)
);
const shell = new BufferGeometry();
shell.setAttribute('position', new Float32BufferAttribute(outside, 3));
const walls = new Mesh(shell, new MeshBasicMaterial({side: DoubleSide}));
const hits = (x, y, z, dx, dy, dz) =>
 new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObjects([walls, bore]);

test('Falaises retains both road joins and leaves the loop and opposite carriageway alone', () => {
 const start = falaisesApproach(way(24641558)).points.at(-1);
 const end = falaisesApproach(way(43145606)).points[0];
 assert.deepEqual(start, [2018.72, -803.58]);
 assert.deepEqual(end, [2086.44, -882.53]);
 for (const id of [40189316, 488093635, 40189255]) assert.equal(falaisesApproach(way(id)), way(id));
 const ramp = falaisesApproach(way(32520977));
 assert.equal(ramp.points, way(32520977).points);
 for (let i = 5; i < 12; i++) assert.ok(Math.abs(falaisesDeck(...ramp.points[i]) - ramp.rim[i]) < 0.001);
 const stations = [start, way(24641558).points.at(-2), ...way(43145605).points, way(43145606).points[1], end];
 for (let i = 1; i < stations.length; i++) {
  const [a, b] = stations[i - 1],
   [c, d] = stations[i];
  for (let j = 0; j < 40; j++) {
   const t = (j + 0.5) / 40,
    x = a + (c - a) * t,
    z = b + (d - b) * t;
   const h = falaisesFloor(x, 3, z);
   assert.ok(Math.abs(h - hits(x, 3, z, 0, -1, 0)[0]?.point.y) < 0.05);
   assert.equal(railFloor(x, 3, z), undefined);
   assert.equal(nidFloor(x, 3, z), undefined);
   assert.equal(falaisesFloor(x, 8, z), undefined);
  }
 }
});

test('Falaises keeps the sight line and the upper ramp separate', () => {
 const [[a, b], [x, z], [c, d]] = way(43145605).points;
 assert.ok(hits(a - 2, 3, b + 2, c - a, 0, d - b).every(h => h.distance > 34));
 assert.ok(hits(c + 2, 3, d - 2, a - c, 0, b - d).every(h => h.distance > 34));
 assert.ok(Math.abs(hits(x, 3, z, 0, 1, 0)[0].point.y - 5.91) < 0.01);
 assert.ok(hits(x, 3, z, 1, 0, 0)[0].distance < 7);
 for (const [u, v] of way(32520977).points) {
  assert.equal(falaisesFloor(u, 7.5, v), undefined);
  assert.equal(falaisesFloor(u, 9.5, v), undefined);
 }
 assert.equal(falaisesFloor(2009, 2, -844), undefined);
});
