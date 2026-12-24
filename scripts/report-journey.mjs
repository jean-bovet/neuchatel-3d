import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {report, paired} from './journey-metrics.mjs';

function read(path) {
 const runs = new Map();
 for (const line of readFileSync(path, 'utf8').trim().split('\n')) {
  const row = JSON.parse(line);
  const {phone, version, scenario, cpuRate = 1, cadence} = row;
  const key = [version, phone ? 'touch' : 'desktop', cpuRate + 'x', scenario, cadence?.quality ?? 'legacy'].join(' ');
  assert.ok(!runs.has(key), 'Duplicate run ' + key);
  runs.set(key, report(row));
 }
 return runs;
}

const paths = process.argv.slice(2);
assert.ok(paths.length === 1 || (paths.length >= 2 && paths.length % 2 === 0), 'Expected one log or A1 B1 A2 B2 ...');
const runs = paths.map(read);
const keys = [...runs[0].keys()].sort();
for (const run of runs) assert.deepEqual([...run.keys()].sort(), keys, 'Mismatched profiles or scenarios');
for (const key of keys) {
 const samples = runs.map(run => run.get(key));
 if (samples.length === 1) {
  console.log(JSON.stringify({key, ...samples[0]}));
  continue;
 }
 const target = samples[0].pace?.target;
 if (target)
  assert.ok(
   samples.every(s => Math.abs(s.pace.target - target) < 1 && s.pace.ticks === samples[0].pace.ticks),
   'Inconsistent cadence'
  );
 const metrics = {};
 function compare(values, name) {
  if (values.some(v => v && typeof v === 'object')) {
   const fields = new Set(values.flatMap(v => Object.keys(v ?? {})));
   for (const field of fields)
    compare(
     values.map(v => v?.[field]),
     name ? name + '.' + field : field
    );
  } else if (values.some(Number.isFinite)) {
   const a = values.filter((_, i) => i % 2 === 0),
    b = values.filter((_, i) => i % 2 === 1);
   metrics[name] = {a, b, ...paired(a, b)};
  }
 }
 compare(samples, '');
 console.log(JSON.stringify({key, pairs: paths.length / 2, metrics}));
}
