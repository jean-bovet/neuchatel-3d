import test from 'node:test';
import assert from 'node:assert/strict';
import {deadlines, distribution, pacing, paired, report} from '../../scripts/journey-metrics.mjs';

test('low quality intentionally skips ticks at multiple refresh rates', () => {
 for (const [hz, ticks] of [
  [30, 1],
  [60, 2],
  [90, 3],
  [120, 4],
  [144, 5]
 ]) {
  const t = 1000 / hz;
  const intervals = [t, t, t, 4 * t];
  const low = pacing({quality: 'low', intervals});
  assert.equal(low.ticks, ticks);
  assert.deepEqual(deadlines([t * ticks + 0.1, 2 * t * ticks - 0.1], low), {
   late: 1,
   lateFraction: 0.5,
   extraTicks: ticks,
   missed: 1
  });
  assert.equal(pacing({quality: 'balanced', intervals}).ticks, 1);
 }
 const low = pacing({quality: 'low', intervals: [16.7]});
 assert.deepEqual(deadlines([33.4, 50.1, 100.2], low), {late: 2, lateFraction: 2 / 3, extraTicks: 5, missed: 2});
 assert.equal(deadlines([100], null), null);
 assert.throws(() => pacing({intervals: []}));
});

test('strict stalls use unrounded values and missing samples stay missing', () => {
 assert.deepEqual(distribution([50, 50.01, 100, 100.01, null]), {
  n: 4,
  p50: 75.005,
  p95: 100.01,
  p99: 100.01,
  max: 100.01,
  over50: 3,
  over100: 1
 });
 assert.equal(distribution([]).max, null);
});

test('paired uncertainty counts independent pairs with both measurements', () => {
 assert.deepEqual(paired([1, 2, null, 4, 5, 6], [2, 0, 100, 4, 6, 7]), {
  deltas: [1, -2, null, 0, 1, 1],
  n: 5,
  median: 1,
  min: -2,
  max: 1,
  medianCoverage: 0.9375
 });
 assert.equal(paired([1], [2]).medianCoverage, null);
 assert.throws(() => paired([1], []));
});

function fixture() {
 const stops = Array.from({length: 42}, (_, i) => {
  const start = i * 4000;
  return {
   start,
   gaps: [35],
   tasks: [[start, 75]],
   additions: [{ms: 50}],
   timing: [
    {moving: true, start: start + 2160, end: start + 2165, tickTime: start + 2150, callbackMs: 7},
    {moving: true, start: start + 2195, end: start + 2200, tickTime: start + 2183.3, callbackMs: 9},
    {moving: false, start: start + 2220, end: start + 2260, tickTime: start + 2216.7, callbackMs: 44}
   ]
  };
 });
 return {stops, scenario: 'route', traffic: {}, startup: {visible: 700}, cadence: {quality: 'low', intervals: [16.7]}};
}

test('no gaps across stops, settlement or reversal and no startup leakage', () => {
 const input = fixture();
 input.stops[0].tasks = [[0, 400]];
 input.stops[1].timing[0].tickTime = null;
 input.stops[1].timing.push({moving: false, start: 6350, end: 6370});
 input.stops.at(-1).gaps = [170];
 const {startup, first, warm, reversal, routeAdditionsAtLeast50} = report(input);
 assert.equal(startup.tasks.max, 400);
 assert.equal(first.tickGap.n, 7);
 assert.equal(first.submissionGap.n, 8);
 assert.equal(first.arrival.afterDue.max, 60);
 assert.equal(first.arrival.finalAfterDue.max, 170);
 assert.equal(warm.tickGap.n, 32);
 assert.equal(warm.tasks.max, 75);
 assert.equal(warm.motion.render.n, 64);
 assert.equal(warm.motion.render.max, 5);
 assert.equal(warm.motion.callback.max, 9);
 assert.equal(warm.arrival.render.n, 32);
 assert.equal(warm.arrival.fromLast.p50, 60);
 assert.equal(warm.arrival.afterDue.p50, 60);
 assert.equal(warm.startGap.max, 35);
 assert.equal(reversal.startGap.max, 170);
 assert.equal(reversal.arrival.afterDue, undefined);
 assert.equal(routeAdditionsAtLeast50, 40);
 input.stops.pop();
 assert.throws(() => report(input));
});

test('legacy logs expose start gaps without invented cadence or CPU data', () => {
 const input = fixture();
 delete input.cadence;
 for (const stop of input.stops) {
  delete stop.timing;
  stop.tasks = null;
 }
 const {pace, startup, warm} = report(input);
 assert.equal(pace, null);
 assert.equal(startup.work, null);
 assert.equal(warm.startGap.n, 32);
 assert.equal(warm.tasks, null);
 assert.equal(warm.deadlines, undefined);
});
