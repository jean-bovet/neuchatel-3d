import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork, permits} from '../../src/moving/network/index.ts';
import {streetPath, movement} from '../../src/moving/transn/motion.ts';
import {callGap, platforms} from '../../scripts/transn-platforms.mjs';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
const network = createNetwork(read('traffic-network')),
 data = read('transn'),
 routes = read('transn-routes');
const streets = routes.paths.map(p => streetPath(p, network));

test('all transN paths stay on continuous permitted edges through every call', () => {
 assert.equal(routes.version, data.version);
 assert.equal(streets.length, 59);
 assert.equal(Object.keys(routes.relations).length, 13);
 assert.equal(routes.indices.length, data.patterns.length);
 for (const [i, path] of routes.paths.entries()) {
  const steps = path.edges.map(id => network.edges[id]);
  for (const [k, edge] of steps.entries()) {
   assert.ok(permits(edge, 'bus'));
   if (k) assert.ok(network.next('bus', steps[k - 1], steps[k - 2]).includes(edge));
  }
  const street = streets[i];
  assert.ok(street.from < street.to);
  let previous = street.position(street.from);
  for (let s = street.from + 0.5; s <= street.to; s += 0.5) {
   const p = street.position(s);
   assert.ok(Math.hypot(previous.x - p.x, previous.z - p.z) < 1, 'lane discontinuity ' + i);
   previous = p;
  }
 }
 for (const [i, pattern] of data.patterns.entries()) {
  const street = streets[routes.indices[i]];
  assert.equal(pattern.calls.length, street.marks.length);
  for (const [j, [id]] of pattern.calls.entries()) {
   const stop = data.stops[id];
   if (!stop.inside) continue;
   const s = street.marks[j],
    point = street.point(s);
   assert.ok(callGap(id, stop, point) < 25, 'stop mismatch ' + i + ' ' + id);
   assert.ok(s >= street.from && s <= street.to, 'clipped stop ' + i + ' ' + id);
  }
 }
});

test('a bus stands beside each reviewed platform, on its kerb side', () => {
 // A few rare trips reach Place Pury by another street and keep the feed's
 // point. The node is a kerb platform, or a point on the lane itself.
 const trips = {};
 for (const [i, pattern] of data.patterns.entries()) {
  const street = streets[routes.indices[i]];
  for (const [j, [id]] of pattern.calls.entries()) {
   const platform = platforms[id];
   if (!platform) continue;
   const count = (trips[id] ??= {beside: 0, all: 0});
   count.all += pattern.runs.length;
   const s = street.marks[j],
    bus = street.position(s),
    a = street.position(s - 3),
    b = street.position(s + 3);
   const span = Math.hypot(b.x - a.x, b.z - a.z);
   const x = platform.x - bus.x,
    z = platform.z - bus.z;
   const ahead = (x * (b.x - a.x) + z * (b.z - a.z)) / span;
   const right = (z * (b.x - a.x) - x * (b.z - a.z)) / span;
   if (Math.abs(ahead - platform.short) < 2 && right > -3 && right < 13) count.beside += pattern.runs.length;
  }
 }
 assert.deepEqual(Object.keys(trips).sort(), Object.keys(platforms).sort());
 for (const [id, {beside, all}] of Object.entries(trips)) assert.ok(beside >= all * 0.95, 'not beside ' + id);
});

test('all timed variants brake to a stop and dwell without jumping on rounded calls', () => {
 for (const [i, p] of data.patterns.entries()) {
  const street = streets[routes.indices[i]];
  const {sample, end, arrivals, departures} = movement(street, p, data);
  assert.ok(Number.isFinite(end));
  assert.equal(sample(end), undefined);
  for (let j = 1; j < p.calls.length - 1; j++) {
   const t = arrivals[j],
    s = street.marks[j];
   assert.ok(departures[j] - t >= 5.999);
   assert.ok(Math.abs(sample(t - 0.1).s - s) < 0.04);
   assert.equal(sample(t + 3).doors, 1);
   assert.equal(sample(t + 3).s, s);
   assert.equal(sample(departures[j]).doors, 0);
  }
  let prev;
  for (let t = 0; t < end; t += 0.5) {
   const p = sample(t);
   if (p && prev) assert.ok(p.s >= prev.s - 0.001 && p.s - prev.s < 6.76);
   prev = p;
  }
 }
});
