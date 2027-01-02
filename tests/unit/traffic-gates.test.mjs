import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork} from '../../src/moving/network/index.ts';
import {concealed, cost, createGates} from '../../src/moving/roadUsers/gates.ts';
import {streets} from '../helpers/streets.mjs';

// A main street across the map from border to border, two blocks to drive
// round, a side street that stops 100 m in, a tunnel, a driveway and a car
// park. Nodes 0, 3, 5 and 6 lie on the border. With one block alone, a
// trip could never change the way it goes round it.
//
//                  6
//                  |
//         9 ------ 8 ------ 7
//         |        |        |
//  0 ---- 10 ----- 1 ------ 2 ------ 3
//                  |        :
//                  4        5 (tunnel)
const town = (more = []) =>
 streets(
  [
   [-500, 0],
   [0, 0],
   [200, 0],
   [500, 0],
   [0, 100],
   [200, 300],
   [0, -300],
   [200, -200],
   [0, -200],
   [-200, -200],
   [-200, 0]
  ],
  [
   ['primary', [0, 10, 1, 2, 3]],
   ['residential', [1, 4]],
   ['secondary', [2, 5], {tunnel: 'yes'}],
   ['residential', [1, 8, 6]],
   ['residential', [2, 7, 8, 9, 10]]
  ],
  [
   [
    1,
    'drive',
    1,
    [
     [100, 0],
     [100, 8]
    ]
   ],
   [
    2,
    'parking',
    81,
    [
     [0, 50],
     [9, 50]
    ]
   ],
   ...more
  ]
 );
const places = (list, kind) =>
 list.filter(g => g.kind === kind).map(g => [g.edge.from, g.edge.to, Math.round(g.distance)]);

test('trips begin and end at the border, at a dead end, in a tunnel, at a driveway and at a car park', () => {
 const {network, edge} = town();
 const {sources, sinks, leaving} = createGates(network).car;
 // A street cut by the edge of the map brings traffic in and takes it out.
 assert.deepEqual(places(sources, 'border'), [
  [0, 10, 0],
  [3, 2, 0],
  [6, 8, 0]
 ]);
 assert.deepEqual(places(sinks, 'border'), [
  [10, 0, 300],
  [2, 3, 300],
  [8, 6, 100]
 ]);
 // A street that stops inside the map is the end of somebody's trip too.
 assert.deepEqual(places(sources, 'end'), [[4, 1, 0]]);
 assert.deepEqual(places(sinks, 'end'), [[1, 4, 100]]);
 // Out of sight halfway along a tunnel. This one leads nowhere else: a
 // trip comes out of it towards the town, and ends in it coming from town.
 assert.deepEqual(places(sources, 'tunnel'), [[5, 2, 150]]);
 assert.deepEqual(places(sinks, 'tunnel'), [[2, 5, 150]]);
 // A driveway serves both directions of its street.
 assert.deepEqual(places(sources, 'drive'), [
  [1, 2, 100],
  [2, 1, 100]
 ]);
 assert.deepEqual(places(sinks, 'drive'), places(sources, 'drive'));
 // On the dead end one drives out towards the town, and in from it.
 assert.deepEqual(places(sources, 'parking'), [[4, 1, 50]]);
 assert.deepEqual(places(sinks, 'parking'), [[1, 4, 50]]);
 // A gate is where the vehicle shows: the far end of the driveway.
 const drive = sources.find(g => g.kind === 'drive');
 assert.deepEqual([drive.x, drive.z], [100, 8]);
 assert.deepEqual(drive.lead, [
  {x: 100, z: 0},
  {x: 100, z: 8}
 ]);
 const border = sinks.find(g => g.kind === 'border');
 assert.deepEqual([border.x, border.z], [-500, 0]);
 assert.ok(leaving.has(edge(0, 10)) && leaving.has(edge(4, 1)) && !leaving.has(edge(1, 4)));
});

test('a busy street and a large car park weigh more, and a car park not in proportion', () => {
 const {network} = town();
 const {sources} = createGates(network).car;
 const weight = (kind, from) => sources.find(g => g.kind === kind && g.edge.from === from).weight;
 assert.ok(weight('border', 0) > weight('border', 6));
 assert.ok(weight('border', 6) > weight('end', 4));
 // 81 places count as 27 driveways, not 81, all on the one way out.
 assert.ok(Math.abs(weight('parking', 4) - 27) < 1e-9);
 // A driveway's single unit is shared between the two directions.
 assert.ok(Math.abs(weight('drive', 1) + weight('drive', 2) - 1) < 1e-9);
 assert.equal(weight('drive', 1), weight('drive', 2));
});

test('a cyclist uses a driveway and not a car park', () => {
 const {network} = town();
 const {sources, sinks} = createGates(network).bicycle;
 assert.equal(places(sources, 'drive').length, 2);
 assert.equal(places(sinks, 'drive').length, 2);
 assert.equal(places(sources, 'parking').length + places(sinks, 'parking').length, 0);
});

test('a street cut off from the others is no place to start or end', () => {
 const {network, edge} = streets(
  [
   [-400, 0],
   [0, 0],
   [400, 0],
   [0, 200],
   [100, 200]
  ],
  [
   ['primary', [0, 1, 2]],
   ['residential', [3, 4]]
  ],
  [
   [
    2,
    'drive',
    1,
    [
     [50, 200],
     [50, 206]
    ]
   ]
  ]
 );
 const {sources, sinks, leaving} = createGates(network).car;
 for (const gate of [...sources, ...sinks]) assert.equal(gate.edge.way, 1);
 assert.ok(sources.length > 0 && sinks.length > 0);
 assert.ok(!leaving.has(edge(3, 4)) && leaving.has(edge(0, 1)));
});

test('the cost of a way prefers larger streets and refuses turning back', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [100, 0],
   [100, 100],
   [0, 1]
  ],
  [
   ['primary', [0, 1]],
   ['residential', [1, 2]],
   ['service', [1, 3]]
  ]
 );
 for (const mode of ['car', 'bicycle']) {
  const price = cost(mode);
  for (const e of network.edges) assert.ok(price(e) >= e.length);
 }
 const car = cost('car');
 assert.equal(car(edge(0, 1)), 100);
 assert.ok(car(edge(1, 2)) > 100 && car(edge(1, 2)) < car(edge(1, 3)));
 // A right angle costs nothing. Coming back alongside costs a long detour.
 assert.equal(car(edge(1, 2), edge(0, 1)), car(edge(1, 2)));
 assert.ok(car(edge(1, 3), edge(0, 1)) > car(edge(1, 3)) + 200);
});

test('every gate of the city can be driven from and to, and none is in plain sight by mistake', () => {
 const network = createNetwork(
  JSON.parse(readFileSync(new URL('../../public/data/traffic-network.json', import.meta.url)))
 );
 const gates = createGates(network);
 for (const mode of ['car', 'bicycle']) {
  const {sources, sinks, leaving} = gates[mode];
  const kinds = list => new Set(list.map(g => g.kind));
  for (const kind of ['border', 'end', 'tunnel', 'drive']) {
   assert.ok(kinds(sources).has(kind) && kinds(sinks).has(kind), mode + ' ' + kind);
  }
  assert.equal(kinds(sources).has('parking'), mode === 'car');
  for (const gate of [...sources, ...sinks]) {
   assert.ok(gate.weight > 0 && Number.isFinite(gate.x + gate.z));
   assert.ok(gate.distance >= 0 && gate.distance <= gate.edge.length + 0.01);
   assert.equal(concealed(gate.edge), gate.kind === 'tunnel');
  }
  for (const gate of sources) assert.ok(leaving.has(gate.edge));
  // From every gate to another, and to every gate from another: each
  // trip finds its way, without exception.
  const price = cost(mode);
  function drive(from, to) {
   const trip = network.between(mode, from.edge, to.edge, price);
   const name = mode + ' from ' + from.kind + ' on ' + from.edge.id + ' to ' + to.kind + ' on ' + to.edge.id;
   assert.ok(trip, 'no way for a ' + name);
   assert.equal(trip.steps[0], from.edge);
   assert.equal(trip.steps.at(-1), to.edge);
  }
  // The first gate of the other list, from a place that moves along with
  // the index, that is on another edge.
  const other = (list, gate, i) => {
   for (let j = 0; j < list.length; j++) {
    const found = list[(i * 7 + 3 + j) % list.length];
    if (found.edge !== gate.edge) return found;
   }
  };
  const started = new Set(),
   ended = new Set();
  for (const [i, from] of sources.entries()) {
   drive(from, other(sinks, from, i));
   started.add(from);
  }
  for (const [i, to] of sinks.entries()) {
   drive(other(sources, to, i), to);
   ended.add(to);
  }
  assert.equal(started.size, sources.length);
  assert.equal(ended.size, sinks.length);
 }
});

test('a one-way aisle is a way in or a way out, and an access closed to cars is none for them', () => {
 // Use: 1 cars, 2 bicycles, 4 the way out, 8 the way in.
 const aisle = (x, use) => [
  1,
  'drive',
  1,
  [
   [x, 0],
   [x, 8]
  ],
  use
 ];
 // On the main street west of the crossing, between the two blocks.
 const {network} = town([aisle(-160, 3 | 4), aisle(-120, 3 | 8), aisle(-80, 2 | 4 | 8), aisle(-40, 1 | 4 | 8)]);
 assert.deepEqual(
  network.accesses.slice(2).map(a => [a.mask, a.out, a.in]),
  [
   [3, true, false],
   [3, false, true],
   [2, true, true],
   [1, true, true]
  ]
 );
 const gates = createGates(network);
 const at = list => [...new Set(list.filter(g => g.kind === 'drive' && g.lead[0].x < 0).map(g => g.lead[0].x))];
 assert.deepEqual(at(gates.car.sources), [-160, -40]);
 assert.deepEqual(at(gates.car.sinks), [-120, -40]);
 assert.deepEqual(at(gates.bicycle.sources), [-160, -80]);
 assert.deepEqual(at(gates.bicycle.sinks), [-120, -80]);
});

test('a turn allowed only to those who come from one street is not counted on', () => {
 // One-way streets lead east to a block one can drive round. East of
 // node 1 the street goes on only for those who turned in from the north:
 // the rule is [from way, node, to way, modes, only, way before].
 const oneway = (id, from, to) => [id, 'residential', 7, 1, 0, 0, 0, 0, 0, 0, 0, '', '', 0, [[from, to, 7]]];
 const data = {
  nodes: [
   [-20000, 0, ''],
   [0, 0, ''],
   [20000, 0, ''],
   [-10000, -10000, ''],
   [-10000, 0, ''],
   [30000, -10000, ''],
   [30000, 10000, '']
  ],
  ways: [
   oneway(1, 0, 4),
   oneway(2, 4, 1),
   oneway(3, 1, 2),
   oneway(4, 3, 4),
   [
    5,
    'residential',
    7,
    1,
    0,
    0,
    7,
    1,
    0,
    0,
    0,
    '',
    '',
    0,
    [
     [2, 5, 7],
     [5, 6, 7],
     [6, 2, 7]
    ]
   ]
  ],
  turns: [[2, 1, 3, 7, 0, 1]]
 };
 const network = createNetwork(data);
 const edge = (from, to) => network.edges.find(e => e.from === from && e.to === to);
 // The rule forbids the turn after way 1, and a search knows it.
 assert.ok(network.between('car', edge(3, 4), edge(1, 2)));
 assert.equal(network.between('car', edge(0, 4), edge(1, 2)), undefined);
 // From way 2 one cannot say which it will be: no trip is started there
 // on the promise of the street beyond, nor from the street before.
 const {leaving, sources, sinks} = createGates(network).car;
 assert.ok(leaving.has(edge(1, 2)));
 assert.ok(!leaving.has(edge(4, 1)) && !leaving.has(edge(0, 4)) && !leaving.has(edge(3, 4)));
 // The street still goes on there for some: it neither starts nor stops
 // at node 1, and no trip begins or ends there as at the end of a street.
 assert.ok(!sources.some(g => g.edge === edge(1, 2)));
 assert.ok(!sinks.some(g => g.edge === edge(4, 1)));
});
