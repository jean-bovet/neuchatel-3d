import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';
import {berthoudesWall} from '../../src/roads/berthoudesWall.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// Place and raised height of a street, metres along it.
function along({points, rim}, d) {
 let i = 1,
  from = 0,
  length;
 for (; ; i++, from += length) {
  length = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  if (d <= from + length || i === points.length - 1) break;
 }
 const t = (d - from) / length,
  mix = (a, b) => a + t * (b - a);
 return [
  ...[0, 1].map(k => mix(points[i - 1][k], points[i][k])),
  rim?.[i] === undefined ? undefined : mix(rim[i - 1], rim[i])
 ];
}

// Way, then metres along it and the swissALTI3D 2021 height above 429 m LN02
// (0.5 m grid, median within 2 m).
const surveyed = {
 'Rue de la Dîme beside the railway': [37210695, [20, 50.01], [50, 47.74], [75, 47.97], [95, 48.86]],
 'Rue de la Dîme, upper bend': [1250273052, [140, 76.26], [160, 76.47], [170, 76.58]],
 'Rue de la Dîme at the model edge': [375148978, [20, 49.07], [40, 48.97]],
 'Rue des Berthoudes': [37139675, [578, 66.6], [600, 66.62], [655, 65.56]],
 'Footway above Rue des Berthoudes': [1590066071, [30, 72.14], [40, 71.37], [50, 70.72], [62, 70.2], [75, 70.2]],
 'Rue du Vully': [40188661, [20, 108.9], [30, 108.75], [60, 107.81]],
 'Rue des Vignolants': [51572427, [20, 30.19], [30, 30.48], [50, 32.04]],
 'Lane off Rue de la Dîme': [48753577, [20, 78.84], [40, 80.78]],
 'Lane above Rue des Berthoudes': [1590066065, [55, 71.7], [66, 70.95]],
 'Lane beside Rue des Berthoudes': [1590066074, [4, 65.1], [10, 65.0]]
};
for (const [name, [id, ...heights]] of Object.entries(surveyed))
 test(`${name} follows the survey`, () => {
  for (const [d, height] of heights) {
   const [x, z, rim] = along(way(id), d);
   // Starting 3 m off shows that the ground is held, not just left alone.
   const ground = graded(x, z, height + 3);
   assert.ok(Math.abs(ground - height) < 0.3, `ground at ${d} m: ${ground}`);
   // A raised profile must not lift the asphalt off that ground.
   if (rim !== undefined) assert.ok(rim < height + 0.4, `raised profile at ${d} m: ${rim}`);
  }
 });

test('The footway above Rue des Berthoudes reaches the street by its steps', () => {
 const path = way(1590066071),
  steps = way(-1590066071),
  [street, foot, top] = steps.points;
 assert.equal(steps.kind, 'steps');
 assert.ok(path.points.some(p => String(p) === String(top)));
 // Its wall goes on under the flights, to their foot.
 assert.deepEqual(path.points.at(-1), foot);
 // The steps start on the centre line of Rue des Berthoudes.
 const {points} = way(37139675);
 const off = Math.min(
  ...points.slice(1).map(([x, z], i) => {
   const [a, b] = points[i],
    dx = x - a,
    dz = z - b;
   const t = Math.max(0, Math.min(1, ((street[0] - a) * dx + (street[1] - b) * dz) / (dx * dx + dz * dz)));
   return Math.hypot(a + t * dx - street[0], b + t * dz - street[1]);
  })
 );
 assert.ok(off < 0.05, `${off} m from the street`);
 // swissALTI3D: 66.0 m at the foot, 70.2 m at the top.
 const [lower, landing, upper] = steps.flights.map(([, , , n, from, rise]) => from + n * rise);
 assert.ok(Math.abs(steps.flights[0][4] - 66) < 0.3);
 assert.ok(landing - lower < 0.2 && Math.abs(upper - 70.2) < 0.3, `${lower} ${landing} ${upper}`);
 const last = steps.flights.at(-1);
 assert.ok(last[1] + last[2] * last[3] < Math.hypot(top[0] - foot[0], top[1] - foot[1]));
 // The wall top does not lift the street below it.
 assert.ok(Math.abs(graded(2829.69, -2101.15, 69) - 66.3) < 0.3);
});

test('Rue de la Dîme leaves the edge of the model on the ground of the region', () => {
 for (let z = -2140; z <= -2090; z += 2) assert.equal(graded(2990, z, 45), 45);
});

test('Rue des Berthoudes holds each height once', () => {
 const starts = way(37139675).grade.map(([start]) => start);
 assert.deepEqual(starts, [15, 533]);
});

// Ground of the fine squares, metres along Rue des Berthoudes and to its north.
const wall = (along, north, bank = 68) => {
 const x = 2806.61 + 0.847 * along - 0.5317 * north,
  z = -2086.66 - 0.5317 * along - 0.847 * north;
 const level = (x, z) => graded(x, z, bank);
 return berthoudesWall[0].shape(x, z, level(x, z), level);
};

test('The ground is level from Rue des Berthoudes to the foot of its wall', () => {
 for (let along = 28; along <= 57; along++) {
  const street = wall(along, 0);
  // The footway is 1.6 m wide on an axis 6 to 7.6 m from the street.
  for (let north = 0; north <= 5.2; north += 0.4) {
   const ground = wall(along, north);
   assert.ok(Math.abs(ground - street) < 0.03, `${along} m along, ${north} m north: ${ground}, street ${street}`);
  }
 }
 // swissALTI3D: 66.3 m at the west end of the wall, 65.7 m by the steps.
 assert.ok(Math.abs(wall(28, 5) - 66.3) < 0.2 && Math.abs(wall(55, 5) - 65.7) < 0.2);
});

test('The ground rises under the footway, never in front of its wall', () => {
 const {points, rim} = way(1590066071);
 for (let i = 4; i < 8; i++) {
  const [a, b] = points[i - 1],
   dx = points[i][0] - a,
   dz = points[i][1] - b,
   length = Math.hypot(dx, dz);
  // 0.7 m either side of the axis, half way along each leg.
  const at = side => {
   const x = a + dx / 2 + (side * dz) / length,
    z = b + dz / 2 - (side * dx) / length;
   const level = (x, z) => graded(x, z, 70);
   return berthoudesWall[0].shape(x, z, level(x, z), level);
  };
  const [low, high] = [at(-0.7), at(0.7)].sort((p, q) => p - q);
  assert.ok(low < 66.4, `leg ${i} front ${low}`);
  assert.ok(high > 69.5 && high < rim[i] + 0.1, `leg ${i} back ${high}`);
 }
});

test('The fine squares leave the south side of the street and the far bank alone', () => {
 for (const {minX, minZ, width, depth, columns, rows, open} of berthoudesWall) {
  assert.deepEqual([(minX + 2990) % 20, (minZ + 2490) % 20, width % 20, depth % 20], [0, 0, 0, 0]);
  assert.equal((columns - 1) / width, (rows - 1) / depth);
  assert.equal(open, false);
  // Rue de la Dîme passes below, through this square of the outer ground.
  assert.ok(minX + width <= 2850 || minZ + depth <= -2110);
 }
 // They meet along 20 m, with the same points.
 const [west, east] = berthoudesWall;
 assert.equal(west.minZ, east.minZ + east.depth);
 assert.equal((east.minX - west.minX) % (west.width / (west.columns - 1)), 0);
 for (const x of [2830, 2840, 2850]) assert.ok(west.shared(x, west.minZ) && east.shared(x, west.minZ));
 assert.ok(!west.shared(2829, west.minZ) && !east.shared(2851, west.minZ) && !west.shared(2850, -2100));
 const level = () => 1;
 for (const [x, z] of [
  [2829, -2100],
  [2850, -2095],
  [2835, -2128],
  [2855, -2128],
  [2812, -2108]
 ])
  assert.equal(berthoudesWall[0].shape(x, z, 50, level), 50, `${x} ${z}`);
});
