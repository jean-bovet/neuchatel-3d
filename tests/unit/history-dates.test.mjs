import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {periods} from '../../src/history/blocks/periods.ts';
import {timelines} from '../../src/history/blocks/timing.ts';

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
 assert.equal(periods.size, 121);
 assert.equal(dates.filter(d => !d).length, 427);
 const ends = [0, 1918, 1945, 1960, 1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2023];
 for (const [key, [first, last]] of periods) {
  const i = index(key);
  assert.equal(keys.lastIndexOf(key), i);
  assert.equal(dates[i], 0);
  assert.equal(confidence[i], key === '6AF6CE4B' ? 2 : 1);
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
