import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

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
