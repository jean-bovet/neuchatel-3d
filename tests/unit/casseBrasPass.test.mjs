import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {DoubleSide, Raycaster, Vector3, Mesh, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial} from 'three';
import {casseBrasCut, casseBrasFloor, casseBrasPass, casseBrasPath} from '../../src/roads/casseBrasPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
const [south, north] = way(387909319);
const lerp = ([x, z], [a, b], t) => [x + (a - x) * t, z + (b - z) * t];
const floor = ([x, z], y = 53) => casseBrasFloor(x, y, z);

test('Casse-Bras follows the footpath, turns west and climbs to the road bridge', () => {
 const steps = way(150133738),
  walk = way(32148542);
 assert.deepEqual(walk.at(-1), south);
 assert.deepEqual(steps[0], north);
 assert.deepEqual(steps.at(-1), way(235892147).at(-1));
 assert.equal(casseBrasPath(32148542, 5), false);
 assert.equal(casseBrasPath(32148542, 6), true);
 assert.equal(casseBrasPath(150133738, 1), true);
 const route = [...walk.slice(-3), ...steps];
 let last = 50.87;
 for (let i = 1; i < route.length; i++)
  for (let j = 0; j <= 100; j++) {
   const h = floor(lerp(route[i - 1], route[i], j / 100), last + 1.8);
   assert.ok(h >= last - 0.001 && h - last < 0.11, JSON.stringify({i, j, last, h}));
   last = h;
  }
 assert.ok(Math.abs(last - 59.65) < 0.01);
});

test('Casse-Bras keeps the railway surface and camera separate from the suspended walk', () => {
 const rail = railFeatures.find(r => r.id === 24515111).points;
 const i = rail.findIndex(([x]) => x === -1487.82);
 assert.ok(i > 0);
 for (const j of [i - 1, i])
  for (let k = 0; k <= 100; k++) {
   const [x, z] = lerp(rail[j], rail[j + 1], k / 100);
   if (Math.abs(x + 1485.5) < 5) assert.equal(casseBrasCut(Math.floor(x / 2) * 2, Math.floor(z / 2) * 2), false);
   assert.equal(casseBrasFloor(x, 61, z), undefined);
  }
 for (let i = 0; i <= 100; i++) assert.equal(floor(lerp(south, north, i / 100), 59.6), undefined);
});

test('Casse-Bras has a clear sightline, a continuous deck and backing above the camera near plane', () => {
 const faces = [];
 const lining = casseBrasPass({height: () => 59.5}, (a, b, c, d) => faces.push(...a, ...b, ...c, ...a, ...c, ...d));
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', new Float32BufferAttribute(faces, 3));
 const shell = new Mesh(geometry, new MeshBasicMaterial({side: DoubleSide}));
 const eye = ([x, z]) => new Vector3(x, casseBrasFloor(x, 53, z) + 1.8, z);
 const cast = (point, dir, near, far) => new Raycaster(point, dir, near, far).intersectObjects([lining, shell], false);
 // The turning platform is narrower than two near-plane distances.
 // Look back into the abutment, past the first skin of stone.
 const landing = eye([-1493.904, 72.785]);
 for (const dx of [-0.1, 0, 0.1]) assert.ok(cast(landing, new Vector3(0.451 + dx, 0, 0.892).normalize(), 1, 4).length);
 for (const [from, to] of [
  [south, north],
  [north, south]
 ]) {
  const start = eye(from),
   end = eye(to);
  assert.equal(cast(start, end.clone().sub(start).normalize(), 0.01, start.distanceTo(end) - 0.01).length, 0);
 }
 for (let i = 1; i < 50; i++) {
  const p = eye(lerp(south, north, i / 50));
  assert.ok(cast(p, new Vector3(0, -1, 0), 1.79, 1.81).length);
  assert.ok(cast(p, new Vector3(0, 1, 0), 0.75, 0.99).length);
  assert.ok(cast(p, new Vector3(0, 1, 0), 1, 2).length);
 }
});
