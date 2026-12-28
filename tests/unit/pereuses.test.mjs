import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);
const server = await createServer({
 configFile: false,
 logLevel: 'error',
 optimizeDeps: {noDiscovery: true},
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 appType: 'custom'
});
after(() => server.close());
const {walkBanks, walkFloor, walkRim} = await server.ssrLoadModule('/src/roads/raisedWalks.ts');

test('The walkway above the car park keeps the level measured on the wall', () => {
 const road = way(86922715);
 assert.equal(road.rim.length, road.points.length);
 // Leg, distance from the start of the way and swissSURFACE3D height above
 // 429 m LN02 (2025). The bare ground there is up to 5 m lower.
 for (const [i, d, height] of [
  [2, 10, 96.25],
  [2, 20, 95.95],
  [2, 30, 95.65],
  [2, 40, 95.4],
  [3, 48, 95.15],
  [4, 58, 94.45]
 ]) {
  let from = 0;
  for (let k = 1; k < i; k++) from += Math.hypot(...[0, 1].map(a => road.points[k][a] - road.points[k - 1][a]));
  const length = Math.hypot(...[0, 1].map(a => road.points[i][a] - road.points[i - 1][a]));
  const level = walkRim(road, i, (d - from) / length);
  assert.ok(Math.abs(level - height) < 0.2, `${d} m: ${level}`);
 }
 assert.equal(walkRim({points: [], kind: 'footway'}, 1, 0.5), -Infinity);
});

test('Walkers stand on that walkway and faces close both of its sides', () => {
 const banks = [];
 walkBanks({roads: [way(86922715)]}, {height: () => 92}, banks);
 assert.ok(walkFloor(-1968, 196.1, 92) > 95.5);
 assert.equal(walkFloor(-1965, 196.1, 92), 92);
 // Every piece hangs from the edge of the paving, 10 cm above its level, to the ground.
 assert.ok(banks.length > 30);
 for (const [, , top, , , , drop] of banks) assert.ok(top > 94 && Math.abs(top - drop - 92) < 1e-6);
 // A footway without such levels gets none.
 const none = [];
 walkBanks({roads: [way(1492210430)]}, {height: () => 92}, none);
 assert.equal(none.length, 0);
});

test('The bank below that walkway leaves the lane clear', () => {
 // Edge of the lane towards the wall, with the height of the old bank.
 for (const [x, z] of [
  [-1960.6, 199.5],
  [-1965.9, 188],
  [-1969.4, 180.2]
 ])
  assert.ok(graded(x, z, 93) < 91.6, `${x}, ${z}: ${graded(x, z, 93)}`);
});

test('The street above the yard follows the survey', () => {
 for (const [x, z, height] of [
  [-1939, 252, 102.73],
  [-1957.9, 245.4, 100.77],
  [-1965.5, 239.3, 99.43],
  [-1965.3, 229.8, 98.01],
  [-1959.1, 222, 97.13]
 ])
  assert.ok(Math.abs(graded(x, z, height + 1) - height) < 0.25, `${x}, ${z}: ${graded(x, z, height + 1)}`);
 const [x, z] = [-1962.72, 242.36],
  [a, b] = [-1960.92, 244.37],
  [c, d] = [-1966.29, 238.39];
 assert.ok(way(86914135).points.some(p => String(p) === String([x, z])));
 assert.ok(Math.abs((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(c - a, d - b) < 0.01);
});
