import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {
 bed,
 blocked,
 deckParts,
 inWell,
 roofBays,
 stationFloor,
 stationOpening,
 stationPass,
 stationWays
} from '../../src/roads/stationPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
// Walk a mapped way as a pedestrian camera and return the last floor.
function walk(points, from, step = 0.25) {
 let previous = from;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  for (let k = 0; k <= 100; k++) {
   const p = [x + ((a - x) * k) / 100, z + ((b - z) * k) / 100];
   const h = stationFloor(p[0], previous + 1.8, p[1]);
   assert.ok(h !== undefined && Math.abs(h - previous) < step, p + ' at ' + h + ' after ' + previous);
   previous = h;
  }
 }
 return previous;
}

test('The station subway stays level under the tracks and reaches every platform and the street', () => {
 assert.equal(walk(way(1505092668).slice(1), 46.6), 46.6);
 for (const id of [1505107122, 1505107123, 1505107124, 1505508728])
  assert.ok(Math.abs(walk(way(id), 46.6) - 46.6) < 0.05, String(id));
 for (const id of [579951163, 579951165, 579951167, 579951157, 579951159, 579951161]) {
  assert.ok(stationWays.includes(id));
  const points = way(id).slice();
  if (!(stationFloor(points[0][0], 48, points[0][1]) < 46.8)) points.reverse();
  assert.ok(Math.abs(walk(points, 46.6) - 50.915) < 0.1, String(id));
 }
 assert.ok(Math.abs(walk(way(32078637), 46.6) - 53.2) < 0.01);
 assert.ok(Math.abs(walk(way(1222102214).slice(0, 2), 46.6) - 50.1) < 0.01);
});

test('The street steps and the ramp follow the measured court', () => {
 const angle = Math.atan2(67.3, 135.7),
  at = (u, v) => [540 + Math.cos(angle) * u + Math.sin(angle) * v, -694 - Math.sin(angle) * u + Math.cos(angle) * v],
  floor = (u, v = -55.3) => stationFloor(at(u, v)[0], 0, at(u, v)[1]) + 429;
 // swissALTI3D 0.5 m, 2021, metres LN02 along the court: station, height.
 for (const [u, h] of [
  [-48, 478.97],
  [-30, 477.72],
  [-10, 476.42],
  [2, 475.61],
  [10.6, 475.61],
  [13.4, 476.6],
  [16.6, 477.82],
  [19.4, 479.03],
  [22.2, 480.09],
  [25, 481.27],
  [28.2, 482.21]
 ])
  assert.ok(Math.abs(floor(u) - h) < 0.2, u + ' at ' + floor(u) + ' against ' + h);
 // The head landing carries on to the pavement and stops there.
 assert.ok(Math.abs(floor(28.4, -58.9) - 482.2) < 0.001);
 assert.equal(stationFloor(...[at(28.4, -59.1)[0], 0, at(28.4, -59.1)[1]]), undefined);
 assert.equal(stationFloor(...[at(26, -57.5)[0], 0, at(26, -57.5)[1]]), undefined);
});

test('Trains and surface cameras stay above the bore', () => {
 for (const {points} of railFeatures)
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [a, b] = points[i];
   if (Math.min(x, a) > 600 || Math.max(x, a) < 450) continue;
   for (let k = 0; k <= 200; k++)
    assert.equal(stationFloor(x + ((a - x) * k) / 200, 51.83, z + ((b - z) * k) / 200), undefined);
  }
 const [x, z] = way(1505092668)[4];
 assert.equal(stationFloor(x, 51.83, z), undefined);
 assert.equal(stationFloor(x, 48.4, z), 46.6);
});

test('Platforms, ballast and terrain open only over the stairs and ramps', () => {
 assert.equal(stationOpening.split('discard').length - 1, 5);
 assert.ok(!/NaN|undefined/.test(stationOpening));
 for (const v of [-16.4, -31.04, -45.32])
  for (const [a, b, thin] of deckParts(-101, 101, v)) {
   assert.ok(b > a);
   assert.equal(inWell(a + 0.01, v) || inWell(b - 0.01, v) || inWell((a + b) / 2, v), false);
   assert.equal(thin === 1, a > 0 && b < 30);
  }
 // The ballast is continuous under every track and stops short of each well.
 assert.equal(bed.filter(([a, b]) => a === -105 && b === 105).length, 4);
 const faces = [];
 const mesh = stationPass({height: () => 50}, (...p) => faces.push(p));
 assert.equal(mesh.name, 'Gare · Passage');
 const y = mesh.geometry.getAttribute('position');
 assert.ok(Math.abs(y.getY(4) - y.getY(0) - 2.6) < 0.001);
 // 26 risers to each island and 42 to the street.
 const risers = faces.filter(
  ([a, b, c, d]) => a[0] === d[0] && a[1] === b[1] && c[1] - a[1] > 0.14 && c[1] - a[1] < 0.17
 );
 assert.equal(risers.length, 3 * 26 + 42);
});

test('No roof post or shelter stands in a well or within 3 m of its head', () => {
 // Roof limits and island offsets of garePlatforms.ts, with the mapped well ends.
 for (const [start, end, v, stairs, ramp, count] of [
  [-69.74, 81.77, -16.4, -7.95, 46.5, 5],
  [-70.11, 82.11, -31.04, -7, 43.4, 6],
  [-23.86, 82.09, -45.32, -6, 42.3, 4]
 ]) {
  const {posts, shelters} = roofBays(start, end, v);
  const single = posts.filter(u => !blocked(u, u, v));
  // A post at a well is drawn as a pair 1.5 m either side, beyond the 1.3 m well.
  assert.ok(posts.length - single.length >= 3);
  for (const u of single) {
   assert.equal(inWell(u, v), false);
   assert.ok(u < stairs - 3 || u > ramp + 3 || (u > stairs + 5 && u < ramp - 20), u + ' on ' + v);
  }
  assert.equal(shelters.length, count);
  for (const [i, b] of shelters.entries()) {
   assert.ok(b - 1.85 > start && b + 1.85 < end);
   for (let u = b - 1.85; u <= b + 1.85; u += 0.05) assert.equal(inWell(u, v), false, b + ' on ' + v);
   assert.ok(b + 1.85 <= stairs - 3 || b - 1.85 >= ramp + 3 || (b > stairs && b < ramp), b + ' on ' + v);
   assert.ok(single.every(u => Math.abs(u - b) >= 2.15));
   if (i) assert.ok(b - shelters[i - 1] > 5);
  }
 }
});

test('The court walls reach below and above the graded terrain along their whole length', () => {
 const {terrain: t} = JSON.parse(readFileSync('public/data/terrain-core.json'));
 const angle = Math.atan2(67.3, 135.7),
  C = Math.cos(angle),
  S = Math.sin(angle);
 // The station grade of gare.ts: level tracks, blending into the survey over a few metres.
 const heights = t.heights.map((h, i) => {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) - 540,
   z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) + 694;
  const along = x * C - z * S,
   across = x * S + z * C;
  const blend = Math.min(1, (112 - Math.abs(along)) / 9, (-across - 2) / 4, (53 + across) / 5);
  return (blend > 0 ? h + (479.03 - h) * blend : h) - 429;
 });
 const height = (x, z) => {
  const u = ((x - t.minX) / t.width) * (t.columns - 1),
   v = ((z - t.minZ) / t.depth) * (t.rows - 1);
  const col = Math.floor(u),
   row = Math.floor(v),
   a = u - col,
   b = v - row,
   i = row * t.columns + col,
   j = i + t.columns;
  return a + b <= 1
   ? heights[i] * (1 - a - b) + heights[i + 1] * a + heights[j] * b
   : heights[j + 1] * (a + b - 1) + heights[i + 1] * (1 - b) + heights[j] * (1 - a);
 };
 assert.ok(Math.abs(height(540, -720) - 50.03) < 0.01);
 const faces = [];
 stationPass({height}, (...p) => faces.push(p.slice(0, 4)));
 const walls = new Map();
 for (const points of faces) {
  const across = points.map(([x, , z]) => S * (x - 540) + C * (z + 694));
  for (const v of [-56.9, -53.7]) {
   if (!across.every(a => Math.abs(a - v) < 0.001)) continue;
   for (const [x, y, z] of points) {
    const key = v + ' ' + (C * (x - 540) - S * (z + 694)).toFixed(2);
    const [low, high] = walls.get(key) ?? [Infinity, -Infinity];
    walls.set(key, [Math.min(low, y), Math.max(high, y), height(x, z)]);
   }
  }
 }
 assert.ok(walls.size > 40, String(walls.size));
 for (const [key, [low, high, ground]] of walls) {
  assert.ok(low <= ground - 0.29, key + ' foot ' + low + ' over ' + ground);
  assert.ok(high >= ground + 0.9, key + ' top ' + high + ' at ' + ground);
 }
});
