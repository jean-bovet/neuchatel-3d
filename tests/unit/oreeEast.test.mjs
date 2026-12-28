import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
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
  [2413, -1634.9, 23.11],
  [2425.8, -1642.1, 22.48]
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
 assert.equal(grade.length, 1);
 assert.equal(grade[0][0], 296);
 assert.ok(length(points) - grade[0][0] < 40);
});
