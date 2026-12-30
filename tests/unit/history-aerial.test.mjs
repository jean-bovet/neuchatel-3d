import assert from 'node:assert/strict';
import test from 'node:test';
import {crop, height, tiles, width} from '../../src/history/aerial/grid.ts';

test('SWISSIMAGE crop uses independent LV95 pixel scales on the two axes', () => {
 const [x, y, w, h] = crop(4096, 3413);
 const east = pixel => Math.round(2558200 + (6000 * pixel) / 4096);
 const north = pixel => Math.round(1207000 - (5000 * pixel) / 3413);
 assert.deepEqual([east(x), north(y), east(x + w), north(y + h)], [2561064, 1205101, 2562588, 1204085]);
 assert.equal(width / height, 1.5);
});

test('1946 requests cover just the registered view in column/row order', () => {
 const grid = tiles();
 assert.equal(grid.length, 24);
 assert.equal(new Set(grid.map(t => t.url)).size, 24);
 for (const [i, {x, y, url}] of grid.entries()) {
  assert.deepEqual([x, y], [(i % 6) * 256, Math.floor(i / 6) * 256]);
  const prefix = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product_1946/default/1946/2056/25/';
  assert.equal(url, prefix + (551 + x / 256) + '/' + (566 + y / 256) + '.jpeg');
  assert.ok(x < width && y < height);
 }
});
