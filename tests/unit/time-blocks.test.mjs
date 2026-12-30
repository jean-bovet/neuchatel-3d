import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import {canopies} from '../../src/history/blocks/canopies.ts';
import {local, timelines, wings} from '../../src/history/blocks/timing.ts';
import {port} from '../../src/history/blocks/port.ts';
import {coastline} from '../../src/history/shore/coast.ts';

const read = name => readFileSync('public/data/' + name);
const manifest = read('buildings-manifest.json');
const {buildings, meshes} = JSON.parse(manifest);
const dates = JSON.parse(read('time-blocks.json'));
const dry = () => 1700;
const times = timelines(buildings, dates, dry);
test('early land exposes the historic landmarks and port wings without delaying the 1946 survey', () => {
 const {formed} = coastline(JSON.parse(read('geography.json')).water);
 const actual = timelines(buildings, dates, formed);
 const later = timelines(buildings, dates, (x, z) => {
  const date = formed(x, z);
  return date < 1946 ? 1700 : date;
 });
 for (const key of ['6394D8C1', '1FE475E1']) {
  assert.ok(actual[buildings.findIndex(b => b.id.startsWith('ID_' + key))][2] <= 1850);
 }
 for (const {u, v, w, d} of wings) assert.ok(formed(...local(u + w / 2, v + d / 2)) < 1920);
 for (const [i, span] of actual.entries()) {
  for (const k of [1, 2]) assert.equal(Math.max(1946, span[k]), Math.max(1946, later[i][k]), buildings[i].id);
 }
});
test('1850 keeps the centre, towers, ramparts and DuPeyrou while suburbs build gradually', () => {
 const span = key => times[buildings.findIndex(b => b.id.startsWith('ID_' + key))].slice(1);
 for (const key of ['EA00076D', '02354E57', '1BFC9017', '477FA45B', '92D1257E', 'FE97E6CD', '6394D8C1', '1FE475E1'])
  assert.ok(span(key)[1] <= 1850);
 assert.deepEqual(span('6F677A00'), [1852, 1853]);
 assert.deepEqual(span('3157AE60'), [1867, 1868]);
 assert.deepEqual(span('29CE5D1D'), [1883, 1884]);
 assert.deepEqual(span('A6268BFB'), [2004, 2007]);
 assert.deepEqual(span('1C975425'), [1892, 1893]);
 assert.deepEqual(span('6AF6CE4B'), [1895, 1896]);
 assert.deepEqual(span('A0920B58'), [1897, 1906]);
 assert.deepEqual(span('C7349254'), [1913, 1914]);
 assert.deepEqual(span('CC85CE45'), [1935, 1936]);
 const count = year => times.filter(([, , finish]) => finish <= year).length;
 assert.ok(count(1850) > 200 && count(1850) < 300);
 for (let year = 1860; year <= 1940; year += 10) assert.ok(count(year) > count(year - 10) + 50);
 let i = 0;
 buildings.forEach(({id, bounds: [x, , , right]}, j) => {
  if (id.endsWith('-posts')) return;
  const d = dates[i++];
  if (d <= 2 && Math.abs(x + right) > 1100) assert.ok(times[j][1] >= 1850);
  if (d === 2) assert.ok(times[j][1] >= 1918 && times[j][2] <= 1945);
 });
});

test('early reclamation gates the survey and both port meshes, including land formed in 1900', () => {
 for (const year of [1850, 1900, 1944.75, 1945]) {
  const formed = () => year;
  const spans = timelines(buildings, dates, formed);
  for (const [, start, finish] of spans) assert.ok(start >= year && finish > start);
  for (const roof of [true, false]) {
   const t = port(() => 2, formed, roof).attributes.timeline;
   for (let j = 0; j < t.count; j++) {
    const finish = t.getZ(j);
    assert.ok(finish >= year);
    if (finish >= 1946) assert.equal(t.getW(j), finish === 2007 ? 0 : 2005);
   }
  }
 }
});

test('survey order, exact years and broad periods agree with the age map', () => {
 const ages = JSON.parse(read('history-ages.json'));
 assert.equal(createHash('sha256').update(manifest).update(read('buildings.bin')).digest('hex'), ages.survey);
 assert.equal(dates.length, 3863);
 assert.equal(dates.filter(d => d === 0).length, 427);
 assert.equal(dates.filter(d => d > 13).length, 783);
 const ends = [0, 1918, 1945, 1960, 1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2023];
 let i = 0;
 buildings.forEach(({id}, j) => {
  if (id.endsWith('-posts')) return;
  const d = dates[i];
  const period = ages.roofs[i++][0];
  assert.equal(d > 13 ? ends.findIndex(end => d <= end) : d, period);
  const [pivot, start, end] = times[j];
  assert.ok(Number.isFinite(pivot) && start < end);
  if (id.startsWith('ID_AE690DB2')) assert.ok(start > 2023);
  else assert.ok(end <= 2023);
  if (d > 1946) assert.deepEqual([start, end], [d - 1, d]);
  if (period === 1 || period === 2 || d === 1946) assert.ok(end <= 1946);
  // The Pury site represents a predecessor visible in the 1935 and 1946 aerials.
  if (id.startsWith('ID_A668447E')) assert.deepEqual([period, start, end], [13, 1911, 1912]);
  else if (d >= 3 && d <= 13) assert.ok(start >= Math.max(1946, ends[d - 1]) && end <= ends[d] && end - start >= 2);
 });
 assert.throws(() => timelines(buildings, dates.slice(1), dry));
});

test('walls, roofs, support ranges and landmark towers', () => {
 for (const key of ['walls', 'roofs']) {
  let cursor = 0;
  for (const b of buildings) {
   const {firstVertex, vertexCount} = b.meshes[key];
   if (!vertexCount) continue;
   assert.equal(firstVertex, cursor);
   assert.equal(vertexCount % 3, 0);
   cursor += vertexCount;
  }
  assert.equal(cursor * 3, meshes[key].positions.count);
 }
 const posts = buildings.filter(b => b.id.endsWith('-posts'));
 assert.equal(posts.length, 20);
 for (const post of posts) {
  const parent = buildings.findIndex(b => b.id + '-posts' === post.id);
  assert.ok(parent >= 0);
  assert.equal(times[buildings.indexOf(post)], times[parent]);
  assert.ok(times[parent][0] <= post.bounds[1]);
 }
 const {landmarks} = JSON.parse(read('landmarks.json'));
 assert.equal(landmarks.length, 3);
 for (const {id} of landmarks) {
  const i = buildings.findIndex(b => b.id === id);
  assert.ok(times[i][2] <= 1946);
  assert.ok(buildings[i].bounds[4] > 55);
  assert.ok(buildings[i].meshes.roofs.vertexCount > 300);
 }
});

test('Bains des Dames stays on its landward wing and the 1968 canopy shares its post timing', () => {
 const [baths, roof, posts] = timelines([buildings[221], buildings[29], buildings[3874]], [1900, 1968], (x, z) =>
  x < -630 || z < -615 ? 1900 : 2100
 );
 assert.ok(baths[2] < 1946);
 assert.deepEqual(roof.slice(1), [1967, 1968]);
 assert.equal(posts, roof);
});

test('additional open roof supports use the same pivot and interval as their canopy', () => {
 const {offset, count} = meshes.roofs.positions;
 const file = read('buildings.bin');
 const position = new THREE.BufferAttribute(new Float32Array(file.buffer, file.byteOffset + offset, count), 3);
 const spans = timelines([buildings[18]], [2013], dry);
 const g = canopies([buildings[18]], spans, position, () => 50);
 g.computeBoundingBox();
 assert.equal(g.boundingBox.min.y, 49);
 assert.ok(g.boundingBox.max.y > 54);
 assert.deepEqual(spans[0], [50, 2012, 2013]);
 assert.equal(g.attributes.position.count, g.attributes.timeline.count);
 assert.equal(
  canopies([buildings[29], buildings[3874]], [times[29], times[3874]], position, () => 0).attributes.position.count,
  0
 );
});

test('late ground delays even undated buildings and water hides them', () => {
 const records = buildings.slice(0, 3);
 const dates = [0, 1, 1961];
 for (const land of [1967.25, 2100]) {
  for (const [, start, end] of timelines(records, dates, () => land)) {
   assert.equal(start, land);
   assert.equal(end, land + 1);
  }
 }
});

test('corrected port positions and reversible, joined walls and pitched roofs', () => {
 assert.deepEqual(local(0, 0), [120, -15]);
 assert.equal(wings.length, 14);
 for (const roof of [true, false]) {
  const geometry = port(() => 2, dry, roof);
  const {position, timeline} = geometry.attributes;
  const count = roof ? 18 : 24;
  const lost = new Set();
  for (let j = wings.length * count; j < position.count; j++) {
   lost.add([timeline.getZ(j), timeline.getW(j)].join('/'));
  }
  assert.deepEqual([...lost], ['1859/1883', '1883/1936', '1924/1936', '1924/2005', '1978/2005', '1986/2005', '2007/0']);
  for (const [i, {u, v, index, eaves, rise}] of wings.entries()) {
   const first = i * count;
   const [x, z] = local(u, v);
   assert.ok(Math.hypot(position.getX(first) - x, position.getZ(first) - z) < 0.001);
   const ys = [];
   for (let j = first; j < first + count; j++) {
    assert.equal(timeline.getX(j), 2);
    assert.equal(timeline.getY(j), index === 22 || index === 23 ? 1960 : index === 21 ? 1997 : 2023);
    assert.equal(timeline.getZ(j), 1920 + (index % 7) * 3);
    ys.push(position.getY(j));
   }
   assert.equal(Math.min(...ys), roof ? 2 + eaves : 1);
   assert.equal(Math.max(...ys), 2 + eaves + (roof ? rise : 0));
  }
  assert.equal(
   port(
    () => 2,
    () => 1970,
    roof
   ).attributes.position.count,
   0
  );
 }
});
