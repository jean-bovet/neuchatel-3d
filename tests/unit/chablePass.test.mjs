import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Ray, Vector3} from 'three';
import {createServer} from 'vite';
import {chableCut, chableFloor, chableDeck, chablePass} from '../../src/roads/chablePass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id);
const [[x, z], [a, b]] = way(49771177).points;

function topHit(eye, faces) {
 const ray = new Ray(eye, new Vector3(0, -1, 0));
 let hit = -Infinity;
 for (const [p, q, r, t] of faces) {
  for (const [l, m, n] of [
   [p, q, r],
   [p, r, t]
  ]) {
   const point = ray.intersectTriangle(new Vector3(...l), new Vector3(...m), new Vector3(...n), false, new Vector3());
   if (point) hit = Math.max(hit, point.y);
  }
 }
 return hit;
}

test('Châble follows both approaches downhill and leaves both bridge ways above the lining', () => {
 const upper = way(1353881836),
  lower = way(49771173);
 assert.deepEqual(upper.points.at(-1), [x, z]);
 assert.deepEqual(lower.points[0], [a, b]);
 const [p, q] = upper.points.at(-2);
 let h = chableFloor(p, 46.45, q);
 assert.ok(Math.abs(h - 44.64) < 0.01);
 for (const [u, v, m, n] of [
  [p, q, x, z],
  [x, z, a, b]
 ]) {
  for (let i = 0; i <= 100; i++) {
   const next = chableFloor(u + ((m - u) * i) / 100, h + 1.8, v + ((n - v) * i) / 100);
   assert.ok(next <= h + 1e-6 && h - next < 0.06);
   h = next;
  }
 }
 assert.ok(Math.abs(h - 40.08) < 0.001);
 assert.equal(chableFloor(x, 44.6, z), 42.83);
 assert.ok(Math.abs(chableFloor(2732.86, 44.6, -1942.96) - 40.324) < 0.002);
 for (const id of [1150954568, 1150954570]) {
  const points = railFeatures.find(r => r.id === id).points;
  let overlap = 0;
  for (let i = 1; i < points.length; i++) {
   const [u, v] = points[i - 1],
    [m, n] = points[i];
   for (let j = 0; j <= 100; j++) {
    const east = u + ((m - u) * j) / 100,
     south = v + ((n - v) * j) / 100;
    assert.equal(chableFloor(east, 46.6, south), undefined);
    if (chableFloor(east, 44.6, south) !== undefined) {
     overlap++;
     assert.equal(chableDeck(east, south), 46.6);
    }
   }
  }
  assert.ok(overlap > 10);
 }
});

test('Châble cut catches merged cells, retains its rim and clears the stair landing', () => {
 assert.equal(chableCut(2710, -1950, 5), true);
 assert.equal(chableCut(2710, -1950, 4), false);
 const edges = new Set(),
  faces = [];
 const mesh = chablePass(
  {
   height: (x, z) => {
    edges.add([x, z].join());
    return z > -1942 ? 39.9 : 44.5;
   }
  },
  (...f) => faces.push(f)
 );
 assert.equal(edges.size, 22);
 const pos = mesh.geometry.getAttribute('position');
 for (let i = 0; i < 4; i++) {
  const y = pos.getY(i);
  assert.ok(y < 46.6 - 0.68);
  assert.ok(y - chableFloor(pos.getX(i), 44.6, pos.getZ(i)) > 2.48);
 }
 assert.equal(faces.filter(([p, q, r]) => p[1] === q[1] && Math.abs(p[1] - r[1] - 0.181) < 1e-5).length, 10);
 // A bank triangle used to slice into the west edge of the upper flight.
 const axis = new Vector3(a - x, 0, b - z).normalize();
 for (const side of [-0.9, 0, 0.9]) {
  for (let s = -2.54; s < 0; s += 0.05) {
   const eye = new Vector3(x + axis.z * side, 45.15, z - axis.x * side).addScaledVector(axis, s);
   const hit = topHit(eye, faces);
   assert.ok(Math.abs(hit - chableFloor(eye.x, eye.y, eye.z)) <= 0.182);
  }
 }
});

test('Châble grades the lower ribbon without moving later samples or overlapping the next fitted stairs', async t => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 t.after(() => server.close());
 const load = name => server.ssrLoadModule('/src/' + name + '.ts');
 const {loadDistricts, sampleHeight} = await load('data/geography');
 const {CameraGround} = await load('ground/cameraGround');
 const {groundCuts} = await load('ground/groundCuts');
 const {cutPositions} = await load('roads/rail');
 const {citySteps} = await load('roads/citySteps');
 const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
 const g = read('geography');
 await loadDistricts(g, read);
 g.coreTerrain = read('terrain-core').terrain;
 const road = g.roads.find(r => r.id === 49771173);
 assert.deepEqual(road.grade, [[0, 399, -18, -24, -25, -21, -20]]);
 const ground = new CameraGround();
 for (const cut of groundCuts(g))
  if (
   cut.open &&
   cut.minX <= 2760 &&
   cut.minX + cut.width >= 2710 &&
   cut.minZ <= -1900 &&
   cut.minZ + cut.depth >= -1960
  )
   ground.add(cut, cutPositions(cut, ground));
 const steps = [];
 citySteps(
  {...g, roads: [road]},
  ground,
  {
   breakPath() {},
   add(x, y, z) {
    steps.push(Math.hypot(x - a, z - b));
   }
  },
  new Map()
 );
 assert.ok(Math.min(...steps) > 8 && Math.min(...steps) < 9);
 const faces = [];
 const mesh = chablePass(ground, (...f) => faces.push(f));
 const pos = mesh.geometry.getAttribute('position');
 for (let i = 0; i < pos.count; i += 4)
  faces.push([0, 1, 2, 3].map(j => new Vector3().fromBufferAttribute(pos, i + j).toArray()));
 const axis = new Vector3(a - x, 0, b - z).normalize();
 for (const side of [-0.9, 0, 0.9])
  for (let s = 0.01; s < 12.85; s += 0.05) {
   const eye = new Vector3(x + axis.z * side, 45, z - axis.x * side).addScaledVector(axis, s);
   const h = chableFloor(eye.x, eye.y, eye.z);
   assert.ok(Math.abs(topHit(eye, faces) - h) < 0.181, `station ${s} offset ${side}`);
  }
 for (let d = 0.025; d < 8; d += 0.05) {
  const east = a + 0.48834 * d,
   south = b + 0.872653 * d;
  const path = sampleHeight(g, east, south) + 0.18;
  assert.ok(Math.abs(path - (40.08 - 0.18 * d)) < 0.015, `${d} ${path}`);
  assert.ok(path > ground.height(east, south) && path - ground.height(east, south) < 0.26);
  if (d < 0.81) continue;
  const tread = topHit(new Vector3(east, 43, south), faces);
  assert.ok(tread >= path && tread < path + 0.18);
 }
});
