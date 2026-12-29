import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

test("Grand'Rue and the lane south of it follow the survey and meet without a step or a patch of footway", async () => {
 const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 // The ground builder also prepares photographs and a mask, which nothing here reads.
 const blank = () =>
  new Proxy(() => {}, {get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank()), apply: blank});
 globalThis.document = {createElement: blank, createElementNS: blank};
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const grades = await load('ground/streetGrades');
  const {CameraGround} = await load('ground/cameraGround');
  const {createTerrain, createRoads} = await load('ground/terrain');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  grades.indexGrades(g.roads);
  // What is drawn: the real builders. Flat cells of the ground merge to within
  // 8 cm, enough to lift a footway through the asphalt.
  const ground = new CameraGround();
  createTerrain(g, ground, {forests: [], vineyards: []}, () => {});
  const near = (x, z) => x < -2865 && z > 245 && z < 335;
  const group = createRoads(g, ground);
  const {position, color} = group.geometry.attributes,
   p = position.array,
   index = group.geometry.index.array;
  // The highest asphalt and the highest footway in every cell of 10 cm.
  const [west, north, wide, deep] = [-2990, 252, 1200, 800];
  const asphalt = new Float64Array(wide * deep).fill(-Infinity),
   footway = asphalt.slice();
  for (let i = 0; i < index.length; i += 3) {
   const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map(v => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
   const area = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
   if (!near(a[0], a[2]) || Math.abs(area) < 1e-9) continue;
   const into = color.getX(index[i]) < 0.2 ? asphalt : footway;
   const span = (axis, from, size) => {
    const v = [a[axis], b[axis], c[axis]];
    return [
     Math.max(0, Math.floor((Math.min(...v) - from) * 10)),
     Math.min(size - 1, Math.ceil((Math.max(...v) - from) * 10))
    ];
   };
   const [x0, x1] = span(0, west, wide),
    [z0, z1] = span(2, north, deep);
   for (let j = z0; j <= z1; j++)
    for (let k = x0; k <= x1; k++) {
     const x = west + k / 10,
      z = north + j / 10,
      u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / area,
      v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / area;
     if (u >= 0 && v >= 0 && u + v <= 1)
      into[j * wide + k] = Math.max(into[j * wide + k], u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
  }
  const at = (x, z) => asphalt[Math.round((z - north) * 10) * wide + Math.round((x - west) * 10)];
  // Point and swissALTI3D height (2021), in metres above 429 m LN02. The 20 m
  // ground lies up to 0.8 m higher beside the lane.
  for (const [x, z, height] of [
   [-2977.25, 310.07, 113.08],
   [-2964.1, 300.91, 112.67],
   [-2951.39, 292.03, 112.31],
   [-2947.02, 298.33, 112.4],
   [-2943.45, 303.55, 112.45],
   [-2940.07, 308.5, 112.56],
   [-2937.81, 311.81, 112.67],
   [-2943.17, 286.33, 112.12],
   [-2934.96, 280.65, 111.95]
  ]) {
   const over = at(x, z) - height;
   assert.ok(over > -0.05 && over < 0.25, `${x}, ${z}: ${over.toFixed(2)} m over the survey`);
  }
  // Pale footway used to show through the asphalt here, over almost 1 m² west of
  // x = -2925 and over 3 m² where footway 1290641401 leads onto the crossing. It has
  // an extra point there, so that no single span bridges the dip beside the kerb.
  let showing = 0,
   step = 0;
  for (let j = 1; j < deep; j++)
   for (let k = 1; k < wide; k++) {
    const i = j * wide + k,
     h = asphalt[i];
    if (h === -Infinity) continue;
    if (footway[i] > h) showing += 0.01;
    const x = west + k / 10,
     z = north + j / 10;
    if (Math.hypot(x + 2951.39, z - 292.03) < 9)
     for (const q of [asphalt[i - 1], asphalt[i - wide]]) if (q > -Infinity) step = Math.max(step, Math.abs(h - q));
   }
  assert.ok(showing < 0.05, `${showing.toFixed(2)} m² of footway over the asphalt`);
  assert.ok(step < 0.02, `a step of ${step.toFixed(3)} m where the three roads meet`);
  // The regional ground meets these heights at the edge of the model.
  for (let z = 290; z <= 345; z++) assert.equal(grades.graded(-2989.99, z, 7), 7, `Edge at ${z}`);
 } finally {
  delete globalThis.document;
  await server.close();
 }
});

// Two ways that the map extract left out west of longitude 6.89°.
test("Grand'Rue and the exit of Place de la Fontaine join the streets and reach the edge", () => {
 for (const [id, end, street] of [
  [39438443, 0, 374364468],
  [321473132, -1, 1485281218]
 ]) {
  assert.equal(roads.filter(r => r.id === id).length, 1);
  const {points} = way(id);
  assert.ok(
   way(street)
    .points.map(String)
    .includes(String(points.at(end))),
   `${id} at ${street}`
  );
  // westEnds.test.mjs checks where exactly they stop.
  const x = Math.min(...points.map(p => p[0]));
  assert.ok(x > -2990 && x <= -2987, String(id));
 }
});

test('The lane of the square has a row 2 m after it turns back at the exit', () => {
 // network.ts leaves that span to the exit and the rounded corner.
 const {points} = way(374364468);
 assert.deepEqual(points[5], way(39438443).points[0]);
 const length = Math.hypot(points[6][0] - points[5][0], points[6][1] - points[5][1]);
 assert.ok(Math.abs(length - 2) < 0.01);
});

// The car park between Rue Jämes-Paris and Avenue Fornachon, with its delivery lane.
const aisles = [
 35536183, 35536184, 35536185, 35536186, 1125456534, 1133002235, 1485126886, 1485126887, 1485126888, 1485126890,
 1485126891, 1485126892, 1485126896
];

test('Every lane of the car park is there once and both its ends meet another road', () => {
 const ends = id => [way(id).points[0], way(id).points.at(-1)];
 for (const id of aisles) {
  assert.equal(roads.filter(r => r.id === id).length, 1, String(id));
  for (const end of ends(id)) {
   if (end[0] < -2987) continue; // Stops at the edge of the ground.
   // Three aisles run on for 0.5 m past the shared point, over the next strip.
   const near = way(id).points.filter(p => Math.hypot(p[0] - end[0], p[1] - end[1]) < 0.52);
   assert.ok(
    roads.some(r => r.id !== id && r.kind !== 'footway' && r.points.some(p => near.some(q => String(p) === String(q)))),
    `${id} at ${end}`
   );
  }
 }
 // The lane joins the street and the drive from Rue du Lac.
 assert.deepEqual(ends(1485126892), [way(35536179).points.at(-1), way(35473642).points[1]]);
});

test('Streets and aisles stop just inside the edge of the ground instead of falling off it', () => {
 for (const [id, end, half] of [
  [35536183, 0, 1.7],
  [1125456534, 0, 1.7],
  [35473642, 0, 3.75],
  [374364465, -1, 4.92]
 ]) {
  const {points} = way(id);
  const [x, z] = points.at(end),
   [u, v] = points.at(end ? -2 : 1);
  // The far corner of the road and its pavement, 10 cm inside x = -2990.
  const corner = x - (half * Math.abs(v - z)) / Math.hypot(u - x, v - z);
  assert.ok(Math.abs(corner + 2989.9) < 0.02, `${id}: ${corner}`);
  assert.ok(points.every(p => p[0] >= x));
 }
});

test('The delivery lane keeps its surveyed level above the yard beside it', () => {
 indexGrades(roads);
 // Point and swissALTI3D height (2021), in metres above 429 m LN02. The strip
 // of yard lane 35536187 alone would pull the ground down to 105.2 m.
 for (const [x, z, height] of [
  [-2954.8, 481, 106.3],
  [-2956.5, 477.2, 106.3],
  [-2958.13, 473.48, 106.3],
  [-2960.1, 468.8, 106.35]
 ])
  assert.ok(Math.abs(graded(x, z, 106) - height) < 0.15, `${x}, ${z}: ${graded(x, z, 106)}`);
 const {rim, points} = way(1485126892);
 assert.ok(rim.length < points.length && rim.slice(1).every(h => h >= 106.3 && h <= 106.4));
});

test('The south-west corner of the car park follows the survey and leaves the edge alone', () => {
 indexGrades(roads);
 // Point and swissALTI3D height (2021), in metres above 429 m LN02. The 20 m
 // ground here is up to 0.95 m lower.
 for (const [x, z, height] of [
  [-2983.39, 562.85, 106.8],
  [-2981, 567.3, 106.8],
  [-2978.6, 571.6, 106.9],
  [-2979.5, 560.8, 106.7],
  [-2976, 558.9, 106.55]
 ])
  assert.ok(Math.abs(graded(x, z, 106) - height) < 0.1, `${x}, ${z}: ${graded(x, z, 106)}`);
 // The regional ground meets these heights.
 for (let z = 540; z <= 600; z++) assert.equal(graded(-2989.99, z, 7), 7, `Edge at ${z}`);
});

test('The drive, the passage and the woodland path are there once and join their streets', () => {
 for (const [id, end, street] of [
  [42098317, 0, 374364465],
  [1593597796, -1, 321473132],
  [353469965, -1, 61294453]
 ]) {
  assert.equal(roads.filter(r => r.id === id).length, 1);
  const {points} = way(id);
  assert.ok(
   way(street)
    .points.map(String)
    .includes(String(points.at(end))),
   `${id} at ${street}`
  );
  assert.ok(points.every(p => p[0] > -2989.9));
 }
});

test('Avenue Fornachon runs straight past the drive, so no slit opens across it', () => {
 const {points} = way(374364465),
  i = points.findIndex(p => String(p) === String(way(42098317).points[0]));
 const [a, b, c] = points.slice(i - 1, i + 2);
 const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
 // The setback that network.ts takes from the far kerb: half width 3 m.
 assert.ok((3 * (1 - Math.cos(turn))) / 0.15 < 1e-5);
});

test('Avenue Fornachon has no centre line where SWISSIMAGE shows none', async () => {
 const vite = await createServer({
  configFile: false,
  logLevel: 'error',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await vite.ssrLoadModule('/src/roads/network.ts');
  // Ripples of a few millimetres, too small to call for a centre row by themselves.
  const height = (x, z) => 0.004 * Math.sin(x) * Math.cos(z);
  const draw = id => {
   const batch = {positions: [], colors: [], edges: [], indices: []};
   network({roads: [way(id)], terrain: {}, rail: [], railFeatures: []}, {height, add() {}}, batch);
   assert.ok(batch.indices.length > 30);
   return batch;
  };
  // The paint is stored with each road vertex.
  const painted = id => draw(id).edges.some((v, i) => i % 2 === 0 && v !== 0);
  assert.equal(painted(374364465), false);
  // Its eastern part, near Rue de Beauregard, is a separate way and keeps its line.
  assert.equal(painted(31799621), true);
  // Without paint the road still follows the ground along its centre: three
  // points across each section, the middle one on the line at its own height.
  const {positions} = draw(374364465);
  const rows = positions.length / 9;
  assert.ok(Number.isInteger(rows) && rows > 60, `${rows} rows`);
  const at = i => positions.slice(3 * i, 3 * i + 3);
  for (let i = 0; i < rows; i++) {
   const [left, centre, right] = [3 * i, 3 * i + 1, 3 * i + 2].map(at);
   assert.ok(Math.hypot(centre[0] - (left[0] + right[0]) / 2, centre[2] - (left[2] + right[2]) / 2) < 1e-6);
   for (const [x, y, z] of [left, centre, right]) assert.ok(Math.abs(y - height(x, z) - 0.115) < 1e-9);
  }
 } finally {
  await vite.close();
 }
});
