// node --experimental-strip-types --test tests/unit/rail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 railBeds,
 railBores,
 gibet,
 gradeUnderpasses,
 prebarreau,
 boreLength,
 borePoint,
 tunnelFloor,
 platformAxes,
 stationAngle,
 railCut,
 eastCut,
 rimHeight,
 roadOffsets,
 hiddenTunnel,
 openPassage
} from '../../src/roads/rail.ts';
import {itinerary, service} from '../../src/moving/trainRoute.ts';

test('Prébarreau follows both mapped mouths and keeps intact ground above the bore', () => {
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 const road = roads.find(r => r.id === 25648491);
 // The generic road renderer must not draw a duplicate over the hill.
 assert.ok(hiddenTunnel(road));
 assert.deepEqual(
  prebarreau.map(p => p.slice(0, 2)),
  [road.points[0], road.points.at(-1)]
 );
 const {terrain: t} = JSON.parse(readFileSync('public/data/terrain-core.json'));
 const original = t.heights.slice();
 gradeUnderpasses(t);
 for (const [x, z, floor, direction] of prebarreau) {
  for (const offset of [-4, 0, 4]) {
   const col = Math.round((x + offset - t.minX) / 4);
   const row = Math.round((z - t.minZ) / 4);
   const i = row * t.columns + col;
   assert.equal(t.heights[i], 429 + floor);
   const hill = i - direction * 3 * t.columns;
   assert.equal(t.heights[hill], original[hill]);
   assert.ok(t.heights[hill] > 429 + floor + 7);
  }
 }
});

test('Prébarreau separates the uphill road, arch and hillside for the camera', () => {
 for (let d = 0; d <= boreLength; d++) {
  const [x, h, z] = borePoint(0, 0, d);
  for (const u of [-5.25, 0, 5.25]) {
   const y = tunnelFloor(...borePoint(u, 4.5, d));
   assert.ok(Math.abs(y - h) < 1e-6);
  }
  assert.equal(tunnelFloor(x, h + 7, z), undefined);
  assert.equal(tunnelFloor(...borePoint(7, 2, d)), undefined);
 }
});

test('east yard sidings join their through ways at interior nodes', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const batch = {positions: [], indices: [], edges: [], colors: []},
  rows = [];
 railBeds(
  g,
  {height: x => 50 + 0.002 * (x - 850)},
  batch,
  p => p.map(() => [0.8, 1.59]),
  (a, b) => rows.push(a, b)
 );
 for (const [x, z] of [
  [893.19, -934.73],
  [911.98, -941.53]
 ]) {
  const joins = rows.filter(s => Math.hypot(s.x - x, s.z - z) < 0.001);
  assert.equal(joins.length, 3);
  assert.equal(new Set(joins.map(s => s.y)).size, 1);
 }
 assert.ok(rows.some(s => Math.hypot(s.x - 839.19, s.z + 913.97) < 0.001));
});

test('mapped approaches cross reviewed spans and only lined tunnels, skipping the authored viaduct', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const batch = {positions: [], indices: [], edges: [], colors: []};
 const segments = [],
  spans = [],
  points = new Map();
 const key = ([x, z]) => x.toFixed(2) + ',' + z.toFixed(2);
 const ground = {height: () => 40};
 railBeds(
  g,
  ground,
  batch,
  p => p.map(() => [0, 1.78]),
  (a, b) => {
   segments.push([a, b]);
   for (const s of [a, b]) points.set(key([s.x, s.z]), s);
   if (a.deck && b.deck) spans.push([a, b]);
  }
 );
 let length = 0;
 for (const t of g.railFeatures) {
  const p = t.points;
  if (t.bridge && ![32030604, 37214847].includes(t.id)) {
   for (const end of [p[0], p.at(-1)]) assert.ok(points.get(key(end))?.deck, t.id);
   for (let i = 1; i < p.length; i++) length += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  }
  if (t.id === 24515110) {
   assert.ok(p.every(q => points.has(key(q))));
  } else if (railBores.some(b => b.ways.includes(t.id))) {
   const [x, z] = p[0],
    [u, v] = p.at(-1);
   for (let i = 0; i <= 58; i++) {
    const px = x + ((u - x) * i) / 58,
     pz = z + ((v - z) * i) / 58;
    assert.ok(segments.some(([a]) => a.shade !== undefined && Math.hypot(a.x - px, a.z - pz) < 1.51));
    assert.ok(tunnelFloor(px, 48, pz) > 44);
    assert.equal(tunnelFloor(px, 58, pz), undefined);
   }
  } else if ((t.tunnel && t.id !== 1150958137) || [32030604, 37214847].includes(t.id)) {
   const [x, z] = p[0],
    [u, v] = p.at(-1);
   assert.ok(!segments.some(([a]) => Math.hypot(a.x - (x + u) / 2, a.z - (z + v) / 2) < 1.5), t.id);
  }
 }
 assert.ok(Math.abs(spans.reduce((n, [a, b]) => n + b.d - a.d, 0) - length) < 0.01);
});

function approachGround() {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 function sample(t, x, z) {
  const u = ((x - t.minX) * (t.columns - 1)) / t.width,
   v = ((z - t.minZ) * (t.rows - 1)) / t.depth;
  if (u < 0 || v < 0 || u >= t.columns - 1 || v >= t.rows - 1) {
   assert.notEqual(t, g.terrain);
   return sample(g.terrain, x, z);
  }
  const i = Math.floor(u),
   j = Math.floor(v),
   a = u - i,
   b = v - j,
   k = j * t.columns + i,
   h = t.heights;
  return (
   (a + b <= 1
    ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + t.columns] * b
    : h[k + t.columns + 1] * (a + b - 1) + h[k + 1] * (1 - b) + h[k + t.columns] * (1 - a)) - 429
  );
 }
 const base = {height: (x, z) => sample(g.terrain, x, z)};
 const t = railCut(g, base, eastCut),
  west = railCut(g, base);
 const core = JSON.parse(readFileSync(new URL('../../public/data/terrain-core.json', import.meta.url))).terrain;
 const height = (x, z) => sample(x < -990 ? west : x < -920 ? core : t, x, z);
 return {g, height};
}

test('Gibet follows both mapped chords with an open, graded track under the hill', () => {
 const {g, height} = approachGround();
 const track = g.railFeatures.find(t => t.id === 24515110);
 const {legs, length, level, width} = gibet;
 const rows = [];
 const mesh = {positions: [], indices: [], edges: [], colors: []};
 railBeds(g, {height}, mesh, roadOffsets, (a, b) => {
  if (a.shade !== undefined && a.x >= track.points[0][0] && a.x <= track.points.at(-1)[0]) rows.push(a);
 });
 // The straight interior should span the densely sampled route with one
 // graded ribbon, preserving the approach shading and the eastern bend.
 const rings = [];
 for (let i = 0; i < mesh.positions.length; i += 3) {
  const x = mesh.positions[i];
  if (x > legs[0].x && x < track.points.at(-1)[0] && mesh.colors[i + 2] === 1)
   rings.push((x - legs[0].x) * legs[0].dx + (mesh.positions[i + 2] - legs[0].z) * legs[0].dz);
 }
 assert.ok(rings.length >= 8 && rings.length < rows.length);
 assert.ok(Math.max(...rings) - Math.min(...rings) > 630);
 assert.ok(rings.some(d => Math.abs(d - legs[1].start) < 0.01));
 assert.ok(Math.abs(length - 679.25) < 0.01);
 for (const [i, b] of legs.entries()) {
  assert.deepEqual([b.x, b.z], track.points[i]);
  const run = rows.filter(p => p.x >= b.x && p.x <= track.points[i + 1][0]).sort((a, b) => a.x - b.x);
  let previous = b.start;
  for (const p of run) {
   const d = b.start + (p.x - b.x) * b.dx + (p.z - b.z) * b.dz;
   const offset = Math.abs((p.z - b.z) * b.dx - (p.x - b.x) * b.dz);
   assert.ok(d - previous <= 3.001 && offset < 0.001);
   assert.ok(Math.abs(p.y - level(d)) < 0.001);
   assert.equal(tunnelFloor(p.x, p.y + 3, p.z), level(d));
   assert.equal(tunnelFloor(p.x, p.y + 9, p.z), undefined);
   // Allow the full 20.6 m coach to overhang the slight kink.
   const swing = 20.6 * Math.abs(legs[0].dx * legs[1].dz - legs[0].dz * legs[1].dx);
   assert.ok(offset + 1.55 + swing < width);
   assert.ok(p.y + 6.404 < level(d) + 7.25 - 0.05);
   previous = d;
  }
  assert.ok(Math.abs(previous - b.end) < 0.001);
 }
});

test('Champréveyres carries the coach and contact wire to the terrain edge below intact ground', () => {
 const {g, height} = approachGround();
 const route = itinerary(span => railBeds(g, {height}, null, roadOffsets, span), stationAngle, platformAxes[2]);
 const [mouth, next] = g.railFeatures
  .find(t => t.id === 33900009)
  .points.slice(-2)
  .reverse();
 const slope = (next[1] - mouth[1]) / (next[0] - mouth[0]);
 const edge = g.terrain.minX + g.terrain.width;
 const length = (edge - mouth[0]) * Math.hypot(1, slope);
 const offset = p => (p.z - mouth[1] - slope * (p.x - mouth[0])) / Math.hypot(1, slope);
 assert.equal(route.path.at(-1).x, edge);
 assert.ok(Math.abs(route.sample(route.east - length).y - 18.05) < 0.01);
 for (let d = route.east - length; d < route.east; d += 0.25) {
  const a = route.sample(d - 7),
   b = route.sample(d + 7),
   p = route.sample(d);
  assert.ok(Math.abs(offset(p)) < 0.001);
  assert.ok(height(p.x, p.z) > p.y + 7.25);
  assert.ok(Math.abs(tunnelFloor(p.x, p.y + 6.404, p.z) - p.y) < 0.01);
  assert.equal(tunnelFloor(p.x, height(p.x, p.z), p.z), undefined);
  for (const t of [-10.3 / 14, 10.3 / 14])
   assert.ok(Math.abs((offset(a) + offset(b)) / 2 + t * (offset(b) - offset(a))) + 1.55 < 2.65);
 }
 assert.equal(tunnelFloor(edge + 1, 20, route.path.at(-1).z), undefined);
});

test('passenger trains clear both portals, stop and stay separated through a full cycle', () => {
 const {g, height} = approachGround();
 const route = itinerary(span => railBeds(g, {height}, null, roadOffsets, span), stationAngle, platformAxes[2]);
 const {sample, west, east, path} = route;
 assert.ok(west > 1700 && east > 2790);
 assert.ok(path.some(p => p.deck));
 assert.ok(path.some(p => p.fan));
 assert.equal(sample(0).y, 50.436);
 // Sweep a 20.6 x 3.1 m coach on its two bogies through the vault.
 // At the wire, use the lower polygon edge, allowing for the 16 facets.
 const bore = railBores.find(b => b.ways.includes(37214730));
 let covered = 0;
 for (let d = -west; d < -west + 250; d += 0.25) {
  const a = sample(d - 7),
   b = sample(d + 7),
   p = sample(d);
  const along = (x, z) => (x - bore.x) * bore.dx + (z - bore.z) * bore.dz;
  const offset = (x, z) => (z - bore.z) * bore.dx - (x - bore.x) * bore.dz;
  const s = along(p.x, p.z);
  if (s < bore.start || s > bore.end) continue;
  covered += 0.25;
  const ceiling = 4 + 3.25 * Math.sqrt(1 - (offset(p.x, p.z) / bore.width) ** 2);
  assert.ok(p.y + 6.404 < bore.level(s) + ceiling - 0.05);
  for (const t of [-10.3 / 14, 10.3 / 14]) {
   const x = (a.x + b.x) / 2 + t * (b.x - a.x);
   const z = (a.z + b.z) / 2 + t * (b.z - a.z);
   assert.ok(Math.abs(offset(x, z)) + 1.55 < bore.width);
  }
 }
 assert.ok(covered >= bore.end - bore.start - 0.5);
 for (let d = -west; d < east; d++) {
  const a = sample(d - 7),
   b = sample(d),
   c = sample(d + 7);
  assert.ok(Math.hypot((a.x + c.x) / 2 - b.x, (a.z + c.z) / 2 - b.z) < 0.4);
  assert.ok(Math.abs(a.y - c.y) < 0.65);
 }
 const {pose, period} = service(route);
 const visible = d => d >= -west - 41 && d <= east + 41;
 const stops = [0, 0];
 for (let t = 0; t < period; t += 0.25) {
  const pair = [pose(t, 0), pose(t, 1)];
  if (pair.every(p => visible(p.d))) assert.ok(Math.abs(pair[0].d - pair[1].d) > 85);
  pair.forEach(({d}, i) => {
   if (d === 0) stops[i] += 0.25;
   if (visible(d)) assert.ok(Math.abs(d - pose(t + 0.25, i).d) < 5);
  });
 }
 for (const s of stops) assert.ok(Math.abs(s - 44) < 1);
});

test('Mulets carries the passenger track through the box above the terrain', () => {
 const {g, height} = approachGround();
 const route = itinerary(span => railBeds(g, {height}, null, roadOffsets, span), stationAngle, platformAxes[2]);
 const [a, b] = g.railFeatures
  .find(t => t.id === 1150958137)
  .points.map(([x, z]) => route.path.find(p => p.x === x && p.z === z));
 const length = b.d - a.d;
 assert.ok(Math.abs(length - 5.31) < 0.01);
 assert.ok(Math.abs(b.y - a.y) < length * 0.034);
 const dx = (b.x - a.x) / length,
  dz = (b.z - a.z) / length;
 for (let i = 0; i <= 54; i++) {
  const d = a.d + (length * i) / 54,
   p = route.sample(d);
  for (const u of [-1.35, -0.72, 0, 0.72, 1.35]) assert.ok(height(p.x - dz * u, p.z + dx * u) < p.y);
  // Sweep a conservative car envelope along the chord between the bogies.
  for (let offset = -10.5; offset <= 10.5; offset += 0.5) {
   const front = route.sample(d - offset + 7),
    rear = route.sample(d - offset - 7);
   const delta = k => rear[k] + ((front[k] - rear[k]) * (offset + 7)) / 14 - p[k];
   assert.ok(Math.abs(dx * delta('z') - dz * delta('x')) + 1.55 < 2.5);
   assert.ok(delta('y') + 4.1 < 4.75); // contact wire below the 5.5 m soffit
  }
 }
});

test('east branch fits below the short road bridge and across the next railway bridge', () => {
 const {g, height} = approachGround();
 const batch = {positions: [], indices: [], edges: [], colors: []},
  rows = [];
 const railFeatures = g.railFeatures.filter(t => [32479117, 1222936422, 32479116, 37300263, 37300262].includes(t.id));
 let pathCrossings = 0;
 railBeds(
  {...g, railFeatures},
  {height},
  batch,
  p => p.map(() => [-0.64, -1.66]),
  (a, b) => {
   if (a.x > 1870 && a.x < 1910) rows.push(a);
   if ((a.x - 2267) * (b.x - 2267) < 0) pathCrossings++;
   assert.ok(Math.abs(a.y - b.y) <= 0.034 * (b.d - a.d) + 1e-6);
  }
 );
 const under = rows.filter(a => Math.abs(a.x - 1895) < 4);
 assert.equal(pathCrossings, 1, 'continuous beside the eastern path');
 assert.ok(under.length >= 3);
 for (const a of under) {
  assert.ok(a.y > height(a.x, a.z));
  const surface = rimHeight(a.x, a.z, height(a.x, a.z)) + 0.115;
  assert.ok(a.y + 4.75 < surface - 0.78);
 }
 for (const [x, z] of g.roads.find(r => r.id === 32479118).points)
  assert.equal(rimHeight(x, z, 36), rimHeight(x, z, 48));
});

test('Vauseyon cutting reaches both surface tracks and retains the grid boundary', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const t = railCut(g, {height: () => 62});
 for (let i = 0; i < t.heights.length; i++) {
  const row = Math.floor(i / t.columns),
   col = i % t.columns;
  if (!row || !col || col === t.columns - 1 || row === t.rows - 1) assert.equal(t.heights[i], 491);
  const x = t.minX + col * 2,
   z = t.minZ + row * 2;
  if (z < 148 && Math.abs(x + 1014.08 + 0.472 * (z - 127.19)) < 5.5) assert.equal(t.heights[i], 491);
 }
 for (const line of g.railFeatures.filter(t => [32115122, 37214846].includes(t.id))) {
  for (const [x, z] of line.points) {
   const h = t.heights[Math.round((z - t.minZ) / 2) * t.columns + Math.round((x - t.minX) / 2)];
   const expected = 475.1 + 0.002 * (z - 120) - 1.5 * Math.max(0, Math.min(1, (212 - z) / 85));
   assert.ok(Math.abs(h - expected) < 0.03);
  }
 }
});

test('a bridge above the track and a terrain depression do not split the bed', () => {
 const {positions: p} = build(
  [track],
  [
   {
    bridge: 'yes',
    kind: 'primary',
    points: [
     [0, -30],
     [0, 30]
    ]
   }
  ],
  x => (Math.abs(x) < 9 ? 7 : 10)
 );
 assert.equal(p.length, 41 * 12);
 for (let i = 12; i < p.length; i += 12) {
  assert.ok(Math.abs(p[i + 4] - p[i - 8]) <= 0.034 * 3 + 1e-6);
  assert.ok(p[i + 4] >= p[i + 1]);
 }
});

test('six approaches at each end meet the platform rails and contact wires', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const batch = {positions: [], indices: [], edges: [], colors: []};
 const ends = [],
  c = Math.cos(stationAngle),
  s = Math.sin(stationAngle);
 railBeds(
  g,
  {height: () => 50},
  batch,
  p => p.map(() => [1.78 * s, 1.78 * c]),
  (a, b) => {
   for (const {x, y, z} of [a, b]) {
    const u = c * (x - 540) - s * (z + 694),
     v = s * (x - 540) + c * (z + 694);
    if (Math.abs(Math.abs(u) - 105) < 1e-5) {
     assert.ok(Math.abs(y + 6.404 - 56.84) < 1e-5);
     ends.push([Math.sign(u), v]);
    }
   }
  }
 );
 for (const side of [-1, 1])
  for (const axis of platformAxes)
   assert.equal(ends.filter(([d, v]) => side === d && Math.abs(axis - v) < 1e-5).length, 1);
});

const track = {
 id: 1,
 points: [
  [-60, 0],
  [60, 0]
 ]
};
function build(railFeatures, roads = [], height = () => 10) {
 const batch = {positions: [], indices: [], edges: [], colors: []};
 const terrain = {minX: -100, minZ: -100, width: 200, depth: 200};
 // Straight east-west fixture. The viewer supplies its road mitres.
 railBeds({terrain, railFeatures, roads}, {height}, batch, (points, width) => points.map(() => [0, width]));
 return batch;
}

test('reversed way joins keep a shared section and continuous sleeper spacing', () => {
 const {positions, edges, indices, colors} = build([
  {
   id: 1,
   points: [
    [-60, 0],
    [0, 0]
   ]
  },
  {
   id: 2,
   points: [
    [60, 0],
    [0, 0]
   ]
  }
 ]);
 assert.equal(indices.length, 40 * 6);
 assert.equal(positions.length, 41 * 6);
 for (let i = 0; i <= 40; i++) {
  assert.deepEqual(edges.slice(i * 4, i * 4 + 4), [30, i * 3, 33.56, i * 3]);
  assert.equal(positions[i * 6 + 1], 10.065);
  assert.equal(colors[i * 6], Math.min(i, 40 - i, 2) / 2);
 }
});

test('a street cuts the bed without resetting the track distance', () => {
 const {positions, edges, indices} = build(
  [track],
  [
   {
    kind: 'primary',
    points: [
     [0, -40],
     [0, 40]
    ]
   }
  ]
 );
 assert.ok(indices.length);
 for (let i = 0; i < indices.length; i += 3) {
  const xs = indices.slice(i, i + 3).map(k => positions[k * 3]);
  assert.ok(Math.min(...xs) > 7 || Math.max(...xs) < -7);
 }
 assert.equal(edges.at(-1), 120);
});

test('structures, steep surfaces, water level and overlapping beds', () => {
 for (const tags of [{bridge: 'yes'}, {tunnel: 'yes'}, {covered: 'yes'}, {layer: '-1'}])
  assert.equal(build([{...track, ...tags}]).indices.length, 0);
 for (const height of [() => 0, x => 20 + x * 0.15, (_, z) => 10 + z * 0.25])
  assert.equal(build([track], [], height).indices.length, 0);
 assert.equal(
  build([
   track,
   {
    id: 2,
    points: [
     [-60, 2],
     [60, 2]
    ]
   }
  ]).indices.length,
  build([track]).indices.length
 );
});

test('both original eastern spans cross the surveyed bank without gaps', () => {
 const {
  railFeatures,
  terrain: t,
  roads
 } = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const pilot = railFeatures
  .filter(r => [23083814, 1150956390].includes(r.id))
  .map(r => ({...r, points: r.points.filter(([x]) => x >= 1986 && x <= 2032)}));
 assert.equal(pilot.length, 2);
 // The pilot lies entirely on the 20 m grid. Match its triangle diagonal.
 function height(x, z) {
  const u = (x - t.minX) / 20,
   v = (z - t.minZ) / 20,
   i = Math.floor(u),
   j = Math.floor(v);
  const a = u - i,
   b = v - j,
   k = j * t.columns + i,
   h = t.heights;
  return (
   (a + b <= 1
    ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + t.columns] * b
    : h[k + t.columns + 1] * (a + b - 1) + h[k + 1] * (1 - b) + h[k + t.columns] * (1 - a)) - 429
  );
 }
 const batch = {positions: [], indices: [], edges: [], colors: []};
 railBeds({terrain: t, railFeatures: pilot, roads}, {height}, batch, ([[x, z], [u, v]], w) => {
  const s = w / Math.hypot(u - x, v - z);
  return Array(2).fill([(z - v) * s, (u - x) * s]);
 });
 const {positions: p, edges, indices} = batch;
 let length = 0;
 for (let i = 0; i < indices.length; i += 3) {
  const row = indices.slice(i, i + 3).filter(k => edges[k * 2] === 30);
  if (row.length === 2) length += Math.abs(edges[2 * row[0] + 1] - edges[2 * row[1] + 1]);
 }
 const expected = pilot.reduce((sum, {points: [[x, z], [u, v]]}) => sum + Math.hypot(u - x, v - z), 0);
 assert.ok(expected > 103 && Math.abs(length - expected) < 0.001);
 for (let i = 0; i < p.length; i += 12) {
  assert.ok(Math.abs(p[i + 4] - p[i + 7]) <= 0.126001);
  for (const j of [0, 3, 6, 9]) {
   const clearance = p[i + j + 1] - height(p[i + j], p[i + j + 2]);
   assert.ok(j === 0 || j === 9 ? Math.abs(clearance - 0.065) < 0.001 : clearance > 0.06);
  }
 }
});

test('Passage des Deurres opens only where the map holds its floor grade', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const id = 58442143,
  way = g.roads.find(r => r.id === id);
 // A copy of the map saved by an earlier version holds the way without its grade.
 const earlier = {...g, roads: g.roads.map(r => (r === way ? {...r, grade: undefined, shelf: undefined} : r))};
 // Ground cut 3 m deep at the passage. The bed's sides rest on the cover,
 // 5 cm under the ballast, or hang down to the ground when there is none.
 const sides = map => {
  const positions = [],
   found = [];
  railBeds(
   map,
   {height: (x, z) => (Math.hypot(x + 2243.4, z - 537) < 3 ? 37 : 40)},
   {positions, indices: [], edges: [], colors: []},
   roadOffsets
  );
  for (let i = 0; i < positions.length; i += 3)
   if (Math.abs(positions[i] + 2243.4) < 3 && Math.abs(positions[i + 2] - 537) < 3) found.push(positions[i + 1]);
  return found;
 };
 assert.ok(way.grade && !hiddenTunnel(way) && openPassage(g, id));
 assert.ok(sides(g).length >= 4 && sides(g).every(y => y > 41));
 assert.ok(hiddenTunnel(earlier.roads.find(r => r.id === id)) && !openPassage(earlier, id));
 assert.ok(sides(earlier).some(y => Math.abs(y - 37.065) < 1e-6));
 // The other open passages never depended on a grade.
 for (const r of g.roads)
  if (r.tunnel === 'yes' && r.id !== id) assert.equal(hiddenTunnel(r), hiddenTunnel({...r, grade: undefined}));
});
