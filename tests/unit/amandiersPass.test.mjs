import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {createServer} from 'vite';
import {
 amandiersAt,
 amandiersFloor,
 amandiersHalf,
 amandiersLength,
 amandiersOpening,
 amandiersPass,
 amandiersReach
} from '../../src/roads/amandiersPass.ts';

const {roads, terrain} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
const head = 41.3;

// Everything the passage draws: the unlit lining and the lit ledge.
const faces = [];
const lining = amandiersPass(undefined, (...p) => faces.push(p));
const built = (() => {
 const positions = [...lining.geometry.getAttribute('position').array],
  indices = [...lining.geometry.getIndex().array];
 for (const [a, b, c, d] of faces) {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 }
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
 geometry.setIndex(indices);
 return new Mesh(geometry, new MeshBasicMaterial({side: DoubleSide}));
})();
const first = (from, to) => {
 const a = new Vector3(...from),
  d = new Vector3(...to).sub(a);
 return new Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObject(built)[0];
};
const at = amandiersAt;
const point = (s, w, y) => {
 const [x, , z] = at(s, w, y);
 return {x, y, z};
};
// Metres along and across, back from a scene point.
const local = ({x, z}) => {
 const [a, , b] = at(0, 0, 0),
  [c, , d] = at(1, 0, 0),
  u = c - a,
  v = d - b;
 return [(x - a) * u + (z - b) * v, (z - b) * u - (x - a) * v];
};

test('The mapped drive runs through the opening and joins both service roads', () => {
 const [a, b] = way(1592911229);
 for (let i = 0; i <= 40; i++) {
  const x = a[0] + ((b[0] - a[0]) * i) / 40,
   z = a[1] + ((b[1] - a[1]) * i) / 40;
  assert.ok(Math.abs(local({x, z})[1]) < 1.4);
  const h = amandiersFloor(x, 40, z);
  assert.ok(h > 38.2 && h < 38.55, `${i}: ${h}`);
  // At eye height nothing is in the way of the mapped line.
 }
 assert.equal(first([a[0], 40, a[1]], [b[0], 40, b[1]]), undefined);
 for (const id of [1592911230, 1592911231]) {
  const p = way(id),
   ends = [p[0], p.at(-1)];
  assert.ok(ends.some(([x, z]) => amandiersFloor(x, 40, z) !== undefined));
 }
});

test('The survey grid carries a hump here that the paving no longer follows', () => {
 const cell = terrain.width / (terrain.columns - 1);
 const h = (x, z) => {
  const u = (x - terrain.minX) / cell,
   v = (z - terrain.minZ) / cell,
   c = Math.floor(u),
   r = Math.floor(v),
   a = u - c,
   b = v - r;
  const g = (i, j) => terrain.heights[c + i + (r + j) * terrain.columns] - 429;
  return a + b <= 1
   ? g(0, 0) * (1 - a - b) + g(1, 0) * a + g(0, 1) * b
   : g(1, 1) * (a + b - 1) + g(1, 0) * (1 - b) + g(0, 1) * (1 - a);
 };
 const [x, , z] = at(9.5, 0, 0);
 assert.ok(h(x, z) - amandiersFloor(x, 40, z) > 1);
});

test('The drawn floor and the camera floor agree over the full width', () => {
 for (let s = 0.2; s < amandiersLength - 0.1; s += 0.45)
  for (const w of [-1.95, -1.2, 0, 0.83, 1.4, 1.95]) {
   const hit = first(at(s, w, 41), at(s, w, 37)),
    [x, , z] = at(s, w, 0);
   assert.ok(Math.abs(hit.point.y - amandiersFloor(x, 40, z)) < 0.2, `${s},${w}: ${hit.point.y}`);
  }
});

test('No wall, pier or edge stands in the drive on any sight line', () => {
 for (const w of [-1.9, -1, 0, 1, 1.9])
  for (const y of [38.8, 40, 41.2]) {
   assert.equal(first(at(-6, w, y), at(26, w, y)), undefined, `${w},${y}`);
   assert.equal(first(at(26, w, y), at(-6, w, y)), undefined, `${w},${y}`);
  }
 // Corner to corner through both mouths.
 assert.equal(first(at(-0.3, -1.9, 40), at(19.4, 1.9, 39.5)), undefined);
 assert.equal(first(at(-0.3, 1.9, 39.5), at(19.4, -1.9, 40)), undefined);
 // Wall to wall and up to the measured head at every metre.
 for (let s = 0.5; s < 17.6; s++) {
  for (const side of [-1, 1])
   for (const y of [38.7, 40, 41.2]) {
    const hit = first(at(s, 0, y), at(s, side * 3, y));
    assert.ok(Math.abs(hit.distance - amandiersHalf) < 0.06, `${s},${side},${y}`);
   }
  for (const w of [-1.9, 0, 1.9]) assert.ok(Math.abs(first(at(s, w, 39), at(s, w, 44)).point.y - head) < 0.01);
 }
});

test('A second skin backs the lining a near plane can slice', () => {
 for (let s = 1; s < 12; s += 2)
  for (const side of [-1, 1]) {
   const hit = first(at(s, side * (amandiersHalf + 0.02), 40), at(s, side * 4, 40));
   assert.ok(hit && hit.distance < 0.6);
  }
 for (let s = 1; s < 18; s += 2) assert.ok(first(at(s, 0, head + 0.02), at(s, 0, 44)).distance < 0.6);
});

test('The camera floor is never given to anything above or beside the drive', () => {
 for (const y of [41.4, 45, 52, 60]) {
  const {x, z} = point(9, 0, y);
  assert.equal(amandiersFloor(x, y, z), undefined);
 }
 for (const [s, w] of [
  [9, -2.3],
  [9, 2.3],
  [-3, 0],
  [22, 0]
 ]) {
  const {x, z} = point(s, w, 40);
  assert.equal(amandiersFloor(x, 40, z), undefined);
 }
 // Rue de Maillefer climbs past the north wall, higher than the soffit.
 for (const id of [40704992, 31775406, 39918841, 683910102]) {
  const p = way(id);
  for (let i = 1; i < p.length; i++)
   for (let t = 0; t <= 1; t += 0.02) {
    const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t,
     z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
    assert.equal(amandiersFloor(x, 40, z), undefined, `${id}`);
   }
 }
});

test('Only the ground between the walls is left out, and never beyond the drawn lining', () => {
 const [, north, south, s, e, reach] = amandiersOpening
  .match(/w>(-[\d.]+)&&w<([\d.]+)&&s>([\d.]+)&&s<([\d.]+)&&distance\(.*\)<(\d+)\./)
  .map(Number);
 // To the north the outer wall is close. To the south lies the solid block.
 assert.ok(-north > amandiersHalf - 0.05 && -north <= amandiersHalf);
 assert.ok(south >= amandiersHalf && south <= 2.5);
 assert.ok(s >= 0 && s < 0.3 && e <= amandiersLength && e > amandiersLength - 0.3);
 assert.ok(reach < amandiersReach);
 assert.match(readFileSync('src/roads/railDetails.ts', 'utf8'), /amandiersPass\(ground, face\), amandiersReach\]/);
 // Every open corner has paving over it.
 for (const u of [s, e]) for (const v of [-2.0, 0, 2.0]) assert.ok(first(at(u, v, 41), at(u, v, 37)).point.y > 38.1);
});

// The camera rule itself, on the graded ground the viewer draws and the
// surveyed roofs.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const load = name => server.ssrLoadModule('/src/' + name + '.ts');
const {CameraGround, tunnelFloor} = await load('ground/cameraGround');
const {RoofMap} = await load('ground/roofMap');
const {indexGrades} = await load('ground/streetGrades');
const {groundCuts} = await load('ground/groundCuts');
const {cutPositions} = await load('roads/rail');
const {outerHeight} = await load('data/geography');
const g = JSON.parse(readFileSync('public/data/geography.json'));
g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
indexGrades(g.roads);
const grids = groundCuts(g)
 .filter(c => c.minX < -1880 && c.minX + c.width > -1935 && c.minZ < 775 && c.minZ + c.depth > 730)
 .map(c => [c, cutPositions(c, {height: (x, z) => outerHeight(g, x, z, true)})]);
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 file = readFileSync('public/data/buildings.bin'),
 {offset, count} = manifest.meshes.roofs.positions;
const roofs = new RoofMap();
roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4)));
roofs.trim();
const camera = (s, w, y = 40.35) => {
 const ground = new CameraGround();
 for (const [cut, xyz] of grids) ground.add(cut, xyz);
 ground.roofs = roofs;
 const p = point(s, w, y);
 ground.constrain(p, true);
 return [ground, p];
};
const step = (ground, p, ds, dw, dy = 0) => {
 const [s, w] = local(p),
  q = point(s + ds, w + dw, p.y + dy);
 ground.constrain(q, false);
 Object.assign(p, q);
 return local(p);
};
const lost = p => roofs.closed(p) && tunnelFloor(p.x, p.y, p.z) === undefined;

test('The graded ground meets the camera floor at both ends of the porches', () => {
 assert.ok(grids.length > 0);
 const [ground] = camera(-4, 0);
 for (const s of [-1.85, -0.8, 0, 19.1, 19.9, 20.95])
  for (const w of [-1.9, 0, 1.9]) {
   const {x, z} = point(s, w, 0),
    gap = amandiersFloor(x, 40, z) - ground.height(x, z);
   assert.ok(Math.abs(gap) < 0.3, `${s},${w}: ${gap}`);
  }
 // In between, the survey's ground is the hump.
 const {x, z} = point(9.5, -1, 0);
 assert.ok(ground.height(x, z) - amandiersFloor(x, 40, z) > 2);
});

test('Slow and long steps enter at either mouth from the open road, without a jump in height', () => {
 for (const size of [0.01, 0.08, 0.5, 0.9, 3])
  for (const [from, dir] of [
   [-6, 1],
   [amandiersLength + 6, -1]
  ]) {
   const [ground, p] = camera(from, 0.3);
   assert.ok(!roofs.closed(p));
   for (let i = 0; i * size < 15; i++) {
    const {y} = p;
    step(ground, p, dir * size, 0);
    assert.ok(Math.abs(p.y - y) < 0.12, `${size} from ${from}: ${y} to ${p.y}`);
   }
   const [s] = local(p);
   assert.ok(s > 5 && s < 14, `${size} from ${from} ended at ${s}`);
  }
});

test('Slow steps pass both mouths over the whole width, in and out', () => {
 const stuck = [];
 for (let v = -20; v <= 20; v++)
  for (const [from, to] of [
   [-4, 4],
   [4, -4],
   [amandiersLength + 4, amandiersLength - 4],
   [amandiersLength - 4, amandiersLength + 4]
  ])
   for (const size of [0.02, 0.15]) {
    const w = v / 10,
     dir = Math.sign(to - from),
     [ground, p] = camera(from, w);
    // The bank and the houses beside the road may stand in the way further out.
    if (roofs.closed(p)) continue;
    for (let i = 0; i * size < 8; i++) {
     const {y} = p;
     step(ground, p, dir * size, 0);
     if (local(p)[0] > -2 && local(p)[0] < amandiersLength + 2)
      assert.ok(Math.abs(p.y - y) < 0.12, `${w} ${from}: ${y} to ${p.y}`);
    }
    const [s] = local(p);
    if ((s - to) * dir < -0.5)
     stuck.push(`w ${w} from ${from.toFixed(1)} by ${size} at s ${s.toFixed(2)}, w ${local(p)[1].toFixed(2)}`);
   }
 assert.deepEqual(stuck, []);
});

test('No step ends inside the building, whatever its length or direction', () => {
 for (const s of [0.5, 5, 9.5, 14, 18.6])
  for (const w of [-1, 0, 1])
   for (let a = 0; a < 24; a++)
    for (const far of [0.06, 0.8, 6, 18, 150])
     for (const slope of [0, 0.25, 1]) {
      const [ground, p] = camera(s, w);
      for (let i = 0; i < 3; i++) {
       const [u, v] = step(
        ground,
        p,
        far * Math.cos((a * Math.PI) / 12),
        far * Math.sin((a * Math.PI) / 12),
        far * slope
       );
       const where = [s, w, a, far, slope, i, u, v, p.y].join();
       assert.ok(!lost(p), where);
       // Away from the ends of the walls, a near plane's reach off both.
       if (u > 1.7 && u < amandiersLength - 1.7 && p.y < head) assert.ok(Math.abs(v) < amandiersHalf - 1.5, where);
      }
     }
});

test('Pushed at a wall the camera stays inside, and it walks out of both mouths', () => {
 for (const size of [0.05, 0.6, 5])
  for (const side of [-1, 1]) {
   const [ground, p] = camera(9, 0);
   for (let i = 0; i < Math.min(60, 100 / size); i++) step(ground, p, 0, side * size);
   const [s, w] = local(p);
   assert.ok(s > 2 && s < 16 && Math.abs(w - side * (amandiersHalf - 1.65)) < 0.05, `${size}: ${s},${w}`);
  }
 for (const dir of [-1, 1]) {
  const [ground, p] = camera(9, 0);
  for (let i = 0; i < 40; i++) step(ground, p, dir * 0.4, 0);
  const [s] = local(p);
  assert.ok(Math.abs(s - 9 - dir * 16) < 0.3, `left at ${s}`);
 }
});

test('Pressed at either wall, over the full length, the view never slices the lining', () => {
 // A corner of the near plane, a metre ahead, in a view twice as wide as high
 // and tilted by ten degrees. The lining stands 4 cm inside the wall.
 const up = Math.tan(Math.PI / 6),
  tilt = Math.PI / 18,
  reach = Math.hypot(Math.cos(tilt) + up * Math.sin(tilt), 2 * up);
 for (let s = 0.5; s < amandiersLength; s += 0.5)
  for (const side of [-1, 1])
   for (const along of [-0.1, 0, 0.1]) {
    const [ground, p] = camera(s, 0);
    for (let i = 0; i < 30; i++) step(ground, p, along / 10, side * 0.1);
    const [u, w] = local(p);
    if (u < 0 || u > amandiersLength) continue;
    assert.ok(Math.abs(w) + reach < amandiersHalf - 0.04, `${s},${side}: ${u},${w}`);
   }
});

test('Beside a mouth the front still stops the camera', () => {
 for (const [from, dir] of [
  [-6, 1],
  [amandiersLength + 6, -1]
 ]) {
  const [ground, p] = camera(from, 4.5);
  for (let i = 0; i < 60; i++) step(ground, p, dir * 0.3, 0);
  const [s] = local(p);
  assert.ok(!lost(p) && (s < 0 || s > amandiersLength), `through the front at ${s}`);
 }
});

test('A set view close to a wall is left where it is', () => {
 const [, p] = camera(9, 1.9, 40.4);
 assert.ok(Math.abs(local(p)[1] - 1.9) < 1e-6 && p.y === 40.4);
});
