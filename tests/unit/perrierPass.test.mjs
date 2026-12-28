import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import test, {after} from 'node:test';
import {createServer} from 'vite';
import {
 perrierCeilings,
 perrierClear,
 perrierCut,
 perrierFloor,
 perrierGround,
 perrierHall,
 perrierLevel,
 perrierOpening,
 perrierPass,
 perrierRail,
 perrierRoom,
 perrierSteps
} from '../../src/roads/perrierPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const west = readFileSync('src/places/west.ts', 'utf8');
// Évole and Régional are graded at run time: run the same code on the same grid.
const part = (from, to) => west.slice(west.indexOf(from), west.indexOf(to));
const calls = west.match(/^ grade\(g, .*;$/gm);
assert.equal(calls.length, 2);
new Function(
 'g',
 stripTypeScriptTypes(part('function grade(', 'const upper') + part('const upper', 'const closAxis')) + calls.join('\n')
)({coreTerrain: terrain});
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
// The camera's own rule, on the same ground and the surveyed roofs.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');
const camera = new CameraGround();
camera.add(terrain, new Float32Array(terrain.heights.flatMap(h => [0, h - 429, 0])));
/** Moves p to where the camera may go. True when that is somewhere else in plan. */
const perrierKeep = (p, scripted = false) => {
 camera.constrain(p, scripted);
 return camera.blocked;
};
// Every surveyed wall triangle around the old brewery.
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const bin = readFileSync('public/data/buildings.bin');
const {offset, count} = manifest.meshes.walls.positions;
const xyz = new Float32Array(bin.buffer.slice(bin.byteOffset + offset, bin.byteOffset + offset + count * 4));
const walls = [];
const {offset: first, count: size} = manifest.meshes.roofs.positions;
camera.roofs = new RoofMap();
camera.roofs.add(new Float32Array(bin.buffer.slice(bin.byteOffset + first, bin.byteOffset + first + size * 4)));
camera.roofs.trim();
for (const b of manifest.buildings) {
 const [x0, , z0, x1, , z1] = b.bounds;
 if (x1 < -545 || x0 > -485 || z1 < 60 || z0 > 152) continue;
 const {firstVertex, vertexCount} = b.meshes.walls;
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  walls.push({id: b.id.slice(3, 11), p: [0, 1, 2].map(j => [...xyz.subarray((i + j) * 3, (i + j) * 3 + 3)])});
}
const brewery = '700EBF3C';
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function meet(a, d, [p, q, r]) {
 const e1 = sub(q, p),
  e2 = sub(r, p),
  h = cross(d, e2),
  det = dot(e1, h);
 if (Math.abs(det) < 1e-9) return;
 const s = sub(a, p),
  u = dot(s, h) / det,
  w = cross(s, e1),
  v = dot(d, w) / det,
  t = dot(e2, w) / det;
 if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 && t > 1e-6 && t < 1) return a.map((c, i) => c + d[i] * t);
}
const hits = (a, b) => walls.flatMap(({id, p}) => (meet(a, sub(b, a), p) ? [{id, at: meet(a, sub(b, a), p)}] : []));

// What is drawn: the unlit lining, and the faces out in the daylight.
const lit = [];
const mesh = perrierPass({height: ground}, (a, b, c, d) => lit.push([a, b, c], [a, c, d]));
const corner = mesh.geometry.getAttribute('position'),
 lining = [];
for (let i = 0; i < corner.count; i += 3)
 lining.push([0, 1, 2].map(j => [corner.getX(i + j), corner.getY(i + j), corner.getZ(i + j)]));
const every = [...lining, ...lit];
const blocked = (a, b) => every.map(t => meet(a, sub(b, a), t)).filter(Boolean);
/** The highest drawn face under a point. */
const under = (x, y, z) => Math.max(-Infinity, ...blocked([x, y, z], [x, -20, z]).map(p => p[1]));

// A walk down the middle: Évole, the two flights, the court, the lane, the bend and the ramp.
const on = (t, d) => [-528.53 + 0.747 * t + 0.665 * d, 83.1 + 0.665 * t - 0.747 * d];
const at = (p, q) => [-508.34 - 0.647 * p + 0.763 * q, 134.85 - 0.763 * p - 0.647 * q];
const route = [
 on(-1.4, 4.9),
 on(0.85, 4.9),
 on(0.85, 0.75),
 on(6.6, 0.75),
 on(9, 2),
 [-508, 98],
 [-509.2, 100.2],
 [-518, 109],
 [-519.3, 113.2],
 at(9, 4.4),
 at(0, 4.4),
 at(-4, 4.4)
];
const walk = [];
for (let i = 1; i < route.length; i++) {
 const [[a, b], [c, d]] = [route[i - 1], route[i]],
  n = Math.ceil(Math.hypot(c - a, d - b) / 0.1);
 for (let j = 0; j < n; j++) walk.push([a + ((c - a) * j) / n, b + ((d - b) * j) / n]);
}
const inside = (x, z) => {
 let hit = false;
 for (let i = 0, j = 13; i < 14; j = i++) {
  const [a, b] = perrierRoom[i],
   [c, d] = perrierRoom[j];
  if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
 }
 return hit;
};
const edgeDistance = (x, z, all = false) =>
 Math.min(
  ...perrierRoom.map(([a, b], i) => {
   if (!all && (i === 6 || i === 13)) return Infinity;
   const [c, d] = perrierRoom[(i + 1) % 14],
    t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
   return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t);
  })
 );

test('the mapped way runs through the drive, and neither it nor its steps is painted on the ground', () => {
 const way = roads.find(r => r.id === 413192330);
 assert.ok(way.tunnel);
 const last = way.points.at(-1),
  first = way.points[0];
 const ends = [first, last].sort((a, b) => a[1] - b[1]);
 assert.ok(Math.hypot(ends[1][0] + 505, ends[1][1] - 132.7) < 11, `quay end ${ends[1]}`);
 assert.ok(perrierSteps(...ends[0]) !== undefined || Math.hypot(ends[0][0] + 524, ends[0][1] - 86) < 6);
 assert.doesNotMatch(west.match(/const paths = new Set\(.*\)/)[0], /413192330|413192329/);
 assert.match(west, /413192329, 413192330\]\)\s*g\.surfaceAreaIds\?\.add/);
});

test('the way down is continuous from the Évole pavement to the quay, on the drawn floor', () => {
 let last;
 for (const [x, z] of walk) {
  const y = last ?? 11.7,
   floor = perrierFloor(x, y + 1.7, z),
   stand = floor ?? ground(x, z);
  if (last !== undefined) assert.ok(Math.abs(stand - last) < 0.26, `step of ${stand - last} at ${x}, ${z}`);
  if (floor === undefined) assert.ok(!perrierCut(x, z), `no floor over the cut at ${x}, ${z}`);
  const drawn = Math.max(under(x, stand + 1.7, z), perrierCut(x, z) ? -Infinity : ground(x, z));
  assert.ok(Math.abs(drawn - stand) < 0.3, `drawn ${drawn} against ${stand} at ${x}, ${z}`);
  last = stand;
 }
 assert.ok(Math.abs(perrierSteps(...on(0.85, 4.9)) - 11.25) < 0.01 && Math.abs(last - 4.2) < 0.25);
});

test('the Évole pavement stays as the ground draws it, level with the top of the steps', () => {
 for (let d = -1; d < 10; d += 0.1) {
  // Nothing to walk on or to see but the ground, up to the line of the parapet.
  for (let t = -4; t < 0; t += 0.1) {
   const [x, z] = on(t, d);
   assert.equal(perrierFloor(x, 13.5, z), undefined);
   if (t < -0.26 || d > 4.11) assert.ok(under(x, 20, z) < ground(x, z), `drawn over the pavement at ${t}, ${d}`);
  }
  if (d < 4.15 || d > 5.65) continue;
  const edge = ground(...on(0, d));
  assert.ok(Math.abs(perrierSteps(...on(0.001, d)) - edge) < 0.05, `floor off the pavement at ${d}`);
  const [x, z] = on(0.001, d);
  assert.ok(Math.abs(under(x, 13, z) - edge) < 0.01, `edge of ${under(x, 13, z) - edge} at ${d}`);
 }
 // Where the ground falls away from the top of the steps there is a rail or a wall.
 for (let t = 0; t <= 1.7; t += 0.1) {
  const [x, z] = on(t, 5.7),
   railed = perrierRail.some(([a, , b], i) => {
    if (!i) return false;
    const [c, , e] = perrierRail[i - 1],
     l = Math.hypot(a - c, b - e),
     s = ((x - c) * (a - c) + (z - e) * (b - e)) / l;
    return s > -0.01 && s < l + 0.01 && Math.abs((x - c) * (b - e) - (z - e) * (a - c)) / l < 0.01;
   });
  assert.ok(railed || 11.25 - ground(x, z) < 0.05, `open drop at ${t}`);
 }
});

test('floor, drawn floor and ground agree over the full width, and nothing shows through', () => {
 let cells = 0;
 for (let x = -532; x < -497; x += 0.25)
  for (let z = 74; z < 139; z += 0.25) {
   const steps = z < 97,
    floor = perrierFloor(x, steps ? 13 : 7, z);
   if (floor === undefined) {
    // No hole without a floor, but for the 0.3 m strip inside the house wall.
    if (perrierCut(x, z)) assert.ok((x + 528.53) * 0.665 - (z - 83.1) * 0.747 < 0.02, `hole at ${x}, ${z}`);
    continue;
   }
   if (!steps && edgeDistance(x, z) < 0.3) continue;
   cells++;
   const open = perrierCut(x, z),
    drawn = Math.max(under(x, floor + 1.5, z), open ? -Infinity : ground(x, z));
   // The riser under the camera may be one step off, the strings 0.25 m high.
   assert.ok(Math.abs(drawn - floor) < 0.32, `drawn ${drawn} against ${floor} at ${x}, ${z}`);
   if (!open && inside(x, z)) assert.ok(ground(x, z) < drawn + 0.001, `ground over the floor at ${x}, ${z}`);
  }
 assert.ok(cells > 4500, `${cells} cells`);
});

test('no floor is given to anything above, below the street or beside the drive', () => {
 for (let x = -532; x < -496; x += 0.5)
  for (let z = 98; z < 140; z += 0.5) {
   for (const y of [8.75, 10.3, 12, 17, 40]) assert.equal(perrierFloor(x, y, z), undefined);
   if (!inside(x, z) && edgeDistance(x, z, true) > 1.85) assert.equal(perrierFloor(x, 7, z), undefined);
  }
 for (let x = -532; x < -496; x += 0.5)
  for (let z = 74; z < 97; z += 0.5) {
   assert.equal(perrierFloor(x, 16.5, z), undefined);
   // The street and the court beside the steps keep their own ground.
   const [t, d] = [(x + 528.53) * 0.747 + (z - 83.1) * 0.665, (x + 528.53) * 0.665 - (z - 83.1) * 0.747];
   if (t < -1.61 || d < -0.31 || d > 5.71 || t > 14.01) {
    assert.equal(perrierFloor(x, 13, z), undefined);
    assert.ok(!perrierCut(x, z));
   }
  }
});

test('sight lines pass both openings and the court mouth, and are stopped beside and above them', () => {
 const eye = (p, q, y) => {
  const [x, z] = at(p, q);
  return [x, y, z];
 };
 const lines = [
  [eye(-4, 4.4, 6), eye(12, 4.4, 6.9)],
  [eye(-5, 1, 6.2), eye(12.5, 1.5, 6.9)],
  [eye(-5, 5.5, 5.8), eye(17, 2, 7)],
  [eye(-3, 7, 7.9), eye(8, 1, 6.4)],
  [eye(-6, 2, 5.9), eye(16, 5, 7.6)],
  [
   [-506, 7.2, 97.2],
   [-517.5, 7, 108.5]
  ],
  [
   [-507.6, 6.2, 96.9],
   [-514, 8.3, 106]
  ],
  [
   [-505.4, 7.4, 99],
   [-516.2, 6.9, 107]
  ]
 ];
 for (const [i, [a, b]] of lines.entries()) {
  const met = hits(a, b).filter(h => !perrierClear(...h.at));
  assert.equal(met.length, 0, `line ${i} meets ${met[0]?.id} at ${met[0]?.at}`);
  if (i < 5) assert.ok(hits(a, b).length > 0, `line ${i} never met the surveyed front`);
  const own = blocked(a, b);
  assert.equal(own.length, 0, `line ${i} meets the lining at ${own[0]}`);
 }
 for (const [i, [a, b]] of [
  [eye(-4, -1.6, 6), eye(4, -1.6, 6)],
  [eye(-4, 8.6, 6), eye(4, 8.6, 6)],
  [eye(-4, 4, 9.2), eye(4, 4, 9.2)],
  [eye(10, 4, 9), eye(18, 4, 9)],
  [
   [-503, 7, 98],
   [-511, 7, 106]
  ]
 ].entries())
  assert.ok(hits(a, b).some(h => !perrierClear(...h.at)) || i > 9, `a wall should stand on line ${i}`);
});

test('only the front and rear walls of the quay building are opened, up to the soffit', () => {
 const opened = new Map();
 for (const {id, p} of walls) {
  const n = Math.max(
   2,
   Math.ceil(
    Math.max(Math.hypot(...sub(p[1], p[0])), Math.hypot(...sub(p[2], p[0])), Math.hypot(...sub(p[2], p[1]))) / 0.2
   )
  );
  for (let i = 0; i <= n; i++)
   for (let j = 0; j <= n - i; j++) {
    const q = p[0].map((c, k) => c * (1 - (i + j) / n) + (p[1][k] * i) / n + (p[2][k] * j) / n);
    if (!perrierClear(...q)) continue;
    opened.set(id, (opened.get(id) ?? 0) + 1);
    const [a, b] = perrierHall(q[0], q[2]);
    assert.ok(q[1] > 4.19 && q[1] < 8.71);
    // Across the hall only the front and the rear wall; farther in, what is buried beside the way.
    if (q[2] > 119 && a < 14) assert.ok((a < 0.6 || a > 12) && b > -0.04 && b < 7.68, `opened at ${q}`);
    else assert.ok(inside(q[0], q[2]) || edgeDistance(q[0], q[2], true) < 3.2, `opened far from the way at ${q}`);
    // The fronts on the yard and the outer walls stay whole.
    for (const [[c, d], [e, f]] of [
     [
      [-511.21, 98.16],
      [-519.95, 90.85]
     ],
     [
      [-506.2, 100.28],
      [-491.43, 90.42]
     ],
     [
      [-517.89, 124.98],
      [-526.8, 117.6]
     ],
     [
      [-509.09, 135.35],
      [-506.67, 137.68]
     ]
    ])
     assert.ok(
      Math.abs((q[0] - c) * (f - d) - (q[2] - d) * (e - c)) / Math.hypot(e - c, f - d) > 0.02 ||
       (q[0] - c) * (e - c) + (q[2] - d) * (f - d) < 0,
      `an outer wall is opened at ${q}`
     );
   }
 }
 assert.deepEqual([...opened.keys()], [brewery]);
 assert.ok(opened.get(brewery) > 400, `${opened.get(brewery)}`);
});

test('the shaders leave out what the rules call open', () => {
 let seed = 7;
 const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const js = (text, name) =>
  new Function(
   'P',
   'const abs=Math.abs,dot=(a,b)=>a[0]*b[0]+a[1]*b[1];' +
    text
     .replace(/vCityPos\.xz|metres/g, 'P2')
     .replace(
      /vec2 v=P2-vec2\(([^,]+),([^)]+)\);/,
      `let P2=${name === 'wall' ? '[P[0],P[2]]' : 'P'},v=[P2[0]-($1),P2[1]-($2)];`
     )
     .replace(/vec2\(([^()]*)\)/g, '[$1]')
     .replace(/float /g, 'let ')
     .replace(/vCityPos\.y/g, 'P[1]')
     .replace('discard', 'return true') +
    ';return false'
  );
 const wall = js(perrierOpening, 'wall'),
  cut = js(perrierGround, 'ground');
 let open = 0,
  gone = 0;
 for (let i = 0; i < 40000; i++) {
  const p = [-528 + 30 * random(), 3 + 7 * random(), 96 + 42 * random()],
   g = [-530 + 16 * random(), 76 + 18 * random()];
  assert.equal(wall(p), perrierClear(...p));
  assert.equal(cut(g), perrierCut(...g));
  open += perrierClear(...p);
  gone += perrierCut(...g);
 }
 assert.ok(open > 2000 && gone > 2000, `${open}, ${gone}`);
});

test('a camera moved by hand stays 0.4 m off the walls, whatever the step, and leaves by a mouth', () => {
 const put = p => perrierKeep({...p}, true);
 const starts = [
  at(1.5, 4.5),
  at(6, 1.4),
  at(8, 4.6),
  at(11, 2),
  [-520, 114],
  [-519, 110],
  [-514, 104.5],
  [-510, 100.6]
 ];
 let mouths = 0;
 for (const [x, z] of starts)
  for (const step of [0.05, 0.5, 3, 9, 18])
   for (let k = 0; k < 24; k++) {
    const p = {x, y: perrierLevel(x, z) + 1.8, z};
    put(p);
    for (let i = 0; i < 60 / step && i < 200; i++) {
     const was = {...p};
     p.x += Math.cos(k * 0.2618) * step;
     p.z += Math.sin(k * 0.2618) * step;
     p.y += k % 3 === 0 ? step * 0.3 : 0;
     perrierKeep(p);
     if (!inside(p.x, p.z)) {
      // Out through the plane of one of the two mouths.
      const [q0] = perrierHall(p.x, p.z);
      assert.ok(
       (q0 < 0.1 || p.z < 102) && (!camera.roofs.closed(p) || perrierFloor(p.x, p.y, p.z) !== undefined),
       `left at ${p.x}, ${p.z} from ${was.x}, ${was.z}`
      );
      mouths++;
      break;
     }
     assert.ok(
      edgeDistance(p.x, p.z) > 0.38,
      `${edgeDistance(p.x, p.z)} m from a wall at ${p.x}, ${p.z}, step ${step}`
     );
     assert.ok(p.y <= perrierCeilings[p.z > 110.6 ? 0 : 1] - 0.39, `${p.y} under the ceiling`);
    }
   }
 assert.ok(mouths > 20, `${mouths} went out`);
 // From the open street through each mouth, untouched.
 for (const line of [
  [at(-6, 4.5), at(-3, 4.5), at(-1.5, 4.5), at(0.5, 4.5), at(4, 4.5), at(9, 4.5)],
  [at(-6, 1.5), at(-1, 1.5), at(2, 1.5)],
  [
   [-505.5, 96.5],
   [-508, 99],
   [-509.3, 100.3],
   [-512, 103],
   [-517, 108.2]
  ]
 ]) {
  put({x: line[0][0], y: 6.5, z: line[0][1]});
  for (const [x, z] of line) assert.equal(perrierKeep({x, y: Math.max(6.4, 7), z}), false, `stopped at ${x}, ${z}`);
 }
 // The steps: from the street down to the court, but not over the parapet or through the house.
 const step = ([x, z], y) => ({x, y, z});
 put(step(on(0.85, 5), 13.6));
 for (const [t, d, y] of [
  [0.85, 3, 12.8],
  [0.85, 0.75, 11.5],
  [4, 0.75, 9.7],
  [7, 0.75, 7.8],
  [9, 3, 7.7]
 ])
  assert.equal(perrierKeep(step(on(t, d), y)), false, `${t}, ${d}`);
 for (const [from, to] of [
  // The house at any step, the open walls at a walking pace.
  [
   [0.85, 0.75],
   [0.85, -3]
  ],
  [
   [0.45, 2.5],
   [0.1, 2.5]
  ],
  [
   [4, 1],
   [4, 1.4]
  ],
  [
   [2.2, 3],
   [1.8, 3]
  ]
 ]) {
  const y = perrierSteps(...on(...from)) + 1.8,
   p = step(on(...to), y);
  put(step(on(...from), y));
  assert.equal(perrierKeep(p), true, `went from ${from} to ${to}`);
 }
 // Cameras well above, and scripted ones, are left alone.
 put({x: -540, y: 30, z: 60});
 for (const [x, z] of [
  [-515, 110],
  [-505, 140]
 ])
  assert.equal(perrierKeep({x, y: 30, z}), false);
 assert.equal(perrierKeep({x: -515, y: 7, z: 105}, true), false);
 put({x: 0, y: 50, z: 0});
});

test('the lining faces the room, and a second skin stands a metre behind every wall', () => {
 let skins = 0;
 for (const [a, b, c] of lining) {
  const n = cross(sub(b, a), sub(c, a)),
   m = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3),
   l = Math.hypot(...n);
  assert.ok(l > 1e-6, `flat triangle at ${m}`);
  const corners = [a, b, c],
   heights = corners.map(p => p[1]),
   // The second skin runs from below the floor to above the ceiling.
   skin = Math.min(...heights) < 4.1 && Math.max(...heights) > 9;
  skins += skin;
  // Nothing of it stands in the lane, the bend or the ramp: neither its
  // middle nor its corners, nor anything along its sides.
  for (let i = 0; i <= 60; i++) {
   const [e, f] = [corners[Math.floor(i / 20) % 3], corners[(Math.floor(i / 20) + 1) % 3]],
    s = i === 60 ? m : e.map((v, k) => v + ((f[k] - v) * (i % 20)) / 20);
   if (!inside(s[0], s[2])) continue;
   const depth = edgeDistance(s[0], s[2]);
   // The wall in front hides the second skin; paint and columns stand 4 cm out.
   if (skin) assert.ok(depth < 0.001, `second skin ${depth} m inside at ${s}`);
   if (depth < 0.045) continue;
   const [p, q] = perrierHall(s[0], s[2]),
    aside = p < 13.3 && (q > 5.8 || q < 3.1);
   assert.ok(aside || s[1] < perrierLevel(s[0], s[2]) + 0.06 || s[1] > 7.9, `in the way at ${s}`);
  }
 }
 assert.ok(skins > 20, `${skins} triangles of second skin`);
 // From many places in the room, a look in any direction meets a front, never a back or nothing.
 for (const [x, z] of [at(3, 4.5), at(10, 4.5), at(5, 1.5), [-520, 113.8], [-514, 104.5], [-519.5, 109.8]])
  for (let k = 0; k < 72; k++)
   for (const rise of [-0.3, 0, 0.12, 0.5]) {
    const o = [x, perrierLevel(x, z) + 1.8, z],
     d = [Math.cos(k * 0.08727) * 60, rise * 60, Math.sin(k * 0.08727) * 60];
    const found = every
     .map(t => ({t, p: meet(o, d, t)}))
     .filter(h => h.p)
     .sort((g, h) => Math.hypot(...sub(g.p, o)) - Math.hypot(...sub(h.p, o)));
    if (!found.length) {
     // Out by a mouth.
     const crosses = [6, 13].some(i => {
      const [[a, b], [c, e]] = [perrierRoom[i], perrierRoom[(i + 1) % 14]],
       side = (u, v) => Math.sign(d[0] * (v - z) - d[2] * (u - x));
      return side(a, b) !== side(c, e);
     });
     assert.ok(crosses, `nothing drawn from ${o} towards ${d}`);
     continue;
    }
    const [{t, p}] = found,
     n = cross(sub(t[1], t[0]), sub(t[2], t[0]));
    if (inside(p[0], p[2]) || edgeDistance(p[0], p[2]) < 0.1) assert.ok(dot(n, d) < 0, `back of a face at ${p}`);
    // Behind a wall there is a second one, for the near plane of the camera.
    // Beside each mouth that is the surveyed front itself.
    const beside = perrierHall(p[0], p[2])[0] < 1 || p[2] < 100.6 || Math.hypot(...sub(p, o)) > 5;
    if (rise === 0 && edgeDistance(p[0], p[2]) < 0.05 && !beside)
     assert.ok(
      found.some(h => Math.hypot(...sub(h.p, p)) > 0.5),
      `no second skin behind ${p}`
     );
   }
});

test('the handrails end on the steps they belong to', () => {
 for (const [x, y, z] of perrierRail) {
  const near = [
   [0.06, 0],
   [-0.06, 0],
   [0, 0.06],
   [0, -0.06]
  ].map(([a, b]) => perrierSteps(x + a, z + b));
  assert.ok(
   near.some(h => h !== undefined && Math.abs(h - y) < 0.12),
   `${near} against ${y}`
  );
 }
});

test('a camera backing out of the quay mouth does not cut the corner of the theatre', () => {
 // The surveyed theatre beside the mouth, up to its roof.
 const [corner, tip, far] = [
  [-509.09, 135.35],
  [-506.67, 137.68],
  [-521.12, 147.27]
 ];
 const left = ([a, b], [c, d], p) => (c - a) * (p.z - b) - (d - b) * (p.x - a);
 for (const [from, to] of [
  [
   {x: -508.11, y: 9.07, z: 135.84},
   {x: -508.32, y: 9.34, z: 136.93}
  ],
  [
   {x: -506.94, y: 6.71, z: 136.87},
   {x: -508.2, y: 6.71, z: 138.07}
  ],
  [
   {x: -504.5, y: 6.5, z: 134.6},
   {x: -514, y: 6.5, z: 138.5}
  ]
 ]) {
  perrierKeep({...from}, true);
  const p = {...to};
  perrierKeep(p);
  // In front of it, or up on its roof.
  assert.ok(
   left(corner, tip, p) < 0 || left(tip, far, p) > 0 || p.y > camera.roofs.top(p.x, p.z),
   `inside the theatre at ${p.x}, ${p.y}, ${p.z}`
  );
 }
 perrierKeep({x: 0, y: 50, z: 0}, true);
});

test('zooming out in the hall never goes through its ceiling', () => {
 // One press of the button: 5.4 m back along a view 14 degrees down.
 for (let x = -509; x <= -504; x += 0.5)
  for (let z = 128; z <= 133; z += 0.5) {
   if (perrierFloor(x, 7, z) === undefined) continue;
   for (let a = 0; a < 360; a += 10) {
    const p = {x, y: 7, z};
    camera.constrain(p, true);
    const from = `${x}, ${z} at ${a}`;
    for (let i = 0; i < 2; i++) {
     p.x += 5.23 * Math.cos((a * Math.PI) / 180);
     p.z += 5.23 * Math.sin((a * Math.PI) / 180);
     p.y += 1.3;
     camera.constrain(p, false);
     camera.constrain(p, false, true);
     const {x: e, y, z: s} = p;
     assert.ok(
      perrierFloor(e, y, s) !== undefined || y > camera.roofs.floor(e, s) - 2.6,
      `${from} to ${e}, ${y}, ${s}`
     );
    }
   }
  }
});

test('no step in the niche beside the lane ends outside its walls', () => {
 for (let x = -521; x <= -519; x += 0.02)
  for (let z = 108.4; z <= 110; z += 0.02) {
   const start = {x: -519.6, y: 7, z: 109.2},
    p = {x, y: 7, z};
   perrierKeep(start, true);
   perrierKeep(p);
   assert.ok(perrierFloor(p.x, p.y, p.z) !== undefined, `${x}, ${z} to ${p.x}, ${p.z}`);
  }
 perrierKeep({x: 0, y: 50, z: 0}, true);
});
