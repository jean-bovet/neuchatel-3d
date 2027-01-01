import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import {maps} from '../../src/history/maps/streets.ts';
import {opening, sheet309} from '../../src/history/streets/early.ts';

const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));

function distance([x, z], [a, b], [c, d]) {
 const u = c - a,
  v = d - b;
 const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
 return Math.hypot(x - a - t * u, z - b - t * v);
}

test('western approach and station stay close to the atlas and aerial corridors', () => {
 // Full 3000 × 1800 WMS window, north up. These are corridor picks, not switches.
 const samples = [
  [
   'Rue de Neuchâtel',
   [
    [132, 1306],
    [274, 1298],
    [331, 1291]
   ]
  ],
  [
   'Rue des Draizes',
   [
    [396, 1283],
    [532, 1264],
    [588, 1252],
    [643, 1250]
   ]
  ],
  [
   1901,
   [
    [1670, 894],
    [1795, 824],
    [1928, 760],
    [2031, 711]
   ]
  ],
  [
   1946,
   [
    [1675, 887],
    [1790, 826],
    [1928, 756],
    [2027, 706]
   ]
  ]
 ];
 for (const [key, pixels] of samples) {
  const ways =
   typeof key === 'string'
    ? g.roads.filter(w => w.name === key && opening(w) === 1901)
    : // The 1901 sheet shows the station throat that the cadastral plan dates by 1872.
      g.railFeatures.filter(w => [key, key === 1901 ? 1872 : key].includes(opening({...w, kind: 'rail'})));
  const segments = ways.flatMap(w => w.points.slice(1).map((b, i) => [w.points[i], b]));
  for (const [u, v] of pixels) {
   const p = [2 * u - 3000, 2 * v - 2400];
   const offset = Math.min(...segments.map(([a, b]) => distance(p, a, b)));
   assert.ok(offset < (key === 'Rue de Neuchâtel' ? 36 : 21), key + ' ' + offset);
  }
 }
});

test('sheet 309 traces register to the selected corridors on the city grid', async t => {
 const editions = [
  [
   0,
   0,
   [
    'Rue des Parcs',
    'Rue de Comba-Borel',
    'Rue de la Côte',
    'Rue du Plan',
    'Rue de la Cassarde',
    'Rue du Rocher',
    'Rue de Saint-Nicolas',
    'Rue de la Maladière',
    'Avenue de Clos-Brochet',
    'Rue de Vieux-Châtel',
    1859,
    1860
   ]
  ],
  [0, 250, ['Rue de la Côte']],
  [700, 0, ['Rue Georges-Auguste-Matile']]
 ];
 const errors = [];
 for (const [i, map] of maps.entries()) {
  const [left, top, names] = editions[i];
  const metadata = await sharp(readFileSync(new URL('../../public' + map.image, import.meta.url))).metadata();
  assert.deepEqual(
   [metadata.width, metadata.height, metadata.exif, metadata.xmp, metadata.icc],
   [map.width, map.height, undefined, undefined, undefined]
  );
  assert.equal(new URL(map.href).searchParams.get('TIME'), map.year);
  assert.equal(map.paths.length, names.length);
  // Gallery membership, not the opening year: two town plans now show some of these streets earlier.
  const roads = g.roads.filter(w => sheet309[map.year].has(w.id) && names.includes(w.name));
  for (const w of roads) assert.ok(opening(w) <= Number(map.year), String(w.id));
  assert.equal(roads.length, [25, 1, 6][i]);
  for (const [j, path] of map.paths.entries()) {
   const name = names[j];
   const ways =
    typeof name === 'number'
     ? g.railFeatures.filter(w => opening({...w, kind: 'rail'}) === name)
     : roads.filter(w => w.name === name);
   const segments = ways.flatMap(({points}) => points.slice(1).map((p, k) => [points[k], p]));
   const trace = Array.from(path.matchAll(/(\d+) (\d+)/g), ([, u, v]) => {
    assert.ok(+u < map.width && +v < map.height);
    return [2 * (+u + left) - 1200, 2 * (+v + top) - 1200];
   });
   const offsets = trace.map(p => Math.min(...segments.map(([a, b]) => distance(p, a, b))));
   errors.push(...offsets);
   assert.ok(Math.max(...offsets) < 26, String(name));
   if (typeof name === 'string') {
    for (const p of ways.flatMap(w => w.points)) {
     const nearest = Math.min(...trace.slice(1).map((b, k) => distance(p, trace[k], b)));
     // The modern western bend of Matile joins Rocher farther west.
     assert.ok(nearest < (map.year === '1918' ? 40 : 30), name + ' ' + nearest);
    }
   }
  }
 }
 errors.sort((a, b) => a - b);
 assert.equal(errors.length, 92);
 const median = (errors[45] + errors[46]) / 2;
 t.diagnostic('Median offset ' + median.toFixed(1) + ' m, maximum ' + errors.at(-1).toFixed(1) + ' m');
 assert.ok(median < 9);
});
