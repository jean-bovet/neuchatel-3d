import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {createServer} from 'vite';
import sharp from 'sharp';
import {maps} from '../../src/history/maps/shore.ts';
import {coastline, port} from '../../src/history/shore/coast.ts';
import {network} from '../../src/history/streets/network.ts';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
const g = read('geography');
g.coreTerrain = read('terrain-core').terrain;
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const [{createShore}, {sampleHeight, loadDistricts}] = await Promise.all([
 server.ssrLoadModule('/src/history/shore/shore.ts'),
 server.ssrLoadModule('/src/data/geography.ts')
]).finally(() => server.close());
await loadDistricts(g, async name => read(name));

test('registered 1946 basin, two arms, garden and avenue agree with the photograph', () => {
 const {old, formed} = coastline(g.water);
 for (const p of [
  [149, 101],
  [297, 100],
  [548, 173]
 ])
  assert.ok(Math.abs(old(...port(p))) < 1);
 for (const p of [
  [199, 260],
  [243, 260],
  [310, 124]
 ])
  assert.ok(formed(...port(p)) <= 1890);
 for (const p of [
  [220, 173],
  [221, 254]
 ])
  assert.equal(formed(...port(p)), 2100);
 for (const [x, z] of [
  [704, -183],
  [925, -293],
  [1203, -448],
  [1390, -512]
 ]) {
  assert.ok(old(x, z - 5) > 0 && old(x, z + 5) < 0);
  assert.ok(formed(x, z - 5) <= 1946);
  assert.ok(formed(x, z + 5) > 1960 && formed(x, z + 5) < 1961);
 }
 for (let x = 205; x < 1700; x += 4)
  for (let z = -705; z < 155; z += 4) {
   const year = formed(x, z);
   assert.ok(
    year === 1700 ||
     (year > 1776 && year <= 1839) ||
     (year >= 1844 && year <= 1945) ||
     year === 2100 ||
     (year >= 1960 && year <= 1970)
   );
  }
});

test('the walk grows from DuPeyrou and the bathing mole precedes closure of the Bassin', () => {
 const {formed} = coastline(g.water);
 assert.equal(formed(...port([405, 8])), 1700);
 assert.equal(formed(...port([0, 90])), 1700);
 assert.equal(formed(56, 50), 1700);
 for (const [u, v, start, end] of [
  [350, 10, 1776, 1787],
  [535, -8, 1787, 1802],
  [550, -6, 1802, 1820],
  [630, -12, 1820, 1830],
  // The thin bathing pier of the 1826 plan, then the broad projection and
  // its spur, which that plan does not show yet.
  [301, 50, 1824, 1825],
  [310, 70, 1832, 1838],
  [406, 76, 1832, 1838],
  [445, 95, 1838, 1839],
  // Ground of the Collège de la Promenade, between the plans of 1861 and 1869–72.
  [430, 60, 1864, 1866],
  [42, 90, 1826, 1827],
  [42, 160, 1826, 1827]
 ]) {
  const date = formed(...port([u, v]));
  assert.ok(date > start && date < end);
 }
});

test('1776 follows the registered plan: bay, walled outlet, planted square, La Salle and the Bassin', () => {
 const {formed} = coastline(g.water);
 // Dry on the plan: the shore walk, both banks of the outlet, the planted square and the peninsula.
 for (const [x, z] of [
  [-150, -35],
  [-60, 15],
  [40, 95],
  [75, 120],
  [110, 135],
  [168, 61],
  [200, 72],
  [245, 40],
  [200, -10]
 ])
  assert.equal(formed(x, z), 1700, x + ',' + z);
 // Water on the plan, with the later fill that covers each place.
 for (const [x, z, start, end] of [
  [-200, 0, 1864, 1867],
  [-150, 20, 1864, 1867],
  [-100, 40, 1864, 1867],
  [57, 90, 1848, 1853],
  [58, 150, 1848, 1853],
  [150, 140, 1838, 1840],
  [200, 30, 1826, 1827],
  [235, -20, 1826, 1827],
  [215, 100, 1826, 1827],
  [290, 40, 1825, 1830],
  [265, -40, 1825, 1830]
 ]) {
  const date = formed(x, z);
  assert.ok(date > start && date <= end, x + ',' + z + ' ' + date);
 }
 // West of the sheet the model keeps today's bank.
 assert.equal(formed(-230, 0), 1700);
});

test('the Bassin closes separately from the port and the relocated port stays open', () => {
 const {formed} = coastline(g.water);
 // Interior model probes, not coordinates measured on prints or photographs.
 const dry = (year, u, v) => formed(...port([u, v])) <= year;
 for (const year of [1820, 1830, 1875, 1895]) {
  assert.equal(dry(year, 43, 90), year !== 1820, 'Bassin ' + year);
  assert.equal(dry(year, 220, 70), year === 1895, 'old port head ' + year);
  assert.equal(dry(year, 220, 160), false, 'open water ' + year);
 }
 for (const year of [1830, 1875]) {
  assert.ok(dry(year, 143, 150) && dry(year, 301, 50), 'flanking banks ' + year);
 }
 // The broad east projection is later than the plan of 1826.
 assert.equal(dry(1830, 310, 150), false);
 assert.ok(dry(1840, 310, 150) && dry(1875, 310, 150));
 assert.equal(dry(1861, 430, 60), false);
 assert.ok(dry(1868, 430, 60));
 assert.equal(dry(1872, 470, 60), false);
});

test('the western recess, Crêt garden, playing field and navigation shed form in order', () => {
 const {formed, old} = coastline(g.water);
 // Open water east of La Salle on Colin's plan, brought up to the 1830 bank with the port works.
 assert.ok(formed(...port([143, 150])) > 1825 && formed(...port([143, 150])) <= 1830);
 assert.equal(formed(...port([310, 150])), 1836.875);
 for (const [x, z, start, end] of [
  [...port([120, 148]), 1844, 1847],
  [925, -304, 1876, 1884],
  [1168, -513, 1909, 1923],
  [1399, -548, 1909, 1923],
  [1344, -608, 1969, 1970]
 ])
  assert.ok(formed(x, z) > start && formed(x, z) <= end);
 assert.ok(old(1344, -608) < -25);
 assert.ok(old(1399, -548) > 20);
 assert.ok(old(1463, -507) > 0 && old(1463, -518) < 0);
 assert.ok(formed(1516.549, -618.358) < 1968);
});

test('the two historic traces fit their static map frames', async () => {
 assert.deepEqual(
  maps.map(m => m.year),
  ['1838–1845', '1860']
 );
 for (const map of maps) {
  const {width, height, exif, xmp, icc} = await sharp('public' + map.image).metadata();
  assert.deepEqual([width, height], [map.width, map.height]);
  assert.ok(!exif && !xmp && !icc);
  assert.ok(map.paths.length);
  for (const path of map.paths) {
   const points = path.match(/\d+/g).map(Number);
   assert.ok(points.length >= 4 && points.length % 2 === 0);
   assert.ok(points.every((n, i) => n < (i % 2 ? height : width)));
  }
 }
});

test('1850 basin head, eastern spur with water behind it and coastal bends', () => {
 const {formed} = coastline(g.water);
 for (const [u, v, dry] of [
  [225, 10, true],
  [225, 31, false],
  [310, 160, true],
  [445, 55, false],
  [445, 95, true],
  [445, 130, false],
  [630, 0, false],
  [905, 70, true],
  [1010, 70, false]
 ])
  assert.equal(formed(...port([u, v])) <= 1850, dry);
});

test('the northern basin dries in stages and fill reaches the museum before Pierre-à-Mazel', () => {
 const {formed} = coastline(g.water);
 assert.equal(formed(...port([110, 74])), 1700);
 assert.equal(formed(-900, -900), 1700);
 for (const [u, v, start, end] of [
  [330, 130, 1854, 1859],
  [232, 31, 1877.83, 1878.51],
  [232, 57, 1877.83, 1878.51],
  [232, 79, 1886, 1890],
  [395, 133, 1876, 1882],
  [199, 260, 1889, 1890],
  [243, 260, 1889, 1890],
  [1000, 156, 1909, 1923]
 ]) {
  const year = formed(...port([u, v]));
  assert.ok(year > start && year < end);
 }
});

for (const phone of [false, true])
 test('reversible waterline and intact terrain, ' + (phone ? 'phone' : 'desktop'), () => {
  const s = createShore(g, phone);
  const land = s.terrain.children[0],
   lake = s.water.children[0];
  const ray = new Raycaster();
  function top(x, z, objects = [land, lake]) {
   ray.set(new Vector3(x, 1000, z), new Vector3(0, -1, 0));
   return ray.intersectObjects(objects)[0]?.point.y;
  }
  const pos = land.geometry.attributes.position;
  // Check both the water surface and the dry-year gate used by roads and buildings.
  const cove = [
   [1550, -645],
   [1600, -655],
   [1650, -662]
  ];
  for (const year of [1776, 1905, 1925, 1946, 1960, 1970, 1946]) {
   s.update(year);
   for (const [x, z] of cove) {
    const dry = s.formed(x, z);
    assert.ok(dry > 1960 && dry <= 1970);
    assert.ok(year >= dry ? top(x, z) > 0 : Math.abs(top(x, z)) < 1e-6, String([year, x, z]));
   }
   assert.ok(top(1620, -680) > 0);
   assert.ok(Math.abs(top(1650, -650)) < 1e-6);
  }
  s.update(1776);
  const colin = pos.array.slice();
  const inlet = port([42, 90]),
   baths = port([301, 50]);
  for (const p of [inlet, baths, port([42, 160]), port([445, 95]), [56, 93], [-32, 75], [115, 178]])
   assert.ok(Math.abs(top(...p)) < 1e-6, String(p));
  assert.ok(top(56, 50) > 0);
  assert.ok(top(...port([405, 5])) > 0);
  s.update(1825);
  assert.ok(top(...baths) > 0);
  assert.ok(Math.abs(top(...inlet)) < 1e-6);
  s.update(1827);
  assert.ok(top(...inlet) > 0);
  assert.ok(top(...port([42, 160])) > 0);
  s.update(1854);
  assert.ok(top(56, 93) > 0);
  assert.ok(top(115, 178) > 0);
  assert.ok(Math.abs(top(-32, 75)) < 1e-6);
  s.update(1867);
  assert.ok(top(-32, 75) > 0);
  s.update(1946);
  const initial = pos.array.slice();
  // Isolate the historic stadium link, including the steep bank at its bend.
  const path = network(
   {terrain: g.terrain, roads: g.roads.filter(way => way.id === 56129645)},
   s.height,
   s.formed,
   phone,
   {value: 1946},
   s.ground
  );
  for (const [x, z] of [
   [1150, -447],
   [1174, -458],
   [1222, -478],
   [1242, -502],
   [1210, -580]
  ]) {
   const clearance = top(x, z, [path]) - top(x, z, [land]);
   assert.ok(Math.abs(clearance - 0.065) < 0.001, String([x, z, clearance]));
  }
  path.geometry.dispose();
  path.material.dispose();
  for (const [x, z] of [
   [333, -113],
   [525, -115],
   [1020, -405]
  ]) {
   const date = s.formed(x, z);
   assert.ok(date > 1850 && date < 1946);
   s.update(date - 1);
   assert.ok(Math.abs(top(x, z)) < 1e-6);
   s.update(date + 1);
   assert.ok(top(x, z) > 0);
  }
  s.update(1850);
  const early = pos.array.slice();
  s.update(1830);
  const first = pos.array.slice();
  assert.ok(Math.abs(top(...port([120, 148]))) < 1e-6);
  assert.ok(top(...port([143, 150])) > 0);
  s.update(1850);
  assert.ok(top(...port([120, 148])) > 0);
  assert.ok(Math.abs(top(525, -115)) < 1e-6);
  s.update(1905);
  const plan = pos.array.slice();
  assert.ok(top(525, -115) > 0);
  assert.ok(top(925, -304) > 0);
  assert.ok(Math.abs(top(1168, -513)) < 1e-6);
  // Both sides of the 1901 inlet, before the navigation yard.
  assert.ok(top(...port([1337, 125])) > 0);
  assert.ok(Math.abs(top(...port([1356, 125]))) < 1e-6);
  assert.ok(top(...port([1377, 135])) > 0);
  s.update(1923);
  for (const [x, z] of [
   [1168, -513],
   [1153, -550],
   [1183, -476],
   [1399, -548]
  ])
   assert.ok(top(x, z) > 0);
  for (const year of [1946, 1968, 1969]) {
   s.update(year);
   assert.ok(Math.abs(top(1344, -608)) < 1e-6);
   assert.ok(Math.abs(top(...port([1337, 125]))) < 1e-6);
  }
  s.update(1970);
  assert.ok(top(1344, -608) > 0);
  s.update(1830);
  assert.deepEqual(pos.array, first);
  s.update(1905);
  assert.deepEqual(pos.array, plan);
  s.update(2023);
  const modern = pos.array.slice();
  s.update(1776);
  assert.deepEqual(pos.array, colin);
  s.update(2023);
  assert.deepEqual(pos.array, modern);
  s.update(1878.125);
  const correction = pos.array.slice();
  s.update(1850);
  assert.deepEqual(pos.array, early);
  s.update(1878.125);
  assert.deepEqual(pos.array, correction);
  s.update(1946);
  assert.deepEqual(pos.array, initial);
  s.update(2023);
  assert.deepEqual(pos.array, modern);
  s.update(1946);
  for (const [x, z] of [
   [-990, -990],
   [-1290, -1870],
   [110, -110],
   [-2990, -250],
   [2990, -1810]
  ]) {
   assert.ok(Math.abs(top(x, z) - sampleHeight(g, x, z, true)) < 0.001);
   assert.equal(top(x, z, [lake]), undefined);
  }
  for (const [x, z] of [
   [390, -10],
   [530, 0],
   [1200, 1100],
   [-4000, 5000]
  ])
   assert.ok(Math.abs(top(x, z)) < 1e-6);
  for (const p of [
   [199, 260],
   [243, 260]
  ])
   assert.ok(top(...port(p)) > 0);
  for (const [x, z] of [
   [560, 80],
   [690, -120],
   [920, -200],
   [1200, -350],
   [1540, -387]
  ]) {
   const year = s.formed(x, z);
   assert.ok(year >= 1960 && year <= 1970);
   s.update(year - 0.25);
   assert.ok(Math.abs(top(x, z)) < 1e-6);
   s.update(year + 0.25);
   assert.ok(top(x, z) > 0);
   s.update(2023);
   assert.ok(Math.abs(top(x, z) - s.height(x, z)) < 0.2);
  }
  const version = pos.version;
  s.update(1980);
  assert.equal(pos.version, version);
  s.update(1964.6);
  s.update(1946);
  assert.deepEqual(pos.array, initial);
  s.dispose();
  assert.equal(s.terrain.children.length + s.water.children.length, 0);
 });
