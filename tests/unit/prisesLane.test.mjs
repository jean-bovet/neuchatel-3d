import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const lane = way(803029215);

// The upper lane of Chemin des Prises in Peseux, west of longitude 6.89°.
test('The upper lane of Chemin des Prises joins the streets it meets', () => {
 assert.equal(roads.filter(r => r.id === 803029215).length, 1);
 const nodes = lane.points.map(String);
 const trembley = way(114189353).points.map(String);
 assert.ok(trembley.includes(nodes[0]));
 assert.ok(nodes.includes(String(way(983018543).points[0])));
 // The path that weaves across the edge of the model stays out.
 assert.equal(way(803029214), undefined);
});

test('The level strip of each surveyed run stays inside the ground', () => {
 // streetGrades.ts drops a leg whose reach passes the edge at x = -2990.
 const dist = [0];
 lane.points.forEach((p, i) => {
  if (i) dist.push(dist[i - 1] + Math.hypot(p[0] - lane.points[i - 1][0], p[1] - lane.points[i - 1][1]));
 });
 const at = d => {
  const i = Math.max(
    1,
    dist.findIndex(v => v >= d)
   ),
   t = (d - dist[i - 1]) / (dist[i] - dist[i - 1]);
  return lane.points[i - 1][0] + t * (lane.points[i][0] - lane.points[i - 1][0]);
 };
 lane.grade.forEach(([start, ...steps], k) => {
  const end = Math.min(dist.at(-1), start + 10 * (steps.length - 1));
  for (let d = start; d <= end; d += 0.25) assert.ok(at(d) - lane.shelf[k] - 3.5 >= -2990, `run ${k} at ${d} m`);
 });
});

test('The lane carries a height at every point, close to its surveyed grade', () => {
 assert.equal(lane.rim.length, lane.points.length);
 const levels = new Map();
 for (const [start, ...steps] of lane.grade) {
  let h = 0;
  steps.forEach((s, i) => {
   const d = start + 10 * i,
    level = (h += s) / 10;
   // Runs meet at the same height.
   if (levels.has(d)) assert.equal(levels.get(d), level);
   levels.set(d, level);
  });
 }
 let d = 0;
 lane.points.forEach((p, i) => {
  if (i) d += Math.hypot(p[0] - lane.points[i - 1][0], p[1] - lane.points[i - 1][1]);
  const from = Math.floor(d / 10) * 10,
   t = (d - from) / 10,
   level = levels.get(from) * (1 - t) + (levels.get(from + 10) ?? 0) * t;
  assert.ok(lane.rim[i] < level && lane.rim[i] > level - 0.25, `${lane.rim[i]} at ${d.toFixed(1)} m`);
 });
});
