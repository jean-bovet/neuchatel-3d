// node --experimental-strip-types --test tests/unit/lane-runs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {roadOffsets} from '../../src/roads/rail.ts';
import {laneRuns} from '../../src/roads/laneRuns.ts';

// A straight way of 100 m with a bend at 60 m, as the network holds it.
function way(width, rim) {
 const points = [
   [0, 0],
   [60, 0],
   [100, 0]
  ],
  dist = [0, 60, 100];
 return {
  road: {points, rim, width, kind: 'residential'},
  width: 2.63,
  dist,
  offset: roadOffsets(points, 2.63),
  breaks: new Set(dist)
 };
}
const half = w => w.offset.map(([x, z]) => +Math.hypot(x, z).toFixed(3));

test('a way without a width, or with one number, is left as it was', () => {
 for (const width of [undefined, 4.3]) {
  const w = way(width),
   before = structuredClone({...w, breaks: [...w.breaks]}),
   nodes = new Map();
  laneRuns(w, nodes, roadOffsets);
  assert.deepEqual({...w, breaks: [...w.breaks]}, before);
  assert.equal(nodes.size, 0);
  assert.equal(w.lanes, undefined);
 }
});

test('a run narrows the carriageway over 3 m and keeps the mapped points', () => {
 const w = way([[20, 80, 4.2]], [10, 16, 20]),
  mapped = w.road.points,
  nodes = new Map([['60,0', ['arm']]]);
 laneRuns(w, nodes, roadOffsets);
 assert.deepEqual(w.dist, [0, 20, 23, 60, 77, 80, 100]);
 assert.deepEqual(half(w), [2.63, 2.63, 2.1, 2.1, 2.1, 2.63, 2.63]);
 // Other ways meet this one at its mapped points: they are the same arrays.
 assert.equal(w.road.points[3], mapped[1]);
 assert.equal(w.road.points.at(-1), mapped[2]);
 assert.deepEqual(w.road.points[2], [23, 0]);
 // Surveyed levels follow the added points.
 assert.deepEqual(w.road.rim, [10, 12, 12.3, 16, 17.7, 18, 20]);
 assert.deepEqual(w.lanes, [[20, 80]]);
 assert.deepEqual(nodes.get('60,0'), ['arm']);
 assert.deepEqual(nodes.get('23,0'), []);
 for (const d of w.dist) assert.ok(w.breaks.has(d));
});

test('a run that reaches the end of the way is narrow up to that end', () => {
 const w = way([[0, 50, 3]]);
 laneRuns(w, new Map(), roadOffsets);
 assert.deepEqual(w.dist, [0, 47, 50, 60, 100]);
 assert.deepEqual(half(w), [1.5, 1.5, 2.63, 2.63, 2.63]);
});

test('levels that cover only the first points stay on those', () => {
 const w = way([[20, 80, 4.2]], [10, 16]);
 laneRuns(w, new Map(), roadOffsets);
 assert.deepEqual(w.road.rim, [10, 12, 12.3, 16]);
});
