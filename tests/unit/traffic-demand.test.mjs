import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork} from '../../src/moving/network/index.ts';
import {dayOf, demand, restDay, weekend} from '../../src/moving/roadUsers/demand.ts';
import {simulation} from '../../src/moving/roadUsers/simulation.ts';

const read = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));
const hour = 3600;

test('traffic follows the hour: peaks on working days, a broad afternoon at weekends, quiet nights', () => {
 for (const mode of ['car', 'bicycle']) {
  for (const free of [false, true]) {
   let top = 0;
   for (let seconds = 0; seconds < 24 * hour; seconds += 600) {
    const share = demand(mode, {seconds, weekend: free});
    assert.ok(share > 0 && share <= 1);
    top = Math.max(top, share);
   }
   assert.ok(top > 0.7, mode + ' has a busy hour');
   assert.ok(demand(mode, {seconds: 3 * hour, weekend: free}) < 0.1);
  }
  const working = seconds => demand(mode, {seconds, weekend: false});
  assert.equal(working(17 * hour), 1);
  assert.ok(working(8 * hour) > working(10 * hour) && working(17 * hour) > working(14 * hour));
  assert.ok(demand(mode, {seconds: 8 * hour, weekend: true}) < working(8 * hour) / 2);
  // Between two hours, and round midnight in both directions.
  assert.ok(Math.abs(working(6.5 * hour) - (working(6 * hour) + working(7 * hour)) / 2) < 1e-9);
  assert.ok(Math.abs(working(23.5 * hour) - (working(23 * hour) + working(0)) / 2) < 1e-9);
  assert.equal(working(25 * hour), working(hour));
  assert.equal(working(-hour), working(23 * hour));
 }
 assert.ok(demand('bicycle', {seconds: 2 * hour, weekend: false}) < demand('car', {seconds: 2 * hour, weekend: false}));
});

test('Saturday and Sunday are the weekend', () => {
 assert.deepEqual(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map(weekend), [false, true, true, false]);
 // Days are counted from 1 January 1970, a Thursday, and before it too.
 assert.deepEqual([dayOf('1970-01-01'), dayOf('1970-01-03'), dayOf('2027-01-02')], [0, 2, 20820]);
 assert.deepEqual([0, 1, 2, 3, 4, -1, -4, -5].map(restDay), [false, false, true, true, false, false, true, true]);
});

test('the streets hold fewer vehicles at night, at once when the hour is set and not when it only passes', () => {
 const net = createNetwork(read('traffic-network'));
 const roads = new Map(read('geography').roads.map(r => [r.id, r]));
 const advance = simulation(net, roads, () => 4, false);
 const eye = {x: 40, z: 60};
 let time = 0,
  seconds = 17 * hour;
 // The clock runs with the simulation unless it is set.
 function run(duration, each = () => {}) {
  let actors = [];
  for (const end = time + duration; time < end; time += 0.08, seconds += 0.08) {
   const before = actors.length;
   actors = advance(time, eye, [], {seconds: seconds % (24 * hour), weekend: false});
   each(actors, before);
  }
  return actors;
 }
 const evening = run(30).length;
 assert.ok(evening > 40, evening + ' vehicles at five in the evening');
 // Set to three in the morning: the scene is another moment at once.
 seconds = 3 * hour;
 const night = run(0.08).slice();
 assert.ok(night.length < evening * 0.15, night.length + ' vehicles at three in the morning');
 assert.ok(run(30).length < evening * 0.15);
 // Set back: filled where the streets stand, within seconds.
 seconds = 17 * hour;
 assert.ok(run(8).length > evening * 0.7);
 // Midnight passing is not the hour being set: nothing is cut.
 seconds = 24 * hour - 2;
 run(4, (actors, before) => assert.ok(actors.length >= before - 3, 'cut from ' + before + ' to ' + actors.length));
});

test('as the evening passes the streets empty by themselves, and no vehicle is taken off', () => {
 const net = createNetwork(read('traffic-network'));
 const roads = new Map(read('geography').roads.map(r => [r.id, r]));
 const advance = simulation(net, roads, () => 4, false);
 const eye = {x: 40, z: 60};
 let time = 0,
  actors = [];
 for (; time < 30; time += 0.08) actors = advance(time, eye, [], {seconds: 18 * hour, weekend: false});
 const peak = actors.length;
 assert.ok(peak > 40, peak + ' vehicles at six in the evening');
 // The clock runs 125 times faster than the streets: five hours in under
 // two and a half minutes, ten seconds at a time, which is no setting of
 // the hour. The share of cars falls from 0.85 to 0.16 on the way.
 let largest = 0,
  seconds = 18 * hour;
 for (; seconds < 23 * hour; seconds += 10, time += 0.08) {
  // Who is gone, not how many fewer: arrivals would hide a removal.
  const before = [...actors];
  actors = advance(time, eye, [], {seconds, weekend: false});
  const still = new Set(actors);
  largest = Math.max(largest, before.filter(actor => !still.has(actor)).length);
 }
 assert.ok(largest <= 3, largest + ' vehicles left in one update');
 assert.ok(actors.length < peak * 0.6, actors.length + ' of ' + peak + ' vehicles left at eleven');
 assert.ok(actors.length > 0);
});

test('choosing another kind of day while time stands still fills the streets anew', () => {
 const net = createNetwork(read('traffic-network'));
 const roads = new Map(read('geography').roads.map(r => [r.id, r]));
 const advance = simulation(net, roads, () => 4, false);
 const eye = {x: 40, z: 60};
 // Seven in the morning: the peak on a working day, hardly anyone at the weekend.
 const clock = {seconds: 7 * hour, weekend: false};
 let time = 0,
  actors = [];
 for (; time < 30; time += 0.08) actors = advance(time, eye, [], clock);
 const working = actors.length;
 assert.ok(working > 40);
 // The same frame again is the same scene.
 assert.equal(advance(time - 0.08, eye, [], clock).length, working);
 const free = advance(time - 0.08, eye, [], {...clock, weekend: true}).length;
 assert.ok(free < working * 0.4, free + ' of ' + working + ' vehicles on a Saturday');
 // Time running into another day takes nobody off the road.
 const back = advance(time, eye, [], {...clock, weekend: false}).length;
 assert.ok(back >= free - 3);
});
