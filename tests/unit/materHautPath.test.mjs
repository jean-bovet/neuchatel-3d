import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {bridges, piers} from '../../src/moving/funicularLine.ts';
import {line, place} from '../../src/moving/funicularRoute.ts';
import {materHautApproach, materHautPath} from '../../src/roads/materHautPath.ts';

const data = readFileSync('public/data/geography.json', 'utf8');
const {roads} = JSON.parse(data);
const [drive, trail, link] = [45068026, 758367596, 758367597].map(id => roads.find(r => r.id === id));
// The point d metres along a way, moved s metres to its side.
function along({points}, d, s = 0) {
 let i = 1,
  length;
 for (; ; i++) {
  length = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  if (d <= length || i === points.length - 1) break;
  d -= length;
 }
 const [[x, z], [a, b]] = [points[i - 1], points[i]],
  u = (a - x) / length,
  v = (b - z) / length;
 return [x + u * d - v * s, z + v * d + u * s];
}

test('Only the piece under the funicular and the drive before it are touched', () => {
 assert.deepEqual(
  roads.filter(r => materHautPath(r.id)).map(r => r.id),
  [758367597]
 );
 assert.deepEqual(
  roads.filter(r => materHautApproach(r) !== r).map(r => r.id),
  [45068026]
 );
 // The mapped nodes still join the three ways.
 assert.deepEqual(link.points, [drive.points.at(-1), trail.points[0]]);
 // The asphalt reaches 0.3 m over the gravel, on its line.
 const {points, rim} = materHautApproach(drive),
  [x, z] = points.at(-1),
  [a, b] = link.points[0];
 assert.equal(rim.length, points.length);
 assert.ok(Math.abs(Math.hypot(x - a, z - b) - 0.3) < 0.02);
 assert.ok(Math.hypot(...along(link, 0.3).map((v, i) => v - points.at(-1)[i])) < 0.02);
});

test('Drive, link and trail are one level walk on the surveyed ground', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const {createRoads} = await load('ground/terrain');
  const g = JSON.parse(data);
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const ground = new CameraGround();
  for (const cut of groundCuts(g)) {
   if (cut.minX > 2520 || cut.minX + cut.width < 2280 || cut.minZ > -2150 || cut.minZ + cut.depth < -2350) continue;
   ground.add(cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)}));
  }
  const height = (x, z) => ground.height(x, z);
  // Medians of the 2025 swissSURFACE3D ground points within 0.7 m, above 429 m.
  for (const [way, d, survey] of [
   [drive, 100, 133.26],
   [drive, 120, 134.81],
   [drive, 140, 137.02],
   [drive, 145.67, 137.51],
   [trail, 0, 137.87],
   [trail, 10, 138.98],
   [trail, 20, 139.93],
   [trail, 30, 140.54],
   [trail, 40, 141.07],
   [trail, 50, 142.11]
  ])
   for (const s of way === drive ? [-1, 0, 1] : [-0.6, 0, 0.6]) {
    // The survey is level across to 10 cm. The 2.9 m ground cells add some.
    const h = height(...along(way, d, s));
    assert.ok(Math.abs(h - survey) < 0.3, `${way.id} at ${d} m, ${s} m aside: ${h.toFixed(2)}, not ${survey}`);
   }

  // What is drawn: the real builder, with these ways and the two stairs.
  // Rail structures elsewhere need the whole map, on ground that does not matter here.
  const inReach = (x, z) => x > 2290 && x < 2510 && z > -2340 && z < -2160;
  const {Pavements} = await load('roads/pavements');
  const {add} = Pavements.prototype,
   faces = [];
  Pavements.prototype.add = function (...a) {
   if (a[7] < -0.3) faces.push(a);
   return add.apply(this, a);
  };
  const group = createRoads(g, {
   ...ground,
   height: (x, z) => (inReach(x, z) ? height(x, z) : outerHeight(g, x, z, true))
  });
  const p = group.geometry.attributes.position.array,
   index = group.geometry.index.array.filter((_, i, all) => {
    const a = all[i - (i % 3)] * 3;
    return inReach(p[a], p[a + 2]);
   });
  const surface = (x, z) => {
   let top = -Infinity;
   for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
    const area = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / area,
     v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1]);
   }
   return top;
  };
  // No hole, no buried strip and no step over the whole width of the trail,
  // from 6 m before the end of the asphalt to 12 m into the wood.
  const walk = {points: [...drive.points.slice(0, -1), ...link.points, ...trail.points.slice(1)]};
  for (const s of [-0.6, -0.3, 0, 0.3, 0.6]) {
   let last;
   for (let d = 142; d < 163; d += 0.1) {
    const [x, z] = along(walk, d, s),
     y = surface(x, z),
     lift = y - height(x, z);
    assert.ok(lift > 0.02 && lift < 0.3, `${lift.toFixed(2)} m over the ground at ${d.toFixed(1)}, ${s}`);
    if (last !== undefined) assert.ok(Math.abs(y - last) < 0.12, `a ${(y - last).toFixed(2)} m step at ${d}, ${s}`);
    last = y;
   }
  }
  // The opening is the span of the funicular's first viaduct (funicular.ts):
  // a beam under the rails, 0.85 m to either side, and a walkway tray 0.3 m
  // under the rail head on its uphill side, to 2.1 m. The gravel passes under
  // both over its whole width, and the deck is drawn well before and after.
  const {firstDeck} = await load('moving/funicular');
  let under = 0,
   least = Infinity,
   most = 0;
  for (let d = 140; d < 156; d += 0.25)
   for (const s of [-0.6, 0, 0.6]) {
    const [x, z] = along(walk, d, s),
     near = line.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    // The track point abreast of the walker, to the centimetre.
    let rail = {...near, d: near.d};
    for (let t = near.d - 2; t <= near.d + 2; t += 0.02) {
     const p = place(t);
     if (Math.hypot(p.x - x, p.z - z) < Math.hypot(rail.x - x, rail.z - z)) rail = {...p, d: t};
    }
    const aside = (x - rail.x) * Math.cos(rail.yaw) - (z - rail.z) * Math.sin(rail.yaw);
    if (aside < -2.1 || aside > 0.85) continue;
    under++;
    assert.ok(
     bridges.some(([a, b]) => rail.d > a + 15 && rail.d < b - 15),
     'no deck over the trail at ' + rail.d
    );
    const room = rail.y - (aside < -0.85 ? 0.3 : firstDeck) - surface(x, z);
    least = Math.min(least, room);
    most = Math.max(most, room);
    // The survey gives 2.8 m from the gravel to the rail head in the middle
    // of the trail, and 2.25 to 2.45 m along its uphill edge. Both
    // depths of the deck are estimates: 2 m of room along the middle, and
    // the walking eye, 1.8 m up, stays clear of it over the whole width.
    assert.ok(room > (s ? 1.85 : 2) && room < 2.6, `${room.toFixed(2)} m under the deck at ${d}, ${s}`);
   }
  console.log('Under the deck', least.toFixed(2), 'to', most.toFixed(2), 'm');
  assert.ok(under > 20, 'the trail misses the viaduct');
  // Its piers, 2.2 m wide and 1.1 m long, stand at least 3 m from the walk.
  for (const [d] of piers) {
   const {x, z, yaw} = place(d);
   for (const u of [-1.72, 0.48])
    for (const v of [-0.55, 0.55]) {
     const p = [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];
     for (let w = 130; w < 170; w += 0.5) {
      const q = along(walk, w);
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 3, `the pier at ${d} m stands on the walk`);
     }
    }
  }
  // The drive stays clear of the bank over its whole width.
  for (let d = 22; d < 147; d += 0.5)
   for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) {
    const [x, z] = along(drive, d, s),
     lift = surface(x, z) - height(x, z);
    assert.ok(lift > 0.02, `asphalt ${lift.toFixed(2)} m over the ground at ${d}, ${s}`);
   }
  // The network draws a retaining face where an open edge stands over 0.3 m
  // above the ground. None beside Chemin de l'Abbaye, just above the trail.
  const near = faces.filter(([x, , z]) => Math.hypot(x - 2312, z + 2257) < 25);
  assert.equal(near.length, 0, `false wall ${Math.max(...near.map(f => -f[7])).toFixed(2)} m high`);
  assert.ok(Math.abs(height(2313, -2256) - 145.6) < 0.2);
  // South of the drive the bank does drop at a wall: a low foot and a face.
  for (const d of [52, 55, 58]) {
   const foot = height(...along(drive, d, -3)),
    [x, z] = along(drive, d, -1.7);
   assert.ok(foot < 126.6, `the bank is at ${foot.toFixed(2)} m, 3 m south of the drive at ${d}`);
   assert.ok(
    faces.some(f => Math.hypot(f[0] - x, f[2] - z) < 3 && f[7] < -1),
    `no wall at ${d} m`
   );
  }
  // Nor on the uphill side of the regraded drive, up to the stairs that leave it.
  for (let d = 84; d < 118; d++) {
   const [x, z] = along(drive, d, 1.7);
   assert.ok(!faces.some(f => Math.hypot(f[0] - x, f[2] - z) < 1), `a stray face uphill at ${d} m`);
  }
  // Both stairs still climb to the edge of the walk.
  const {citySteps} = await load('roads/citySteps');
  for (const [id, end, least] of [
   [75374991, [2391.58, -2281.39], 80],
   [75374992, [2340.36, -2263.04], 180]
  ]) {
   let row = [],
    treads = [];
   const pavements = {
    add: (...a) => row.push(a),
    breakPath() {
     if (row.length === 2 && row[0][3] === -0.78) treads.push(Math.hypot(row[0][0] - end[0], row[0][2] - end[1]));
     row = [];
    }
   };
   const radii = new Map([[String(drive.points[7]), 1.7]]);
   citySteps({...g, districts: [], roads: g.roads.filter(r => r.id === id)}, ground, pavements, radii);
   assert.ok(treads.length >= least, `${treads.length} treads on ${id}`);
   assert.ok(Math.min(...treads) < 3.2, `the last flight of ${id} is missing`);
  }
 } finally {
  await server.close();
 }
});
