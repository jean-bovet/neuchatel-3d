import assert from 'node:assert/strict';

const sorted = values => values.filter(Number.isFinite).sort((a, b) => a - b);
const middle = a => (a.length ? (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2 : null);
const sum = values => values.reduce((a, b) => a + b, 0);

export function pacing(cadence) {
 if (!cadence) return null;
 const interval = middle(sorted(cadence.intervals).filter(t => t > 0));
 assert.ok(interval > 0, 'Missing refresh sample');
 const ticks = cadence.quality === 'low' ? Math.ceil(31 / interval) : 1;
 return {interval, ticks, target: interval * ticks};
}

export function distribution(values) {
 const a = sorted(values);
 const at = p => a[Math.ceil(p * a.length) - 1] ?? null;
 return {
  n: a.length,
  p50: middle(a),
  p95: at(0.95),
  p99: at(0.99),
  max: at(1),
  over50: a.filter(t => t > 50).length,
  over100: a.filter(t => t > 100).length
 };
}

export function deadlines(gaps, pace) {
 if (!pace) return null;
 // Round to the nearest refresh, then subtract intentional skipped ticks.
 const late = gaps.map(t => Math.max(0, Math.round(t / pace.interval) - pace.ticks));
 const count = late.filter(n => n > 0).length;
 return {
  late: count,
  lateFraction: late.length ? count / late.length : null,
  extraTicks: sum(late),
  missed: sum(late.map(n => Math.floor(n / pace.ticks)))
 };
}

function work(frames) {
 return {render: distribution(frames.map(f => f.end - f.start)), callback: distribution(frames.map(f => f.callbackMs))};
}

function phase(rows, pace) {
 const tasks = rows.every(s => s.tasks) ? rows.flatMap(s => s.tasks.map(t => t[1])) : null;
 const additions = rows.flatMap(s => s.additions.map(e => e.ms));
 const result = {
  legs: rows.length,
  startGap: distribution(rows.flatMap(s => s.gaps)),
  tasks: tasks && distribution(tasks),
  additions: distribution(additions),
  additionsAtLeast50: additions.filter(t => t >= 50).length
 };
 if (!pace) return result;
 const motion = [],
  rest = [],
  ticks = [],
  ends = [],
  arrival = [],
  scheduled = [],
  final = [];
 for (const row of rows) {
  const moving = row.timing.filter(f => f.moving);
  const last = moving.at(-1);
  const settled = row.timing.filter(f => !f.moving && f.start >= (last?.start ?? row.start));
  motion.push(...moving);
  rest.push(...settled);
  for (let i = 1; i < moving.length; i++) {
   const a = moving[i - 1],
    b = moving[i];
   ends.push(b.end - a.end);
   if (Number.isFinite(a.tickTime) && b.tickTime > a.tickTime) ticks.push(b.tickTime - a.tickTime);
  }
  if (last && settled.length) {
   arrival.push(settled[0].end - last.end);
   scheduled.push(settled[0].end - row.start - 2200);
   final.push(settled.at(-1).end - row.start - 2200);
  }
 }
 return {
  ...result,
  motion: work(motion),
  submissionGap: distribution(ends),
  tickGap: distribution(ticks),
  deadlines: deadlines(ticks, pace),
  arrival: {
   ...work(rest),
   fromLast: distribution(arrival),
   afterDue: distribution(scheduled),
   finalAfterDue: distribution(final)
  }
 };
}

export function report({cadence, startup, stops, scenario, traffic}) {
 const pace = pacing(cadence);
 const [first] = stops;
 const result = {
  pace,
  visitBodyBytes: sum(Object.values(traffic).map(r => r.body)),
  startup: {
   visible: startup.visible,
   prepared: startup.prepared,
   initialBytes: first.bytes,
   tasks: first.tasks ? distribution(first.tasks.map(t => t[1])) : null,
   work: first.timing ? work(first.timing) : null
  }
 };
 if (scenario !== 'route') return result;
 assert.equal(stops.length, 42, 'Incomplete route');
 const legs = stops.slice(1, -1);
 result.first = phase(legs.slice(0, 8), pace);
 result.warm = phase(legs.slice(8), pace);
 result.reversal = phase(stops.slice(-1), pace);
 // Reversal includes an extra 350 ms and a second command.
 if (pace) {
  delete result.reversal.arrival.afterDue;
  delete result.reversal.arrival.finalAfterDue;
 }
 result.peakBytes = stops.at(-1).peak;
 result.retainedBytes = legs.at(-1).bytes;
 result.routeAdditionsAtLeast50 = result.first.additionsAtLeast50 + result.warm.additionsAtLeast50;
 return result;
}

// Pair by run, never by frame. Keep all deltas in acquisition order.
export function paired(a, b) {
 assert.equal(a.length, b.length);
 const deltas = b.map((v, i) => (Number.isFinite(v) && Number.isFinite(a[i]) ? v - a[i] : null));
 const d = sorted(deltas);
 return {
  deltas,
  n: d.length,
  median: middle(d),
  min: d[0] ?? null,
  max: d.at(-1) ?? null,
  medianCoverage: d.length > 1 ? 1 - 2 ** (1 - d.length) : null
 };
}
