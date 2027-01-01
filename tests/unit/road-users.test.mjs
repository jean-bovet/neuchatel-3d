import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork, permits} from '../../src/moving/network/index.ts';
import {at, density, pathFor, roadId, roadLevel} from '../../src/moving/roadUsers/path.ts';
import {overlap, simulation} from '../../src/moving/roadUsers/simulation.ts';

const read = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));
const net = createNetwork(read('traffic-network'));
const roads = new Map(read('geography').roads.map(r => [r.id, r]));
const edge = id => net.edges.find(e => e.way === id);
const eye = {x: 632, z: -272};
const plain = () => 4;
const snapshot = actors => actors.map(a => [a.mode, a.x, a.z, a.distance, a.velocity]);

test('every directed lane has a finite path and a model match or an explicit exclusion', () => {
 const missing = new Set();
 for (const e of net.edges) {
  if (!roads.has(roadId(e))) missing.add(e.way);
  for (const mode of ['car', 'bicycle']) {
   if (!permits(e, mode)) continue;
   const line = pathFor([e], mode, net, roads);
   assert.ok(line.length > 1 && line.at(-1).distance > 0);
   const point = at(line, line.at(-1).distance / 2);
   assert.ok(Number.isFinite(point.x + point.z));
   assert.ok(density(e, mode) > 0);
  }
 }
 assert.deepEqual([...missing], [1594817131]);
 assert.ok(density(edge(317253531), 'car') > density(edge(1125466639), 'car'));
});

test('right-hand travel, raised quay strip and bridge bank interpolation', () => {
 for (const e of net.edges.filter(e => e.way === 39750461)) {
  const p = pathFor([e], 'bicycle', net, roads)[0];
  const across = (p.x - 116) * 0.54346 + (p.z - 194) * 0.83945;
  assert.ok(Math.abs(across + 14.94 - (e.forward ? 0.55 : -0.55)) < 0.01);
  assert.equal(roadLevel(e, p.x, p.z, plain), 5.012);
 }
 const bridge = {
  bridge: 'yes',
  points: [
   {x: 0, z: 0},
   {x: 10, z: 0}
  ]
 };
 assert.equal(
  roadLevel(bridge, 5, 0, x => (x === 5 ? -10 : x)),
  5.15
 );
});

test('local seeding is repeatable, phone counts are bounded and pause freezes motion', () => {
 const desktop = simulation(net, roads, plain, false);
 const phone = simulation(net, roads, plain, true);
 const actors = desktop(0, eye, []);
 const first = snapshot(actors);
 assert.deepEqual(first, snapshot(simulation(net, roads, plain, false)(0, eye, [])));
 assert.ok(actors.length > 0 && actors.length <= 140);
 assert.ok(phone(0, eye, []).length <= 64);
 assert.ok(actors.some(a => a.range < 60 ** 2));
 assert.deepEqual(snapshot(desktop(0, eye, [])), first);
 assert.notDeepEqual(snapshot(desktop(0.2, eye, [])), first);
 const quay = {x: 221, z: 143};
 assert.ok(desktop(0.2, quay, []).some(a => a.range < 60 ** 2));
});

test('bus ahead stops following traffic and blocks new starts', () => {
 const advance = simulation(net, roads, plain, false);
 const a = advance(0, eye, []).find(v => v.mode === 'car' && v.range < 80 ** 2);
 const bus = {x: a.x + 9 * Math.cos(a.yaw), z: a.z - 9 * Math.sin(a.yaw)};
 const start = a.distance;
 advance(0.08, eye, [bus]);
 assert.equal(a.distance, start);
 assert.ok(simulation(net, roads, plain, false)(0, eye, [bus]).every(v => Math.hypot(v.x - bus.x, v.z - bus.z) >= 10));
});

test('crossings, quay and western streets maintain separated footprints on the same level', () => {
 const advance = simulation(net, roads, plain, false);
 let time = 0;
 for (const point of [eye, {x: 221, z: 143}, {x: -2088, z: 1058}, {x: -1630, z: 98}]) {
  for (let frame = 0; frame < 300; frame++) {
   const actors = advance(time, point, []);
   time += 0.08;
   for (const [i, a] of actors.entries()) {
    assert.ok(permits(a.edge, a.mode));
    assert.ok(Number.isFinite(a.y + a.pitch + a.yaw));
    if (a.edge.tunnel || a.edge.way === 1594817131) assert.ok(a.hidden);
    for (let j = 0; j < i; j++) {
     const b = actors[j];
     if (!a.hidden && !b.hidden && overlap(a, b)) assert.fail('Overlap on ways ' + a.edge.way + ' and ' + b.edge.way);
    }
   }
  }
 }
});
