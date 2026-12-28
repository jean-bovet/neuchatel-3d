import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// The nearest place on the way: its distance, direction and segment.
const nearest = ({points}, x, z) => {
 let best = {d: Infinity};
 for (let i = 1; i < points.length; i++) {
  const [a, b] = points[i - 1],
   dx = points[i][0] - a,
   dz = points[i][1] - b,
   l = Math.hypot(dx, dz);
  assert.ok(l > 0.05, `two points at ${a}, ${b}`);
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l ** 2)),
   d = Math.hypot(x - a - t * dx, z - b - t * dz);
  if (d < best.d) best = {d, along: [dx / l, dz / l], i, t};
 }
 return best;
};

// Way, point on its centreline, swissALTI3D height above 429 m LN02 (2021,
// 0.5 m grid, median within 2 m, 1 m on footways) and the 20 m ground there.
const surveyed = [
 [35474167, -2653.3, 140.7, 113.17, 113.27], // Rue des Combes
 [35474167, -2655.8, 120.9, 116.52, 116.81],
 [35474167, -2623.6, 105.6, 118.78, 119.96],
 [35473263, -2642.4, 233.4, 111.27, 112.28], // Rue du Châtelard
 [35473263, -2633.5, 234, 111.61, 112.59],
 [35473263, -2607.5, 234.9, 113.32, 114.58],
 [680511806, -2386.8, 608.8, 78.75, 79.04], // Rue des Chansons
 [680511806, -2335.6, 577.4, 78.34, 79.03],
 [680511806, -2313.5, 563.9, 78.6, 79.61],
 [680511806, -2293, 551.3, 78.84, 78.99],
 [680511808, -2439.2, 640.9, 79.39, 80.01],
 [39438444, -2902.8, 343, 117.44, 117.76], // Rue de la Chapelle
 [39438444, -2888.5, 338.9, 118.74, 119.19],
 [39438444, -2856, 325.8, 120.81, 121.19],
 [36914255, -2681.9, -132.8, 187.68, 188.18], // Rue du Stand
 [36914255, -2638.7, -155.8, 193.91, 193.62],
 [36914255, -2625.5, -211, 201.21, 202.2],
 [736304491, -2625.9, -232.1, 203.79, 204.01],
 [736304491, -2626.7, -238.1, 204.42, 204.26],
 [374364465, -2837, 635.7, 101.83, 102.34], // Avenue Fornachon
 [374364465, -2850.1, 640.6, 102.65, 103.32],
 [32018127, -2010.1, 183.1, 96.61, 98.81], // Chemin des Péreuses
 [32018127, -2035, 184.4, 99.75, 100.68],
 // Beside those streets.
 [41993832, -2665.8, 104.8, 120.56, 121.06], // Drive at Rue des Combes
 [41993832, -2678.7, 104.9, 121.94, 122.19],
 [1588772783, -2670.4, 137.4, 113.15, 113.33],
 [41993835, -2654, 246.1, 116, 115.72], // Footway at Rue du Châtelard
 [41993835, -2660.8, 253.4, 116.99, 116.4],
 [1492210430, -2030.3, 179, 99.12, 98.49] // Pavement at Chemin des Péreuses
];

test('Streets of Peseux follow the survey, level across the lane', () => {
 for (const [id, x, z, height, ground] of surveyed) {
  const {d, along} = nearest(way(id), x, z),
   {kind} = way(id);
  assert.ok(d < 0.2, `${id} has moved off ${x}, ${z}`);
  const half = kind === 'footway' ? 0.7 : kind === 'service' ? 1.6 : 2.2;
  for (const s of [-half, 0, half]) {
   const h = graded(x - s * along[1], z + s * along[0], ground);
   assert.ok(Math.abs(h - height) < 0.25, `${id} at ${x}, ${z}, ${s} m across: ${h}, not ${height}`);
  }
 }
});

// Between mapped points far apart, a straight line stood over the dips.
const dips = [
 [35474167, -2641.1, 202.4, 110.05], // Rue des Combes
 [35474167, -2644.8, 184.8, 109.89],
 [35474167, -2648.2, 168.2, 110.53],
 [35473639, -2798.7, 174.9, 110.68], // Rue du Clos
 [35473639, -2800.3, 165.1, 111.41],
 [35473639, -2540.5, 82.2, 119.63],
 [680511806, -2386.8, 608.8, 78.75], // Rue des Chansons
 [680511806, -2344.2, 582.7, 78.28],
 [680511806, -2310.1, 561.8, 78.61],
 [35473261, -2864.4, 194.4, 111.89], // Rue du Château
 [35473261, -2867.2, 182.8, 112.41],
 [39438444, -2949.2, 349.2, 113.37], // Rue de la Chapelle
 [41993853, -2921.8, 210, 112.49], // Passage de l'Ancienne-école-normale
 [41993853, -2924.8, 202.5, 112.84]
];

test('Streets of Peseux do not float over the dips between their mapped points', () => {
 for (const [id, x, z, height] of dips) {
  const {points, rim} = way(id);
  assert.equal(rim?.length, points.length, `${id} has a height at each point`);
  const {d, i, t} = nearest(way(id), x, z);
  assert.ok(d < 0.2, `${id} has moved off ${x}, ${z}`);
  const h = rim[i - 1] + t * (rim[i] - rim[i - 1]);
  assert.ok(Math.abs(h - height) < 0.15, `${id} at ${x}, ${z}: ${h}, not ${height}`);
 }
});

test('The stair at Passage des Deurres climbs from its landing to the platform', () => {
 // swissALTI3D: 79.5 m on the ramp and the landing, 80.65 m on the platform.
 const ramp = way(1218245307).points,
  landing = way(1218245303),
  stair = way(1218245304);
 const [x, z] = ramp[1];
 assert.ok(Math.abs(graded(x, z, 80) - 79.5) < 0.15);
 for (const [x, z] of landing.points) assert.ok(Math.abs(graded(x, z, 80) - 79.5) < 0.2, `${x}, ${z}`);
 assert.ok(Math.abs(graded(...stair.points[0], 80) - 80.6) < 0.1);
 const [[, start, run, count, foot, rise], [, from, length, , top]] = stair.flights;
 const total = Math.hypot(stair.points[1][0] - stair.points[0][0], stair.points[1][1] - stair.points[0][1]);
 // The block at the top starts at the last step, at its height, and ends with the way.
 assert.ok(Math.abs(start + run * count - from) < 0.01 && Math.abs(from + length - total) < 0.1);
 assert.ok(Math.abs(foot + rise * count - top) < 0.01 && Math.abs(top - 80.65) < 0.15);
 // The first riser is a step up from the paving of the landing, 0.18 m above its ground.
 const first = foot + rise - 79.68;
 assert.ok(first > 0.1 && first < 0.22, `${first}`);
});

test('The ground under the railway at Rue des Chansons keeps the shape it had', async () => {
 const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {outerHeight, sampleGrid} = await server.ssrLoadModule('/src/data/geography.ts');
  const grades = await server.ssrLoadModule('/src/ground/streetGrades.ts');
  const {trackSquare} = await server.ssrLoadModule('/src/ground/chansonsTrack.ts');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  grades.indexGrades(g.roads);
  const at = (x, z) => sampleGrid(g.terrain, x, z, true);
  // The coarse square as two triangles, their diagonal from south-west to north-east.
  const facets = (x, z) => {
   const u = Math.floor((x + 10) / 20) * 20 - 10,
    v = Math.floor((z + 10) / 20) * 20 - 10,
    a = (x - u) / 20,
    b = (z - v) / 20,
    [p, q, r, s] = [at(u, v), at(u + 20, v), at(u, v + 20), at(u + 20, v + 20)];
   return a + b < 1 ? p + a * (q - p) + b * (r - p) : s + (1 - a) * (r - s) + (1 - b) * (q - s);
  };
  const track = g.rails.find(r => r.some(([x, z]) => x === -2380.55 && z === 619.42));
  let points = 0,
   sag = 0;
  for (let i = 1; i < track.length; i++) {
   const [x, z] = track[i - 1],
    [a, b] = track[i],
    l = Math.hypot(a - x, b - z);
   for (let d = 0; d < l; d++)
    for (const s of [-1.3, 0, 1.3]) {
     const u = x + (d * (a - x) - s * (b - z)) / l,
      v = z + (d * (b - z) + s * (a - x)) / l;
     if (u < -2450 || u > -2262 || !grades.hasGrade(u, v)) continue;
     // Squares refined before these grades were interpolated between their corners.
     const before = trackSquare(u, v) ? facets(u, v) : at(u, v);
     points++;
     sag = Math.max(sag, Math.abs(at(u, v) - before));
     assert.ok(Math.abs(outerHeight(g, u, v, true) - before) < 0.011, `${u}, ${v}`);
    }
  }
  assert.ok(points > 400, `${points}`);
  assert.ok(sag > 0.5, 'Interpolated between corners, the bank would sag');
 } finally {
  await server.close();
 }
});

test('Chemin des Péreuses falls towards the footway at its lower corner', () => {
 // Held level at the survey of its centre, the street kept its downhill kerb
 // up to 58 cm above the footway. It now takes the cross slope of the ground.
 const street = way(32018127),
  {points, rim} = street;
 assert.equal(rim.length, points.length);
 for (const [x, z] of [
  [-2001.6, 182.7],
  [-2004.6, 182.8],
  [-2007.6, 183]
 ]) {
  const {i, t, along} = nearest(street, x, z),
   held = rim[i - 1] + t * (rim[i] - rim[i - 1]),
   north = s => graded(x - s * along[1], z + s * along[0], 95);
  // The kerb runs 2.63 m from the centre, the footway about 5.5 m.
  const kerb = Math.max(held, north(2.63));
  assert.ok(held < north(0), `${x}: held at ${held}, over the ground at ${north(0)}`);
  assert.ok(kerb - north(5.5) < 0.4, `${x}: ${kerb} is too high over the footway at ${north(5.5)}`);
 }
 // The walkway on the wall (86922715) still meets the street at its own height.
 assert.equal(rim[5], 93.96);
 assert.equal(way(86922715).rim.at(-1), 94);
});
