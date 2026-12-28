import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const length = points =>
 points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
indexGrades(roads);

// Points on the mapped lines with their swissALTI3D height above 429 m LN02 (2021).
const survey = {
 'Rue de Sainte-Hélène': [
  [2165.4, -1769, 81.1],
  [2135.3, -1729.1, 75.36],
  [2115.5, -1673.3, 67.7],
  [2106.8, -1624, 62.29],
  [2238.6, -1872.9, 87.25],
  [2208.3, -1821.1, 86.37],
  [2190.2, -1804, 85.03]
 ],
 'Rue de l’Orée': [
  [2094.2, -1741, 86.01],
  [2037.5, -1684.6, 86.95],
  [1961, -1620.5, 88.73],
  [1890.1, -1551.4, 88.39],
  [1783.9, -1495.4, 87.47],
  [2174.8, -1794.7, 84.55],
  [2145.6, -1775.4, 85.36],
  [2120.7, -1758.8, 85.7],
  [1658.7, -1448, 86.7],
  [1694.5, -1465.8, 86.79],
  [1727.9, -1475.5, 86.97],
  [1752.1, -1481, 87.1]
 ],
 'Avenue du Vignoble': [
  [2118.8, -1606.6, 59.23],
  [2158.5, -1651.6, 60.62],
  [2212.3, -1710.8, 64.31],
  [2244.6, -1746.3, 67.16],
  [2262.8, -1766.3, 68.78],
  [2326.5, -1835.4, 74.41],
  [2334.7, -1844.2, 75.09],
  [2374, -1886.7, 78.68]
 ],
 'Rue Frédéric-Carl-de-Marval': [
  [2407.9, -1631.2, 23.43],
  [2413, -1634.9, 23.11],
  [2425.8, -1642.1, 22.48],
  [2434.5, -1643.4, 22.46]
 ],
 'Service road below the avenue': [
  [2242.3, -1762.2, 68.78],
  [2249, -1764, 68.43]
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

test('Orée and Sainte-Hélène are level across and share one height where they meet', () => {
 // Middle of a straight leg, 2.2 m to each side of the centre.
 for (const [id, i] of [
  [32046759, 3],
  [32046759, 10],
  [1067613136, 3],
  [1067613138, 1],
  [1081551259, 3]
 ]) {
  const [a, b] = way(id).points.slice(i - 1, i + 1),
   l = Math.hypot(b[0] - a[0], b[1] - a[1]),
   [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
   side = s => graded(x - (s * (b[1] - a[1])) / l, z + (s * (b[0] - a[0])) / l, 80 + 2 * s);
  assert.ok(Math.abs(side(2.2) - side(-2.2)) < 0.15, `${id}: ${side(2.2) - side(-2.2)}`);
 }
 // Both ways need a rim at a joint, or the paving steps by 6.5 cm there.
 const rims = {};
 for (const id of [32046758, 32046759, 1067613136, 1067613138, 1081551259, 373752973, 691236303, 32736203]) {
  const {points, rim} = way(id);
  assert.equal(rim.length, points.length, String(id));
  for (const k of [0, points.length - 1]) {
   rims[points[k]] ??= rim[k];
   assert.equal(rims[points[k]], rim[k], `${id} at ${points[k]}`);
  }
 }
});

test('The avenue leaves its foot tunnel on the old ground', () => {
 const {points, grade} = way(373752973);
 assert.equal(grade.length, 1);
 // The tunnel crosses 275 m from the start, and the grade ends 13 m before it.
 assert.ok(grade[0][0] + 10 * (grade[0].length - 2) <= 265);
 assert.ok(length(points) > 300);
});

test('Marval keeps clear of the railway until its last bend', () => {
 const {points, grade} = way(37300260);
 // One run round the bend. From 130 to 251 m the street lies within 10 m of the
 // main line and takes no grade.
 assert.equal(grade.length, 1);
 const [from, , ...steps] = grade[0],
  to = Math.min(from + 10 * steps.length, length(points));
 assert.equal(from, 296);
 assert.ok(length(points) - from < 40);
 assert.ok(to > 329 && to <= length(points), String(to));
 const track = railFeatures.flatMap(({points: line}) => line.slice(1).map((b, i) => [line[i], b]));
 for (const {d, x, z} of along(points, from, to))
  for (const [a, b] of track) {
   const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))),
    clear = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
   assert.ok(clear > 10, `${d.toFixed(1)} m along: ${clear} m from the track`);
  }
});

// Samples every 25 cm along part of a way: distance, place, direction, segment and share of it.
function* along(points, from, to) {
 let start = 0;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   dx = points[i][0] - x,
   dz = points[i][1] - z,
   l = Math.hypot(dx, dz);
  for (let s = 0; s < l; s += 0.25)
   if (start + s >= from && start + s <= to)
    yield {d: start + s, x: x + (dx * s) / l, z: z + (dz * s) / l, nx: -dz / l, nz: dx / l, i, t: s / l};
  start += l;
 }
}

test('Paths beside these streets never lie under the ground', () => {
 // Way, stretch in metres and half its paved width. The paving lies 10 cm
 // above the higher of the ground and the rim at each edge.
 for (const [id, from, to, half] of [
  [236115086, 8, 26, 0.68],
  [45067958, 1387, 1433, 0.68],
  [1482503773, 883, 906, 0.8],
  [1482503773, 1367, 1428, 0.8]
 ]) {
  const {points, rim} = way(id);
  for (const {d, x, z, nx, nz, i, t} of along(points, from, to))
   for (const coarse of [-2, 2]) {
    const level = rim[i - 1] + t * (rim[i] - rim[i - 1]);
    for (const side of [-half, -half / 2, 0, half / 2, half]) {
     const ground = graded(x + side * nx, z + side * nz, level + coarse);
     assert.ok(ground < level + 0.1, `${id} at ${d.toFixed(1)} m: ground ${ground}, rim ${level}`);
    }
   }
 }
});

test('Those paths keep to the survey and are level across', () => {
 // Way, distance and surveyed height, then the largest difference allowed.
 // The trail and the path run down early to pass clear of the kerb.
 for (const [id, at, height, margin] of [
  [236115086, 10, 87.66, 0.35],
  [236115086, 17, 89.62, 0.75],
  [236115086, 24, 90.58, 0.2],
  [1236015864, 12, 86.92, 0.45],
  [1236015864, 20, 89.84, 0.65],
  [1236015864, 30, 92.65, 0.2],
  [45067958, 1391, 92.48, 0.2],
  [45067958, 1400, 91.32, 0.2],
  [45067958, 1409, 90.38, 0.6],
  [1482503773, 885, 87.08, 0.2],
  [1482503773, 895, 87.14, 0.2],
  [1482503773, 905, 87.18, 0.2],
  [1482503773, 1385, 85.56, 0.2],
  [1482503773, 1410, 85.08, 0.2],
  [1482503773, 1420, 84.79, 0.2]
 ]) {
  const [{x, z, nx, nz}] = along(way(id).points, at, at + 0.3),
   level = s => graded(x + s * nx, z + s * nz, height);
  assert.ok(Math.abs(level(0) - height) < margin, `${id} at ${at} m: ${level(0)} for ${height}`);
  assert.ok(Math.abs(level(0.6) - level(-0.6)) < 0.3, `${id} at ${at} m: tilt ${level(0.6) - level(-0.6)}`);
 }
});

test('The rims of those paths end before the asphalt they meet', () => {
 const {points, rim} = way(1482503773);
 const paved = [];
 for (const {d, i} of along(points, 0, length(points))) if (rim[i - 1] && rim[i]) paved.push(d);
 // The same footway also runs on the western wall for its first 150 m.
 const walls = [
  [0, 150.35],
  [881, 908],
  [1365, 1431]
 ];
 for (const [a, b] of walls) assert.ok(paved.some(d => d >= a && d < b));
 assert.ok(paved.every(d => walls.some(([a, b]) => d >= a && d < b)));
 // The trail ends at the kerb of Orée, 1434 m along it.
 const trail = way(45067958);
 assert.ok(length(trail.points.slice(0, trail.rim.length)) < 1434.5);
});

test('Way 1589598870 of Marval keeps the coarse ground', () => {
 assert.equal(way(1589598870).grade, undefined);
});
