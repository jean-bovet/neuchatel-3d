import assert from 'node:assert/strict';
import test from 'node:test';
import {budgets, withHeadroom, nextLimit, gate} from '../../scripts/budgets.mjs';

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
 const limits = {'Built file bytes': budgets.build.bytes};
 for (const [device, views] of Object.entries(budgets.render))
  for (const [view, counts] of Object.entries(views)) limits[`Render · ${device} · ${view}`] = counts;
 for (const [section, caps] of Object.entries(budgets.caps))
  for (const [key, cap] of Object.entries(caps)) assert.ok(limits[section][key] <= cap, section + ' · ' + key);
});

// A Node.js with the system zlib keeps a reserve for the slightly larger Pages build.
test('an update never records a limit that the next check refuses', () => {
 const section = 'Built file bytes',
  key = 'data/geography.json',
  cap = budgets.caps[section][key];
 const run = (value, recording, limits) => {
  const problems = [],
   next = gate(section, {[key]: value}, 0.02, limits, () => 0.02, recording, problems);
  return {next, problems};
 };
 for (const value of [Math.floor(cap * 0.97), Math.floor(cap / 1.02), Math.floor(cap * 0.99), cap, cap + 1]) {
  const {next, problems} = run(value, true, {[key]: Math.floor(cap * 0.96)});
  if (value * 1.02 > cap) assert.match(problems.join(), /exceeds the approved cap/);
  else assert.deepEqual([problems, run(value, false, next).problems], [[], []], String(value));
 }
});
