import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {
 meuronFloor,
 meuronKeep,
 meuronOpen,
 meuronOpening,
 meuronPass,
 meuronSoffit
} from '../../src/roads/meuronPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
// The rendered 4 m ground, with the same diagonal as the terrain mesh.
const grid = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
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
// The surveyed walls as shipped. The wall shader leaves out what meuronOpen names.
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 file = readFileSync('public/data/buildings.bin'),
 {offset, count} = manifest.meshes.walls.positions;
const surveyed = new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4));
const near = manifest.buildings.filter(({bounds: b}) => b[3] > 140 && b[0] < 290 && b[5] > -250 && b[2] < -140);
const solid = positions => {
 const mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial({side: DoubleSide}));
 mesh.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
 return mesh;
};
const city = solid(
 near.flatMap(({meshes: {walls: w}}) => [...surveyed.subarray(3 * w.firstVertex, 3 * (w.firstVertex + w.vertexCount))])
);
const exposed = [];
meuronPass(ground, (...points) => {
 for (const i of [0, 1, 2, 0, 2, 3]) exposed.push(...points[i]);
});
const arcade = solid(exposed);
const length = Math.hypot(62.71, 25.64),
 ux = 62.71 / length,
 uz = -25.64 / length;
// Metres along the front from the western corner, and into the building.
const at = (s, w) => [183.88 + ux * s + uz * w, -178.05 + uz * s - ux * w];
const ray = ([x, z], y, [a, b], far) =>
 new Raycaster(new Vector3(x, y, z), new Vector3(a - x, 0, b - z).normalize(), 0, far);
// The walls as surveyed, and what is drawn: the arcade and the walls left by the shader.
const closed = (...line) => ray(...line).intersectObject(city);
const cast = (...line) =>
 ray(...line)
  .intersectObjects([city, arcade])
  .filter(({object, point: p}) => object === arcade || !meuronOpen(p.x, p.y, p.z));

test('The wall shader leaves out the ground floor of the walk and nothing else', () => {
 // The snippet, read back as numbers, is the test the camera and these rays use.
 const [x0, z0, a, b, c, d, s1, ...rest] = [...meuronOpening.matchAll(/-?\d*\.\d+/g)].map(Number);
 assert.equal(rest.length, 14);
 const shader = (x, y, z) => {
  const s = (x - x0) * a + (z - z0) * b,
   w = (x - x0) * c + (z - z0) * d,
   r = s < s1 ? rest : s < rest[3] ? rest.slice(4) : rest.slice(7);
  // Both margins are written "-.3".
  return s > rest[10] && s < rest[11] && w < rest[12] && w > r[0] + r[1] * s + rest[13] && y < r[2];
 };
 const opened = new Set();
 let points = 0;
 for (const {id, bounds, meshes} of manifest.buildings) {
  if (bounds[3] < 150 || bounds[0] > 280 || bounds[5] < -240 || bounds[2] > -150) continue;
  const {firstVertex, vertexCount} = meshes.walls;
  for (let i = 9 * Math.floor(firstVertex / 3); i < 3 * (firstVertex + vertexCount); i += 9)
   for (let u = 0; u <= 12; u++)
    for (let v = 0; v <= 12 - u; v++) {
     const [x, y, z] = [0, 1, 2].map(
      k => (surveyed[i + k] * u + surveyed[i + 3 + k] * v + surveyed[i + 6 + k] * (12 - u - v)) / 12
     );
     const open = meuronOpen(x, y, z);
     // Away from the edges, where four decimals decide.
     if ([-0.02, 0.02].every(e => meuronOpen(x + e, y + e, z + e) === open && meuronOpen(x - e, y + e, z + e) === open))
      assert.equal(shader(x, y, z), open, [x, y, z].join());
     if (!open) continue;
     points++;
     opened.add(id.slice(3, 11));
     assert.ok(y < 11.1 && meuronSoffit(x, z, 0.3) !== undefined);
    }
 }
 assert.deepEqual([...opened].sort(), ['2CFCB142', 'DF068DD9']);
 assert.ok(points > 1000, String(points));
 // Above the soffit every wall is drawn where the survey has it.
 let checked = 0;
 for (let s = -6; s < length + 6; s += 0.5)
  for (const y of [11.6, 14, 19]) {
   const [hit] = closed(at(s, -8), y, at(s, 0), 30);
   assert.equal(cast(at(s, -8), y, at(s, 0), 30)[0]?.distance, hit?.distance, [s, y].join());
   if (hit) checked++;
  }
 assert.ok(checked > 350, String(checked));
});

test('The walk is clear from mouth to mouth across its width', () => {
 for (const w of [0.9, 1.5, 2.2, 2.9, 3.6])
  for (const y of [8.9, 9.6, 10.2]) {
   assert.equal(cast(at(-3, w), y, at(length, w), length + 6).length, 0, [w, y].join());
   // As surveyed, both ends and every party wall close it.
   assert.ok(closed(at(-3, w), y, at(length, w), length + 6).length > 3, [w, y].join());
  }
 // Nothing within 0.8 m of the mapped footway, which hugs the piers.
 const points = roads.find(r => r.id === 129222128).points;
 let checked = 0;
 for (let i = 1; i < points.length; i++)
  for (let k = 0; k <= 100; k++) {
   const [x, z] = points[i - 1].map((v, n) => v + ((points[i][n] - v) * k) / 100);
   if (meuronSoffit(x, z, -0.5) === undefined) continue;
   checked++;
   for (const y of [1, 2.6])
    for (const side of [-1, 1])
     assert.equal(
      cast([x, z], ground.height(x, z) + y, [x + side * uz, z - side * ux], 0.8).length,
      0,
      [x, z, y, side].join()
     );
  }
 assert.ok(checked > 150, String(checked));
});

test('Every bay opens from the street onto the shop wall', () => {
 let open = 0,
  piers = 0;
 for (let s = 0.75; s < length - 0.9; s += 0.25) {
  const from = at(s, -5),
   y = ground.height(...at(s, 0)) + 1.6;
  const [hit] = cast(from, y, at(s, 0), 12);
  assert.equal(hit.object, arcade, String(s));
  // Either a pier on the front or the back wall, never a wall in between.
  if (hit.distance < 6.8) piers++;
  else {
   open++;
   assert.ok(Math.abs(hit.distance - 5 - 3.86) < 0.07, [s, hit.distance].join());
  }
  assert.ok(closed(from, y, at(s, 0), 12)[0].distance < 6.3, String(s));
 }
 assert.ok(open > 170 && piers > 55 && piers < 90, [open, piers].join());
});

test('Sight lines across the walk meet no surveyed wall', () => {
 for (const [s, w, t, v] of [
  [-6, -4, 12, 3.2],
  [10, -7, 31, 3.4],
  [26, 3.3, 47, -6],
  [40, -8, 30.5, 3.5],
  [72, -3, 52, 3.4],
  [69, 3.5, 20, 0.9]
 ])
  for (const y of [8.8, 9.9]) {
   const far = Math.hypot(t - s, v - w);
   assert.ok(
    cast(at(s, w), y, at(t, v), far).every(hit => hit.object === arcade),
    [s, w, y].join()
   );
   assert.ok(closed(at(s, w), y, at(t, v), far).length > 0, [s, w, y].join());
  }
});

test('The camera stands on the graded ground, under the soffit only', () => {
 const up = new Raycaster(new Vector3(), new Vector3(0, 1, 0)),
  down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
 let inside = 0;
 for (let x = 178.013; x < 252; x += 0.5)
  for (let z = -212.017; z < -174; z += 0.5) {
   const soffit = meuronSoffit(x, z),
    floor = ground.height(x, z);
   // The walk starts 1.6 m out on the pavement, where a hand-moved camera
   // would otherwise stop before the building, and ends at the shop wall.
   const entry = meuronSoffit(x, z, 1.6, 0);
   assert.equal(meuronFloor(x, floor + 1.8, z), entry && floor, [x, z].join());
   // Never for a camera on the upper floors, the roof or in the air.
   for (const y of [entry ?? 10.5, 12, 30]) assert.equal(meuronFloor(x, y, z), undefined);
   if (soffit === undefined || meuronSoffit(x, z, -0.75) === undefined) continue;
   // Behind the piers the pavement is bare and the ceiling is the soffit.
   inside++;
   down.ray.origin.set(x, soffit - 0.02, z);
   down.far = soffit - floor - 0.04;
   assert.equal(down.intersectObjects([city, arcade]).length, 0, [x, z].join());
   up.ray.origin.set(x, floor + 0.02, z);
   const [top] = up.intersectObjects([arcade]);
   assert.ok(Math.abs(top.point.y - soffit) < 1e-3 && soffit - floor > 2.8 && soffit - floor < 4, [x, z].join());
  }
 assert.ok(inside > 500, String(inside));
});

test('Nothing is drawn outside the walk, and the side walls close behind it', () => {
 for (let i = 0; i < exposed.length; i += 3) {
  const [x, y, z] = exposed.slice(i, i + 3);
  // Half a metre covers the corners of the projecting middle front.
  assert.ok(meuronSoffit(x, z, 0.5) !== undefined, [x, z].join());
  assert.ok(y <= 11.1 && y > ground.height(x, z) - 0.41, [x, y, z].join());
 }
 // Behind the shop wall the surveyed side walls still stand, east and west.
 for (const [from, to] of [
  [
   [245.9, -212.9],
   [242.4, -211.0]
  ],
  [
   [177, -185],
   [181, -186.5]
  ]
 ])
  for (const y of [7.2, 9, 10.4]) {
   const [hit] = cast(from, y, to, 8);
   assert.equal(hit.object, city, from.join());
   assert.equal(hit.distance, closed(from, y, to, 8)[0].distance);
  }
});

test('A camera walked in by hand leaves only through the bays and the two ends', () => {
 // Walk from a point in the walk in 0.25 m steps, as the viewer asks each frame.
 const walk = (from, to, scripted = false) => {
  const p = {x: from[0], y: ground.height(...from) + 1.8, z: from[1]},
   steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.25);
  meuronKeep(p, true);
  for (let i = 1; i <= steps; i++) {
   p.x += (to[0] - from[0]) / steps;
   p.z += (to[1] - from[1]) / steps;
   meuronKeep(p, scripted);
  }
  return [p.x, p.z];
 };
 const depth = ([x, z]) => (x - 183.88) * uz - (z + 178.05) * ux;
 // Into the shop wall, square and at a slant, and into both side walls from inside.
 for (const [from, to] of [
  [at(10, 1.5), at(10, 9)],
  [at(33, -3), at(41, 8)],
  [at(60, 2), at(50, 12)],
  [at(-1, 2), at(4, 7)],
  [at(length + 1, 2), at(length - 5, 7)]
 ]) {
  const end = walk(from, to);
  assert.ok(Math.abs(depth(end) - 2.66) < 0.01, [from, end, depth(end)].join());
  assert.notEqual(meuronFloor(end[0], ground.height(...end) + 1.8, end[1]), undefined);
  // A view or a tour set there is left where it was put.
  assert.deepEqual(walk(from, to, true).map(Math.round), to.map(Math.round));
 }
 // Out through a bay, out of each end, and along the street past each corner.
 for (const [from, to] of [
  [at(20, 2), at(20, -6)],
  [at(5, 2), at(-8, 2)],
  [at(60, 2), at(length + 8, 2)],
  [at(-1.25, 3), at(-1.25, 12)],
  [at(length + 1.25, 3), at(length + 1.25, 12)]
 ]) {
  const end = walk(from, to);
  assert.ok(Math.hypot(end[0] - to[0], end[1] - to[1]) < 1e-9, [from, end].join());
 }
 // Never a camera that was not in the walk: inside the building, or above it.
 const inside = {x: at(20, 8)[0], y: 9, z: at(20, 8)[1]};
 meuronKeep(inside, false);
 meuronKeep(inside, false);
 assert.deepEqual([inside.x, inside.z], at(20, 8));
});
