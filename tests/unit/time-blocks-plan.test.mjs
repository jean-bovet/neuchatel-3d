import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import {mapped1905} from '../../src/history/blocks/plan.ts';
import {timelines} from '../../src/history/blocks/timing.ts';
import {maps} from '../../src/history/maps/blocks.ts';
import {coastline} from '../../src/history/shore/coast.ts';

test('the plate and its 57 traced polygons share pixel coordinates', async () => {
 const {image, paths, width, height} = maps[0];
 const meta = await sharp('public' + image).metadata();
 assert.deepEqual([meta.width, meta.height], [width, height]);
 assert.equal(meta.exif || meta.xmp || meta.icc, undefined);
 assert.equal(paths.length, 57);
 for (const path of paths) {
  assert.match(path, /^M\d+ \d+( \d+ \d+){2,}Z$/);
  path
   .slice(1, -1)
   .split(' ')
   .forEach((v, i) => assert.ok(Number(v) < (i % 2 ? height : width)));
 }
});

test('Beaux-Arts court stays open and the mapped rows respect later evidence', () => {
 assert.ok(mapped1905(697, -244));
 assert.ok(!mapped1905(689, -306));
 const records = [0, 1, 2, 1914].map(i => ({id: 'ID_FFFF000' + i, bounds: [690, 4, -250, 704, 24, -238]}));
 const spans = timelines(records, [0, 1, 2, 1914], () => 1800);
 assert.deepEqual(
  spans.map(t => t[2]),
  [1905, 1905, 1945, 1914]
 );
 assert.equal(timelines(records, [0, 1, 2, 1914], () => 1910)[0][1], 1910);
});

test('Bellevue and two east quay rows are up by the guidebook edition', () => {
 const data = file => JSON.parse(readFileSync('public/data/' + file + '.json'));
 const {buildings} = data('buildings-manifest');
 const {formed} = coastline(data('geography').water);
 const spans = timelines(buildings, data('time-blocks'), formed);
 const span = key => spans[buildings.findIndex(b => b.id.startsWith('ID_' + key))].slice(1);
 assert.deepEqual(span('80CD4140'), [1859, 1861]);
 for (const key of ['FF08AF5B', 'F2A90478']) assert.ok(span(key)[1] <= 1905);
});
