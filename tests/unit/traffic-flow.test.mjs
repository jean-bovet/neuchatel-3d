import assert from 'node:assert/strict';
import test from 'node:test';
import {createFlow, idm, overlap} from '../../src/moving/roadUsers/flow.ts';
import {at} from '../../src/moving/roadUsers/path.ts';
import {crossroads, streets} from '../helpers/streets.mjs';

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
 function run(seconds, from = 0, each = () => {}, buses = []) {
  for (let t = from; t < from + seconds; t += step) {
   flow.tick(step, t, buses);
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

// The first half second at which the light of an approach turns red, or green.
function turns(rules, approach, red) {
 for (let t = 0.5; t < 200; t += 0.5) {
  if (rules.red(approach, t) === red && rules.red(approach, t - 0.5) !== red) return t;
 }
 assert.fail('the light never turns ' + (red ? 'red' : 'green'));
}
// A bus standing in the crossroads' southbound or eastbound lane, its middle
// this far past the centre, or before it when negative.
const standingBus = (past, eastbound = false) =>
 eastbound
  ? {x: past, z: 1.68, yaw: 0, layer: 0, halfWidth: 1.4, ahead: []}
  : {x: -1.68, z: past, yaw: -Math.PI / 2, layer: 0, halfWidth: 1.4, ahead: []};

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
 const start = turns(flow.rules, approach, true);
 const first = add([1, 0, 3], 40),
  second = add([1, 0, 3], 22);
 // As if both drivers had already lost patience at this line.
 first.heldAt = second.heldAt = 0;
 first.held = second.held = 20;
 const line = centre - first.stops[0].hold;
 let t = start;
 run(12, start, now => {
  t = now;
  assert.ok(first.distance + carHalf <= line + 0.01, 'front over the line on red');
 });
 assert.ok(flow.rules.red(approach, t));
 assert.equal(first.velocity, 0);
 assert.equal(second.velocity, 0);
 assert.deepEqual([first.heldAt, second.heldAt], [-1, -1], 'a red light does not wear on patience');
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
 // East of the crossroads a bus holds a car whose tail leaves no room
 // beyond the junction.
 const {add, run} = scene(crossroads({minor: 'primary'}));
 const held = add([4, 0, 2], centre + 6),
  arriving = add([4, 0, 2], 45);
 held.velocity = 0;
 const line = centre - arriving.stops[0].hold;
 run(12, 0, () => assert.ok(arriving.distance + carHalf <= line + 0.01, 'entered a junction it could not leave'), [
  standingBus(18, true)
 ]);
 assert.ok(held.distance < centre + 12, 'the car ahead is still held');
 assert.equal(arriving.velocity, 0);
 assert.ok(line - arriving.distance - carHalf < 1, 'waits at the line');
 run(20, 12);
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
 const start = turns(queue.flow.rules, approach, true);
 const back = queue.add([1, 0, 3], 30),
  front = queue.add([1, 0, 3], 45),
  filtering = queue.add([1, 0, 3], 5, 'bicycle');
 queue.run(14, start);
 assert.ok(filtering.distance > back.distance, 'the rider passed the waiting cars');
 assert.ok(filtering.distance + 1 <= centre - filtering.stops[0].hold + 0.01, 'and waits at the same line');
 assert.equal(front.velocity, 0);
});

// Two one-way streets meet at a sharp angle and carry on east as one.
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

test('two vehicles driving into each other do not stand there for ever', () => {
 for (const tick of [0.016, step, 0.08]) {
  const {flow, add} = scene(fork);
  const a = add([1, 0, 3], 40),
   b = add([2, 0, 3], 40);
  let first;
  for (let t = 0; t < 40; t += tick) {
   flow.tick(tick, t, []);
   first ??= a.distance > 75 ? a : b.distance > 75 ? b : undefined;
  }
  assert.ok(a.distance > 75 && b.distance > 75, 'both got through the merge');
  assert.equal(first, a, 'the older vehicle first, whatever the frame rate');
  assert.ok(!overlap(a, b));
 }
});

test('a car about to turn stays behind the rider instead of cutting across', () => {
 // Wide enough for a rider beside a car. The car turns right at the
 // crossroads, across the way of the rider who rides straight on. In the
 // second network a node splits the approach 3 m before the crossroads,
 // and in the third a side street leaves from that node.
 const split = side =>
  streets(
   [
    [0, 0],
    [0, -80],
    [80, 0],
    [0, 80],
    [-80, 0],
    [0, -3],
    [60, -3]
   ],
   [['primary', [1, 5, 0, 3]], ['residential', [4, 0, 2]], ...(side ? [['residential', [5, 6]]] : [])]
  );
 for (const [network, via] of [
  [crossroads(), []],
  [split(false), [5]],
  [split(true), [5]]
 ]) {
  for (const tick of [0.016, step, 0.08]) {
   const {flow, add} = scene(network, new Map([[1, {width: 9}]]));
   const rider = add([1, ...via, 0, 3], 40, 'bicycle'),
    car = add([1, ...via, 0, 4], 13);
   for (let t = 0; t < 30; t += tick) {
    flow.tick(tick, t, []);
    assert.ok(!overlap(car, rider), 'touching at ' + t.toFixed(2) + ' s');
    if (rider.distance < centre) assert.ok(car.distance < rider.distance, 'the car passed before its turn');
   }
   assert.ok(car.distance > centre + 20, 'the car got round the corner');
   assert.ok(rider.distance > centre + 20, 'the rider went on');
  }
 }
});

test('a car and a rider side by side on the junction do not wait on each other', () => {
 // Both standing, the rider a little behind, the car about to turn across.
 for (const tick of [0.033, step, 0.08]) {
  const {flow, add} = scene(crossroads(), new Map([[1, {width: 9}]]));
  const rider = add([1, 0, 3], centre - 13, 'bicycle'),
   car = add([1, 0, 4], centre - 12);
  car.velocity = rider.velocity = 0;
  for (let t = 0; t < 30; t += tick) flow.tick(tick, t, []);
  assert.ok(car.distance > centre + 20, 'the car got round the corner');
  assert.ok(rider.distance > centre + 20, 'the rider went on');
 }
});

// Three one-way streets along the sides of a triangle 7 m wide, each running
// on 60 m past both corners. A car 2.5 m along a side has the tail of the
// car on the next side across its way, and is not in the way of that car.
function pinwheel() {
 const side = 7,
  radius = side / Math.sqrt(3);
 const corners = [0, 1, 2].map(i => {
  const angle = (i * 2 * Math.PI) / 3;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
 });
 const nodes = [...corners],
  ways = [],
  along = [];
 for (const [i, [x, z]] of corners.entries()) {
  const [nx, nz] = corners[(i + 1) % 3];
  const u = [(nx - x) / side, (nz - z) / side];
  along.push(u);
  nodes[3 + i] = [x - 60 * u[0], z - 60 * u[1]];
  nodes[6 + i] = [nx + 60 * u[0], nz + 60 * u[1]];
  ways.push(['primary', [3 + i, i, (i + 1) % 3, 6 + i], {oneway: true}]);
 }
 const {flow, add} = scene(streets(nodes, ways));
 const car = i => {
  const a = add([3 + i, i, (i + 1) % 3, 6 + i], 62.5);
  a.velocity = 0;
  return a;
 };
 return {flow, car, corners, along};
}

test('cars refusing each other round a ring get going again', () => {
 for (const tick of [0.016, step, 0.08]) {
  const {flow, car} = pinwheel();
  const cars = [0, 1, 2].map(car);
  for (const [i, a] of cars.entries()) assert.ok(!overlap(a, cars[(i + 1) % 3]), 'apart at the start');
  // The oldest is moved last in each step: age decides, not the order.
  flow.actors.reverse();
  let t = 0,
   others;
  for (; t < 2.5; t += tick) flow.tick(tick, t, []);
  for (const a of cars) assert.ok(a.distance < 64 && a.jam > 1, 'each is refused by the next: ' + a.distance);
  const held = cars[1].distance;
  for (; t < 30; t += tick) {
   flow.tick(tick, t, []);
   // Where the two younger ones are once the oldest has gone a metre and a half.
   if (cars[0].distance > held + 1.5) others ??= [cars[1].distance, cars[2].distance];
  }
  assert.ok(Math.max(...others) < held + 0.5, 'the oldest went alone, the others waited: ' + others);
  for (const a of cars) assert.ok(a.distance > 80, 'and all three got away: ' + a.distance);
 }
});

test('a car let through a ring finishes even if the ring comes undone', () => {
 for (const tick of [0.016, step, 0.08]) {
  const {flow, car, corners, along} = pinwheel();
  const cars = [0, 1, 2].map(car);
  const [x, z] = corners[1],
   [ux, uz] = along[1];
  const bus = {x: x + 11 * ux, z: z + 11 * uz, yaw: Math.atan2(-uz, ux), layer: 0, halfWidth: 1.4, ahead: []};
  // From the moment the oldest is in the second car, a bus holds the second.
  let since, clear;
  for (let t = 0; t < 30 && clear === undefined; t += tick) {
   flow.tick(tick, t, since === undefined ? [] : [bus]);
   const touching = overlap(cars[0], cars[1]);
   if (touching) since ??= t;
   else if (since !== undefined) clear = t;
  }
  assert.ok(since > 3, 'let through after the standoff: ' + since);
  assert.ok(clear - since < 4, 'and out of the other car soon after: ' + (clear - since));
 }
});

test('a ring broken by a bus is no ring any more', () => {
 for (const tick of [0.016, step, 0.08]) {
  const {flow, car, corners, along} = pinwheel();
  const cars = [0, 1, 2].map(car);
  let t = 0;
  for (; t < 2; t += tick) flow.tick(tick, t, []);
  // A bus now holds the second car, which stops pushing into the third.
  const [x, z] = corners[1],
   [ux, uz] = along[1];
  const bus = {x: x + 11 * ux, z: z + 11 * uz, yaw: Math.atan2(-uz, ux), layer: 0, halfWidth: 1.4, ahead: []};
  for (; t < 20; t += tick) {
   flow.tick(tick, t, [bus]);
   assert.ok(!overlap(cars[0], cars[1]), 'touching at ' + t.toFixed(2) + ' s');
  }
  assert.ok(cars[0].jam > 10 && cars[0].distance < 64, 'the first car is still refused: ' + cars[0].distance);
 }
});

test('a car refused by one that is merely held does not drive through it', () => {
 for (const tick of [0.016, step, 0.08]) {
  const {flow, add} = scene(fork);
  // A bus just past the merge holds the car that arrives first. The
  // older one comes up beside it, each facing the other.
  const older = add([2, 0, 3], 25),
   held = add([1, 0, 3], 45);
  const bus = {x: 7, z: 0, yaw: 0, layer: 0, halfWidth: 1.4, ahead: []};
  for (let t = 0; t < 40; t += tick) {
   flow.tick(tick, t, [bus]);
   assert.ok(!overlap(older, held), 'touching at ' + t.toFixed(2) + ' s');
  }
  assert.ok(older.jam > 10, 'the older car kept being refused: ' + older.jam);
 }
});

test('the wait at one line does not count at the next', () => {
 // A pedestrian light 3 m before the crossroads. Beyond the crossroads a
 // bus holds a car, which leaves no room on the way out.
 const lit = crossroads({minor: 'primary', west: [4, 5, 0], signs: [[-3, 0, 'traffic_signals']]});
 const {flow, add} = scene(lit);
 const start = turns(flow.rules, lit.edge(4, 5), false);
 const car = add([4, 5, 0, 2], 40);
 add([4, 5, 0, 2], centre + 5).velocity = 0;
 const [light, cross] = car.stops;
 const front = () => car.distance + carHalf;
 let first, second;
 for (let t = start; t < start + 38; t += step) {
  flow.tick(step, t, [standingBus(13, true)]);
  if (front() > light.d - light.hold + 0.5) first ??= t;
  if (front() > cross.d - cross.hold + 0.5) second ??= t;
 }
 assert.ok(first - start > 12, 'held at the light for want of room, then edged in: ' + (first - start));
 assert.ok(second - first > 12, 'and waited as long again at the crossroads: ' + (second - first));
});

test('a driver who never gets a gap edges in after a while and gets through', () => {
 // A steady stream on the larger road leaves no gap for the side street.
 const {flow, add} = scene(crossroads());
 const waiting = add([4, 0, 2], 40);
 for (const d of [27, 49, 71]) add([1, 0, 3], d);
 let through,
  sent = 0;
 for (let t = 0; t < 60 && !through; t += step) {
  if (t >= sent) {
   add([1, 0, 3], 5);
   sent += 2;
  }
  flow.tick(step, t, []);
  for (let i = flow.actors.length - 1; i >= 0; i--) {
   if (flow.actors[i].distance > 150) flow.actors.splice(i, 1);
  }
  if (waiting.distance > centre + 10) through = t;
 }
 assert.ok(through > 12, 'it waited first: ' + through);
 assert.ok(through < 40, 'and then got through');
});

test('a refused move leaves the place on the route untouched', () => {
 // A car about to pass the middle of the crossroads at speed, and a rider
 // standing just beyond it in the cross street.
 const {flow, add} = scene(crossroads());
 const car = add([4, 0, 2], centre - 0.1),
  rider = add([3, 0, 1], centre - 1, 'bicycle');
 car.velocity = 10;
 rider.velocity = 0;
 assert.ok(!overlap(car, rider));
 // The car has decided to go, and for this test the far side of the
 // junction ends where its tail would be after the move.
 car.go = 0;
 car.stops[0].exit = -0.2 - carHalf;
 const {at, leg, rem} = car;
 flow.tick(step, 0, []);
 assert.equal(car.distance, centre - 0.1, 'the move into the rider is refused');
 assert.equal(car.velocity, 0);
 assert.deepEqual([car.at, car.leg, car.rem], [at, leg, rem]);
 assert.equal(car.go, 0, 'the junction is not behind yet');
 assert.ok(Math.abs(car.rem - 0.1) < 1e-6, 'the middle is still ahead');
});

test('a car that stopped for a bus on green does not then run the red', () => {
 const lit = crossroads({control: 'traffic_signals'});
 const {flow, add} = scene(lit);
 const approach = lit.edge(1, 0);
 const green = turns(flow.rules, approach, false),
  red = turns(flow.rules, approach, true);
 const from = green < red ? green : green - 40;
 // Too close and too fast to stop at the line in comfort: the car decides to go.
 const car = add([1, 0, 3], 52);
 const line = centre - car.stops[0].hold;
 // The bus stands before the waiting line until the light is red.
 const bus = standingBus(-14);
 let t = from,
  decided = false;
 for (; t < red + 2; t += step) {
  flow.tick(step, t, [bus]);
  decided ||= car.go === 0;
 }
 assert.ok(decided, 'the car had decided to go');
 assert.equal(car.go, -1, 'and gave that up behind the bus');
 assert.equal(car.velocity, 0);
 assert.ok(car.distance + carHalf < line - 8, 'stopped behind the bus, well short of the line');
 for (const until = t + 40; flow.rules.red(approach, t); t += step) {
  assert.ok(t < until, 'the light stays red');
  flow.tick(step, t, []);
  assert.ok(car.distance + carHalf <= line + 0.01, 'over the line on red once the bus has left');
 }
 for (const until = t + 15; t < until; t += step) flow.tick(step, t, []);
 assert.ok(car.distance > centre + 10, 'and goes on green');
});

test('a queue behind a vehicle standing on the junction stays behind the line', () => {
 for (const tick of [0.016, 0.08]) {
  const lit = crossroads({control: 'traffic_signals'});
  const {flow, add} = scene(lit);
  const approach = lit.edge(1, 0);
  const red = turns(flow.rules, approach, true);
  // A bus beyond the middle holds the first car on the junction.
  const first = add([1, 0, 3], centre - 2),
   second = add([1, 0, 3], 55);
  first.velocity = 0;
  const line = centre - second.stops[0].hold;
  for (let t = red; t < red + 10; t += tick) {
   flow.tick(tick, t, [standingBus(11)]);
   assert.ok(second.distance + carHalf <= line + 0.01, 'crept over the line behind the standing car');
  }
  assert.ok(first.distance < centre + 4 && first.velocity === 0, 'the first car is still on the junction');
  assert.equal(second.velocity, 0);
 }
});

test('a driver who ends up behind a standing vehicle starts the wait again', () => {
 // A bus holds the first car on the junction. The second stands at the
 // line behind it, its patience already gone.
 const {flow, add} = scene(crossroads());
 const line = centre - 6.5;
 const first = add([1, 0, 3], line + 1 + carHalf),
  second = add([1, 0, 3], line - 0.1 - carHalf);
 assert.equal(second.stops[0].hold, 6.5);
 first.velocity = second.velocity = 0;
 second.heldAt = 0;
 second.held = 20;
 for (let t = 0; t < 5; t += step) {
  flow.tick(step, t, [standingBus(5)]);
  assert.equal(first.velocity, 0);
  assert.ok(second.distance + carHalf <= line + 0.01, 'forced the way into the car ahead');
 }
 assert.equal(second.heldAt, -1);
});

test('a light just before a junction keeps the two waiting lines in route order', () => {
 const near = streets(
  [
   [0, 0],
   [0, -80],
   [80, 0],
   [0, 80],
   [-80, 0],
   [-3, 0, 'traffic_signals']
  ],
  [
   ['primary', [1, 0, 3]],
   ['primary', [4, 5, 0, 2]]
  ]
 );
 const {flow} = scene(near);
 const [light, junction] = flow.route(near.through(4, 5, 0, 2), 'car').stops;
 assert.ok(light.gate && junction.gate);
 assert.ok(light.d - light.hold < junction.d - junction.hold);
 assert.ok(junction.hold > 0 && junction.hold < 3);
});

// A street 400 m long eastwards, with a driveway 9 m long on its right at
// 50 m and another at 320 m. Cars keep right: the lane lies south of the axis.
const avenue = () =>
 streets(
  [
   [0, 0],
   [200, 0],
   [400, 0]
  ],
  [['residential', [0, 1, 2]]]
 );
const driveway = x => [
 {x, z: 0},
 {x, z: 9}
];
const lineEnd = a => a.line.at(-1).distance;

test('a trip can start up a driveway and end up another, and knows where it is on the street', () => {
 const town = avenue();
 const {flow} = scene(town);
 const trip = flow.route(town.through(0, 1, 2), 'car', {
  from: {distance: 50, lead: driveway(50)},
  to: {distance: 120, lead: driveway(320)}
 });
 const {line} = trip;
 assert.deepEqual([line[0].x, line[0].z], [50, 9]);
 assert.deepEqual([line.at(-1).x, line.at(-1).z], [320, 9]);
 const length = line.at(-1).distance;
 assert.ok(length > 270 && length < 290, 'the line is ' + length.toFixed(0) + ' m long');
 // The turns are rounded: the line is shorter than the driveways and the
 // street end to end, and says itself where it joins and leaves the street.
 assert.ok(trip.enter > 5 && trip.enter < 9 && trip.leave > length - 9 && trip.leave < length - 5);
 // What is left of the first section where the driveway joins it, and
 // where the last would end, both measured at the car's place on the street.
 const joined = at(line, trip.enter),
  left = at(line, trip.leave);
 assert.ok(Math.abs(trip.merge - (200 - joined.x)) < 1e-9 && trip.merge < 150 && trip.merge > 148);
 assert.ok(Math.abs(trip.last - trip.leave - (400 - left.x)) < 1e-9);
 // In between the line runs straight in the lane: the two measures agree.
 assert.ok(Math.abs(trip.leave - trip.enter - (left.x - joined.x)) < 0.5);
 // Both driveways are on the right: no other lane is crossed.
 assert.ok(!trip.crossIn && !trip.crossOut);
 // The car waits with its nose at the side of the street, 2.63 m from the axis.
 // The axis of the street is the line z = 0.
 const nose = at(line, trip.kerb);
 assert.ok(Math.abs(nose.z - 2.93) < 0.01, 'waits ' + nose.z.toFixed(2) + ' m from the axis');
 // A driveway that meets the street at a slant: the same distance from
 // the axis, not from the point where it joins.
 for (const lead of [
  [
   {x: 50, z: 0},
   {x: 60, z: 5}
  ],
  [
   {x: 50, z: 0},
   {x: 40, z: 5}
  ],
  [
   {x: 50, z: 0},
   {x: 60, z: -5}
  ]
 ]) {
  const slant = flow.route(town.through(0, 1, 2), 'car', {from: {distance: 50, lead}});
  const front = at(slant.line, slant.kerb);
  assert.ok(Math.abs(Math.abs(front.z) - 2.93) < 0.01, 'waits ' + front.z.toFixed(2) + ' m from the axis');
  assert.equal(Math.sign(front.z), Math.sign(lead[1].z));
 }
 assert.equal(trip.stops.length, 1);
 assert.equal(trip.stops[0].node, 1);
 // Halfway, the car is in its lane, right of the axis.
 const car = flow.place(trip, 'car', length / 2, 1);
 assert.ok(car.z > 0.5 && car.z < 2 && !car.off);
 // A trip with neither starts and ends with its sections.
 const whole = flow.route(town.through(0, 1, 2), 'car');
 assert.equal(whole.enter, 0);
 assert.equal(whole.leave, whole.line.at(-1).distance);
 assert.equal(whole.last, whole.leave);
 assert.equal(whole.merge, 200);
 // On one section only, between two places along it.
 const short = flow.route(town.through(0, 1), 'car', {from: {distance: 30}, to: {distance: 90}});
 assert.ok(Math.abs(short.line.at(-1).distance - 60) < 1e-9);
 assert.equal(short.last, 170);
});

test('a car coming out of a driveway waits off the street for the lane, then joins it', () => {
 const town = avenue();
 const {flow, add, run} = scene(town);
 const trip = flow.route(town.through(0, 1, 2), 'car', {from: {distance: 50, lead: driveway(50)}});
 const out = flow.place(trip, 'car', 0, 1, 0, true);
 assert.equal(out.velocity, 1);
 assert.ok(out.off);
 flow.actors.push(out);
 // Someone on the street, 25 m before the driveway at town speed.
 const passing = add([0, 1, 2], 25);
 let slowest = Infinity,
  waited = Infinity;
 run(12, 0, () => {
  if (passing.x < 55) {
   // Its front stays behind the side of the street, and nobody brakes for it.
   assert.ok(out.distance + carHalf <= trip.kerb + 0.01);
   slowest = Math.min(slowest, passing.velocity);
   waited = Math.min(waited, out.velocity);
  }
 });
 assert.ok(waited < 0.2, 'the car came to the side of the street at ' + waited.toFixed(2) + ' m/s');
 assert.ok(slowest > 7, 'the car on the street slowed to ' + slowest.toFixed(1));
 assert.ok(!out.off && out.distance > trip.enter + 10, 'the car joined the street');
 assert.ok(out.x < passing.x, 'behind the one it waited for');
});

test('a car pulls out of a driveway at once when the street is empty, and nobody is asked to pull out in front of someone', () => {
 const town = avenue();
 const {flow, run} = scene(town);
 const trip = flow.route(town.through(0, 1, 2), 'car', {from: {distance: 50, lead: driveway(50)}});
 const out = flow.place(trip, 'car', 0, 1, 0, true);
 flow.actors.push(out);
 let stood = 0;
 run(6, 0, () => {
  if (out.velocity === 0) stood++;
  if (out.off) assert.ok(out.velocity <= 2.5 + 1e-9, 'walking pace on the driveway');
 });
 assert.equal(stood, 0);
 assert.ok(!out.off && out.velocity > 4);
 // With a car 20 m before the driveway, and with one just past it.
 for (const [at, expected] of [
  [30, true],
  [54, true],
  [120, false]
 ]) {
  const street = scene(town);
  street.add([0, 1, 2], at);
  street.run(0.05);
  assert.equal(street.flow.taken(street.flow.place(trip, 'car', 0, 1, 0, true)), expected, 'a car at ' + at + ' m');
 }
});

test('a car slows on the street, turns into a driveway and leaves the lane to the one behind', () => {
 const town = avenue();
 const {flow, add, run} = scene(town);
 const trip = flow.route(town.through(0, 1, 2), 'car', {to: {distance: 120, lead: driveway(320)}});
 const home = flow.place(trip, 'car', 200, 1);
 flow.actors.push(home);
 const behind = add([0, 1, 2], 180);
 let turned = Infinity,
  arrived = Infinity,
  after = 0;
 run(40, 0, t => {
  if (home.distance >= trip.leave && turned === Infinity) {
   turned = t;
   assert.ok(home.velocity < 3, 'turning in at ' + home.velocity.toFixed(1) + ' m/s');
  }
  if (home.off) assert.ok(home.velocity < 3);
  if (home.distance >= lineEnd(home) - 0.05) arrived = Math.min(arrived, t);
  if (t > turned + 6) after = Math.max(after, behind.velocity);
 });
 assert.ok(turned < 30 && arrived < turned + 8, 'the car reached the end of its driveway');
 assert.ok(behind.x > 330, 'the car behind went on');
 assert.ok(after > 7, 'and got back to speed: ' + after.toFixed(1));
});

test('a trip that ends just past a junction does not take a car far down that street for one in its way', () => {
 const town = crossroads();
 const {flow, add, run} = scene(town);
 // From the west, across, and into a driveway 15 m past the crossroads.
 const trip = flow.route(town.through(4, 0, 2), 'car', {
  to: {
   distance: 15,
   lead: [
    {x: 15, z: 0},
    {x: 15, z: 8}
   ]
  }
 });
 const home = flow.place(trip, 'car', 30, 1);
 flow.actors.push(home);
 // Standing 60 m past the crossroads, in the same lane.
 const parked = add([4, 0, 2], centre + 60, 'car', 0.001);
 parked.velocity = 0;
 run(25);
 assert.ok(
  home.distance > trip.leave,
  'the car stopped at ' + home.distance.toFixed(0) + ' of ' + trip.leave.toFixed(0) + ' m'
 );
});

test('a vehicle grows as it comes out of a gate and shrinks into one, and only then', () => {
 const town = avenue();
 const {flow, run} = scene(town);
 const trip = flow.route(town.through(0, 1), 'car', {from: {distance: 50, lead: driveway(50)}, to: {distance: 120}});
 const out = flow.place(trip, 'car', 0, 1, 0, true);
 assert.ok(Math.abs(out.scale - 0.2) < 1e-9);
 flow.actors.push(out);
 let previous = out.scale,
  full = 0;
 run(30, 0, () => {
  if (out.distance < 3) assert.ok(out.scale >= previous - 1e-9 && out.scale < 1.001);
  else if (out.distance < lineEnd(out) - 3) {
   assert.equal(out.scale, 1);
   full++;
  }
  previous = out.scale;
 });
 assert.ok(full > 50);
 assert.ok(out.distance > lineEnd(out) - 0.5 && out.scale < 0.4, 'small at the end: ' + out.scale.toFixed(2));
 // A vehicle already on its way, as at the edge of the area, is full size.
 assert.equal(flow.place(trip, 'car', 0, 1).scale, 1);
 assert.equal(flow.place(trip, 'car', 0, 1).velocity > 3, true);
});

// The same on the other side of the street, across the westbound lane.
const opposite = x => [
 {x, z: 0},
 {x, z: -9}
];

test('a trip that starts or ends exactly at a junction still knows that junction', () => {
 const town = avenue();
 const {flow} = scene(town);
 for (const lead of [undefined, driveway(200)]) {
  // From the end of the first section: the junction is met at once.
  const out = flow.route(town.through(0, 1, 2), 'car', {from: {distance: 200, lead}});
  assert.deepEqual(
   out.stops.map(s => [s.node, s.from.to, s.to.from]),
   [[1, 1, 1]]
  );
  // The middle of a rounded turn lies a little past the corner.
  assert.ok(Math.abs(out.stops[0].d - out.enter) < 1e-9 && Math.abs(out.merge) < (lead ? 1.5 : 1e-9));
  // Past the junction the line is on the second section.
  assert.equal(at(out.line, out.enter + 20).edge, town.edge(1, 2));
  assert.ok(Math.abs(out.last - out.enter - 200) < 1.5);
  // Into a driveway at the start of the last section: the junction before
  // it is crossed. A trip that simply ends there has no junction to cross.
  const home = flow.route(town.through(0, 1, 2), 'car', {to: {distance: 0, lead}});
  assert.deepEqual(
   home.stops.map(s => s.node),
   lead ? [1] : []
  );
  assert.ok(Math.abs(home.last - home.leave - 200) < (lead ? 1.5 : 1e-9));
 }
});

test('out of a driveway on the far side, a car waits for both directions', () => {
 const town = avenue();
 const trip = scene(town).flow.route(town.through(0, 1, 2), 'car', {from: {distance: 50, lead: opposite(50)}});
 assert.equal(trip.crossIn, town.edge(1, 0));
 assert.equal(trip.crossOut, undefined);
 // Someone westbound, before the driveway, at it, and past it; then
 // eastbound in the lane joined. The westbound lane is 400 m from the east.
 for (const [path, distance, expected] of [
  [[2, 1, 0], 320, true],
  [[2, 1, 0], 349, true],
  [[2, 1, 0], 375, false],
  [[2, 1, 0], 200, false],
  [[0, 1, 2], 30, true],
  [[0, 1, 2], 120, false]
 ]) {
  const street = scene(town);
  street.add(path, distance);
  street.run(0.05);
  const out = street.flow.place(trip, 'car', 0, 1, 0, true);
  assert.equal(street.flow.taken(out), expected, path[0] + ' at ' + distance + ' m');
 }
 // It stays off the street until the westbound car is past.
 const {flow, add, run} = scene(town);
 const out = flow.place(trip, 'car', 0, 1, 0, true);
 flow.actors.push(out);
 const passing = add([2, 1, 0], 315);
 let slowest = Infinity;
 run(12, 0, () => {
  if (passing.x > 47) {
   assert.ok(out.distance + carHalf <= trip.kerb + 0.01, 'in the street in front of a car');
   slowest = Math.min(slowest, passing.velocity);
  }
 });
 assert.ok(slowest > 7, 'the car on the street slowed to ' + slowest.toFixed(1));
 assert.ok(!out.off && out.z > 0.5 && out.x > 60, 'the car crossed and joined its lane');
});

test('into a driveway on the far side, a car waits in its lane for the other direction', () => {
 const town = avenue();
 const {flow, add, run} = scene(town);
 const trip = flow.route(town.through(0, 1, 2), 'car', {to: {distance: 120, lead: opposite(320)}});
 assert.equal(trip.crossOut, town.edge(2, 1));
 assert.equal(trip.crossIn, undefined);
 const home = flow.place(trip, 'car', 270, 1);
 flow.actors.push(home);
 // Two westbound cars reach the driveway as it does.
 const first = add([2, 1, 0], 45),
  second = add([2, 1, 0], 20);
 let waited = Infinity,
  slowest = Infinity;
 run(30, 0, () => {
  if (second.x > 318) {
   // Still in its own lane, south of the axis, while they pass.
   assert.ok(home.z > 0.5 && home.distance + carHalf <= trip.leave - 4 + 0.01, 'turned across a car');
   waited = Math.min(waited, home.velocity);
   slowest = Math.min(slowest, first.velocity, second.velocity);
  }
 });
 assert.ok(waited < 0.5, 'the car waited for them, down to ' + waited.toFixed(2) + ' m/s');
 assert.ok(slowest > 7, 'nobody braked for it: ' + slowest.toFixed(1));
 assert.ok(home.distance > lineEnd(home) - 0.5 && home.z < -7, 'then turned in');
 // With nobody coming it turns without stopping.
 const empty = scene(town);
 const alone = empty.flow.place(trip, 'car', 270, 1);
 empty.flow.actors.push(alone);
 let least = Infinity;
 empty.run(20, 0, () => {
  if (alone.distance < lineEnd(alone) - 0.5) least = Math.min(least, alone.velocity);
 });
 assert.ok(least > 2, 'it slowed to ' + least.toFixed(2) + ' m/s');
 assert.ok(alone.z < -7);
});

test('a driveway that joins the street at a bend of its axis still knows the lane it crosses', () => {
 // One section from 0 to 200 m with a mapped point at 100 m.
 const town = streets(
  [
   [0, 0],
   [200, 0]
  ],
  [['residential', [0, 1], {bends: [[100, 0]]}]]
 );
 assert.equal(town.edge(0, 1).points.length, 3);
 const {flow} = scene(town);
 const east = town.through(0, 1);
 const out = flow.route(east, 'car', {from: {distance: 100, lead: opposite(100)}});
 assert.equal(out.crossIn, town.edge(1, 0));
 assert.ok(Math.abs(out.merge - 100) < 1.5);
 assert.equal(flow.route(east, 'car', {from: {distance: 100, lead: driveway(100)}}).crossIn, undefined);
 const home = flow.route(east, 'car', {to: {distance: 100, lead: opposite(100)}});
 assert.equal(home.crossOut, town.edge(1, 0));
 assert.ok(Math.abs(home.reachOut - 100) < 1.5);
 assert.equal(flow.route(east, 'car', {to: {distance: 100, lead: driveway(100)}}).crossOut, undefined);
});

test('two cars that turn across each other into driveways both get in', () => {
 const town = avenue();
 // Eastbound into a driveway on the north side, westbound into one on the
 // south side: first past each other's turn, then short of it.
 for (const [north, south] of [
  [107, 93],
  [93, 107],
  [100, 100],
  [96, 104],
  // Each stands in the other's way to its driveway: the older one goes.
  [104, 98],
  [103, 100]
 ]) {
  const {flow, run} = scene(town);
  const cars = [
   flow.place(
    flow.route(town.through(0, 1), 'car', {to: {distance: north, lead: opposite(north)}}),
    'car',
    north - 45,
    1
   ),
   // The section is 200 m long: westbound, places count from its east end.
   flow.place(
    flow.route(town.through(1, 0), 'car', {to: {distance: 200 - south, lead: driveway(south)}}),
    'car',
    200 - south - 45,
    1
   )
  ];
  flow.actors.push(...cars);
  let longest = 0;
  run(40, 0, () => {
   for (const car of cars) if (car.distance < lineEnd(car) - 0.5) longest = Math.max(longest, car.stopped);
  });
  const place = 'driveways at ' + north + ' and ' + south + ' m';
  for (const car of cars) assert.ok(car.distance > lineEnd(car) - 0.5, 'a car never got in, ' + place);
  assert.ok(longest < 8, 'a car stood ' + longest.toFixed(1) + ' s, ' + place);
 }
});

test('a car that waited for one turning into a short driveway goes on once that one has arrived and is gone', () => {
 const town = avenue();
 // Driveways 4 m long: a car is at the end of one, and taken off the
 // streets, while its tail is still over the lane it crossed.
 const short = (x, z) => [
  {x, z: 0},
  {x, z}
 ];
 for (const [north, south] of [
  [104, 98],
  [103, 100],
  [100, 100]
 ]) {
  const {flow, run} = scene(town);
  const cars = [
   flow.place(
    flow.route(town.through(0, 1), 'car', {to: {distance: north, lead: short(north, -4)}}),
    'car',
    north - 45,
    1
   ),
   flow.place(
    flow.route(town.through(1, 0), 'car', {to: {distance: 200 - south, lead: short(south, 4)}}),
    'car',
    200 - south - 45,
    1
   )
  ];
  flow.actors.push(...cars);
  let longest = 0;
  const arrived = new Set();
  run(40, 0, () => {
   for (const car of cars) {
    if (arrived.has(car)) continue;
    if (car.distance < lineEnd(car) - 0.05) longest = Math.max(longest, car.stopped);
    else {
     // As the streets do with a vehicle at the end of its trip.
     arrived.add(car);
     flow.actors.splice(flow.actors.indexOf(car), 1);
    }
   }
  });
  const place = 'driveways at ' + north + ' and ' + south + ' m';
  assert.equal(arrived.size, 2, 'a car never got in, ' + place);
  assert.ok(longest < 8, 'a car stood ' + longest.toFixed(1) + ' s, ' + place);
 }
});
