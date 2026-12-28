import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {easeVauseyon, joins, mouthLevel} from '../../src/roads/vauseyonJoins.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
// The lift of the network over its level, then over the ground at a join.
const LIFT = 0.115 + 0.065;

// Sections every half metre over one way, on ground that tilts across it.
function eased(id, height) {
 const {points, rim} = way(id),
  dist = [0];
 for (let i = 1; i < points.length; i++)
  dist.push(dist[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
 const at = (d, s) => {
  let i = 1;
  while (i < dist.length - 1 && d > dist[i]) i++;
  const l = dist[i] - dist[i - 1],
   t = (d - dist[i - 1]) / l,
   dx = (points[i][0] - points[i - 1][0]) / l,
   dz = (points[i][1] - points[i - 1][1]) / l;
  return {
   x: points[i - 1][0] + t * l * dx - s * dz,
   z: points[i - 1][1] + t * l * dz + s * dx,
   d,
   rim: rim[i - 1] + t * (rim[i] - rim[i - 1]),
   s
  };
 };
 const samples = [];
 for (let d = 0; d < Math.min(45, dist.at(-1)); d += 0.1) samples.push(at(d, 0));
 const flanks = new Map(),
  flank = (p, s) => {
   const key = p.d + '/' + s;
   if (!flanks.has(key)) flanks.set(key, at(p.d, 1.7 * s));
   return flanks.get(key);
  };
 const ground = {
  height: height ?? ((x, z) => at(joins[id]?.[1] ?? 0, 0).rim + 0.05 * Math.sin(x) + 0.03 * Math.cos(z))
 };
 const surface = p => p.level ?? Math.max(ground.height(p.x, p.z), p.rim) + 0.115;
 const before = samples.map(p => surface(p));
 const cuts = [[], []];
 easeVauseyon(id, samples, flank, surface, ground, cuts);
 return {samples, flank, surface, ground, before, cuts};
}

test('The three Vauseyon joins end 3 cm above the ground, right across the road', () => {
 assert.deepEqual(Object.keys(joins).map(Number), [43492372, 43967213, 86914149]);
 for (const id of Object.keys(joins).map(Number)) {
  const {samples, flank, surface, ground} = eased(id),
   p = samples.reduce((a, b) => (Math.abs(b.d - joins[id][1]) < Math.abs(a.d - joins[id][1]) ? b : a));
  for (const q of [p, flank(p, 1), flank(p, -1)]) {
   // As drawn by vertex() in network.ts. The sheet lies 1.7 cm above the ground.
   const drawn = surface(q) - 0.115 + LIFT - 0.035 * q.ease - ground.height(q.x, q.z);
   assert.ok(Math.abs(drawn - 0.03) < 0.012, `${id}: ${drawn}`);
  }
 }
});

test('Rue du Suchiez keeps its level above the join, and other ways are left alone', () => {
 const {samples, before} = eased(43967213);
 samples.forEach((p, i) => {
  if (p.d > joins[43967213][0]) assert.equal(p.level, undefined, `${p.d}: ${before[i]}`);
 });
 // Chemin des Ravières and the footway beside Rue du Suchiez.
 for (const id of [43492370, 1333517361]) {
  const {samples, cuts} = eased(id);
  assert.ok(samples.every(p => p.level === undefined && p.ease === undefined));
  assert.deepEqual(cuts, [[], []]);
 }
});

test('The two service lanes leave Chemin des Ravières in one plane', () => {
 const {points, rim} = way(43492370),
  [x, z] = points.at(-1);
 for (const id of [86914149, 43492372]) assert.deepEqual(way(id).points[0], [x, z]);
 assert.ok(Math.abs(mouthLevel(x, z, 0.105) - 0.115 - rim.at(-1)) < 0.01);
 // Where the edge of the first lane crosses the mouth of the turning one.
 // The ground drawn under that edge, metres along it. It dips at the junction.
 const bed = [
  [0, 102.47],
  [1.5, 102.73],
  [2.3, 102.827],
  [3.5, 102.897],
  [5.7, 102.9]
 ];
 const height = (px, pz) => {
  const d = Math.max(0, Math.min(5.69, (px - x) * 0.924 - (pz - z) * 0.382)),
   i = bed.findIndex(b => b[0] > d),
   [[a, h], [b, k]] = [bed[i - 1], bed[i]];
  return h + ((k - h) * (d - a)) / (b - a);
 };
 const {samples, flank, surface} = eased(86914149, height);
 const drawn = q => surface(q) - 0.035 * (q.ease ?? 0);
 for (const p of samples.filter(p => p.d < 2.4)) {
  const q = flank(p, 1);
  assert.ok(Math.abs(drawn(q) - mouthLevel(q.x, q.z, 0.105)) < 0.05, `${p.d}: ${drawn(q)}`);
 }
});

test('The first lane starts just under the end of Chemin des Ravières', () => {
 const {samples, flank, surface} = eased(86914149),
  end = way(43492370);
 const [x, z] = end.points.at(-1);
 for (const q of [samples[0], flank(samples[0], 1), flank(samples[0], -1)]) {
  const along = (q.x - x) * 0.924 - (q.z - z) * 0.382;
  assert.ok(along < -0.12 && along > -0.18, `${along}`);
 }
 const under = end.rim.at(-1) + 0.115 - surface(samples[0]);
 assert.ok(under > 0 && under < 0.02, `${under}`);
});

test('The surveyed ground of the lane stays clear of Chemin des Ravières', () => {
 const {grade, shelf} = way(86914149);
 assert.deepEqual(grade, [[4, 1030, -4, -3]]);
 // Level for 2 m, then back to the ground over 2 m: nothing at the junction.
 assert.ok(grade[0][0] >= shelf + 2);
});
