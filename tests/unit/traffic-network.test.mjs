import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork, modes, permits} from '../../src/moving/network/index.ts';
import {streets} from '../helpers/streets.mjs';

const data = JSON.parse(readFileSync(new URL('../../public/data/traffic-network.json', import.meta.url)));
const {edges, nodes, route, generate, next} = createNetwork(data);
const way = id => edges.filter(edge => edge.way === id);
const reverse = id => way(id).find(edge => !edge.forward);

test('sections keep local geometry, structures and direction at every endpoint', () => {
 assert.ok(edges.length > 4000 && nodes.length > 2000);
 assert.ok(edges.some(e => e.bridge && e.layer > 0));
 assert.ok(edges.some(e => e.tunnel && e.layer < 0));
 for (const edge of edges) {
  assert.ok(edge.length > 0 && Number.isFinite(edge.length));
  assert.ok(nodes[edge.from].outgoing.includes(edge) && nodes[edge.to].incoming.includes(edge));
  for (const [i, key] of [
   [0, edge.from],
   [-1, edge.to]
  ]) {
   const {x, z} = nodes[key];
   assert.deepEqual(edge.points.at(i), {x, z});
  }
  assert.ok(edge.points.every(p => Math.abs(p.x) <= 2990 && Math.abs(p.z) <= 2490));
  if (edge.roundabout) assert.ok(edge.forward);
  if (edge.kind.startsWith('motorway')) assert.ok(!permits(edge, 'bicycle'));
  if (edge.kind === 'cycleway') assert.ok(!permits(edge, 'car'));
  for (const mode of Object.keys(modes)) {
   for (const turn of next(mode, edge)) {
    assert.ok(permits(edge, mode) && permits(turn, mode));
    assert.equal(turn.from, edge.to);
    assert.notEqual(turn.section, edge.section);
   }
  }
 }
});

test('mode overrides, contraflow and reversed OSM direction', () => {
 assert.equal(way(1133142194).length, 0);
 assert.equal(reverse(37300265).mask, modes.bicycle);
 assert.equal(reverse(1094428007).mask, modes.bus | modes.bicycle);
 assert.equal(reverse(26699695).cycle, 'lane');
 assert.equal(reverse(26699695).mask, modes.bicycle);
 assert.equal(reverse(27158123).cycle, 'opposite');
 assert.equal(reverse(27158123).mask, modes.bicycle);
 assert.equal(reverse(1314965751).mask, modes.bus);
 assert.equal(reverse(1314965751).busLanes, 1);
 assert.ok(reverse(27653227) && way(27653227).every(e => !e.forward));
 assert.equal(generate('car', reverse(26699695), 100), undefined);
});

test('mandatory turn has a bus exception and via-way rules depend on the approach', () => {
 const entry = way(57691602).find(e => e.to === 1255);
 assert.deepEqual(
  next('car', entry).map(e => e.way),
  [1314965774]
 );
 assert.ok(next('bus', entry).some(e => e.way === 886346845));
 const first = way(865754591)[0];
 const [mid] = next('bus', first);
 assert.equal(mid.way, 865754583);
 assert.ok(next('bus', mid).some(e => e.way === 104030497));
 assert.deepEqual(
  next('bus', mid, first).map(e => e.way),
  [51622182]
 );
 for (const [a, via, b, mask, only, prior] of data.turns) {
  const node = nodes[via];
  const entries = node.incoming.filter(e => e.way === a);
  assert.ok(entries.length && node.outgoing.some(e => e.way === b));
  for (const edge of entries) {
   for (const mode of Object.keys(modes)) {
    if (!(mask & modes[mode])) continue;
    for (const exit of next(mode, edge, {way: prior})) assert.equal(exit.way === b, Boolean(only));
   }
  }
 }
});

test('cross-city trips and generated trips follow connected legal turns', () => {
 for (const mode of Object.keys(modes)) {
  for (const [a, b] of [
   [1517, 932],
   [932, 1517]
  ]) {
   const trip = route(mode, a, b);
   assert.ok(trip.length > 4500 && trip.length < 5500);
   assert.equal(trip.steps[0].from, a);
   assert.equal(trip.steps.at(-1).to, b);
   const ambient = generate(mode, trip.steps[0], 1000, () => 0.5);
   assert.deepEqual(
    ambient,
    generate(mode, trip.steps[0], 1000, () => 0.5)
   );
   assert.equal(new Set(ambient.steps.map(e => e.section)).size, ambient.steps.length);
   for (const {steps, points} of [trip, ambient]) {
    assert.equal(points.length, 1 + steps.reduce((sum, e) => sum + e.points.length - 1, 0));
    for (let i = 1; i < steps.length; i++) assert.ok(next(mode, steps[i - 1], steps[i - 2]).includes(steps[i]));
   }
  }
 }
 assert.equal(route('car', 0, 0), undefined);
});

// A square of streets: the short way round is residential, the long way primary.
//  0 --- 1 --- 2
//  |           |
//  5 --- 4 --- 3
const square = () =>
 streets(
  [
   [0, 0],
   [100, 0],
   [200, 0],
   [200, 300],
   [100, 300],
   [0, 300]
  ],
  [
   ['residential', [5, 0, 1, 2]],
   ['primary', [2, 3, 4, 5]]
  ]
 );

test('a way between two directed sections includes both, each driven once', () => {
 const {network, edge} = square();
 const start = edge(0, 1),
  goal = edge(3, 4);
 const trip = network.between('car', start, goal);
 assert.deepEqual(
  trip.steps.map(e => [e.from, e.to]),
  [
   [0, 1],
   [1, 2],
   [2, 3],
   [3, 4]
  ]
 );
 assert.equal(trip.length, 600);
 assert.deepEqual(network.between('car', start, start).steps, [start]);
 // Round the square and back to the section before: never a turn on the spot.
 const round = network.between('car', edge(1, 2), edge(0, 1));
 assert.equal(round.steps.length, 6);
 assert.equal(new Set(round.steps).size, 6);
});

test('a way that cannot be driven is none, and a cost moves the way elsewhere', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [100, 0],
   [200, 0],
   [100, 150],
   [300, 0],
   [400, 0]
  ],
  [
   ['residential', [0, 1, 2]],
   ['primary', [0, 3, 2]],
   ['residential', [4, 5], {oneway: true}]
  ]
 );
 assert.equal(network.between('car', edge(0, 1), edge(4, 5)), undefined);
 assert.equal(network.between('car', edge(4, 5), edge(0, 1)), undefined);
 // From 1 towards 0, then on to the section 3 to 2: only one way.
 const plain = network.between('car', edge(1, 0), edge(3, 2));
 assert.deepEqual(
  plain.steps.map(e => e.to),
  [0, 3, 2]
 );
 // To the section 1 to 2, a car at 3 heading for 0 goes straight through 0.
 // Make the residential street cost five times its length, and the first
 // section still has to be driven: the cost is counted, not obeyed blindly.
 const seen = [];
 const dear = network.between('car', edge(3, 0), edge(1, 2), (e, previous) => {
  seen.push([e, previous]);
  return e.length * (e.kind === 'residential' ? 5 : 1);
 });
 assert.deepEqual(
  dear.steps.map(e => e.to),
  [0, 1, 2]
 );
 assert.ok(seen.some(([e, previous]) => e === edge(0, 1) && previous === edge(3, 0)));
 assert.ok(seen.every(([e, previous]) => !previous || previous.to === e.from));
});

test('the cheaper of two ways is taken', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [100, 0],
   [200, 0],
   [200, 100],
   [100, 100],
   [-100, 0],
   [300, 100]
  ],
  [
   ['residential', [5, 0, 1]],
   ['residential', [1, 4]],
   ['primary', [1, 2, 3, 4]],
   ['residential', [4, 6]]
  ]
 );
 const from = edge(0, 1),
  to = edge(4, 6);
 const through = trip => trip.steps.map(e => e.to);
 assert.deepEqual(through(network.between('car', from, to)), [1, 4, 6]);
 // 100 m of side street now count for more than 300 m of the main one.
 const dear = e => e.length * (e.kind === 'primary' ? 1 : 5);
 assert.deepEqual(through(network.between('car', from, to, dear)), [1, 2, 3, 4, 6]);
 // A limit on what the way may count for: 400 m plainly, 1800 m that way.
 assert.deepEqual(through(network.between('car', from, to, undefined, 400)), [1, 4, 6]);
 assert.equal(network.between('car', from, to, undefined, 399), undefined);
 assert.deepEqual(through(network.between('car', from, to, dear, 1800)), [1, 2, 3, 4, 6]);
 assert.equal(network.between('car', from, to, dear, 1799), undefined);
});

test('a driveway is tied to both directions of its street, at its place along each', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [100, 0],
   [100, 80]
  ],
  [
   ['residential', [0, 1]],
   ['residential', [1, 2], {oneway: true}]
  ],
  [
   [
    1,
    'drive',
    1,
    [
     [30, 0],
     [30, 6],
     [32, 9]
    ]
   ],
   [
    2,
    'parking',
    40,
    [
     [100, 50],
     [108, 50]
    ]
   ],
   // Three metres off its street, and on a street that is not in the graph.
   [
    1,
    'garage',
    30,
    [
     [50, 3],
     [50, 9]
    ]
   ],
   [
    9,
    'drive',
    1,
    [
     [30, 0],
     [30, 6]
    ]
   ]
  ]
 );
 assert.equal(network.accesses.length, 2);
 const [drive, parking] = network.accesses;
 assert.equal(drive.kind, 'drive');
 assert.deepEqual(drive.points, [
  {x: 30, z: 0},
  {x: 30, z: 6},
  {x: 32, z: 9}
 ]);
 assert.deepEqual(
  drive.sides.map(s => [s.edge, Math.round(s.distance)]),
  [
   [edge(0, 1), 30],
   [edge(1, 0), 70]
  ]
 );
 assert.equal(parking.kind, 'parking');
 assert.equal(parking.weight, 40);
 assert.deepEqual(
  parking.sides.map(s => [s.edge, Math.round(s.distance)]),
  [[edge(1, 2), 50]]
 );
});

test('the driveways and car parks of the city lie on streets of the graph', () => {
 const {accesses} = createNetwork(data);
 assert.equal(accesses.length, data.accesses.length);
 assert.ok(accesses.length > 300);
 const kinds = new Set();
 for (const access of accesses) {
  kinds.add(access.kind);
  assert.ok(access.weight >= 1 && access.weight <= 200);
  assert.ok(access.sides.length >= 1);
  let length = 0;
  for (let i = 1; i < access.points.length; i++) {
   length += Math.hypot(access.points[i].x - access.points[i - 1].x, access.points[i].z - access.points[i - 1].z);
  }
  assert.ok(length >= 3.9 && length <= 12.1, 'a path of ' + length.toFixed(1) + ' m');
  for (const {edge, distance} of access.sides) assert.ok(distance >= 0 && distance <= edge.length + 0.01);
 }
 assert.deepEqual([...kinds].sort(), ['drive', 'garage', 'parking']);
});
