import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {
 gradePury,
 puryFloor,
 puryOpening,
 puryOpen,
 puryPass,
 puryPath,
 puryPaths,
 purySlab
} from '../../src/roads/puryPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const under = [26203787, 1125449171, 1126010591, 1149141496];
// The rendered 4 m ground, with the same diagonal as the terrain mesh.
const grid = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
gradePury(grid);
const ground = {
 height(x, z) {
  const u = (x - grid.minX) / 4,
   v = (z - grid.minZ) / 4;
  const col = Math.floor(u),
   row = Math.floor(v),
   a = u - col,
   b = v - row;
  const h = (i, j) => grid.heights[col + i + (row + j) * grid.columns] - 429;
  return a + b <= 1
   ? h(0, 0) * (1 - a - b) + h(1, 0) * a + h(0, 1) * b
   : h(1, 1) * (a + b - 1) + h(1, 0) * (1 - b) + h(0, 1) * (1 - a);
 }
};
// Exposed masonry and ground go to the shared structures. Keep them too.
const exposed = [];
const lining = puryPass(ground, (...points) => {
 for (const i of [0, 1, 2, 0, 2, 3]) exposed.push(...points[i]);
});
const surface = new Mesh(new BufferGeometry(), new MeshBasicMaterial({side: DoubleSide}));
surface.geometry.setAttribute('position', new Float32BufferAttribute(exposed, 3));
const all = [lining, surface];
function sample(points, check, step = 100) {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  for (let k = 0; k <= step; k++) check(x + ((a - x) * k) / step, z + ((b - z) * k) / step, i);
 }
}
const cast = (x, y, z, u, v, w, far = Infinity) =>
 new Raycaster(new Vector3(x, y, z), new Vector3(u, v, w).normalize(), 0, far).intersectObjects(all);

test('Pury branches share one clear corridor below the surface', () => {
 for (const id of under) {
  const points = roads.find(r => r.id === id).points;
  sample(points, (x, z) => {
   assert.equal(puryFloor(x, 3.75, z), 1.95, [x, z].join());
   for (const sign of [-1, 1]) {
    const hit = new Raycaster(new Vector3(x, 3.75, z), new Vector3(0, sign, 0)).intersectObject(lining)[0];
    // A mapped mouth can fall on the outside edge of the lining.
    if (!hit) {
     assert.ok([points[0], points.at(-1)].some(([u, v]) => Math.hypot(u - x, v - z) < 0.05));
    } else assert.ok(Math.abs(hit.point.y - (sign === 1 ? 4.35 : 1.95)) < 0.001);
   }
  });
 }
});
test('Nothing stands within 1.2 m of a mapped centreline', () => {
 for (const id of under) {
  const points = roads.find(r => r.id === id).points;
  sample(points, (x, z, i) => {
   const u = points[i][0] - points[i - 1][0],
    v = points[i][1] - points[i - 1][1];
   for (const y of [2.3, 4.1])
    for (const s of [-1, 1]) assert.equal(cast(x, y, z, -v * s, 0, u * s, 1.2).length, 0, [id, x, y, z, s].join());
  });
 }
});
test('Sight lines through the junctions stay open across the passage', () => {
 for (const [x, z, u, v] of [
  [-61.41, 106.07, 8.2, 112.06],
  [8.2, 112.06, 22.62, 99.94],
  [4.36, 115.96, 8.2, 112.06],
  [26, 92.5, 32.78, 76.78],
  [22.62, 99.94, 24.16, 111.57]
 ]) {
  const length = Math.hypot(u - x, v - z),
   a = (u - x) / length,
   b = (v - z) / length;
  for (const offset of [-1.2, -0.6, 0, 0.6, 1.2])
   for (const y of [2.3, 3.75])
    assert.equal(
     cast(x - b * offset + a * 0.5, y, z + a * offset + b * 0.5, a, 0, b, length - 1).length,
     0,
     [x, z, offset, y].join()
    );
 }
});
test('Only the openings differ from the rendered ground', () => {
 // The ground shader discards exactly what the camera floor calls open.
 const planes = puryOpening
  .split('discard')
  .map(part =>
   [...part.matchAll(/vec2\(([-\d.]+),([-\d.]+)\),vec2\(([-\d.]+),([-\d.]+)\)/g)].map(m => m.slice(1).map(Number))
  )
  .filter(part => part.length);
 assert.equal(planes.length, 7);
 const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
 let open = 0;
 for (let x = -74.237; x < 46; x += 0.5)
  for (let z = 54.263; z < 142; z += 0.5) {
   const floor = puryFloor(x, 9, z);
   assert.equal(puryOpen(x, z), floor !== undefined);
   assert.equal(
    planes.some(part => part.every(([a, b, u, v]) => (x - a) * u + (z - b) * v >= 0)),
    floor !== undefined,
    [x, z].join()
   );
   down.ray.origin.set(x, 30, z);
   const top = down.intersectObject(surface)[0]?.point.y;
   // Nothing replaces or covers the terrain, paving and tracks outside.
   if (floor === undefined) assert.equal(top, undefined, [x, z, top].join());
   else {
    // A flight is drawn as level treads, its camera floor as their slope.
    open++;
    assert.ok(Math.abs(top - floor) < 0.3, [x, z, top, floor].join());
   }
  }
 assert.ok(open > 600);
 // Each retaining wall ends in a 22 cm kerb on the ground it holds.
 let kerbs = 0;
 for (let i = 0; i < exposed.length; i += 3) {
  const over = exposed[i + 1] - ground.height(exposed[i], exposed[i + 2]);
  assert.ok(over < 0.02 || Math.abs(over - 0.22) < 0.002, [exposed[i], exposed[i + 2], over].join());
  if (over > 0.1) kerbs++;
 }
 assert.ok(kerbs > 150, String(kerbs));
});
test('Grading lifts only sunken terrain points beside an opening', () => {
 const original = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain.heights;
 let lifted = 0;
 grid.heights.forEach((h, i) => {
  if (h === original[i]) return;
  const x = grid.minX + (i % grid.columns) * 4,
   z = grid.minZ + Math.floor(i / grid.columns) * 4;
  lifted++;
  assert.ok(original[i] < 433.75 && h >= 433.8 && h <= 434.2);
  let near = false;
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) near ||= puryOpen(x + u, z + v);
  assert.ok(near, [x, z].join());
 });
 assert.ok(lifted > 20 && lifted < 50, String(lifted));
});
test('Each incline and flight ends level with the ground', () => {
 for (const [x, z, a, b] of [
  [-68.66, 103.01, -61.41, 106.07],
  [-6.5, 120.16, -0.81, 114.21],
  [42.48, 56.13, 32.78, 76.78],
  [22.76, 121.24, 24.16, 111.57],
  [-17.395, 138.79, 3.395, 117.39]
 ]) {
  const inner = [x + (a - x) * 0.004, z + (b - z) * 0.004],
   outer = [x - (a - x) * 0.004, z - (b - z) * 0.004];
  assert.ok(Math.abs(puryFloor(inner[0], 9, inner[1]) - ground.height(...outer)) < 0.08, [x, z].join());
  assert.equal(puryFloor(outer[0], 9, outer[1]), undefined);
 }
});
test('Pury leaves surface ways and tram lines on the surface', () => {
 // The mapped landing and stairs replace these descending ways.
 const descending = [...under, ...puryPaths];
 for (const r of [...railFeatures, ...roads]) {
  if (descending.includes(r.id) || !r.points?.some(([x, z]) => x > -80 && x < 60 && z > 40 && z < 150)) continue;
  sample(r.points, (x, z, i) => {
   // A surface way may only touch a flight or incline at its top.
   const floor = puryFloor(x, 6, z) ?? ground.height(x, z);
   if (!puryPath(r.id, i)) assert.ok(Math.abs(floor - ground.height(x, z)) < 0.1, [r.id, x, z].join());
  });
 }
 // The junction beside the landing carries the surface above it.
 for (const [x, z] of [
  [1, 112.3],
  [0, 112.6],
  [1.5, 112.8]
 ]) {
  assert.equal(puryFloor(x, 6, z), undefined);
  assert.equal(puryFloor(x, 3, z), 1.95);
  assert.ok(!puryOpen(x, z));
 }
});
test('Both stairways and three inclines descend to the corridor', () => {
 for (const [x, z, a, b] of [
  [-68.66, 103.01, -61.41, 106.07],
  [-6.5, 120.16, -0.81, 114.21],
  [42.48, 56.13, 32.78, 76.78],
  [22.76, 121.24, 24.16, 111.57],
  [-17.395, 138.79, 3.395, 117.39]
 ]) {
  let last = 6;
  for (let i = 1; i < 100; i++) {
   const u = x + ((a - x) * i) / 100,
    v = z + ((b - z) * i) / 100;
   assert.ok(puryOpen(u, v));
   const h = puryFloor(u, last + 1.8, v);
   assert.ok(h <= last && h >= 1.95 && (i === 1 || last - h < 0.05), [u, v, h].join());
   last = h;
  }
  assert.ok(last < 2.01);
 }
});
test('The shared files register the footway start and the mast foot', () => {
 assert.ok(puryPath(35678894, 4) && !puryPath(35678894, 5) && !puryPath(1, 1));
 assert.deepEqual(purySlab([-32.61, -5, 108.7]), [-32.61, 4.55, 108.7]);
 assert.deepEqual(purySlab([-32.61, -5, 100]), [-32.61, -5, 100]);
});
