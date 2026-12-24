// One line per device and scenario. Pass JSONL files in alternating order.
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import assert from 'node:assert/strict';

const sum = xs => xs.reduce((a, b) => a + b, 0);
const pct = (xs, p) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * p) - 1] : null);
const mb = n => n / 1e6;
const rows = new Map();
for (const path of process.argv.slice(2)) {
 const variant = basename(path).split('-')[0];
 for (const line of readFileSync(path, 'utf8').trim().split('\n').filter(Boolean)) {
  const {phone, scenario, traffic, startup, stops, cpuRate = 1} = JSON.parse(line);
  const key = [cpuRate === 4 ? 'touch-4x-diagnostic' : phone ? 'touch' : 'desktop', scenario, variant].join(' ');
  const first = stops[0];
  const stats = {
   visible: startup.visible,
   prepared: startup.prepared,
   body: mb(sum(Object.values(traffic).map(f => f.body))),
   port: sum(
    Object.entries(traffic)
     .filter(([k]) => k.includes('/harbour-'))
     .map(([, f]) => f.requests)
   ),
   peak: mb(stops.at(-1).peak),
   initial: mb(first.bytes),
   first: first.detail[first.id],
   full: first.full,
   long: first.tasks?.length,
   stalls: first.tasks?.filter(([, n]) => n > 100).length
  };
  if (scenario === 'route') {
   const legs = stops.slice(1, -1),
    warm = legs.slice(8),
    port = legs.filter(s => s.id === 'harbour');
   const tasks = legs.flatMap(s => s.tasks),
    wt = warm.flatMap(s => s.tasks);
   const pan = [first, ...legs.filter(s => s.id === 'panorama')];
   const times = port.map(s => s.full).filter(Number.isFinite);
   const scheduled = port.filter(s => Number.isFinite(s.full)).map(s => s.rest[0].start + s.full - s.start - 2200);
   const marks = legs.flatMap(s => s.cache ?? []);
   const hits = marks.filter(e => e.name === 'harbour-reused');
   const steps = port.flatMap(s => s.rest?.slice(1).map((f, i) => f.submitted - s.rest[i].submitted) ?? []);
   Object.assign(stats, {
    p95: pct(
     warm.flatMap(s => s.gaps),
     0.95
    ),
    warmLong: wt.length,
    warm100: wt.filter(([, n]) => n > 100).length,
    long: tasks.length,
    stalls: tasks.filter(([, n]) => n > 100).length,
    gaps100: warm.flatMap(s => s.gaps).filter(t => t > 100).length,
    first: pct(port.map(s => s.detail.harbour).filter(Number.isFinite), 0.5),
    arrivals: times.length,
    full: pct(times, 0.5),
    fast: pct(times, 0.001),
    slow: pct(times, 1),
    out: pct(
     port.filter((s, i) => i % 2 === 0).map(s => s.full),
     0.5
    ),
    back: pct(
     port.filter((s, i) => i % 2 === 1).map(s => s.full),
     0.5
    ),
    hits: hits.length,
    expired: marks.filter(e => e.name === 'harbour-expired').length,
    scheduled: pct(scheduled, 0.5),
    last: pct(scheduled, 1),
    step: steps.length ? mb(Math.max(...steps)) : null,
    retained: mb(pan[5].bytes),
    reversal: mb(stops.at(-1).bytes),
    warmMB: mb((pan[5].submitted - pan[1].submitted) / 4)
   });
   pan.slice(1).forEach((s, i) => (stats['loop' + (i + 1)] = mb(s.submitted - pan[i].submitted)));
   console.error(
    basename(path),
    key,
    'full',
    port.map(s => s.full),
    'scheduled',
    scheduled,
    'pan',
    pan.map(s => s.bytes),
    'hit',
    hits.length
   );
   assert.equal(times.length, 10, 'Incomplete harbour route');
   for (const stop of port) {
    const ready = stop.rest.find(f => f.harbour && f['harbour fittings']);
    assert.ok(ready.harbour >= 6 && ready['harbour fittings'] >= 1, 'Partial harbour submission');
   }
  }
  if (!rows.has(key)) rows.set(key, []);
  rows.get(key).push(stats);
 }
}
function format(xs) {
 const values = xs.filter(Number.isFinite);
 if (!values.length) return '-';
 const r = x => Math.round(x * 1000) / 1000;
 const a = r(Math.min(...values)),
  b = r(Math.max(...values));
 return a === b ? a : r(pct(values, 0.5)) + '[' + a + ',' + b + ']';
}
for (const [key, runs] of [...rows].sort()) {
 console.log(
  key,
  runs.length,
  Object.keys(runs[0])
   .map(k => k + '=' + format(runs.map(r => r[k])))
   .join(' ')
 );
 const baseline = rows.get(key.replace(/ [^ ]+$/, ' baseline'));
 if (!baseline || baseline === runs || baseline.length !== runs.length) continue;
 console.log(
  key,
  'paired change',
  Object.keys(runs[0])
   .map(
    k =>
     k +
     '=' +
     format(
      runs.map((r, i) => (Number.isFinite(r[k]) && Number.isFinite(baseline[i][k]) ? r[k] - baseline[i][k] : null))
     )
   )
   .join(' ')
 );
}
