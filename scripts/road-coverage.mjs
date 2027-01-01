// node scripts/road-coverage.mjs [local-output.csv [way-id ...]]
// Count unique OSM ways, not street names. Sheet membership and custom
// reservations come from the plan. Ribbon lengths come from emitted strips.
import {readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'vite';
import {Ray, Raycaster, Vector3} from 'three';
import assert from 'node:assert/strict';

const read = name => readFileSync(new URL('../public/data/' + name, import.meta.url));
const json = name => JSON.parse(read(name + '.json'));
const g = json('geography');
for (const {id, rim, points} of g.roads)
 if (rim) {
  assert.ok(
   rim.length > 0 && rim.length <= points.length && rim.every(Number.isFinite),
   `Invalid surveyed profile for ${id}`
  );
 }
const sheets = new Map(),
 lengths = new Map(),
 spans = new Map();
const profiles = new Map();

// Screen the terrain supporting each mapped road. These are review leads:
// elevated decks, switchbacks and bespoke paving can depart from the grid.
function profile(points, ground) {
 let grade = 0,
  bank = 0,
  bad = 0,
  outside = 0,
  worst = 0,
  x,
  z;
 const {minX, minZ, width, depth} = g.terrain;
 const off = (x, z) => Math.min(x - minX, minX + width - x, z - minZ, minZ + depth - z) < 2;
 for (let i = 1; i < points.length; i++) {
  const [a, b] = points[i - 1],
   dx = points[i][0] - a,
   dz = points[i][1] - b;
  const length = Math.hypot(dx, dz);
  if (length < 0.05) continue;
  const n = Math.ceil(length / 2),
   step = length / n,
   u = (2 * dz) / length,
   v = (-2 * dx) / length;
  let previous = ground.height(a, b);
  for (let j = 1; j <= n; j++) {
   const cx = a + (j * dx) / n,
    cz = b + (j * dz) / n,
    h = ground.height(cx, cz);
   if (off(cx, cz) || off(cx - dx / n, cz - dz / n)) {
    previous = h;
    outside += step;
    continue;
   }
   const rise = Math.abs(h - previous) / step;
   const tilt = Math.abs(ground.height(cx + u, cz + v) - ground.height(cx - u, cz - v)) / 4;
   previous = h;
   grade = Math.max(grade, rise);
   bank = Math.max(bank, tilt);
   if (rise > 0.22 || tilt > 0.15) bad += step;
   if (Math.max(rise, tilt) > worst) {
    worst = Math.max(rise, tilt);
    x = cx;
    z = cz;
   }
  }
 }
 return {
  grade_pct: (100 * grade).toFixed(1),
  crossfall_pct: (100 * bank).toFixed(1),
  review_m: bad.toFixed(1),
  off_grid_m: outside.toFixed(1),
  peak_x: x?.toFixed(1),
  peak_z: z?.toFixed(1)
 };
}
function interval(id, start, end) {
 if (!spans.has(id)) spans.set(id, []);
 spans.get(id).push([start, end]);
}

// Clip the centreline to the actual paint bounds. A street can have a
// sheet in one district and several disjoint strips outside its edges.
function sheetIntervals(id, points, {minX, minZ, width, depth}) {
 let distance = 0;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   dx = points[i][0] - x,
   dz = points[i][1] - z;
  const len = Math.hypot(dx, dz);
  let lo = 0,
   hi = 1;
  for (const [offset, delta, size] of [
   [minX - x, dx, width],
   [minZ - z, dz, depth]
  ]) {
   if (!delta) {
    if (offset > 0 || offset + size < 0) hi = 0;
    continue;
   }
   const a = offset / delta,
    b = (offset + size) / delta;
   lo = Math.max(lo, Math.min(a, b));
   hi = Math.min(hi, Math.max(a, b));
  }
  if (hi > lo) interval(id, distance + lo * len, distance + hi * len);
  distance += len;
 }
}
function uncovered(id, length) {
 let end = 0,
  gap = 0;
 for (const [a, b] of (spans.get(id) ?? []).sort((a, b) => a[0] - b[0])) {
  gap += Math.max(0, a - end);
  end = Math.max(end, b);
 }
 return gap + Math.max(0, length - end);
}
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
try {
 const load = name => server.ssrLoadModule('/src/' + name + '.ts');
 const {loadDistricts, sampleHeight} = await load('data/geography');
 const {gradePlaces} = await load('places/index');
 const {westStreets} = await load('places/west');
 const {vineyardPaths} = await load('places/vines');
 const {centralStreets, terreaux, ecluse, pavingPlan} = await load('roads/streets');
 const {godetSurface} = await load('places/godet-place');
 const {createRoads} = await load('ground/terrain');
 // Follow main.ts up to createRoads. Only custom surface registrations
 // matter here. No GPU, decoded images or actual canvas pixels are needed.
 await loadDistricts(g, json);
 g.coreTerrain = json('terrain-core').terrain;
 g.hill = json('hill');
 const heights = read('hill-heights.bin');
 g.hill.heights = Array.from(
  new Uint16Array(heights.buffer, heights.byteOffset, heights.length / 2),
  y => 429 + y / 1000
 );
 g.surfaceAreaIds = new Set([...json('historic-surfaces').polygons.map(p => p.id), ...g.hill.replaced]);
 const ids = new Map(g.roads.map(r => [r.points, r.id]));
 for (const plan of gradePlaces(g))
  for (const {points} of plan.streets) {
   sheetIntervals(ids.get(points), points, plan.bounds);
   if (!sheets.has(points)) sheets.set(points, []);
   sheets.get(points).push(plan.name);
  }
 globalThis.Path2D = class {};
 globalThis.document = {createElement: () => ({getContext: () => new Proxy({}, {get: () => () => {}})})};
 westStreets(g);
 vineyardPaths(g, json('vegetation').vineyards, {height: () => 0});
 for (const id of [1349177644, 45068587, 45068588, 31131505, 1149417967, 1149417970]) g.surfaceAreaIds.add(id);
 centralStreets(g);
 terreaux(g);
 ecluse(g);
 godetSurface(g);
 const {CameraGround} = await load('ground/cameraGround');
 const {groundCuts, gradedGround} = await load('ground/groundCuts');
 const {roadCuts, cutPositions, railCut, cutting, eastCut} = await load('roads/rail');
 const refined = new CameraGround();
 // Register the same surfaces, in the same order, as the viewer.
 function register(t, core) {
  const xyz = new Float32Array(t.heights.length * 3);
  t.heights.forEach((h, i) => {
   const x = Math.fround(((i % t.columns) * t.width) / (t.columns - 1) - t.width / 2) + t.minX + t.width / 2;
   const z = Math.fround((Math.floor(i / t.columns) * t.depth) / (t.rows - 1) - t.depth / 2) + t.minZ + t.depth / 2;
   xyz[3 * i + 1] = core ? sampleHeight(g, x, z, true) : t.waterMask?.[i] ? Math.min(h - 429, -0.7) : h - 429;
  });
  refined.add(t, xyz);
 }
 for (const t of g.districts) register(t, true);
 register(g.terrain, false);
 for (const cut of groundCuts(g)) refined.add(cut, cutPositions(cut, refined));
 for (const area of [cutting, eastCut]) register(railCut(g, gradedGround(g, refined), area), false);
 register(g.coreTerrain, true);
 // The finer ground beside the walls of the centre.
 const {insertAreas} = await load('ground/centreInserts');
 for (const area of insertAreas())
  refined.addShape(area, (x, z) => (area.has(x, z) ? sampleHeight(g, x, z, true) : undefined));
 const ground = {
  height: (x, z) =>
   g.hill && x >= g.hill.minX && x <= g.hill.minX + g.hill.width && z >= g.hill.minZ && z <= g.hill.minZ + g.hill.depth
    ? sampleHeight(g, x, z, true)
    : refined.height(x, z)
 };
 if (process.argv[2]) for (const {id, points} of g.roads) profiles.set(id, profile(points, ground));
 const roads = createRoads(pavingPlan(g), ground, (id, kind, d, start) => {
  interval(id, start, start + d);
  if (!lengths.has(id)) lengths.set(id, {network: 0, legacy: 0});
  lengths.get(id)[kind] += d;
 });
 // A tunnel tag alone used to pass the audit even when no road was drawn.
 // Check the emitted surface, clear opening and supporting slab separately.
 const bridges = roads.getObjectByName('Railway bridges and portals');
 // Keep a clear sightline from both directions, including the outer lanes.
 const tunnel = roads.getObjectByName('Tunnel de Prébarreau');
 const {boreLength, boreLevel, east, south, prebarreau} = await load('roads/rail');
 for (const [x, z, , sign] of prebarreau) {
  const slope = (boreLevel(boreLength) - boreLevel(0)) / boreLength;
  const direction = new Vector3(east, slope, south).normalize().multiplyScalar(sign);
  for (const u of [-3.5, 0, 3.5]) {
   const start = new Vector3(x - south * u, boreLevel(sign > 0 ? 0 : boreLength) + 2, z + east * u);
   const ray = new Raycaster(start, direction, 0, boreLength + 1);
   assert.equal(ray.intersectObjects([tunnel, bridges], false).length, 0, 'Prébarreau sightline');
   assert.equal(refined.arc(start, start.clone().addScaledVector(direction, boreLength)), 0, 'Fly through Prébarreau');
   for (let d = 1; d < boreLength; d += 4) {
    const eye = start.clone().addScaledVector(direction, d);
    assert.equal(refined.constrain(eye, false), 0, 'Camera stays in Prébarreau');
    const floor = new Raycaster(eye, new Vector3(0, -1, 0)).intersectObject(tunnel, false)[0];
    assert.ok(Math.abs(floor?.distance - 2) < 0.01, 'Continuous Prébarreau roadway');
   }
  }
 }
 // Nid-du-Crô: nothing drawn with the roads may stand in the bore, the
 // retaining faces of the roundabout above it included. Lane edges and
 // centre, from one trench to the other, at three heights above the floor.
 const nid = roads.getObjectByName('Nid-du-Crô · Falaises');
 assert.ok(nid, 'Nid-du-Crô underpass below the Falaises roundabout');
 for (const [south, north] of [
  [2111.6, 2122.2],
  [2114.6, 2125.5],
  [2117.6, 2128.6]
 ])
  for (const h of [0.6, 2.5, 4.2]) {
   const ends = [new Vector3(south, 2.72 + h, -960), new Vector3(north, 2.96 + h, -1004)];
   for (const [from, to] of [ends, [...ends].reverse()]) {
    const ray = new Raycaster(from, to.clone().sub(from).normalize(), 0, from.distanceTo(to));
    const blocked = ray.intersectObject(roads, true).map(hit => hit.object.name);
    assert.deepEqual(blocked, [], 'Nid-du-Crô sightline');
   }
   if (h < 2.5) continue;
   assert.equal(refined.arc(ends[0], ends[1]), 0, 'Fly through Nid-du-Crô');
   for (let t = 0.3; t < 0.75; t += 0.05) {
    const eye = ends[0].clone().lerp(ends[1], t);
    assert.equal(refined.constrain(eye, false), 0, 'Camera stays in Nid-du-Crô');
    assert.ok(new Raycaster(eye, new Vector3(0, -1, 0), 0, h + 0.5).intersectObject(nid, false)[0], 'Nid-du-Crô floor');
   }
  }
 const {westBridges} = await load('roads/westBridges');
 const decks = westBridges(g, ground);
 // Both branches must reach the top of the Tivoli abutment. The
 // district floor at Battieux is about six metres below the deck.
 for (const [x, z, h] of [
  [-1951.65, 859.05, 27.5],
  [-1955.88, 851.13, 28.4],
  [-1957.53, 864.35, 27.5]
 ]) {
  const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0));
  assert.ok(Math.abs(ray.intersectObject(roads, false)[0]?.point.y - h) < 0.15, `Tivoli approach at ${x}`);
 }
 // Chemin Gabriel: the service bend and the forest track used to
 // disappear into the bank. Check the drop and both shoulders as well.
 for (const [x, z, expected] of [
  [-2748.36, 1.5, 158.47],
  [-2724.84, 0.15, 155.5],
  [-2725.04, -1.34, 155.5],
  [-2724.64, 1.64, 155.5],
  [-2614.78, -38.67, 163.03],
  [-2615.46, -36.54, 162.95]
 ]) {
  const ray = new Raycaster(new Vector3(x, 170, z), new Vector3(0, -1, 0));
  const y = ray.intersectObject(roads, false)[0]?.point.y;
  const clearance = y - ground.height(x, z);
  assert.ok(Math.abs(y - expected) < 0.2 && clearance > 0 && clearance < 0.3, `Gabriel bank at ${x}, ${z}`);
 }
 // Chemin des Grands-Pins: the bank used to cover the footways between the
 // two flights. Check the middle and both sides of the 1.6 m paving.
 for (const id of [31741504, 993401085]) {
  const [[a, b], [c, d]] = g.roads.find(r => r.id === id).points;
  const length = Math.hypot(c - a, d - b);
  for (let t = 0.03; t < 1; t += 0.03)
   for (const s of [-0.7, 0, 0.7]) {
    const x = a + t * (c - a) - (s * (d - b)) / length,
     z = b + t * (d - b) + (s * (c - a)) / length;
    const ray = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0));
    const clearance = ray.intersectObject(roads, false)[0]?.point.y - ground.height(x, z);
    assert.ok(clearance > 0 && clearance < 0.35, `Grands-Pins footway at ${x}, ${z}: ${clearance}`);
   }
 }
 // Chemin des Mulets crosses the railway and then passes under a road.
 // A top-only ray would mistake the second deck for a jump in the lane.
 for (const [x, z, y] of [
  [2103, -1403, 31.62],
  [2110, -1403, 30.76]
 ]) {
  const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0));
  const hits = ray.intersectObject(roads, false);
  assert.ok(hits.some(h => Math.abs(h.point.y - y) < 0.2) && ground.height(x, z) < y, `Lower lane at ${x}`);
  if (x === 2110)
   assert.ok(
    hits.some(h => Math.abs(h.point.y - 39.5) < 0.2),
    'Upper road above Mulets'
   );
 }
 // The coarse grid once lifted these stretches 2 to 4.5 m over the survey
 // (swissALTI3D centre heights above the local origin).
 for (const [x, z, h] of [
  [2069.9, -1407.1, 34.2],
  [2055.1, -1402.1, 35.3],
  [2032.5, -1394, 37.1],
  [-2217.6, 597.6, 74.3],
  [-2180.8, 640.6, 68.3],
  [-2078.8, 718.1, 51.7],
  [-1876.7, 933.9, 14.7]
 ]) {
  const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0));
  const y = ray.intersectObject(roads, false)[0]?.point.y;
  assert.ok(Math.abs(y - h) < 1.5, `Street level near ${x},${z}: ${y}`);
 }
 // Battieux, Papeterie and Troncs meet where the 20 m grid once tilted
 // them by up to 30%. Compare the ground 2.5 m to each side.
 for (const [x, z, nx, nz] of [
  [-2045.5, 755, 0.78, -0.63],
  [-2039.2, 762.8, 0.78, -0.63],
  [-2036.7, 765.9, 0.78, -0.63],
  [-2027.7, 758.2, 0.94, -0.34],
  [-2041.3, 775, 0.54, 0.84]
 ]) {
  const tilt = Math.abs(ground.height(x + 2.5 * nx, z + 2.5 * nz) - ground.height(x - 2.5 * nx, z - 2.5 * nz));
  assert.ok(tilt < 0.5, `Cross slope near ${x},${z}: ${tilt}`);
 }
 // The deck stands on the survey at both lips, over the unchanged cutting.
 const mulets = new Raycaster(new Vector3(1894.45, 100, -1330), new Vector3(0, -1, 0));
 assert.ok(
  Math.abs(mulets.intersectObject(decks, false)[0]?.point.y - 46.41) < 0.2 && ground.height(1894.45, -1330) < 36,
  'Mulets railway crossing'
 );
 // Sample both Parcs lanes, including the section handed to the slab,
 // and the Évole deck through its transition onto the painted sheet.
 for (const id of [462387173, 1291294360, 865754561, 43141411]) {
  const [a, b] = g.roads.find(r => r.id === id).points.slice(-2);
  const evole = id === 43141411;
  const [x, z] = evole ? [-551, 96.76] : b;
  const dx = x - a[0],
   dz = z - a[1],
   length = Math.hypot(dx, dz);
  for (let i = 1; i < 40; i++)
   for (const s of [-2, 0, 2]) {
    const t = i / 40,
     u = a[0] + t * dx - (s * dz) / length,
     v = a[1] + t * dz + (s * dx) / length;
    const ray = new Raycaster(new Vector3(u, 100, v), new Vector3(0, -1, 0));
    const top = ray.intersectObject(decks, false)[0];
    const expected = evole ? 13.325 - 0.608 * t : 70.59;
    assert.ok(top && Math.abs(top.point.y - expected) < 0.2, `Deck ${id} near ${u},${v}`);
   }
 }
 // Just inside the end to avoid testing a floating-point triangle edge.
 for (const [id, x, z, h] of [
  [865754561, -1520.28, 35.84, 70.6],
  [43141411, -551.01, 96.77, 12.72]
 ]) {
  const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0));
  const top = ray.intersectObject(decks, false)[0];
  assert.ok(top && Math.abs(top.point.y - h) < 0.05, `Deck end ${id}`);
 }
 for (const t of [0.01, 0.25, 0.5, 0.75, 0.99]) {
  const ray = new Raycaster(new Vector3(811.36 - 34.71 * t, 102, -1038.85 + 16.15 * t), new Vector3(0, -1, 0));
  const top = ray.intersectObject(decks, false)[0];
  assert.ok(top && Math.abs(top.point.y - (93.775 + 2.62 * t)) < 0.15, 'Matile deck profile');
 }
 // The short Petit-Catéchisme slab must span the cut, not dip into it.
 for (const t of [0.01, 0.25, 0.5, 0.75, 0.99]) {
  const ray = new Raycaster(new Vector3(-94.49 - 5.98 * t, 115, -669.57 - 0.05 * t), new Vector3(0, -1, 0));
  const top = ray.intersectObject(decks, false)[0];
  assert.ok(top && Math.abs(top.point.y - (108.825 + 0.94 * t)) < 0.12, 'Petit-Catéchisme deck profile');
 }
 // Sample the emitted asphalt, including the strips between centre and kerb.
 // Bucket triangles to avoid a full city raycast at each test point.
 if (process.argv[3]) {
  const ids = new Set(process.argv.slice(3).map(Number));
  const junctions = new Map();
  for (const {id, points, rim} of g.roads) {
   if (!ids.has(id) && !lengths.get(id)?.network) continue;
   points.forEach(([x, z], i) => {
    const key = x + ',' + z;
    const height = Math.max(ground.height(x, z), rim?.[i] ?? -Infinity);
    if (!junctions.has(key)) junctions.set(key, []);
    junctions.get(key).push({id, height});
   });
  }
  for (const [key, entries] of junctions) {
   if (entries.length < 2 || !entries.some(e => ids.has(e.id))) continue;
   const heights = entries.map(e => e.height);
   const jump = Math.max(...heights) - Math.min(...heights);
   if (jump > 0.15)
    console.log(
     'Junction',
     key,
     jump.toFixed(2),
     entries.map(e => e.id)
    );
  }
  const {geometry} = roads,
   p = geometry.attributes.position,
   index = geometry.index.array;
  const buckets = new Map(),
   cell = (x, z) => Math.floor(x / 8) + 1024 * Math.floor(z / 8);
  for (let i = 0; i < index.length; i += 3) {
   const k = cell(p.getX(index[i]), p.getZ(index[i]));
   if (!buckets.has(k)) buckets.set(k, []);
   buckets.get(k).push(i);
  }
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
  const a = new Vector3(),
   b = new Vector3(),
   c = new Vector3(),
   hit = new Vector3();
  for (const {id, points} of g.roads.filter(r => ids.has(r.id))) {
   let buried = 0,
    max = 0,
    total = 0,
    missing = 0,
    peak,
    highest = 0,
    raised;
   // Screen the actual uppermost road mesh over a 4 m width. Where
   // roads overlap this may include a different deck or a side street.
   // Skip incomplete rows and report metres, not a count of lateral hits.
   let across = 0,
    review = 0,
    worstBank,
    steep = 0,
    grade = 0,
    worstGrade;
   for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
     dx = points[i][0] - x,
     dz = points[i][1] - z,
     len = Math.hypot(dx, dz);
    let left, previous;
    for (let d = 0.25; d < len; d += 0.5)
     for (let s = -2; s <= 2; s += 0.5) {
      const u = x + (dx * d - dz * s) / len,
       v = z + (dz * d + dx * s) / len,
       h = ground.height(u, v),
       k = cell(u, v);
      ray.origin.set(u, h + 40, v);
      let y = -Infinity;
      for (let row = -1; row <= 1; row++)
       for (let col = -1; col <= 1; col++)
        for (const j of buckets.get(k + row * 1024 + col) ?? []) {
         a.fromBufferAttribute(p, index[j]);
         b.fromBufferAttribute(p, index[j + 1]);
         c.fromBufferAttribute(p, index[j + 2]);
         if (ray.intersectTriangle(a, b, c, false, hit)) y = Math.max(y, hit.y);
        }
      // The last Parcs segment is deliberately drawn by the shared deck.
      if (id === 865754561 && i === points.length - 1) {
       const deck = new Raycaster(ray.origin, ray.direction).intersectObject(decks, false)[0];
       if (deck) y = Math.max(y, deck.point.y);
      }
      // At Belleroche the upper ledge narrows to 3.1 m.
      const half = id === 386334774 || (id === 86127843 && i === points.length - 1) ? 1.5 : 2;
      if (Math.abs(s) > half) continue;
      if (s === -half) left = y;
      if (s === 0) {
       if (Number.isFinite(y) && Number.isFinite(previous)) {
        const slope = Math.abs(y - previous) / 0.5;
        if (slope > 0.22) steep += 0.5;
        if (slope > grade) {
         grade = slope;
         worstGrade = [u, v].map(Math.round);
        }
       }
       previous = y;
      }
      if (!Number.isFinite(y)) {
       missing++;
       continue;
      }
      if (s === half && Number.isFinite(left)) {
       const bank = Math.abs(y - left) / (2 * half);
       if (bank > 0.15) review += Math.min(0.5, len - d + 0.25);
       if (bank > across) {
        across = bank;
        worstBank = [u, v].map(Math.round);
       }
      }
      total++;
      if (!s && y - h > highest) {
       highest = y - h;
       raised = [u, v].map(Math.round);
      }
      if (y < h) buried++;
      if (h - y > max) {
       max = h - y;
       peak = [u, v].map(Math.round);
      }
     }
   }
   console.log('Surface', id, buried, total, missing, max.toFixed(2), peak);
   if (review) console.log('Crossfall', id, review.toFixed(1), (100 * across).toFixed(1), worstBank);
   if (steep) console.log('Grade', id, steep.toFixed(1), (100 * grade).toFixed(1), worstGrade);
   if (highest > 1) console.log('Raised', id, highest.toFixed(2), raised);
  }
 }
 // Restrict the offline ray tests to triangles near the sampled passages.
 // Only the audit's transient meshes are used from here on.
 for (const {geometry} of [roads, bridges]) {
  const p = geometry.attributes.position,
   index = geometry.index.array,
   near = [];
  for (let i = 0; i < index.length; i += 3) {
   const x = p.getX(index[i]),
    z = p.getZ(index[i]);
   if (
    (x > -60 && x < 410 && z > -700 && z < -380) ||
    roadCuts.some(c => x > c.minX - 20 && x < c.minX + c.width + 20 && z > c.minZ - 20 && z < c.minZ + c.depth + 20)
   )
    near.push(index[i], index[i + 1], index[i + 2]);
  }
  geometry.setIndex(near);
 }
 // Chemin de la Caille must stay above the roof, not drape into the cut.
 for (const x of [-1411, -1406.62, -1402]) {
  const z = 440.31 - 0.505 * (x + 1406.62);
  const ray = new Raycaster(new Vector3(x, 49, z), new Vector3(0, -1, 0), 0, 2);
  const upper = ray.intersectObject(roads, false)[0],
   roof = ray.intersectObject(bridges, false)[0];
  assert.ok(
   upper && roof && upper.point.y > roof.point.y && upper.point.y - roof.point.y < 0.35,
   `Missing upper road at ${x},${z}`
  );
 }
 for (const t of [0.03, 0.5, 0.97]) {
  const ray = new Raycaster(new Vector3(1079.83 + 39.65 * t, 55, -925.55 - 20.02 * t), new Vector3(0, -1, 0));
  const link = ray.intersectObject(bridges, false)[0];
  assert.ok(link && Math.abs(link.point.y - (48.2 - 2.4 * t)) < 0.01, 'Missing Millénaire walking surface');
 }
 for (const [id, width, clearance] of [
  [684786144, 3.3, 4],
  [1149092677, 0.85, 2.35],
  [1149633901, 0.85, 2.35],
  [40033754, 0.85, 2.35],
  [1149633896, 0.7, 2.35],
  [32275865, 3.3, 4],
  [1169604174, 0.85, 2.35],
  [1169604176, 0.85, 2.35],
  [36136022, 2.45, 3.45],
  [29247445, 2.45, 3.5],
  [1150961601, 2.9, 8],
  [60690652, 2.45, 4]
 ]) {
  const {points} = g.roads.find(r => r.id === id);
  assert.ok(uncovered(id, location(points).m) < 0.05, `Missing passage ${id}`);
  let covered = 0;
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    dx = points[i][0] - x,
    dz = points[i][1] - z,
    len = Math.hypot(dx, dz);
   for (let d = 0.5; d < len; d++)
    for (const s of [-width, 0, width]) {
     const u = x + (dx * d - dz * s) / len,
      v = z + (dz * d + dx * s) / len,
      h = ground.height(u, v);
     const ray = new Raycaster(new Vector3(u, h + 0.4, v), new Vector3(0, -1, 0), 0, 0.4);
     const floor = ray.intersectObject(roads, false)[0];
     assert.ok(floor, `Missing floor at ${u},${v}`);
     ray.set(floor.point, new Vector3(0, 1, 0));
     ray.far = 20;
     const hit = ray.intersectObject(bridges, false)[0];
     if (hit) {
      assert.ok(hit.distance >= clearance, `Low deck at ${u},${v}: ${hit.distance}`);
      if (!s) covered++;
     }
    }
  }
  const minimum = id === 1150961601 ? 4 : id === 60690652 ? 8 : 10;
  assert.ok(covered >= minimum, `Missing deck above ${id}`);
 }
} finally {
 delete globalThis.document;
 delete globalThis.Path2D;
 await server.close();
}

// Pilot sheets already in the release before #46, in addition to Bellevaux.
const pilot = new Set([
 27654157, 36136023, 40705398, 866038021, 30571428, 30573024, 44680235, 157637743, 35536365, 149115307, 1067619084,
 39350388
]);
// Dedicated bridge geometry in westBridges, vauseyon and serrieresWater.
const decks = new Set([
 233136626, 30571427, 462387173, 1291294360, 24515324, 35431629, 40704995, 1150178131, 43141410, 43141411, 32479118,
 32479120, 32904659, 561253701, 43806808, 389763314, 43967774, 43967776, 43805006, 1130942662, 1485128221, 1150178133,
 235892147, 967635173
]);
const {minX, minZ, width, depth} = g.terrain;
function location(points) {
 const dist = [0];
 for (let i = 1; i < points.length; i++)
  dist.push(dist[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
 const m = dist.at(-1);
 const j = Math.max(
  1,
  dist.findIndex(d => d >= m / 2)
 );
 const t = (m / 2 - dist[j - 1]) / (dist[j] - dist[j - 1] || 1);
 const [x, z] = points[j - 1].map((a, k) => a + t * (points[j][k] - a));
 return {sector: x < -1000 ? 'West' : x > 1000 ? 'East' : z < -700 ? 'North' : 'Centre', m, x, z};
}
const rows = g.roads.map(({id, name, kind, bridge, tunnel, points}) => {
 const {sector, m, x, z} = location(points);
 const {network = 0, legacy = 0} = lengths.get(id) ?? {};
 const plans = sheets.get(points) ?? [];
 const street = /^(primary|secondary|tertiary|residential|living_street|unclassified)$/.test(kind);
 const group = street ? 'Street' : /^(service|motorway|.*_link)$/.test(kind) ? 'Other motor' : 'Other';
 const newSheet = plans.some(plan => plan !== 'Bellevaux' && !pilot.has(id));
 const outside =
  points.every(([x]) => x < minX) ||
  points.every(([x]) => x > minX + width) ||
  points.every(([, z]) => z < minZ) ||
  points.every(([, z]) => z > minZ + depth);
 const treatment = decks.has(id)
  ? 'Deck'
  : newSheet
    ? 'New sheet'
    : network
      ? 'New ribbon'
      : plans.length
        ? 'Pilot sheet'
        : g.surfaceAreaIds.has(id) || id === 31976953 || id === 1311531851 || id === 1343526357
          ? 'Custom'
          : tunnel && tunnel !== 'no'
            ? 'Tunnel'
            : bridge && bridge !== 'no'
              ? outside
               ? 'Off-grid bridge'
               : 'Bridge'
              : legacy
                ? 'Legacy'
                : 'Untracked';
 return {
  id,
  name,
  kind,
  group,
  sector,
  treatment,
  plans: plans.join('|'),
  bridge,
  tunnel,
  metres: m.toFixed(1),
  network_m: network.toFixed(1),
  legacy_m: legacy.toFixed(1),
  x: Math.round(x),
  z: Math.round(z),
  outside_strips_and_sheets_m: spans.has(id) ? uncovered(id, m).toFixed(2) : '',
  ...profiles.get(id)
 };
});
if (new Set(rows.map(r => r.id)).size !== rows.length) throw Error('Duplicate way IDs');
const motor = rows.filter(r => r.group !== 'Other');
const labels = [...new Set(motor.map(r => r.treatment))].sort();
function counts(ways) {
 return Object.fromEntries([
  ...labels.map(key => [key, ways.filter(r => r.treatment === key).length]),
  ['Total', ways.length]
 ]);
}
console.log('Unique motor ways by approximate midpoint sector. A new treatment may cover only part of a way.');
console.table(
 Object.fromEntries(
  ['West', 'Centre', 'North', 'East']
   .map(s => [s, counts(motor.filter(r => r.sector === s))])
   .concat([
    ['All', counts(motor)],
    ['Streets only', counts(motor.filter(r => r.group === 'Street'))]
   ])
 )
);
console.log('Streets exclude service roads, motorways and links. Custom means reserved for separate geometry.');
console.log('New sheets take priority over ribbons. A pilot sheet with a new approach counts as a new ribbon.');
const missing = motor.filter(r => r.treatment === 'Untracked' || r.treatment === 'Bridge' || +r.legacy_m > 0);
const joins = motor.filter(r => r.plans && +r.network_m > 0);
const gaps = joins.filter(r => +r.outside_strips_and_sheets_m > 0.05);
console.log(
 'Sheet and strip joins:',
 joins.length,
 'ways. Centreline gaps over 5 cm:',
 gaps.map(r => r.id)
);
if (gaps.length) process.exitCode = 1;
if (missing.length) {
 console.error(
  'Unaccounted or legacy motor ways',
  missing.map(r => r.id)
 );
 process.exitCode = 1;
}
if (process.argv[2]) {
 const quote = value =>
  '"' +
  String(value ?? '')
   .replace(/^[=+@-](?!\d)/, "'$&")
   .replaceAll('"', '""') +
  '"';
 const csv = [Object.keys(rows[0]), ...rows.map(Object.values)].map(row => row.map(quote).join(',')).join('\n');
 writeFileSync(process.argv[2], csv + '\n');
}
