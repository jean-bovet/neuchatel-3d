import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {coastline} from '../../src/history/shore/coast.ts';
import {opening} from '../../src/history/streets/early.ts';
import {bounded, routeEvidence} from '../../src/history/streets/evidence.ts';

const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
const observations = [
 [1885, 119, 39350388],
 [1905, 185, 35431604, 1125608208],
 [1935, 497, 32538643, 32538647, 43860911, 56129663, 1188025252],
 [
  1946, 1410, 43922516, 865754595, 111648395, 111648398, 373750006, 272460662, 45898875, 363766837, 33282302,
  1036979080, 1036979081, 1036979082, 1036979084, 1036979085, 1036979086, 1036979087, 948727032, 980650100, 464080265,
  221351397, 214802701, 111648397, 32018573
 ]
];

test('the three street windows overlap and each retains unresolved ways', () => {
 const added = new Set(observations.flatMap(row => row.slice(2)));
 const unique = new Set();
 for (const [left, top, right, bottom, total, before, after] of [
  // Ruelle Bellevaux is resolved from the first frame. See docs/history-1769.md.
  [-450, -500, 220, 220, 525, 380, 365],
  [220, -500, 840, 220, 284, 237, 226],
  [840, -800, 1450, 0, 212, 185, 178]
 ]) {
  const roads = g.roads.filter(
   w =>
    !w.tunnel &&
    !['motorway', 'motorway_link', 'platform', 'bus_stop', 'construction'].includes(w.kind) &&
    w.points.some(([x, z]) => left <= x && x < right && top <= z && z < bottom)
  );
  assert.equal(roads.length, total);
  const candidates = roads.filter(w => added.has(w.id) || opening(w) === undefined);
  assert.equal(candidates.length, before);
  assert.equal(candidates.filter(w => opening(w) === undefined).length, after);
  for (const w of candidates) unique.add(w.id);
 }
 assert.equal(unique.size, 784);
 assert.equal(added.size, 31);
 for (const id of added) assert.ok(unique.has(id));
 // Junction forks, garden access under a roof, parallel walks and later fill.
 // Rue du Régional shows on frame 261, but its 6 m strip would clip a roof.
 // Petit-Pontarlier and Fornel are read too, and wait for a strip that
 // follows their walled banks.
 for (const id of [
  865754585, 865754591, 1036979083, 785146795, 106943610, 785171820, 32538930, 27654156, 32148543, 26699603
 ]) {
  assert.ok(unique.has(id));
  assert.equal(opening(g.roads.find(w => w.id === id)), undefined);
 }
});

test('short links follow the registered openings and meet the dated roads at shared vertices', () => {
 const way = id => g.roads.find(w => w.id === id);
 // Approximate local picks on frames 283 and 262, independent of the OSM vertices.
 for (const [id, a, b, x, z, u, v] of [
  [1188025252, 26700046, 1125608208, 57.6, 173, 58.4, 182.2],
  [980650100, 170086740, 373750006, -329, -371, -322.6, -362]
 ]) {
  const {points} = way(id);
  for (const road of [a, b]) {
   assert.ok(opening(way(road)) <= opening(way(id)));
   assert.ok(way(road).points.some(([e, s]) => points.some(([p, q]) => p === e && q === s)));
  }
  const [first, last] = [points[0], points.at(-1)];
  assert.ok(Math.hypot(first[0] - x, first[1] - z) < 2);
  assert.ok(Math.hypot(last[0] - u, last[1] - v) < 2);
  for (const [p, q] of points) {
   const t = (q - z) / (v - z);
   assert.ok(Math.abs(p - (x + t * (u - x))) < 2);
  }
 }
 for (const id of [111648400, 47800796, 203326959, 1594044799, 1007350548]) {
  assert.equal(opening(way(id)), undefined);
 }
});

test('observation bounds cover whole dry corridors including both edges', () => {
 const {formed} = coastline(g.water);
 const widths = {primary: 10, residential: 6, unclassified: 5, footway: 2, steps: 1.8};
 for (const [year, metres, ...ids] of observations) {
  let length = 0;
  for (const id of ids) {
   const w = g.roads.find(way => way.id === id);
   assert.equal(opening(w), year);
   assert.equal(routeEvidence(w), bounded, 'Map or aerial observation for way ' + id);
   assert.equal(opening({...w, id: 0}), undefined);
   const half = widths[w.kind] / 2;
   assert.ok(half && !w.width && !w.bridge);
   for (const [i, [x, z]] of w.points.slice(1).entries()) {
    const [a, b] = w.points[i];
    const d = Math.hypot(x - a, z - b);
    length += d;
    const steps = Math.ceil(d);
    for (let j = 0; j <= steps; j++) {
     for (const offset of [-half, 0, half]) {
      const u = a + ((x - a) * j) / steps - ((z - b) * offset) / d;
      const v = b + ((z - b) * j) / steps + ((x - a) * offset) / d;
      assert.ok(formed(u, v) < (year === 1946 ? 1926 : year - 1), String(id));
     }
    }
   }
  }
  assert.equal(Math.round(length), metres);
 }
});
