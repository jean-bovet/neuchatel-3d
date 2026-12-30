import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import test, {after} from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {corbetsEast, corbetsFloor, corbetsHead, corbetsPass, corbetsWest} from '../../src/roads/corbetsPass.ts';

// The rendered 4 m ground, with the same diagonal as the terrain mesh.
const grid = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
const ground = (x, z) => {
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
};
// The surveyed walls of the four houses around the passage.
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const file = readFileSync('public/data/buildings.bin');
const {offset, count} = manifest.meshes.walls.positions;
const survey = new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4));
const walls = [];
for (const b of manifest.buildings)
 if (/^ID_(E0CEBBA4|0492DECE|F16E3DA7|5D78A26F)/.test(b.id)) {
  const {firstVertex, vertexCount} = b.meshes.walls;
  walls.push(...survey.subarray(firstVertex * 3, (firstVertex + vertexCount) * 3));
 }
const mesh = positions => {
 const m = new Mesh(new BufferGeometry(), new MeshBasicMaterial({side: DoubleSide}));
 m.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
 return m;
};
const added = [];
corbetsPass((...points) => {
 for (const i of [0, 1, 2, 0, 2, 3]) added.push(...points[i]);
});
const houses = mesh(walls),
 lids = mesh(added);
const hit = (from, to, ...meshes) => {
 const a = new Vector3(...from),
  b = new Vector3(...to);
 const ray = new Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b));
 return ray.intersectObjects(meshes)[0];
};
const mid = (p, q, t = 0.5) => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
// Mouth to mouth, kink included: Rue Fleury, court, alley, Rue du Trésor.
const axis = [
 mid(corbetsWest[0], corbetsWest[5]),
 mid(corbetsWest[1], corbetsWest[4]),
 mid(corbetsWest[2], corbetsWest[3]),
 mid(corbetsEast[0], corbetsEast[3]),
 mid(corbetsEast[1], corbetsEast[2])
];

test('The corners are the surveyed wall ends and the lids their underside', () => {
 for (const [x, z] of [...corbetsWest, ...corbetsEast]) {
  let found = false;
  for (let i = 0; i < walls.length; i += 3)
   found ||= Math.hypot(walls[i] - x, walls[i + 2] - z) < 0.02 && Math.abs(walls[i + 1] - corbetsHead) < 0.02;
  assert.ok(found, [x, z].join());
 }
});

test('Both bays are clear at eye, knee and head height on several sight lines', () => {
 const lines = [
  // Straight through each stretch, from 1.5 m outside one mouth to the other.
  [mid(axis[1], axis[0], 1.4), axis[1]],
  [axis[1], mid(axis[1], axis[2], 1.3)],
  [mid(axis[4], axis[3], 1.25), mid(axis[3], axis[4], 1.25)],
  // Diagonals from jamb to jamb, 0.3 m inside each wall.
  [mid(corbetsWest[1], corbetsWest[4], 0.15), mid(corbetsWest[2], corbetsWest[3], 0.85)],
  [mid(corbetsWest[1], corbetsWest[4], 0.85), mid(corbetsWest[0], corbetsWest[5], 0.15)],
  [mid(corbetsEast[0], corbetsEast[3], 0.15), mid(corbetsEast[1], corbetsEast[2], 0.85)],
  [mid(corbetsEast[0], corbetsEast[3], 0.85), mid(corbetsEast[1], corbetsEast[2], 0.15)]
 ];
 for (const [[x, z], [a, b]] of lines)
  for (const up of [0.3, 1.2, 1.8, 2.3]) {
   const from = [x, ground(x, z) + up, z],
    to = [a, ground(a, b) + up, b];
   assert.equal(hit(from, to, houses, lids), undefined, [x, z, a, b, up].join());
   assert.equal(hit(to, from, houses, lids), undefined, [a, b, x, z, up].join());
  }
 // The same lines meet a wall as soon as they leave the bay sideways.
 assert.ok(hit([-19, 7.8, -106.4], [-19, 7.8, -109], houses));
 assert.ok(hit([0.7, 7.8, -109.8], [0.7, 7.8, -107], houses));
});

test('A lid closes every vertical line in both bays below the upper floors', () => {
 for (const [p, n] of [
  [corbetsWest, 6],
  [corbetsEast, 4]
 ])
  for (let i = 0; i < n / 2 - 1; i++)
   for (const s of [0.05, 0.5, 0.95])
    for (const t of [0.05, 0.5, 0.95]) {
     const [x, z] = mid(mid(p[i], p[i + 1], s), mid(p[n - 1 - i], p[n - 2 - i], s), t);
     const up = hit([x, ground(x, z) + 0.1, z], [x, 30, z], lids);
     assert.ok(up && Math.abs(up.point.y - corbetsHead) < 0.01, [x, z].join());
     // At least 2.4 m of headroom over what is drawn, wherever the floor answers.
     const floor = corbetsFloor(x, 8, z);
     assert.ok(t === 0.5 ? corbetsHead - floor > 2.4 : floor === undefined || floor < 6.7, [x, z, floor].join());
    }
 // Nothing is added over the court, the alley or either street.
 for (const [x, z] of [mid(axis[2], axis[3]), mid(axis[2], axis[3], 0.2), [-23, -107.5], [5.5, -110.6]])
  assert.equal(hit([x, 0, z], [x, 40, z], lids), undefined, [x, z].join());
});

test('The camera floor follows the graded ground and leaves the roofs alone', () => {
 const stops = [];
 for (let i = 1; i < axis.length; i++)
  if (i !== 3) for (let k = -3; k <= 23; k++) stops.push(mid(axis[i - 1], axis[i], k / 20));
 let inside = 0;
 for (const [x, z] of stops) {
  const floor = corbetsFloor(x, 8, z);
  if (floor === undefined) continue;
  inside++;
  // Rue du Trésor is paved 0.28 m above the ground under the houses.
  const drawn = ground(x, z) + (x > 1.7 ? 0.28 : 0);
  // Outside that mouth it eases down to the street's own floor, the ground.
  assert.ok(
   floor - drawn > (x > 3.4 ? -0.3 : -0.06) && floor - drawn < (x > 1.2 && x < 1.7 ? 0.3 : 0.06),
   [x, z, floor, drawn].join()
  );
  // From the lid upwards the query answers for the houses, not the passage.
  for (const y of [corbetsHead - 0.3, corbetsHead, 12, 25, 60])
   assert.equal(corbetsFloor(x, y + 0.01, z), undefined, [x, y, z].join());
 }
 assert.ok(inside > 60, 'the axis is covered: ' + inside);
 // It reaches out of each mouth, past where the roof map stops a camera, and
 // no further than 2.2 m along a slanting axis.
 for (const [a, b] of [
  [axis[1], axis[0]],
  [axis[1], axis[2]],
  [axis[4], axis[3]],
  [axis[3], axis[4]]
 ]) {
  const length = Math.hypot(a[0] - b[0], a[1] - b[1]),
   reach = d => mid(a, b, 1 + d / length);
  assert.notEqual(corbetsFloor(reach(1.6)[0], 8, reach(1.6)[1]), undefined);
  assert.equal(corbetsFloor(reach(2.2)[0], 8, reach(2.2)[1]), undefined);
  // No step in the camera floor where it hands over to the ground.
  const [x, z] = reach(1.49);
  assert.ok(Math.abs(corbetsFloor(x, 8, z) - ground(x, z)) < 0.08, [x, z].join());
 }
 // Not inside the houses beside the bays, nor in the open court.
 for (const [x, z] of [
  [-17.5, -104],
  [-17.5, -108.2],
  [0.7, -107.6],
  [0.7, -112],
  [-8, -108.8],
  [-10.5, -106]
 ])
  assert.equal(corbetsFloor(x, 8, z), undefined, [x, z].join());
});

// The camera as the app moves it, over the real ground and under the real roofs.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {CameraGround, tunnelFloor} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');

test('Trésor shop heads round off north of the clear rectangular passage', async () => {
 const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
 const {tresor} = await server.ssrLoadModule('/src/places/marketLanes.ts');
 const kit = new Kit({});
 kit.height = ground;
 tresor(kit);
 const fronts = ['solid', 'pane', 'glass'].map(
  key => new Mesh(kit.batches[key].build(), new MeshBasicMaterial({side: DoubleSide}))
 );
 // Look straight into the frontage from the street, measuring north from the south corner.
 const length = Math.hypot(2.49, 19.33);
 const at = (u, y, depth) => [
  3.68 + (19.33 * depth - 2.49 * u) / length,
  y,
  -108.57 - (19.33 * u + 2.49 * depth) / length
 ];
 for (const u of [1, 1.8, 2.65]) assert.ok(!hit(at(u, 9.05, 1), at(u, 9.05, -0.1), ...fronts));
 for (const j of [1, 2, 3]) {
  const u = ((j + 0.5) * length) / 7;
  const [x, , z] = at(u, 0, 0);
  const y = ground(x, z) + 0.32 + 3;
  const glazed = offset => !!hit(at(u + offset, y, 1.6), at(u + offset, y, 0.48), ...fronts);
  assert.ok(glazed(0));
  for (const side of [-1, 1]) assert.equal(glazed(side), j === 3);
 }
});

const city = new CameraGround();
{
 const {columns, rows, minX, minZ, heights} = grid,
  xyz = new Float32Array(columns * rows * 3),
  {offset: start, count: size} = manifest.meshes.roofs.positions;
 heights.forEach((h, i) => {
  xyz.set([minX + 4 * (i % columns), h - 429, minZ + 4 * Math.floor(i / columns)], 3 * i);
 });
 city.add({minX, minZ, width: 4 * (columns - 1), depth: 4 * (rows - 1), columns, rows}, xyz);
 city.roofs = new RoofMap();
 city.roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + start, file.byteOffset + start + size * 4)));
}
const inBay = (x, z) =>
 [corbetsWest, corbetsEast].some(p =>
  p.reduce((odd, [a, b], i) => {
   const [c, d] = p.at(i - 1);
   return odd !== (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b));
  }, false)
 );
// In a bay, in this or another covered way (a long step ends in Passage
// Marval), or where the city's own wall check lets a camera stand.
const allowed = ({x, y, z}) => inBay(x, z) || tunnelFloor(x, y, z) !== undefined || y >= city.roofs.floor(x, z) - 0.01;
/** Set down by a named view, then moved by hand: every stop on the way. */
const hand = ([x, z], [dx, dz], step, moves, y = 8, rise = 0) => {
 const track = [{x, y, z}];
 city.constrain(track[0], true);
 for (let i = 0; i < moves; i++) {
  const p = {...track.at(-1)};
  p.x += dx * step;
  p.y += rise;
  p.z += dz * step;
  city.constrain(p, false);
  track.push(p);
 }
 return track;
};
const heading = degrees => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
const say = ({x, y, z}) => [x, y, z].map(v => v.toFixed(2)).join();
// From wall corner to wall corner of each mouth, and the way out of it.
const mouths = [
 [corbetsWest[0], corbetsWest[5], -1],
 [corbetsWest[2], corbetsWest[3], 1],
 [corbetsEast[0], corbetsEast[3], -1],
 [corbetsEast[1], corbetsEast[2], 1]
].map(([s, n, way]) => {
 const width = Math.hypot(n[0] - s[0], n[1] - s[1]),
  u = [(n[0] - s[0]) / width, (n[1] - s[1]) / width],
  out = [-u[1] * way, u[0] * way];
 return {width, out, at: (l, d) => [s[0] + u[0] * l + out[0] * d, s[1] + u[1] * l + out[1] * d]};
});

test('No step of any length or direction takes the camera through a wall from inside', () => {
 const starts = [axis[1], mid(axis[1], axis[0], 0.08)];
 for (const i of [1, 2, 4]) for (const t of [0.05, 0.35, 0.65, 0.95]) starts.push(mid(axis[i - 1], axis[i], t));
 for (const start of starts)
  for (let a = 0; a < 360; a += 10)
   for (const step of [0.05, 0.78, 3, 18]) {
    const track = hand(start, heading(a), step, Math.min(80, Math.ceil(10 / step) + 2));
    for (const p of track) assert.ok(allowed(p), [start, a, step, say(p)].join(' '));
   }
 // The way the review found out of the bend, and into which wall it now runs.
 const p = hand(axis[1], [-0.155, 0.988], 0.78, 14).at(-1);
 assert.ok(inBay(p.x, p.z), say(p));
});

test('Inside a bay the camera keeps 0.4 m off the surveyed walls and under the lid', () => {
 for (const i of [1, 2, 4])
  for (const t of [0.2, 0.5, 0.8])
   for (let a = 0; a < 360; a += 15)
    for (const p of hand(mid(axis[i - 1], axis[i], t), heading(a), 0.3, 20, 8, 0.05)) {
     if (!inBay(p.x, p.z)) continue;
     assert.ok(p.y < corbetsHead - 0.39, say(p));
     for (let b = 0; b < 360; b += 30) {
      const [c, d] = heading(b);
      assert.equal(hit([p.x, 8, p.z], [p.x + 0.37 * c, 8, p.z + 0.37 * d], houses), undefined, say(p));
     }
    }
});

test('Behind the façades beside a mouth is no place to be, and the street is left alone', () => {
 for (const [i, {width, at}] of mouths.entries())
  for (const l of [-1.2, -0.5, -0.1, width + 0.1, width + 0.5, width + 1.2])
   for (const d of [-0.1, -0.5, -1]) {
    const from = at(width / 2, -0.8),
     to = at(l, d);
    const p = hand(from, [to[0] - from[0], to[1] - from[1]], 1, 1)[1];
    assert.ok(inBay(p.x, p.z) || corbetsFloor(p.x, 8, p.z) !== undefined, [i, l, d, say(p)].join());
   }
 // Beside the mouths of both streets, a move ends where the plain city lets it.
 for (const {width, at} of [mouths[0], mouths[3]])
  for (const l of [-3, -2, -1.2, width + 1.2, width + 2, width + 3])
   for (const d of [1.45, 1.8])
    for (let a = 0; a < 360; a += 20) {
     const [x, z] = at(l, d),
      from = {x, y: 8.4, z};
     if (city.roofs.floor(x, z) > 8.4) continue;
     const p = hand([x, z], heading(a), 0.25, 1, 8.4)[1],
      plain = {x: x + 0.25 * heading(a)[0], y: 8.4, z: z + 0.25 * heading(a)[1]};
     if (corbetsFloor(plain.x, 8, plain.z) !== undefined) continue;
     city.roofs.move(from, plain);
     assert.ok(Math.hypot(p.x - plain.x, p.z - plain.z) < 1e-6, [l, d, a, say(p)].join());
    }
 // Open street in front of the skew Rue Fleury façade.
 const open = hand([-21.6, -105.1], [1, 0], 0.1, 1)[1];
 assert.ok(Math.hypot(open.x + 21.5, open.z + 105.1) < 1e-6, say(open));
});

test('Every mouth lets the camera in, square and at 25 and 45 degrees, and out again', () => {
 let tried = 0;
 for (const [i, {width, out, at}] of mouths.entries())
  for (const angle of [-45, -25, 0, 25, 45])
   for (const side of [-0.4, 0, 0.4]) {
    const c = Math.cos((angle * Math.PI) / 180),
     s = Math.sin((angle * Math.PI) / 180),
     along = [at(1, 0)[0] - at(0, 0)[0], at(1, 0)[1] - at(0, 0)[1]],
     dir = [-out[0] * c - along[0] * s, -out[1] * c - along[1] * s];
    // From open street, never from under a roof, where the wall check is off.
    const start = [3, 2.6, 2.2, 1.9]
     .map(d => at(width / 2 + side + (d * s) / c, d))
     .find(([x, z]) => [0, 0.3, 0.6].every(k => city.roofs.floor(x + dir[0] * k, z + dir[1] * k) <= 8.4));
    if (!start) continue;
    tried++;
    for (const step of [0.02, 0.1, 0.78, 2]) {
     const track = hand(start, dir, step, Math.ceil(7 / step), 8.4);
     assert.ok(
      track.some(p => inBay(p.x, p.z)),
      [i, angle, side, step, say(track.at(-1))].join(' ')
     );
     for (const p of track) assert.ok(allowed(p), [i, angle, side, step, say(p)].join(' '));
    }
   }
 assert.ok(tried > 35, `${tried} ways in`);
 // Out of each mouth, also in one long step.
 for (const [i, {width, out, at}] of mouths.entries())
  for (const step of [0.05, 0.78, 6]) {
   const p = hand(at(width / 2, -1.5), out, step, Math.max(1, Math.ceil(3.3 / step))).at(-1);
   assert.ok(!inBay(p.x, p.z) && allowed(p), [i, step, say(p)].join());
  }
});
