import assert from 'node:assert/strict';
import test from 'node:test';
import {RoofMap} from '../../src/ground/roofMap.ts';

// A flat roof as two triangles, in metres east, up and south.
const roof = (x0, z0, x1, z1, y) => [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1];
function city() {
 const map = new RoofMap();
 // A 20 m house, a 2 m garden wall beside it and a house across a 3 m lane.
 map.add(roof(10, -10, 30, 10, 20));
 map.add(roof(30, -10, 34, 10, 2));
 map.add(roof(-20, 13, 40, 30, 20));
 map.trim();
 return map;
}

test('the map holds the highest roof over each square metre', () => {
 const map = city();
 assert.equal(map.top(20, 0), 20);
 assert.equal(map.top(32, 0), 2);
 assert.equal(map.top(0, 0), -Infinity);
 assert.equal(map.top(20, 11.5), -Infinity, 'the lane stays open');
 assert.ok(map.bytes <= 16 * 256, 'only the squares with a building are kept');
});

test('a move at street level stops in front of a wall', () => {
 const map = city(),
  to = {x: 20, y: 2, z: 0};
 const floor = map.move({x: 0, y: 2, z: 0}, to);
 assert.ok(to.x < 10 && to.x > 8.5, `stopped at x = ${to.x}`);
 assert.ok(Math.abs(to.z) < 1e-9, 'a wall met head on does not push sideways');
 assert.equal(floor, -Infinity);
});

test('a move along a wall slides instead of stopping', () => {
 const map = city(),
  to = {x: 20, y: 2, z: 8};
 map.move({x: 8, y: 2, z: -8}, to);
 assert.ok(to.x < 10, 'still outside');
 assert.ok(to.z > 6, `carried along the wall to z = ${to.z}`);
});

test('a move from above rests on the roof', () => {
 const map = city(),
  to = {x: 20, y: 5, z: 0};
 const floor = map.move({x: 0, y: 40, z: 0}, to);
 assert.deepEqual([to.x, to.z], [20, 0]);
 assert.equal(floor, 21);
});

test('a low wall is climbed, not a stop', () => {
 const map = city(),
  to = {x: 32, y: 2, z: 0};
 const floor = map.move({x: 40, y: 2, z: 0}, to);
 assert.equal(to.x, 32);
 assert.equal(floor, 3);
});

test('a fast move does not jump through a house', () => {
 const map = city(),
  to = {x: 300, y: 2, z: 0};
 map.move({x: 0, y: 2, z: 0}, to);
 assert.ok(to.x < 10);
});

test('the lane between two houses stays walkable', () => {
 const map = city(),
  to = {x: 28, y: 2, z: 11.5};
 map.move({x: 0, y: 2, z: 11.5}, to);
 assert.equal(to.x, 28);
});

test('a camera that starts under a roof is free to leave', () => {
 const map = city(),
  to = {x: 0, y: 2, z: 0};
 assert.equal(map.move({x: 20, y: 5, z: 0}, to), -Infinity);
 assert.deepEqual(to, {x: 0, y: 2, z: 0});
});
