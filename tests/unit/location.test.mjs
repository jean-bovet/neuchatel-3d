// Run with node --test tests/unit/location.test.mjs. No browser, network or real position.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {direction, follow, streetPoint, readSpot, spotHash} = await server.ssrLoadModule('/src/app/streetView.ts');
test('street links share a standing spot within the city', () => {
 const spot = {x: -15.7, z: 32.28};
 assert.deepEqual(readSpot(spotHash(spot)), spot);
 assert.equal(spotHash(readSpot('#pury360')), '#pury360');
 for (const hash of [
  '#look/0,',
  ' #look/1,2',
  '#look/0,Infinity',
  '#look/-2501,0',
  '#look/1,2,3',
  '#look/1,1501',
  '#pury'
 ])
  assert.equal(readSpot(hash), undefined);
});
const {toLocal, modelled, inModel, locator, port, chateau} = await server
 .ssrLoadModule('/src/app/location.ts')
 .finally(() => server.close());
const data = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));

test('look-around choices stand on mapped ways facing the harbour and the Château', () => {
 const {roads} = data('geography');
 const ground = {height: () => 2, roofs: {floor: () => -Infinity}};
 for (const [spot, x, z] of [
  [port, 405, -45],
  [chateau, -130, -182]
 ]) {
  const point = streetPoint(spot.x, spot.z, undefined, roads, ground);
  assert.ok(Math.hypot(spot.x - point.x, spot.z - point.z) < 0.1);
  assert.ok(Math.abs((Math.atan2(x - point.x, point.z - z) * 180) / Math.PI - spot.bearing) < 5);
 }
 assert.ok(Math.hypot(chateau.x + 207.65, chateau.z + 153.51) < 10);
});

test('rear camera direction uses absolute readings, including landscape and upward tilt', () => {
 const upright = {beta: 90, gamma: 0, alpha: 270, absolute: true};
 const east = direction(upright);
 assert.ok(Math.abs(Math.sin(east.heading) - 1) < 1e-6 && Math.abs(east.pitch) < 1e-6);
 assert.ok(Math.abs(direction({...upright, alpha: 0, beta: 0, gamma: -90}).heading - Math.PI / 2) < 1e-6);
 const ios = {...upright, absolute: false, webkitCompassHeading: 180, beta: 120};
 assert.ok(Math.abs(direction(ios).pitch - Math.PI / 6) < 1e-6);
 assert.equal(direction(ios).heading, Math.PI);
 for (const bad of [
  {...upright, absolute: false},
  {...upright, beta: null},
  {...upright, beta: 0},
  {...ios, webkitCompassAccuracy: -1}
 ])
  assert.equal(direction(bad), undefined);
});

test('looking up at the sky keeps the heading when the compass swings round', () => {
 // Readings shaped like an iPhone's: the phone turns steadily while it tips
 // back, and past 45° beyond upright the compass adds about half a turn.
 const found = {};
 let last;
 for (let step = 0; step <= 120; step++) {
  const beta = 80 + step * 0.5,
   turned = step * 0.4,
   alpha = (360 - turned) % 360,
   compass = (35 + turned + (beta > 135 ? 168 : 0)) % 360;
  const reading = {alpha, beta, gamma: 0, absolute: false, webkitCompassHeading: compass, webkitCompassAccuracy: 10};
  const plain = direction(reading),
   aim = direction(reading, found);
  const expected = ((35 + turned) * Math.PI) / 180;
  assert.ok(
   Math.abs(Math.atan2(Math.sin(aim.heading - expected), Math.cos(aim.heading - expected))) < 0.02,
   `step ${step}`
  );
  assert.equal(aim.pitch, plain.pitch);
  if (last) assert.ok(Math.abs(Math.atan2(Math.sin(aim.heading - last), Math.cos(aim.heading - last))) < 0.05);
  last = aim.heading;
 }
 // Started while already looking at the sky: the compass is all there is
 // until the phone comes back upright.
 const late = {};
 const sky = {alpha: 10, beta: 140, gamma: 0, absolute: false, webkitCompassHeading: 200};
 assert.equal(direction(sky, late).heading, direction(sky).heading);
 assert.equal(late.offset, undefined);
 // A compass that drifts while the phone is upright still moves north, slowly.
 const drift = {};
 const upright = {alpha: 0, beta: 90, gamma: 0, absolute: false, webkitCompassHeading: 40};
 direction(upright, drift);
 for (let i = 0; i < 300; i++) direction({...upright, webkitCompassHeading: 60}, drift);
 assert.ok(Math.abs(direction({...upright, webkitCompassHeading: 60}, drift).heading - Math.PI / 3) < 0.01);
});

test('smoothing turns across north and rests despite sensor noise', () => {
 const aim = {heading: 2 * Math.PI - 0.1, pitch: 0};
 const target = {heading: 0.1, pitch: 0.4};
 assert.ok(follow(aim, target, 0.05));
 assert.ok(aim.heading > 2 * Math.PI - 0.1 && aim.heading < 2 * Math.PI);
 for (let i = 0; i < 30; i++) follow(aim, target, 0.05);
 assert.equal(follow(aim, target, 0.05), false);
});

test('snap to nearby mapped open ground, avoiding roofs, tunnels, water and coarse fixes', () => {
 const way = z => ({
  kind: 'path',
  points: [
   [-10, z],
   [10, z]
  ]
 });
 const roads = [way(0), {...way(1), tunnel: 'yes'}, way(2), way(5)];
 const ground = {height: (_, z) => (z === 2 ? 0 : 12), roofs: {floor: (_, z) => (z === 0 ? 20 : -Infinity)}};
 assert.deepEqual(streetPoint(3, 0, 10, roads, ground), {x: 3, y: 13.6, z: 5});
 for (const accuracy of [26, NaN, -1, Infinity]) assert.equal(streetPoint(3, 0, accuracy, roads, ground), undefined);
 assert.equal(streetPoint(3, 40, 12, roads, ground), undefined);
});

// Public landmarks: centroids of OpenStreetMap ways 31430244 and 43138131,
// with LV95 from swisstopo's REFRAME service (geodesy.geo.admin.ch/reframe/wgs84tolv95),
// then swisstopo's worked example for the approximate formulas.
const landmarks = [
 ['Collégiale', 46.9919855, 6.9262566, 2561024.935, 1204675.021],
 ['Tour des Prisons', 46.9911158, 6.9258191, 2560991.022, 1204578.555],
 ['swisstopo example', 46 + 2 / 60 + 38.87 / 3600, 8 + 43 / 60 + 49.79 / 3600, 2700000, 1100000]
];

test('WGS84 converts to local LV95 metres east and south of the city origin', () => {
 assert.deepEqual(data('geography').origin.slice(0, 2), [2561200, 1204500]);
 for (const [name, latitude, longitude, east, north] of landmarks) {
  const {x, z} = toLocal(latitude, longitude);
  assert.ok(Math.hypot(x - (east - 2561200), z - (1204500 - north)) < 1.5, name + ' is off by more than 1.5 m');
 }
 // The Collégiale centroid falls on Castle Hill, beside the Farel statue.
 const hill = data('hill'),
  {x, z} = toLocal(46.9919855, 6.9262566);
 assert.ok(x > hill.minX && x < hill.minX + hill.width && z > hill.minZ && z < hill.minZ + hill.depth);
 assert.ok(Math.hypot(x + 207.65, z + 153.51) < 60);
});

test('the modelled area is the building tile, inside the measured terrain', () => {
 const {terrain} = data('geography');
 assert.ok(modelled.minX >= terrain.minX && modelled.maxX <= terrain.minX + terrain.width);
 assert.ok(modelled.minZ >= terrain.minZ && modelled.maxZ <= terrain.minZ + terrain.depth);
 const bounds = data('buildings-manifest').buildings.map(b => b.bounds);
 assert.ok(bounds.every(b => inModel(b[0], b[2]) && inModel(b[3], b[5])));
 for (const [, x, z] of Object.values(data('addresses')).flat()) assert.ok(inModel(x, z));
 // Buildings reach the west, east and north edges; the south edge is the lake.
 assert.ok(Math.min(...bounds.map(b => b[0])) - modelled.minX < 60);
 assert.ok(modelled.maxX - Math.max(...bounds.map(b => b[3])) < 60);
 assert.ok(Math.min(...bounds.map(b => b[2])) - modelled.minZ < 60);
 assert.ok(Math.max(...bounds.map(b => b[5])) < modelled.maxZ);
 assert.equal(inModel(...Object.values(toLocal(46.948, 7.4474))), false); // Bern
 assert.equal(inModel(...Object.values(toLocal(47.0117, 6.9727))), false); // Hauterive, east of the tile
});

function setup() {
 const shown = [],
  moves = [],
  calls = [];
 const source = {getCurrentPosition: (found, failed, options) => calls.push({found, failed, options})};
 return {
  shown,
  moves,
  calls,
  source,
  ...locator(
   source,
   s => shown.push(s),
   (x, z) => moves.push([x, z])
  )
 };
}
const fix = (latitude, longitude) => ({coords: {latitude, longitude}});

test('a position inside the model moves the camera once', () => {
 const {shown, moves, calls, locate} = setup();
 assert.equal(calls.length, 0);
 locate();
 assert.deepEqual(calls[0].options, {enableHighAccuracy: true, timeout: 10000, maximumAge: 0});
 calls[0].found(fix(46.9919855, 6.9262566));
 assert.deepEqual(shown, ['locating', 'found']);
 assert.equal(moves.length, 1);
 assert.ok(Math.hypot(moves[0][0] + 175.07, moves[0][1] + 175.02) < 1.5);
 calls[0].found(fix(46.9911158, 6.9258191));
 assert.equal(moves.length, 1);
});

test('failures explain themselves and leave the camera alone', () => {
 for (const [answer, state] of [
  [c => c.failed({code: 1}), 'denied'],
  [c => c.failed({code: 2}), 'unavailable'],
  [c => c.failed({code: 3}), 'timeout'],
  [c => c.found(fix(46.948, 7.4474)), 'outside'],
  [c => c.found(fix(NaN, 6.93)), 'unavailable']
 ]) {
  const {shown, moves, calls, locate} = setup();
  locate();
  answer(calls[0]);
  assert.deepEqual(shown, ['locating', state]);
  assert.deepEqual(moves, []);
 }
 const shown = [],
  moves = [];
 locator(
  undefined,
  s => shown.push(s),
  () => moves.push(1)
 ).locate();
 locator(
  {
   getCurrentPosition() {
    throw Error();
   }
  },
  s => shown.push(s),
  () => moves.push(1)
 ).locate();
 assert.deepEqual(shown, ['unsupported', 'locating', 'unavailable']);
 assert.deepEqual(moves, []);
});

test('a late answer cannot override later navigation or a newer request', () => {
 const {shown, moves, calls, locate, cancel} = setup();
 locate();
 cancel();
 calls[0].found(fix(46.9919855, 6.9262566));
 assert.deepEqual(shown, ['locating', undefined]);
 assert.deepEqual(moves, []);
 cancel();
 assert.equal(shown.length, 2);
 // Pressing again while waiting stops the request; the next press starts a new one.
 locate();
 locate();
 locate();
 assert.equal(calls.length, 3);
 calls[1].found(fix(46.9919855, 6.9262566));
 assert.deepEqual(moves, []);
 calls[2].found(fix(46.9911158, 6.9258191));
 assert.equal(moves.length, 1);
 assert.ok(Math.hypot(moves[0][0] + 208.98, moves[0][1] + 78.55) < 1.5);
});
