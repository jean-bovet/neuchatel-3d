import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import test from 'node:test';

test('integration verification records skipped checks, failures, success and drift', t => {
 const dir = mkdtempSync(join(tmpdir(), 'verify-test-'));
 t.after(() => rmSync(dir, {recursive: true, force: true}));
 const cwd = join(dir, 'project');
 mkdirSync(cwd);
 const env = {...process.env, TMPDIR: dir, TEMP: dir, TMP: dir};
 for (const key of Object.keys(env)) if (key.startsWith('GIT_') || key.startsWith('VITE_')) delete env[key];
 const run = (bin, args) => spawnSync(bin, args, {cwd, env, encoding: 'utf8'});
 const git = (...args) => {
  const result = run('git', args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
 };
 git('init', '-q');
 writeFileSync(
  join(cwd, 'package.json'),
  JSON.stringify({
   private: true,
   scripts: {
    check: 'node check.cjs',
    test: 'node test.cjs'
   }
  })
 );
 writeFileSync(join(cwd, 'check.cjs'), "if(!process.env.CI || process.env.TRIAL==='fail') process.exit(1)");
 writeFileSync(
  join(cwd, 'test.cjs'),
  "if(process.env.TRIAL==='drift') require('node:fs').writeFileSync('extra','changed')"
 );
 writeFileSync(join(cwd, '.gitignore'), '.venv/\n');
 git('add', 'package.json', 'check.cjs', 'test.cjs', '.gitignore');
 // Build a detached local fixture without relying on the contributor's Git identity.
 const tree = git('write-tree');
 const hash = git('-c', 'user.name=Fixture', '-c', 'user.email=fixture.invalid', 'commit-tree', tree, '-m', 'fixture');
 git('update-ref', 'HEAD', hash);
 function verify(trial, status) {
  env.TRIAL = trial;
  const result = run(process.execPath, [resolve('scripts/verify.mjs')]);
  assert.equal(result.status, status, result.stdout + result.stderr);
  const file = result.stdout.match(/Private handoff: (.+)/)[1];
  const report = readFileSync(file, 'utf8');
  assert.ok(report.includes(hash) && report.includes(tree));
  return report;
 }
 assert.match(verify('missing', 1), /Missing Python/);
 mkdirSync(join(cwd, '.venv/bin'), {recursive: true});
 writeFileSync(join(cwd, '.venv/bin/python'), '');
 assert.match(verify('fail', 1), /Skipped · npm test/);
 assert.match(verify('ok', 0), /Passed · npm test/);
 assert.match(verify('drift', 1), /changed during verification/);
 assert.match(verify('dirty', 1), /clean worktree/);
});
