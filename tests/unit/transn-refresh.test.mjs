import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNetwork} from '../../src/moving/network/index.ts';
import {checkEdition, stage, validateCandidate, wayDigest} from '../../scripts/transn-refresh.mjs';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
const current = read('transn'),
 paths = read('transn-routes'),
 network = createNetwork(read('traffic-network'));
const baseline = {version: '20261219', first: '2026-12-13', last: '2027-12-11'};
const link =
 'https://data.opentransportdata.swiss/dataset/10155d9d-5625-43a4-988c-88a69b3874ac/resource/2804b0d3-76d4-4533-bee9-5d8259c5cafd/download/gtfs_fp2027_20261219.zip';
const check = (version, today = '2027-01-05') => checkEdition(baseline, link.replace('20261219', version), today);

test('catalogue edition, holiday delay and a newer resource are distinct', () => {
 assert.deepEqual(check('20261219', '2027-01-01'), {version: '20261219', url: link, age: 13, newer: false});
 assert.equal(check('20270104').newer, true);
 assert.throws(() => check('20261215'), /downgrade/);
 assert.throws(() => check('20270107'), /Future/);
 assert.throws(() => check('20261232'), /Invalid edition/);
 assert.throws(() => check('20270104', '2027-12-12'), /rollover/);
 for (const bad of [
  link.replace('https:', 'http:'),
  link.replace('swiss/', 'swiss.example/'),
  link.replace('fp2027', 'fp2028'),
  link + '?q=1',
  ''
 ]) {
  assert.throws(() => checkEdition(baseline, bad, '2027-01-01'), /Unsupported official/);
 }
});

test('only matching inputs affect the Overpass pin', () => {
 const relation = {id: 1, tags: {ref: '101'}, members: [{type: 'way', role: '', ref: 12}]};
 const snapshot = {elements: [relation]};
 const expected = wayDigest(current, snapshot);
 relation.members.push({type: 'node', role: 'stop', ref: 13});
 assert.equal(wayDigest(current, {...snapshot, timestamp: 123}), expected);
 relation.members[0].ref = 14;
 assert.notEqual(wayDigest(current, snapshot), expected);
});

test('a stage cannot overwrite a directory or create raw data in the project', () => {
 assert.throws(() => stage(current, current, {stage: 'public/data'}), /already exists/);
 assert.throws(() => stage(current, current, {stage: 'public/data/unpublished-refresh-test'}), /outside/);
});

test('new edition can change trip IDs but must pass the same network and calendar checks', () => {
 const data = structuredClone(current),
  routes = structuredClone(paths);
 const edition = {version: '20270104', sha256: 'a'.repeat(64)};
 Object.assign(data, edition);
 routes.version = edition.version;
 data.patterns[0].runs[0][2] = 'new-trip-id';
 const result = validateCandidate(current, edition, data, routes, network);
 assert.equal(result.patterns, data.patterns.length);
 assert.equal(result.paths, routes.paths.length);
 assert.ok(result.trips > 0);
});

test('reject partial pairs, invalid routing, coverage losses and calendar errors', () => {
 const reject = (change, message) => {
  const data = structuredClone(current),
   routes = structuredClone(paths);
  change(data, routes);
  assert.throws(() => validateCandidate(current, current, data, routes, network), message);
 };
 reject((_, r) => {
  r.version = 'old';
 }, /Mismatched/);
 reject(d => {
  d.sha256 = '';
 }, /Mismatched/);
 reject(d => {
  d.last = '2027-12-31';
 }, /period/);
 reject(d => {
  d.patterns = d.patterns.filter(p => p.line !== '101');
 }, /line or direction/);
 reject((_, r) => {
  r.indices.pop();
 }, /Incomplete/);
 reject((_, r) => {
  r.paths[0].edges[0] = -1;
 }, /forbidden/);
 reject((_, r) => {
  r.paths[0].marks[1] = 0;
 }, /distances/);
 reject(d => {
  d.calendars[d.patterns[0].runs[0][1]] = '';
 }, /empty service calendar/);
 reject(d => {
  d.patterns[0].runs[0][1] = 'unknown';
 }, /calendar or journey/);
 reject(d => {
  d.patterns[0].runs.push(d.patterns[0].runs[0]);
 }, /Overlapping/);
 reject(d => {
  for (const p of d.patterns) p.runs.length = 1;
 }, /coverage dropped/);
});
