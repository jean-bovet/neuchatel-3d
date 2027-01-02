import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork} from '../../src/moving/network/index.ts';
import {createJunctions, signalCycle} from '../../src/moving/roadUsers/junctions.ts';
import {crossroads, streets} from '../helpers/streets.mjs';

const seconds = Array.from({length: signalCycle * 4}, (_, i) => i / 2);

test('only a node where paths can cross is a junction, and a light is a place to wait', () => {
 const {network} = streets(
  [
   [0, 0],
   [0, -80],
   [80, 0],
   [0, 80],
   [-80, 0],
   [0, -40, 'traffic_signals']
  ],
  [
   ['primary', [1, 5, 0, 3]],
   ['residential', [4, 0, 2]]
  ]
 );
 const rules = createJunctions(network);
 assert.ok(rules.real(0) && rules.gate(0));
 assert.ok(!rules.real(5) && rules.gate(5));
 assert.ok(!rules.real(1) && !rules.gate(1));
});

test('movements conflict when they cross or merge, never when they pass or follow', () => {
 const {network, edge} = crossroads();
 const {conflict} = createJunctions(network);
 const south = [edge(1, 0), edge(0, 3)],
  north = [edge(3, 0), edge(0, 1)],
  east = [edge(4, 0), edge(0, 2)],
  northToEast = [edge(1, 0), edge(0, 2)],
  southToWest = [edge(3, 0), edge(0, 4)],
  westToSouth = [edge(4, 0), edge(0, 3)];
 assert.equal(conflict(...south, ...north), false, 'oncoming traffic passes');
 assert.equal(conflict(...south, ...east), true, 'crossing streets');
 assert.equal(conflict(...east, ...south), true, 'in either order');
 assert.equal(conflict(...south, ...southToWest), true, 'a left turn across oncoming traffic');
 assert.equal(conflict(...south, ...westToSouth), true, 'joining the same lane');
 assert.equal(conflict(...south, ...northToEast), false, 'the same approach follows');
 assert.equal(conflict(...north, ...westToSouth), false, 'a right turn stays on its side');
});

test('turns are signed, left positive, and rank puts the larger road and the straight line first', () => {
 const {network, edge} = crossroads();
 const {rank, turn} = createJunctions(network);
 assert.ok(Math.abs(turn(edge(1, 0), edge(0, 3))) < 0.01);
 assert.ok(Math.abs(turn(edge(3, 0), edge(0, 4)) - Math.PI / 2) < 0.01, 'north then west is a left turn');
 assert.ok(Math.abs(turn(edge(3, 0), edge(0, 2)) + Math.PI / 2) < 0.01);
 const straight = rank(edge(1, 0), edge(0, 3)),
  left = rank(edge(3, 0), edge(0, 4)),
  side = rank(edge(4, 0), edge(0, 2));
 assert.ok(straight > left && left > side);
 assert.equal(rank(edge(3, 0), edge(0, 2)), straight, 'a right turn loses nothing');
});

test('circulating traffic outranks every approach', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [20, 0],
   [20, 20],
   [0, 20],
   [-80, 0]
  ],
  [
   ['residential', [0, 1, 2, 3, 0], {oneway: true, roundabout: true}],
   ['primary', [4, 0]]
  ]
 );
 const {rank, conflict} = createJunctions(network);
 assert.ok(rank(edge(3, 0), edge(0, 1)) > rank(edge(4, 0), edge(0, 1)));
 assert.ok(conflict(edge(3, 0), edge(0, 1), edge(4, 0), edge(0, 1)));
});

test('a sign mapped before a junction governs the section that enters it', () => {
 for (const control of ['stop', 'give_way']) {
  const {network, edge} = crossroads({west: [4, 5, 0], signs: [[-5, 0, control]]});
  const rules = createJunctions(network);
  assert.equal(rules.sign(edge(5, 0)), control);
  assert.equal(rules.stop(edge(5, 0)), control === 'stop');
  assert.equal(rules.sign(edge(4, 5)), undefined, 'not the section before the sign');
  assert.equal(rules.sign(edge(0, 5)), undefined, 'not traffic leaving the junction');
  assert.equal(rules.sign(edge(2, 0)), undefined, 'not the other side');
  const plain = createJunctions(crossroads().network).rank;
  const unsigned = crossroads();
  assert.ok(rules.rank(edge(5, 0), edge(0, 2)) < plain(unsigned.edge(4, 0), unsigned.edge(0, 2)));
 }
 // A sign far from any junction governs nothing.
 const far = crossroads({west: [4, 5, 0], signs: [[-45, 0, 'stop']]});
 assert.equal(createJunctions(far.network).sign(far.edge(5, 0)), undefined);
});

test('a light gives opposite approaches one green and the cross street the other', () => {
 const {network, edge} = crossroads({control: 'traffic_signals'});
 const {red} = createJunctions(network);
 const approaches = [edge(1, 0), edge(3, 0), edge(4, 0), edge(2, 0)];
 for (const t of seconds) {
  const [north, south, west, east] = approaches.map(e => red(e, t));
  assert.equal(north, south);
  assert.equal(west, east);
  assert.ok(north || west, 'crossing streets are never green together');
 }
 for (const approach of approaches) {
  assert.ok(seconds.some(t => red(approach, t)) && seconds.some(t => !red(approach, t)));
 }
 assert.ok(
  seconds.some(t => approaches.every(e => red(e, t))),
  'all red between the two greens'
 );
 assert.equal(red(edge(0, 3), 0), false, 'no light on the way out');
});

test('separate signal heads around one junction work as one light and face inwards', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [0, -80],
   [80, 0],
   [0, 80],
   [-80, 0],
   [0, -12, 'traffic_signals'],
   [12, 0, 'traffic_signals'],
   [0, 12, 'traffic_signals'],
   [-12, 0, 'traffic_signals']
  ],
  [
   ['primary', [1, 5, 0, 7, 3]],
   ['primary', [4, 8, 0, 6, 2]]
  ]
 );
 const {red} = createJunctions(network);
 for (const t of seconds) {
  assert.equal(red(edge(1, 5), t), red(edge(3, 7), t));
  assert.ok(red(edge(1, 5), t) || red(edge(4, 8), t));
  assert.equal(red(edge(0, 5), t), false, 'a head does not stop traffic leaving the junction');
 }
 assert.ok(seconds.some(t => !red(edge(1, 5), t)) && seconds.some(t => !red(edge(4, 8), t)));
});

test('a single head beside a junction stops the traffic driving on to it, not away from it', () => {
 const {network, edge} = crossroads({west: [4, 5, 0], signs: [[-15, 0, 'traffic_signals']]});
 const {red} = createJunctions(network);
 assert.ok(seconds.some(t => red(edge(4, 5), t)));
 assert.ok(seconds.every(t => !red(edge(0, 5), t)));
});

test('a pair of movements conflicts the same way in either order', () => {
 const {network} = crossroads();
 const {conflict} = createJunctions(network);
 const moves = network.edges.flatMap(from => network.next('car', from).map(to => [from, to]));
 for (const a of moves) for (const b of moves) assert.equal(conflict(...a, ...b), conflict(...b, ...a));
});

test('a lone light on a street is a pedestrian crossing, green most of the time', () => {
 const {network, edge} = streets(
  [
   [0, 0],
   [60, 0, 'traffic_signals'],
   [120, 0]
  ],
  [['primary', [0, 1, 2]]]
 );
 const {red} = createJunctions(network);
 const share = seconds.filter(t => red(edge(0, 1), t)).length / seconds.length;
 assert.ok(share > 0.05 && share < 0.3);
 for (const t of seconds) assert.equal(red(edge(0, 1), t), red(edge(2, 1), t));
});

test('every light and sign of the city lets each approach through', () => {
 const read = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));
 const network = createNetwork(read('traffic-network'));
 const rules = createJunctions(network);
 let lights = 0,
  signs = 0;
 for (const edge of network.edges) {
  if (rules.sign(edge)) {
   signs++;
   assert.ok(rules.real(edge.to));
  }
  if (network.nodes[edge.to].control !== 'traffic_signals') continue;
  lights++;
  assert.ok(
   seconds.some(t => !rules.red(edge, t)),
   'permanent red on way ' + edge.way
  );
 }
 assert.ok(lights > 60 && signs > 150);
 // Every mapped head stops somebody: none faces only traffic driving away.
 network.nodes.forEach((node, i) => {
  if (node.control !== 'traffic_signals') return;
  assert.ok(
   node.incoming.some(edge => seconds.some(t => rules.red(edge, t))),
   'a light that is never red at node ' + i
  );
 });
 // Every turn a vehicle can make has a finite angle and rank.
 for (const edge of network.edges) {
  for (const next of network.next('car', edge)) {
   assert.ok(Number.isFinite(rules.turn(edge, next) + rules.rank(edge, next)));
   assert.equal(rules.conflict(edge, next, edge, next), false);
  }
 }
});
