import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork, modes, permits} from '../../src/moving/network/index.ts';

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
