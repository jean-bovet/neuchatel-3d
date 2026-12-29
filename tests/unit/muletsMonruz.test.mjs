import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';
import {graded, hasGrade, indexGrades} from '../../src/ground/streetGrades.ts';
import {hippCut} from '../../src/roads/hippPass.ts';

const geography = JSON.parse(readFileSync('public/data/geography.json', 'utf8')),
 {roads, railFeatures} = geography;
const way = id => roads.find(r => r.id === id);
indexGrades(roads);
const server = await createServer({
 configFile: false,
 appType: 'custom',
 logLevel: 'error',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const load = name => server.ssrLoadModule('/src/' + name + '.ts');

// Samples every 50 cm along part of a way: distance, place and direction across.
function* along(points, from = 0, to = Infinity) {
 let start = 0;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   dx = points[i][0] - x,
   dz = points[i][1] - z,
   l = Math.hypot(dx, dz);
  for (let s = 0; s < l; s += 0.5)
   if (start + s >= from && start + s <= to)
    yield {
     d: start + s,
     x: x + (dx * s) / l,
     z: z + (dz * s) / l,
     nx: -dz / l,
     nz: dx / l,
     i,
     t: s / l
    };
  start += l;
 }
}

// Points on the mapped lines with their swissALTI3D height above 429 m LN02 (2021).
const survey = {
 'Rue Matthias-Hipp': [
  [2425.1, -1600.3, 18],
  [2397.2, -1589.2, 20.67],
  [2370.6, -1575.6, 23.94],
  [2255.2, -1467.7, 26.34],
  [2233.2, -1447, 24.95]
 ],
 'Rue de Monruz': [
  [2215.5, -1388.9, 16.63],
  [2257.9, -1415, 16.37],
  [2300.4, -1441.4, 15.87],
  [2417, -1515.2, 13.14],
  [2400.3, -1504.4, 13.56]
 ],
 'Route des Falaises': [
  [2267.2, -1283, 6.19],
  [2248.2, -1267.2, 5.16]
 ],
 'The drive at Nid-du-Crô': [
  [2157.8, -957.8, 2.29],
  [2161.4, -944.8, 2.09]
 ],
 'The footway beside Portes-Rouges': [
  [1589.5, -1292.2, 57.05],
  [1609.4, -1301.5, 57.71],
  [1627.8, -1309.4, 58.32],
  [1664.5, -1325.3, 58.61]
 ],
 'Rue des Fahys': [
  [1554.2, -1271.1, 54.81],
  [1572.6, -1279, 56.02],
  [1581.7, -1282.9, 56.61]
 ],
 'Chemin des Mulets': [
  [2301.3, -1457.4, 16.35],
  [2265.8, -1439.5, 19.15],
  [2193, -1406.9, 24.58],
  [2153.9, -1398.6, 27.48]
 ],
 'The steps between Monruz and Mulets': [
  [2227.4, -1405.9, 17.73],
  [2229.2, -1410.6, 19.56]
 ],
 'The steps up from Rue des Fahys': [
  [1583.3, -1299.4, 60.66],
  [1584.5, -1296.6, 59.61],
  [1586.7, -1291.3, 57.03]
 ]
};

for (const [name, points] of Object.entries(survey))
 test(`${name} follows the survey whatever the coarse ground says`, () => {
  for (const [x, z, height] of points)
   for (const coarse of [-3, 3]) {
    const drawn = graded(x, z, height + coarse);
    assert.ok(Math.abs(drawn - height) < 0.35, `${x}, ${z}: ${drawn} for ${height}`);
   }
 });

test('The streets are level across', () => {
 for (const [id, at] of [
  [47279782, 40],
  [1252325151, 70],
  [43145600, 170],
  [56129657, 40],
  [344843975, 175],
  [1482503775, 50],
  [26211760, 890],
  [32479115, 60]
 ]) {
  const [{x, z, nx, nz}] = along(way(id).points, at),
   side = s => graded(x + s * nx, z + s * nz, 40 + 2 * s);
  assert.ok(Math.abs(side(2.2) - side(-2.2)) < 0.2, `${id}: ${side(2.2) - side(-2.2)}`);
 }
});

// Plan distance from a point to the nearest of these segments.
const clearance = segments => (x, z) =>
 Math.min(
  ...segments.map(([a, b]) => {
   const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
   return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  })
 );
const legs = points => points.slice(1).map((b, i) => [points[i], b]);

test('The new grades stay 10 m from every track, road deck and railway cutting', async () => {
 const track = clearance(railFeatures.flatMap(({points}) => legs(points))),
  // The outlines of the two Mulets decks, 8.84 m wide with their pavements.
  deck = clearance(
   [32479118, 32479120].flatMap(id => {
    const {points} = way(id),
     [a, b] = [points[0], points.at(-1)],
     l = Math.hypot(b[0] - a[0], b[1] - a[1]),
     [u, v] = [(4.42 * (a[1] - b[1])) / l, (4.42 * (b[0] - a[0])) / l];
    const [p, q, r, s] = [
     [a[0] + u, a[1] + v],
     [b[0] + u, b[1] + v],
     [b[0] - u, b[1] - v],
     [a[0] - u, a[1] - v]
    ];
    return legs([p, q, r, s, p]);
   })
  );
 // Ground that the viewer lowers to the track bed between Fahys and Mulets.
 const {railCut, eastCut} = await load('roads/rail'),
  {sampleHeight} = await load('data/geography');
 const natural = {height: (x, z) => sampleHeight(geography, x, z)};
 const {minX, minZ, columns, heights} = railCut(geography, natural, eastCut),
  lowered = [];
 heights.forEach((h, i) => {
  const x = minX + 2.5 * (i % columns),
   z = minZ + 2.5 * Math.floor(i / columns);
  // The lane under the crossing is fitted too, but not by the railway.
  if (h - 429 < natural.height(x, z) - 0.3 && track(x, z) < 6.5) lowered.push([x, z]);
 });
 assert.ok(lowered.length > 500, String(lowered.length));
 const cut = (x, z) => Math.min(...lowered.map(([a, b]) => Math.hypot(a - x, b - z)));
 for (const [id, from, to] of [
  [47279782, 6, 96],
  [47279782, 234, 311],
  [1252325151, 0, 141],
  [43145600, 140, 267],
  [56129657, 0, 60],
  [344843975, 155, 190],
  [26211760, 863.9, 903.9],
  [109141993, 20.2, 52],
  [1482503775, 0, 90],
  [32479115, 0, 190]
 ])
  for (const {d, x, z} of along(way(id).points, from, to)) {
   const at = `${id} at ${d.toFixed(1)} m`;
   assert.ok(track(x, z) > 10, `${at}: ${track(x, z)} to a track`);
   assert.ok(deck(x, z) > 10, `${at}: ${deck(x, z)} to a deck`);
   assert.ok(cut(x, z) > 10, `${at}: ${cut(x, z)} to the cutting`);
  }
 // No run beyond those: the street ends beside the bridge and the cutting keep the coarse ground.
 const end = id => Math.max(...way(id).grade.map(([start, , ...steps]) => start + 10 * steps.length));
 assert.ok(end(26211760) < 904 && end(1482503775) < 91);
 assert.ok(way(173935171).grade.every(([start]) => start > 200));
 // Between its two ends Matthias-Hipp runs beside the track and keeps the coarse ground.
 const {grade} = way(47279782);
 for (const [start, , ...steps] of grade) assert.ok(start >= 234 || start + 10 * steps.length <= 96);
});

test('Matthias-Hipp eases back to the coarse ground between its kerbs', () => {
 // The rim lifts the downhill edge from the end of the grade to 112 m.
 const {points, rim} = way(47279782);
 for (const {d, i, t} of along(points, 96, 115)) {
  assert.ok(rim[i - 1] && rim[i], `${d.toFixed(1)} m`);
  const run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  assert.ok(Math.abs(rim[i] - rim[i - 1]) / run < 0.2, `${d.toFixed(1)} m`);
  const level = rim[i - 1] + t * (rim[i] - rim[i - 1]);
  assert.ok(level > 24.7 && level < 26.4, `${d.toFixed(1)} m: ${level}`);
 }
});

test('Matthias-Hipp comes down to its surveyed ground before Chemin des Mulets', async () => {
 const {network} = await load('roads/network'),
  {sampleHeight} = await load('data/geography');
 const height = (x, z) => graded(x, z, sampleHeight(geography, x, z)),
  batch = {positions: [], colors: [], edges: [], indices: []},
  road = way(47279782);
 network({roads: [road], districts: []}, {height}, batch);
 let seen = 0;
 for (const {d, x, z} of along(road.points, 291, 309))
  for (let i = 0; i < batch.positions.length; i += 3) {
   const [a, y, b] = batch.positions.slice(i, i + 3);
   if (Math.hypot(a - x, b - z) > 3) continue;
   seen++;
   // The asphalt lies 11.5 cm above its ground. An old rim held it 0.7 m higher.
   const above = y - height(a, b) - 0.115;
   assert.ok(Math.abs(above) < 0.1, `${above} m above its ground at ${d.toFixed(1)} m`);
  }
 assert.ok(seen > 10, String(seen));
});

test('Matthias-Hipp leaves the ground open in its passage and unchanged under Marval', () => {
 // A grade redraws every 20 m square it reaches, even one with a hole cut in it.
 for (let x = 2255; x < 2290; x += 10)
  for (let z = -1525; z < -1490; z += 10) {
   assert.ok(hippCut(x, z));
   assert.ok(!hasGrade(x, z), `${x}, ${z}`);
  }
 for (const [from, to] of [
  [146, 222.5],
  [232, 251]
 ])
  for (const {d, x, z} of along(way(37300260).points, from, to))
   assert.ok(!hasGrade(x, z), `Marval at ${d.toFixed(1)} m`);
});

test('The footway beside the foot of the Fahys steps is level across', () => {
 for (const {d, x, z, nx, nz} of along(way(1482503775).points, 0, 6)) {
  const side = s => graded(x + s * nx, z + s * nz, 57 + 2 * s);
  assert.ok(Math.abs(side(0.7) - side(-0.7)) < 0.2, `${d} m: ${side(0.7) - side(-0.7)}`);
 }
});

test('The short footway beside Monruz slopes from the wall top to its steps', () => {
 const {points, rim} = way(1549646047),
  wall = way(948721162),
  steps = way(1549646046);
 assert.equal(rim.length, points.length);
 // It starts on the line of the footway, at that footway's height.
 const near = [...along(wall.points)].sort(
   (p, q) => Math.hypot(p.x - points[0][0], p.z - points[0][1]) - Math.hypot(q.x - points[0][0], q.z - points[0][1])
  )[0],
  level = wall.rim[near.i - 1] + near.t * (wall.rim[near.i] - wall.rim[near.i - 1]);
 assert.ok(Math.abs(rim[0] - level) < 0.1, `${rim[0]} beside ${level}`);
 assert.ok(rim.every((h, i) => !i || h <= rim[i - 1]));
 assert.ok(steps.points.some(p => String(p) === String(points.at(-1))));
});

test('Chemin des Mulets and its side road share one ramp up from the deck', () => {
 const lane = way(32479119),
  side = way(109141575),
  at = lane.points.findIndex(p => String(p) === String(side.points[0]));
 assert.equal(lane.rim[at], side.rim[0]);
 // Medians of the survey, along the lane from the north lip and along the side road.
 for (const [{points, rim}, levels] of [
  [
   lane,
   [
    [2, 46.5],
    [8, 46.86],
    [15, 47.18],
    [24, 47.53]
   ]
  ],
  [
   side,
   [
    [4, 47.27],
    [12, 47.25],
    [20, 47.09],
    [33, 46.92]
   ]
  ]
 ])
  for (const [from, level] of levels) {
   const [{i, t}] = along(points, from);
   assert.ok(Math.abs(rim[i - 1] + t * (rim[i] - rim[i - 1]) - level) < 0.1, `${points[i]}`);
  }
 for (const {points, rim} of [lane, side])
  for (let i = 1; i < 5; i++) {
   const run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
   assert.ok(Math.abs(rim[i] - rim[i - 1]) / run < 0.06, `${points[i]}: ${rim[i - 1]} to ${rim[i]}`);
  }
 // The side road returns to its accepted level at 34 m and keeps its bend.
 assert.deepEqual(
  side.rim.slice(4),
  [46.94, 46.03, 45.95, 45.7, 45.43, 44.39, 43.1, 42.78, 42.49, 42.2, 41.91, 41.87, 41.75, 41.44, 41.24, 41.14]
 );
});

test('The Mulets bridge meets the survey at both lips above an unchanged cutting', async () => {
 const {westBridges} = await load('roads/westBridges'),
  {network} = await load('roads/network'),
  {railBeds, railCut, eastCut, roadOffsets} = await load('roads/rail'),
  {sampleHeight} = await load('data/geography');
 // The banks and the floor of the cutting as the viewer draws them.
 const cut = railCut(geography, {height: (x, z) => graded(x, z, sampleHeight(geography, x, z))}, eastCut),
  height = (x, z) => sampleHeight({...geography, terrain: cut, districts: undefined, coreTerrain: undefined}, x, z);
 // The ground at both lips stays low: the street stands above it.
 for (const [x, z] of [
  [1897.4, -1341],
  [1892.4, -1322.4]
 ])
  assert.ok(height(x, z) < 43.8, `${height(x, z)}`);
 const batch = {positions: [], colors: [], edges: [], indices: []};
 network({roads: [way(32479115), way(32479119)], districts: []}, {height}, batch);
 const deck = westBridges(geography, {height}).geometry;
 // Every surface over a point, from the lowest.
 const over = (positions, indices) => {
  const near = [];
  for (let i = 0; i < indices.length; i += 3) {
   const t = [0, 1, 2].map(k => positions.slice(3 * indices[i + k], 3 * indices[i + k] + 3));
   if (t.some(([x, , z]) => Math.hypot(x - 1897, z + 1332) < 50)) near.push(t);
  }
  return (x, z) =>
   near
    .flatMap(([a, b, c]) => {
     const area = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
     if (Math.abs(area) < 1e-6) return [];
     const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / area,
      v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / area;
     return Math.min(u, v, 1 - u - v) < -1e-6 ? [] : [u * a[1] + v * b[1] + (1 - u - v) * c[1]];
    })
    .sort((a, b) => a - b);
 };
 const street = over(batch.positions, batch.indices),
  bridge = over(Array.from(deck.attributes.position.array), Array.from(deck.index.array));
 // The south lip with its approach and the north lip, over the full width.
 for (const [id, from, level] of [
  [32479115, 440, 45.48],
  [32479115, 446, 45.8],
  [32479115, 452, 46.07],
  [32479119, 2, 46.48],
  [32479119, 10, 46.95]
 ]) {
  const [{x, z, nx, nz}] = along(way(id).points, from);
  for (const s of [-2.5, 0, 2.5]) {
   const top = street(x + s * nx, z + s * nz).at(-1);
   assert.ok(Math.abs(top - 0.115 - level) < 0.12, `${id} at ${from} m, ${s} m across: ${top}`);
  }
 }
 // The approach leaves the leaning ground without a step.
 for (let d = 415, last; d < 445; d += 0.5) {
  const [{x, z}] = along(way(32479115).points, d),
   top = street(x, z).at(-1);
  assert.ok(last === undefined || Math.abs(top - last) < 0.06, `${last} to ${top} at ${d} m`);
  last = top;
 }
 // No step where the deck meets either street, across the whole width.
 const [[ax, az], [bx, bz]] = way(32479118).points,
  l = Math.hypot(bx - ax, bz - az),
  [ux, uz] = [(bx - ax) / l, (bz - az) / l];
 for (const across of [-2.4, 0, 2.4])
  for (const [end, out] of [
   [0, -1],
   [l, 1]
  ]) {
   const at = s => [ax + ux * s + uz * across, az + uz * s - ux * across],
    a = bridge(...at(end - 0.4 * out)).at(-1),
    b = street(...at(end + 0.4 * out)).at(-1);
   assert.ok(Math.abs(a - b) < 0.05, `${a} beside ${b}`);
  }
 let least = Infinity;
 railBeds(geography, {height}, {positions: [], indices: [], colors: [], edges: []}, roadOffsets, (a, b) => {
  for (let t = 0; t <= 1; t += 0.25) {
   const x = a.x + t * (b.x - a.x),
    z = a.z + t * (b.z - a.z),
    s = (x - ax) * ux + (z - az) * uz;
   if (s > 1 && s < l - 1 && Math.abs((x - ax) * uz - (z - az) * ux) < 4.3)
    least = Math.min(least, bridge(x, z)[0] - a.y - t * (b.y - a.y));
  }
 });
 assert.ok(least > 9 && least < 10.5, String(least));
 // Both abutments reach below the floor of the cutting.
 const {position} = deck.attributes;
 for (const [x, z] of [
  [ax, az],
  [bx, bz]
 ]) {
  let foot = Infinity;
  for (let i = 0; i < position.count; i++)
   if (Math.hypot(position.getX(i) - x, position.getZ(i) - z) < 1) foot = Math.min(foot, position.getY(i));
  assert.ok(foot < 35, String(foot));
 }
});

test('Trains clear both supports of the Mulets bridge in each direction', async () => {
 const {westBridges} = await load('roads/westBridges'),
  {trains} = await load('moving/trains'),
  {railCut, eastCut} = await load('roads/rail'),
  {sampleHeight} = await load('data/geography');
 const cut = railCut(geography, {height: (x, z) => graded(x, z, sampleHeight(geography, x, z))}, eastCut),
  height = (x, z) => sampleHeight({...geography, terrain: cut, districts: undefined, coreTerrain: undefined}, x, z);
 // Across the one track there, which is straight for 270 m. North is positive.
 const [[ax, az], [bx, bz]] = railFeatures.find(t => t.id === 1222936422).points,
  l = Math.hypot(bx - ax, bz - az),
  across = (x, z) => ((x - ax) * (az - bz) + (z - az) * (bx - ax)) / l;
 // Half the width that the drawn cars sweep past the bridge, by direction.
 const {group, update} = trains(geography, {height}, {value: 0}),
  swept = {};
 for (let t = 0; t < 600; t += 0.3) {
  update(0.3);
  for (const unit of group.children)
   for (const mesh of unit.visible ? unit.children : []) {
    if (Math.hypot(mesh.position.x - 1895, mesh.position.z + 1331) > 15) continue;
    mesh.updateMatrix();
    const {position} = mesh.geometry.attributes,
     e = mesh.matrix.elements,
     way = e[0] > 0 ? 'east' : 'west';
    for (let i = 0; i < position.count; i++) {
     const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)],
      side = across(e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14]);
     swept[way] = Math.max(swept[way] ?? 0, Math.abs(side));
    }
   }
 }
 const {
   attributes: {position},
   index
  } = westBridges(geography, {height}).geometry,
  clear = {north: Infinity, south: Infinity};
 // Every face of the bridge that comes down to the height of a train.
 for (let i = 0; i < index.count; i += 3) {
  const t = [0, 1, 2].map(k => index.getX(i + k)),
   sides = t.map(k => across(position.getX(k), position.getZ(k)));
  if (t.some(k => Math.hypot(position.getX(k) - 1895, position.getZ(k) + 1331) > 15)) continue;
  if (Math.min(...t.map(k => position.getY(k))) > 40.5) continue;
  const side = Math.max(...sides) > -Math.min(...sides) ? 'north' : 'south';
  clear[side] = Math.min(clear[side], side === 'north' ? Math.min(...sides) : -Math.max(...sides));
 }
 // The north support reached 0.79 m into the trains.
 for (const way of ['east', 'west']) {
  assert.ok(swept[way] > 1.4 && swept[way] < 1.55, `${way}: ${swept[way]}`);
  for (const side of ['north', 'south']) {
   const room = clear[side] - swept[way];
   assert.ok(room > 1.25 && room < 1.6, `${room} m ${side} of a train going ${way}`);
  }
 }
});

test('The faces beside the Mulets bridge reach the bank and leave the track clear', async () => {
 const {network} = await load('roads/network'),
  {railCut, eastCut} = await load('roads/rail'),
  {sampleHeight} = await load('data/geography');
 const cut = railCut(geography, {height: (x, z) => graded(x, z, sampleHeight(geography, x, z))}, eastCut),
  height = (x, z) => sampleHeight({...geography, terrain: cut, districts: undefined, coreTerrain: undefined}, x, z),
  near = [32479115, 32479119, 109141575, 1482507489, 1482507490].map(way),
  batch = {positions: [], colors: [], edges: [], indices: []},
  {attributes} = network({roads: near, districts: []}, {height}, batch).mesh.geometry,
  track = clearance(legs(railFeatures.find(t => t.id === 1222936422).points));
 let banks = 0,
  hanging = 0;
 for (const end of ['start', 'end']) {
  const {array: p} = attributes[end + 'Point'],
   {array: q} = attributes[end + 'Shape'];
  for (let i = 0; i < p.length; i += 4) {
   // The faces of the pavements, not the narrow copings.
   const [dx, dz, , back] = [0, 1, 2, 3].map(k => q[i + k] / 1000),
    [x, z] = [p[i] + dx, p[i + 2] + dz],
    foot = p[i + 1] + back;
   if (Math.hypot(dx, dz) < 1.2 || Math.hypot(x - 1895, z + 1331) > 16) continue;
   if (track(x, z) > 3.4) {
    banks++;
    assert.ok(foot < height(x, z) + 0.12, `face ${foot} over the bank ${height(x, z)} at ${x}, ${z}`);
   } else if (track(x, z) < 3.2) {
    hanging++;
    assert.ok(foot > 43, `face down to ${foot} by the track at ${x}, ${z}`);
   }
  }
 }
 assert.ok(banks > 60 && hanging > 5, `${banks} ${hanging}`);
});

test('The paths over the crossing south of the Mulets bridge stay under its asphalt', () => {
 // Walkers follow these levels, up to 0.55 m below the surface they stand on.
 for (const [x, z] of way(1482507489).points) {
  const [{level}] = [...along(way(1482507489).points)]
    .filter(p => Math.hypot(p.x - x, p.z - z) < 0.6)
    .map(({i, t}) => {
     const {rim} = way(1482507489);
     return {level: rim[i - 1] + t * (rim[i] - rim[i - 1])};
    }),
   lane = 46.12 - 0.0614 * (1899.88 - 1895.89) + 0.115;
  assert.ok(level < lane - 0.18 && level > lane - 0.63, `${level} under ${lane}`);
 }
});

test('The eastern lane has no rim in the map, so that only its end is held', () => {
 assert.equal(way(32479115).rim, undefined);
});

test('The steps end level with the ground of the lane above', () => {
 const {points} = way(1137849926),
  [x, z] = points.at(-1);
 for (const coarse of [-3, 3]) {
  const lane = [...along(way(32479115).points, 90, 115)].reduce((a, b) =>
   Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b
  );
  assert.ok(Math.abs(graded(x, z, 22 + coarse) - graded(lane.x, lane.z, 22 + coarse)) < 0.5);
 }
});

test('The footways beside these streets are held without a gap or a jump', () => {
 // Way and held stretch in metres.
 for (const [id, from, to] of [
  [1482507490, 1, 231],
  [1482507490, 327, 349],
  [1482507490, 433, 571],
  [948721162, 1586, 1827],
  [1482453365, 1568, 1661]
 ]) {
  const {points, rim} = way(id);
  for (const {d, i, t} of along(points, from, to)) {
   assert.ok(rim[i - 1] && rim[i], `${id} at ${d.toFixed(1)} m has no rim`);
   const run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
   assert.ok(run < 9.1, `${id} at ${d.toFixed(1)} m: ${run} m between points`);
   assert.ok(t < 1 && Math.abs(rim[i] - rim[i - 1]) / run < 0.2, `${id} at ${d.toFixed(1)} m`);
  }
 }
});

test('The bridge from Rue des Fahys joins its streets and clears the tracks', async () => {
 const {westBridges} = await load('roads/westBridges'),
  {railBeds, roadOffsets} = await load('roads/rail'),
  {sampleHeight} = await load('data/geography');
 const height = (x, z) => graded(x, z, sampleHeight(geography, x, z));
 const {geometry} = westBridges(geography, {height}),
  points = geometry.attributes.position;
 // The grades of the streets and footways around its south end do not move the deck.
 const near = [26211760, 173935171, 109141993, 1482503775];
 indexGrades(roads.map(r => (near.includes(r.id) ? {...r, grade: undefined} : r)));
 const plain = westBridges(geography, {height}).geometry.attributes.position;
 indexGrades(roads);
 // Without the level of the link the deck falls back to the coarse ground.
 const link = way(49695778),
  coarse = westBridges({...geography, roads: roads.map(r => (r === link ? {...r, rim: undefined} : r))}, {height})
   .geometry.attributes.position;
 const [[ax, az], , [bx, bz]] = way(32479120).points,
  length = Math.hypot(bx - ax, bz - az),
  [ux, uz] = [(bx - ax) / length, (bz - az) / length];
 // Metres from the north end and across.
 const local = (x, z) => [(x - ax) * ux + (z - az) * uz, (x - ax) * uz - (z - az) * ux];
 const over = ([x, , z]) => {
  const [s, o] = local(x, z);
  return s > -2 && s < length + 2 && Math.abs(o) < 5;
 };
 // Only this span follows the link. Its raised abutment has eight more corners.
 const corners = p => Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
 assert.deepEqual(
  corners(points).filter(p => !over(p)),
  corners(coarse).filter(p => !over(p))
 );
 assert.equal(points.count, coarse.count + 8);
 const deck = [];
 for (let i = 0; i < geometry.index.count; i += 3) {
  const t = [0, 1, 2].map(k => {
   const j = geometry.index.getX(i + k);
   return [points.getX(j), points.getY(j), points.getZ(j)];
  });
  if (t.every(over)) {
   deck.push(t);
   for (const k of [0, 1, 2]) {
    const j = geometry.index.getX(i + k);
    assert.ok(Math.abs(points.getY(j) - plain.getY(j)) < 0.001, `${points.getX(j)}, ${points.getZ(j)}`);
   }
  }
 }
 const levels = (x, z) =>
  deck
   .flatMap(([a, b, c]) => {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(d) < 1e-9) return [];
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d,
     v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    return Math.min(u, v, 1 - u - v) < -1e-6 ? [] : [u * a[1] + v * b[1] + (1 - u - v) * c[1]];
   })
   .sort((a, b) => a - b);
 // Both ends follow the street as drawn. The southern street is held at its
 // surveyed level, with 6.5 cm more because the hold covers the whole link.
 assert.equal(link.rim.length, link.points.length);
 for (const [end, away] of [
  [0, -1],
  [length, 1]
 ])
  for (const across of [-2.5, 0, 2.5]) {
   const at = s => [ax + ux * s + uz * across, az + uz * s - ux * across],
    [x, z] = at(end - 0.05 * away),
    [soffit, , top = levels(x, z)[1]] = levels(x, z),
    ground = height(x, z),
    street = end ? link.rim[0] + 0.18 : height(...at(end + 0.5 * away)) + 0.115;
   assert.ok(Math.abs(top - street) < 0.06, `step of ${top - street} at ${end}`);
   if (!end) assert.ok(soffit < ground - 0.4 && ground < top, `${soffit} ${ground} ${top}`);
  }
 // The abutment closes the space below the raised end, down into the bank.
 const foot = corners(points)
  .filter(p => over(p) && local(p[0], p[2])[0] > length - 5)
  .sort((a, b) => a[1] - b[1])
  .slice(0, 4);
 assert.equal(new Set(foot.map(([x, , z]) => `${x} ${z}`)).size, 4);
 for (const [x, y, z] of foot) assert.ok(y < height(x, z) - 0.5, `${y} above ${height(x, z)}`);
 let least = Infinity;
 railBeds(geography, {height}, {positions: [], indices: [], colors: [], edges: []}, roadOffsets, (a, b) => {
  for (let t = 0; t <= 1; t += 0.1) {
   const x = a.x + t * (b.x - a.x),
    z = a.z + t * (b.z - a.z),
    [s, o] = local(x, z);
   // The cutting is not part of this ground, so stay off its banks.
   if (s > 40 && s < 80 && Math.abs(o) < 4.4) least = Math.min(least, levels(x, z)[0] - a.y - t * (b.y - a.y));
  }
 });
 assert.ok(least > 6.8 && least < 7.4, String(least));
});

test('The pavements south and east of the bridge from Rue des Fahys are open on the street side', async () => {
 const {walkBanks} = await load('roads/raisedWalks'),
  {roadOffsets} = await load('roads/rail'),
  {pathStyle} = await load('roads/paths'),
  {sampleHeight} = await load('data/geography');
 const ground = {height: (x, z) => graded(x, z, sampleHeight(geography, x, z))};
 // Street coping as drawn: across the western path, along the middle of the eastern one at
 // both ends and past the crossing, then a piece past the place where that path leaves the pavement.
 const pieces = [
  [1590.85, -1281.4, 1593.77, -1282.71],
  [1613.7, -1291.6, 1617.3, -1293.2],
  [1693.8, -1326.6, 1696.9, -1327.9],
  [1735.5, -1345, 1739.1, -1346.6],
  [1742.7, -1348.2, 1746.3, -1349.8]
 ].map(([a, b, c, d]) => [
  [a, b, 57, 0, 0.4, 0.9, 1],
  [c, d, 57, 3, 0.4, 0.9, 1]
 ]);
 const banks = pieces.flat(),
  beyond = pieces[4];
 walkBanks({roads: [way(1314736903), way(1482453365)]}, ground, banks, pathStyle, roadOffsets);
 assert.deepEqual(banks.slice(0, 2), beyond);
 assert.ok(!pieces.slice(0, 4).some(([a, b]) => banks.includes(a) || banks.includes(b)));
 // Way, node from which the street side is open, side of the street seen along the way.
 for (const [id, open, street] of [
  [1314736903, 24, -1],
  [1482453365, 45, 1]
 ]) {
  const {points, rim} = way(id),
   legs = {street: 0, outer: 0};
  for (let i = open + 1; i < points.length; i++) {
   const [[ax, az], [bx, bz]] = [points[i - 1], points[i]],
    dx = bx - ax,
    dz = bz - az,
    run = Math.hypot(dx, dz);
   assert.ok(Math.abs(rim[i] - rim[i - 1]) / run < 0.13, `${id}, leg ${i} is too steep`);
   for (let k = 2; k < banks.length; k += 2) {
    const [a, b] = [banks[k], banks[k + 1]],
     x = (a[0] + b[0]) / 2 - ax,
     z = (a[1] + b[1]) / 2 - az,
     t = (x * dx + z * dz) / run ** 2,
     side = (dx * z - dz * x) / run;
    if (t < 0 || t > 1 || Math.abs(side) > 1.3) continue;
    // The top of a coping against the paving, which lies 10 cm over the rim.
    const proud = (a[2] + b[2]) / 2 + 0.08 - (rim[i - 1] + t * (rim[i] - rim[i - 1]) + 0.1);
    if (Math.sign(side) === street) {
     legs.street++;
     assert.ok(proud < 0, `${id}, leg ${i}: ${proud} over the path`);
     assert.ok(Math.max(a[6], b[6]) < 0.5, 'a shared corner would rise');
    } else {
     // The coping above the railway stays, with its face down to the bank.
     legs.outer++;
     assert.ok(proud > 0.05 && Math.max(a[6], b[6]) > (i === 46 ? 0.3 : 0.5), `${id}, leg ${i}: ${proud}`);
    }
   }
  }
  assert.ok(legs.street > 1 && legs.outer > 1, JSON.stringify(legs));
  // Past the crossing the held level ends on the ground, without a ramp.
  if (id === 1482453365) assert.ok(Math.abs(rim[45] - ground.height(...points[45])) < 0.05, String(rim[45]));
 }
});
