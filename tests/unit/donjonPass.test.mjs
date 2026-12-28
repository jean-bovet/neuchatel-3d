import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {
 donjonBare,
 donjonCut,
 donjonFloor,
 donjonGrade,
 donjonGround,
 donjonKeep,
 donjonMouths,
 donjonOpen,
 donjonOpening,
 donjonPass,
 donjonReach,
 donjonRim,
 donjonSections,
 donjonSpot
} = await server.ssrLoadModule('/src/roads/donjonPass.ts');
const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const {roads} = json('public/data/geography.json');
const {terrain} = json('public/data/terrain-core.json');
// The two real grids the camera walks on, the hill one graded as in the app.
const hill = json('public/data/hill.json');
const heights = readFileSync('public/data/hill-heights.bin');
const surveyed = Array.from(new Uint16Array(heights.buffer.slice(heights.byteOffset)), y => 429 + y / 1000);
hill.heights = [...surveyed];
donjonGrade(hill);
const drawnGrid = ({columns, rows, width, depth, minX, minZ}, heights) => {
 const xyz = new Float32Array(columns * rows * 3);
 heights.forEach((h, i) => {
  xyz[3 * i] = minX + ((i % columns) * width) / (columns - 1);
  xyz[3 * i + 1] = h - 429;
  xyz[3 * i + 2] = minZ + (Math.floor(i / columns) * depth) / (rows - 1);
 });
 return xyz;
};
const camera = new CameraGround();
camera.add(terrain, drawnGrid(terrain, terrain.heights));
camera.add(hill, drawnGrid(hill, hill.heights));
const before = new CameraGround();
before.add(terrain, drawnGrid(terrain, terrain.heights));
before.add(hill, drawnGrid(hill, surveyed));

const manifest = json('public/data/buildings-manifest.json');
const bin = readFileSync('public/data/buildings.bin');
const buffer = ({offset, count}) =>
 new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4));
const xyz = buffer(manifest.meshes.walls.positions);
const roofs = new RoofMap();
roofs.add(buffer(manifest.meshes.roofs.positions));
roofs.trim();
camera.roofs = roofs;
const walls = [];
for (const b of manifest.buildings) {
 const [x0, , z0, x1, , z1] = b.bounds;
 if (x1 < -240 || x0 > -170 || z1 < -125 || z0 > -75) continue;
 const {firstVertex, vertexCount} = b.meshes.walls;
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  walls.push({id: b.id.slice(3, 11), p: [0, 1, 2].map(j => [...xyz.subarray((i + j) * 3, (i + j) * 3 + 3)])});
}
const house = '3DFD7DA9';
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Every triangle a line from a to b meets.
function hits(triangles, a, b) {
 const d = sub(b, a),
  found = [];
 for (const {id, p} of triangles) {
  const e1 = sub(p[1], p[0]),
   e2 = sub(p[2], p[0]),
   h = cross(d, e2),
   det = dot(e1, h);
  if (Math.abs(det) < 1e-9) continue;
  const s = sub(a, p[0]),
   u = dot(s, h) / det,
   q = cross(s, e1),
   v = dot(d, q) / det,
   t = dot(e2, q) / det;
  if (u < 0 || v < 0 || u + v > 1 || t <= 0 || t >= 1) continue;
  found.push({id, t, at: a.map((c, i) => c + d[i] * t)});
 }
 return found.sort((a, b) => a.t - b.t);
}
const stones = [];
const mesh = donjonPass(camera, (...q) => stones.push(q));
const corner = mesh.geometry.getAttribute('position'),
 index = mesh.geometry.getIndex(),
 lining = [];
for (let i = 0; i < index.count; i += 3)
 lining.push({
  p: [0, 1, 2].map(j => {
   const v = index.getX(i + j);
   return [corner.getX(v), corner.getY(v), corner.getZ(v)];
  })
 });

// Each mouth from outside: s along the wall from the first jamb, out from it.
const mouths = Object.entries(donjonMouths).map(([name, m]) => {
 const {a, b} = m,
  width = Math.hypot(b[0] - a[0], b[1] - a[1]),
  ux = (b[0] - a[0]) / width,
  uz = (b[1] - a[1]) / width;
 // Out of the house is the side where the way is not.
 const way = donjonSpot((a[0] + b[0]) / 2 + uz * 1.2, (a[1] + b[1]) / 2 - ux * 1.2);
 const flip = way && way.south < 0 && way.north < 0 ? -1 : 1;
 return {
  ...m,
  name,
  width,
  r: width / 2,
  at: (s, out) => [a[0] + ux * s + uz * out * flip, a[1] + uz * s - ux * out * flip],
  out: (x, z) => ((x - a[0]) * uz - (z - a[1]) * ux) * flip,
  along: (x, z) => (x - a[0]) * ux + (z - a[1]) * uz,
  floor: s => m.sill[0] + ((m.sill[1] - m.sill[0]) * s) / width
 };
});
const inside = (x, z) => {
 const spot = donjonSpot(x, z);
 return spot && spot.south < 0 && spot.north < 0 ? spot : undefined;
};
// Points through the whole plan of the way, 20 cm apart.
const plan = [];
for (let x = -221; x < -187; x += 0.2)
 for (let z = -106; z < -91; z += 0.2) {
  const spot = inside(x, z);
  if (spot) plan.push({x, z, spot});
 }

test('the way follows the mapped footway through one house, with a mouth in three of its walls', () => {
 const way = roads.find(r => r.id === 1125678761);
 assert.equal(way.tunnel, 'yes');
 const [first, , last] = way.points;
 const [west, east] = mouths;
 assert.ok(Math.abs(west.out(...first)) < 0.6 && west.along(...first) > 0 && west.along(...first) < west.width);
 assert.ok(Math.abs(east.out(...last)) < 1 && east.along(...last) > -0.2 && east.along(...last) < east.width);
 for (const m of mouths) {
  // Both jambs and the crown stand on a surveyed wall of the house.
  for (const s of [0.05, m.r, m.width - 0.05]) {
   const y = m.floor(s) + 1,
    [ax, az] = m.at(s, 0.3),
    [bx, bz] = m.at(s, -0.3),
    met = hits(walls, [ax, y, az], [bx, y, bz]);
   assert.equal(met.length, 1, `${m.name} at ${s}`);
   assert.equal(met[0].id, house);
   assert.ok(Math.abs(met[0].t - 0.5) < 0.05, `${m.name} wall ${met[0].t}`);
  }
  assert.ok(m.width > 2 && m.width < 3.3 && m.crown - m.floor(m.r) > 2.3 && m.crown - m.floor(m.r) < 3);
 }
});

test('the floor meets the ground at every mouth and is the drawn floor inside', () => {
 for (const {x, z, spot} of plan) {
  const floor = donjonFloor(x, spot.floor + 1.8, z),
   down = hits(lining, [x, spot.floor + 1, z], [x, spot.floor - 0.2, z])[0];
  assert.ok(down, `no drawn floor at ${x}, ${z}`);
  assert.ok(Math.abs(down.at[1] - floor) < 0.04, `floor ${floor} drawn at ${down.at[1]}`);
  // Nothing of the ground is left above it.
  if (!donjonCut(x, z)) assert.ok(camera.height(x, z) < floor - 0.01, `ground at ${x}, ${z}: ${camera.height(x, z)}`);
 }
 for (const m of mouths)
  for (let s = 0.05; s < m.width; s += 0.1) {
   let last;
   for (let out = -2; out <= 4; out += 0.05) {
    const [x, z] = m.at(s, out),
     ground = camera.height(x, z),
     stand = donjonFloor(x, ground + 1.8, z) ?? ground;
    if (out > 0.05) assert.ok(Math.abs(stand - ground) < 0.3, `${m.name} ${s} ${out}: ${stand} over ${ground}`);
    if (out < 0 && m.name !== 'street' && !inside(x, z)) continue;
    if (last !== undefined) assert.ok(Math.abs(stand - last) < 0.09, `step ${m.name} ${s} ${out}: ${last} to ${stand}`);
    last = stand;
   }
  }
});

// Inside the house: an odd number of its outer walls on the way out, whichever way.
const shell = walls.filter(w => w.id === house);
const indoors = (x, z) =>
 [
  [3, 80],
  [-5, -80]
 ].some(([u, v]) => new Set(hits(shell, [x, 34.4, z], [x + u, 34.4, z + v]).map(h => h.t.toFixed(4))).size % 2);
const around = [
 [0.5, 0],
 [-0.5, 0],
 [0, 0.5],
 [0, -0.5],
 [0.5, -0.5],
 [-0.5, 0.5]
];
test('the ground is lowered only under the house, and its edge is given back to the city grid', () => {
 let lowered = 0;
 for (let i = 0; i < surveyed.length; i++) {
  if (hill.heights[i] === surveyed[i]) continue;
  lowered++;
  assert.ok(hill.heights[i] < surveyed[i]);
  const x = hill.minX + (i % hill.columns) / 2,
   z = hill.minZ + Math.floor(i / hill.columns) / 2;
  // Its triangles stay in the house, or it stands under an arch and comes down to the sill.
  const under = mouths.some(m => m.out(x, z) > -0.75 && m.along(x, z) > -0.25 && m.along(x, z) < m.width + 0.25);
  if (under && hill.heights[i] - 429 > 30.8) continue;
  for (const [u, v] of around) assert.ok(indoors(x + u, z + v), `${x}, ${z} is lowered into the street`);
 }
 assert.ok(lowered > 100, `${lowered} lowered`);
 // Outside, away from the arches, the ground is the same to the millimetre.
 for (let x = -230; x < -180; x += 0.25)
  for (let z = -112; z < -84; z += 0.25) {
   if (Math.abs(camera.height(x, z) - before.height(x, z)) < 1e-3 || indoors(x, z)) continue;
   if (mouths.some(m => Math.abs(m.out(x, z)) < 0.75 && m.along(x, z) > -0.8 && m.along(x, z) < m.width + 0.8))
    continue;
   assert.fail(`ground moved at ${x}, ${z}`);
  }
 // The city grid shares the northern edge row: it gets the surveyed heights.
 const shared = [];
 for (let x = -222; x <= -206; x += 4) shared.push(x, 0, -94);
 const row = new Float32Array(shared);
 for (let i = 0; i < row.length; i += 3) {
  const k = (row[i + 2] - hill.minZ) * 2 * hill.columns + (row[i] - hill.minX) * 2;
  row[i + 1] = hill.heights[k] - 429;
 }
 const drawn = [...row];
 donjonRim(row);
 let back = 0;
 for (let i = 0; i < row.length; i += 3) {
  const k = (row[i + 2] - hill.minZ) * 2 * hill.columns + (row[i] - hill.minX) * 2;
  if (row[i + 1] !== drawn[i + 1]) back++;
  assert.ok(Math.abs(row[i + 1] - (surveyed[k] - 429)) < 1e-4);
 }
 assert.ok(back >= 2, `${back} points given back`);
 // The cut in the city grid stays inside the western wall and near the way.
 for (let x = -226; x < -200; x += 0.1)
  for (let z = -100; z < -88; z += 0.1) {
   if (!donjonCut(x, z)) continue;
   const spot = donjonSpot(x, z);
   assert.ok(mouths[0].out(x, z) < 0 && spot && Math.max(spot.south, spot.north) < 0.9, `cut at ${x}, ${z}`);
  }
});

test('nothing above or beside the way is given its floor', () => {
 for (let x = -230; x < -180; x += 0.25)
  for (let z = -112; z < -84; z += 0.25) {
   const spot = donjonSpot(x, z),
    away = mouths.every(m => {
     const out = m.out(x, z),
      s = m.along(x, z);
     const wide = 0.05 + (out > 0 ? 0.5 + 1.2 * out : 0);
     return out < -0.9 || out > 2 || s < -wide || s > m.width + wide;
    });
   for (const y of [35.8, 37, 38, 40, 45, 60]) {
    const floor = donjonFloor(x, y, z);
    // Only the open sky in front of a mouth, no higher than four metres.
    const front = mouths.some(m => m.out(x, z) > 0 && m.out(x, z) <= 2);
    assert.ok(floor === undefined || (front && y < floor + 4.11), `${x} ${y} ${z}`);
   }
   if (away && (!spot || Math.max(spot.south, spot.north) > 0.05)) assert.equal(donjonFloor(x, 33, z), undefined);
  }
});

test('any step from inside stays between the walls and under the ceiling, or leaves by a mouth', () => {
 let held = 0,
  left = 0;
 const starts = plan.filter(({spot}, i) => i % 37 === 0 && spot.south < -0.92 && spot.north < -0.92);
 assert.ok(starts.length > 5, `${starts.length} starts`);
 for (const {x, z, spot} of starts)
  for (const step of [0.05, 0.5, 2, 4.9, 5.1, 14, 40, 200])
   for (let turn = 0; turn < 24; turn++)
    for (const slope of [0, 0.3, -0.05]) {
     let p = {x, y: spot.floor + 1.85, z};
     camera.constrain(p, true);
     for (let i = 0; i < 3; i++) {
      const angle = (turn * Math.PI) / 12;
      p = {x: p.x + step * Math.cos(angle), y: p.y + slope * step, z: p.z + step * Math.sin(angle)};
      camera.constrain(p, false);
      const now = inside(p.x, p.z),
       note = `${x.toFixed(1)}, ${z.toFixed(1)} by ${step} towards ${turn * 15}, ${slope}, step ${i + 1}: ${p.x}, ${p.y}, ${p.z}`;
      if (now && p.y < now.floor + 3.2) {
       held++;
       assert.ok(p.y < now.floor + 2.96 && p.y > now.floor + 1.79, `at the ceiling: ${note}`);
       if (
        mouths.every(
         m =>
          m.out(p.x, p.z) < (m.name === 'street' ? -1.8 : -0.9) ||
          m.along(p.x, p.z) < -0.8 ||
          m.along(p.x, p.z) > m.width + 0.8
        )
       )
        assert.ok(Math.max(now.south, now.north) < -0.85, `at a wall: ${note}`);
      } else left++;
      if (donjonFloor(p.x, p.y, p.z) === undefined) assert.ok(!roofs.closed(p), `in a house: ${note}`);
     }
    }
 assert.ok(held > 5000 && left > 500, `${held} held, ${left} left`);
});

const narrow = [];
let tried = 0;
test('walking pace carries the camera in at every mouth and out again, straight and at an angle, over its width', () => {
 for (const m of mouths)
  for (const share of [0.04, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 0.96])
   for (const turn of [-45, -25, 0, 25, 45])
    for (const [step, back] of [
     [0.03, 0],
     [0.4, 0],
     ...[0, 0.25, 0.5, 0.75].flatMap(v => [
      [0.9, v],
      [1.6, v]
     ])
    ]) {
     const note = `${m.name} at ${share}, ${turn}°, ${step} m, ${back} nearer`,
      angle = (turn * Math.PI) / 180,
      s = m.width * share;
     // Aimed at the jamb itself, it stops there like at any wall.
     const aim = s + Math.tan(angle) * 0.45;
     if (aim < 0.05 || aim > m.width - 0.05) continue;
     tried++;
     const [ex, ez] = m.at(s, 0),
      [ix, iz] = m.at(s + Math.sin(angle), -Math.cos(angle)),
      dx = ix - ex,
      dz = iz - ez;
     // From open ground, as far back as the houses opposite allow.
     const shut = d => roofs.closed({x: ex - dx * d, y: camera.height(ex - dx * d, ez - dz * d) + 1.9, z: ez - dz * d});
     let far = 5;
     for (let d = 5; d > 2.9; d -= 0.1) if (shut(d)) far = d - 0.6;
     if (far < 2.2) {
      narrow.push(note);
      continue;
     }
     let p = {x: ex - dx * (far - back), y: 0, z: ez - dz * (far - back)};
     p.y = camera.height(p.x, p.z) + 1.9;
     camera.constrain(p, true);
     let top = 0,
      entered = false;
     for (let i = 0; i < (far + 5) / step && !entered; i++) {
      p = {x: p.x + dx * step, y: p.y, z: p.z + dz * step};
      camera.constrain(p, false);
      top = Math.max(top, p.y);
      entered = m.out(p.x, p.z) < -1.2 && Boolean(inside(p.x, p.z));
     }
     assert.ok(entered, `did not enter: ${note}, ${m.out(p.x, p.z)}`);
     assert.ok(top < 35.5, `climbed to ${top}: ${note}`);
     // And straight back the way it came.
     for (let i = 0; i < 8 / step; i++) {
      p = {x: p.x - dx * step, y: p.y, z: p.z - dz * step};
      camera.constrain(p, false);
      top = Math.max(top, p.y);
      if (m.out(p.x, p.z) > 2.2) break;
     }
     assert.ok(m.out(p.x, p.z) > 1.5, `stuck: ${note}, ${m.out(p.x, p.z)}`);
     assert.ok(top < 35.5, `climbed out to ${top}: ${note}`);
    }
 // Every start has open ground behind it.
 assert.deepEqual(narrow, []);
 assert.ok(tried > 1000, `${tried} walks`);
});

test('the whole way can be walked both ways, drifting sideways, with a low or a raised eye', () => {
 const axis = donjonSections.map(({s, n}) => [(s[0] + n[0]) / 2, (s[1] + n[1]) / 2]);
 const failed = [];
 let walks = 0;
 for (const westward of [true, false]) {
  const line = westward ? [...axis].reverse() : axis,
   goal = westward ? mouths[0] : mouths[1];
  for (const step of [0.02, 0.05, 0.15, 0.4, 0.8, 1.5])
   for (const drift of [0, 12, -12, 25, -25, 40, -40])
    for (const eye of [1.8, 2.4, 2.9]) {
     walks++;
     const [ax, az] = line[0],
      [bx, bz] = line[1],
      l = Math.hypot(bx - ax, bz - az);
     let p = {x: ax + ((bx - ax) * 1.3) / l, y: 0, z: az + ((bz - az) * 1.3) / l};
     p.y = donjonFloor(p.x, 33, p.z) + eye;
     camera.constrain(p, true);
     let far = 0,
      problem = '';
     for (let i = 0; i < 80 / step && !problem && goal.out(p.x, p.z) < 0.5; i++) {
      // Along the leg the camera is on, turned by the drift. A drift that a wall stops is given up every other metre.
      let k = 1,
       near = Infinity;
      for (let j = 1; j < line.length; j++) {
       const [ex, ez] = line[j - 1],
        [fx, fz] = line[j],
        t = Math.max(
         0,
         Math.min(1, ((p.x - ex) * (fx - ex) + (p.z - ez) * (fz - ez)) / ((fx - ex) ** 2 + (fz - ez) ** 2))
        ),
        d = Math.hypot(p.x - ex - (fx - ex) * t, p.z - ez - (fz - ez) * t);
       if (d < near) {
        near = d;
        k = j;
       }
      }
      const turn = Math.floor((i * step) / 2) % 2 ? 0 : (drift * Math.PI) / 180,
       angle = Math.atan2(line[k][1] - line[k - 1][1], line[k][0] - line[k - 1][0]) + turn;
      p = {x: p.x + step * Math.cos(angle), y: p.y, z: p.z + step * Math.sin(angle)};
      camera.constrain(p, false);
      const now = inside(p.x, p.z);
      far = i * step;
      if (now && donjonFloor(p.x, p.y, p.z) === undefined)
       problem = `lost its cover, ${(p.y - now.floor).toFixed(2)} up`;
      else if (now && p.y < now.floor + 1.79) problem = 'below the eye';
      else if (!now && donjonFloor(p.x, p.y, p.z) === undefined && roofs.closed(p)) problem = 'in the house';
     }
     if (!problem && goal.out(p.x, p.z) < 0.5) {
      // Through the wide arch onto the street is a way out too.
      if (!drift || mouths[2].out(p.x, p.z) < 0.5) problem = 'stuck';
     }
     if (problem)
      failed.push(
       `${westward ? 'west' : 'east'}ward, ${step} m, ${drift}°, eye ${eye}: ${problem} after ${far.toFixed(1)} m`
      );
    }
 }
 assert.deepEqual(failed, []);
 assert.equal(walks, 252);
});

test('the way is open to the eye from mouth to mouth, and every other wall still stands', () => {
 const blocked = (a, b) => hits(walls, a, b).filter(h => !donjonOpen(...h.at));
 const [west, east, street] = mouths;
 const eye = (m, s, out, h) => {
  const [x, z] = m.at(s, out);
  return [x, m.floor(m.r) + h, z];
 };
 const axis = donjonSections.map(({s, n, floor}) => [
  (s[0] + n[0]) / 2,
  (floor[0] + floor[1]) / 2 + 1.7,
  (s[1] + n[1]) / 2
 ]);
 for (let i = 1; i < axis.length; i++) assert.deepEqual(blocked(axis[i - 1], axis[i]), [], `leg ${i}`);
 for (const m of [west, east, street])
  for (const s of [0.1, m.r, m.width - 0.1]) {
   assert.deepEqual(blocked(eye(m, s, 0.6, 1), eye(m, s, -0.6, 1)), [], `${m.name} at ${s}`);
   // Down to the sill, which follows the slope.
   const low = m.floor(s) - m.floor(m.r) + 0.03;
   assert.deepEqual(blocked(eye(m, s, 0.6, low), eye(m, s, -0.6, low)), [], `${m.name} sill at ${s}`);
   // Closed beside the jambs, over the haunches and above the crown.
   assert.ok(blocked(eye(m, m.r, 0.6, 3.1), eye(m, m.r, -0.6, 3.1)).length, `${m.name} above`);
  }
 for (const m of mouths)
  for (const [s, h] of [
   [-0.1, 1],
   [m.width + 0.1, 1],
   [0.15, m.crown - m.floor(m.r) - 0.2],
   [m.width - 0.15, m.crown - m.floor(m.r) - 0.2]
  ])
   assert.ok(blocked(eye(m, s, 0.6, h), eye(m, s, -0.6, h)).length, `${m.name} open at ${s}, ${h}`);
 // Only this house loses anything, and only where the way runs.
 let open = 0;
 for (const {id, p} of walls) {
  const n = Math.max(2, Math.ceil(Math.max(...[0, 1, 2].map(i => Math.hypot(...sub(p[i], p[(i + 1) % 3])))) / 0.2));
  for (let i = 0; i <= n; i++)
   for (let j = 0; j <= n - i; j++) {
    const q = p[0].map((c, k) => (c * (n - i - j) + p[1][k] * i + p[2][k] * j) / n);
    if (!donjonOpen(...q)) continue;
    open++;
    assert.equal(id, house);
    const spot = donjonSpot(q[0], q[2]),
     sill = mouths.some(
      m => Math.abs(m.out(q[0], q[2])) < 0.2 && m.along(q[0], q[2]) > 0 && m.along(q[0], q[2]) < m.width
     );
    assert.ok(sill || (spot && Math.max(spot.south, spot.north) < 0.8 && q[1] < 35.6), `opened at ${q}`);
   }
 }
 assert.ok(open > 200, `${open} open samples`);
});

test('the shaders leave out what the rules say', () => {
 // From afar the walls are whole again, before the lining behind them goes.
 assert.ok(donjonOpening.includes(`distance(cameraPosition,vCityPos)<${donjonReach - 12}.&&`));
 const js = text =>
  text
   .replace(`distance(cameraPosition,vCityPos)<${donjonReach - 12}.&&`, '')
   .replace(/vec2 q/g, 'let q')
   .replace(/float (n|s|r)\b/g, 'let $1')
   .replace(/vCityPos\.xz-vec2\(([^,()]+),([^()]+)\)/g, '[P[0]-($1),P[2]-($2)]')
   .replace(/metres-vec2\(([^,()]+),([^()]+)\)/g, '[P[0]-($1),P[2]-($2)]')
   .replace(/vec2\(([^()]*)\)/g, '[$1]')
   .replace(/vCityPos\.([xyz])/g, (_, c) => `P[${'xyz'.indexOf(c)}]`)
   .replace(/metres\.x/g, 'P[0]')
   .replace(/metres\.y/g, 'P[2]')
   .replace(/\b(abs|sqrt|max)\(/g, 'Math.$1(')
   .replace(/discard/g, 'return true');
 const wall = new Function('P', 'dot', js(donjonOpening) + 'return false;'),
  ground = new Function('P', 'dot', js(donjonGround) + 'return false;');
 const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
 let seed = 7;
 const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const count = {wall: 0, ground: 0, differ: 0};
 for (let i = 0; i < 60000; i++) {
  // Half of the points stand near a mouth, where the cuts are.
  const m = mouths[i % 3],
   [x, z] =
    i % 2 ? m.at(random() * m.width * 1.2 - 0.3, random() * 0.6 - 0.3) : [-226 + 42 * random(), -108 + 20 * random()],
   p = [x, 30 + 7 * random(), z];
  if (donjonOpen(...p)) count.wall++;
  if (donjonCut(x, z)) count.ground++;
  if (wall(p, dot2) !== donjonOpen(...p)) count.differ++;
  if (ground(p, dot2) !== donjonCut(x, z)) count.differ++;
 }
 assert.ok(count.wall > 3000 && count.ground > 2000 && count.differ < 40, JSON.stringify(count));
});

test('the lining is closed all round, faces its viewer and leaves the walking space free', () => {
 assert.equal(mesh.name, 'Rue du Château covered footway');
 const eyes = plan.filter(({spot}, i) => i % 11 === 0 && spot.south < -0.75 && spot.north < -0.75);
 let through = 0;
 const arch = (from, d) =>
  mouths.some(m => {
   const from0 = m.out(from[0], from[2]),
    t = -from0 / (m.out(from[0] + d[0], from[2] + d[2]) - from0),
    at = from.map((v, i) => v + d[i] * t),
    s = m.along(at[0], at[2]);
   return t > 0 && s > -0.03 && s < m.width + 0.03 && at[1] < m.crown + 0.03 && at[1] > m.floor(s) - 0.05;
  });
 for (const {x, z, spot} of eyes) {
  const from = [x, spot.floor + 1.8, z];
  for (let turn = 0; turn < 36; turn++)
   for (const pitch of [-0.9, -0.3, 0, 0.35, 0.9]) {
    const angle = (turn * Math.PI) / 18,
     d = [Math.cos(angle) * Math.cos(pitch), Math.sin(pitch), Math.sin(angle) * Math.cos(pitch)],
     met = hits(
      lining,
      from,
      from.map((v, i) => v + d[i] * 60)
     );
    if (!met.length) {
     // Out through an arch, and nowhere else.
     through++;
     assert.ok(arch(from, d), `a gap at ${from.map(v => v.toFixed(2))} towards ${turn * 10}, ${pitch}`);
     continue;
    }
    // The first face met is seen from its front.
    const {p} = lining.find(
     t =>
      hits(
       [t],
       from,
       met[0].at.map((v, i) => v + d[i] * 0.001)
      ).length
    );
    assert.ok(dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), d) < 0, `seen from behind at ${met[0].at}`);
    // A near plane one metre off may cut through the wall: the second skin closes it.
    if (Math.max(spot.south, spot.north) < -0.8 && Math.abs(pitch) < 0.4) {
     const past = hits(
      lining,
      from.map((v, i) => v + d[i] * 1.0),
      from.map((v, i) => v + d[i] * 60)
     );
     const spotThere = donjonSpot(x + d[0], z + d[2]);
     if (spotThere && Math.max(spotThere.south, spotThere.north) > 0)
      assert.ok(past.length || arch(from, d), `open behind the wall at ${met[0].at} from ${from} ${d}`);
    }
   }
 }
 assert.ok(through > 20, `${through} rays through the arches`);
 // No lining stands in the walking space.
 for (const {p} of lining)
  for (let i = 0; i <= 20; i++)
   for (let j = 0; j <= 20 - i; j++) {
    const q = p[0].map((c, k) => (c * (20 - i - j) + p[1][k] * i + p[2][k] * j) / 20),
     spot = donjonSpot(q[0], q[2]);
    if (!spot || Math.max(spot.south, spot.north) > -0.05) continue;
    const h = q[1] - spot.floor;
    // The end walls come down to their arches.
    const end = mouths.some(m => m.out(q[0], q[2]) > -0.95 && m.out(q[0], q[2]) < 0.05 && q[1] > m.crown - m.r - 0.01);
    assert.ok(h < 0.05 || h > 3.05 || end, `lining at ${q.map(v => v.toFixed(2))}`);
   }
});

test('no light comes in over the end arches, looking up from close by', () => {
 let rays = 0;
 const gaps = [];
 for (const m of mouths.slice(0, 2)) {
  // The end of the lining, without the many small triangles of the slope behind the north wall.
  const end = lining.filter(
   ({p}) => Math.max(...p.map(q => q[1])) > m.crown - 0.5 && Math.max(...p.map(q => m.out(q[0], q[2]))) > -3
  );
  for (const deep of [0.9, 1.4, 2])
   for (const eye of [1.8, 2.4, 2.9])
    for (const yaw of [-30, 0, 30]) {
     const [x, z] = m.at(m.r, -deep),
      from = [x, donjonSpot(x, z).floor + eye, z],
      [ox, oz] = m.at(m.r, 5),
      angle = Math.atan2(oz - z, ox - x) + (yaw * Math.PI) / 180,
      [c, k] = [Math.cos(0.35), Math.sin(0.35)],
      ahead = [Math.cos(angle) * c, k, Math.sin(angle) * c],
      right = [-Math.sin(angle), 0, Math.cos(angle)],
      up = [-Math.cos(angle) * k, c, -Math.sin(angle) * k];
     // The upper half of the picture. It starts one metre in front of the eye.
     for (let u = -0.9; u <= 0.9; u += 0.06)
      for (let v = 0; v <= 0.57; v += 0.01) {
       const d = ahead.map((a, i) => a + right[i] * u + up[i] * v),
        out = m.out(x + d[0], z + d[2]) + deep,
        t = deep / out;
       // Through the arch, or from inside the thickness of the wall, which closes the rest itself.
       if (out > 0 && (out - deep > -0.2 || from[1] + d[1] * t < m.crown + 0.05)) continue;
       rays++;
       const met = hits(
        end,
        from.map((a, i) => a + d[i]),
        from.map((a, i) => a + d[i] * 30)
       );
       if (!met.length)
        gaps.push(`${m.name}, ${deep} m in, eye ${eye}, yaw ${yaw}: open at ${u.toFixed(2)}, ${v.toFixed(2)}`);
      }
    }
 }
 assert.deepEqual(gaps, []);
 assert.ok(rays > 20000, `${rays} rays`);
});

test('only the drawn door and window in the way of the arches are left out', () => {
 const {houses} = json('public/data/district.json');
 const all = houses.flatMap(h => h.charts.flatMap(c => [...(c.windows ?? []), ...(c.doors ?? [])]));
 assert.ok(all.length > 100);
 const bare = all.filter(([x, y, z]) => donjonBare(x, y + 0.9, z));
 assert.equal(bare.length, 2);
 for (const [x, , z] of bare) assert.ok(Math.min(...mouths.map(m => Math.abs(m.out(x, z)))) < 0.3);
 assert.ok(stones.length > 30);
});

test('a camera set down elsewhere is not held', () => {
 const [x, z] = [-204, -96.8];
 donjonKeep({x, y: 33, z}, true);
 const p = {x: -204, y: 33, z: -80};
 assert.equal(donjonKeep(p, false, true), false);
 assert.deepEqual(p, {x: -204, y: 33, z: -80});
});
