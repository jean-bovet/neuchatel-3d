import assert from 'node:assert/strict';
import test from 'node:test';
import {createFlow, idm, overlap} from '../../src/moving/roadUsers/flow.ts';
import {crossroads, streets} from './helpers/streets.mjs';

const step = 0.05;
const carHalf = 2.3;

// A flow on a test network, with helpers to put vehicles on it and run it.
function scene({network, through}, roads = new Map()) {
 const flow = createFlow(network, roads);
 function add(path, distance, mode = 'car', pace = 1) {
  const actor = flow.place(flow.route(through(...path), mode), mode, distance, pace);
  flow.actors.push(actor);
  return actor;
 }
 // Run for some seconds from a start time. `each` sees every step. No two
 // bodies may ever touch.
 function run(seconds, from = 0, each = () => {}) {
  for (let t = from; t < from + seconds; t += step) {
   flow.tick(step, t, []);
   for (const [i, a] of flow.actors.entries()) {
    for (const b of flow.actors.slice(0, i)) assert.ok(!overlap(a, b), 'touching at ' + t.toFixed(2) + ' s');
   }
   each(t);
  }
 }
 return {flow, add, run};
}
// Distance along the route at which the centre of the crossroads lies.
const centre = 80;

test('a driver speeds up to the wanted speed, holds it and brakes for what is ahead', () => {
 for (const mode of ['car', 'bicycle']) {
  assert.ok(idm(mode, 0, 10) > 1);
  assert.ok(Math.abs(idm(mode, 10, 10)) < 1e-9);
  assert.ok(idm(mode, 12, 10) < 0);
  assert.ok(idm(mode, 10, 10, 200, 0) > -0.2, 'a distant leader at the same speed barely matters');
  assert.ok(idm(mode, 10, 10, 12, 10) < -3, 'a standing obstacle close ahead');
  assert.ok(idm(mode, 10, 10, 0, 10) >= -8, 'braking is bounded');
  assert.ok(idm(mode, 5, 0) < 0, 'no wanted speed means stop');
  assert.ok(idm(mode, 8, 10, 15, 4) < idm(mode, 8, 10, 15, 0), 'closing fast brakes harder');
 }
});

test('alone on a street a car reaches the street speed and keeps to it', () => {
 const {add, run} = scene(
  streets(
   [
    [0, 0],
    [400, 0]
   ],
   [['primary', [0, 1]]]
  )
 );
 const car = add([0, 1], 5);
 car.velocity = 0;
 let top = 0;
 run(20, 0, () => (top = Math.max(top, car.velocity)));
 assert.ok(top > 10.5 && top <= 11.01);
 assert.ok(car.distance > 150);
});

test('a follower queues behind a car held at a red light and both leave on green', () => {
 const streetsWithLight = crossroads({control: 'traffic_signals'});
 const {flow, add, run} = scene(streetsWithLight);
 const approach = streetsWithLight.edge(1, 0);
 // Start as the light turns red for this approach.
 let start = 0;
 while (!(flow.rules.red(approach, start) && !flow.rules.red(approach, start - 0.5))) start += 0.5;
 const first = add([1, 0, 3], 40),
  second = add([1, 0, 3], 22);
 const line = centre - first.stops[0].hold;
 let t = start;
 run(12, start, now => {
  t = now;
  assert.ok(first.distance + carHalf <= line + 0.01, 'front over the line on red');
 });
 assert.ok(flow.rules.red(approach, t));
 assert.equal(first.velocity, 0);
 assert.equal(second.velocity, 0);
 assert.ok(line - first.distance - carHalf < 1, 'stops at the line, not well before it');
 const gap = first.distance - second.distance - 2 * carHalf;
 assert.ok(gap > 1 && gap < 3, 'a car length apart: ' + gap.toFixed(2));
 run(30, t + step);
 assert.ok(first.distance > centre + 20 && second.distance > centre);
});

test('the side street waits for the larger road, which does not slow', () => {
 const {add, run} = scene(crossroads());
 const main = add([1, 0, 3], 20),
  side = add([4, 0, 2], 40);
 let slowest = Infinity,
  sideSlowest = Infinity;
 run(25, 0, () => {
  if (main.distance < centre + 10) slowest = Math.min(slowest, main.velocity);
  if (main.distance < centre && side.distance > centre) assert.fail('the side street went first');
  if (side.distance < centre) sideSlowest = Math.min(sideSlowest, side.velocity);
 });
 assert.ok(slowest > 9, 'the larger road kept its speed: ' + slowest.toFixed(1));
 assert.ok(sideSlowest < 3, 'the side street held back: ' + sideSlowest.toFixed(1));
 assert.ok(side.distance > centre + 10, 'then the side street crossed');
});

test('an empty larger road does not hold the side street', () => {
 const {add, run} = scene(crossroads());
 const side = add([4, 0, 2], 40);
 let slowest = Infinity;
 run(15, 0, () => (slowest = Math.min(slowest, side.velocity)));
 assert.ok(slowest > 5 && side.distance > centre + 20);
});

test('a left turn waits for oncoming traffic, and equals go in order of arrival', () => {
 const {add, run} = scene(crossroads());
 const oncoming = add([1, 0, 3], 30),
  turning = add([3, 0, 4], 55);
 let waited = false;
 run(25, 0, () => {
  if (oncoming.distance < centre && turning.distance > centre + 1) assert.fail('turned across oncoming traffic');
  if (turning.velocity < 1.5 && turning.distance < centre) waited = true;
 });
 assert.ok(waited && turning.distance > centre + 10 && oncoming.distance > centre + 10);

 const equal = scene(crossroads({minor: 'primary'}));
 const early = equal.add([4, 0, 2], 50),
  late = equal.add([1, 0, 3], 30);
 equal.run(25, 0, () => {
  if (early.distance < centre && late.distance > centre + 1) assert.fail('the later arrival went first');
 });
 assert.ok(early.distance > centre && late.distance > centre);
});

test('a stop sign means a full stop, a give-way sign only slows', () => {
 const signed = control => scene(crossroads({west: [4, 5, 0], signs: [[-5, 0, control]]}));
 const halt = signed('stop');
 const stopping = halt.add([4, 5, 0, 2], 40);
 let stood = 0;
 halt.run(25, 0, () => {
  if (stopping.velocity === 0 && stopping.distance < centre) stood += step;
 });
 assert.ok(stood > 0.7 && stood < 4, 'stood for ' + stood.toFixed(1) + ' s');
 assert.ok(stopping.distance > centre + 10);

 const give = signed('give_way');
 const yielding = give.add([4, 5, 0, 2], 40);
 let slowest = Infinity;
 give.run(20, 0, () => {
  if (yielding.distance < centre) slowest = Math.min(slowest, yielding.velocity);
 });
 assert.ok(slowest > 2 && slowest < 4.5, 'slowed to ' + slowest.toFixed(1));
 assert.ok(yielding.distance > centre + 10);
});

test('a car keeps the junction clear when the way out is full', () => {
 // East of the crossroads a pedestrian light holds a car whose tail leaves
 // no room beyond the junction.
 const layout = streets(
  [
   [0, 0],
   [0, -80],
   [120, 0],
   [0, 80],
   [-80, 0],
   [11, 0, 'traffic_signals']
  ],
  [
   ['primary', [1, 0, 3]],
   ['primary', [4, 0, 5, 2]]
  ]
 );
 const {flow, add, run} = scene(layout);
 const light = layout.edge(0, 5);
 let start = 0;
 while (!(flow.rules.red(light, start) && !flow.rules.red(light, start - 0.5))) start += 0.5;
 const held = add([4, 0, 5, 2], centre + 4),
  arriving = add([4, 0, 5, 2], 45);
 held.velocity = 0;
 const line = centre - arriving.stops[0].hold;
 let waited = false;
 run(7, start, () => {
  assert.ok(flow.rules.red(light, start + 6.9));
  assert.ok(arriving.distance + carHalf <= line + 0.01, 'entered a junction it could not leave');
  if (arriving.velocity === 0) waited = true;
 });
 assert.ok(waited);
 run(25, start + 7);
 assert.ok(arriving.distance > centre + 20);
});

test('traffic on a roundabout is not held up by a car waiting to enter', () => {
 const ring = streets(
  [
   [0, 0],
   [22, 0],
   [22, 22],
   [0, 22],
   [-80, 0],
   [0, -80]
  ],
  [
   ['residential', [0, 1, 2, 3, 0], {oneway: true, roundabout: true}],
   ['primary', [4, 0], {oneway: true}],
   ['primary', [1, 5], {oneway: true}]
  ]
 );
 const {add, run} = scene(ring);
 const round = add([2, 3, 0, 1, 5], 2),
  entering = add([4, 0, 1, 5], 52);
 const ringStart = round.distance;
 let slowest = Infinity;
 run(25, 0, () => {
  if (round.distance < ringStart + 40) slowest = Math.min(slowest, round.velocity);
 });
 assert.ok(slowest > 2, 'the circulating car kept moving: ' + slowest.toFixed(1));
 assert.ok(round.stops.at(-1).d < round.distance && entering.stops.at(-1).d < entering.distance);
 assert.ok(round.distance - round.stops.at(-1).d > entering.distance - entering.stops.at(-1).d, 'and left first');
});

test('oncoming cars squeeze past each other on a narrow street', () => {
 const lane = streets(
  [
   [0, 0],
   [120, 0]
  ],
  [['service', [0, 1]]]
 );
 const {add, run} = scene(lane);
 const east = add([0, 1], 10),
  west = add([1, 0], 10);
 let slowest = Infinity;
 run(40, 0, () => (slowest = Math.min(slowest, east.velocity, west.velocity)));
 assert.ok(slowest > 1 && slowest <= 2.6, 'slowed to ' + slowest.toFixed(1));
 assert.ok(east.distance > 100 && west.distance > 100);
});

test('a car passes a cyclist only where the lane leaves room, and a rider filters past a queue', () => {
 const road = streets(
  [
   [0, 0],
   [400, 0]
  ],
  [['primary', [0, 1]]]
 );
 // The first way of a test network has id 1. Nine metres leave room to pass.
 for (const [width, passes] of [
  [9, true],
  [6, false]
 ]) {
  const {add, run} = scene(road, new Map([[1, {width}]]));
  const rider = add([0, 1], 40, 'bicycle'),
   car = add([0, 1], 10);
  run(25);
  assert.equal(car.distance > rider.distance, passes, width + ' m wide');
  if (!passes) assert.ok(rider.distance - car.distance < 12, 'the car follows closely');
 }

 const lit = crossroads({control: 'traffic_signals'});
 const queue = scene(lit, new Map([[1, {width: 9}]]));
 const approach = lit.edge(1, 0);
 let start = 0;
 while (!(queue.flow.rules.red(approach, start) && !queue.flow.rules.red(approach, start - 0.5))) start += 0.5;
 const back = queue.add([1, 0, 3], 30),
  front = queue.add([1, 0, 3], 45),
  filtering = queue.add([1, 0, 3], 5, 'bicycle');
 queue.run(14, start);
 assert.ok(filtering.distance > back.distance, 'the rider passed the waiting cars');
 assert.ok(filtering.distance + 1 <= centre - filtering.stops[0].hold + 0.01, 'and waits at the same line');
 assert.equal(front.velocity, 0);
});

test('two vehicles driving into each other do not stand there for ever', () => {
 // Two one-way streets meet at a sharp angle and carry on as one.
 const fork = streets(
  [
   [0, 0],
   [-60, -8],
   [-60, 8],
   [80, 0]
  ],
  [
   ['primary', [1, 0], {oneway: true}],
   ['primary', [2, 0], {oneway: true}],
   ['primary', [0, 3], {oneway: true}]
  ]
 );
 const {flow, add} = scene(fork);
 const a = add([1, 0, 3], 40),
  b = add([2, 0, 3], 40);
 for (let t = 0; t < 40; t += step) flow.tick(step, t, []);
 assert.ok(a.distance > 70 && b.distance > 70, 'both got through the merge');
 assert.ok(!overlap(a, b));
});
