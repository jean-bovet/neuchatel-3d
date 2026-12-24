import assert from 'node:assert/strict';
import test from 'node:test';
import {budgets, phoneSkyStartup, unexpectedDownloads} from '../../scripts/budgets.mjs';

const standard = budgets.startup.phone;
const compact = phoneSkyStartup(standard);
const sky = 'phone/assets/belfast_sunset_puresky_2k.webp';
const original = 'assets/belfast_sunset_puresky_2k.hdr';
const night = 'phone/assets/qwantani_night_puresky_2k.webp';

test('only the two daytime skies change and the byte limit shrinks', () => {
 const added = compact.files.filter(name => !standard.files.includes(name));
 assert.deepEqual(added.sort(), [sky, 'phone/assets/kloppenheim_06_puresky_2k.webp']);
 assert.deepEqual(standard.files.filter(name => !compact.files.includes(name)).sort(), [
  original,
  'assets/kloppenheim_06_puresky_2k.hdr'
 ]);
 assert.equal(compact.limits.files, standard.limits.files);
 assert.ok(compact.limits.bytes < standard.limits.bytes);
 assert.deepEqual(unexpectedDownloads(compact.files, compact.files, true), []);
 assert.equal(unexpectedDownloads(compact.files, standard.files, false).length, 2);
});

test('reject eager night, original HDR, unrelated downloads and missing substitutions', () => {
 for (const extra of [night, original, 'data/addresses.json']) {
  const problems = unexpectedDownloads([...compact.files, extra], compact.files, true);
  assert.equal(problems.length, 1);
  assert.ok(problems[0].includes(extra));
 }
 const missing = compact.files.filter(name => name !== sky);
 assert.equal(unexpectedDownloads(missing, compact.files, true).length, 1);
 assert.equal(unexpectedDownloads([...missing, original], compact.files, true).length, 2);
});
