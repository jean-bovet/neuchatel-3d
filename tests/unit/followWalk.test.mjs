// Simulated walks for "Follow me as I walk". Run with
// node --test tests/unit/followWalk.test.mjs. No browser, network or real
// position: the routes run along mapped ways of the old town, between
// invented house fronts 4 m from each centreline.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {tracker, lead, walkable} = await server.ssrLoadModule('/src/app/walkTracker.ts');
const {advance} = await server.ssrLoadModule('/src/app/walking.ts').finally(() => server.close());
test('the tracker follows the ways the street view stands on', () => {
 const [view, walk] = ['streetView', 'walkTracker'].map(name =>
  readFileSync(new URL('../../src/app/' + name + '.ts', import.meta.url), 'utf8').match(/\/\^\(motorway[^/]+\//)
 );
 assert.ok(view && walk && view[0] === walk[0], 'streetView.ts and walkTracker.ts name different ways');
});
const {roads} = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));

// Open sky only within 4 m of a mapped way: every street is a narrow lane.
const lanes = new Set();
const cell = (x, z) => Math.floor(x) * 8192 + Math.floor(z);
for (const road of roads.filter(walkable))
 for (let i = 1; i < road.points.length; i++) {
  const [a, b] = road.points[i - 1],
   [c, d] = road.points[i],
   steps = Math.ceil(Math.hypot(c - a, d - b) * 2);
  for (let s = 0; s <= steps; s++) {
   const x = a + ((c - a) * s) / (steps || 1),
    z = b + ((d - b) * s) / (steps || 1);
   for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) if (u * u + v * v <= 16) lanes.add(cell(x + u, z + v));
  }
 }
const ground = {height: () => 2, roofs: {floor: (x, z) => (lanes.has(cell(x, z)) ? -Infinity : 12)}};
const open = ({x, z}) => lanes.has(cell(x, z));

// Two old-town ways that meet at a right angle, each at least 40 m long.
const length = points =>
 points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01;
const central = roads.filter(
 r => walkable(r) && r.points.every(([x, z]) => Math.abs(x) < 400 && Math.abs(z) < 400) && length(r.points) > 40
);
function corner() {
 for (const a of central)
  for (const b of central) {
   if (a === b || !same(a.points.at(-1), b.points[0])) continue;
   const [p, q] = a.points.slice(-2),
    [, r] = b.points;
   const turn = Math.abs(Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.atan2(r[0] - q[0], r[1] - q[1]));
   if (Math.abs(Math.sin(turn)) > 0.9) return [...a.points, ...b.points.slice(1)];
  }
}
const line = corner();
assert.ok(line, 'no right-angled corner among the central ways');
// The true position along the line, at 1.4 m/s from second 0.
function truth(seconds) {
 let left = seconds * 1.4;
 for (let i = 1; i < line.length; i++) {
  const [a, b] = line[i - 1],
   [c, d] = line[i],
   step = Math.hypot(c - a, d - b);
  if (left <= step) return {x: a + ((c - a) * left) / step, z: b + ((d - b) * left) / step};
  left -= step;
 }
 return {x: line.at(-1)[0], z: line.at(-1)[1]};
}
const total = length(line);
// Repeatable noise in metres, with a slow drift and a quick jitter.
const noise = (t, drift, jitter) => ({
 x: drift * Math.sin(t / 17) + jitter * Math.sin(t * 12.9898) * Math.cos(t * 4.1),
 z: drift * Math.cos(t / 23) + jitter * Math.sin(t * 78.233) * Math.cos(t * 1.7)
});
// The street camera between two readings, in frames of 50 ms.
function frames(walker, seconds, visit) {
 for (let i = 0; i < seconds * 20; i++) {
  if (walker.path && !lead(walker, walker.path, walker.pace, 0.05)) walker.path = undefined;
  advance(walker, new Set(), ground, 0.05);
  visit?.(walker.point);
 }
}
function start(at) {
 const walker = {point: {...at}, current: {}, wanted: {}, offset: {}};
 return {walker, track: tracker(roads, ground)};
}
function apply(walker, step) {
 if (step.state === 'walk') Object.assign(walker, {destination: undefined, path: step.path, pace: step.pace});
 if (step.state === 'jump') Object.assign(walker, {point: {...step.point}, destination: undefined, path: undefined});
 return step.state;
}

test('a walk round a corner stays in the lane and keeps up', () => {
 const {walker, track} = start(truth(0));
 const states = new Set();
 let worst = 0;
 for (let t = 0; t * 1.4 < total; t++) {
  const real = truth(t),
   n = noise(t, 2, 3);
  states.add(apply(walker, track(real.x + n.x, real.z + n.z, 10, t, walker.point)));
  frames(walker, 1, p => assert.ok(open(p), 'the view left the lane at second ' + t));
  worst = Math.max(worst, Math.hypot(walker.point.x - real.x, walker.point.z - real.z));
 }
 assert.ok(!states.has('jump') && !states.has('weak') && !states.has('away'), [...states].join());
 assert.ok(worst < 10, 'the view fell ' + worst.toFixed(1) + ' m behind');
 const end = truth(1e6);
 for (let t = 0; t < 20; t++) {
  const second = total / 1.4 + t,
   n = noise(second, 2, 3);
  apply(walker, track(end.x + n.x, end.z + n.z, 10, second, walker.point));
  frames(walker, 1);
 }
 assert.ok(Math.hypot(walker.point.x - end.x, walker.point.z - end.z) < 6, 'the view did not arrive');
});

// Drift under 0.7 times the reported accuracy is ignored: here 5 m across at 10 m.
test('standing still, drifting readings do not move the view', () => {
 const here = truth(20),
  {walker, track} = start(here);
 let walks = 0,
  moved = 0;
 for (let t = 0; t < 180; t++) {
  const n = noise(t, 2.5, 2),
   before = {...walker.point};
  if (apply(walker, track(here.x + n.x, here.z + n.z, 10, t, walker.point)) === 'walk' && t > 5) walks++;
  frames(walker, 1);
  if (t > 5) moved += Math.hypot(walker.point.x - before.x, walker.point.z - before.z);
 }
 assert.equal(walks, 0);
 assert.ok(moved < 0.01, 'the view moved ' + moved.toFixed(2) + ' m');
});

test('weak, wild and lost readings hold the view, then say why', () => {
 const here = truth(20),
  {walker, track} = start(here);
 assert.equal(track(here.x, here.z, 10, 0, walker.point).state, 'still');
 // A coarse fix is never followed; after eight seconds the visitor is told.
 for (let t = 1; t < 9; t++) assert.equal(track(here.x + 40, here.z, 60, t, walker.point).state, 'still');
 assert.equal(track(here.x + 40, here.z, 60, 9, walker.point).state, 'weak');
 assert.equal(track(NaN, here.z, 10, 10, walker.point).state, 'weak');
 assert.equal(track(here.x, here.z, 10, 11, walker.point).state, 'still');
 // One reading 150 m away is set aside.
 const [x, z] = central.map(r => r.points[0]).find(p => Math.hypot(p[0] - here.x, p[1] - here.z) > 150),
  far = {x, z};
 assert.equal(track(far.x, far.z, 10, 12, walker.point).state, 'still');
 assert.equal(track(here.x, here.z, 10, 13, walker.point).state, 'still');
 // Three that agree are a real move: too far to walk, so the view flies.
 assert.equal(track(far.x, far.z, 10, 14, walker.point).state, 'still');
 assert.equal(track(far.x, far.z, 10, 15, walker.point).state, 'still');
 const step = track(far.x, far.z, 10, 16, walker.point);
 assert.equal(step.state, 'jump');
 assert.ok(open(step.point) && Math.hypot(step.point.x - far.x, step.point.z - far.z) < 1);
});

test('a reading behind the houses never walks through them', () => {
 // From the first leg, readings settle on the second leg, past the corner
 // and too far round for one bend: the view waits, then flies.
 const here = truth(5),
  there = truth((total - 5) / 1.4),
  {walker, track} = start(here);
 track(here.x, here.z, 10, 0, walker.point);
 const seen = [];
 for (let t = 1; t < 30 && !seen.includes('jump'); t++) {
  const step = track(there.x, there.z, 10, t, walker.point);
  seen.push(step.state);
  if (step.state === 'walk') {
   let from = walker.point;
   for (const p of step.path) {
    for (let i = 0; i <= 40; i++)
     assert.ok(open({x: from.x + ((p.x - from.x) * i) / 40, z: from.z + ((p.z - from.z) * i) / 40}), 'through a house');
    from = p;
   }
  }
  apply(walker, step);
  frames(walker, 1, p => assert.ok(open(p)));
 }
 assert.ok(Math.hypot(walker.point.x - there.x, walker.point.z - there.z) < 6, seen.join());
});

test('the lake has no street, and Bern is outside the model', () => {
 const here = truth(20),
  {walker, track} = start(here);
 track(here.x, here.z, 10, 0, walker.point);
 const states = [];
 for (let t = 1; t < 14; t++) states.push(track(here.x, 900, 10, t, walker.point).state);
 assert.equal(states[0], 'still');
 assert.equal(states.at(-1), 'away');
 assert.equal(track(40000, 5000, 10, 20, walker.point).state, 'still');
 assert.equal(track(40000, 5000, 10, 21, walker.point).state, 'outside');
});
