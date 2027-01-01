import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import {finishOf, levelOf, surface} from '../../src/history/blocks/finishes.ts';
import {lost} from '../../src/history/blocks/lost.ts';
import {puryPavilion} from '../../src/buildings/puryPavilion.ts';
import {port} from '../../src/history/blocks/port.ts';
import {timelines} from '../../src/history/blocks/timing.ts';
import {coastline} from '../../src/history/shore/coast.ts';

const {formed} = coastline(JSON.parse(readFileSync('public/data/geography.json')).water);
const height = (x, z) => (x + 0.3 * z) / 10;
const walls = lost(height, formed, false);
const roofs = lost(height, formed, true);

test('Pury changes site once and the crest follows the surveyed pavilion without modern signage', () => {
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const dates = JSON.parse(readFileSync('public/data/time-blocks.json'));
 const index = buildings.findIndex(b => b.id.startsWith('ID_A668447E'));
 const span = timelines(buildings, dates, formed)[index];
 const {timeline, position, sourceLevel, facadeKind} = lost(height, formed, false, span).attributes;
 const first = walls.attributes.position.count;
 assert.ok(position.count > first);
 let top = 0;
 for (let i = first; i < position.count; i++) {
  assert.deepEqual(Array.from(timeline.array.slice(4 * i, 4 * i + 4)), [Math.fround(span[0]), 1911, 1912, 0]);
  assert.equal(levelOf(sourceLevel.getX(i)), 3);
  assert.equal(facadeKind.getX(i), 0);
  top = Math.max(top, position.getY(i));
 }
 assert.ok(top > 11 && top < 11.5);
 for (const year of [1901, 1902, 1911, 1912, 1946, 1911, 1901]) {
  const sites = new Set();
  for (let i = 0; i < position.count; i++) {
   const start = timeline.getZ(i),
    end = timeline.getW(i);
   if ((start === 1902 || start === 1912) && year >= start && (!end || year < end)) sites.add(start);
  }
  assert.deepEqual([...sites], year < 1902 ? [] : [year < 1912 ? 1902 : 1912]);
 }
 for (const today of [false, true]) {
  const colours = new Set();
  const named = new Set();
  puryPavilion((c, finish, ...points) => {
   colours.add(c);
   named.add(finish);
   assert.ok(points.flat().every(Number.isFinite));
  }, today);
  assert.equal(colours.has(0x239aba), today);
  // Present-day fittings take no historical finish.
  assert.deepEqual([...named].sort(), today ? ['copper', 'glass', 'iron', 'plain'] : ['copper', 'glass', 'iron']);
 }
});

test('finishes share the evidence byte without changing the level', () => {
 for (const level of [0, 1, 2, 3])
  for (const finish of ['plain', 'timber', 'glass']) {
   assert.equal(levelOf(surface(level, finish)), level);
   assert.equal(finishOf(surface(level, finish)), finish);
  }
 assert.equal(surface(3), 3);
 const used = geometry => new Set(Array.from(geometry.attributes.sourceLevel.array, finishOf));
 // Without the pavilion only the waiting room names its materials. Its roof stays plain.
 assert.deepEqual([...used(walls)].sort(), ['glass', 'plain', 'timber']);
 assert.deepEqual([...used(roofs)], ['plain']);
});

test('lost walls and roofs use the same pivots, times and seams on a slope', () => {
 const shared = new Set();
 for (const geometry of [walls, roofs]) {
  const {position, color, timeline, facadeKind, sourceLevel} = geometry.attributes;
  assert.equal(sourceLevel.count, position.count);
  assert.deepEqual(new Set(Array.from(sourceLevel.array, levelOf)), new Set([1, 2, 3]));
  assert.equal(timeline.itemSize, 4);
  assert.equal(timeline.count, position.count);
  assert.equal(color.count, position.count);
  assert.ok(color.array.every(v => v > 0 && v <= 1));
  if (geometry === walls) {
   assert.equal(facadeKind.count, position.count);
   assert.deepEqual(new Set(facadeKind.array), new Set([0, 1]));
  } else assert.equal(facadeKind, undefined);
  geometry.computeVertexNormals();
  for (let i = 0; i < position.count; i++) {
   const vertex = new THREE.Vector3().fromBufferAttribute(position, i);
   const span = new THREE.Vector4().fromBufferAttribute(timeline, i);
   assert.ok(Number.isFinite(vertex.length()));
   assert.equal(span.z - span.y, 1);
   // The castle gate of 1775 rises as the older one comes down.
   assert.ok(span.w >= span.z && span.w < 2023);
   assert.deepEqual(span, new THREE.Vector4().fromBufferAttribute(timeline, i - (i % 3)));
   const normal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, i);
   assert.ok(normal.length() > 0.99);
   const seam = [...vertex, ...span, sourceLevel.getX(i)].join(',');
   if (geometry === walls) shared.add(seam);
   else {
    assert.ok(normal.y > 0);
    if (i % 3 === 0) assert.ok(shared.has(seam));
   }
  }
 }
});

test('the market rows clear before the gate and the old council rooms survive both', () => {
 for (const roof of [false, true]) {
  const early = lost(height, () => 1700, roof).attributes;
  const later = lost(height, () => 1800, roof).attributes;
  assert.ok(later.timeline.count < early.timeline.count);
  const {timeline, position} = early;
  const spans = new Map();
  for (let i = 0; i < timeline.count; i++) {
   if (timeline.getZ(i) > 1776) continue;
   spans.set(timeline.getX(i), timeline.getW(i));
   if (roof || timeline.getW(i) === 1843) continue;
   const gate = timeline.getW(i) === 1854;
   const angle = ((gate ? 70 : -4) * Math.PI) / 180;
   const x = position.getX(i) - (gate ? -237 : 37);
   const z = position.getZ(i) - (gate ? -94 : -79);
   if (Math.abs(x * Math.cos(angle) - z * Math.sin(angle)) < 1) assert.ok(position.getY(i) - timeline.getX(i) > 3);
  }
  // Four market rows, the castle gate of 1775 on the site of the older one, the council
  // rooms, then the Hôpital and Saint-Maurice gates and the Chavannes tower. One entry a site.
  assert.deepEqual([...spans.values()].sort(), [1783, 1783, 1843, 1843, 1843, 1843, 1854, 1860, 1867]);
 }
});

test('the estate precedes the hall, tank pairs give way to singles and the school clears before Microcity', () => {
 const {timeline} = roofs.attributes;
 function active(year) {
  const pivots = new Set();
  for (let i = 0; i < timeline.count; i++) {
   if (timeline.getZ(i) >= 1817 && timeline.getZ(i) <= year && year < timeline.getW(i)) pivots.add(timeline.getX(i));
  }
  return [...pivots].sort((a, b) => a - b);
 }
 const counts = [1816, 1817, 1850, 1859, 1905, 1914, 1918, 1928, 1930, 1946, 1967, 2010, 2023];
 assert.deepEqual(
  counts.map(y => active(y).length),
  [0, 2, 3, 4, 13, 13, 13, 15, 12, 12, 1, 0, 0]
 );
 assert.deepEqual(active(1850), [height(470, -48), height(923, -525), height(937, -514)].map(Math.fround));
 assert.deepEqual(active(2009), [Math.fround(height(1385, -834))]);
 // The brickworks stand from the 1885 map to the cutoff after the 1946 orthophoto. Kiln and chimney share a pivot.
 const works = [
  [1421, -682],
  [1425, -707],
  [1427, -716],
  [1429, -725]
 ].map(p => Math.fround(height(...p)));
 for (const [year, present] of [
  [1884, false],
  [1885, true],
  [1925, true],
  [1946, true],
  [1947, false]
 ])
  assert.equal(
   works.every(p => active(year).includes(p)),
   present,
   year
  );
 // The view of 29 July 1925 shows two holders, the tall hall, both long ranges and the retort house.
 const gasworks = [
  [1202, -663],
  [1256, -725],
  [1258, -671],
  [1218, -687],
  [1227, -719],
  [1237, -700]
 ].map(p => Math.fround(height(...p)));
 assert.ok(gasworks.every(p => active(1925).includes(p)));
 assert.equal(active(1919).filter(p => gasworks.includes(p)).length, 4);
 for (const roof of [false, true]) {
  assert.equal(lost(height, () => 1946, roof).attributes.position.count, 0);
 }
});

test('new phases have dry corners and clear concurrent roof projections in either playback direction', () => {
 const {buildings, meshes} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const dates = JSON.parse(readFileSync('public/data/time-blocks.json'));
 const spans = timelines(buildings, dates, formed);
 const bytes = readFileSync('public/data/buildings.bin');
 const {offset, count} = meshes.roofs.positions;
 const survey = new THREE.BufferAttribute(new Float32Array(bytes.buffer, bytes.byteOffset + offset, count), 3);
 const {position, timeline, sourceLevel} = roofs.attributes;
 const harbour = port(height, formed, true).attributes;
 function triangle(p, i) {
  return [0, 1, 2].map(j => new THREE.Vector2(p.getX(i + j), p.getZ(i + j)));
 }
 function separated(a, b) {
  return a.some((point, i) => {
   const edge = a[(i + 1) % 3].clone().sub(point);
   const project = v => edge.cross(v.clone().sub(point));
   return (
    Math.max(...a.map(project)) <= Math.min(...b.map(project)) ||
    Math.max(...b.map(project)) <= Math.min(...a.map(project))
   );
  });
 }
 for (const [x, z, first, end, level] of [
  [27, 57, 1902, 1912, 3],
  [470, -48, 1842, 1890, 3],
  [500, -53, 1890, 1956, 2],
  [1256, -725, 1918, 1967, 2],
  [1227, -719, 1925, 1967, 2],
  [1202, -663, 1901, 1967, 2],
  [1258, -671, 1901, 1967, 2],
  [1218, -687, 1918, 1967, 2],
  [1237, -700, 1925, 1967, 2],
  [1421, -682, 1885, 1947, 2],
  [1427, -716, 1885, 1947, 2],
  [1425, -707, 1885, 1947, 2],
  [1429, -725, 1885, 1947, 2],
  [1385, -834, 1914, 2010, 3]
 ]) {
  const pivot = Math.fround(height(x, z));
  const start = first - 1;
  let seen = false;
  for (let i = 0; i < position.count; i += 3) {
   if (timeline.getX(i) !== pivot) continue;
   seen = true;
   assert.deepEqual([...timeline.array.slice(i * 4, i * 4 + 4)], [pivot, start, first, end]);
   assert.equal(sourceLevel.getX(i), level);
   const a = triangle(position, i);
   for (const v of a) assert.ok(formed(v.x, v.y) <= start);
   function clears(p, j, id) {
    const b = triangle(p, j);
    assert.ok(separated(a, b) || separated(b, a), `${x},${z} intersects ${id}`);
   }
   buildings.forEach(({id, bounds: b, meshes: {roofs: r}}, k) => {
    if (spans[k][1] >= end || b[0] > x + 20 || b[3] < x - 20 || b[2] > z + 20 || b[5] < z - 20) return;
    for (let j = r.firstVertex; j < r.firstVertex + r.vertexCount; j += 3) clears(survey, j, id);
   });
   for (const {position: p, timeline: t} of [roofs.attributes, harbour]) {
    for (let j = 0; j < p.count; j += 3) {
     const from = t.getY(j),
      full = t.getZ(j);
     if (p === position && t.getX(j) === pivot) continue;
     if (from > full ? full >= end || from <= start : from >= end || (t.getW(j) && t.getW(j) <= start)) continue;
     clears(p, j, t.getX(j));
    }
   }
  }
  assert.ok(seen);
 }
});

test('surveyed buildings name a finish by name first, then by the rule of the old town', async () => {
 const {surveyFinishes, surveyFinish, oldTown} = await import('../../src/history/blocks/surveyFinishes.ts');
 const {buildings} = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 for (const [id, named] of Object.entries(surveyFinishes)) {
  assert.equal(buildings.filter(b => b.id.startsWith('ID_' + id)).length, 1, id);
  assert.equal(named.length, 2, id);
  // A finish that changes lists a finish, then years in order, each with its finish.
  for (const dated of named) {
   if (typeof dated === 'string') continue;
   assert.equal(dated.length % 2, 1, id);
   const years = dated.filter((_, i) => i % 2);
   assert.deepEqual(
    years,
    [...years].sort((a, b) => a - b),
    id
   );
   for (const year of years) assert.ok(year > 1776 && year <= 2023, id);
  }
 }
 // The shader holds four finishes that change. Raise blockEra in finishes.ts and blocks.ts for more.
 assert.ok(
  Object.values(surveyFinishes)
   .flat()
   .filter(dated => typeof dated !== 'string').length <= 4
 );
 const {finishIn} = await import('../../src/history/blocks/surveyFinishes.ts');
 assert.equal(finishIn('tile', 1800), 'tile');
 const changing = ['plaster', 1905, 'plain', 1985, 'plaster'];
 assert.deepEqual(
  [1776, 1904.9, 1905, 1984, 1985, 2023].map(year => finishIn(changing, year)),
  ['plaster', 'plaster', 'plain', 'plain', 'plaster', 'plaster']
 );
 const house = [-12, 3, -127, -2, 24, -109],
  tile = [49, 31, 21],
  slate = [32, 35, 37],
  gravel = [70, 68, 63];
 assert.ok(oldTown(-7, -118));
 assert.ok(!oldTown(55, 26));
 // A house of Croix-du-Marché.
 assert.equal(surveyFinish('ID_5D78A26F-x', false, house, 1775, tile), 'plaster');
 assert.equal(surveyFinish('ID_5D78A26F-x', true, house, 1775, tile), 'tile');
 assert.equal(surveyFinish('ID_5D78A26F-x', true, house, 1775, slate), 'slate');
 assert.equal(surveyFinish('ID_5D78A26F-x', true, house, 1775, gravel), 'plain');
 // Too recent, outside the old town, too wide for a house, or the unnamed batch.
 assert.equal(surveyFinish('ID_5D78A26F-x', false, house, 1850, tile), 'plain');
 assert.equal(surveyFinish('ID_5D78A26F-x', true, [50, 3, 20, 60, 24, 30], 1775, tile), 'plain');
 assert.equal(surveyFinish('ID_5D78A26F-x', false, [-40, 3, -127, -2, 24, -109], 1775, tile), 'plain');
 assert.equal(surveyFinish('ID_', true, house, 1775, tile), 'plain');
 // Named buildings win over the rule.
 assert.equal(surveyFinish('ID_2C5CB9D9-x', false, house, 1775, tile), 'limestone');
 assert.equal(surveyFinish('ID_EA00076D-x', true, house, 1775, tile), 'tile');
 assert.equal(surveyFinish('ID_9F4BE420-x', true, house, 1775, tile), 'plain');
 assert.equal(surveyFinish('ID_6AF6CE4B-x', true, [255, 2, -104, 329, 43, -39], 1896, slate), 'slate');
 assert.equal(surveyFinish('ID_CC85CE45-x', false, [475, 47, -739, 620, 67, -657], 1936, tile), 'limestone');
});

test("the Faubourg de l'Hôpital dresses the walls of houses standing before 1850", async () => {
 const {surveyFinish, faubourg, oldTown} = await import('../../src/history/blocks/surveyFinishes.ts');
 const tile = [49, 31, 21];
 // Faubourg de l'Hôpital 10, wider than a house of the old town.
 const mansion = [280, 3, -222, 320, 24, -194];
 assert.ok(faubourg(300, -208));
 assert.ok(!oldTown(300, -208));
 assert.equal(surveyFinish('ID_E3D736C5-x', false, mansion, 1849, tile), 'limestone');
 // No covering is named: the roof stays plain whatever the survey colour.
 assert.equal(surveyFinish('ID_E3D736C5-x', true, mansion, 1849, tile), 'plain');
 assert.equal(surveyFinish('ID_E3D736C5-x', false, mansion, 1850, tile), 'plain');
 // Rue de l'Orangerie, of 1860 to 1862, and the Beaux-Arts quarter stay plain.
 assert.ok(!faubourg(435, -305));
 assert.equal(surveyFinish('ID_70890BBB-x', false, [558, 3, -209, 578, 24, -189], 1849, tile), 'plain');
 // Number 22 was rebuilt in 1898.
 assert.equal(surveyFinish('ID_BA779CA9-x', false, [370, 3, -278, 390, 24, -258], 1849, tile), 'plain');
 // The area and the old town do not overlap.
 for (let x = 150; x <= 450; x += 5) for (let z = -330; z <= -125; z += 5) assert.ok(!oldTown(x, z) || !faubourg(x, z));
});
