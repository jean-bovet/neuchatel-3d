import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {favargeWall} from '../../src/roads/favargeWall.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
// The avenue's footway at 72 m, the street at 70 m, and a slope between.
const level = (x, z) => ((x - 2311.1) * 0.7415 + (z + 1810.14) * 0.6709 < 0.01 ? 72 : 70);
const slope = 71;

test('The mouth keeps the grades, with a bed under the footway to the crossing', () => {
 const flat = () => 65;
 // On the footway, beside it, and at the rim of the squares.
 assert.ok(Math.abs(favargeWall.shape(2294.5, -1774, 65, flat) - 64.92) < 1e-9);
 assert.equal(favargeWall.shape(2300, -1774, 65, flat), 65);
 assert.equal(favargeWall.shape(2300, -1750, 65.3, flat), 65.3);
 assert.equal(favargeWall.open, false);
});

test('The fine squares are three squares of the outer grid, on the mapped ways', () => {
 const {minX, minZ, width, depth, columns, rows, way: id} = favargeWall;
 assert.deepEqual([(minX + 2990) % 20, (minZ + 2490) % 20, width, depth], [0, 0, 20, 60]);
 assert.equal((rows - 1) / depth, (columns - 1) / width);
 assert.ok(way(1361224771).some(p => String(p) === '2293.76,-1776.75'));
 // The street has three more points on its second leg, for the paving only.
 const street = way(id);
 assert.deepEqual(
  [0, 1, 5, 6].map(i => street[i]),
  [
   [2314.15, -1808.1],
   [2310.98, -1803.2],
   [2304, -1792.44],
   [2293.76, -1776.75]
  ]
 );
 for (const [x, z] of street.slice(2, 5))
  assert.ok(Math.abs((x - 2310.98) * 10.76 + (z + 1803.2) * 6.98) / 12.83 < 0.02, `${x}, ${z}`);
 assert.ok(way(1482453365).some(p => String(p) === '2311.1,-1810.14'));
});

test('Each footway keeps its level and the drop stands between them', () => {
 // 14 m down the street: across from its centreline towards the avenue.
 const at = s => [2306.63 - 0.839 * s, -1796.49 - 0.544 * s];
 // The room is 0.4 m here: the avenue's footway keeps a 0.3 m margin.
 for (const s of [0.1, 1, 2, 3, 4]) assert.equal(favargeWall.shape(...at(s), slope, level), 70, String(s));
 for (const s of [4.5, 4.64, 5.5]) assert.equal(favargeWall.shape(...at(s), slope, level), 72, String(s));
 const wall = favargeWall.shape(...at(4.2), slope, level);
 assert.ok(wall > 70 && wall < 72);
});

test('The grades are left alone east of the street, on the avenue and at the rim', () => {
 for (const [x, z] of [
  [2309, -1794],
  [2296, -1800],
  [2290.5, -1791],
  [2305, -1809.9],
  [2313, -1807]
 ])
  assert.equal(favargeWall.shape(x, z, slope, level), slope, `${x} ${z}`);
});
