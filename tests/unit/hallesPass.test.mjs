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
 along,
 hallesBays,
 hallesLength,
 hallesLevels,
 hallesMouths,
 hallesPass,
 hallesPassClear,
 hallesPassCut,
 hallesPassFloor,
 hallesPassKeep,
 hallesPassLevel,
 hallesPassGround,
 hallesPassOpening,
 hallesPassRoom
} = await server.ssrLoadModule('/src/roads/hallesPass.ts');
const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
// The same triangles as the drawn ground and the camera.
function ground(x, z) {
 const col = Math.floor((x - terrain.minX) / 4),
  row = Math.floor((z - terrain.minZ) / 4);
 const a = (x - terrain.minX) / 4 - col,
  b = (z - terrain.minZ) / 4 - row;
 const at = (i, j) => terrain.heights[(row + j) * terrain.columns + col + i] - 429;
 return a + b <= 1
  ? at(0, 0) * (1 - a - b) + at(1, 0) * a + at(0, 1) * b
  : at(1, 1) * (a + b - 1) + at(1, 0) * (1 - b) + at(0, 1) * (1 - a);
}
// Every surveyed wall triangle around the two houses.
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const bin = readFileSync('public/data/buildings.bin');
const {offset, count} = manifest.meshes.walls.positions;
const xyz = new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4));
const roofs = new RoofMap();
{
 const {offset, count} = manifest.meshes.roofs.positions;
 roofs.add(new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4)));
 roofs.trim();
}
const xyzOf = ({heights}) => {
 const xyz = new Float32Array(heights.length * 3);
 heights.forEach((h, i) => {
  xyz[3 * i + 1] = h - 429;
 });
 return xyz;
};
const walls = [];
for (const b of manifest.buildings) {
 const [x0, , z0, x1, , z1] = b.bounds;
 if (x1 < -5 || x0 > 50 || z1 < -60 || z0 > -5) continue;
 const {firstVertex, vertexCount} = b.meshes.walls;
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  walls.push({id: b.id.slice(3, 11), p: [0, 1, 2].map(j => [...xyz.subarray((i + j) * 3, (i + j) * 3 + 3)])});
}
const south = '3B405BC9',
 north = '78480FBD';
const {west, east} = hallesMouths;
const corners = [
 along(west.wall, west.from),
 along(west.wall, west.to),
 along(east.wall, east.from),
 along(east.wall, east.to)
];
const centre = [0, 2].map(i => [(corners[i][0] + corners[i + 1][0]) / 2, (corners[i][1] + corners[i + 1][1]) / 2]);
const ux = (centre[1][0] - centre[0][0]) / hallesLength,
 uz = (centre[1][1] - centre[0][1]) / hallesLength;
// A point s metres along the passage and w metres south of its axis.
const spot = (s, w) => [centre[0][0] + ux * s - uz * w, centre[0][1] + uz * s + ux * w];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Where a sight line from a to b meets the surveyed walls.
function hits(a, b) {
 const d = sub(b, a),
  found = [];
 for (const {id, p} of walls) {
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
  found.push({id, at: a.map((c, i) => c + d[i] * t)});
 }
 return found;
}
// The quads of the lining, four corners each.
const mesh = hallesPass(),
 corner = mesh.geometry.getAttribute('position'),
 faces = [];
for (let i = 0; i < corner.count; i += 4)
 faces.push([0, 1, 2, 3].map(j => [corner.getX(i + j), corner.getY(i + j), corner.getZ(i + j)]));
// Find the floor panels, excluding the skin two centimetres below them.
const floors = faces.filter(q => q.every(p => p[1] >= hallesLevels[0] - 0.001 && p[1] <= hallesLevels[1] + 0.001));
function drawn(x, z) {
 for (const [fa, fb, fc, fd] of floors)
  for (const [p, q, r] of [
   [fa, fb, fc],
   [fa, fc, fd]
  ]) {
   const det = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]),
    u = ((q[2] - r[2]) * (x - r[0]) + (r[0] - q[0]) * (z - r[2])) / det,
    v = ((r[2] - p[2]) * (x - r[0]) + (p[0] - r[0]) * (z - r[2])) / det;
   if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) return u * p[1] + v * q[1] + (1 - u - v) * r[1];
  }
}
const eye = (s, w, h) => {
 const [x, z] = spot(s, w);
 return [x, hallesLevels[0] + h, z];
};

test('the mapped passage runs between the two mouths, each in its bay of the surveyed street wall', () => {
 const way = roads.find(r => r.id === 42713439);
 assert.equal(way.tunnel, 'building_passage');
 // The mapped line follows the party wall; the passage lies just south of it.
 for (const [i, p] of [way.points[0], way.points.at(-1)].entries())
  assert.ok(Math.hypot(p[0] - centre[i][0], p[1] - centre[i][1]) < 2.6, `mapped end ${i}`);
 assert.ok(hallesLength > 28 && hallesLength < 30.5);
 for (const [m, bay, label] of [
  [west, hallesBays[0], 'west'],
  [east, hallesBays[1], 'east']
 ]) {
  // The wall is an edge of the southern house in the survey.
  for (const [x, z] of m.wall)
   assert.ok(
    walls.some(w => w.id === south && w.p.some(q => Math.hypot(q[0] - x, q[2] - z) < 0.06)),
    `${label} wall end ${x},${z}`
   );
  assert.ok(m.from >= 0.3 && m.to <= bay - 0.3 && m.to - m.from >= 1.8, `${label} piers`);
  assert.ok(m.crown > m.spring && m.crown <= 2.9 && m.spring >= 2);
 }
 // Both places draw the whole wall, and leave only the ground floor of the bay open.
 const row = ({wall: [n, s]}, south) =>
  `[${(south ? [s, n] : [n, s]).map(p => p.join(', ')).join(south ? '], [' : ', ')}`;
 assert.ok(
  readFileSync('src/places/halles-place.ts', 'utf8').includes(`${row(west, true)}], 19.1, 0xe9c68f, green, true)`)
 );
 assert.ok(readFileSync('src/places/seyon-place.ts', 'utf8').includes(`${row(east)}, 23.49, 11, hallesBays[1]]`));
 assert.ok(Math.abs(Math.hypot(7.55 - 5.76, 42.03 - 24.39) / 6 - hallesBays[0]) < 0.001, 'one of six equal bays');
});

test('the floor is level with the graded ground at both ends and under every step', () => {
 for (const w of [-0.9, -0.5, 0, 0.5, 0.9]) {
  let last;
  for (let s = -5; s <= hallesLength + 5; s += 0.1) {
   const [x, z] = spot(s, w),
    floor = hallesPassFloor(x, 7.5, z),
    inside = s > 0.2 && s < hallesLength - 0.2,
    stand = floor ?? ground(x, z);
   //    // Outside, the setts lie 0.10 m and the Seyon paving 0.22 m over the graded
   // ground (measured in the built scene): the camera stays within 0.3 m of them.
   if (!inside)
    assert.ok(
     Math.abs(stand - ground(x, z) - (s < 1 ? 0.1 : 0.223)) < 0.3,
     `floor against paving at ${s.toFixed(1)}, ${w}`
    );
   if (last !== undefined) assert.ok(Math.abs(stand - last) < 0.08, `step at ${s.toFixed(1)}, ${w}`);
   if (inside) {
    // Inside, it is the drawn floor itself, and the uneven ground below is left out.
    assert.ok(Math.abs(floor - drawn(x, z)) < 0.005, `floor against the drawn floor at ${s.toFixed(1)}, ${w}`);
    assert.ok(floor >= hallesLevels[0] - 0.001 && floor <= hallesLevels[1] + 0.001);
    assert.ok(hallesPassCut(x, z), `ground left under the floor at ${s.toFixed(1)}, ${w}`);
   }
   last = stand;
  }
 }
 // Outside the two street walls and beside the run the ground is untouched.
 for (let s = -6; s <= hallesLength + 6; s += 0.2)
  for (let w = -5; w <= 5; w += 0.2) {
   const [x, z] = spot(s, w),
    half = 1 + (0.322 * Math.min(hallesLength, Math.max(0, s))) / hallesLength;
   if (s < -0.03 || s > hallesLength + 0.3 || Math.abs(w) > half + (s > 0.1 && s < hallesLength - 0.1 ? 1.14 : 0.04))
    assert.ok(!hallesPassCut(x, z), `ground cut at ${s.toFixed(1)}, ${w.toFixed(1)}`);
  }
 // A walker reaches the floor from 1.5 m out in the square and in the street.
 for (const s of [-1.5, hallesLength + 1.5])
  assert.ok(hallesPassFloor(...spot(s, 0).toSpliced(1, 0, 7.4)) !== undefined);
 for (const s of [-2.2, hallesLength + 2.2])
  assert.equal(hallesPassFloor(...spot(s, 0).toSpliced(1, 0, 7.4)), undefined);
});

test('nothing above or beside the passage is ever given its floor', () => {
 for (let s = -4; s <= hallesLength + 4; s += 0.25)
  for (let w = -4; w <= 4; w += 0.25) {
   const [x, z] = spot(s, w),
    t = Math.min(1, Math.max(0, s / hallesLength)),
    half = 1 + 0.35 * t;
   // The floors, roofs and any camera above the ceiling.
   for (const y of [8.85, 9.5, 12, 20, 30, 60]) assert.equal(hallesPassFloor(x, y, z), undefined, `${s}, ${w}, ${y}`);
   // The two houses on either side, at walking height.
   // In front of the street walls the floor spreads out, twice as fast as it reaches out.
   const spread = 2 * Math.max(0, 0.35 - s, s - hallesLength + 0.35);
   if (Math.abs(w) > half + 0.05 + spread) assert.equal(hallesPassFloor(x, 7.5, z), undefined, `beside at ${s}, ${w}`);
   if (Math.abs(w) > half + 0.05) assert.equal(hallesPassRoom(x, z), 0);
  }
});

test('one step of any length and direction stays inside the lining or leaves by a mouth', () => {
 const at = (s, w, h) => {
  const [x, z] = spot(s, w);
  return {x, y: hallesPassLevel(x, z) + h, z};
 };
 const lie = ({x, z}) => [
  (x - centre[0][0]) * ux + (z - centre[0][1]) * uz,
  (z - centre[0][1]) * ux - (x - centre[0][0]) * uz
 ];
 const camera = new CameraGround();
 camera.add(terrain, xyzOf(terrain));
 camera.roofs = roofs;
 let inside = 0,
  out = 0;
 // The first step by hand after a scripted view, then two more like it.
 for (const s of [0.6, 2, 8, 15, 22, 27, hallesLength - 0.6])
  for (const w of [-0.5, 0, 0.5])
   for (const step of [0.05, 0.5, 2, 4.9, 5.1, 14, 30, 90, 200])
    for (let turn = 0; turn < 24; turn++)
     for (const slope of [0, 0.3, -0.02]) {
      let p = at(s, w, 1.8);
      camera.constrain(p, true);
      for (let i = 0; i < 3; i++) {
       const angle = (turn * Math.PI) / 12,
        [s0, w0] = lie(p);
       const [x, z] = spot(s0 + step * Math.cos(angle), w0 + step * Math.sin(angle));
       p = {x, y: p.y + slope * step, z};
       camera.constrain(p, false);
       const [s1, w1] = lie(p),
        note = `${s}, ${w} by ${step} m towards ${turn * 15}, slope ${slope}, step ${i + 1}: ${s1}, ${w1}, ${p.y}`;
       if (s1 > 0.35 && s1 < hallesLength - 0.35 && Math.abs(w1) < 6 && p.y < 12) {
        inside++;
        const half = 1 + (0.322 * s1) / hallesLength;
        assert.ok(Math.abs(w1) < half - 0.35, `at a side wall: ${note}`);
        assert.ok(p.y < hallesPassLevel(p.x, p.z) + 2.6, `at the ceiling: ${note}`);
       } else out++;
       // Wherever it is, no roof is over it but that of the passage.
       if (hallesPassFloor(p.x, p.y, p.z) === undefined) assert.ok(!roofs.closed(p), `in a house: ${note}`);
      }
     }
 assert.ok(inside > 5000 && out > 5000, `${inside} inside, ${out} out`);
 // Set down elsewhere, or never inside: not held.
 for (const [a, b, placed] of [
  [at(12, 0, 1.8), at(12, 9, 1.8), true],
  [at(-20, 0, 1.8), at(12, 6, 1.8), false],
  [at(-20, 0, 1.8), at(12, 0, 12), false]
 ]) {
  const {x, y, z} = b;
  hallesPassKeep(at(-20, 0, 1.8), true);
  hallesPassKeep(a, true);
  assert.equal(hallesPassKeep(b, false, placed), false);
  assert.deepEqual(b, {x, y, z});
 }
 // Leaving at an angle, it does not catch on the street wall.
 for (const way of [1, -1])
  for (const turn of [-60, -40, -20, 20, 40, 60])
   for (const step of [0.05, 0.4]) {
    let p = at(way > 0 ? hallesLength - 6 : 6, 0, 1.8);
    camera.constrain(p, true);
    const ds = way * step * Math.cos((turn * Math.PI) / 180),
     dw = step * Math.sin((turn * Math.PI) / 180);
    for (let i = 0; i < 20 / step; i++) {
     p = {x: p.x + ux * ds - uz * dw, y: p.y, z: p.z + uz * ds + ux * dw};
     camera.constrain(p, false);
    }
    assert.ok(way * (lie(p)[0] - hallesLength / 2) > hallesLength / 2 + 3, `caught at ${lie(p)}, ${turn}°`);
   }
 // From open street, walking pace carries it in and right through, both ways.
 for (const [from, way] of [
  [-6, 1],
  [hallesLength + 6, -1]
 ]) {
  let p = at(from, 0, 1.9);
  camera.constrain(p, true);
  for (let i = 0; i < 420; i++) {
   p = {x: p.x + way * ux * 0.1, y: p.y, z: p.z + way * uz * 0.1};
   camera.constrain(p, false);
  }
  assert.ok(way * (lie(p)[0] - hallesLength / 2) > hallesLength / 2 + 3, `stopped at ${lie(p)}`);
 }
});

test('sight lines pass through both street walls and every wall between, and only there', () => {
 const lines = [
  [eye(-4, 0, 1.7), eye(hallesLength + 4, 0, 1.7)],
  [eye(-3, -0.8, 0.4), eye(hallesLength + 3, -1.1, 0.4)],
  [eye(-3, 0.8, 2), eye(hallesLength + 3, 1.1, 2)],
  [eye(-2, -0.85, 1.2), eye(hallesLength + 2, 1.15, 1.9)],
  [eye(-2, 0.85, 1.9), eye(hallesLength + 2, -1.15, 0.6)],
  [eye(hallesLength / 2, -0.3, 2.85), eye(hallesLength / 2 - 6, 0.6, 2.85)],
  [eye(hallesLength / 2, 0, 0.1), eye(hallesLength / 2 + 9, 0.9, 2.9)]
 ];
 for (const [i, [a, b]] of lines.entries()) {
  const found = hits(a, b);
  // The first five look from the square to the street, through both street walls.
  if (i < 5) assert.ok(found.filter(h => h.id === south).length >= 2, `line ${i} met ${found.length} walls`);
  for (const h of found)
   assert.ok(hallesPassClear(...h.at), `line ${i} is blocked by ${h.id} at ${h.at.map(v => v.toFixed(2))}`);
 }
 // The same looks fail beside the arches, above them and one floor up.
 for (const [a, b] of [
  [eye(-4, -1.3, 1.7), eye(4, -1.3, 1.7)],
  [eye(-4, 1.25, 1.7), eye(4, 1.25, 1.7)],
  [eye(-4, 0, 2.8), eye(4, 0, 2.8)],
  [eye(-4, 0.9, 2.4), eye(4, 0.9, 2.4)],
  [eye(hallesLength - 4, 0, 2.95), eye(hallesLength + 4, 0, 2.95)],
  [eye(hallesLength - 4, -1.25, 2.5), eye(hallesLength + 4, -1.25, 2.5)],
  [eye(-4, 0, 4.5), eye(hallesLength + 4, 0, 4.5)]
 ])
  assert.ok(
   hits(a, b).some(h => !hallesPassClear(...h.at)),
   `a wall should stand on the line from ${a.map(v => v.toFixed(1))}`
  );
});

test('only the walls inside the passage are opened: the floors above and both neighbours stay whole', () => {
 const opened = new Map();
 for (const {id, p} of walls) {
  const size = Math.max(Math.hypot(...sub(p[1], p[0])), Math.hypot(...sub(p[2], p[0])), Math.hypot(...sub(p[2], p[1])));
  const n = Math.max(2, Math.ceil(size / 0.2));
  for (let i = 0; i <= n; i++)
   for (let j = 0; j <= n - i; j++) {
    const u = i / n,
     v = j / n,
     q = p[0].map((c, k) => c * (1 - u - v) + p[1][k] * u + p[2][k] * v);
    if (!hallesPassClear(...q)) continue;
    opened.set(id, (opened.get(id) ?? 0) + 1);
    const h = q[1] - hallesLevels[0];
    assert.ok(h > -0.03 && h < 3.48, `opened at height ${h.toFixed(2)} in ${id}`);
    // Inside the plan of the passage, measured without its own helper.
    const s = (q[0] - centre[0][0]) * ux + (q[2] - centre[0][1]) * uz,
     w = (q[2] - centre[0][1]) * ux - (q[0] - centre[0][0]) * uz;
    assert.ok(
     s > -0.8 && s < hallesLength + 1 && Math.abs(w) < (s > 0.3 && s < hallesLength - 0.3 ? 2.43 : 1.36),
     `opened at ${s.toFixed(2)}, ${w.toFixed(2)} in ${id}`
    );
    // The northern house only where its surveyed party wall bows into the run.
    if (id === north) assert.ok(w < -0.75, `northern house opened ${w.toFixed(2)} from the axis`);
   }
 }
 assert.deepEqual([...opened.keys()].sort(), [south, north].sort());
 assert.ok(opened.get(south) > 200);
 // The arches: open below the crown in the middle, closed at the jambs above the springing.
 for (const [m, s, half] of [
  [west, 0.05, 1],
  [east, hallesLength - 0.05, 1.35]
 ]) {
  const at = (w, h) => {
   const [x, z] = spot(s, w);
   return hallesPassClear(x, (s > 1 ? hallesLevels[1] : hallesLevels[0]) + h, z);
  };
  assert.ok(at(0, m.crown - 0.05) && !at(0, m.crown + 0.05));
  assert.ok(at(half - 0.1, m.spring - 0.05) && !at(half - 0.1, m.spring + 0.2));
  assert.ok(at(0.1 - half, 0.05) && !at(-half - 0.1, 0.05) && !at(half + 0.1, 1));
 }
});

test('the wall shader leaves out exactly what the camera rule calls open', () => {
 const js = hallesPassOpening
  .replace(/vec2 q=vCityPos\.xz-vec2\(([^,]+),([^)]+)\);/, 'let q=[P[0]-($1),P[2]-($2)];')
  .replace(/vec2\(([^()]*)\)/g, '[$1]')
  .replace(/float /g, 'let ')
  .replace(/vCityPos\.y/g, 'P[1]')
  .replace(/abs\(/g, 'Math.abs(')
  .replace('discard', 'return true');
 const shader = new Function('P', 'mix', 'clamp', 'dot', js + 'return false;');
 const mix = (a, b, t) => a + (b - a) * t,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
 let open = 0,
  differ = 0,
  seed = 7;
 const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 for (let i = 0; i < 60000; i++) {
  const p = [4 + 36 * random(), 5 + 5 * random(), -44 + 11 * random()],
   a = shader(p, mix, clamp, dot2),
   b = hallesPassClear(...p);
  if (b) open++;
  if (a !== b) differ++;
 }
 assert.ok(open > 2000, `${open} open samples`);
 // Three decimals in the shader text move the edge by a millimetre.
 assert.ok(differ <= 12, `${differ} samples differ`);
 // The ground shader leaves out the plan of the floor, and nothing else.
 const cut = new Function(
  'P',
  'mix',
  'clamp',
  'dot',
  hallesPassGround
   .replace(/vec2 q=metres-vec2\(([^,]+),([^)]+)\);/, 'let q=[P[0]-($1),P[1]-($2)];')
   .replace(/metres\.x/g, 'P[0]')
   .replace(/metres\.y/g, 'P[1]')
   .replace(/vec2\(([^()]*)\)/g, '[$1]')
   .replace(/float /g, 'let ')
   .replace(/min\(/g, 'Math.min(')
   .replace(/abs\(/g, 'Math.abs(')
   .replace('discard', 'return true') + 'return false;'
 );
 let gone = 0;
 differ = 0;
 for (let i = 0; i < 60000; i++) {
  const p = [4 + 36 * random(), -44 + 11 * random()],
   a = cut(p, mix, clamp, dot2),
   b = hallesPassCut(...p);
  if (b) gone++;
  if (a !== b) differ++;
 }
 assert.ok(gone > 5000 && differ <= 24, `${gone} cut, ${differ} differ`);
});

test('the lining stays inside the southern house, under the first floor, clear of the walking space', () => {
 assert.equal(mesh.name, 'Passage des Halles');
 assert.equal(floors.length, 4);
 assert.equal(faces.length, 33);
 assert.equal(mesh.geometry.getIndex().count, faces.length * 6);
 for (const quad of faces)
  for (const [x, y, z] of quad.slice(0, 4)) {
   const s = (x - centre[0][0]) * ux + (z - centre[0][1]) * uz,
    w = (z - centre[0][1]) * ux - (x - centre[0][0]) * uz,
    h = y - hallesLevels[0];
   // Nothing reaches past the street walls into the square or the street.
   assert.ok(s > -0.03 && s < hallesLength + 0.3, `vertex at ${s.toFixed(2)} along`);
   assert.ok(h > -0.11 && h < 3.5, `vertex at height ${h.toFixed(2)}`);
   // Floor, walls and ceiling lie on the section, never inside it.
   const half = 1 + (0.322 * Math.min(hallesLength, Math.max(0, s))) / hallesLength;
   assert.ok(
    !(Math.abs(w) < half - 0.02 && h > 0.03 && h < 2.94),
    `vertex inside the walking space at ${s.toFixed(2)}, ${w.toFixed(2)}, ${h.toFixed(2)}`
   );
   assert.ok(Math.abs(w) < half + 1.12);
  }
 // Every face looks into the walking space: its front is what the camera sees.
 const index = mesh.geometry.getIndex();
 for (const [n, quad] of faces.entries()) {
  const [p, q, r] = [0, 1, 2].map(j => quad[index.getX(n * 6 + j) - n * 4]),
   normal = cross(sub(q, p), sub(r, p)),
   middle = [0, 1, 2].map(j => (quad[0][j] + quad[1][j] + quad[2][j] + quad[3][j]) / 4),
   s = (middle[0] - centre[0][0]) * ux + (middle[2] - centre[0][1]) * uz,
   [x, z] = spot(s, 0);
  assert.ok(dot(normal, sub([x, hallesLevels[0] + 1.5, z], middle)) > 0, `face ${n} looks away from the passage`);
 }
 // Each wall has a second skin 1.1 m behind it, and the ceiling one above.
 const behind = faces.filter(quad =>
  quad.every((p, i) => i > 3 || p[1] - hallesLevels[0] < -0.05 || p[1] - hallesLevels[0] > 3.4)
 );
 assert.equal(behind.length, 3);
 // The ceiling leaves 1.1 m over a standing camera.
 assert.equal(hallesPassRoom(...spot(hallesLength / 2, 0)), 2.95);
});
