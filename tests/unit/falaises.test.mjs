import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {falaisesPassage, falaisesFloor} from '../../src/roads/falaisesPassage.ts';
import {tunnelFloor as railFloor} from '../../src/roads/rail.ts';
import {monruz, monruzFloor} from '../../src/roads/monruz.ts';

const city = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => city.roads.find(r => r.id === id);
const ground = {height: () => 3};
const lining = falaisesPassage(ground, () => {});
monruz(city, ground, () => {});
const hit = (x, y, z, dx, dy, dz) =>
 new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize()).intersectObject(lining)[0];

test('The three mapped segments share one unobstructed carriageway below the ring', () => {
 for (const id of [40388444, 40388446, 1394048674]) {
  const [[a, b], [c, d]] = way(id).points;
  for (let i = 0; i <= 50; i++) {
   const x = a + ((c - a) * i) / 50,
    z = b + ((d - b) * i) / 50;
   const h = falaisesFloor(x, 4.7, z);
   assert.ok(h > 2.6 && h < 3.2);
   assert.equal(railFloor(x, 4.7, z), undefined);
   assert.equal(monruzFloor(x, 4.7, z), undefined);
   assert.equal(falaisesFloor(x, 11.65, z), undefined);
   if (i > 4 && i < 46) {
    assert.ok(Math.abs(hit(x, 4.7, z, 0, -1, 0).point.y - h) < 0.06);
    assert.ok(hit(x, 4.7, z, 0, 1, 0).point.y - h > 4.7);
   }
  }
 }
 for (const x of [2117.07, 2119.79]) assert.equal(hit(x, 4.6, -969.8, 2122.98 - x, 0.27, -25.14), undefined);
 const width = (x, z) => hit(x, 4.7, z, 1, 0, 0).distance + hit(x, 4.7, z, -1, 0, 0).distance;
 assert.ok(Math.abs(width(2119, -972) - 10.5) < 0.5);
 assert.ok(Math.abs(width(2122.5, -993) - 8.6) < 0.5);
});

test('Open cuts hand back to the network and avoid the parallel motorway', () => {
 for (const [open, covered] of [
  [43145606, 40388446],
  [32520979, 40388444]
 ])
  assert.deepEqual(way(open).points.at(-1), way(covered).points[0]);
 assert.deepEqual(way(1150911147).points[0], way(1394048674).points.at(-1));
 for (const id of [24641564, 40027608, 43145605, 33678839, 488093635]) {
  for (const [x, z] of way(id).points.slice(id === 24641564 ? 1 : 0))
   assert.equal(falaisesFloor(x, id === 40027608 ? 11.65 : 4.8, z), undefined);
 }
});
