// Run with node --experimental-strip-types --test tests/unit/funicular-route.test.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {bridges, piers} from '../../src/moving/funicularLine.ts';
import {carDistance, end, line, location, place, travel} from '../../src/moving/funicularRoute.ts';

const length = line.at(-1).length;

test('the line climbs from La Coudre to Chaumont as surveyed', () => {
 // The published length is 2,091 m between the stops, inside the stations.
 assert.ok(length > 2070 && length < 2091, length.toFixed(1) + ' m');
 const rise = line.at(-1).y - line[0].y;
 assert.ok(rise > 560 && rise < 570, rise.toFixed(1) + ' m of rise');
 let steepest = 0;
 for (let i = 1; i < line.length; i++) {
  const a = line[i - 1],
   b = line[i],
   grade = (b.y - a.y) / (b.d - a.d);
  assert.ok(b.d > a.d && b.length > a.length);
  // Only the first metres outside the lower station are flatter than 12 %.
  assert.ok(grade > (b.d < 25 ? 0.05 : 0.12), 'grade ' + grade.toFixed(3) + ' at ' + a.d + ' m');
  steepest = Math.max(steepest, grade);
 }
 // The steepest part of the real line is 46 %.
 assert.ok(Math.abs(steepest - 0.46) < 0.005, steepest.toFixed(3));
});

test('the line bends as mapped, without a kink', () => {
 // OpenStreetMap nodes at the bridge ends, © OpenStreetMap contributors.
 for (const [x, z] of [
  [2419.9, -2103.5],
  [2383.7, -2191],
  [2309.6, -2612.3],
  [2288, -2749],
  [2262.4, -3148.7]
 ])
  assert.ok(Math.min(...line.map(p => Math.hypot(p.x - x, p.z - z))) < 5, x + ', ' + z);
 let last = location(0),
  heading;
 for (let distance = 1; distance <= length; distance++) {
  const p = location(distance);
  assert.ok(p.y > last.y && p.z < last.z, 'not climbing north at ' + distance);
  const step = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z);
  assert.ok(step > 0.98 && step < 1.001, 'a ' + step.toFixed(3) + ' m step at ' + distance);
  const turn = Math.atan2(last.x - p.x, last.z - p.z);
  if (heading !== undefined) assert.ok(Math.abs(turn - heading) < 0.04, 'a kink at ' + distance);
  heading = turn;
  last = p;
 }
});

test('the car runs between both stations, waits at each and never jumps', () => {
 const leg = travel / 4 + 16,
  dt = 0.05;
 let low = Infinity,
  high = -Infinity,
  last = carDistance(0);
 for (let t = dt; t <= 4 * leg; t += dt) {
  const d = carDistance(t);
  // Four metres a second at most.
  assert.ok(Math.abs(d - last) <= 4 * dt + 1e-6, 'a jump at ' + t.toFixed(2) + ' s');
  low = Math.min(low, d);
  high = Math.max(high, d);
  last = d;
 }
 // Nine metres of track stay behind each end of the 18 m car.
 assert.ok(Math.abs(low - 9) < 0.01 && Math.abs(high - 9 - travel) < 0.01);
 assert.ok(low - 3 >= 0 && high + 3 <= length, 'the car leaves the line');
 // Twelve seconds at the bottom, then twelve at the top.
 for (const [from, at] of [
  [leg - 12, 9],
  [2 * leg - 12, 9 + travel]
 ])
  for (let t = from; t <= from + 12; t += 0.5) assert.ok(Math.abs(carDistance(t) - at) < 1e-6);
 // The round trip repeats.
 assert.ok(Math.abs(carDistance(7) - carDistance(7 + 2 * leg)) < 1e-6);
});

test('four viaducts, about 570 m in all, on piers that reach the ground', () => {
 assert.equal(bridges.length, 4);
 const total = bridges.reduce((sum, [a, b]) => sum + b - a, 0);
 assert.ok(Math.abs(total - 570) < 25, total + ' m');
 for (const [d, ground] of piers) {
  assert.ok(
   bridges.some(([a, b]) => d > a && d < b),
   'a pier off the bridges at ' + d
  );
  const height = place(d).y - ground;
  assert.ok(height > 1.8 && height < 11, height.toFixed(1) + ' m at ' + d);
 }
});

test('the ground stays under the rails, and roads pass under the viaducts', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 const {fetch} = globalThis;
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const {buildRegionalMesh} = await load('ground/regionalMesh');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const cuts = new CameraGround();
  const west = 2000;
  const near = groundCuts(g).filter(c => c.minX + c.width > west && c.minZ < -1950);
  for (const cut of near) cuts.add(cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)}));
  globalThis.fetch = async url => new Response(readFileSync('public' + url));
  const {grid, position, strip, chunks} = await buildRegionalMesh(g);
  const hill = new CameraGround();
  hill.add(grid, position);
  hill.add(strip.grid, strip.xyz, false, true);
  const inCut = (x, z) => near.some(c => x >= c.minX && x <= c.minX + c.width && z >= c.minZ && z <= c.minZ + c.depth);
  const height = (x, z) =>
   z < -2490 ? hill.height(x, z) : inCut(x, z) ? cuts.height(x, z) : outerHeight(g, x, z, true);
  // Every metre, across the width of the track.
  for (let d = 12; d < end - 2; d++) {
   const {x, y, z, yaw} = place(d);
   for (const s of [-0.6, 0, 0.6]) {
    const over = y - height(x + s * Math.cos(yaw), z - s * Math.sin(yaw));
    assert.ok(over > 0, `${(-over).toFixed(2)} m of earth over the rail at ${d} m`);
    if (!bridges.some(([a, b]) => d >= a && d <= b))
     assert.ok(over < 3.8, `the track floats ${over.toFixed(2)} m up at ${d} m`);
   }
  }
  // The bank carries the track up to the abutment at 88 m, then falls before the
  // footway of Vy-d'Etra, 94 to 96 m from the portal.
  for (const d of [80, 82, 84, 86, 88]) {
   const {x, y, z} = place(d);
   assert.ok(y - height(x, z) < 1.2, `the bank is ${(y - height(x, z)).toFixed(2)} m under the rail at ${d} m`);
  }
  for (const d of [94, 95, 96]) {
   const {x, z} = place(d);
   assert.ok(height(x, z) < 95.8, `the bank covers the footway at ${d} m: ${height(x, z).toFixed(2)} m`);
  }
  // The deck is 0.95 m deep under the rail head. Distances from the portal.
  for (const [name, x, z, least] of [
   ["Vy-d'Etra", 2414.9, -2113, 3],
   ['Rue du Vully', 2386, -2183, 5],
   ['Mater-Haut path', 2364.5, -2276, 1.4],
   ['Chemin de la Châtelainie', 2309.6, -2613, 3],
   ['Chemin de la Grande Côte', 2260, -3206, 5]
  ]) {
   const at = line.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
   const clear = at.y - 0.95 - height(at.x, at.z);
   console.log(name, clear.toFixed(1) + ' m');
   assert.ok(clear > least, `${clear.toFixed(2)} m over ${name}`);
  }
  // Where the strip and the city meet, a face reaches from one to the other.
  const corners = chunks.flatMap(c => {
   const array = c.attributes.find(([name]) => name === 'position')[1];
   return Array.from({length: array.length / 3}, (_, i) => array.subarray(3 * i, 3 * i + 3));
  });
  for (let x = 2150; x < 2430; x += 20) {
   const levels = corners.filter(p => Math.abs(p[0] - x) < 0.01 && Math.abs(p[2] + 2490) < 0.01).map(p => p[1]);
   const edges = [hill.height(x, -2490.001), outerHeight(g, x, -2490, true)];
   assert.ok(
    Math.min(...levels) < Math.min(...edges) && Math.max(...levels) > Math.max(...edges) - 0.01,
    'a slit at ' + x
   );
  }
  // The footbridge ends beside the mapped path on both sides of the cutting.
  const {funicular, clearFunicular} = await load('moving/funicular');
  const drawn = [];
  funicular(g, {add: o => drawn.push(o)}, {add() {}});
  const track = drawn.find(o => o.name === 'La Coudre – Chaumont').geometry.attributes.position;
  const deck = Array.from({length: track.count}, (_, i) => [track.getX(i), track.getY(i), track.getZ(i)]).filter(
   ([x, y, z]) => Math.hypot(x - 2349.9, z + 2366.24) < 8 && y > 172.3
  );
  for (const [x, z] of [
   [2344.43, -2364.99],
   [2355.69, -2367.74]
  ])
   for (const south of [true, false])
    assert.ok(
     deck.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.8 && p[2] > z === south),
     'the deck misses the path at ' + x
    );
  // Crowns stay clear of the track, and few have to move.
  const {survey} = JSON.parse(readFileSync('public/data/vegetation.json', 'utf8'));
  const moved = structuredClone(survey);
  clearFunicular(moved);
  const shifts = moved.map((r, i) => Math.hypot(r[0] - survey[i][0], r[1] - survey[i][1])).filter(d => d);
  assert.ok(shifts.length < 10 && Math.max(...shifts) < 2);
  for (const r of moved)
   if (r.length === 4 && r[0] > 2310 && r[0] < 2490 && r[1] < -2020)
    assert.ok(Math.min(...line.map(p => Math.hypot(p.x - r[0], p.z - r[1]))) > r[3] + 1.6, 'a crown over the track');
  // A point without a normal turns the whole picture black.
  for (const {attributes} of chunks)
   for (const [name, array] of attributes) {
    if (name === 'position') assert.ok(array.every(Number.isFinite));
    else for (let i = 0; i < array.length; i += 3) assert.ok(array[i] || array[i + 1] || array[i + 2]);
   }
 } finally {
  globalThis.fetch = fetch;
  await server.close();
 }
});
