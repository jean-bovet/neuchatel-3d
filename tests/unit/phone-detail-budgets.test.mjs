import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {budgets} from '../../scripts/budgets.mjs';

// Exercise the actual checker against an isolated, miniature site.
const checker = fileURLToPath(new URL('../../scripts/check-budgets.mjs', import.meta.url));
const name = 'phoneWorker-1234_ab-.js';
const body = 'postMessage(42)';
const exact = {bytes: body.length, gzip: gzipSync(body, {level: 9}).length};
function check(t, {files = [name], enabled = true, limits = exact, update = false} = {}) {
 const cwd = mkdtempSync(join(tmpdir(), 'phone-detail-budget-'));
 t.after(() => rmSync(cwd, {recursive: true, force: true}));
 mkdirSync(join(cwd, 'dist/assets'), {recursive: true});
 for (const file of files) writeFileSync(join(cwd, 'dist/assets', file), body);
 writeFileSync(join(cwd, 'perf-budgets.json'), JSON.stringify({...budgets, phoneDetail: limits}));
 const env = {...process.env, VITE_PHONE_SKIES: '0', VITE_PHONE_DETAIL: enabled ? '1' : '0'};
 const result = spawnSync(process.execPath, [checker, ...(update ? ['--update'] : [])], {cwd, env, encoding: 'utf8'});
 assert.ifError(result.error);
 return result;
}

test('worker budgets apply only to the enabled build', t => {
 assert.equal(check(t).status, 0);
 assert.equal(check(t, {files: [], enabled: false}).status, 0);
 assert.match(check(t, {files: []}).stderr, /Missing phone worker/);
 assert.match(check(t, {enabled: false}).stderr, /phoneWorker\.js: .*no budget/);
 assert.match(check(t, {files: [name, 'another.js']}).stderr, /another\.js: .*no budget/);
 assert.match(check(t, {files: [name, 'phoneWorker-87654321.js']}).stderr, /Two built files/);
});

test('a single extra raw or compressed byte fails independently', t => {
 for (const key of ['bytes', 'gzip']) {
  const result = check(t, {limits: {...exact, [key]: exact[key] - 1}});
  assert.equal(result.status, 1);
  assert.match(
   result.stderr,
   key === 'bytes'
    ? /Built file bytes .*phoneWorker\.js: .*exceeds/
    : /Compressed script bytes .*phoneWorker\.js: .*exceeds/
  );
  assert.match(result.stderr, /1 budget failure/);
 }
});

test('neither flag nor stale worker can leak into default budget updates', t => {
 assert.match(check(t, {update: true, files: []}).stderr, /Rebuild without VITE_PHONE_DETAIL/);
 assert.match(check(t, {update: true, enabled: false}).stderr, /Rebuild without VITE_PHONE_DETAIL/);
});
