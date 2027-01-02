// Verify the committed candidate and leave the handoff outside the checkout.
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim();
const revision = () => git('rev-parse', 'HEAD');
const clean = () => !git('status', '--porcelain', '--untracked-files=all');
const head = revision();
const tree = git('rev-parse', 'HEAD^{tree}');
const report = join(mkdtempSync(join(tmpdir(), 'neuchatel-check-')), 'review.md');
const python = ['.venv/bin/python', '.venv/Scripts/python.exe'].find(existsSync);
const lines = [
 '# Local verification',
 '',
 'Revision `' + head + '` · tree `' + tree + '`',
 new Date().toISOString() + ' · ' + process.platform + ' · Node ' + process.version,
 ''
];
console.log('Private handoff:', report);
let failure;
if (!clean()) failure = 'Commit the candidate in a clean worktree before verifying.';
else if (!python) failure = 'Missing Python environment. See docs/adding-to-the-city.md.';
else if (['VITE_PORT_PILOT', 'VITE_PHONE_SKIES', 'VITE_PHONE_DETAIL'].some(key => process.env[key] === '1'))
 failure = 'Unset optional build flags before checking the normal build.';
for (const args of [['run', 'check'], ['test']]) {
 const label = 'npm ' + args.join(' ');
 if (failure) {
  lines.push('- Skipped · ' + label);
  continue;
 }
 const start = Date.now();
 const result = spawnSync('npm', args, {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: args[0] === 'run' ? {...process.env, CI: 'true'} : process.env
 });
 const seconds = ((Date.now() - start) / 1000).toFixed(1);
 lines.push('- ' + (result.status === 0 ? 'Passed' : 'Failed') + ' · ' + label + ' · ' + seconds + ' s');
 if (result.status !== 0) failure = label + ' failed. See the command output.';
 if (head !== revision() || !clean()) failure = 'Revision or files changed during verification. Verify again.';
}
lines.push(
 '',
 failure || 'Automated checks passed. Complete the applicable manual review before landing.',
 '',
 '## Issue update draft',
 '',
 '- Issue, decision and baseline revision',
 '- Candidate `' + head + '`',
 '- Sources, assumptions and affected views',
 '- Desktop and phone comparison, device or emulation, measured costs',
 '- Extra checks, retries, skips, limitations and next owner',
 '- Landed revision, matching tree, GitHub and deployment status'
);
writeFileSync(report, lines.join('\n') + '\n');
console.log(lines.join('\n'), '\nPrivate handoff:', report);
if (failure) process.exitCode = 1;
