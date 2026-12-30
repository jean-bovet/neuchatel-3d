import assert from 'node:assert/strict';
import test from 'node:test';
import {budgets, withHeadroom, nextLimit, gate, gateLandmarks, landmarkTriangles} from '../../scripts/budgets.mjs';

test('feature builds can defer only one step of routine growth', () => {
 const bytes = 'Built file bytes',
  gzip = 'Compressed script bytes';
 for (const [section, key] of [
  [bytes, 'assets/index.js'],
  [bytes, 'assets/index.css'],
  [bytes, 'whats-new.json'],
  [gzip, 'assets/index.css']
 ]) {
  const problems = [],
   pending = [],
   limits = {[key]: 10000};
  gate(section, {[key]: 10200}, 0.02, limits, false, problems, pending);
  assert.equal(pending.length, 1);
  assert.deepEqual(problems, []);
  gate(section, {[key]: 10201}, 0.02, limits, false, problems, pending);
  gate(section, {[key]: 10001}, 0.02, limits, false, problems, null);
  assert.equal(problems.length, 2);
  assert.equal(limits[key], 10000);
 }
 for (const [section, key] of [
  [gzip, 'assets/index.js'],
  [bytes, 'data/geography.json'],
  [bytes, '(total)'],
  ['Startup', 'bytes'],
  ['Render', 'calls'],
  ['Render', 'triangles']
 ]) {
  const problems = [],
   pending = [];
  gate(section, {[key]: 680001}, 0.02, {[key]: 680000}, false, problems, pending);
  assert.equal(problems.length, 1);
  assert.deepEqual(pending, []);
 }
 const problems = [];
 gate(gzip, {'assets/index.js': 690001}, 0.02, {}, true, problems);
 assert.match(problems.join(), /approved cap 690000/);
});

test('a new limit leaves at least half the headroom and never more', () => {
 for (const share of [0.02, 0.05])
  for (let value = 1; value < 2e8; value = Math.ceil(value * 1.013)) {
   const limit = withHeadroom(value, share);
   assert.ok(
    limit <= Math.ceil(value * (1 + share)) && limit >= value * (1 + share / 2),
    `${value} at ${share}: ${limit}`
   );
  }
 assert.equal(withHeadroom(6823936, 0), 6823936);
});

test('two branches that grow one file a little record the same limit, never looser than the headroom', () => {
 for (let limit = 100; limit < 2e8; limit = Math.ceil(limit * 1.013)) {
  const small = nextLimit(limit + 1, 0.02, limit),
   larger = nextLimit(Math.floor(limit * 1.01), 0.02, limit);
  if (limit >= 200) assert.equal(small, larger);
  assert.ok(small > limit && small <= Math.ceil((limit + 1) * 1.02));
 }
});

test('an update keeps a limit that holds, raises one that fails and tightens a loose one', () => {
 assert.equal(nextLimit(1000000, 0.02, 1000500), 1000500);
 assert.equal(nextLimit(1000501, 0.02, 1000500), 1020000);
 assert.equal(nextLimit(960000, 0.02, 1000500), 1000500);
 assert.equal(nextLimit(900000, 0.02, 1000500), 915000);
 assert.equal(nextLimit(999, 0, 1000), 999);
 assert.equal(nextLimit(900000, 0.02), 915000);
});

test('an update stops at an approved cap and every limit respects its cap', () => {
 assert.equal(nextLimit(3345000, 0.02, 3342000, 3368097), 3368097);
 const limits = {'Built file bytes': budgets.build.bytes, 'Compressed script bytes': budgets.build.gzip};
 for (const [device, views] of Object.entries(budgets.render))
  for (const [view, counts] of Object.entries(views)) limits[`Render · ${device} · ${view}`] = counts;
 for (const [section, caps] of Object.entries(budgets.caps))
  for (const [key, cap] of Object.entries(caps)) assert.ok(limits[section][key] <= cap, section + ' · ' + key);
});

test('an update never records a limit that the next check refuses', () => {
 const section = 'Built file bytes',
  key = 'data/geography.json',
  cap = budgets.caps[section][key];
 const run = (value, recording, limits) => {
  const problems = [],
   next = gate(section, {[key]: value}, 0.02, limits, recording, problems);
  return {next, problems};
 };
 for (const value of [Math.floor(cap * 0.97), Math.floor(cap * 0.99), cap, cap + 1]) {
  const {next, problems} = run(value, true, {[key]: Math.floor(cap * 0.96)});
  if (value > cap) assert.match(problems.join(), /exceeds the approved cap/);
  else assert.deepEqual([problems, run(value, false, next).problems], [[], []], String(value));
 }
});

test('always-drawn landmark triangles are limited, and a failure names the landmarks that grew', () => {
 const batch = triangles => ({batches: {solid: {indices: triangles * 3}}});
 const header = Buffer.from(
  JSON.stringify({
   places: {tower: {...batch(900), close: batch(400), ground: batch(50)}, quay: batch(100), shed: batch(10)}
  })
 );
 const pack = Buffer.concat([Buffer.alloc(4), header]);
 pack.writeUInt32LE(header.length);
 const triangles = landmarkTriangles(pack);
 assert.deepEqual(triangles, {tower: [900, 400], quay: [100, 0], shed: [10, 0]});

 let problems = [];
 const recorded = gateLandmarks(triangles, undefined, true, problems);
 assert.deepEqual(recorded, {limits: {'(all)': 1030, '(heaviest)': 915}, counts: {tower: 900, quay: 100, shed: 10}});
 assert.equal(gateLandmarks(triangles, recorded, false, problems), recorded);
 // Growth inside the limits rewrites nothing, so the recorded counts stay the reference.
 assert.equal(gateLandmarks({...triangles, quay: [110, 0]}, recorded, true, problems), recorded);
 assert.deepEqual(problems, []);

 gateLandmarks({tower: [880, 420], quay: [300, 0], shed: [12, 0], mill: [40, 0]}, recorded, false, problems);
 assert.equal(problems.length, 1);
 assert.match(problems[0], /\(all\): 1232 exceeds 1030/);
 assert.match(problems[0], /Grew the most[^\n]*: quay \+200 \(100 → 300\), mill \+40 \(new\), shed \+2 \(10 → 12\)\./);
 assert.doesNotMatch(problems[0], /heaviest|tower/);

 problems = [];
 gateLandmarks({...triangles, tower: [950, 0]}, recorded, false, problems);
 assert.match(
  problems[0],
  /\(all\): 1060 exceeds[^\n]*\n[^\n]*\(heaviest\): 950 exceeds 915[^\n]*\n[^\n]*: tower \+50 \(900 → 950\)\./
 );
});
