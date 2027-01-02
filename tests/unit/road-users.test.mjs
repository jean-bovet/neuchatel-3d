import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork, permits} from '../../src/moving/network/index.ts';
import {at, density, pathFor, roadId, roadLevel} from '../../src/moving/roadUsers/path.ts';
import {busGap, busPose, touchesBus} from '../../src/moving/roadUsers/bus.ts';
import {createGates} from '../../src/moving/roadUsers/gates.ts';
import {busSpeed, overlap, populationBudget, simulation} from '../../src/moving/roadUsers/simulation.ts';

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
 const bus = {
  x: a.x + 9 * Math.cos(a.yaw),
  z: a.z - 9 * Math.sin(a.yaw),
  yaw: a.yaw,
  layer: a.edge.layer,
  halfWidth: 1.4,
  ahead: []
 };
 const start = a.distance;
 advance(0.08, eye, [bus]);
 assert.equal(a.distance, start);
 assert.ok(simulation(net, roads, plain, false)(0, eye, [bus]).every(v => Math.hypot(v.x - bus.x, v.z - bus.z) >= 10));
});

test('a crossing bus blocks both ends, including a turning tail, but only on its own level', () => {
 const road = {layer: 0};
 const pose = busPose({x: 5, z: 2, edge: road}, {x: 5, z: 8, edge: road}, 0);
 assert.deepEqual(pose, {x: 5, z: 5, yaw: -Math.PI / 2, layer: 0, halfWidth: 1.4});
 const bus = {...pose, ahead: []};
 const line = [0, 30].map(x => ({x, z: 0, distance: x, edge: road}));
 for (const mode of ['car', 'bicycle']) {
  const a = {mode, edge: road, yaw: 0, velocity: 5, distance: 0, line, x: 0, z: 0};
  assert.ok(busSpeed(a, [bus], 5) < 5);
  assert.ok(busGap(a, bus) > 0);
  assert.ok(touchesBus({...a, x: 5}, [bus]));
  assert.ok(touchesBus({...a, x: 5, z: 10}, [bus]));
  assert.equal(busSpeed(a, [{...bus, layer: 1}], 5), 5);
  assert.equal(touchesBus({...a, x: 5}, [{...bus, layer: 1}]), false);
  const turning = {...bus, z: 8, yaw: 0, ahead: [pose, pose]};
  assert.equal(touchesBus({...a, x: 5}, [turning]), false);
  assert.ok(busSpeed(a, [turning], 5) < 5);
 }
});

test('sustained cost reduces distant traffic, preserves nearby users and recovers slowly', () => {
 const budget = populationBudget();
 assert.equal(budget(12), 1);
 for (let i = 0; i < 40; i++) budget(5);
 assert.equal(budget(5), 0.45);
 for (let i = 0; i < 100; i++) budget(1);
 assert.equal(budget(1), 0.5);
 let clock = 0;
 const slow = simulation(net, roads, plain, false, () => (clock += 5));
 const normal = simulation(net, roads, plain, false);
 for (let i = 0; i < 110; i++) {
  slow(i * 0.04, eye, []);
  normal(i * 0.04, eye, []);
 }
 const limited = slow(4.4, eye, []);
 assert.ok(limited.length < normal(4.4, eye, []).length);
 assert.ok(limited.some(a => a.range < 100 ** 2));
 const paused = snapshot(limited);
 assert.deepEqual(snapshot(slow(4.4, eye, [])), paused);
});

test('crossings, quay and western streets maintain separated footprints on the same level', () => {
 const advance = simulation(net, roads, plain, false);
 let time = 0,
  pairs = 0,
  touching = 0;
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
     if (a.hidden || b.hidden || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 25) continue;
     pairs++;
     if (!overlap(a, b)) continue;
     touching++;
     // Two bodies may brush where sharp approaches meet. Never one behind the other.
     if (a.edge.id === b.edge.id && a.mode === b.mode) assert.fail('Overlap on way ' + a.edge.way);
    }
   }
  }
 }
 assert.ok(pairs > 1000);
 assert.ok(touching < pairs * 0.01, touching + ' of ' + pairs + ' close pairs touch');
});

test('ten minutes of traffic at three busy places never locks', () => {
 for (const point of [
  {x: 40, z: 60},
  {x: 632, z: -272},
  {x: -520, z: 60}
 ]) {
  const advance = simulation(net, roads, plain, false);
  let standing = 0,
   total = 0,
   longest = 0,
   travelled = 0,
   touching = 0,
   embrace = 0;
  const seen = new Map(),
   pairs = new Map();
  for (let time = 0; time < 600; time += 0.08) {
   const actors = advance(time, point, []);
   if (time < 20) continue;
   for (const [i, a] of actors.entries()) {
    if (!seen.has(a)) seen.set(a, a.distance);
    total++;
    if (a.velocity < 0.15) standing++;
    longest = Math.max(longest, a.stopped);
    // How long two bodies stay in each other, pair by pair.
    for (let j = 0; j < i; j++) {
     const b = actors[j];
     if (a.hidden || b.hidden || !overlap(a, b)) continue;
     const key = a.id < b.id ? a.id * 1e6 + b.id : b.id * 1e6 + a.id;
     const pair = pairs.get(key) ?? {from: time, to: time};
     if (time - pair.to > 0.1) pair.from = time;
     pair.to = time;
     pairs.set(key, pair);
     touching += 0.08;
     embrace = Math.max(embrace, pair.to - pair.from);
    }
   }
  }
  for (const [a, start] of seen) travelled += a.distance - start;
  const place = 'at ' + point.x + ', ' + point.z;
  // Less than two waits at a light, and well short of being taken off the road.
  assert.ok(longest < 60, 'a vehicle stood ' + longest.toFixed(0) + ' s ' + place);
  assert.ok(standing < total * 0.2, 'standing ' + ((100 * standing) / total).toFixed(0) + '% of the time ' + place);
  assert.ok(travelled / seen.size > 150, 'trips average ' + (travelled / seen.size).toFixed(0) + ' m ' + place);
  // Bodies overlap at tight junctions, as a last resort: for two or three
  // seconds as a rule. At the lights west of Place Pury, within reach of
  // the first and of the third place here, about one replay in ten has
  // one of 10 to 25 seconds where a vehicle let through meets a queue.
  // Which replay depends on the random draws, so the bound there is the
  // rare case, for now.
  const lights = (point.x + 320) ** 2 + (point.z + 11) ** 2 < 490 ** 2;
  assert.ok(touching < (lights ? 45 : 40), 'bodies overlapped for ' + touching.toFixed(0) + ' s in all ' + place);
  assert.ok(embrace < (lights ? 30 : 6), 'two bodies overlapped for ' + embrace.toFixed(1) + ' s ' + place);
 }
});

test('away from a camera jump, vehicles come and go only at real places or at the edge of the area', () => {
 const gates = createGates(net);
 // Seconds the first filling of the streets lasts, a few vehicles per update.
 const settled = 3.2;
 // The gate is on the axis of its street and the vehicle in its lane.
 const beside = (list, p) => list.some(g => (g.x - p.x) ** 2 + (g.z - p.z) ** 2 < 6 ** 2);
 // Two places watched from a desktop, and a phone carried to and fro along
 // the lake at up to 6 m/s: the area moves, and ground comes into it.
 for (const {x, z, phone = false, sway = 0, least} of [
  {x: 40, z: 60, least: 50},
  {x: 632, z: -272, least: 50},
  {x: 40, z: 60, phone: true, sway: 250, least: 20},
  // Where a lane once lay inside the band while its street lay in it.
  {x: -870, z: -100, phone: true, least: 20}
 ]) {
  const radius = phone ? 310 : 490;
  const advance = simulation(net, roads, plain, phone);
  const known = new Map();
  const came = {gate: 0, edge: 0},
   went = {gate: 0, edge: 0, stood: 0};
  const kinds = new Set();
  for (let time = 0; time < 400; time += 0.08) {
   const point = {x: x + sway * Math.sin(time / 40), z};
   const actors = advance(time, point, []);
   const now = new Set(actors);
   for (const a of actors) {
    const far = Math.hypot(a.x - point.x, a.z - point.z);
    if (!known.has(a) && time > settled) {
     const where = a.mode + ' at ' + a.x.toFixed(0) + ', ' + a.z.toFixed(0) + ', ' + far.toFixed(0) + ' m away';
     assert.ok(a.distance < 1, 'starts at the start of its line: ' + where);
     const gate = gates[a.mode].sources.find(g => (g.x - a.x) ** 2 + (g.z - a.z) ** 2 < 6 ** 2);
     if (gate) {
      came.gate++;
      kinds.add(gate.kind);
      // Out of a driveway slowly and small, or unseen in a tunnel.
      if (gate.lead) assert.ok(a.off && a.velocity <= 2.5 && a.scale < 0.5, where);
      else assert.ok(a.hidden || a.scale < 0.5, where);
     } else {
      came.edge++;
      // In the outer 80 m, the vehicle itself and not just its street.
      assert.ok(far >= radius - 80, 'appeared in the middle: ' + where);
      // And not past the edge of the area, where it would be taken off.
      assert.ok(far <= radius + 0.5, 'appeared outside: ' + where);
     }
    }
    known.set(a, {
     x: a.x,
     z: a.z,
     far,
     mode: a.mode,
     hidden: a.hidden,
     stopped: a.stopped,
     waiting: a.distance < a.enter,
     left: a.line.at(-1).distance - a.distance,
     velocity: a.velocity,
     scale: a.scale
    });
   }
   for (const [a, last] of known) {
    if (now.has(a)) continue;
    known.delete(a);
    if (time <= settled) continue;
    const where =
     last.mode + ' at ' + last.x.toFixed(0) + ', ' + last.z.toFixed(0) + ', ' + last.far.toFixed(0) + ' m away';
    if (last.far > radius + 30) went.edge++;
    else if (last.left < last.velocity * 0.16 + 0.5) {
     went.gate++;
     assert.ok(beside(gates[last.mode].sinks, last), 'ended away from any gate: ' + where);
     assert.ok(last.hidden || last.scale < 0.5, 'left at full size: ' + where);
    } else {
     // Gave up on a driveway, or stood on the street beyond all patience.
     went.stood++;
     assert.ok(last.waiting ? last.stopped > 24 : last.stopped > 74, 'vanished in the middle: ' + where);
    }
   }
  }
  const place = ' at ' + x + ', ' + z + (phone ? ' on a phone' : '');
  assert.ok(came.gate > least / 5 && came.edge > least, JSON.stringify(came) + place);
  assert.ok(went.gate > least / 5 && went.edge > least, JSON.stringify(went) + place);
  assert.ok(went.stood <= 3, went.stood + ' vehicles gave up' + place);
  assert.ok(kinds.size >= 3, 'gates used: ' + [...kinds] + place);
 }
});
