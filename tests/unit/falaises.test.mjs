import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {falaises, falaisesApproach, falaisesBank, falaisesFloor} from '../../src/roads/falaises.ts';
import {tunnelFloor as railFloor} from '../../src/roads/rail.ts';
import {monruz, monruzFloor} from '../../src/roads/monruz.ts';

const city = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => city.roads.find(r => r.id === id);
const ground = {height: () => 3};
const lining = falaises(ground, () => {});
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
   assert.ok(h > 2.6 && h < 3.02);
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
 assert.ok(width(2119, -972) > 11.6);
 assert.ok(width(2122.5, -993) < 10.9);
});

test('Open cuts hand back to the network and avoid the parallel motorway', () => {
 assert.deepEqual(falaisesApproach(way(43145606)).points.at(-1), [2105.5, -926.12]);
 assert.deepEqual(falaisesApproach(way(32520979)).points.at(-1), [2113.71, -927.25]);
 assert.deepEqual(falaisesApproach(way(1150911147)).points, []);
 for (const id of [24641564, 40027608, 43145605, 33678839, 488093635]) {
  assert.equal(falaisesApproach(way(id)), way(id));
  for (const [x, z] of way(id).points.slice(id === 24641564 ? 1 : 0))
   assert.equal(falaisesFloor(x, id === 40027608 ? 11.65 : 4.8, z), undefined);
 }
 const p = new Float32Array([2115, 3, -976, 2122, 10, -985, 2100, 3, -954]);
 falaisesBank(p);
 assert.ok(p[1] > 9.8 && p[4] === 10 && p[7] === 3);
});
