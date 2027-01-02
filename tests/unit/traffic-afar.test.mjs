import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork} from '../../src/moving/network/index.ts';
import {afar} from '../../src/moving/roadUsers/afar.ts';
import {concealed, createGates} from '../../src/moving/roadUsers/gates.ts';

const read = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));
const net = createNetwork(read('traffic-network'));
const roads = new Map(read('geography').roads.map(r => [r.id, r]));
const gates = createGates(net);
const hour = 3600;
const radius = 490;
// Over the lake, looking at the town: the neighbourhood under the camera is water.
const lake = {x: 300, z: 900};
const evening = {seconds: 17 * hour, weekend: false};

// The cars of a fleet once its ways are found, a few per call.
function fleet(options = {ways: 24, cars: 120}, streets = roads) {
 const cars = afar(net, streets, () => 4, gates, options);
 let calls = 0;
 while (!cars.look(evening, lake, 400, radius).count) assert.ok(++calls < 200, 'the ways were never found');
 const look = (clock = evening, eye = lake, height = 400) => {
  const {sights, count} = cars.look(clock, eye, height, radius);
  return sights.slice(0, count).map(sight => ({...sight}));
 };
 return {cars, look, calls};
}

test('from high above, cars drive the main streets of the whole city', () => {
 const {cars, look, calls} = fleet();
 // Two ways are found per call: no frame waits for all of them.
 assert.ok(calls >= 11, 'ready after ' + calls + ' calls');
 const seen = look();
 assert.ok(seen.length > 50 && seen.length <= cars.capacity, seen.length + ' cars of ' + cars.capacity);
 let west = Infinity,
  east = -Infinity;
 for (const car of seen) {
  assert.equal(car.mode, 'car');
  assert.ok(car.style >= 0 && car.style < 8 && Number.isInteger(car.style));
  assert.ok(car.scale > 0 && car.scale <= 1);
  // On the test ground, 4 m up, or on a street with surveyed heights.
  assert.ok(car.y > 4 && car.y < 700, 'a car at ' + car.y.toFixed(2) + ' m');
  // Where surveyed heights meet the flat test ground no car is shown.
  assert.ok(Math.abs(Math.tan(car.pitch)) <= 0.25 + 1e-9);
  west = Math.min(west, car.x);
  east = Math.max(east, car.x);
 }
 assert.ok(east - west > 2500, 'spread over ' + (east - west).toFixed(0) + ' m');
 // The same time gives the same picture, whatever was looked at in between.
 look({seconds: 3 * hour, weekend: true});
 assert.deepEqual(look(), seen);
 // Every fleet of that size is the same.
 assert.deepEqual(fleet().look(), seen);
});

test('they come into view between 100 and 160 m above the ground, and leave the neighbourhood to the others', () => {
 const {look} = fleet();
 assert.equal(look(evening, lake, 99).length, 0);
 const full = look(evening, lake, 400);
 const half = look(evening, lake, 130);
 assert.equal(half.length, full.length);
 for (const [i, car] of half.entries()) assert.ok(Math.abs(car.scale - full[i].scale / 2) < 1e-9);
 assert.deepEqual(look(evening, lake, 160), full);
 // Over the centre: nobody inside the neighbourhood but for its outer
 // 80 m, where these cars shrink towards the camera.
 const centre = {x: 40, z: 60};
 const around = look(evening, centre);
 assert.ok(around.length > 30 && around.length < look(evening, {x: 40, z: 5000}).length);
 let fading = 0;
 for (const car of around) {
  const away = Math.hypot(car.x - centre.x, car.z - centre.z);
  assert.ok(away > radius - 80);
  if (away < radius) {
   fading++;
   assert.ok(car.scale <= (away - (radius - 80)) / 80 + 1e-9);
  }
 }
 assert.ok(fading > 0);
});

test('a car seen from afar appears and vanishes at a real place or at the mouth of a tunnel, and grows out of a gate', () => {
 // Watched closely at one gate: a car comes out small and grows.
 const slow = fleet();
 let smallest = 1,
  grew = 0;
 const first = new Map();
 for (let seconds = 17 * hour; seconds < 17 * hour + 120; seconds += 0.02) {
  for (const car of slow.look({seconds, weekend: false})) {
   if (car.scale >= 1) continue;
   smallest = Math.min(smallest, car.scale);
   const key = Math.round(car.x / 10) + ':' + Math.round(car.z / 10);
   if (car.scale > (first.get(key) ?? 1)) grew++;
   else if (!first.has(key)) first.set(key, car.scale);
  }
 }
 assert.ok(smallest < 0.3 && grew > 20, 'smallest ' + smallest.toFixed(2) + ', grew ' + grew + ' times');
 // Without the surveyed heights of some streets, which the flat test
 // ground does not meet: no piece of road is then too steep to show a car.
 const {look} = fleet(undefined, new Map());
 const mouths = net.edges.filter(concealed).flatMap(edge => [edge.points[0], edge.points.at(-1)]);
 const near = (list, car, metres) => list.some(p => (p.x - car.x) ** 2 + (p.z - car.z) ** 2 < metres ** 2);
 const places = {from: gates.car.sources, to: gates.car.sinks};
 let before = look({seconds: 17 * hour, weekend: false});
 const count = {came: 0, went: 0, moved: 0};
 for (let seconds = 17 * hour + 0.5; seconds < 17 * hour + 600; seconds += 0.5) {
  const now = look({seconds, weekend: false});
  for (const [cars, others, gate, name] of [
   [now, before, places.from, 'came'],
   [before, now, places.to, 'went']
  ]) {
   for (const car of cars) {
    // The same car half a second apart: within 12 m, at up to 22 m/s.
    if (near(others, car, 12)) {
     count.moved++;
     continue;
    }
    count[name]++;
    const where = name + ' at ' + car.x.toFixed(0) + ', ' + car.z.toFixed(0) + ' at size ' + car.scale.toFixed(2);
    // Half a second is up to 11 m of road: the first and the last
    // sight of a car lie that close to its gate, not on it.
    assert.ok(near(mouths, car, 25) || near(gate, car, 15), where);
   }
  }
  before = now;
 }
 assert.ok(count.came > 20 && count.went > 20 && count.moved > 50000, JSON.stringify(count));
});

test('fewer cars are seen at night and at the weekend, and a trip is made whole or not at all', () => {
 const {look} = fleet({ways: 48, cars: 260});
 const at = (hours, weekend = false) => look({seconds: hours * hour, weekend}).length;
 assert.ok(at(3) < at(17) * 0.2, at(3) + ' at three, ' + at(17) + ' at five');
 assert.ok(at(8, true) < at(8) * 0.6);
 assert.ok(at(14) > at(22) * 2);
 // Midnight is a time like any other.
 assert.ok(at(0) > 0 && Math.abs(at(0) - at(23.99)) < 15);
});

test('a small fleet for a phone', () => {
 const {cars, look} = fleet({ways: 24, cars: 90});
 assert.ok(cars.capacity <= 114);
 assert.ok(look().length > 30);
});
