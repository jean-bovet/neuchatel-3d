import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);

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
  // One row just inside the edge of the ground at x = -2990 and one just outside.
  const x = points.map(p => p[0]).sort((a, b) => a - b);
  assert.ok(x[0] < -2990 && x[0] > -2994 && x.some(v => v > -2990 && v < -2987), String(id));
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
