import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const sum = values => values.reduce((a, b) => a + b, 0);
const round = x => Math.round(x * 10) / 10;
const mean = values => (values.length ? round(sum(values) / values.length) : null);
function percentile(values, p) {
 if (!values.length) return null;
 return round([...values].sort((a, b) => a - b)[Math.ceil(p * values.length) - 1]);
}
function summarize(rows) {
 const gaps = rows.flatMap(s => s.gaps);
 const tasks = rows.flatMap(s => s.tasks ?? []).map(t => t[1]);
 const work = rows.flatMap(s => s.additions.map(e => e.ms));
 const details = rows.map(s => s.detail[s.id]).filter(Number.isFinite);
 return {
  framesBetween: gaps.length,
  p50: percentile(gaps, 0.5),
  p95: percentile(gaps, 0.95),
  long: rows[0].tasks ? tasks.length : null,
  over100: rows[0].tasks ? tasks.filter(t => t > 100).length : null,
  maxTask: percentile(tasks, 1),
  calls: mean(rows.map(s => s.calls)),
  triangles: mean(rows.map(s => s.triangles)),
  detailMs: percentile(details, 0.5),
  detailSamples: details.length,
  additions: work.length,
  maxAdd: percentile(work, 1),
  settledCalls: mean(rows.map(s => s.settled.calls)),
  settledTriangles: mean(rows.map(s => s.settled.triangles)),
  bufferMB: mean(rows.map(s => s.bytes / 1e6))
 };
}
const lines = readFileSync(0, 'utf8').trim().split('\n');
for (const line of lines) {
 const {phone, version, scenario, traffic, startup, stops, cpuRate = 1} = JSON.parse(line);
 const first = stops[0],
  files = Object.values(traffic);
 console.log(version, cpuRate === 4 ? 'touch-4x diagnostic' : phone ? 'touch' : 'desktop', scenario, {
  body: sum(files.map(r => r.body)),
  diskRequested: sum(files.map(r => r.disk)),
  failed: sum(files.map(r => r.failed)),
  visible: round(startup.visible),
  prepared: startup.prepared,
  places: round(startup.measures['city-places']),
  detail: first.id in first.detail ? round(first.detail[first.id]) : null,
  uploadMs: round(first.uploadMs),
  submitted: first.submitted,
  retained: first.bytes,
  long: first.tasks?.length,
  over100: first.tasks?.filter(t => t[1] > 100).length
 });
 if (scenario !== 'route') continue;
 assert.equal(stops.length, 42);
 const legs = stops.slice(1, -1);
 const views = [...new Set(legs.map(s => s.id))];
 const groups = {overall: summarize(legs), reversal: summarize(stops.slice(-1))};
 for (const view of views) groups[view] = summarize(legs.filter(s => s.id === view));
 console.table(groups);
 console.table(
  Array.from({length: 5}, (_, i) => {
   const loop = legs.slice(8 * i, 8 * i + 8);
   const {p50, p95, over100} = summarize(loop);
   const {bytes, count, geometries, textures, submitted, uploadMs} = loop.at(-1),
    previous = stops[i * 8];
   return {
    p50,
    p95,
    over100,
    bytes,
    count,
    geometries,
    textures,
    submitted: submitted - previous.submitted,
    uploadMs: round(uploadMs - previous.uploadMs)
   };
  })
 );
}
