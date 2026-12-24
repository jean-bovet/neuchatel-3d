/* Run ground-walls.mjs after preprocess-buildings.py and after any change of
the ground. The survey ends some outer walls above the terrain drawn here, so
the house hangs in the air. Extend those walls down to one metre under the
drawn ground. It edits public/data/buildings.bin and the lower bound in the
manifest. Only the bottom of a wall moves, and only straight down: a corner with
more of the same wall below it stays. No roof moves, no triangle is added, and
a run on finished data changes nothing. Repeat it until it reports none. The
centre and the footbridges below stay as surveyed.
It also gives the open roofs of the survey, which have no walls at all, plain
posts to stand on. Each roof gets one extra record, named after it with
"-posts", at the end of the file. A run replaces those records. */
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// Covered footbridges and a canopy: these really are above the ground.
// The Collège du Mail has its own modelled base.
const raised = /^ID_(CCB41F4C|F71BBD83|8B614CF8|82BB2112|F44E2F2E)/;
// Open roofs left alone: across a slope or almost on the ground.
const unposted = /^ID_(5F731066|BA8E240A|3A5AD0EA|3EE5CA11|EA3AE919)/;
const path = 'public/data/buildings.bin',
 manifestPath = 'public/data/buildings-manifest.json';
const file = readFileSync(path),
 manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.buildings = manifest.buildings.filter(b => !b.id.endsWith('-posts'));
const view = kind => {
 const {offset, count} = manifest.meshes[kind].positions;
 return new Float32Array(file.buffer, file.byteOffset + offset, count);
};
const surveyed = Math.max(...manifest.buildings.map(({meshes: {walls: w}}) => w.firstVertex + w.vertexCount));
const walls = view('walls').subarray(0, surveyed * 3),
 roofs = view('roofs');
const cell = (x, z) => Math.floor(x * 2) * 100000 + Math.floor(z * 2);

// Roof heights on a half-metre raster tell the outside of a wall from the inside.
const cover = new Map();
manifest.buildings.forEach(({meshes: {roofs: r}}, n) => {
 for (let i = r.firstVertex * 3; i < (r.firstVertex + r.vertexCount) * 3; i += 9) {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = roofs.subarray(i, i + 9),
   d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(d) < 1e-6) continue;
  for (let u = Math.floor(Math.min(ax, bx, cx) * 2); u <= Math.max(ax, bx, cx) * 2; u++)
   for (let v = Math.floor(Math.min(az, bz, cz) * 2); v <= Math.max(az, bz, cz) * 2; v++) {
    const x = u / 2 + 0.25,
     z = v / 2 + 0.25,
     s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
     t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (Math.min(s, t, 1 - s - t) < -1e-6) continue;
    const key = cell(x, z),
     list = cover.get(key) ?? [];
    list.push([s * ay + t * by + (1 - s - t) * cy, n]);
    cover.set(key, list);
   }
 }
});
const over = (x, z) => cover.get(cell(x, z)) ?? [];

// Sample every wall edge at half-metre steps and keep the lowest per cell.
const samples = manifest.buildings.map(({id, bounds: b, meshes: {walls: r}}, n) => {
 const x = (b[0] + b[3]) / 2,
  z = (b[2] + b[5]) / 2,
  cells = new Map();
 if (raised.test(id) || (x > -990 && x < 1010 && z > -990 && z < 610)) return [];
 for (let i = r.firstVertex; i < r.firstVertex + r.vertexCount; i += 3)
  for (let j = 0; j < 3; j++) {
   const a = 3 * (i + j),
    c = 3 * (i + ((j + 1) % 3)),
    dx = walls[c] - walls[a],
    dy = walls[c + 1] - walls[a + 1],
    dz = walls[c + 2] - walls[a + 2],
    long = Math.hypot(dx, dz);
   const steps = Math.max(1, Math.ceil(long * 2));
   for (let k = 0; k <= steps; k++) {
    const t = k / steps,
     p = {x: walls[a] + t * dx, y: walls[a + 1] + t * dy, z: walls[a + 2] + t * dz, nx: 0, nz: 0, ends: [a, c]},
     key = cell(p.x, p.z),
     old = cells.get(key);
    if (long > 0.3) {
     p.nx = -dz / long;
     p.nz = dx / long;
    }
    if (old && old.y <= p.y) {
     if (long > 0.3 && !old.nx && !old.nz) {
      old.nx = p.nx;
      old.nz = p.nz;
     }
     continue;
    }
    if (old && long <= 0.3) {
     p.nx = old.nx;
     p.nz = old.nz;
    }
    cells.set(key, p);
   }
  }
 for (const p of cells.values()) {
  const inside = s => over(p.x + s * p.nx, p.z + s * p.nz).some(r => r[1] === n),
   left = inside(0.9),
   right = inside(-0.9);
  const side = left === right ? 0 : left ? -1 : 1;
  p.nx *= side;
  p.nz *= side;
 }
 return [...cells.values()];
});

const server = await createServer({
 logLevel: 'error',
 server: {host: '127.0.0.1', port: 0, watch: null, hmr: false},
 plugins: [
  {
   name: 'expose-ground',
   enforce: 'pre',
   transform: (code, id) => (id.endsWith('/src/main.ts') ? code + '\nObject.assign(neuchatel,{ground});' : undefined)
  }
 ]
});
await server.listen();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const page = await browser.newPage();
await page.goto(server.resolvedUrls.local[0]);
await page.waitForFunction(() => window.neuchatel?.ready, null, {timeout: 200000});
const outside = ([x, , z, u, , v]) => Math.abs((x + u) / 2 - 10) >= 1000 || Math.abs((z + v) / 2 + 190) >= 800;
const roads = JSON.parse(readFileSync('public/data/geography.json', 'utf8')).roads.flatMap(r =>
 r.points.slice(1).map((p, i) => [...r.points[i], ...p])
);
const onRoad = (x, z) =>
 roads.some(([a, b, c, d]) => {
  const u = c - a,
   v = d - b,
   t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - t * u, z - b - t * v) < 3.5;
 });

// The roof over a point, from its own triangle: the raster above is too coarse
// under a slope. Of two layers take the lower one.
const under = (n, x, z) => {
 const {firstVertex, vertexCount} = manifest.buildings[n].meshes.roofs;
 let y = Infinity;
 for (let i = firstVertex * 3; i < (firstVertex + vertexCount) * 3; i += 9) {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = roofs.subarray(i, i + 9),
   d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(d) < 1e-6) continue;
  const s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
   t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
  if (Math.min(s, t, 1 - s - t) > -1e-6) y = Math.min(y, s * ay + t * by + (1 - s - t) * cy);
 }
 return y;
};

// Interpreted: the survey does not show supports. One post in each corner,
// 40 cm in from the edge, and one about every 7 m along a long side.
const canopies = manifest.buildings.map((building, n) => {
 const {
   id,
   bounds,
   meshes: {roofs: r}
  } = building,
  edges = new Map(),
  posts = [];
 if (building.meshes.walls.vertexCount || !outside(bounds) || unposted.test(id)) return;
 const name = i => [roofs[i], roofs[i + 2]].join(),
  point = k => k.split(',').map(Number);
 for (let i = r.firstVertex * 3; i < (r.firstVertex + r.vertexCount) * 3; i += 9)
  for (let j = 0; j < 3; j++) {
   const a = name(i + 3 * j),
    b = name(i + 3 * ((j + 1) % 3));
   if (edges.has(b + ' ' + a)) edges.delete(b + ' ' + a);
   else if (a !== b) edges.set(a + ' ' + b, 1);
  }
 const roof = (x, z) => over(x, z).find(q => q[1] === n)?.[0];
 const place = (x, z) => {
  if (posts.some(p => Math.hypot(p[0] - x, p[1] - z) < 3) || onRoad(x, z) || over(x, z).some(q => q[1] !== n)) return;
  if (roof(x, z) !== undefined && under(n, x, z) < Infinity) posts.push([x, z, n]);
 };
 const spots = [];
 for (const edge of edges.keys()) {
  const [[a, b], [c, d]] = edge.split(' ').map(point),
   long = Math.hypot(c - a, d - b),
   steps = Math.max(1, Math.round(long / 7));
  if (long < 1) continue;
  // The covered side of this edge.
  const u = (c - a) / long,
   v = (d - b) / long,
   side = roof((a + c) / 2 - v * 0.6, (b + d) / 2 + u * 0.6) === undefined ? -1 : 1;
  for (let k = 0; k <= steps; k++) {
   const t = Math.max(0.4, Math.min(long - 0.4, (k / steps) * long));
   spots.push([k % steps ? 1 : 0, a + u * t - v * side * 0.4, b + v * t + u * side * 0.4]);
  }
 }
 for (const [, x, z] of spots.sort((a, b) => a[0] - b[0])) place(x, z);
 return posts;
});
const heights = points => page.evaluate(p => p.map(([x, z]) => neuchatel.ground.height(x, z)), points);
const all = samples.flat(),
 at = await heights(all.map(p => [p.x, p.z])),
 off = await heights(all.map(p => [p.x + 0.8 * p.nx, p.z + 0.8 * p.nz]));
const feet = await heights(canopies.flatMap(posts => posts?.map(([x, z]) => [x, z]) ?? []));
await browser.close();
await server.close();
all.forEach((p, i) => {
 p.ground = at[i];
 p.low = Math.min(at[i], off[i]);
});

// True when corner i ends its wall. Look 2 cm to each side its triangle covers:
// where nothing of the same flat face lies lower, the wall hangs from here. A
// corner with more wall below it on every side is not a bottom.
const ends = (i, {firstVertex, vertexCount}) => {
 const first = i - (i % 9),
  [x, y, z] = walls.subarray(i, i + 3);
 let u = 0,
  v = 0,
  long = 0;
 for (let j = 0; j < 9; j += 3) {
  const a = first + j,
   b = first + ((j + 3) % 9),
   p = walls[b] - walls[a],
   q = walls[b + 2] - walls[a + 2],
   l = Math.hypot(p, q);
  if (l > long) {
   u = p / l;
   v = q / l;
   long = l;
  }
 }
 if (long < 0.001) return false;
 const step = Math.min(0.02, long / 3);
 // Lowest point of a triangle on the upright line s metres along the face.
 const lowest = (t, s) => {
  let low = Infinity;
  const c = [0, 3, 6].map(j => [
   (walls[t + j] - x) * u + (walls[t + j + 2] - z) * v,
   walls[t + j + 1],
   (walls[t + j] - x) * v - (walls[t + j + 2] - z) * u
  ]);
  c.forEach(([a, h, d], j) => {
   const [b, k, e] = c[(j + 1) % 3],
    q = (s - a) / (b - a);
   if (q >= 0 && q <= 1 && Math.abs(d + q * (e - d)) < 0.01) low = Math.min(low, h + q * (k - h));
  });
  return low;
 };
 return [-step, step].some(s => {
  if (lowest(first, s) === Infinity) return false;
  for (let t = firstVertex * 3; t < (firstVertex + vertexCount) * 3; t += 9) if (lowest(t, s) < y - 0.03) return false;
  return true;
 });
};

let houses = 0,
 vertices = 0,
 most = 0;
samples.forEach((list, n) => {
 const {
   bounds,
   meshes: {walls: r}
  } = manifest.buildings[n],
  base = Math.min(...list.map(p => p.y)),
  down = new Map();
 const key = i => [walls[i], walls[i + 1], walls[i + 2]].join();
 for (const p of list) {
  const gap = p.y - p.low;
  // Dormers and upper storeys start far above the lowest wall.
  if ((!p.nx && !p.nz) || gap < 0.1 || (p.y - base > 1.5 && gap > 3)) continue;
  if (
   [0, 0.8, -0.8].some(s =>
    over(p.x + s * p.nx, p.z + s * p.nz).some(([y, owner]) => owner !== n && y > p.low + 1 && y < p.y + 0.5)
   )
  )
   continue;
  if (list.some(q => Math.abs(q.x - p.x) < 1.3 && Math.abs(q.z - p.z) < 1.3 && q.y < q.ground + 0.05)) continue;
  for (const end of p.ends) down.set(key(end), Math.min(down.get(key(end)) ?? Infinity, p.low - 1));
  most = Math.max(most, gap);
 }
 const before = vertices,
  bottoms = new Set();
 if (down.size)
  for (let i = r.firstVertex * 3; i < (r.firstVertex + r.vertexCount) * 3; i += 3)
   if (down.has(key(i)) && ends(i, r)) bottoms.add(i);
 for (let i = r.firstVertex * 3; i < (r.firstVertex + r.vertexCount) * 3; i += 3) {
  const y = down.get(key(i));
  if (y === undefined || y > walls[i + 1] - 0.01 || !bottoms.has(i)) continue;
  walls[i + 1] = Math.round(y * 1000) / 1000;
  vertices++;
  bounds[1] = Math.min(bounds[1], Math.round(y * 1000) / 1000);
 }
 if (vertices > before) houses++;
});

// Four sides per post, 24 cm square, half a metre into the ground. Each corner
// ends 1 cm into the roof above it, so the top follows the slope.
const added = [];
let next = surveyed,
 total = 0;
canopies.forEach((posts, n) => {
 if (!posts?.length) return;
 const start = next,
  bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
 for (const [x, z, owner] of posts) {
  const foot = feet.shift() - 0.5,
   round = v => Math.round(v * 1000) / 1000,
   top = under(owner, x, z);
  if (top - foot < 1.5) continue;
  const ring = [
   [-0.12, -0.12],
   [-0.12, 0.12],
   [0.12, 0.12],
   [0.12, -0.12]
  ].map(([a, b]) => [round(x + a), round(z + b)]);
  const tops = ring.map(([a, b]) => {
   const y = under(owner, a, b);
   return round((y < Infinity ? y : top) + 0.01);
  });
  ring.forEach(([a, b], k) => {
   const [c, d] = ring[(k + 1) % 4],
    low = round(foot);
   for (const p of [
    [a, low, b],
    [c, low, d],
    [c, tops[(k + 1) % 4], d],
    [a, low, b],
    [c, tops[(k + 1) % 4], d],
    [a, tops[k], b]
   ]) {
    added.push(...p);
    next++;
    p.forEach((v, axis) => {
     bounds[axis] = Math.min(bounds[axis], v);
     bounds[axis + 3] = Math.max(bounds[axis + 3], v);
    });
   }
  });
  total++;
 }
 if (next === start) return;
 manifest.buildings.push({
  id: manifest.buildings[n].id + '-posts',
  bounds,
  meshes: {
   walls: {firstVertex: start, vertexCount: next - start},
   roofs: {firstVertex: roofs.length / 3, vertexCount: 0}
  }
 });
});
// Write the longer wall section, then the unchanged roofs.
const {walls: w, roofs: r} = manifest.meshes;
const bytes = (section, size, length = section.count) => file.subarray(section.offset, section.offset + length * size);
const paint = Buffer.alloc(added.length, Buffer.from([92, 96, 94]));
const parts = [
 bytes(w.positions, 4, surveyed * 3),
 Buffer.from(new Float32Array(added).buffer),
 bytes(w.colors, 1, surveyed * 3),
 paint
];
const pad = Buffer.alloc(-(surveyed * 3 + added.length) & 3);
parts.push(pad, bytes(r.positions, 4), bytes(r.colors, 1));
w.positions.count = w.colors.count = surveyed * 3 + added.length;
w.colors.offset = w.positions.count * 4;
r.positions.offset = w.colors.offset + w.colors.count + pad.length;
r.colors.offset = r.positions.offset + r.positions.count * 4;
const binary = Buffer.concat(parts),
 landmarks = 'public/data/landmarks.json';
writeFileSync(
 landmarks,
 readFileSync(landmarks, 'utf8').replace(
  /(?<="binarySha256": ?")\w+/,
  createHash('sha256').update(binary).digest('hex')
 )
);
writeFileSync(path, binary);
writeFileSync(manifestPath, JSON.stringify(manifest));
console.log(`${houses} buildings extended to the ground, ${vertices} wall vertices, largest gap ${most.toFixed(2)} m`);
console.log(`${total} posts under open roofs, ${added.length / 9} triangles`);
process.exit();
