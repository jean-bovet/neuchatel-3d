import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';

const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
const way = id => g.roads.find(r => r.id === id).points;
const [west, east] = way(553052864),
 fork = way(553052869)[1];
// The covered run, then the leg through the bank: s metres along, w south.
const frame = ([x, z], [a, b]) => {
 const l = Math.hypot(a - x, b - z),
  u = (a - x) / l,
  v = (b - z) / l;
 return {l, at: (s, w = 0) => [x + s * u - w * v, z + s * v + w * u]};
};
const run = frame(west, east),
 cut = frame(east, fork);
let server, pass, ground, solid, lining, opened;

// Hits of a segment with triangles: [share of the way, point].
function hits(triangles, from, to) {
 const d = to.map((v, i) => v - from[i]),
  found = [];
 for (const [a, b, c] of triangles) {
  const e = b.map((v, i) => v - a[i]),
   f = c.map((v, i) => v - a[i]),
   h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]],
   det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
  if (Math.abs(det) < 1e-9) continue;
  const o = from.map((v, i) => v - a[i]),
   u = (o[0] * h[0] + o[1] * h[1] + o[2] * h[2]) / det,
   q = [o[1] * e[2] - o[2] * e[1], o[2] * e[0] - o[0] * e[2], o[0] * e[1] - o[1] * e[0]],
   v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det,
   t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det;
  if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1) found.push([t, from.map((p, i) => p + d[i] * t)]);
 }
 return found.sort((p, q) => p[0] - q[0]);
}

before(async () => {
 server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 const load = name => server.ssrLoadModule('/src/' + name + '.ts');
 pass = await load('roads/martenetPass');
 const {indexGrades, refineCell} = await load('ground/streetGrades');
 const {groundCuts} = await load('ground/groundCuts');
 const {CameraGround} = await load('ground/cameraGround');
 const {cutPositions} = await load('roads/rail');
 const {outerHeight} = await load('data/geography');
 const {gradeSerrieres, serrieresTunnel} = await load('roads/serrieresTunnel');
 const {gradeJeanrenaud, jeanrenaudCells} = await load('roads/jeanrenaud');
 indexGrades(g.roads);
 jeanrenaudCells(refineCell);
 // The drawn ground, graded along the paths as in the city.
 ground = new CameraGround();
 for (const c of groundCuts(g)) {
  if (c.minX > -1780 || c.minX + c.width < -1940 || c.minZ > 1110 || c.minZ + c.depth < 990) continue;
  const points = cutPositions(c, {height: (x, z) => outerHeight(g, x, z, true)});
  if (c.open && c.minZ >= 990 && c.minX < -1850) gradeSerrieres(points);
  if (c.open && c.minZ === 990 && c.minX <= -1850) gradeJeanrenaud(points);
  ground.add(c, points);
 }
 // Its two bores, for the camera rule and the clearance of the wall above.
 serrieresTunnel(g, ground, () => {});
 // The real roofs too: the camera rule looks for walls among them.
 const {RoofMap} = await load('ground/roofMap');
 const {offset, count} = JSON.parse(readFileSync('public/data/buildings-manifest.json', 'utf8')).meshes.roofs.positions,
  file = readFileSync('public/data/buildings.bin');
 const roofs = new RoofMap();
 roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4)));
 roofs.trim();
 ground.roofs = roofs;
 solid = [];
 const mesh = pass.martenetPass(ground, (a, b, c, d) => solid.push([a, b, c], [a, c, d]));
 const p = mesh.geometry.getAttribute('position'),
  index = mesh.geometry.index.array;
 lining = [];
 for (let i = 0; i < index.length; i += 3)
  lining.push([0, 1, 2].map(j => [p.getX(index[i + j]), p.getY(index[i + j]), p.getZ(index[i + j])]));
 // The rule the ground shader applies, run as JavaScript.
 const body = pass.martenetOpening
  .replace(/vec2\(([^,()]+),([^,()]+)\)/g, '[$1,$2]')
  .replace(/metres-(\[[^\]]+\])/g, 'sub(metres,$1)')
  .replace('vec2 q=vec2(', 'const q=pair(')
  .replace(',r=vec2(', ',r=pair(')
  .replace(/abs/g, 'Math.abs')
  .replace(/discard/g, 'return true')
  .replace(/metres\.x/g, 'metres[0]')
  .replace(/metres\.y/g, 'metres[1]');
 const rule = new Function(
  'metres',
  'courtHeight',
  `const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],pair=(x,y)=>({x,y});${body}return false`
 );
 opened = (x, z) => rule([x, z], ground.height(x, z));
});
after(() => server.close());

test('a walker crosses from one mapped path to the other on a level floor without a step', () => {
 let last;
 const visit = ([x, z], y = (last ?? 3.8) + 1.8) => {
  const h = pass.martenetFloor(x, y, z) ?? ground.height(x, z);
  if (last !== undefined) assert.ok(Math.abs(h - last) < 0.15, `step of ${h - last} at ${x},${z}`);
  last = h;
 };
 for (const w of [-1.1, 0, 1.1]) {
  last = undefined;
  for (let s = -4; s < run.l; s += 0.1) visit(run.at(s, w));
  for (let s = w ? 0.7 : 0; s < cut.l; s += 0.1) visit(cut.at(s, w));
 }
 // swissALTI3D reads 432.8 at both mouths.
 for (let s = 1; s < run.l; s++) assert.ok(Math.abs(pass.martenetFloor(...pose(run.at(s), 5.6)) - 3.8) < 0.05);
 // The footway from the station comes down to the same floor.
 last = undefined;
 const [[a, b], [c, d]] = way(1125458291);
 for (let i = 0; i <= 60; i++) visit([a + ((c - a) * i) / 60, b + ((d - b) * i) / 60], 6);
});
const pose = ([x, z], y) => [x, y, z];

test('no wall, lid or bank stands in the full width of the walking space', () => {
 for (const h of [0.3, 1, 1.7, 2.4, 2.9])
  for (const w of [-1.5, -0.9, 0, 0.9, 1.5]) {
   const a = pose(run.at(-0.5, w), 3.84 + h),
    b = pose(run.at(run.l + 0.4, w), 3.77 + h);
   assert.deepEqual(hits([...solid, ...lining], a, b), [], `covered run at ${w}, ${h}`);
  }
 for (const h of [0.35, 1, 1.7])
  for (const w of [-1.4, 0, 1.4]) {
   const from = pose(cut.at(w < 0 ? 0.6 : 0.9, w), 3.82 + h),
    to = pose(cut.at(7.3, w), 4.36 + h);
   assert.deepEqual(hits(solid, from, to), [], `cut at ${w}, ${h}`);
  }
 // The bank is cut away over all of it, and only there.
 for (let s = 0.9; s < run.l; s += 0.3)
  for (let w = -1.55; w <= 1.56; w += 0.31) {
   const [x, z] = run.at(s, w);
   assert.ok(opened(x, z) || ground.height(x, z) > 7.6, `bank in the run at ${s}, ${w}`);
  }
 for (let s = 0.8; s < 7.3; s += 0.25)
  for (let w = -1.55; w <= 1.56; w += 0.31) assert.ok(opened(...cut.at(s, w)), `bank in the cut at ${s}, ${w}`);
});

test('several skewed sight lines run from end to end', () => {
 for (const [a, b] of [
  [0, 0],
  [-1.4, 1.4],
  [1.4, -1.4],
  [-1.4, -1.4],
  [1.4, 1.4]
 ]) {
  const from = pose(run.at(-3, a), 5.5),
   to = pose(run.at(run.l - 0.1, b), 5.4);
  assert.deepEqual(hits([...solid, ...lining], from, to), []);
  for (let i = 0; i <= 200; i++) {
   const [x, y, z] = from.map((v, k) => v + ((to[k] - v) * i) / 200);
   assert.ok(opened(x, z) || Math.abs(ground.height(x, z) - y) > 0.5 || ground.height(x, z) > 7.6);
   if (ground.height(x, z) > y) assert.ok(opened(x, z) || ground.height(x, z) > 7.6);
  }
 }
});

test('the park, its paths and the tram keep their own ground', () => {
 // No opening shows outside the concrete or the coping of the cut.
 for (let x = -1895; x <= -1825; x += 0.5)
  for (let z = 1028; z <= 1062; z += 0.5) {
   if (!opened(x, z)) continue;
   const top = hits(solid, [x, 30, z], [x, 2, z])[0];
   assert.ok(top, `hole at ${x},${z}`);
   const open = pass.martenetOpen(x, z);
   if (open === undefined) assert.ok(top[1][1] > ground.height(x, z) - 0.05, `sunk at ${x},${z}`);
   else assert.ok(Math.abs(top[1][1] - open) < 0.16, `floor at ${x},${z}: ${top[1][1]} for ${open}`);
  }
 // Every path above, and both tracks, at a walker's or a driver's height.
 for (const id of [464078814, 553052865, 553052870, 694315476, 1125456843])
  for (let i = 1, p = way(id); i < p.length; i++)
   for (let k = 0; k <= 40; k++) {
    const x = p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / 40,
     z = p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / 40,
     h = ground.height(x, z);
    assert.ok(!opened(x, z), `path ${id} cut at ${x},${z}`);
    assert.equal(pass.martenetFloor(x, h + 1.8, z), undefined);
   }
 for (let s = 1; s < run.l; s += 0.5)
  for (const w of [-1.5, 0, 1.5])
   for (const y of [6.95, 7.7, 11, 60]) assert.equal(pass.martenetFloor(...pose(run.at(s, w), y)), undefined);
 // Over the portals the camera rests on the concrete, not in the bank.
 for (const s of [1.2, 3, run.l - 0.5]) {
  const p = Object.fromEntries(['x', 'y', 'z'].map((k, i) => [k, pose(run.at(s), 7.8)[i]]));
  ground.constrain(p, true);
  assert.ok(p.y > 9.2, String(p.y));
 }
});

// Ground heights every half metre along a way.
function profile(id) {
 const points = way(id),
  heights = [];
 let along = 0;
 for (let i = 1; i < points.length; i++) {
  const line = frame(points[i - 1], points[i]);
  for (let s = 0; s < line.l; s += 0.5) heights.push([along + s, ground.height(...line.at(s))]);
  along += line.l;
 }
 return d => heights.find(([s]) => s >= d)[1];
}

test('the paths above the A5 portal follow the survey', () => {
 const at = profile(464078814);
 // swissALTI3D, metres above the local origin, up to the steps.
 for (const [d, survey] of [
  [80.5, 9.1],
  [88.3, 9.6],
  [97.9, 10.1],
  [105.5, 10.3],
  [109.4, 10.3],
  [113.2, 10.3]
 ])
  assert.ok(Math.abs(at(d) - survey) < 0.2, `${at(d)} at ${d} m`);
 // It dropped at 45% beside the steps.
 for (let d = 76; d < 124; d++) assert.ok(Math.abs(at(d + 2) - at(d)) / 2 < 0.12, `slope at ${d} m`);
 // Both dipped up to 2.8 m below the survey on either side of their join.
 assert.ok(at(120) > 10.2 && Math.abs(at(126) - 10.5) < 0.15, `join at ${at(126)}`);
 const on = profile(1125456843);
 for (const [d, survey] of [
  [0, 10.5],
  [6, 10.8],
  [12, 11.2],
  [18.5, 11.6],
  [25.5, 12],
  [32, 12.3],
  [40, 12.7]
 ])
  assert.ok(Math.abs(on(d) - survey) < 0.2, `${on(d)} at ${d} m`);
 for (let d = 0; d < 44; d++) assert.ok(Math.abs(on(d + 2) - on(d)) / 2 < 0.1, `slope at ${d} m`);
 // The ground meets the top of the wall, level with the path.
 for (let z = 1010; z <= 1032; z++) {
  const h = ground.height(-1858.58, z);
  assert.ok(Math.abs(h - 11.65 + (z - 1010) / 20) < 0.1, `crest of ${h} at ${z}`);
 }
});

test('one wall holds the paths above the A5 portal, clear of the road, the tram and the passage', async () => {
 const {serrieresWall, serrieresFloor} = await server.ssrLoadModule('/src/roads/serrieresTunnel.ts');
 const faces = [];
 serrieresWall(ground, (...corners) => faces.push(corners.slice(0, 4)));
 const normal = ([a, b, c]) => {
  const e = b.map((v, i) => v - a[i]),
   f = c.map((v, i) => v - a[i]);
  return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
 };
 const wall = faces.filter(f => Math.abs(normal(f)[1]) < 1e-6),
  triangles = faces.flatMap(([a, b, c, d]) => [
   [a, b, c],
   [a, c, d]
  ]);
 // Contact shading only sees the front: grass and coping up, wall outwards.
 for (const f of faces) {
  const [x, y, z] = normal(f);
  assert.ok(wall.includes(f) ? x > 2 || Math.abs(z) > 5 : y > 0, `${x},${y},${z}`);
 }
 // No ground shows through the grass, nor a gap below it.
 const [from, to] = way(464078814).slice(-2),
  line = frame(from, to);
 for (let s = 5; s < 17; s += 0.5)
  for (const w of [2.2, 3, 4, 5]) {
   const [x, z] = line.at(s, w),
    top = hits(triangles, [x, 30, z], [x, 0, z])[0]?.[1][1];
   assert.ok(top > ground.height(x, z) - 0.09, `ground through at ${s}, ${w}`);
  }
 // The path itself stays bare.
 for (let s = 0; s < line.l; s += 0.5)
  for (const w of [-0.9, 0, 0.9]) {
   const [x, z] = line.at(s, w);
   assert.equal(hits(triangles, [x, 30, z], [x, 0, z]).length, 0, `path covered at ${s}`);
  }
 // Carriageways and tracks in the open. The covered ones lie inside a lining.
 const open = [
  ...g.roads.filter(r => /motorway|trunk|primary/.test(r.kind) && !r.tunnel).map(r => [r.points, 4]),
  ...g.railFeatures.filter(r => !r.tunnel).map(r => [r.points, 2])
 ];
 for (const [, p, q] of wall)
  for (let k = 0; k <= 10; k++) {
   const [x, y, z] = p.map((v, i) => v + ((q[i] - v) * k) / 10);
   assert.equal(serrieresFloor(x, y, z), undefined);
   // The passage has a second skin 2.72 m from its axis, up to 7.6 m.
   assert.ok(Math.abs(pass.martenetRun.local(x, z)[1]) > 2.72 || y > 7.6, `wall in the passage at ${x},${y},${z}`);
   // Its foot stands in the bank, or on the lintels of the two openings.
   assert.ok(y < ground.height(x, z) || (x < -1858.5 && Math.abs(y - 7.1) < 0.01), `open foot at ${x},${z}`);
   if (x > -1858.5)
    for (const [points, clear] of open)
     for (let i = 1; i < points.length; i++) {
      const [[a, b], [c, d]] = [points[i - 1], points[i]],
       t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
      assert.ok(Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) > clear, `wall at ${x},${z}`);
     }
  }
});

test('the lining and its second skin face the walker', () => {
 for (const [a, b, c] of lining) {
  const e = b.map((v, i) => v - a[i]),
   f = c.map((v, i) => v - a[i]),
   n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
   m = a.map((v, i) => (v + b[i] + c[i]) / 3);
  const s = (m[0] - west[0]) * 0.98389 + (m[2] - west[1]) * 0.17885,
   // The returns at the ends face along the passage.
   eye = pose(run.at(s < 2 ? s + 1 : s > run.l - 2 ? s - 1 : s), 5.3);
  assert.ok(n.reduce((t, v, i) => t + v * (eye[i] - m[i]), 0) > 0);
 }
 // Up to 1.55 m from the lens is cut away: something still closes the view.
 for (let s = 2; s < run.l - 2; s += 2)
  for (const [w, y] of [
   [1.1, 5.6],
   [-1.1, 5.6],
   [0, 6.1]
  ]) {
   const eye = pose(run.at(s, w), y),
    out = w ? pose(run.at(s, w * 5), y) : pose(run.at(s, 0), 12);
   const far = hits(lining, eye, out).filter(([, p]) => Math.hypot(...p.map((v, i) => v - eye[i])) > 1.45);
   assert.ok(far.length > 0, `see-through at ${s}, ${w}`);
  }
});

test('a hand-moved camera stays inside whatever its step, and leaves by the mouths', () => {
 const put = ([x, y, z]) => {
  const p = {x, y, z};
  ground.constrain(p, true);
  ground.constrain(p, false);
  return p;
 };
 const local = p => {
  const x = p.x - west[0],
   z = p.z - west[1];
  return [x * 0.98389 + z * 0.17885, z * 0.98389 - x * 0.17885];
 };
 for (const s of [1.2, 4, 12, 22, 33, 44.8])
  for (const step of [0.05, 0.4, 2, 6, 18])
   for (let a = 0; a < 360; a += 15) {
    const p = put(pose(run.at(s), 5.65));
    // The very first move after a placement, then twenty more.
    for (let i = 0; i < 20; i++) {
     p.x += step * Math.cos((a * Math.PI) / 180);
     p.z += step * Math.sin((a * Math.PI) / 180);
     ground.constrain(p, false);
     const [u, w] = local(p);
     if (u < 0.8 || u > run.l - 0.3) break;
     assert.ok(Math.abs(w) < 1.11 && p.y < 6.11, `from ${s} by ${step} at ${a}: ${u}, ${w}, ${p.y}`);
    }
   }
 // In from the open ground at each end, and at the junction.
 for (const [from, to] of [
  [run.at(-9), run.at(8)],
  [run.at(-9, 1), run.at(8)],
  [[-1822, 1055], cut.at(4)],
  [[-1833.9, 1044], cut.at(6.9)]
 ])
  for (const n of [400, 60, 4]) {
   const p = put(pose(from, 5.8));
   let y = p.y;
   for (let i = 0; i < n; i++) {
    p.x += (to[0] - from[0]) / n;
    p.z += (to[1] - from[1]) / n;
    ground.constrain(p, false);
    if (n > 50) assert.ok(Math.abs(p.y - y) < 0.35, `jump of ${p.y - y} at ${p.x},${p.z}`);
    y = p.y;
   }
   assert.ok(Math.hypot(p.x - to[0], p.z - to[1]) < 0.4, `${from} stopped at ${p.x},${p.z}`);
   assert.ok(p.y < 6.6);
  }
 // The portal is solid beside its opening, and a park walker stays above.
 const p = put(pose(run.at(-3, 2.2), 5.8));
 for (let i = 0; i < 40; i++) {
  p.x += 0.1;
  ground.constrain(p, false);
  assert.ok(Math.abs(local(p)[1]) < 1.7 || local(p)[0] < 0.4, 'inside the concrete');
 }
 const above = put(pose(run.at(20, -9), 11));
 for (let i = 0; i < 80; i++) {
  above.z += 0.2;
  ground.constrain(above, false);
  assert.ok(above.y > 9, String(above.y));
 }
});

test('a camera in the open cut keeps clear of the walls its near plane would open', () => {
 for (const t of [0.8, 2.5, 4.5])
  for (const side of [-1, 1]) {
   const [x, z] = cut.at(t),
    p = {x, y: 5.65, z},
    [sx, sz] = cut.at(t, side * 6);
   ground.constrain(p, true);
   for (let i = 0; i < 40; i++) {
    p.x += (sx - x) / 40;
    p.z += (sz - z) / 40;
    ground.constrain(p, false);
   }
   const [mx, mz] = cut.at(t);
   assert.ok(Math.hypot(p.x - mx, p.z - mz) < 0.8, `${t} ${side}: ${p.x},${p.z}`);
  }
});

test('the ceiling holds a camera that rises, and the concrete one that comes from beside', () => {
 for (const s of [2, 12, 30, 43])
  for (const [ds, dy] of [
   [0, 0.3],
   [0, 9],
   [0.5, 3]
  ]) {
   const [px, pz] = run.at(s),
    p = {x: px, y: 5.65, z: pz};
   ground.constrain(p, true);
   for (let i = 0; i < 3; i++) {
    const [x, z] = run.at(s + ds * (i + 1));
    ground.constrain(Object.assign(p, {x, z, y: p.y + dy}), false);
    if (run.l - s < ds * (i + 1)) break;
    assert.ok(p.y < 6.31 && p.y > 5.5, `rose from ${s} by ${dy} to ${p.y}`);
   }
  } // From the low bank beside each portal, in steps of any length.
 for (const s of [1.5, 3, 44.5])
  for (const side of [-1, 1])
   for (const step of [0.1, 0.6, 3]) {
    const [x, z] = run.at(s, side * 5),
     p = {x, y: 5.8, z};
    ground.constrain(p, true);
    for (let w = 5; w > 0; w -= step) {
     const [a, b] = run.at(s, side * step),
      [c, d] = run.at(s, 0);
     p.x += c - a;
     p.z += d - b;
     p.y = Math.min(p.y, 6.5);
     ground.constrain(p, false);
     assert.ok(pass.martenetFloor(p.x, p.y, p.z) === undefined, `through the side at ${s}, ${side} by ${step}`);
    }
   }
});

test('a camera that comes in just under the lintel is eased down, never dropped', () => {
 for (const [from, to] of [
  [run.at(-3), run.at(6)],
  [cut.at(4), run.at(run.l - 6)]
 ]) {
  const p = {x: from[0], y: 6.6, z: from[1]},
   n = 180;
  ground.constrain(p, true);
  let y = p.y;
  for (let i = 0; i < n; i++) {
   p.x += (to[0] - from[0]) / n;
   p.z += (to[1] - from[1]) / n;
   ground.constrain(p, false);
   assert.ok(Math.abs(p.y - y) < 0.1, `dropped by ${y - p.y} at ${p.x},${p.z}`);
   y = p.y;
  }
  // The straight line cuts the bend, so the wall moves it a little aside.
  const aside = Math.hypot(p.x - to[0], p.z - to[1]);
  assert.ok(aside < 1 && y < 6.11, `ends at ${y}, ${aside} aside`);
 }
});

// Ten metres out from each mouth, straight and from both sides, and the way in.
const ways = [0, 15, -15, 25, -25, 45, -45].flatMap(deg => {
 const a = (deg * Math.PI) / 180,
  [c, s] = [10 * Math.cos(a), 10 * Math.sin(a)];
 return [-1, 0, 1].flatMap(aim => [
  [`west ${deg} to ${aim}`, run.at(-c, s), run.at(2.5, aim)],
  [`east ${deg} to ${aim}`, cut.at(cut.l + c, s), cut.at(1, aim * 0.7)]
 ]);
});
const inPassage = p => {
 const s = (p.x - west[0]) * 0.98389 + (p.z - west[1]) * 0.17885;
 return s > 2 && s < run.l - 2 && p.y < 6.7 && pass.martenetFloor(p.x, p.y, p.z) !== undefined;
};

test('a walker gets in from every side, over the banks too, without a drop', () => {
 for (const [name, from, to] of ways)
  for (const step of [0.05, 0.4, 1.7]) {
   const p = {x: from[0], y: ground.height(...from) + 1.8, z: from[1]},
    far = Math.hypot(to[0] - from[0], to[1] - from[1]);
   ground.constrain(p, true);
   let y = p.y,
    reached = false;
   for (let i = 0; i < 30 / step && !reached; i++) {
    p.x += (step * (to[0] - from[0])) / far;
    p.z += (step * (to[1] - from[1])) / far;
    ground.constrain(p, false);
    // Between moves the orbit controls put the camera back, within rounding.
    p.y += 1e-12;
    ground.constrain(p, false, true);
    if (step < 0.1) assert.ok(Math.abs(p.y - y) < 0.45, `${name}: ${p.y - y} at ${p.x},${p.z}`);
    y = p.y;
    reached = inPassage(p);
   }
   assert.ok(reached, `${name} by ${step} ends at ${p.x},${p.y},${p.z}`);
  }
});

test('a camera from the sky passes over and is never pulled down to the mouths', () => {
 for (const [name, from, to] of ways)
  for (const y of [9.5, 11, 14])
   for (const step of [0.1, 1.7]) {
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]),
     p = {x: from[0], y: 40, z: from[1]};
    ground.constrain(p, true);
    // Down from the sky by hand, then level over the mouth.
    while (p.y > y) ground.constrain(Object.assign(p, {y: Math.max(y, p.y - 1)}), false);
    for (let i = 0; i < 18 / step; i++) {
     p.x += (step * (to[0] - from[0])) / far;
     p.z += (step * (to[1] - from[1])) / far;
     ground.constrain(p, false);
     assert.ok(p.y >= y - 0.01, `${name} from ${y} pulled to ${p.y}`);
    }
   }
});

test('a long step sideways does not pass the walls of the open cut', () => {
 for (const t of [1, 2.5, 4])
  for (const y of [5.7, 6.1])
   for (const step of [3, 8, 14, 20])
    for (let deg = 0; deg < 360; deg += 10) {
     const along = step * Math.cos((deg * Math.PI) / 180),
      aside = step * Math.sin((deg * Math.PI) / 180),
      // Where the step meets the side wall, if it does before either end.
      meets = t + along * Math.min(1, 1.6 / Math.abs(aside));
     if (Math.abs(aside) < 1.6 || meets < 0.3 || meets > 4.7) continue;
     const [x, z] = cut.at(t),
      p = {x, y, z};
     ground.constrain(p, true);
     ground.constrain(p, false);
     const [a, b] = cut.at(t + along, aside);
     ground.constrain(Object.assign(p, {x: a, z: b}), false);
     // It may slide along the wall and out by the mouth, never through it.
     const [ex, ez] = cut.at(0),
      [ux, uz] = cut.at(1, 0),
      o = (p.z - ez) * (ux - ex) - (p.x - ex) * (uz - ez);
     assert.ok(
      Math.abs(o) < 1.7 || pass.martenetFloor(p.x, p.y, p.z),
      `${t} by ${step} at ${deg}: ${o} aside at ${p.y}`
     );
    }
});

test('something in the colour of the lining closes the gap behind each portal', () => {
 // From near a wall just inside, looking out past the end of the lining.
 for (const [s, d] of [
  [2.6, -1],
  [run.l - 2, 1]
 ])
  for (const side of [-1, 1])
   for (const w of [1.8, 2.1, 2.5]) {
    const eye = pose(run.at(s, side * 1.1), 5.65),
     end = d < 0 ? 0.8 : run.l,
     to = pose(run.at(end, side * w), 5.7);
    const first = hits(lining, eye, to).filter(([, p]) => Math.hypot(...p.map((v, i) => v - eye[i])) > 1.2);
    assert.ok(first.length > 0, `portal seen from ${s}, ${side} at ${w}`);
   }
});
