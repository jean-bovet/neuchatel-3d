import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {periods, standing1919} from '../../src/history/blocks/periods.ts';
import {detailOwner, timelines} from '../../src/history/blocks/timing.ts';
import {coastline} from '../../src/history/shore/coast.ts';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const {buildings} = read('buildings-manifest');
const dates = read('time-blocks');
const roofs = buildings.filter(b => !b.id.endsWith('-posts'));
const confidence = [];
const dry = () => 1700;
const spans = timelines(roofs, dates, dry, confidence);
const index = key => roofs.findIndex(b => b.id.startsWith('ID_' + key));

test('scene bounds refer only to unknown roofs and keep their register rows intact', () => {
 const keys = roofs.map(b => b.id.slice(3, 11));
 const photographed = standing1919.split(' ');
 assert.equal(periods.size, 121 + photographed.length);
 assert.equal(dates.filter(d => !d).length, 427);
 const ends = [0, 1918, 1945, 1960, 1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2023];
 for (const [key, [first, last]] of periods) {
  const i = index(key);
  assert.equal(keys.lastIndexOf(key), i);
  assert.equal(dates[i], 0);
  // The Post Office and the Maison de Charité have documented years of construction.
  assert.equal(confidence[i], key === '6AF6CE4B' || key === '97F2F73B' ? 2 : 1);
  const [, start, finish] = spans[i];
  assert.ok(start >= (first === 3 ? 1946 : ends[first - 1]) && finish <= ends[last], key);
 }
 assert.deepEqual(dates, read('time-blocks'));
 assert.equal(confidence[index('5185FF66')], 0);
 assert.equal(confidence[index('F84BAEA3')], 1);
});

test('1776 uses occupied sites without backdating later survey roofs on the square', () => {
 // 1800 is now a possible date of land formation.
 assert.ok(timelines(roofs, dates, () => 1800).every(([, start]) => start >= 1800));
 for (const key of ['204BD7AD', '2C5CB9D9', 'D786B0F8', '7DB14BD6', '71DF81EE', '1BFC9017', '02354E57']) {
  assert.ok(spans[index(key)][2] <= 1776, key);
  assert.equal(confidence[index(key)], 1);
 }
 for (const key of ['CF0F15B5', '78480FBD', '3B405BC9']) assert.ok(spans[index(key)][1] >= 1843);
 assert.deepEqual(spans[index('9F4BE420')].slice(1), [1784, 1790]);
 assert.equal(confidence[index('9F4BE420')], 2);
 const levels = [];
 const [delayed] = timelines([roofs[index('2C5CB9D9')]], [1], () => 1782, levels);
 assert.deepEqual(delayed.slice(1), [1782, 1783]);
 assert.deepEqual(levels, [0]);
});

test('old centre precedes 1830, later evidence and the shoreline take priority', () => {
 for (const key of ['EA00076D', '1BFC9017', '02354E57', '477FA45B', 'FE97E6CD', '92D1257E', '9735B221'])
  assert.ok(spans[index(key)][2] <= 1830, key);
 assert.equal(confidence[index('EA00076D')], 2);
 assert.equal(spans[index('1FE475E1')][2], 1835);
 assert.ok(spans[index('35E4C73D')][1] >= 1960);
 const shed = index('35A37B06');
 assert.equal(dates[shed], 2);
 assert.equal(confidence[shed], 1);
 assert.deepEqual(spans[shed].slice(1), [1922, 1923]);
 const levels = [2, 2];
 const [delayed] = timelines([roofs[shed]], [2], () => 1931, levels);
 assert.deepEqual(delayed.slice(1), [1931, 1932]);
 assert.deepEqual(levels, [0]);
});

test('confidence follows supports even before their parent and leaves timings unchanged', () => {
 const records = [...buildings.filter(b => b.id.endsWith('-posts')), ...roofs];
 const levels = [];
 const times = timelines(records, dates, dry, levels);
 assert.deepEqual(times, timelines(records, dates, dry));
 assert.equal(levels.length, records.length);
 const byId = new Map(roofs.map(({id}, i) => [id, i]));
 records.forEach(({id}, i) => {
  const j = byId.get(id.replace(/-posts$/, ''));
  assert.equal(levels[i], confidence[j]);
  assert.deepEqual(times[i].slice(1), spans[j].slice(1));
 });
});

test('inventory sites follow the actual shore and keep replacements separate from predecessors', () => {
 const {formed} = coastline(read('geography').water);
 const levels = [];
 const actual = timelines(roofs, dates, formed, levels);
 const site = key => {
  const i = index(key);
  assert.ok(i >= 0, key);
  return [...actual[i].slice(1), levels[i]];
 };
 assert.deepEqual(site('5553B41E'), [1719, 1720, 1]);
 assert.deepEqual(site('88F6E65A'), [1855, 1856, 1]);
 assert.deepEqual(site('BC66B244'), [1898, 1905, 1]);
 assert.deepEqual(site('F528C715'), [1904, 1905, 1]);
 for (const key of ['2CFCB142', 'DF068DD9']) assert.deepEqual(site(key), [1900, 1905, 1]);
 assert.deepEqual(site('A1974A12'), [1885, 1886, 2]);
 assert.deepEqual(site('093E6F91'), [1957, 1959, 1]);
 assert.deepEqual(site('A668447E'), [1911, 1912, 2]);
 const composite = roofs.findIndex(b => b.id === 'ID_');
 assert.equal(roofs[composite].meshes.walls.vertexCount, 183);
 assert.equal(roofs[composite].meshes.roofs.vertexCount, 339);
 assert.equal(levels[composite], 0);
 for (const key of ['093E6F91', '28218C26', 'E9E4A5C1']) assert.ok(actual[composite][1] >= site(key)[1]);
 assert.deepEqual(site('196428F6'), [1859, 1871, 1]);
 assert.deepEqual(site('9C41C291'), [1930, 1931, 1]);
 assert.deepEqual(site('3330D657'), [1971, 1976, 0]);
 for (const key of ['70890BBB', '3B747521', '48ACCF85', '491B8AF8', 'A33A6F6D', '72E65E2A', 'ED34B382', '35BBB7B0']) {
  const [start, end, level] = site(key);
  assert.ok(start >= 1889 && start <= 1894 && end === 1905 && level === 1, key);
 }
 const corner = roofs[index('2CFCB142')];
 assert.deepEqual(timelines([corner], [1970], dry)[0].slice(1), [1969, 1970]);
 assert.deepEqual(timelines([corner], [0], () => 1910, levels)[0].slice(1), [1910, 1911]);
 assert.deepEqual(levels, [0]);
});

test('dated photographs narrow five undated roofs to site evidence, never to a documented year', () => {
 const {formed} = coastline(read('geography').water);
 const levels = [];
 const actual = timelines(roofs, dates, formed, levels);
 const site = key => {
  const i = index(key);
  assert.equal(dates[i], 0, key);
  return [...actual[i].slice(1), levels[i]];
 };
 const photographed = standing1919.split(' ');
 assert.equal(photographed.length, 3);
 for (const key of photographed) {
  assert.deepEqual(periods.get(key), [1, 1]);
  const [, finish, level] = site(key);
  // Standing in 1919. The phase inside the first period stays illustrative.
  assert.ok(finish <= 1918 && level === 1, key);
 }
 assert.deepEqual(site('700EBF3C'), [1889, 1894, 1]);
 assert.deepEqual(site('60927937'), [1914, 1919, 1]);
 // The school whose yard the wall bounds keeps its documented year.
 assert.equal(actual[index('C7349254')][2], 1914);
 // A predecessor or an empty site in 1919 moves nothing.
 for (const key of ['0CE93FE0', '13B7030F', '16108E6B', '45005C89', '0ECC4494']) {
  const [start, , level] = site(key);
  assert.ok(start >= 1919 && level === 0, key);
 }
 const unknown = levels.filter((_, i) => dates[i] === 0);
 assert.deepEqual(
  [0, 1, 2].map(level => unknown.filter(l => l === level).length),
  [280, 142, 5]
 );
});

test('the timeline begins in 1769 with the dated differences from 1776', () => {
 const span = key => spans[index(key)].slice(1);
 // Hôtel DuPeyrou is unfinished at the first frame and complete before 1776.
 assert.deepEqual(span('6394D8C1'), [1764, 1771]);
 assert.equal(confidence[index('6394D8C1')], 2);
 // Maison de Charité and Chaussée de la Boine 1 stand before the first frame, with documented years.
 assert.deepEqual(span('97F2F73B'), [1724, 1732]);
 assert.deepEqual(span('846285EB'), [1730, 1731]);
 assert.equal(confidence[index('846285EB')], 2);
 // Sites carried back to the first frame are complete before 1769.
 for (const key of ['204BD7AD', '2C5CB9D9', 'CADFD295', '02354E57']) {
  assert.ok(spans[index(key)][2] < 1769, key);
  assert.equal(confidence[index(key)], 1);
 }
});

test('five surveyed blocks wait for the lost works that dated photographs show on their footprints', () => {
 const {formed} = coastline(read('geography').water);
 const levels = [];
 const actual = timelines(roofs, dates, formed, levels);
 // Last modelled years of the gasworks, brickworks and school. See docs/history-lost.md.
 for (const [key, gone, finish] of [
  ['3DB4A421', 1967, 1972],
  ['DE872D76', 1967, 1972],
  ['2BFA7989', 1947, 1952],
  ['03C5CF25', 2010, 2015]
 ]) {
  const i = index(key);
  assert.equal(dates[i], 0, key);
  assert.deepEqual([...actual[i].slice(1), levels[i]], [gone, finish, 1], key);
 }
 // The register period 1946–60 stays. Only the kiln seen on 9 May 1946 delays the start.
 const kiln = index('098EA1CA');
 assert.equal(dates[kiln], 3);
 const [, start, finish] = actual[kiln];
 assert.equal(start, 1947);
 assert.ok(finish > 1952 && finish < 1953 && finish <= 1960);
 assert.equal(levels[kiln], 1);
});

test('unnamed survey triangles follow their own site, including the two western roofs', () => {
 const raw = readFileSync('public/data/buildings.bin');
 const manifest = read('buildings-manifest');
 const record = roofs.find(b => b.id === 'ID_');
 for (const part of ['walls', 'roofs']) {
  const {positions} = manifest.meshes[part];
  const xyz = new Float32Array(raw.buffer, raw.byteOffset + positions.offset, positions.count);
  const {firstVertex, vertexCount} = record.meshes[part];
  let east = 0;
  for (let j = firstVertex * 3; j < (firstVertex + vertexCount) * 3; j += 9) {
   const x = (xyz[j] + xyz[j + 3] + xyz[j + 6]) / 3;
   const z = (xyz[j + 2] + xyz[j + 5] + xyz[j + 8]) / 3;
   const i = index(detailOwner(x));
   const [left, , top, right, , bottom] = roofs[i].bounds;
   assert.ok(x >= left - 0.01 && x <= right + 0.01 && z >= top - 0.01 && z <= bottom + 0.01, [part, x, z].join());
   if (spans[i][2] > 1946) east++;
  }
  assert.equal(east, part === 'roofs' ? 83 : 0);
 }
});
