import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {monruz, monruzApproach, monruzFloor, monruzOpening, monruzBank} from '../../src/roads/monruz.ts';

const city = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => city.roads.find(r => r.id === id);
const mesh = monruz(city, {height: () => 0}, () => {});
function hit(x, y, z, dx, dy, dz) {
 return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObject(mesh)[0];
}

test('Both mainlines and both right forks have an unbroken deck, overhead clearance and camera floor', () => {
 for (const id of [40070626, 488094413, 137361924, 137361923, 488093635, 33678839, 37300254]) {
  const {points} = way(id);
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    [u, v] = points[i],
    length = Math.hypot(u - x, v - z);
   for (let d = 0.5; d < length; d++) {
    const a = x + ((u - x) * d) / length,
     b = z + ((v - z) * d) / length;
    const label = id + ' at ' + a.toFixed(1) + ',' + b.toFixed(1);
    let h;
    for (let y = -4; y < 6 && h === undefined; y++) h = monruzFloor(a, y, b);
    assert.ok(Number.isFinite(h), label);
    const deck = hit(a, h + 2, b, 0, -1, 0),
     roof = hit(a, h + 2, b, 0, 1, 0);
    assert.ok(deck && Math.abs(deck.point.y - h) < 0.2, label + ' deck ' + deck?.point.y + ' vs ' + h);
    assert.ok(roof && roof.point.y - h > 4.55, label + ' roof');
    assert.equal(monruzFloor(a, h + 6, b), undefined, label + ' surface');
   }
  }
 }
});

test('Westbound daylight stays open and the short passages retain both network ends', () => {
 // Test the same four half-planes sent to the terrain shader, even at
 // elevations low enough to trigger every height test.
 const cuts = monruzOpening()
  .split('if(courtHeight<')
  .slice(1)
  .map(clause =>
   Array.from(clause.matchAll(/vec2\(([^)]+)\),vec2\(([^)]+)\)/g), ([, a, b]) => (a + ',' + b).split(',').map(Number))
  );
 assert.equal(cuts.length, 16);
 const removed = (x, z) => cuts.some(edges => edges.every(([u, v, a, b]) => (x - u) * a + (z - v) * b >= 0));
 assert.ok(removed(2880, -1648));
 for (const id of [1311531852, 1394048675, 40388444, 40388446, 1394048674, 43145605, 40189316, 61996778]) {
  const r = way(id);
  assert.equal(monruzApproach(r), r);
  for (let i = 1; i < r.points.length; i++) {
   const [x, z] = r.points[i - 1],
    [u, v] = r.points[i];
   for (let k = 0; k <= 100; k++) {
    const a = x + ((u - x) * k) / 100,
     b = z + ((v - z) * k) / 100;
    assert.ok(!removed(a, b), String(id));
    assert.equal(monruzFloor(a, 2, b), undefined, String(id));
   }
  }
  for (const [x, z] of r.points) {
   assert.equal(hit(x, -5, z, 0, 1, 0), undefined, String(id));
  }
 }
 assert.equal(hit(2445, -3, -1429.68, 0, 1, 0), undefined);
 assert.ok(!monruzOpening().includes('NaN'));
});

test('The street and camera stay on the surveyed lid beside the open lane', () => {
 const p = new Float32Array([2332, -0.2, -1342, 2370, 1, -1371, 2450, 2, -1420, 2345, 0.2, -1362]);
 monruzBank(p);
 for (let i = 0; i < 9; i += 3) {
  assert.ok(p[i + 1] > 5);
  assert.equal(monruzFloor(p[i], p[i + 1], p[i + 2]), undefined);
  assert.equal(monruzFloor(p[i], p[i + 1] + 1.8, p[i + 2]), undefined);
 }
 assert.ok(Math.abs(p[10] - 0.2) < 0.001);
});

test('Sight follows the bends and remains open down the straight Monruz approach', () => {
 const [a, b] = way(137361924).points;
 const dx = b[0] - a[0],
  dz = b[1] - a[1];
 assert.equal(hit(a[0], -1.2, a[1], dx, 0, dz)?.distance < 130, false);
 const [x, z] = way(40070626).points[0];
 assert.ok(hit(x, 5, z, 8, -1, -24)?.distance < 120);
});
