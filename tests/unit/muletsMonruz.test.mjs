import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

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
    yield {d: start + s, x: x + (dx * s) / l, z: z + (dz * s) / l, nx: -dz / l, nz: dx / l, i, t: s / l};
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
 'Avenue des Portes-Rouges': [
  [1615.6, -1297.6, 57.91],
  [1643.1, -1309.6, 58.52],
  [1670.6, -1321.6, 58.64]
 ],
 'Rue des Fahys': [
  [1554.2, -1271.1, 54.81],
  [1572.6, -1279, 56.02],
  [1590.7, -1286.7, 57]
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
  [1585.6, -1293.9, 58.58]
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
  [173935171, 50],
  [26211760, 890],
  [32479115, 60]
 ]) {
  const [{x, z, nx, nz}] = along(way(id).points, at),
   side = s => graded(x + s * nx, z + s * nz, 40 + 2 * s);
  assert.ok(Math.abs(side(2.2) - side(-2.2)) < 0.2, `${id}: ${side(2.2) - side(-2.2)}`);
 }
});

test('The new grades stay 10 m from every track', () => {
 const track = railFeatures.flatMap(({points}) => points.slice(1).map((b, i) => [points[i], b]));
 const clear = (x, z) =>
  Math.min(
   ...track.map(([a, b]) => {
    const dx = b[0] - a[0],
     dz = b[1] - a[1],
     t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
   })
  );
 for (const [id, from, to] of [
  [47279782, 6, 146],
  [47279782, 228, 311],
  [1252325151, 0, 141],
  [43145600, 140, 267],
  [56129657, 0, 60],
  [344843975, 155, 190],
  [26211760, 863.9, 917],
  [109141993, 18.3, 52]
 ])
  for (const {d, x, z} of along(way(id).points, from, to))
   assert.ok(clear(x, z) > 10, `${id} at ${d.toFixed(1)} m: ${clear(x, z)}`);
 // Between its two ends Matthias-Hipp runs beside the track and keeps the coarse ground.
 const {grade} = way(47279782);
 for (const [start, , ...steps] of grade) assert.ok(start >= 228 || start + 10 * steps.length <= 146);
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
 // No step over 16% along either rim near the joint.
 for (const {points, rim} of [lane, side])
  for (let i = 1; i < 4; i++) {
   const run = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
   assert.ok(Math.abs(rim[i] - rim[i - 1]) / run < 0.165, `${points[i]}: ${rim[i - 1]} to ${rim[i]}`);
  }
});

test('The eastern lane has no rim, which would pull down the bridge deck it joins', () => {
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
