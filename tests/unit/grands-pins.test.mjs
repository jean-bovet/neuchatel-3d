import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
// Walking levels in metres above 429 m LN02, from the foot to the head of a
// segment: distance from its lower end, tread depth and height of each tread.
const treads = (id, segment) =>
 way(id)
  .flights.filter(([k]) => k === segment)
  .flatMap(([, start, run, count, foot, rise]) =>
   Array.from({length: count}, (_, j) => ({d: start + run * j, run, y: foot + rise * (j + 1)}))
  )
  .sort((a, b) => a.d - b.d);
const length = (id, k) => {
 const [a, b] = way(id).points.slice(k - 1, k + 1);
 return Math.hypot(b[0] - a[0], b[1] - a[1]);
};

test('the Grands-Pins stairs climb without a gap or a high riser', () => {
 for (const [id, segment] of [
  [31741503, 1],
  [31741503, 2],
  [993401086, 1]
 ]) {
  const steps = treads(id, segment);
  for (let i = 1; i < steps.length; i++) {
   const [a, b] = [steps[i - 1], steps[i]];
   // The open slab at the foot runs under the first tread, or stops
   // 24 cm short of it where the paving of the way itself shows between.
   const open = i === 1 && a.run > 1,
    gap = b.d - a.d - a.run;
   assert.ok(open ? gap > -0.32 && gap < 0.25 : Math.abs(gap) < 0.011, `${id} tread ${i} joins the next: ${gap}`);
   const riser = b.y - a.y;
   assert.ok(riser >= 0 && riser < (open ? 0.51 : 0.18), `${id} riser ${i}: ${riser}`);
  }
 }
});

test('the Grands-Pins stairs meet the upper pavement, the bend and the footways', () => {
 const upper = treads(31741503, 1),
  lower = treads(31741503, 2);
 // The pavement of 31741500 stands at 62.98 to 63.12 m, 3.7 to 3.8 m from
 // the shared node. The last tread runs under its edge, one low step down.
 const top = upper.at(-1);
 assert.ok(length(31741503, 1) - top.d - top.run < 3.6);
 assert.ok(top.y > 62.8 && top.y < 62.98);
 // Both segments share the level landing at the bend.
 assert.ok(upper[0].d < 0 && lower.at(-1).d + lower.at(-1).run > length(31741503, 2));
 assert.ok(Math.abs(upper[0].y - lower.at(-1).y) < 0.02);
 // Footways as wide as the treads clear the tree at (263.75, -635.25).
 for (const id of [31741504, 993401085]) assert.equal(way(id).width, 1.6);
 assert.equal(way(31741500).rim[4], 61.76);
});
