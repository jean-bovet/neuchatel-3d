import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const footway = way(131624575),
 steps = way(1594701503);
const length = ([a, b], [c, d]) => Math.hypot(c - a, d - b);
// Point at a distance along a way, and a unit vector across it.
function station({points}, d) {
 for (let i = 1; ; i++) {
  const [a, b] = points[i - 1],
   l = length(points[i - 1], points[i]),
   t = d / l;
  if (t <= 1 || i === points.length - 1) {
   const u = points[i][0] - a,
    v = points[i][1] - b;
   return {x: a + t * u, z: b + t * v, nx: -v / l, nz: u / l};
  }
  d -= l;
 }
}

test('The footway above Rue du Suchiez follows the survey down to its steps', () => {
 indexGrades(roads);
 // Distance along it and swissALTI3D height above 429 m LN02 (2021, 0.5 m grid).
 // From the bend the ground falls away under the lower edge, which its rim holds.
 for (const [d, height] of [
  [24, 99.29],
  [28, 98.61],
  [32, 97.81],
  [36, 97.0]
 ])
  for (const s of d < 30 ? [-1, 0, 1] : [-1, 0]) {
   const {x, z, nx, nz} = station(footway, d);
   const h = graded(x + s * nx, z + s * nz, 100);
   assert.ok(Math.abs(h - height) < 0.3, `${d} m along, ${s} m across: ${h}`);
  }
});

test('Its last leg is held at the head of the steps', () => {
 const {points, rim} = footway;
 assert.equal(rim.length, points.length);
 assert.deepEqual(points.at(-1), steps.points[0]);
 // Survey at the bend and at the head. The other values lie far below the ground.
 assert.ok(Math.abs(rim.at(-2) - 98.45) < 0.2 && Math.abs(rim.at(-1) - 96.27) < 0.1);
 assert.ok(rim.slice(0, -2).every(h => h < 90));
});

test('The steps climb from the pavement to the footway by even risers', () => {
 assert.equal(steps.flights.length, 1);
 const [segment, start, run, count, foot, rise] = steps.flights[0];
 assert.equal(segment, 1);
 // Counted from the lower end: the last tread meets the end of the footway.
 assert.ok(Math.abs(start + run * count - length(...steps.points)) < 0.02);
 assert.ok(Math.abs(foot + rise * count - (footway.rim.at(-1) + 0.1)) < 0.02);
 assert.ok(rise > 0.14 && rise < 0.19 && run > 0.25);
});

test('Neither way moves the ground under Rue du Suchiez', () => {
 const bare = roads.map(r => (r === footway ? {...r, grade: undefined} : r)),
  streets = [43967213, 1333517363, 334752469].map(way),
  sample = () =>
   streets.flatMap(street => {
    const out = [];
    for (let d = 0; d < 60; d++)
     for (const s of [-2.63, 0, 2.63]) {
      const {x, z, nx, nz} = station(street, d);
      out.push(graded(x + s * nx, z + s * nz, 90));
     }
    return out;
   });
 indexGrades(bare);
 const before = sample();
 indexGrades(roads);
 sample().forEach((h, i) => assert.ok(Math.abs(h - before[i]) < 0.01, `sample ${i}: ${before[i]} to ${h}`));
});
