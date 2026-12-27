import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {marvalDoorways, marvalFloor, marvalPass} from '../../src/roads/marvalPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const bin = readFileSync('public/data/buildings.bin');
const way = id => roads.find(r => r.id === id).points;

// The graded centre grid, bilinear as the terrain draws it.
function ground(x, z) {
 const {minX, minZ, resolution, columns, heights} = terrain;
 const u = (x - minX) / resolution,
  v = (z - minZ) / resolution;
 const i = Math.floor(u),
  j = Math.floor(v),
  h = (a, b) => heights[b * columns + a] - 429;
 return (
  (h(i, j) * (1 - u + i) + h(i + 1, j) * (u - i)) * (1 - v + j) +
  (h(i, j + 1) * (1 - u + i) + h(i + 1, j + 1) * (u - i)) * (v - j)
 );
}

// The route as built: the mapped way to its bend, then on to the arch that
// closes the lane beside Rue Fleury 8.
const [start, bend] = way(39308436);
const route = [start, bend, [-39.61, -104.23], [-34.1, -104.98]];
const walk = (points, step, visit) => {
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i],
   count = Math.ceil(Math.hypot(a - x, b - z) / step);
  for (let k = 0; k <= count; k++) visit(x + ((a - x) * k) / count, z + ((b - z) * k) / count);
 }
};

test('Passage Marval carries a walker from the western court to the Rue Fleury lane', () => {
 let previous,
  steps = 0;
 walk([[-61, -75.85], ...route], 0.1, (x, z) => {
  const h = marvalFloor(x, 7.8, z);
  assert.ok(h !== undefined, `no floor at ${x}, ${z}`);
  if (previous !== undefined) assert.ok(Math.abs(h - previous) < 0.02, `step at ${x}, ${z}`);
  // The eye stays under the ceiling.
  assert.equal(marvalFloor(x, h + 1.8, z), h);
  previous = h;
  steps++;
 });
 assert.ok(steps > 450);
 assert.ok(Math.abs(marvalFloor(-59.55, 7, -75.98) - 6.06) < 0.001);
 assert.ok(Math.abs(marvalFloor(-35.4, 7, -104.8) - 6.5) < 0.001);
 // The full width is walkable at every point, bends included.
 for (const offset of [-1.3, 1.3])
  walk(route.slice(0, 3), 0.25, (x, z) => {
   for (const [dx, dz] of [
    [offset, 0],
    [0, offset]
   ]) {
    const inside = [0, 1, 2].some(i => {
     const [a, b] = route[i],
      [c, d] = route[i + 1],
      l = Math.hypot(c - a, d - b);
     const s = ((x + dx - a) * (c - a) + (z + dz - b) * (d - b)) / l,
      w = ((z + dz - b) * (c - a) - (x + dx - a) * (d - b)) / l;
     return x + dx > -59.2 && s >= 0 && s <= l && Math.abs(w) < 1.35;
    });
    if (inside) assert.ok(marvalFloor(x + dx, 7.8, z + dz) !== undefined, `gap at ${x + dx}, ${z + dz}`);
   }
  });
});

test('The gallery floor never reaches the roofs, streets or houses around it', () => {
 // Roofs above the gallery start at 9.6 m.
 walk(route, 0.5, (x, z) => {
  for (const y of [9.6, 12, 21, 40]) assert.equal(marvalFloor(x, y, z), undefined);
 });
 // Rue Fleury, Ruelle des Chaudronniers and the open lanes at both ends.
 for (const id of [30692325, 31133083, 39444479, 39308435, 39664244])
  walk(way(id), 0.25, (x, z) => {
   // The last 1.5 m of the western lane is the paved threshold.
   if (id !== 39308435 || x < -61.1) assert.equal(marvalFloor(x, 7.5, z), undefined, `${id} at ${x}, ${z}`);
  });
 for (const [x, z] of [
  [-62.2, -75.8],
  [-59, -72.5],
  [-59.8, -79],
  [-45, -84],
  [-37, -95],
  [-36, -102.8],
  [-36, -106.9],
  [-31.5, -105]
 ])
  assert.equal(marvalFloor(x, 7.5, z), undefined, `${x}, ${z}`);
});

test('The floor sits on the graded ground at both mouths and above it inside', () => {
 for (const [x, z] of [
  [-60.3, -75.9],
  [-34.6, -104.9]
 ])
  assert.ok(Math.abs(marvalFloor(x, 7.5, z) - ground(x, z)) < 0.3, `${x}, ${z}: ${ground(x, z)}`);
 for (const offset of [-1.3, 0, 1.3])
  walk(route.slice(0, 3), 0.5, (x, z) => {
   for (const [a, b] of [
    [x + offset, z],
    [x, z + offset]
   ]) {
    const h = marvalFloor(a, 7.5, b);
    if (h !== undefined)
     assert.ok(h > ground(a, b) + 0.02 && h < ground(a, b) + 1.6, `${a}, ${b}: ${h} on ${ground(a, b)}`);
   }
  });
});

test('The lining leaves the walking space clear and both mouths sit in surveyed walls', () => {
 const faces = [];
 const mesh = marvalPass((...p) => faces.push(p));
 assert.equal(mesh.name, 'Passage Marval');
 const p = mesh.geometry.getAttribute('position');
 // Nothing but the floor stands in the clear space, 1.1 m either side of the
 // centre line and up to the door transom.
 let low = 0;
 for (let i = 0; i < p.count; i++) {
  const h = marvalFloor(p.getX(i), 7.5, p.getZ(i));
  if (h === undefined) continue;
  const y = p.getY(i) - h;
  // The drawn floor is flat across a mitred bend: within 5 cm of the camera's.
  // Only the two threshold risers reach below it.
  assert.ok(y > -0.41 && y < 2.95, `vertex ${i} at ${y}`);
  walk(route, 0.25, (x, z) => {
   if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 1.1)
    assert.ok(y < 0.05 || y > 2.34, `vertex ${i} stands ${y} at ${x}, ${z}`);
  });
  if (y < 0.05) low++;
 }
 assert.ok(low >= 12);
 // Exposed stone stays outside both walls, never in the opening.
 assert.equal(faces.length, 16);
 for (const [a, b, c, d] of faces.slice(0, 15))
  for (const [x, y, z] of [a, b, c, d]) {
   const east = x > -40;
   const q = east ? z + 104.8 : z + 75.98,
    h = y - (east ? 6.5 : 6.06);
   assert.ok(Math.abs(q) > 1.39 || h > (east ? 1.39 : 2.89), `${x}, ${y}, ${z}`);
   assert.ok(east ? x > -35.4 : x < -59.5);
  }
 // Each mouth lies on a surveyed wall that the shader opens.
 const {offset, count} = manifest.meshes.walls.positions,
  walls = new Float32Array(bin.buffer, bin.byteOffset + offset, count);
 const near = ([x, z]) => {
  let best = 9;
  for (let i = 0; i < walls.length; i += 9)
   for (let k = 0; k < 3; k++) {
    const a = i + k * 3,
     b = i + ((k + 1) % 3) * 3;
    if (Math.abs(walls[a] - x) > 30 || Math.max(walls[a + 1], walls[b + 1]) < 6.5) continue;
    const dx = walls[b] - walls[a],
     dz = walls[b + 2] - walls[a + 2],
     l = dx * dx + dz * dz;
    if (l < 1) continue;
    const t = Math.min(1, Math.max(0, ((x - walls[a]) * dx + (z - walls[a + 2]) * dz) / l));
    best = Math.min(best, Math.hypot(x - walls[a] - t * dx, z - walls[a + 2] - t * dz));
   }
  return best;
 };
 assert.ok(near([-59.55, -75.98]) < 0.05);
 assert.ok(near([-35.4, -104.8]) < 0.05);
 for (const text of ['-59.5500,-75.9800', '-39.6100,-104.2300', 'sqrt(', 'discard'])
  assert.ok(marvalDoorways.includes(text), text);
});

// The wall shader's own numbers, read back from its text: where a surveyed
// wall fragment is discarded.
const openings = [
 ...marvalDoorways.matchAll(
  /vec2 v=q\.xz-vec2\(([-\d.]+),([-\d.]+)\);float s=dot\(v,vec2\(([-\d.]+),([-\d.]+)\)\),w=dot\(v,vec2\(([-\d.]+),([-\d.]+)\)\);\s*float f=q\.y-mix\(([-\d.]+),([-\d.]+),clamp\(s\/([-\d.]+),0\.,1\.\)\);\s*if\(s>([-\d.]+)&&s<([-\d.]+)&&abs\(w\)<([-\d.]+)&&f>-\.4&&f<\.03\+(?:\(s>([-\d.]+)\?([-\d.]+)\+sqrt\(max\(0\.,([-\d.]+)-w\*w\)\):([-\d.]+)\)|([-\d.]+))\)discard;/g
 )
].map(m => m.slice(1).map(Number));
const open = (x, y, z) =>
 x > -62 &&
 x < -33 &&
 z < -73 &&
 z > -108 &&
 y < 10 &&
 openings.some(([ax, az, ux, uz, nx, nz, ah, h, length, from, to, width, arch, spring, radius, room, flat]) => {
  const s = (x - ax) * ux + (z - az) * uz,
   w = (x - ax) * nx + (z - az) * nz,
   f = y - (ah + (h - ah) * Math.min(1, Math.max(0, s / length)));
  const top = Number.isNaN(flat) ? (s > arch ? spring + Math.sqrt(Math.max(0, radius - w * w)) : room) : flat;
  return s > from && s < to && Math.abs(w) < width && f > -0.4 && f < 0.03 + top;
 });

// Where the segment a to b crosses triangles given as nine numbers each.
function crossings(triangles, a, b) {
 const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
  hits = [];
 for (let i = 0; i < triangles.length; i += 9) {
  const p = triangles.subarray ? triangles.subarray(i, i + 9) : triangles.slice(i, i + 9);
  if (Math.min(p[0], p[3], p[6]) > -30 || Math.max(p[0], p[3], p[6]) < -70) continue;
  const e = [p[3] - p[0], p[4] - p[1], p[5] - p[2]],
   g = [p[6] - p[0], p[7] - p[1], p[8] - p[2]];
  const h = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]],
   det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
  if (Math.abs(det) < 1e-9) continue;
  const s = [a[0] - p[0], a[1] - p[1], a[2] - p[2]],
   u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
  const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]],
   v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det,
   t = (g[0] * q[0] + g[1] * q[1] + g[2] * q[2]) / det;
  if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1) hits.push([a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]);
 }
 return hits;
}

test('Sight lines through both mouths and along every leg meet no wall and no fitting', () => {
 assert.equal(openings.length, 3);
 const {offset, count} = manifest.meshes.walls.positions,
  walls = new Float32Array(bin.buffer, bin.byteOffset + offset, count);
 const mesh = marvalPass(() => {}),
  p = mesh.geometry.getAttribute('position'),
  index = mesh.geometry.getIndex();
 const lining = [];
 for (let i = 0; i < index.count; i++) lining.push(p.getX(index.getX(i)), p.getY(index.getX(i)), p.getZ(index.getX(i)));
 // Eye height, from the open air on each side and from inside, and near
 // both walls of the long legs.
 const lines = [
  [
   [-66, 7.8, -75.3],
   [-43.6, 7.65, -79.2]
  ],
  [
   [-64, 7.8, -76.05],
   [-44.5, 7.65, -79.98]
  ],
  [
   [-62, 7.8, -74.5],
   [-44.5, 7.65, -78.03]
  ],
  [
   [-42.47, 7.7, -81],
   [-39.81, 8.2, -102.6]
  ],
  [
   [-43.42, 7.7, -81],
   [-40.76, 8.2, -102.6]
  ],
  [
   [-41.52, 7.7, -81],
   [-38.86, 8.2, -102.6]
  ],
  [
   [-40.4, 8.3, -104.12],
   [-32.6, 8.3, -105.18]
  ],
  [
   [-40.2, 8.3, -105.1],
   [-32.6, 8.3, -106.13]
  ],
  [
   [-39.4, 8.3, -103.3],
   [-32.6, 8.3, -104.22]
  ]
 ];
 let opened = 0;
 for (const [a, b] of lines) {
  assert.deepEqual(crossings(lining, a, b), [], `lining across ${a} to ${b}`);
  for (const [x, y, z] of crossings(walls, a, b)) {
   assert.ok(open(x, y, z), `closed wall at ${x}, ${y}, ${z}`);
   opened++;
  }
  // The same line above the opening stays behind closed walls: one storey
  // up, or just over the arch, whose wall ends under a roof at 9.6 m.
  const up = b[0] > -33 ? 1.2 : 3.5;
  const above = crossings(walls, [a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]]);
  assert.ok(above.every(([x, y, z]) => !open(x, y, z)));
  if (a[0] < -60 || b[0] > -33) assert.ok(above.length > 0, `no wall above ${a}`);
 }
 // The three lines of each mouth cross its wall, and the first leg a party wall.
 assert.ok(opened >= 9, String(opened));
 // Beside each opening the façade stays closed.
 for (const [x, y, z] of [
  [-59.5, 7.5, -74.3],
  [-59.6, 7.5, -77.6],
  [-59.55, 9.2, -75.98],
  [-35.4, 7.5, -103.2],
  [-35.4, 7.5, -106.4],
  [-35.4, 9.45, -104.8],
  [-35.4, 9.2, -103.6],
  [-47.3, 7.5, -76.4],
  [-47.3, 7.5, -80.5]
 ])
  assert.equal(open(x, y, z), false, `${x}, ${y}, ${z}`);
 for (const [x, y, z] of [
  [-59.55, 7.5, -75.98],
  [-35.4, 8.5, -104.8],
  [-35.4, 9.2, -104.8],
  [-47.31, 7.5, -78.42]
 ])
  assert.equal(open(x, y, z), true, `${x}, ${y}, ${z}`);
});

test('The camera floor meets the street height at both thresholds without a step', () => {
 for (const [from, dir] of [
  [
   [-64.2, -75.04],
   [0.0981, -0.0198]
  ],
  [
   [-32.2, -105.23],
   [-0.0991, 0.0134]
  ]
 ]) {
  let last;
  for (let i = 0; i < 60; i++) {
   const h = marvalFloor(from[0] + dir[0] * i, 7.5, from[1] + dir[1] * i);
   if (h !== undefined && last !== undefined) assert.ok(Math.abs(h - last) < 0.03, `step of ${h - last}`);
   last = h ?? last;
  }
 }
 // The floor starts 1.5 m out, past where a facade stops a hand-moved camera.
 assert.ok(Math.abs(marvalFloor(-60.96, 7, -75.69) - 6.1) < 0.02);
 assert.ok(Math.abs(marvalFloor(-33.98, 7, -104.99) - 6.4) < 0.02);
 assert.equal(marvalFloor(-61.3, 7, -75.63), undefined);
});
